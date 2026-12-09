import {runActorTransaction} from '../combat/actorTransaction.js';
import {reactionActorKey,reactionOwnerKey} from '../combat/reactionWindows.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {getCombatActionBlockReason} from '../effects/combatRules.js';
import {validRepeatAttackState} from './spellRepeatAttacks.js';
import {nextRepeatAttackRoomRevision} from './spellRepeatAttackResults.js';
import {assertRepeatAttackMarkerState} from './spellRepeatAttackMarkers.js';
import {repeatAttackOwnerDeclaration,readRepeatAttackRequests,findRepeatAttackRequestReplay,createRepeatAttackRequest,queueRepeatAttackRequest,settleRepeatAttackRequest} from './spellRepeatAttackRequests.js';

const copy=structuredClone;
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const field=kind=>kind==='characters'?'combat':'spellcasting';
const revision=actor=>{if(!Number.isSafeInteger(actor.revision)||actor.revision<0||actor.revision>=Number.MAX_SAFE_INTEGER)throw Error('The caster revision needs review.');return actor.revision+1;};
function dependencies(d){
 if(!d||![d.roomCode,d.userUid,d.sourceActorId].every(id))throw Error('Choose a valid room and owned character.');
 const getCurrentScope=d.getCurrentScope||(()=>({roomCode:d.roomCode,userUid:d.userUid}));
 return {...d,sourceKind:'characters',getCurrentScope,assertScope:()=>{const current=getCurrentScope();if(current.roomCode!==d.roomCode||current.userUid!==d.userUid)throw Error('The room or account changed before this weapon request was saved.');}};
}

// This owner-writable record is a declaration, never proof of DM approval.
// It stores no damage roll and changes no weapon position or combat resources.
export async function submitRepeatSpellAttackRequest(input){
 const d=dependencies(input),{db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceActorId,assertScope}=d,desired=repeatAttackOwnerDeclaration(d.declaration);
 return runActorTransaction(d,async(tx,capture)=>{
  const roomRef=doc(db,'rooms',roomCode),sourceRef=doc(db,'rooms',roomCode,'characters',sourceActorId),[roomSnap,sourceSnap]=await Promise.all([tx.get(roomRef),tx.get(sourceRef)]);assertScope();capture(sourceSnap);
  if(!roomSnap.exists()||!sourceSnap.exists())throw Error('The caster or room is no longer available.');
  const room=roomSnap.data(),actor=copy(sourceSnap.data()),state=actor.combat||{};
  if(actor.ownerUid!==userUid||actor.visibility==='dm')throw Error('Only this public character’s owner can submit its spell-weapon request.');
  const replay=findRepeatAttackRequestReplay(state,desired,userUid);if(replay)return {alreadyQueued:true,request:copy(replay)};
  const weapons=state.spellRepeatAttacks;if(!Array.isArray(weapons)||weapons.length>16||weapons.some(weapon=>!validRepeatAttackState(weapon)||weapon.sourceActorKey!=='characters:'+sourceActorId))throw Error('The character’s active spell weapons need DM review.');
  const weapon=weapons.find(row=>row.id===desired.effectId);if(!weapon)throw Error('This weapon was ended or replaced.');
  await assertRepeatAttackMarkerState(room,weapon);
  async function token(tokenId){const snap=await tx.get(doc(db,'rooms',roomCode,'tokens',tokenId));if(!snap.exists()||snap.data().visibility==='dm')throw Error('Choose a current public caster and creature.');return {...copy(snap.data()),id:tokenId};}
  async function publicBody(value){
   for(const key of new Set([reactionActorKey(value),reactionOwnerKey(value)].filter(Boolean))){
    if(key==='characters:'+sourceActorId){if(value.spellForm&&actor.combat?.activeSpellForm?.id!==value.spellForm.id)throw Error('The current caster transformation changed.');continue;}
    const split=key.indexOf(':'),kind=key.slice(0,split),actorId=key.slice(split+1);if(!['characters','monsters'].includes(kind)||!id(actorId))throw Error('This creature link needs DM review.');
    const snap=await tx.get(doc(db,'rooms',roomCode,kind,actorId));if(!snap.exists()||snap.data().visibility==='dm')throw Error('This creature needs private DM resolution.');if(value.spellForm&&key===reactionOwnerKey(value)&&snap.data()[field(kind)]?.activeSpellForm?.id!==value.spellForm.id)throw Error('The target transformation changed.');
   }
  }
  const sourceToken=await token(weapon.sourceTokenId);if(sourceToken.ownerUid!==userUid||reactionOwnerKey(sourceToken)!=='characters:'+sourceActorId)throw Error('You must own the current caster token and character.');await publicBody(sourceToken);
  const target=desired.targetTokenId?await token(desired.targetTokenId):null;if(target)await publicBody(target);
  const context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns},effects=await readCombatEffectContext(tx,{db,doc,roomCode,token:sourceToken,context});let bodyEffects=[];
  if(sourceToken.spellForm){const bodyToken={...sourceToken};delete bodyToken.spellForm;bodyEffects=(await readCombatEffectContext(tx,{db,doc,roomCode,token:bodyToken,context})).effects;}
  const blocked=getCombatActionBlockReason({actor,token:sourceToken,effects:[...effects.effects,...bodyEffects],inactiveEffectIds:effects.inactiveEffectIds,resource:weapon.profile.action==='bonus-action'?'bonus':'action'});if(blocked)throw Error(blocked);
  const request=createRepeatAttackRequest({state:weapon,actorState:state,sourceToken,target,room,userUid,declaration:desired}),queued=queueRepeatAttackRequest(state,request);if(queued.alreadyQueued)return queued;
  assertScope();tx.update(sourceRef,{combat:state,revision:revision(actor),updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});return queued;
 });
}

