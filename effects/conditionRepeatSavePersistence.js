import {readCreatureWardExistingSave} from '../spells/spellCreatureWardPersistence.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {conditionRepeatOpportunity,describeConditionRepeatReview} from './conditionRepeatSaves.js';
import {normalizeEffectInstance,serializeEffectInstance} from './effectModel.js';
import {readCombatEffects} from './combatEffects.js';
import {prepareConditionMutation} from './conditionPersistence.js';
import {compactConditionDamageHistory} from './conditionDamageEvents.js';
import {conditionActorKey} from './conditionSourceRules.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {createRollDiceRecorder} from '../combat/rollDiceModifiers.js';
import {getActorSavingThrowBonus} from '../combat/savingThrowBonuses.js';
import {getSavingThrowContext,resolveSavingThrow,validSavedSavingThrows} from '../combat/savingThrows.js';
import {prepareSavingThrowConsumption} from '../combat/savingThrowConsumption.js';
import {readSavingThrowActor} from '../combat/savingThrowActors.js';
const validId=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
function receipts(room){
 const rows=room.conditionRepeatSaveReceipts??[];
 if(!Array.isArray(rows)||rows.length>64||new Set(rows.map(row=>row?.id)).size!==rows.length||rows.some(row=>!row||row.version!==1||typeof row.id!=='string'||row.id.length>1000||!validId(row.effectId)||!/^((characters|monsters):[^/]{1,180})$/.test(row.targetActorKey)||typeof row.passed!=='boolean'||!validSavedSavingThrows({target:row.roll},['target'])))throw Error('The repeat-save history needs DM review before recording another save.');
 return rows;
}
export async function resolveConditionRepeatSave(deps){
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,effectId,targetActorKey,opportunityId,targetTokenId,bonus=null,reviewedOpportunity=false,outOfCasterSight=false,random=Math.random,getCurrentScope=()=>({roomCode,userUid})}=deps;
 if(!validId(effectId)||typeof targetActorKey!=='string'||!/^(characters|monsters):[^/]{1,180}$/.test(targetActorKey)||typeof opportunityId!=='string'||!opportunityId||opportunityId.length>1000||targetTokenId&&!validId(targetTokenId))throw Error('Choose a saved repeat saving throw.');
 if(bonus!==null&&(!Number.isInteger(bonus)||Math.abs(bonus)>100))throw Error('Confirm a whole-number saving throw bonus from -100 to 100.');
 const split=targetActorKey.indexOf(':'),kind=targetActorKey.slice(0,split),id=targetActorKey.slice(split+1),stateKey=kind==='characters'?'combat':'spellcasting';let dice=null;const recordDice=createRollDiceRecorder(random);
 return runActorTransaction({...deps,sourceKind:kind,sourceActorId:id},async(tx,capture)=>{
  const scope=()=>{const current=getCurrentScope();if(current.roomCode!==roomCode||current.userUid!==userUid)throw Error('The room or account changed.');};scope();
  const roomRef=doc(db,'rooms',roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw Error('Only the current room DM can resolve repeat saves.');
  const room=roomSnap.data(),history=receipts(room),previous=history.find(row=>row.id===opportunityId);
  if(previous){if(previous.effectId!==effectId||previous.targetActorKey!==targetActorKey)throw Error('The saved repeat opportunity belongs to another condition.');return {alreadyResolved:true,passed:previous.passed,roll:previous.roll,receipt:previous};}
  const actorRef=doc(db,'rooms',roomCode,kind,id),actorSnap=await tx.get(actorRef);if(!actorSnap.exists())throw Error('The affected creature no longer exists.');capture(actorSnap);
  const actor=cloneFirestoreData(actorSnap.data()),effectRef=doc(db,'rooms',roomCode,'effects',effectId),effectSnap=await tx.get(effectRef),record=effectSnap.exists()?normalizeEffectInstance({...effectSnap.data(),id:effectId}):null;
  if(!record||record.spell?.targetActorKey!==targetActorKey)throw Error('This repeat-save condition no longer affects that creature.');
  const opportunity=conditionRepeatOpportunity(record,room);if(!opportunity||opportunity.id!==opportunityId)throw Error('This repeat-saving-throw opportunity changed or the target turn has not ended. Refresh the condition.');
  if(opportunity.needsReview&&reviewedOpportunity!==true)throw Object.assign(Error(describeConditionRepeatReview(opportunity)+' Confirm the DM is granting one eligible repeat save now using current statistics and effects.'),{code:'repeat-save-opportunity-review-required'});
  if(opportunity.outOfSightRequired&&outOfCasterSight!==true)throw Object.assign(Error('Confirm that the target ended its turn out of the caster line of sight.'),{code:'repeat-save-sight-review-required'});
  const tokenId=targetTokenId||record.targetTokenId;
  if(kind==='monsters'&&tokenId!==record.targetTokenId)throw Error('Choose the physical monster token affected by this condition. A shared library entry does not make its copies the same creature.');
  const tokenRef=doc(db,'rooms',roomCode,'tokens',tokenId),tokenSnap=await tx.get(tokenRef);if(!tokenSnap.exists()||tokenSnap.data().visibility==='dm'||conditionActorKey(tokenSnap.data())!==targetActorKey)throw Error('Choose a public token still linked to the affected creature.');
  const token={...tokenSnap.data(),id:tokenId},context={worldTime:Number(room.worldTime)||0,initiative:room.initiativeState||{},spellTurns:room.spellTurns},effects=await readCombatEffects(tx,{db,doc,roomCode,token,context});if(!effects.some(row=>row.id===effectId))throw Error('The condition expired or its concentration ended before this save.');
  const savingActor=await readSavingThrowActor(tx,{db,doc,roomCode,actor,kind,actorKey:targetActorKey,token}),derived=getActorSavingThrowBonus(savingActor.actor,savingActor.kind,record.spell.repeatSave),known=Number.isInteger(derived)&&Math.abs(derived)<=100?derived:null;
  if(known!==null&&bonus!==null&&bonus!==known)throw Error('The creature now has a known saving throw bonus. Review its current statistics before rolling.');
  const wardSave=await readCreatureWardExistingSave(tx,{...deps,record,actor,token,effects});
  const savingContext=getSavingThrowContext({ability:record.spell.repeatSave,actor:savingActor.actor,token,effects:[...effects,...wardSave.effects],bonus:known??bonus});if(!savingContext.automaticFailure&&known===null&&bonus===null)throw Object.assign(Error('Confirm the target '+record.spell.repeatSave.toUpperCase()+' saving throw bonus.'),{code:'condition-save-bonus-required'});
  if(!dice&&!savingContext.automaticFailure)dice=[1+Math.floor(random()*20),1+Math.floor(random()*20)];
  const roll=resolveSavingThrow({dice:dice||[],dc:record.spell.saveDc,context:savingContext,extraDice:savingContext.automaticFailure?[]:recordDice(savingContext.bonusDice),optionalChoice:deps.optionalChoice||null});roll.recordedAtMillis=Date.now();
  roll.notes.push(...wardSave.notes);
  if(opportunity.needsReview)roll.notes.push('DM timing review: '+describeConditionRepeatReview(opportunity));
  roll.notes.push(opportunity.phase==='end-turn'?'Repeat saving throw after the target turn ended.':'DM confirmed an untracked repeat-saving-throw opportunity.');if(opportunity.missed)roll.notes.push('Missed turn resolved using current statistics and effects after DM review.');if(opportunity.outOfSightRequired)roll.notes.push('DM confirmed the target was out of the caster line of sight.');if(known===null&&bonus!==null)roll.notes.push('DM confirmed saving throw bonus '+bonus+'.');
  const passed=roll.outcome==='saved',prepared=passed?await prepareConditionMutation(tx,{db,doc,roomCode,userUid,record,remove:true,successfulSave:true,serverTimestamp,captureActorRevision:capture}):null,nextActor=prepared?.character||prepared?.monster||actor,nextState=(nextActor[stateKey]||={}),actors=new Map([[targetActorKey,{ref:actorRef,value:nextActor,kind,id,revision:Number(actorSnap.data().revision)||0,touched:false}]]),tokens=new Map([[tokenId,{ref:tokenRef,value:cloneFirestoreData(token),touched:false}]]);
  if(prepared?.targetToken)tokens.set(record.targetTokenId,prepared.targetToken);
  const consumption=await prepareSavingThrowConsumption(tx,{db,doc,roomCode,effects,ability:record.spell.repeatSave,actors,tokens,capture,optionalRoll:roll});if(consumption.ids.includes(effectId))throw Error('This condition combines incompatible repeat-save and one-use rules. Resolve it with the DM.');roll.consumedEffectIds=consumption.ids;
  const receipt={version:1,id:opportunity.id,effectId,targetActorKey,targetTokenId:tokenId,reviewedTiming:opportunity.needsReview,opportunityReason:opportunity.reason,passed,roll,...(record.spell.saveEndingVersion===1?{spellEnding:{version:1,spellId:record.spell.id,castId:record.spell.castId,sourceActorKey:record.spell.concentrationActorKey,startedAtMillis:record.spell.concentrationStartedAtMillis,ended:prepared?.concentrationEnded===true}}:{}),phase:opportunity.phase,endCount:opportunity.endCount,combatSerial:opportunity.combatSerial,createdAtMillis:Date.now(),resolvedByUid:userUid};nextState.conditionRepeatSaveHistory=compactConditionDamageHistory([...(Array.isArray(nextState.conditionRepeatSaveHistory)?nextState.conditionRepeatSaveHistory:[]),receipt]);
  const next=passed?null:normalizeEffectInstance({...record,spell:{...record.spell,repeatSaveTiming:opportunity.nextTiming}});if(!passed&&(!next||next.spell?.repeatSaveTimingNeedsReview))throw Error('The next repeat-save schedule needs DM review.');scope();
  consumption.write();for(const [key,entry] of actors)if(key!==targetActorKey&&entry.touched)tx.update(entry.ref,{[entry.kind==='characters'?'combat':'spellcasting']:entry.value[entry.kind==='characters'?'combat':'spellcasting'],revision:entry.revision+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});for(const [id,entry] of tokens)if(entry.touched&&(!passed||id!==record.targetTokenId))tx.update(entry.ref,{effectConditions:entry.value.effectConditions||{},updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  if(passed){tx.delete(effectRef);prepared.write();}else{tx.set(effectRef,{...serializeEffectInstance(next),updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});tx.update(actorRef,{[stateKey]:nextState,revision:(Number(actorSnap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});}
  tx.update(roomRef,{conditionRepeatSaveReceipts:compactConditionDamageHistory([...history,receipt]),updatedAt:serverTimestamp()});return {alreadyResolved:false,passed,roll,receipt};
 });
}
