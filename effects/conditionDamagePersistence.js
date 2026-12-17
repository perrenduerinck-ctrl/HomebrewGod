import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {normalizeEffectInstance,serializeEffectInstance} from './effectModel.js';
import {pendingConditionDamageEvents,compactConditionDamageHistory,validConditionDamageEvent} from './conditionDamageEvents.js';

const actorKey=token=>token.spellForm?token.spellForm.originalActorKind+':'+token.spellForm.originalActorId:token.linkedCharacterId?'characters:'+token.linkedCharacterId:(token.linkedMonsterId||token.linkedMonster?.id)?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
// Damage and this cleanup may commit separately for player-owned HP changes.
// The saved event makes a disconnected DM's later cleanup explicit and replayable.
export async function resolveConditionDamageEvent(deps){
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceKind,sourceActorId,eventId,getCurrentScope=()=>({roomCode,userUid})}=deps;
 if(!['characters','monsters'].includes(sourceKind)||!sourceActorId||sourceActorId.includes('/'))throw Error('Choose a saved damaged creature.');
 const key=sourceKind+':'+sourceActorId,stateKey=sourceKind==='characters'?'combat':'spellcasting';
 return runActorTransaction({...deps},async(tx,capture)=>{
  const scope=()=>{const current=getCurrentScope();if(current.roomCode!==roomCode||current.userUid!==userUid)throw Error('The room or account changed.');};scope();
  const roomRef=doc(db,'rooms',roomCode),room=await tx.get(roomRef);if(!room.exists()||room.data().dmUid!==userUid)throw Error('Only the current room DM can resolve damage-ending conditions.');
  const actorRef=doc(db,'rooms',roomCode,sourceKind,sourceActorId),snapshot=await tx.get(actorRef);if(!snapshot.exists())throw Error('The damaged creature no longer exists.');capture(snapshot);
  const actor=cloneFirestoreData(snapshot.data()),state=(actor[stateKey]||={}),events=pendingConditionDamageEvents(state),event=events.find(value=>value.id===eventId);
  const roomReceipts=Array.isArray(room.data().conditionDamageReceipts)?room.data().conditionDamageReceipts:[],verified=roomReceipts.find(value=>value.id===eventId&&value.sourceActorKey===key);
  if(!event||verified){
   // Actor history is player-editable. Only DM-written room receipts can
   // authorize delayed alias repair or prove that an event was already settled.
   const ids=verified?.endedEffectIds||[],aliases=[...new Set(deps.aliasTokenIds||[])];
   if(ids.length>100||ids.some(id=>typeof id!=='string'||!id||id.includes('/'))||aliases.length>64||aliases.some(id=>typeof id!=='string'||!id||id.includes('/')))throw Error('Review the saved damage cleanup references.');
   const absent=[];for(const id of ids)if(!(await tx.get(doc(db,'rooms',roomCode,'effects',id))).exists())absent.push(id);
   const writes=[];if(absent.length)for(const id of aliases){const ref=doc(db,'rooms',roomCode,'tokens',id),snapshot=await tx.get(ref);if(!snapshot.exists()||actorKey(snapshot.data())!==key||snapshot.data().visibility==='dm')continue;const conditions={...(snapshot.data().effectConditions||{})};if(!absent.some(id=>Object.hasOwn(conditions,id)))continue;for(const id of absent)delete conditions[id];writes.push({ref,conditions});}
   scope();if(event&&verified){state.conditionDamageEvents=events.filter(value=>value.id!==event.id);tx.update(actorRef,{[stateKey]:state,revision:(Number(snapshot.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});}for(const {ref,conditions} of writes)tx.update(ref,{effectConditions:conditions,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
   return {alreadyResolved:true,remaining:event&&verified?events.length-1:events.length,endedEffectIds:[],cleanedAliases:writes.length};
  }
  const needsReview=sourceKind==='characters'&&actor.ownerUid!==userUid,dismiss=deps.dismissRecordedDamage===true;
  if(needsReview||dismiss){
   if(deps.approveRecordedDamage!==true&&!dismiss)throw Error('Confirm this player-recorded damage before ending conditions.');
   const expected=deps.expectedEvent,signature=value=>JSON.stringify([value.id,value.createdAtMillis,value.damage,[...value.effectIds].sort()]);
   if(!validConditionDamageEvent(expected)||signature(expected)!==signature(event))throw Error('The recorded damage changed. Review its current facts before confirming it.');
  }
  if(dismiss){
   const receipt={id:event.id,sourceActorKey:key,damage:event.damage,createdAtMillis:event.createdAtMillis,resolvedAtMillis:Date.now(),resolvedByUid:userUid,resolution:'dismissed',endedEffectIds:[]};state.conditionDamageEvents=events.filter(value=>value.id!==event.id);state.conditionDamageHistory=compactConditionDamageHistory([...(Array.isArray(state.conditionDamageHistory)?state.conditionDamageHistory:[]),receipt]);scope();tx.update(actorRef,{[stateKey]:state,revision:(Number(snapshot.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});tx.update(roomRef,{conditionDamageReceipts:compactConditionDamageHistory([...roomReceipts,receipt]),updatedAt:serverTimestamp()});return {alreadyResolved:false,dismissed:true,remaining:state.conditionDamageEvents.length,endedEffectIds:[],receipt};
  }
  const effects=[],saveUpdates=[],tokens=new Map();
  for(const id of event.effectIds){
   const ref=doc(db,'rooms',roomCode,'effects',id),saved=await tx.get(ref),record=saved.exists()?normalizeEffectInstance({...saved.data(),id}):null;
   // Cast effect IDs are immutable. Client wall clocks can disagree, so order
   // by the captured IDs rather than comparing timestamps from different users.
   if(!record?.spell)continue;
   const bound=record.spell.targetActorKey||record.timing?.conditionBinding?.targetActorKey||(record.targetCharacterId?'characters:'+record.targetCharacterId:'');
   if(bound!==key)continue;
   if(record.spell.damageSaveNeedsReview)throw Error('This condition has a saved damage-save rule that needs DM review.');
   if(!record.spell.endsOnDamage){
    if(record.spell.damageSave){const pending=record.spell.pendingDamageSaves||[];if(pending.length>=128&&!pending.some(value=>value.id===event.id))throw Error('Resolve pending damage-triggered saves before processing more damage.');const next=normalizeEffectInstance({...record,spell:{...record.spell,pendingDamageSaves:pending.some(value=>value.id===event.id)?pending:[...pending,{id:event.id,createdAtMillis:event.createdAtMillis,damage:event.damage}]}});if(!next||next.spell.damageSaveNeedsReview)throw Error('This condition needs a valid damage-triggered save rule.');saveUpdates.push({ref,record:next});}
    continue;
   }
   if(!tokens.has(record.targetTokenId)){
    const ref=doc(db,'rooms',roomCode,'tokens',record.targetTokenId),snapshot=await tx.get(ref);tokens.set(record.targetTokenId,{ref,snapshot});
   }
   effects.push({ref,record});
  }
  const aliases=[...new Set(deps.aliasTokenIds||[])];if(aliases.length>64||aliases.some(id=>typeof id!=='string'||!id||id.includes('/')))throw Error('Review the linked condition tokens before resolving damage.');
  if(effects.length)for(const id of aliases)if(!tokens.has(id)){const ref=doc(db,'rooms',roomCode,'tokens',id),snapshot=await tx.get(ref);tokens.set(id,{ref,snapshot});}
  state.effectConditions={...(state.effectConditions||{})};
  for(const {record} of effects){delete state.effectConditions[record.id];if(state.spellHealingBlocks)delete state.spellHealingBlocks[record.id];}
  state.conditionDamageEvents=events.filter(value=>value.id!==event.id);
  const receipt={id:event.id,sourceActorKey:key,damage:event.damage,createdAtMillis:event.createdAtMillis,resolvedAtMillis:Date.now(),resolvedByUid:userUid,resolution:'confirmed',...(needsReview?{confirmedRecordedDamageByUid:userUid}:{}),endedEffectIds:effects.map(value=>value.record.id),...(saveUpdates.length?{queuedSaveEffectIds:saveUpdates.map(value=>value.record.id)}:{})};
  state.conditionDamageHistory=compactConditionDamageHistory([...(Array.isArray(state.conditionDamageHistory)?state.conditionDamageHistory:[]),receipt]);
  scope();
  tx.update(actorRef,{[stateKey]:state,revision:(Number(snapshot.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  tx.update(roomRef,{conditionDamageReceipts:compactConditionDamageHistory([...roomReceipts,receipt]),updatedAt:serverTimestamp()});
  for(const {ref,record} of effects)tx.delete(ref);
  for(const {ref,record} of saveUpdates)tx.set(ref,{...serializeEffectInstance(record),updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  for(const {ref,snapshot} of tokens.values())if(snapshot.exists()&&actorKey(snapshot.data())===key&&snapshot.data().visibility!=='dm'){const conditions={...(snapshot.data().effectConditions||{})};for(const {record} of effects)delete conditions[record.id];tx.update(ref,{effectConditions:conditions,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});}
  return {alreadyResolved:false,remaining:state.conditionDamageEvents.length,endedEffectIds:receipt.endedEffectIds,queuedSaveEffectIds:receipt.queuedSaveEffectIds||[],receipt};
 });
}
