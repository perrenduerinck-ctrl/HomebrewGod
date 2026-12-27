import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {getAbilityCheckContext,resolveAbilityCheck} from '../combat/abilityChecks.js';
import {createRollDiceRecorder} from '../combat/rollDiceModifiers.js';
import {prepareSavingThrowConsumption} from '../combat/savingThrowConsumption.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {getEffectExpirationReason} from '../effects/effectDuration.js';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';
import {charmEndingDecision,charmSocialBenefit} from './spellCharm.js';
import {readCharmEvents,assertCharmEventBytes} from './spellCharmEvents.js';
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const canonical=value=>JSON.stringify(value,(_key,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const actorKey=token=>token?.linkedCharacterId?'characters:'+token.linkedCharacterId:token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
export async function commandCharm(deps){
 const {db,doc,serverTimestamp,roomCode,userUid,sourceKind,sourceActorId,eventId,commandId,operation,check,ending,optionalChoice=null,random=Math.random,getCurrentScope=()=>({roomCode,userUid})}=deps;
 if(![roomCode,userUid,sourceActorId,commandId].every(id)||!['characters','monsters'].includes(sourceKind)||typeof eventId!=='string'||!eventId||eventId.length>1000||!['check','end'].includes(operation))throw Error('Choose the original saved charm and an actual operation.');
 if(operation==='check'&&(!check||Object.keys(check).some(key=>!['description','bonus','dc','fearSourceVisible'].includes(key))||typeof check.description!=='string'||!check.description.trim()||check.description.length>500||!Number.isInteger(check.bonus)||Math.abs(check.bonus)>100))throw Error('Describe the actual Charisma check and its full bonus, including skill proficiency.');
 const intent=canonical({operation,check:check||null,ending:ending||null,sourceTokenId:deps.sourceTokenId||''}),recordDice=createRollDiceRecorder(random);let dice=null;
 return runActorTransaction(deps,async(tx,capture)=>{
  const scope=()=>{const now=getCurrentScope();if(now.roomCode!==roomCode||now.userUid!==userUid)throw Error('The room or account changed. No charm decision was saved.');};scope();
  const roomRef=doc(db,'rooms',roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw Error('Only the current room DM can record charm checks or endings.');
  const room=roomSnap.data(),rows=cloneFirestoreData(readCharmEvents(room)),event=rows.find(row=>row.id===eventId&&row.sourceActorKey===sourceKind+':'+sourceActorId);if(!event)throw Error('Choose the original charm source and protected result.');
  const prior=operation==='check'?event.checks.find(row=>row.id===commandId):event.ending?.commandId===commandId?event.ending:null;if(prior){if(prior.intent!==intent)throw Error('This command belongs to a different charm decision.');return {alreadyApplied:true,event:cloneFirestoreData(event),roll:prior.roll};}
  if(event.status!=='active')throw Error('This charm already ended or never affected this creature. Retain its original result.');
  if(!Number.isFinite(room.worldTime)||room.worldTime<event.castAtWorldTime)throw Error('Review campaign time before recording this charm.');
  const effectRef=doc(db,'rooms',roomCode,'effects',event.effectId),effectSnap=await tx.get(effectRef),record=effectSnap.exists()?normalizeEffectInstance({...effectSnap.data(),id:event.effectId}):null;
  const same=record&&record.type==='condition'&&record.definitionId==='charmed'&&record.spell?.castId===event.requestId&&record.spell.sourceActorKey===event.sourceActorKey&&record.sourceId===event.sourceTokenId&&record.spell.targetActorKey===event.targetActorKey&&record.targetTokenId===event.targetTokenId;
  const sameProfile=same&&record.spell.charm?.version===1&&canonical(record.spell.charm.profile)===canonical(event.profile)&&!record.spell.charmNeedsReview;
  const context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns};
  if(operation==='end'){
   const decision=charmEndingDecision(event.profile,ending);if(decision.cause==='duration'&&room.worldTime<event.expiresAtWorldTime)throw Error('The original charm duration has not ended. Record the actual ending cause instead.');
   if(record&&!same&&decision.cause!=='dm-correction')throw Error('This effect now belongs to a different spell. Record an original-charm correction without removing the newer effect.');
   if(same&&!sameProfile&&decision.cause!=='dm-correction')throw Error('The saved charm version or profile needs explicit DM correction before removal.');
   const prepared=same?await prepareConditionMutation(tx,{db,doc,roomCode,userUid,record,remove:true,serverTimestamp,captureActorRevision:capture}):null;
   event.status='ended';event.ending={...decision,commandId,intent,byUid:userUid,atWorldTime:room.worldTime};assertCharmEventBytes(rows);scope();if(prepared){tx.delete(effectRef);prepared.write();}tx.update(roomRef,{spellCharmEvents:rows,updatedAt:serverTimestamp()});return {alreadyApplied:false,event:cloneFirestoreData(event)};
  }
  if(!sameProfile||room.worldTime>=event.expiresAtWorldTime||getEffectExpirationReason(record,context))throw Error('This charm effect ended or needs DM review; its old social benefit cannot be used.');
  const actualSourceId=deps.sourceTokenId||event.sourceTokenId,sourceTokenRef=doc(db,'rooms',roomCode,'tokens',actualSourceId),targetTokenRef=doc(db,'rooms',roomCode,'tokens',event.targetTokenId),sourceRef=doc(db,'rooms',roomCode,sourceKind,sourceActorId),split=event.targetActorKey.indexOf(':'),targetKind=event.targetActorKey.slice(0,split),targetActorId=event.targetActorKey.slice(split+1),[sourceTokenSnap,targetTokenSnap,sourceSnap,targetActorSnap]=await Promise.all([tx.get(sourceTokenRef),tx.get(targetTokenRef),tx.get(sourceRef),tx.get(doc(db,'rooms',roomCode,targetKind,targetActorId))]);
  if(!sourceTokenSnap.exists()||!targetTokenSnap.exists()||!sourceSnap.exists()||!targetActorSnap.exists())throw Error('A charm creature was removed. Use a recorded DM correction for the original result.');capture(sourceSnap);
  const sourceActor=cloneFirestoreData(sourceSnap.data()),sourceToken={...sourceTokenSnap.data(),id:actualSourceId},targetToken={...targetTokenSnap.data(),id:event.targetTokenId},targetActor=targetActorSnap.data();if(actorKey(sourceToken)!==event.sourceActorKey||actorKey(targetToken)!==event.targetActorKey||sourceActor.visibility==='dm'||targetActor.visibility==='dm'||sourceActor[sourceKind==='characters'?'combat':'spellcasting']?.activeSpellForm||targetActor[targetKind==='characters'?'combat':'spellcasting']?.activeSpellForm)throw Error('Use the original public charm creatures in their current original bodies.');
  const benefit=charmSocialBenefit({record,sourceToken,targetToken}),current=await readCombatEffectContext(tx,{db,doc,roomCode,token:sourceToken,context}),effects=[...current.effects,benefit],rollContext=getAbilityCheckContext({ability:'cha',bonus:check.bonus,effects,directedTarget:targetToken,fearSourceVisible:check.fearSourceVisible??null});dice||=[1+Math.floor(random()*20),1+Math.floor(random()*20)];
  const roll=resolveAbilityCheck({context:rollContext,dice,dc:check.dc??null,extraDice:recordDice(rollContext.bonusDice),optionalChoice});roll.notes.push('Charm supplies advantage only on this actual charmer’s social check toward its recipient; the DM determines the creature’s choices and story response.');
  const actors=new Map([[event.sourceActorKey,{ref:sourceRef,value:sourceActor,kind:sourceKind,id:sourceActorId,revision:Number(sourceActor.revision)||0,touched:false}]]),tokens=new Map([[sourceToken.id,{ref:sourceTokenRef,value:sourceToken,touched:false}]]),consumption=await prepareSavingThrowConsumption(tx,{db,doc,roomCode,effects,ability:'cha',actors,tokens,capture,optionalRoll:roll,rollKind:'ability-check'});roll.consumedEffectIds=consumption.ids;
  if(event.checks.length>=32)throw Error('Retain and archive the charm check history before adding another.');event.checks.push({id:commandId,intent,description:check.description.trim(),byUid:userUid,atWorldTime:room.worldTime,roll});assertCharmEventBytes(rows);scope();consumption.write();
  for(const entry of actors.values())if(entry.touched)tx.update(entry.ref,{[entry.kind==='characters'?'combat':'spellcasting']:entry.value[entry.kind==='characters'?'combat':'spellcasting'],revision:entry.revision+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  for(const entry of tokens.values())if(entry.touched)tx.update(entry.ref,{effectConditions:entry.value.effectConditions||{},updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  tx.update(roomRef,{spellCharmEvents:rows,updatedAt:serverTimestamp()});return {alreadyApplied:false,event:cloneFirestoreData(event),roll};
 });
}
