import {readCreatureWardExistingSave} from '../spells/spellCreatureWardPersistence.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {readSavingThrowActor} from '../combat/savingThrowActors.js';
import {prepareSavingThrowConsumption} from '../combat/savingThrowConsumption.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {createRollDiceRecorder} from '../combat/rollDiceModifiers.js';
import {getActorSavingThrowBonus} from '../combat/savingThrowBonuses.js';
import {getSavingThrowContext,resolveSavingThrow} from '../combat/savingThrows.js';
import {readCombatEffects} from './combatEffects.js';
import {normalizeEffectInstance,serializeEffectInstance} from './effectModel.js';
import {prepareConditionMutation} from './conditionPersistence.js';
import {compactConditionDamageHistory} from './conditionDamageEvents.js';

const validId=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const link=token=>token.spellForm?token.spellForm.originalActorKind+':'+token.spellForm.originalActorId:token.linkedCharacterId?'characters:'+token.linkedCharacterId:(token.linkedMonsterId||token.linkedMonster?.id)?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
export async function resolveConditionDamageSave(deps){
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,targetActorKey,effectId,damageEventId,targetTokenId,bonus=null,random=Math.random,getCurrentScope=()=>({roomCode,userUid})}=deps;
 const split=String(targetActorKey||'').indexOf(':'),kind=targetActorKey?.slice(0,split),id=targetActorKey?.slice(split+1),stateKey=kind==='characters'?'combat':'spellcasting';
 if(!['characters','monsters'].includes(kind)||!validId(id)||!validId(effectId)||!validId(damageEventId)||targetTokenId&&!validId(targetTokenId))throw Error('Choose a saved damage-triggered condition save.');
 if(bonus!==null&&(!Number.isInteger(bonus)||Math.abs(bonus)>100))throw Error('Confirm a whole-number saving throw bonus from -100 to 100.');
 let dice=null;const recordDice=createRollDiceRecorder(random);
 return runActorTransaction({...deps,sourceKind:kind,sourceActorId:id},async(tx,capture)=>{
  const scope=()=>{const current=getCurrentScope();if(current.roomCode!==roomCode||current.userUid!==userUid)throw Error('The room or account changed.');};scope();
  const roomRef=doc(db,'rooms',roomCode),room=await tx.get(roomRef);if(!room.exists()||room.data().dmUid!==userUid)throw Error('Only the current room DM can resolve condition saves.');
  const actorRef=doc(db,'rooms',roomCode,kind,id),actorSnap=await tx.get(actorRef);if(!actorSnap.exists())throw Error('The affected creature no longer exists.');capture(actorSnap);
  const actor=cloneFirestoreData(actorSnap.data()),state=(actor[stateKey]||={}),roomReceipts=Array.isArray(room.data().conditionSavingThrowReceipts)?room.data().conditionSavingThrowReceipts:[],previous=roomReceipts.find(value=>value.targetActorKey===targetActorKey&&value.effectId===effectId&&value.damageEventId===damageEventId);
  if(previous)return {alreadyResolved:true,passed:previous.passed,roll:previous.roll,receipt:previous};
  const effectRef=doc(db,'rooms',roomCode,'effects',effectId),snapshot=await tx.get(effectRef),record=snapshot.exists()?normalizeEffectInstance({...snapshot.data(),id:effectId}):null;
  if(record?.spell?.targetActorKey===targetActorKey&&record.spell.saveEndingNeedsReview)throw Error('The saved successful-save spell ending needs DM review.');
  if(!record||record.spell?.targetActorKey!==targetActorKey||!record.spell.damageSave||record.spell.damageSaveNeedsReview)throw Error('This damage-triggered condition save is no longer available.');
  const event=record.spell.pendingDamageSaves?.find(value=>value.id===damageEventId);if(!event)throw Error('This damage event is no longer awaiting a save.');
  const tokenId=targetTokenId||record.targetTokenId;
  if(kind==='monsters'&&tokenId!==record.targetTokenId)throw Error('Choose the physical monster token affected by this condition.');
  const tokenSnap=await tx.get(doc(db,'rooms',roomCode,'tokens',tokenId));if(!tokenSnap.exists()||tokenSnap.data().visibility==='dm'||link(tokenSnap.data())!==targetActorKey)throw Error('Choose a public token still linked to the affected creature.');
  const token={...tokenSnap.data(),id:tokenId},context={worldTime:Number(room.data().worldTime)||0,initiative:room.data().initiativeState||{},spellTurns:room.data().spellTurns},effects=await readCombatEffects(tx,{db,doc,roomCode,token,context});
  if(!effects.some(effect=>effect.id===effectId))throw Error('The condition expired or its concentration ended before this save.');
  const profile=record.spell.damageSave,savingActor=await readSavingThrowActor(tx,{db,doc,roomCode,actor,kind,actorKey:targetActorKey,token}),derived=getActorSavingThrowBonus(savingActor.actor,savingActor.kind,profile.ability),known=Number.isInteger(derived)&&Math.abs(derived)<=100?derived:null;
  if(known!==null&&bonus!==null&&bonus!==known)throw Error('The creature now has a known saving throw bonus. Review its current statistics before rolling.');
  const wardSave=await readCreatureWardExistingSave(tx,{...deps,record,actor,token,effects,saveAbility:profile.ability});
  const extra=profile.rollMode==='normal'?[]:[{id:'damage-save-rule',type:'buff',modifiers:[{kind:'saving-throw',mode:profile.rollMode,ability:profile.ability}]}],savingContext=getSavingThrowContext({ability:profile.ability,actor:savingActor.actor,token,effects:[...effects,...extra,...wardSave.effects],bonus:known??bonus});
  if(!savingContext.automaticFailure&&known===null&&bonus===null)throw Object.assign(Error('Confirm the target '+profile.ability.toUpperCase()+' saving throw bonus.'),{code:'condition-save-bonus-required'});
  // Retain the same d20 and extra-die results through transaction conflicts.
  if(!dice&&!savingContext.automaticFailure)dice=[1+Math.floor(random()*20),1+Math.floor(random()*20)];
  const roll=resolveSavingThrow({dice:dice||[],dc:record.spell.saveDc,context:savingContext,extraDice:savingContext.automaticFailure?[]:recordDice(savingContext.bonusDice),optionalChoice:deps.optionalChoice||null});
  roll.notes.push(...wardSave.notes);
  roll.notes.push('Saving throw triggered by '+event.damage+' damage; the spell grants '+profile.rollMode+'.');if(known===null&&bonus!==null)roll.notes.push('DM confirmed saving throw bonus '+bonus+'.');roll.recordedAtMillis=Date.now();
  const passed=roll.outcome==='saved',prepared=passed?await prepareConditionMutation(tx,{db,doc,roomCode,userUid,record,remove:true,successfulSave:true,serverTimestamp,captureActorRevision:capture}):null,nextActor=prepared?.character||prepared?.monster||actor,nextState=(nextActor[stateKey]||={}),receipt={targetActorKey,targetTokenId:tokenId,effectId,damageEventId,passed,roll,...(record.spell.saveEndingVersion===1?{spellEnding:{version:1,spellId:record.spell.id,castId:record.spell.castId,sourceActorKey:record.spell.concentrationActorKey,startedAtMillis:record.spell.concentrationStartedAtMillis,ended:prepared?.concentrationEnded===true}}:{}),createdAtMillis:Date.now(),resolvedByUid:userUid};
  const actors=new Map([[targetActorKey,{ref:actorRef,value:nextActor,kind,id,revision:Number(actorSnap.data().revision)||0,touched:false}]]),tokens=new Map([[tokenId,{ref:doc(db,'rooms',roomCode,'tokens',tokenId),value:cloneFirestoreData(token),touched:false}]]);
  if(prepared?.targetToken)tokens.set(record.targetTokenId,prepared.targetToken);
  const consumption=await prepareSavingThrowConsumption(tx,{db,doc,roomCode,effects,ability:profile.ability,actors,tokens,capture,optionalRoll:roll});
  if(consumption.ids.includes(effectId))throw Error('This condition combines incompatible one-use and damage-save rules. Resolve it with the DM.');
  roll.consumedEffectIds=consumption.ids;
  const oldHistory=Array.isArray(nextState.conditionSavingThrowHistory)?nextState.conditionSavingThrowHistory:[];
  nextState.conditionSavingThrowHistory=compactConditionDamageHistory([...oldHistory.filter(value=>value.effectId!==effectId||value.damageEventId!==damageEventId),receipt]);
  const ended=passed?(prepared.removedEffectIds||[effectId]):[],roomDamage=Array.isArray(room.data().conditionDamageReceipts)?structuredClone(room.data().conditionDamageReceipts):[],damage=roomDamage.find(value=>value.id===damageEventId&&value.sourceActorKey===targetActorKey)||{id:damageEventId,sourceActorKey:targetActorKey,createdAtMillis:event.createdAtMillis,damage:event.damage,endedEffectIds:[],resolution:'confirmed'};
  damage.endedEffectIds=[...new Set([...(damage.endedEffectIds||[]),...ended])];damage.queuedSaveEffectIds=(damage.queuedSaveEffectIds||[]).filter(id=>id!==effectId&&!ended.includes(id));damage.conditionSaveResolvedAtMillis=Date.now();damage.resolvedByUid=userUid;
  const nextDamageReceipts=compactConditionDamageHistory([...roomDamage.filter(value=>value.id!==damageEventId||value.sourceActorKey!==targetActorKey),damage]),history=Array.isArray(nextState.conditionDamageHistory)?nextState.conditionDamageHistory:[];nextState.conditionDamageHistory=compactConditionDamageHistory([...history.filter(value=>value.id!==damageEventId),damage]);
  scope();
  consumption.write();
  for(const [key,entry] of actors)if(key!==targetActorKey&&entry.touched)tx.update(entry.ref,{[entry.kind==='characters'?'combat':'spellcasting']:entry.value[entry.kind==='characters'?'combat':'spellcasting'],revision:entry.revision+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  for(const [tokenId,entry] of tokens)if(entry.touched&&(!passed||tokenId!==record.targetTokenId))tx.update(entry.ref,{effectConditions:entry.value.effectConditions||{},updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  if(passed){tx.delete(effectRef);prepared.write();}
  else{const next=normalizeEffectInstance({...record,spell:{...record.spell,pendingDamageSaves:record.spell.pendingDamageSaves.filter(value=>value.id!==damageEventId)}});tx.set(effectRef,{...serializeEffectInstance(next),updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});tx.update(actorRef,{[stateKey]:nextState,revision:(Number(actorSnap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});}
  tx.update(roomRef,{conditionSavingThrowReceipts:compactConditionDamageHistory([...roomReceipts,receipt]),conditionDamageReceipts:nextDamageReceipts,updatedAt:serverTimestamp()});
  return {alreadyResolved:false,passed,roll,receipt};
 });
}
