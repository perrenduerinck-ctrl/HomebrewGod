import {prepareGuidedSocialEvent} from './socialInfluenceEvents.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {assertCastInterruptionReleased,castInterruptionRows,finishCastInterruption} from '../combat/castInterruptions.js';
import {clearConcentrationForSpell} from '../combat/concentrationChecks.js';
import {activateGuidedSpellMode,isGuidedSpellCast,decideGuidedSpellCast,stopGuidedSpellCast,guidedSpellCastEnding} from './guidedSpellCasts.js';
const copy=cloneFirestoreData;
const note=value=>typeof value==='string'&&value.trim().length>0&&value.length<=500;
const stateFor=(actor,kind)=>kind==='characters'?(actor.combat ||= {}):(actor.spellcasting ||= {});
const tokenKey=token=>token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId||token.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';

// A room write accompanies every decision: owners cannot impersonate their DM
// just by passing the DM uid when updating an otherwise writable actor document.
export async function recordGuidedSpellDecision(d){
 const commandId=d.commandId||globalThis.crypto.randomUUID(),atMillis=Date.now();
 if(!['characters','monsters'].includes(d.sourceKind)||typeof d.sourceActorId!=='string'||!d.sourceActorId||d.sourceActorId.includes('/')||typeof d.requestId!=='string'||!d.requestId)throw Error('Choose a saved guided cast.');
 const assertScope=()=>{const current=d.getCurrentScope?.()||d;if(current.roomCode!==d.roomCode||current.userUid!==d.userUid)throw Error('The room or account changed. No guided decision was recorded.');};
 return runActorTransaction(d,async(tx,captureRevision)=>{
  assertScope();
  const roomRef=d.doc(d.db,'rooms',d.roomCode),sourceRef=d.doc(d.db,'rooms',d.roomCode,d.sourceKind,d.sourceActorId);
  const [roomSnap,sourceSnap]=await Promise.all([tx.get(roomRef),tx.get(sourceRef)]);
  if(!roomSnap.exists()||roomSnap.data().dmUid!==d.userUid)throw Error('Only the current room DM can record guided spell decisions.');
  if(!sourceSnap.exists())throw Error('The casting creature no longer exists.');captureRevision(sourceSnap);
  const room=roomSnap.data(),actor=copy(sourceSnap.data()),state=stateFor(actor,d.sourceKind),index=state.spellOutcomes?.findIndex(row=>row?.id===d.requestId),request=index>=0?state.spellOutcomes[index]:null;
  if(!isGuidedSpellCast(request)||request.sourceActorKey!==d.sourceKind+':'+d.sourceActorId||request.guided.context.roomCode!==d.roomCode||actor.visibility==='dm')throw Error('This saved guided cast or its public source needs DM review.');
  const ending=guidedSpellCastEnding(request,state,{worldTime:room.worldTime});
  let decision,contextReview='';
  if(d.sync===true){
   if(!ending)return {changed:false,record:copy(request)};
   decision={commandId,byUid:d.userUid,...ending,atMillis};
  }else{
   const prior=request.guided.decisions.find(row=>row.commandId===commandId);
   if(prior){const summary=String(d.summary||'').trim()+(note(d.contextReview)?'\nDM context review: '+d.contextReview.trim():'');const result=decideGuidedSpellCast(request,{commandId,byUid:d.userUid,outcome:d.outcome,summary,reviewedRules:d.reviewedRules,atMillis});return {changed:false,...result};}
   if(ending)throw Error('This spell ended. Refresh its duration or concentration tracking before recording an outcome.');
   if(request.sourceTokenId){
    const tokenSnap=await tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',request.sourceTokenId)),token=tokenSnap.data();
    if(!tokenSnap.exists()||token.visibility==='dm'||tokenKey(token)!==request.sourceActorKey||String(token.sceneId||'')!==request.sceneId||String(token.floorId||'')!==request.floorId)contextReview='The casting token or its location changed.';
   }
   if(request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId)contextReview+=' The current map changed.';
   if(contextReview&&!note(d.contextReview))throw Error(contextReview.trim()+' Record the DM context review to continue.');
   if(d.contextReview&&!note(d.contextReview))throw Error('Keep the DM context review within 500 characters.');
   const summary=String(d.summary||'').trim()+(note(d.contextReview)?'\nDM context review: '+d.contextReview.trim():'');
   decision={commandId,byUid:d.userUid,outcome:d.outcome,summary,reviewedRules:d.reviewedRules,atMillis};
   if(request.status==='pending'&&d.outcome!=='cancelled')assertCastInterruptionReleased(castInterruptionRows(room),d.sourceKind,d.sourceActorId,request);
  }
  const dismiss=d.sync===true||d.outcome==='cancelled',closed=finishCastInterruption(room,d.sourceKind,d.sourceActorId,request,{dismiss});
  const result=d.sync===true?stopGuidedSpellCast(request,decision):decideGuidedSpellCast(request,decision);
  const next=result.record,socialRows=await prepareGuidedSocialEvent(tx,{db:d.db,doc:d.doc,roomCode:d.roomCode,room,request,next,userUid:d.userUid,commandId});if(closed.receipt)next.interruption=closed.receipt;
  if(next.guided.status!=='active'&&next.concentration)clearConcentrationForSpell(state,next.spellId,next.concentrationStartedAtMillis);
  state.spellOutcomes=activateGuidedSpellMode(state.spellOutcomes,index,next,{commandId,byUid:d.userUid,atMillis,worldTime:room.worldTime});assertScope();
  const revision=room.guidedSpellDecisionRevision??0;if(!Number.isSafeInteger(revision)||revision<0||revision>=Number.MAX_SAFE_INTEGER)throw Error('The room decision history needs DM review.');
  tx.update(sourceRef,{[d.sourceKind==='characters'?'combat':'spellcasting']:state,revision:(Number(sourceSnap.data().revision)||0)+1,updatedAtMillis:atMillis,updatedAt:d.serverTimestamp()});
  tx.update(roomRef,{...(socialRows?{socialInfluences:socialRows}:{}),...(closed.receipt?{castInterruptions:closed.rows}:{}),guidedSpellDecisionRevision:revision+1,updatedAt:d.serverTimestamp()});
  return {changed:true,record:copy(next)};
 });
}
