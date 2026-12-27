import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {prepareSpellControlAction} from '../combat/spellControlAction.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {validDefenseReview,defenseBodyFacts} from './spellDefenseResolution.js';
import {readDefenseEvents,assertDefenseEventBytes,currentDefenseReview} from './spellDefenseEvents.js';
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const note=value=>typeof value==='string'&&value.trim().length>0&&value.length<=1000;
const canonical=value=>JSON.stringify(value,(_key,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
export async function commandDefense(deps){
 const {db,doc,serverTimestamp,roomCode,userUid,eventId,commandId,sourceKind,sourceActorId,operation,ending,update,getCurrentScope=()=>({roomCode,userUid})}=deps;
 if(![roomCode,userUid,commandId,sourceActorId].every(id)||!['characters','monsters'].includes(sourceKind)||typeof eventId!=='string'||!eventId||eventId.length>1000||!['update','end'].includes(operation))throw Error('Choose the original defense and an actual DM command.');
 if(operation==='end'&&(!ending||Object.keys(ending).some(key=>!['cause','note','armorConfirmed'].includes(key))||!['caster-dismissal','body-armor','duration','dispel','dm-correction','concentration-ended'].includes(ending.cause)||!note(ending.note)))throw Error('Record the actual original defense ending and its reason.');
 if(operation==='update'&&(!update||Object.keys(update).some(key=>!['normalBaseAc','dexterityModifier','shieldBonus','wearingArmor','note'].includes(key))||!note(update.note)))throw Error('Record the current base AC, Dexterity, shield and no-body-armor review.');
 const intent=canonical({operation,ending:ending||null,update:update||null});
 return runActorTransaction(deps,async(transaction,capture)=>{
  const scope=()=>{const now=getCurrentScope();if(now.roomCode!==roomCode||now.userUid!==userUid)throw Error('The room or account changed. No defense decision was saved.');};scope();
  const roomRef=doc(db,'rooms',roomCode),roomSnap=await transaction.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw Error('Only the current room DM can approve defense updates or endings.');
  const room=roomSnap.data(),rows=cloneFirestoreData(readDefenseEvents(room)),event=rows.find(row=>row.id===eventId&&row.sourceActorKey===sourceKind+':'+sourceActorId);if(!event)throw Error('Choose the original protected defense source and result.');
  if(event.profile.kind==='creature-ward'&&(operation==='update'||['caster-dismissal','body-armor'].includes(ending?.cause)))throw Error('This creature ward has no armor formula or Mage Armor-only ending. Use its actual concentration, duration or dispelling controls.');
  const prior=operation==='update'?event.updates.find(row=>row.commandId===commandId):event.ending?.commandId===commandId?event.ending:null;if(prior){if(prior.intent!==intent)throw Error('This command belongs to a different defense decision.');return {alreadyApplied:true,event:cloneFirestoreData(event)};}
  if(event.status!=='active')throw Error('This original defense ended or never affected the creature. Retain its result.');
  if(!Number.isFinite(room.worldTime)||room.worldTime<event.castAtWorldTime)throw Error('Review campaign time before recording this defense.');
  const effectRef=doc(db,'rooms',roomCode,'effects',event.effectId),effectSnap=await transaction.get(effectRef),record=effectSnap.exists()?normalizeEffectInstance({...effectSnap.data(),id:event.effectId}):null;
  const same=record?.type==='buff'&&record.spell?.castId===event.requestId&&record.spell.sourceActorKey===event.sourceActorKey&&record.sourceId===event.sourceTokenId&&record.spell.targetActorKey===event.targetActorKey&&record.targetTokenId===event.targetTokenId;
  const intact=same&&!record.spell.defenseNeedsReview&&record.spell.defense?.version===1&&canonical(record.spell.defense.profile)===canonical(event.profile)&&canonical(record.spell.defenseReview)===canonical(currentDefenseReview(event))&&record.duration.expiresAtWorldTime===event.expiresAtWorldTime&&(event.profile.kind!=='creature-ward'||record.spell.concentrationActorKey===event.sourceActorKey&&record.spell.concentrationStartedAtMillis===event.concentrationStartedAtMillis);
  if(operation==='update'){
   if(!intact||room.worldTime>=event.expiresAtWorldTime)throw Error('The original defense ended or needs DM correction; do not recreate or extend it.');
   const split=event.targetActorKey.indexOf(':'),targetRef=doc(db,'rooms',roomCode,event.targetActorKey.slice(0,split),event.targetActorKey.slice(split+1)),tokenRef=doc(db,'rooms',roomCode,'tokens',event.targetTokenId),[actorSnap,tokenSnap]=await Promise.all([transaction.get(targetRef),transaction.get(tokenRef)]);if(!actorSnap.exists()||!tokenSnap.exists())throw Error('The original defense recipient was removed. Record an explicit correction.');
   const actor=actorSnap.data(),token={...tokenSnap.data(),id:event.targetTokenId};if(conditionActorKey(token)!==event.targetActorKey||token.visibility==='dm'||actor.visibility==='dm'||token.spellForm||actor.combat?.activeSpellForm||actor.spellcasting?.activeSpellForm)throw Error('Use the original public recipient body for its current AC review.');
   const known=defenseBodyFacts(actor);if(known.wearingArmor||update.wearingArmor!==false)throw Error('Body armor ends this defense; record that ending instead of refreshing its AC.');
   if(known.dexterityModifier!==null&&update.dexterityModifier!==undefined&&update.dexterityModifier!==known.dexterityModifier)throw Error('Current Dexterity changed. Review its actual base AC.');
   const review={...structuredClone(event.review),note:update.note.trim(),facts:{...event.review.facts,normalBaseAc:update.normalBaseAc,shieldBonus:update.shieldBonus,dexterityModifier:known.dexterityModifier??update.dexterityModifier,wearingArmor:false}};if(!validDefenseReview(review,event.profile)||!review.eligible)throw Error('Review actual base AC, Dexterity and shield before updating this defense.');
   if(event.updates.length>=32)throw Error('Retain/archive older defense updates before adding another.');event.updates.push({commandId,intent,note:update.note.trim(),review,byUid:userUid,atWorldTime:room.worldTime});const next=normalizeEffectInstance({...record,spell:{...record.spell,defenseReview:review}});assertDefenseEventBytes(rows);scope();transaction.set(effectRef,{...serializeEffectInstance(next),updatedAt:serverTimestamp()});transaction.update(roomRef,{spellDefenseEvents:rows,updatedAt:serverTimestamp()});return {alreadyApplied:false,event:cloneFirestoreData(event)};
  }
  const {cause}=ending;if(effectSnap.exists()&&!record&&cause!=='dm-correction')throw Error('The saved effect metadata needs explicit DM correction.');if(cause==='duration'&&room.worldTime<event.expiresAtWorldTime)throw Error('The original defense duration has not ended.');
  if(record&&!same&&cause!=='dm-correction')throw Error('A newer effect now uses this ID. Correct the original history without removing the newer effect.');
  if(same&&!intact&&cause!=='dm-correction')throw Error('The saved defense rules changed; use an explicit DM correction.');
  if(cause==='body-armor'){
   const split=event.targetActorKey.indexOf(':'),actorSnap=await transaction.get(doc(db,'rooms',roomCode,event.targetActorKey.slice(0,split),event.targetActorKey.slice(split+1)));if(actorSnap.exists()&&actorSnap.data().visibility==='dm')throw Error('Private recipient facts need separate DM handling.');if(!actorSnap.exists()||!defenseBodyFacts(actorSnap.data()).wearingArmor&&ending.armorConfirmed!==true)throw Error('Confirm this actual creature donned body armor before recording that ending.');
  }
  if(cause==='concentration-ended'){
   if(!event.profile.concentration)throw Error('This defense does not use concentration.');
   const source=await transaction.get(doc(db,'rooms',roomCode,sourceKind,sourceActorId)),concentration=source.exists()?(sourceKind==='characters'?source.data().combat:source.data().spellcasting)?.concentration:null;
   if(concentration?.spellId===event.spellId&&concentration.startedAtMillis===event.concentrationStartedAtMillis)throw Error('The original ward concentration is still active. End concentrating before recording this ending.');
  }
  let action=null,sourceActor=null,sourceRef=null;
  if(cause==='caster-dismissal'){
   if(!intact||room.worldTime>=event.expiresAtWorldTime)throw Error('The original defense already ended; do not spend another caster action.');
   sourceRef=doc(db,'rooms',roomCode,sourceKind,sourceActorId);const [actorSnap,tokenSnap]=await Promise.all([transaction.get(sourceRef),transaction.get(doc(db,'rooms',roomCode,'tokens',event.sourceTokenId))]);if(!actorSnap.exists()||!tokenSnap.exists())throw Error('The actual caster must be available to use its dismissal action.');capture(actorSnap,{sourceKind,sourceActorId});sourceActor=cloneFirestoreData(actorSnap.data());action=await prepareSpellControlAction(transaction,{db,doc,roomCode,userUid,sourceActorKey:event.sourceActorKey,actor:sourceActor,token:{...tokenSnap.data(),id:event.sourceTokenId},room});
  }
  const prepared=same?await prepareConditionMutation(transaction,{db,doc,roomCode,userUid,record,remove:true,serverTimestamp,captureActorRevision:capture}):null;
  let separateSourceWrite=false;if(action?.spellTurnState){const sameActor=sourceKind==='characters'?prepared?.characterId===sourceActorId:prepared?.monsterId===sourceActorId,actor=sameActor?(sourceKind==='characters'?prepared.character:prepared.monster):sourceActor;actor[sourceKind==='characters'?'combat':'spellcasting'].spellTurnState=action.spellTurnState;separateSourceWrite=!sameActor;}
  event.status='ended';event.ending={commandId,intent,cause,note:ending.note.trim(),cost:cause==='caster-dismissal'?'action':'free',byUid:userUid,atWorldTime:room.worldTime};assertDefenseEventBytes(rows);scope();
  if(prepared){prepared.write();transaction.delete(effectRef);}if(action){action.write(serverTimestamp);if(separateSourceWrite)transaction.update(sourceRef,{[sourceKind==='characters'?'combat':'spellcasting']:sourceActor[sourceKind==='characters'?'combat':'spellcasting'],revision:(Number(sourceActor.revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});}
  transaction.update(roomRef,{spellDefenseEvents:rows,updatedAt:serverTimestamp()});return {alreadyApplied:false,event:cloneFirestoreData(event)};
 });
}
