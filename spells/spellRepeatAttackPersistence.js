import {readRepeatAttackRules} from './spellRepeatAttackRules.js';
import {assertRepeatAttackMarkerState,advanceRepeatAttackMarker,assertRepeatAttackOwnerReceipt} from './spellRepeatAttackMarkers.js';
import {readRepeatAttackRequests,assertRepeatAttackRequestCurrent,approveRepeatAttackRequestDeclaration,settleRepeatAttackRequest} from './spellRepeatAttackRequests.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {prepareConditionActionGuard} from '../combat/conditionActionGuard.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {toCombatTurnDocument} from '../combat/actionEconomy.js';
import {reactionActorKey,reactionOwnerKey} from '../combat/reactionWindows.js';
import {planRepeatAttackActivation,repeatAttackActivationReplay} from './spellRepeatAttackActivation.js';
import {nextRepeatAttackRoomRevision} from './spellRepeatAttackResults.js';

const copy=structuredClone;
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const field=kind=>kind==='characters'?'combat':'spellcasting';

// DM approval atomically commits the requested action and its public marker.
// Owner-writable request status is never trusted without the room authority.
// The DM-only room revision makes a forged userUid fail existing real rules
// even when a declaration changes only its owner's actor and turn ledger.
export async function activateRepeatSpellAttack(d){
 if(!d||!['characters','monsters'].includes(d.sourceKind)||!id(d.sourceActorId)||!id(d.roomCode)||!id(d.userUid))throw Error('Choose a valid active spell caster and room.');
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceKind,sourceActorId}=d,getCurrentScope=d.getCurrentScope||(()=>({roomCode,userUid})),draws=[];
 const assertScope=()=>{const current=getCurrentScope();if(current.roomCode!==roomCode||current.userUid!==userUid)throw Error('The room or account changed before confirming this spell action.');};
 return runActorTransaction({...d,getCurrentScope},async(tx,capture)=>{
  let drawIndex=0;
  const random=()=>{if(drawIndex===draws.length)draws.push((d.random||Math.random)());return draws[drawIndex++];};
  const roomRef=doc(db,'rooms',roomCode),sourceRef=doc(db,'rooms',roomCode,sourceKind,sourceActorId),[roomSnap,sourceSnap]=await Promise.all([tx.get(roomRef),tx.get(sourceRef)]);
  assertScope();if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw Error('Only the room DM can approve active spell actions.');
  capture(sourceSnap);if(!sourceSnap.exists())throw Error('This active spell caster no longer exists.');
  const room=roomSnap.data(),actor=copy(sourceSnap.data());if(actor.visibility==='dm')throw Error('This caster needs private DM automation.');
  let ownerRequest=null,declaration=d.declaration;
  if(d.ownerRequestId!==undefined){
   if(sourceKind!=='characters'||!id(d.ownerRequestId)||d.declaration!==undefined)throw Error('Approve the saved player request without replacing its declaration.');
   ownerRequest=readRepeatAttackRequests(actor.combat||{}).find(row=>row.id===d.ownerRequestId);
   if(!ownerRequest||ownerRequest.sourceActorKey!==sourceKind+':'+sourceActorId||ownerRequest.requesterUid!==actor.ownerUid)throw Error('This request does not belong to the current character owner.');
   if(ownerRequest.status==='applied'){await assertRepeatAttackOwnerReceipt(room,ownerRequest);return {alreadyApplied:true,requestId:ownerRequest.resolution.requestId};}
   if(ownerRequest.status!=='pending')throw Error('This player request is no longer pending.');
   declaration=approveRepeatAttackRequestDeclaration(ownerRequest,d.dmReview||{});
  }
  const state=actor[field(sourceKind)]?.spellRepeatAttacks?.find(row=>row?.id===declaration?.effectId);if(!state)throw Error('This active spell was ended or replaced.');
  await assertRepeatAttackMarkerState(room,state);
  const replay=repeatAttackActivationReplay({actor,actorKind:sourceKind,actorId:sourceActorId,declaration});if(replay)return replay;
  const actors=new Map([[sourceKind+':'+sourceActorId,actor]]);
  async function readActor(key){
   if(!key)return null;if(actors.has(key))return actors.get(key);
   const split=key.indexOf(':'),kind=key.slice(0,split),actorId=key.slice(split+1);if(!['characters','monsters'].includes(kind)||!id(actorId))throw Error('Review the public creature linked to this spell action.');
   const snap=await tx.get(doc(db,'rooms',roomCode,kind,actorId));if(!snap.exists()||snap.data().visibility==='dm')throw Error('This active spell action needs private DM resolution or a repaired creature link.');const value=copy(snap.data());actors.set(key,value);return value;
  }
  async function readToken(tokenId){if(!id(tokenId))throw Error('Choose a current public creature token.');const snap=await tx.get(doc(db,'rooms',roomCode,'tokens',tokenId));if(!snap.exists()||snap.data().visibility==='dm')throw Error('The public creature token changed or became private.');return {...copy(snap.data()),id:tokenId};}
  async function reviewBody(token){
   const body=await readActor(reactionActorKey(token));if(token.spellForm){const form=token.spellForm,original=await readActor(reactionOwnerKey(token));if(!original||original[field(form.originalActorKind)]?.activeSpellForm?.id!==form.id)throw Error('This creature transformation changed before the spell action.');}return body;
  }
  const sourceToken=await readToken(state.sourceTokenId);if(reactionOwnerKey(sourceToken)!==state.sourceActorKey)throw Error('The active spell caster token was relinked.');
  const sourceBody=await reviewBody(sourceToken),target=declaration.targetTokenId?await readToken(declaration.targetTokenId):null;if(target)await reviewBody(target);
  if(ownerRequest){if(sourceToken.ownerUid!==ownerRequest.requesterUid)throw Error('The requester no longer owns this caster token.');assertRepeatAttackRequestCurrent(ownerRequest,{state,sourceToken,target,room});}
  const context={repeatAttackRules:readRepeatAttackRules(room),worldTime:room.worldTime,mapId:String(room.currentMap?.id||room.currentMapId||''),initiative:room.initiativeState||{},spellTurns:room.spellTurns,activeActorKey:''};
  if(context.initiative.combatActive){const active=context.initiative.currentCombatantId===sourceToken.id?sourceToken:await readToken(context.initiative.currentCombatantId);context.activeActorKey=reactionOwnerKey(active);}
  const effects=await readCombatEffectContext(tx,{db,doc,roomCode,token:sourceToken,context}),economyRef=doc(db,'rooms',roomCode,'combatTurns',sourceToken.id),economySnap=context.initiative.combatActive?await tx.get(economyRef):null;
  // The original actor keeps the active spell; its current transformed body
  // still supplies conditions which may prevent using an action.
  let bodyContext=null,bodyToken=null;
  if(sourceToken.spellForm){bodyToken={...sourceToken};delete bodyToken.spellForm;bodyContext=await readCombatEffectContext(tx,{db,doc,roomCode,token:bodyToken,context});}
  const result=planRepeatAttackActivation({actor,actorKind:sourceKind,actorId:sourceActorId,declaration,sourceToken,target,effects:[...effects.effects,...(bodyContext?.effects||[])],inactiveEffectIds:effects.inactiveEffectIds,savedEconomy:economySnap?.exists()?economySnap.data():{},context,userUid,atMillis:Date.now(),random});
  if(result.alreadyApplied)return result;
  await prepareConditionActionGuard(tx,{db,doc,roomCode,token:sourceToken,before:actor,after:result.actor,actorKind:sourceKind,context});
  if(bodyContext&&sourceBody&&result.request){const bodyKind=reactionActorKey(sourceToken).split(':')[0],after=copy(sourceBody);after[field(bodyKind)]={...(after[field(bodyKind)]||{}),spellOutcomes:[...(after[field(bodyKind)]?.spellOutcomes||[]),result.request]};await prepareConditionActionGuard(tx,{db,doc,roomCode,token:bodyToken,before:sourceBody,after,actorKind:bodyKind,context});}
  if(ownerRequest){const rows=result.actor.combat.spellRepeatAttackRequests,index=rows.findIndex(row=>row.id===ownerRequest.id);rows[index]=settleRepeatAttackRequest(ownerRequest,{status:'applied',byUid:userUid,requestId:result.requestId,weaponRevision:result.state.revision,approvedDeclaration:declaration});}
  const markerRows=await advanceRepeatAttackMarker(room,state,result.state,result.request);
  const roomRevision=nextRepeatAttackRoomRevision(room),revision=actor.revision??0;if(!Number.isSafeInteger(revision)||revision<0||revision>=Number.MAX_SAFE_INTEGER)throw Error('The caster revision needs DM review.');
  assertScope();
  tx.update(roomRef,{spellRepeatAttackRevision:roomRevision,spellRepeatAttackMarkers:markerRows});
  tx.update(sourceRef,{[field(sourceKind)]:result.actor[field(sourceKind)],revision:revision+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  if(result.economy)tx.set(economyRef,{...toCombatTurnDocument(result.economy),updatedAt:serverTimestamp()});
  return {alreadyApplied:false,requestId:result.requestId,effectId:result.state.id,revision:result.state.revision};
 });
}
