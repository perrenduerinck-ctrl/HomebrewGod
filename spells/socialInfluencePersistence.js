import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {getAbilityCheckContext,resolveAbilityCheck} from '../combat/abilityChecks.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {createRollDiceRecorder} from '../combat/rollDiceModifiers.js';
import {prepareSavingThrowConsumption} from '../combat/savingThrowConsumption.js';
import {clearConcentrationForSpell} from '../combat/concentrationChecks.js';
import {captureSocialCheckScope} from './spellSocialInfluence.js';
import {readSocialEvents,assertSocialEventBytes,socialEventEnding} from './socialInfluenceEvents.js';
import {isGuidedSpellCast,decideGuidedSpellCast,stopGuidedSpellCast} from './guidedSpellCasts.js';
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/'),note=v=>typeof v==='string'&&v.trim().length>=10&&v.length<=500;
const canonical=v=>JSON.stringify(v,(_k,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
export async function commandSocialInfluence(deps){
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,eventId,sourceKind,sourceActorId,operation,commandId,check,aftermath,note:endingNote='',optionalChoice=null,random=Math.random,getCurrentScope=()=>({roomCode,userUid})}=deps;
 if(![roomCode,userUid,eventId,sourceActorId,commandId].every(id)||!['characters','monsters'].includes(sourceKind)||!['check','sync','end','aftermath'].includes(operation))throw Error('Choose the saved social influence and a valid operation.');
 if(operation==='end'&&!note(endingNote))throw Error('Record why the social influence is ending.');
 if(operation==='check'&&(!check||Object.keys(check).some(key=>!['description','bonus','dc','fearSourceVisible'].includes(key))||!note(check.description)||!Number.isInteger(check.bonus)||Math.abs(check.bonus)>100))throw Error('Describe this actual Charisma check and its full bonus, including proficiency.');
 if(operation==='aftermath'&&(!aftermath||Object.keys(aftermath).some(key=>!['awarenessRecorded','attitude','note'].includes(key))||aftermath.awarenessRecorded!==true||!['hostile','unchanged','other'].includes(aftermath.attitude)||!note(aftermath.note)))throw Error('Record awareness of the influence and the DM’s attitude/consequence ruling.');
 const intent=canonical({operation,check:check||null,aftermath:aftermath||null,note:endingNote}),recordDice=createRollDiceRecorder(random);let dice=null;
 return runActorTransaction({db,doc,runTransaction,roomCode,userUid,sourceKind,sourceActorId,getCurrentScope},async(tx,capture)=>{
  const scope=()=>{const now=getCurrentScope();if(now.roomCode!==roomCode||now.userUid!==userUid)throw Error('The room or account changed.');};scope();
  const roomRef=doc(db,'rooms',roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw Error('Only the current room DM can record social checks or consequences.');
  const room=roomSnap.data(),rows=cloneFirestoreData(readSocialEvents(room)),event=rows.find(row=>row.id===eventId&&row.sourceKind===sourceKind&&row.sourceActorId===sourceActorId);if(!event)throw Error('Choose the original social-influence caster and event.');
  const prior=operation==='check'?event.checks.find(row=>row.id===commandId):operation==='aftermath'&&event.aftermath?.commandId===commandId?event.aftermath:operation==='end'&&event.ending?.commandId===commandId?event.ending:null;
  if(prior){if(prior.intent!==intent)throw Error('This command already belongs to a different social decision.');return {alreadyApplied:true,event:cloneFirestoreData(event),roll:prior.roll};}
  if(!Number.isFinite(room.worldTime)||room.worldTime<event.createdAtWorldTime)throw Error('Review campaign time before recording the social influence.');
  if(operation==='aftermath'){
   if(event.status!=='ended'||event.aftermath)throw Error('End the influence first, or retain its existing aftermath decision.');
   event.aftermath={commandId,intent,byUid:userUid,atWorldTime:room.worldTime,awarenessRecorded:true,attitude:aftermath.attitude,note:aftermath.note.trim()};assertSocialEventBytes(rows);scope();tx.update(roomRef,{socialInfluences:rows,updatedAt:serverTimestamp()});return {alreadyApplied:false,event:cloneFirestoreData(event)};
  }
  if(event.status!=='active'){if(operation==='sync')return {alreadyApplied:true,event:cloneFirestoreData(event)};throw Error('This social influence ended; its old bonus cannot be used.');}
  const sourceRef=doc(db,'rooms',roomCode,sourceKind,sourceActorId),snap=await tx.get(sourceRef),actor=snap.exists()?cloneFirestoreData(snap.data()):null,stateKey=sourceKind==='characters'?'combat':'spellcasting',state=actor?.[stateKey]||{};if(snap.exists())capture(snap);
  const ending=socialEventEnding(event,state,room);
  if(operation==='sync'&&!ending)return {alreadyApplied:true,event:cloneFirestoreData(event)};
  if(operation==='check'){
   if(ending)throw Error('This social influence ended. Refresh its saved ending before using the old bonus.');
   if(actor.visibility==='dm'||state.activeSpellForm)throw Error('This check requires private or transformed DM resolution.');
   const tokenRef=doc(db,'rooms',roomCode,'tokens',event.sourceTokenId),tokenSnap=await tx.get(tokenRef),targetSnap=await tx.get(doc(db,'rooms',roomCode,'tokens',event.scope.targetTokenId));if(!tokenSnap.exists()||!targetSnap.exists())throw Error('A bound social creature token was removed; use recorded manual resolution.');
   const token={...tokenSnap.data(),id:event.sourceTokenId},target={...targetSnap.data(),id:event.scope.targetTokenId},actual=captureSocialCheckScope(target),source=captureSocialCheckScope(token);
   if(actual.targetActorKey!==event.scope.targetActorKey||source.targetActorKey!==sourceKind+':'+sourceActorId)throw Error('A social creature was relinked; review the original identities.');
   const split=actual.targetActorKey.indexOf(':'),targetKind=actual.targetActorKey.slice(0,split),targetActor=await tx.get(doc(db,'rooms',roomCode,targetKind,actual.targetActorKey.slice(split+1)));if(!targetActor.exists()||targetActor.data().visibility==='dm'||targetActor.data()[targetKind==='characters'?'combat':'spellcasting']?.activeSpellForm)throw Error('The recipient needs private or transformed resolution.');
   const context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns},current=await readCombatEffectContext(tx,{db,doc,roomCode,token,context}),benefit={id:event.id,name:event.spellName,spell:{socialCheck:event.scope},modifiers:[{kind:'scoped-ability-check',mode:'advantage',ability:'cha'}]},effects=[...current.effects,benefit];
   const rollContext=getAbilityCheckContext({ability:'cha',bonus:check.bonus,effects,directedTarget:target,fearSourceVisible:check.fearSourceVisible??null});dice||=[1+Math.floor(random()*20),1+Math.floor(random()*20)];
   const roll=resolveAbilityCheck({context:rollContext,dice,dc:check.dc??null,extraDice:recordDice(rollContext.bonusDice),optionalChoice});
   const actors=new Map([[sourceKind+':'+sourceActorId,{ref:sourceRef,value:actor,kind:sourceKind,id:sourceActorId,revision:Number(actor.revision)||0,touched:false}]]),tokens=new Map([[token.id,{ref:tokenRef,value:token,touched:false}]]),consumption=await prepareSavingThrowConsumption(tx,{db,doc,roomCode,effects,ability:'cha',actors,tokens,capture,optionalRoll:roll,rollKind:'ability-check'});roll.consumedEffectIds=consumption.ids;
   if(event.checks.length>=32)throw Error('Retain and archive the social check history before adding another.');event.checks.push({id:commandId,intent,description:check.description.trim(),byUid:userUid,atWorldTime:room.worldTime,roll});assertSocialEventBytes(rows);scope();consumption.write();
   for(const entry of actors.values())if(entry.touched)tx.update(entry.ref,{[entry.kind==='characters'?'combat':'spellcasting']:entry.value[entry.kind==='characters'?'combat':'spellcasting'],revision:entry.revision+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
   for(const entry of tokens.values())if(entry.touched)tx.update(entry.ref,{effectConditions:entry.value.effectConditions||{},updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
   tx.update(roomRef,{socialInfluences:rows,updatedAt:serverTimestamp()});return {alreadyApplied:false,event:cloneFirestoreData(event),roll};
  }
  event.status='ended';event.ending={commandId,intent,byUid:userUid,atWorldTime:room.worldTime,note:operation==='end'?endingNote.trim():ending};
  if(actor){clearConcentrationForSpell(state,event.spellId,event.concentrationStartedAtMillis);const index=state.spellOutcomes?.findIndex(row=>row.id===event.castId),request=index>=0?state.spellOutcomes[index]:null;if(isGuidedSpellCast(request)&&request.guided.status==='active'&&request.spellId===event.spellId&&request.sourceActorKey===event.sourceKind+':'+event.sourceActorId&&request.concentrationStartedAtMillis===event.concentrationStartedAtMillis&&canonical(request.guided.influence?.scope)===canonical(event.scope)){state.spellOutcomes[index]=(operation==='end'?decideGuidedSpellCast(request,{commandId,byUid:userUid,outcome:'end',summary:event.ending.note,reviewedRules:true}):stopGuidedSpellCast(request,{commandId,byUid:userUid,outcome:ending.includes('expired')?'expired':'concentration-ended',summary:event.ending.note})).record;}}
  assertSocialEventBytes(rows);scope();if(actor)tx.update(sourceRef,{[stateKey]:state,revision:(Number(actor.revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});tx.update(roomRef,{socialInfluences:rows,updatedAt:serverTimestamp()});return {alreadyApplied:false,event:cloneFirestoreData(event)};
 });
}
