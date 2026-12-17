import {cloneFirestoreData} from '../shared/firestoreData.js';
import {readConcentrationChecks,resolveConcentrationCheck} from './concentrationChecks.js';
import {runActorTransaction} from './actorTransaction.js';
import {readSavingThrowActor} from './savingThrowActors.js';
import {getActorSavingThrowBonus} from './savingThrowBonuses.js';
import {getSavingThrowContext,resolveSavingThrow,validSavedSavingThrows} from './savingThrows.js';
import {createRollDiceRecorder} from './rollDiceModifiers.js';
import {prepareSavingThrowConsumption} from './savingThrowConsumption.js';
import {readCombatEffects} from '../effects/combatEffects.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {compactConditionDamageHistory} from '../effects/conditionDamageEvents.js';
const validId=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
// This identity is displayed before the DM rolls and checked again in the transaction.
export function concentrationSaveSnapshot(state={}){
 const check=readConcentrationChecks(state)[0],concentration=state.concentration;
 if(!check||!concentration)return null;
 return {spellId:concentration.spellId,startedAtMillis:concentration.startedAtMillis??0,check:{id:check.id,dc:check.dc,damage:check.damage,createdAtMillis:check.createdAtMillis??0}};
}
const signature=value=>JSON.stringify([value?.spellId,value?.startedAtMillis,value?.check?.id,value?.check?.dc,value?.check?.damage,value?.check?.createdAtMillis]);
const receiptId=(key,value)=>JSON.stringify(['concentration-save',key,value.spellId,value.startedAtMillis,value.check.id]);
function receipts(room){
 const rows=room.concentrationSaveReceipts??[];
 if(!Array.isArray(rows)||rows.length>64||new Set(rows.map(row=>row?.id)).size!==rows.length||rows.some(row=>!row||row.version!==1||typeof row.id!=='string'||row.id.length>1000||typeof row.actorKey!=='string'||!/^(characters|monsters):[^/]{1,180}$/.test(row.actorKey)||!row.expected||row.id!==receiptId(row.actorKey,row.expected)||typeof row.passed!=='boolean'||!validSavedSavingThrows({target:row.roll},['target'])||row.passed!==(row.roll.outcome==='saved')))throw Error('The concentration save history needs DM review.');
 return rows;
}
export async function resolveConcentrationSave(deps){
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceKind,sourceActorId,targetTokenId,expected,reviewedDamage=false,bonus=null,rollMode='auto',random=Math.random,getCurrentScope=()=>({roomCode,userUid})}=deps;
 if(!['characters','monsters'].includes(sourceKind)||!validId(sourceActorId)||!validId(targetTokenId)||!validId(expected?.spellId)||!Number.isSafeInteger(expected?.startedAtMillis)||expected.startedAtMillis<0||!validId(expected?.check?.id)||!Number.isInteger(expected?.check?.dc)||expected.check.dc<10||expected.check.dc>100||!Number.isFinite(expected?.check?.damage)||expected.check.damage<0)throw Error('Choose a saved concentration check.');
 if(!Number.isSafeInteger(expected.check.createdAtMillis)||expected.check.createdAtMillis<0)throw Error('Review the saved concentration check timestamp.');
 if(bonus!==null&&(!Number.isInteger(bonus)||Math.abs(bonus)>100))throw Error('Confirm a whole-number saving throw bonus from -100 to 100.');
 if(!['auto','normal','advantage','disadvantage'].includes(rollMode))throw Error('Choose a valid concentration saving throw mode.');
 const adjustment=deps.bonusAdjustment??0,adjustmentReason=deps.bonusAdjustmentReason??'';
 if(!Number.isInteger(adjustment)||Math.abs(adjustment)>100||typeof adjustmentReason!=='string'||adjustmentReason.length>500||adjustment!==0&&!adjustmentReason.trim())throw Error('Record a valid situational saving throw adjustment and its reason.');
 const key=sourceKind+':'+sourceActorId,stateKey=sourceKind==='characters'?'combat':'spellcasting',id=receiptId(key,expected),recordDice=createRollDiceRecorder(random);let dice=null;
 return runActorTransaction({...deps},async(tx,capture)=>{
  const scope=()=>{const current=getCurrentScope();if(current.roomCode!==roomCode||current.userUid!==userUid)throw Error('The room or account changed.');};scope();
  const roomRef=doc(db,'rooms',roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw Error('Only the current room DM can resolve concentration saves.');
  const room=roomSnap.data(),history=receipts(room),previous=history.find(row=>row.id===id);
  if(previous){if(signature(previous.expected)!==signature(expected))throw Error('The recorded concentration check changed. Review its original result.');return {alreadyResolved:true,passed:previous.passed,roll:previous.roll,receipt:previous};}
  const actorRef=doc(db,'rooms',roomCode,sourceKind,sourceActorId),actorSnap=await tx.get(actorRef);if(!actorSnap.exists())throw Error('The concentrating creature no longer exists.');capture(actorSnap);
  const actor=cloneFirestoreData(actorSnap.data()),state=actor[stateKey]||{},current=concentrationSaveSnapshot(state);
  const checks=readConcentrationChecks(state);if(checks.length>128||new Set(checks.map(check=>check.id)).size!==checks.length)throw Error('The pending concentration queue needs DM review.');
  if(!current||signature(current)!==signature(expected))throw Error('The concentration spell or first pending check changed. Refresh it before rolling.');
  if(actor.visibility==='dm')throw Error('Private concentration saves require a private DM workflow.');
  const needsReview=sourceKind==='characters'&&actor.ownerUid!==userUid||expected.check.id.startsWith('legacy-')||expected.startedAtMillis===0;
  if(needsReview&&reviewedDamage!==true)throw Object.assign(Error('Confirm this recorded damage and concentration check before rolling.'),{code:'concentration-damage-review-required'});
  const tokenRef=doc(db,'rooms',roomCode,'tokens',targetTokenId),tokenSnap=await tx.get(tokenRef);if(!tokenSnap.exists()||tokenSnap.data().visibility==='dm'||conditionActorKey(tokenSnap.data())!==key)throw Error('Choose a public token still linked to the concentrating creature.');
  const token={...cloneFirestoreData(tokenSnap.data()),id:targetTokenId},context={worldTime:Number(room.worldTime)||0,initiative:room.initiativeState||{},spellTurns:room.spellTurns},effects=await readCombatEffects(tx,{db,doc,roomCode,token,context});
  if(effects.some(effect=>effect.type==='condition'&&['incapacitated','paralyzed','petrified','stunned','unconscious','dead'].includes(effect.definitionId||effect.id)))throw Error('This creature cannot maintain concentration. End concentration before resolving another check.');
  const savingActor=await readSavingThrowActor(tx,{db,doc,roomCode,actor,kind:sourceKind,actorKey:key,token}),derived=getActorSavingThrowBonus(savingActor.actor,savingActor.kind,'con'),known=Number.isInteger(derived)&&Math.abs(derived)<=100?derived:null;
  if(savingActor.actor.visibility==='dm')throw Error('Private concentration saves require a private DM workflow.');
  if(known!==null&&bonus!==null&&bonus!==known)throw Error('The creature now has a known saving throw bonus. Review its current statistics.');
  const savingContext=getSavingThrowContext({ability:'con',actor:savingActor.actor,token,effects,bonus:known??bonus});
  if(known===null&&bonus===null)throw Object.assign(Error('Confirm the concentrating creature CON saving throw bonus.'),{code:'concentration-save-bonus-required'});
  if(adjustment!==0){if(!Number.isInteger(savingContext.bonus+adjustment)||Math.abs(savingContext.bonus+adjustment)>100)throw Error('Review the combined saving throw bonus before rolling.');savingContext.bonus+=adjustment;savingContext.notes.push('DM applied situational saving throw adjustment '+(adjustment>0?'+':'')+adjustment+': '+adjustmentReason.trim());}
  if(!dice)dice=[1+Math.floor(random()*20),1+Math.floor(random()*20)];
  const roll=resolveSavingThrow({dice,dc:current.check.dc,context:savingContext,rollMode,extraDice:recordDice(savingContext.bonusDice),optionalChoice:deps.optionalChoice||null});roll.recordedAtMillis=Date.now();roll.notes.push('Concentration saving throw after '+current.check.damage+' damage.');if(rollMode!=='auto')roll.notes.push('DM selected '+rollMode+' for a situational concentration rule.');if(needsReview)roll.notes.push('DM confirmed the recorded damage and concentration check.');if(known===null)roll.notes.push('DM confirmed saving throw bonus '+bonus+'.');
  const actors=new Map([[key,{ref:actorRef,value:actor,kind:sourceKind,id:sourceActorId,revision:Number(actorSnap.data().revision)||0,touched:true}]]),tokens=new Map([[targetTokenId,{ref:tokenRef,value:token,touched:false}]]),consumption=await prepareSavingThrowConsumption(tx,{db,doc,roomCode,effects,ability:'con',actors,tokens,capture,optionalRoll:roll});roll.consumedEffectIds=consumption.ids;
  const passed=roll.outcome==='saved',receipt={version:1,id,actorKey:key,expected:structuredClone(current),passed,roll,resolvedByUid:userUid,resolvedAtMillis:Date.now()};resolveConcentrationCheck(state,passed);state.concentrationSaveHistory=compactConditionDamageHistory([...(Array.isArray(state.concentrationSaveHistory)?state.concentrationSaveHistory:[]),receipt]).slice(-32);actor[stateKey]=state;scope();
  consumption.write();for(const entry of tokens.values())if(entry.touched)tx.update(entry.ref,{effectConditions:entry.value.effectConditions||{},updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  for(const entry of actors.values())if(entry.touched)tx.update(entry.ref,{[entry.kind==='characters'?'combat':'spellcasting']:entry.value[entry.kind==='characters'?'combat':'spellcasting'],revision:entry.revision+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  tx.update(roomRef,{concentrationSaveReceipts:compactConditionDamageHistory([...history,receipt]),updatedAt:serverTimestamp()});return {alreadyResolved:false,passed,roll,receipt};
 });
}
