import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {isSpellOutcomeRequest} from './spellOutcomes.js';
import {decideSpellFollowUp,spellFollowUpSignature} from './spellFollowUps.js';
const identifier=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
// The room revision is a DM-only write. Owning the casting character does not
// authorize a player to impersonate the DM on their otherwise writable actor.
export async function recordSpellFollowUp(d){
 if(!['characters','monsters'].includes(d.sourceKind)||!identifier(d.sourceActorId)||!identifier(d.requestId))throw Error('Choose a saved spell secondary effect.');
 const commandId=d.commandId||globalThis.crypto.randomUUID(),atMillis=Date.now();
 const assertScope=()=>{const scope=d.getCurrentScope?.()||d;if(scope.roomCode!==d.roomCode||scope.userUid!==d.userUid)throw Error('The room or account changed. No secondary effect was recorded.');};
 return runActorTransaction(d,async(tx,captureRevision)=>{
  assertScope();const roomRef=d.doc(d.db,'rooms',d.roomCode),actorRef=d.doc(d.db,'rooms',d.roomCode,d.sourceKind,d.sourceActorId);
  const [roomSnap,actorSnap]=await Promise.all([tx.get(roomRef),tx.get(actorRef)]);
  if(!roomSnap.exists()||roomSnap.data().dmUid!==d.userUid)throw Error('Only the current room DM can record secondary effects.');
  if(!actorSnap.exists()||actorSnap.data().visibility==='dm')throw Error('This public casting creature needs DM review.');
  captureRevision(actorSnap);const actor=cloneFirestoreData(actorSnap.data()),field=d.sourceKind==='characters'?'combat':'spellcasting',state=actor[field],request=state?.spellOutcomes?.find(row=>row?.id===d.requestId);
  if(!isSpellOutcomeRequest(request)||request.sourceCollection!=='tokens'||!request.followUps||spellFollowUpSignature(d.expectedFollowUps)!==spellFollowUpSignature(request.followUps))throw Error('The saved secondary rules changed. Refresh and review them again.');
  if(request.followUps.version===2){let changed=false;for(const target of request.followUps.targets){const current=await tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',target.tokenId));const token=current.exists()?current.data():null;if(!token||token.visibility==='dm'||String(token.linkedCharacterId||'')!==target.characterId||String(token.linkedMonsterId||token.linkedMonster?.id||'')!==target.monsterId||String(token.sceneId||'')!==target.sceneId||String(token.floorId||'')!==target.floorId)changed=true;}if(changed&&!String(d.contextReview||'').trim())throw Error('The affected target or body changed. Record the current facts in a DM context review.');}
  const result=decideSpellFollowUp(request,{taskId:d.taskId,commandId,byUid:d.userUid,outcome:d.outcome,summary:d.summary,reviewedRules:d.reviewedRules,contextReview:d.contextReview||'',atMillis,method:d.method,worldTime:roomSnap.data().worldTime,concentration:state.concentration??null});
  if(result.alreadyRecorded)return {changed:false,record:result.record};
  const room=roomSnap.data();if(request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId&&!String(d.contextReview||'').trim())throw Error(request.followUps.version===2?'The current map changed. Record a DM context review of the saved targets.':'The current map changed. Record a DM context review of the saved cast area.');
  const revision=room.spellFollowUpRevision??0;if(!Number.isSafeInteger(revision)||revision<0||revision>=Number.MAX_SAFE_INTEGER)throw Error('The room secondary-effect history needs DM review.');
  state.spellOutcomes[state.spellOutcomes.indexOf(request)]=result.record;assertScope();
  tx.update(actorRef,{[field]:state,revision:(Number(actorSnap.data().revision)||0)+1,updatedAtMillis:atMillis,updatedAt:d.serverTimestamp()});
  tx.update(roomRef,{spellFollowUpRevision:revision+1,updatedAt:d.serverTimestamp()});
  return {changed:true,record:result.record};
 });
}