export async function closeRepeatSpellAttackRequest(input){
 const d=dependencies(input),{db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceActorId,assertScope}=d;
 if(!id(d.requestId)||!['cancelled','rejected'].includes(d.status)||typeof d.reason!=='string'||!d.reason.trim()||d.reason.length>500)throw Error('Record why this spell-weapon request is closing.');
 return runActorTransaction(d,async(tx,capture)=>{
  const roomRef=doc(db,'rooms',roomCode),sourceRef=doc(db,'rooms',roomCode,'characters',sourceActorId),[roomSnap,sourceSnap]=await Promise.all([tx.get(roomRef),tx.get(sourceRef)]);assertScope();capture(sourceSnap);
  if(!roomSnap.exists()||!sourceSnap.exists())throw Error('This spell-weapon request is unavailable.');const room=roomSnap.data(),actor=copy(sourceSnap.data()),isDm=room.dmUid===userUid,state=actor.combat||{};
  if(!isDm&&(actor.ownerUid!==userUid||d.status!=='cancelled'))throw Error('Only the owner may cancel, and only the DM may reject this request.');
  const request=readRepeatAttackRequests(state).find(row=>row.id===d.requestId);if(!request)return {alreadyResolved:true};if(!isDm&&request.requesterUid!==userUid)throw Error('This request belongs to another player.');if(request.status!=='pending')return {alreadyResolved:true,request:copy(request)};
  const settled=settleRepeatAttackRequest(request,{status:d.status,byUid:userUid,reason:d.reason});state.spellRepeatAttackRequests[state.spellRepeatAttackRequests.indexOf(request)]=settled;
  const nextRoomRevision=isDm?nextRepeatAttackRoomRevision(room):null;assertScope();if(isDm)tx.update(roomRef,{spellRepeatAttackRevision:nextRoomRevision});tx.update(sourceRef,{combat:state,revision:revision(actor),updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});return {alreadyResolved:false,request:copy(settled)};
 });
}
