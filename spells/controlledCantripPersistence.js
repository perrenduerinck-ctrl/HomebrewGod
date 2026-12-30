import {prepareControlledSpellAttack} from './controlledSpellAttackPersistence.js';
import {reviewGuidedCompanionOperation} from './guidedCompanionPersistence.js';
import {cloneFirestoreData as clone} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {isGuidedSpellCast,guidedSpellCastEnding,decideGuidedSpellCast} from './guidedSpellCasts.js';
import {validControlledCantrip} from './controlledCantripProfiles.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {getCombatActionBlockReason} from '../effects/combatRules.js';
import {clearConcentrationForSpell} from '../combat/concentrationChecks.js';
import {optionalRollSignature} from '../combat/optionalRollBonuses.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../combat/actionEconomy.js';
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const linked=token=>token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId||token.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
export function controlledCantripHistory(room={}){
 const rows=room.controlledCantripEvents||[];
 if(!Array.isArray(rows)||rows.length>128||new Set(rows.map(row=>row?.id)).size!==rows.length||rows.some(row=>!row||row.version!==1||!['id','requestId','sourceActorId','byUid'].every(key=>id(row[key]))||!['characters','monsters'].includes(row.sourceKind)||!id(row.operation)||typeof row.intent!=='string'||!row.intent||typeof row.summary!=='string'||!row.summary.trim()||row.summary.length>3000||!['free','action','bonus'].includes(row.cost)||!Number.isSafeInteger(row.atMillis)||row.atMillis<0||(row.attackRequestId!==undefined||row.attackSignature!==undefined)&&(!id(row.attackRequestId)||typeof row.attackSignature!=='string'||!row.attackSignature||row.attackSignature.length>12000)))throw Error('The controlled spell history needs DM review.');
 return rows;
}
export async function recordControlledCantripAction(d){
 if(!['characters','monsters'].includes(d.sourceKind)||!['sourceActorId','requestId','commandId','operation'].every(key=>id(d[key]))||d.reviewedRules!==true||typeof d.summary!=='string'||!d.summary.trim()||d.summary.length>3000)throw Error('Review the spell limits and record its actual location, interaction or ending.');
 const intent=optionalRollSignature({sourceKind:d.sourceKind,sourceActorId:d.sourceActorId,requestId:d.requestId,operation:d.operation,summary:d.summary.trim(),...(d.contextReview?{contextReview:d.contextReview}:{}),...(d.companionReview!==undefined?{companionReview:d.companionReview}:{}),...(d.operation==='hurl'?{targetTokenId:d.targetTokenId||'',reviewedDistanceFeet:d.reviewedDistanceFeet??null,reviewedCharacterLevel:d.reviewedCharacterLevel??null}:{})});
 const randomValues=[];let cursor=0;const random=()=>randomValues[cursor]??(randomValues[cursor]=(d.random||Math.random)());
 try{return await runActorTransaction(d,async(tx,capture)=>{
  cursor=0;const draw=()=>{const value=random();cursor++;return value;};
  const scope=()=>{const now=d.getCurrentScope?.()||d;if(now.roomCode!==d.roomCode||now.userUid!==d.userUid)throw Error('The room or account changed.');};scope();
  const roomRef=d.doc(d.db,'rooms',d.roomCode),sourceRef=d.doc(d.db,'rooms',d.roomCode,d.sourceKind,d.sourceActorId),[roomSnap,sourceSnap]=await Promise.all([tx.get(roomRef),tx.get(sourceRef)]);
  if(!roomSnap.exists()||roomSnap.data().dmUid!==d.userUid)throw Error('Only the current room DM can approve controlled spell actions.');
  const room=roomSnap.data(),rows=controlledCantripHistory(room),prior=rows.find(row=>row.id===d.commandId);
  if(prior){if(prior.intent!==intent)throw Error('This spell action command belongs to another choice.');return {alreadyRecorded:true,receipt:clone(prior)};}
  if(!sourceSnap.exists()||sourceSnap.data().visibility==='dm')throw Error('Use a current public caster for this shared control.');capture(sourceSnap);
  const actor=clone(sourceSnap.data()),state=d.sourceKind==='characters'?(actor.combat||={}):(actor.spellcasting||={}),index=state.spellOutcomes?.findIndex(row=>row.id===d.requestId),request=index>=0?state.spellOutcomes[index]:null;
  if(!isGuidedSpellCast(request)||request.sourceActorKey!==d.sourceKind+':'+d.sourceActorId||request.guided.context.roomCode!==d.roomCode||request.guided.status!=='active'||guidedSpellCastEnding(request,state,{worldTime:room.worldTime})||!validControlledCantrip(request.guided.mode?.mode.control))throw Error('This controlled spell ended or needs a current reviewed cast.');
  const operation=request.guided.mode.mode.control.operations.find(row=>row.id===d.operation);if(!operation)throw Error('Choose an operation from the original spell profile.');
  await reviewGuidedCompanionOperation(tx,{d,request});
  const observation=request.guided.mode.mode.control.contextPolicy==='dm-observation'||request.guided.mode.version===3;
  const fixed=request.guided.mode.mode.control.contextPolicy==='dm-fixed-effect'||request.guided.mode.version===3&&operation.cost==='free';
  const tokenSnap=request.sourceTokenId?await tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',request.sourceTokenId)):null,token=tokenSnap?.data();
  if(request.guided.mode.version===3&&operation.cost!=='free'&&!tokenSnap?.exists())throw Error('A new servant command needs its actual mapped caster; a context review cannot replace the casting body.');
  if(!fixed&&tokenSnap?.exists()&&(token.visibility==='dm'||token.spellForm||linked(token)!==request.sourceActorKey))throw Error('The caster or map changed. Use the actual public caster for this shared spell; private or transformed bodies need separate DM resolution.');
  const changed=(!fixed&&(!tokenSnap?.exists()||String(token.sceneId||'')!==request.sceneId||String(token.floorId||'')!==request.floorId))||request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId;
  if(changed&&(!(observation||fixed)||typeof d.contextReview!=='string'||!d.contextReview.trim()||d.contextReview.length>500))throw Error('The caster or map changed. Record the actual DM location/context review for this observation, or use the spell ending workflow.');
  if(d.contextReview!==undefined&&(typeof d.contextReview!=='string'||d.contextReview.length>500))throw Error('Keep the DM context review within 500 characters.');
  if(!tokenSnap?.exists()&&operation.cost!=='free'&&room.initiativeState?.combatActive)throw Error('An action-costed observation needs the caster’s actual mapped current turn.');
  // A passive fixed effect or existing force task is independent of its caster's body and turn.
  // It never reads or copies a moved/private/relinked caster token into history.
  const actualToken=!fixed&&tokenSnap?.exists()?{...token,id:request.sourceTokenId}:{};
  const context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns},effects=!fixed&&tokenSnap?.exists()?await readCombatEffectContext(tx,{db:d.db,doc:d.doc,roomCode:d.roomCode,token:actualToken,context}):{effects:[],inactiveEffectIds:[]};
  const blocked=!fixed&&getCombatActionBlockReason({actor,token:actualToken,effects:effects.effects,inactiveEffectIds:effects.inactiveEffectIds,resource:operation.cost});if(blocked)throw Error(blocked);
  let economy,economyRef;
  if(operation.cost!=='free'&&context.initiative.combatActive){
   if(context.initiative.currentCombatantId!==request.sourceTokenId)throw Error('Use this control during the actual caster’s turn.');
   economyRef=d.doc(d.db,'rooms',d.roomCode,'combatTurns',request.sourceTokenId);const saved=await tx.get(economyRef),synced=synchronizeActionEconomy(saved.exists()?saved.data():{},context.initiative,request.sourceTokenId),hydrated=hydrateActorSpellTurnState(synced,state.spellTurnState,synced.turnKey);
   economy=applyActionEconomyCommand(hydrated,{type:'controlled-spell',resource:operation.cost,actorUid:d.userUid});state.spellTurnState=toActorSpellTurnState(economy);
  }
  const launch=d.operation==='hurl'&&request.guided.mode.mode.control.attack?await prepareControlledSpellAttack(tx,{d,room,actor,request,commandId:d.commandId,capture,random:draw,sourceToken:{...token,id:request.sourceTokenId}}):null;
  const atMillis=Date.now(),receipt={version:1,id:d.commandId,requestId:d.requestId,sourceKind:d.sourceKind,sourceActorId:d.sourceActorId,operation:d.operation,cost:operation.cost,intent,summary:d.summary.trim()+(d.contextReview?'\nDM context review: '+d.contextReview.trim():''),byUid:d.userUid,atMillis,...(launch?.receiptFields||{})};
  if(operation.ends){state.spellOutcomes[state.spellOutcomes.findIndex(row=>row.id===request.id)]=decideGuidedSpellCast(request,{commandId:d.commandId,byUid:d.userUid,outcome:'end',summary:receipt.summary,reviewedRules:true,atMillis}).record;if(request.concentration)clearConcentrationForSpell(state,request.spellId,request.concentrationStartedAtMillis);}
  if(receipt.summary.length>3000)throw Error('Keep the combined spell result and DM context review within 3000 characters.');
  const next=[...rows,receipt];if(next.length>128||new TextEncoder().encode(JSON.stringify(next)).length>250000)throw Error('Retain and archive the full controlled spell history before adding more actions.');scope();
  tx.update(sourceRef,{[d.sourceKind==='characters'?'combat':'spellcasting']:state,revision:(Number(sourceSnap.data().revision)||0)+1,updatedAtMillis:atMillis,updatedAt:d.serverTimestamp()});
  if(economy)tx.set(economyRef,{...toCombatTurnDocument(economy),updatedAt:d.serverTimestamp()});
  tx.update(roomRef,{controlledCantripEvents:next,updatedAt:d.serverTimestamp()});return {alreadyRecorded:false,receipt};
 });}catch(error){
  // Optimistic web transactions can read an older room receipt list and a
  // newer spent turn before reaching their commit/retry boundary. Recover only
  // a proven identical committed command; never grant or retry another action.
  if(!/^No (?:Action|Bonus Action) remains this turn\.$/i.test(error.message||''))throw error;
  try{
   const prior=await d.runTransaction(d.db,async tx=>{
    const current=d.getCurrentScope?.()||d;if(current.roomCode!==d.roomCode||current.userUid!==d.userUid)return null;
    const snap=await tx.get(d.doc(d.db,'rooms',d.roomCode));if(!snap.exists()||snap.data().dmUid!==d.userUid)return null;
    const receipt=controlledCantripHistory(snap.data()).find(row=>row.id===d.commandId&&row.intent===intent&&row.byUid===d.userUid);
    const after=d.getCurrentScope?.()||d;return after.roomCode===d.roomCode&&after.userUid===d.userUid&&receipt?clone(receipt):null;
   });
   if(prior)return {alreadyRecorded:true,receipt:prior};
  }catch{/* A failed proof never converts an action failure into success. */}
  throw error;
 }
}
