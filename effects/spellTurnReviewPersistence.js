import {runActorTransaction} from '../combat/actorTransaction.js';
import {captureSpellTurnAnchor,prepareSpellTurnExpiry} from '../combat/spellTurnClock.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {normalizeEffectInstance,serializeEffectInstance} from './effectModel.js';
import {prepareConditionMutation} from './conditionPersistence.js';
import {SPELL_TURN_REVIEW_DEFINITION,isSpellTurnReviewHistoryRecord,normalizeSpellTurnReviewHistory,spellTurnReviewSignature,spellTurnReviewSnapshot} from './spellTurnReviewModel.js';
const id=value=>typeof value==='string'&&value.length>0&&value.length<=160&&!value.includes('/');
const actorKey=token=>token?.linkedCharacterId?'characters:'+token.linkedCharacterId:token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'token:'+token?.id;

export async function resolveSpellTurnReview({db,doc,runTransaction,serverTimestamp,roomCode,userUid,effectId,reviewId,decision,expectedSignature,getCurrentScope=()=>({roomCode,userUid}),now=Date.now}={}){
 if(!id(roomCode)||!id(userUid)||!id(effectId)||!id(reviewId)||!['keep','end','reanchor'].includes(decision?.action)||typeof decision.reason!=='string'||!decision.reason.trim()||decision.reason.length>1000||typeof expectedSignature!=='string'||!expectedSignature)throw Error('Choose a timing decision and record its reason.');
 const receiptId='turn-review-'+reviewId,scope=()=>{const value=getCurrentScope();if(value.roomCode!==roomCode||value.userUid!==userUid)throw Error('The room or account changed.');},stamp=now();
 if(!Number.isSafeInteger(stamp)||stamp<0)throw Error('Confirm the decision time before recording it.');
 return runActorTransaction({db,doc,runTransaction,roomCode,userUid,getCurrentScope},async(tx,captureActorRevision)=>{
  scope();const roomRef=doc(db,'rooms',roomCode),effectRef=doc(db,'rooms',roomCode,'effects',effectId),receiptRef=doc(db,'rooms',roomCode,'effects',receiptId),[roomSnap,storedSnap,priorSnap]=await Promise.all([tx.get(roomRef),tx.get(effectRef),tx.get(receiptRef)]);
  if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw Error('Only the current room DM can record a timing decision.');
  if(priorSnap.exists()){const prior=normalizeSpellTurnReviewHistory(priorSnap.data().timing?.spellTurnReview);if(!prior||prior.effectId!==effectId||prior.action!==decision.action||prior.reason!==decision.reason.trim()||prior.action==='reanchor'&&(prior.nextTurn!==decision.nextTurn||prior.expectedTurn.combatSerial!==decision.expectedTurn?.combatSerial||prior.expectedTurn.revision!==decision.expectedTurn?.revision))throw Error('That timing decision identity was already used for a different choice.');scope();return {alreadyRecorded:true,action:prior.action,history:prior,record:storedSnap.exists()?normalizeEffectInstance({...storedSnap.data(),id:effectId}):null};}
  const raw=storedSnap.exists()?storedSnap.data():null,record=raw&&normalizeEffectInstance({...raw,id:effectId});
  if(!record||isSpellTurnReviewHistoryRecord(record)||!record.spell)throw Error('The spell effect no longer exists or needs a different review.');
  if(spellTurnReviewSignature(record)!==expectedSignature)throw Error('This effect changed. Review its current ending before recording another decision.');
  const room=roomSnap.data(),before=spellTurnReviewSnapshot(record,raw);let next=record,target=null;
  if(decision.action==='reanchor'){
   if(!/^until-(start|end)-(source|target)-turn$/.test(record.duration.mode)||!room.initiativeState?.combatActive||room.spellTurns?.schemaVersion!==1||!Number.isFinite(room.worldTime))throw Error('Track the current creature turns before choosing a new ending. You can keep the effect for review or end it now.');
   const expected=decision.expectedTurn;if(!expected||expected.combatSerial!==room.spellTurns.combatSerial||expected.revision!==room.spellTurns.revision||expected.currentCombatantId!==room.initiativeState.currentCombatantId)throw Error('The turn changed. Review the current turn before choosing its ending.');
   if(typeof decision.nextTurn!=='boolean')throw Error('Choose whether this turn ending should be skipped.');
   const ids=[...new Set([record.sourceId,record.targetTokenId])];if(ids.some(value=>!id(value)))throw Error('The spell source or target needs DM review.');
   const tokens=new Map();for(const tokenId of ids){const snap=await tx.get(doc(db,'rooms',roomCode,'tokens',tokenId));if(!snap.exists()||snap.data().visibility==='dm')throw Error('This timing correction needs its public source and target tokens. Keep it for review or end it now.');tokens.set(tokenId,{...snap.data(),id:tokenId});}
   const source=tokens.get(record.sourceId),affected=tokens.get(record.targetTokenId),sourceKey=record.spell.sourceActorKey,targetKey=record.spell.targetActorKey;
   if(actorKey(source)!==sourceKey||actorKey(affected)!==targetKey||source.spellForm||affected.spellForm)throw Error('The casting or affected creature changed. End the older effect and cast it again.');
   const request=captureSpellTurnAnchor({turnTimingVersion:1,sourceTokenId:source.id,targets:[{tokenId:affected.id,...(affected.linkedCharacterId?{characterId:affected.linkedCharacterId}:affected.linkedMonsterId||affected.linkedMonster?.id?{monsterId:affected.linkedMonsterId||affected.linkedMonster.id}:{})}],castingContext:{worldTime:room.worldTime}},room,sourceKey),expiry=prepareSpellTurnExpiry(request,{duration:record.duration.mode,nextTurn:decision.nextTurn},request.targets[0]);
   if(!expiry)throw Error('A known source or target turn is required for this correction.');
   next=normalizeEffectInstance({...record,duration:{...record.duration,expiresAtTurnCounter:null,expiresAtWorldTime:room.worldTime+6},spell:{...record.spell,turnExpiryNeedsReview:false,saveConsumptionNeedsReview:false,turnExpiry:expiry}});
   target=await prepareConditionMutation(tx,{db,doc,roomCode,userUid,record:next,serverTimestamp,captureActorRevision});next=target.record||next;
  }else if(decision.action==='end')target=await prepareConditionMutation(tx,{db,doc,roomCode,userUid,record,remove:true,serverTimestamp,captureActorRevision});
  const history={version:1,id:reviewId,effectId,userUid,action:decision.action,reason:decision.reason.trim(),decidedAtMillis:stamp,nextTurn:decision.action==='reanchor'&&decision.nextTurn===true,expectedTurn:decision.action==='reanchor'?{combatSerial:decision.expectedTurn.combatSerial,revision:decision.expectedTurn.revision}:null,before,after:decision.action==='end'?null:spellTurnReviewSnapshot(next)};
  const receipt=normalizeEffectInstance({id:receiptId,definitionId:SPELL_TURN_REVIEW_DEFINITION,name:('[History] '+record.name).slice(0,120),type:'other',description:history.reason,roomCode,sourceId:record.sourceId,targetTokenId:record.targetTokenId,duration:{mode:'permanent'},timing:{spellTurnReview:history},modifiers:[],tags:['spell-history'],createdByUid:userUid,createdAtMillis:stamp,updatedAtMillis:stamp});
  scope();
  if(decision.action==='end')tx.delete(effectRef);
  else if(decision.action==='reanchor'){
   const serialized=serializeEffectInstance(next),saved={...cloneFirestoreData(raw),...serialized,timing:{...cloneFirestoreData(raw.timing||{}),...serialized.timing,spell:{...cloneFirestoreData(raw.spell||raw.timing?.spell||{}),...next.spell,turnExpiryNeedsReview:next.spell.turnExpiryNeedsReview===true,saveConsumptionNeedsReview:next.spell.saveConsumptionNeedsReview===true}},updatedAt:serverTimestamp(),updatedAtMillis:stamp};delete saved.spell;tx.set(effectRef,saved);
  }
  tx.set(receiptRef,{...serializeEffectInstance(receipt),updatedAt:serverTimestamp()});target?.write?.();
  return {alreadyRecorded:false,action:decision.action,history,record:decision.action==='end'?null:next,target};
 });
}
