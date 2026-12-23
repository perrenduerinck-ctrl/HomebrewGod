import {resolveExternalOptionalCheck,validExternalOptionalCheck,getExternalDeathSaveContext} from './externalOptionalChecks.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from './actorTransaction.js';
import {getAbilityCheckContext,resolveAbilityCheck,validAbilityCheck} from './abilityChecks.js';
import {getSavingThrowContext,resolveSavingThrow,validSavedSavingThrows} from './savingThrows.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {prepareSavingThrowConsumption} from './savingThrowConsumption.js';
import {createRollDiceRecorder} from './rollDiceModifiers.js';
import {optionalRollSignature} from './optionalRollBonuses.js';
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const actorKey=token=>token.spellForm?token.spellForm.originalActorKind+':'+token.spellForm.originalActorId:token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId||token.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
function validRoll(roll,kind){
 if(roll?.external===true)return validExternalOptionalCheck(roll,kind);
 if(kind==='ability-check')return validAbilityCheck(roll);
 if(roll.dc!==null)return validSavedSavingThrows({target:roll},['target']);
 return roll.outcome===(roll.mode==='automatic-failure'?'failed-save':'unresolved')&&validSavedSavingThrows({target:{...roll,dc:100,outcome:roll.mode==='automatic-failure'||roll.total<100?'failed-save':'saved'}},['target']);
}
function history(room){
 const rows=room.optionalRollEvents||[];
 if(!Array.isArray(rows)||rows.length>128||new Set(rows.map(row=>row?.id)).size!==rows.length||rows.some(row=>!row||row.version!==1||!id(row.id)||!id(row.targetTokenId)||!id(row.recordedByUid)||!['ability-check','saving-throw'].includes(row.kind)||!validRoll(row.roll,row.kind)||typeof row.description!=='string'||!row.description.trim()||row.description.length>500||!Number.isSafeInteger(row.recordedAtMillis)||row.recordedAtMillis<0))throw Error('The one-use bonus roll history needs DM review.');
 return rows;
}
export async function recordOptionalCheck(deps){
 const {db,doc,serverTimestamp,roomCode,userUid,targetTokenId,targetActorKey,effectId,commandId,check,optionalChoice=null,random=Math.random,getCurrentScope=()=>({roomCode,userUid})}=deps;
 if(!id(targetTokenId)||!id(effectId)||!id(commandId)||!/^(characters|monsters):[^/]{1,180}$/.test(targetActorKey||'')||!check||typeof check!=='object'||Array.isArray(check)||Object.keys(check).some(key=>!['kind','description','ability','bonus','dc','fearSourceVisible','externalTotal','externalContextAcknowledged','deathRulesAcknowledged'].includes(key))||!['ability-check','saving-throw'].includes(check.kind)||typeof check.description!=='string'||!check.description.trim()||check.description.length>500||!Number.isInteger(check.bonus)||Math.abs(check.bonus)>100)throw Error('Identify the actual creature and check, with its full ability or saving throw bonus.');
 const split=targetActorKey.indexOf(':'),kind=targetActorKey.slice(0,split),actorId=targetActorKey.slice(split+1);
 const intent=optionalRollSignature({targetTokenId,targetActorKey,effectId,check}),recordDice=createRollDiceRecorder(random);let dice=null;
 return runActorTransaction({...deps,sourceKind:kind,sourceActorId:actorId},async(tx,capture)=>{
  const scope=()=>{const current=getCurrentScope();if(current.roomCode!==roomCode||current.userUid!==userUid)throw Error('The room or account changed.');};scope();
  const roomRef=doc(db,'rooms',roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw Error('Only the current room DM can record a one-use bonus check.');
  const room=roomSnap.data(),rows=history(room),previous=rows.find(row=>row.id===commandId);
  if(previous){if(previous.intent!==intent)throw Error('This recorded check belongs to a different command.');return {alreadyRecorded:true,receipt:cloneFirestoreData(previous),roll:cloneFirestoreData(previous.roll)};}
  const tokenRef=doc(db,'rooms',roomCode,'tokens',targetTokenId),actorRef=doc(db,'rooms',roomCode,kind,actorId);
  const [tokenSnap,actorSnap]=await Promise.all([tx.get(tokenRef),tx.get(actorRef)]);
  if(!tokenSnap.exists()||!actorSnap.exists()||tokenSnap.data().visibility==='dm'||actorSnap.data().visibility==='dm'||actorKey(tokenSnap.data())!==targetActorKey)throw Error('Choose a public creature still linked to this bonus.');capture(actorSnap);
  const actor=cloneFirestoreData(actorSnap.data()),token={...cloneFirestoreData(tokenSnap.data()),id:targetTokenId},context={worldTime:Number(room.worldTime)||0,initiative:room.initiativeState||{},spellTurns:room.spellTurns};
  const {effects}=await readCombatEffectContext(tx,{db,doc,roomCode,token,context});
  const effect=effects.find(row=>row.id===effectId);if(!effect||effect.spell?.optionalBonus?.kind!==check.kind)throw Error('This one-use bonus expired, was consumed, or belongs to a different kind of roll.');
  const death=check.ability==='death';
  if(death&&(check.kind!=='saving-throw'||!Number.isInteger(check.externalTotal)||check.deathRulesAcknowledged!==true||check.dc!=null))throw Error('Death saves use an external total, no DC, and explicit manual natural-1/20 and counter review.');
  if(death&&Number(kind==='characters'?actor.combat?.currentHp:token.currentHp??token.hp?.current)!==0)throw Error('A death-saving-throw bonus requires a current zero-HP creature.');
  const rollContext=death?getExternalDeathSaveContext(effects):check.kind==='ability-check'?getAbilityCheckContext({ability:check.ability,bonus:check.bonus,effects,fearSourceVisible:check.fearSourceVisible??null}):getSavingThrowContext({ability:check.ability,bonus:check.bonus,effects,actor,token});
  if(!dice&&!rollContext.automaticFailure&&check.externalTotal==null)dice=[1+Math.floor(random()*20),1+Math.floor(random()*20)];
  const args={context:rollContext,dice:dice||[],dc:check.dc??null,extraDice:rollContext.automaticFailure||check.externalTotal!=null?[]:recordDice(rollContext.bonusDice),optionalChoice};
  const roll=check.externalTotal!==undefined&&check.externalTotal!==null?resolveExternalOptionalCheck({kind:check.kind,context:rollContext,externalTotal:check.externalTotal,dc:check.dc??null,acknowledgeContext:check.externalContextAcknowledged===true,acknowledgeDeathRules:check.deathRulesAcknowledged===true,optionalChoice}):check.kind==='ability-check'?resolveAbilityCheck(args):resolveSavingThrow({...args,allowUnknownDc:true});
  if(!validRoll(roll,check.kind))throw Error('Review the recorded check before spending a one-use bonus.');
  const actors=new Map([[targetActorKey,{ref:actorRef,value:actor,kind,id:actorId,revision:Number(actorSnap.data().revision)||0,touched:false}]]),tokens=new Map([[targetTokenId,{ref:tokenRef,value:token,touched:false}]]);
  const consumption=await prepareSavingThrowConsumption(tx,{db,doc,roomCode,effects,ability:check.ability,actors,tokens,capture,optionalRoll:roll,rollKind:check.kind});
  roll.consumedEffectIds=consumption.ids;
  const receipt={version:1,id:commandId,kind:check.kind,targetActorKey,targetTokenId,description:check.description.trim(),intent,roll,recordedByUid:userUid,recordedAtMillis:Date.now()};
  const next=[...rows,receipt];if(next.length>128||new TextEncoder().encode(JSON.stringify(next)).length>250000)throw Error('The saved bonus-check history is full. Retain and archive its records before adding more.');scope();
  consumption.write();
  for(const entry of actors.values())if(entry.touched)tx.update(entry.ref,{[entry.kind==='characters'?'combat':'spellcasting']:entry.value[entry.kind==='characters'?'combat':'spellcasting'],revision:entry.revision+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  for(const entry of tokens.values())if(entry.touched)tx.update(entry.ref,{effectConditions:entry.value.effectConditions||{},updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  tx.update(roomRef,{optionalRollEvents:next,updatedAt:serverTimestamp()});return {alreadyRecorded:false,receipt,roll};
 });
}
