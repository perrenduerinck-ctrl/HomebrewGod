import {readCharmTargetReview,charmSavingEffects} from '../spells/spellCharmResolution.js';
import {assertTerrainSaveReceipt} from '../spells/spellTerrainSaves.js';
import {getSpellTargetFactsState,recordSpellTargetFacts} from '../spells/spellTargetFacts.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {assertLinkedTargetReview} from '../spells/spellLinkedTargets.js';
import {captureSavingThrowEvent,assertSavingThrowEvent,findSavingThrowEvent,savingThrowRequestFingerprint} from './savingThrowEvents.js';
import {prepareSavingThrowConsumption} from './savingThrowConsumption.js';
import {getSpellTargetTypeState} from '../spells/spellTargetTypeEffects.js';
import {assertCastInterruptionReleased,castInterruptionRows} from './castInterruptions.js';
import {runActorTransaction} from './actorTransaction.js';
import {createRollDiceRecorder} from './rollDiceModifiers.js';
import {getSavingThrowContext,resolveSavingThrow} from './savingThrows.js';
import {getActorSavingThrowBonus} from './savingThrowBonuses.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
const stateFor=(actor,kind)=>kind==='characters'?(actor.combat||={}):(actor.spellcasting||={});
const link=t=>t.linkedCharacterId?'characters:'+t.linkedCharacterId:(t.linkedMonsterId||t.linkedMonster?.id)?'monsters:'+(t.linkedMonsterId||t.linkedMonster.id):'';
export async function recordSavingThrow({db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceKind,sourceActorId,requestId,targetId,options={},getCurrentScope=()=>({roomCode,userUid}),random=Math.random}){
 if(!['characters','monsters'].includes(sourceKind))throw new Error('Choose a saved spellcaster.');
 for(const key of ['bonus','dc'])if(options[key]!=null&&(!Number.isInteger(options[key])||Math.abs(options[key])>100))throw new Error('Use a valid saving throw bonus and DC.');
 let dice=null;options=structuredClone(options);const recordDice=createRollDiceRecorder(random);
 return runActorTransaction({db,doc,runTransaction,roomCode,userUid,sourceKind,sourceActorId,getCurrentScope},async(tx,capture)=>{
  const scope=()=>{const s=getCurrentScope();if(s.roomCode!==roomCode||s.userUid!==userUid)throw new Error('The room or account changed.');};scope();
  const room=await tx.get(doc(db,'rooms',roomCode));if(!room.exists()||room.data().dmUid!==userUid)throw new Error('Only the current room DM can record saving throws.');
  const sourceRef=doc(db,'rooms',roomCode,sourceKind,sourceActorId),sourceSnap=await tx.get(sourceRef);if(!sourceSnap.exists())throw new Error('The spellcaster no longer exists.');capture(sourceSnap);
  const source=cloneFirestoreData(sourceSnap.data()),state=stateFor(source,sourceKind),request=state.spellOutcomes?.find(r=>r.id===requestId);
  if(!request||request.status!=='pending'||!isSpellOutcomeRequest(request)||!request.save)throw new Error('This spell is no longer awaiting a saving throw.');
  await assertTerrainSaveReceipt(room.data(),request,sourceKind+':'+sourceActorId);
  assertCastInterruptionReleased(castInterruptionRows(room.data()),sourceKind,sourceActorId,request);
  if(request.concentration&&(state.concentration?.spellId!==request.spellId||state.concentration?.startedAtMillis!==request.concentrationStartedAtMillis))throw new Error('The spell concentration has ended.');
  const eventIdentity={sourceKind,sourceActorId,requestId,targetId},requestFingerprint=await savingThrowRequestFingerprint(request);
  if(request.saveRolls?.[targetId]){if(request.saveRolls[targetId].mode==='automatic-success'&&!request.saveRolls[targetId].savingThrowEventId)throw Error('This automatic success has no protected DM record. Review and dismiss the untrusted cast.');assertSavingThrowEvent(room.data(),eventIdentity,request.saveRolls[targetId],requestFingerprint);return {alreadyRolled:true,roll:request.saveRolls[targetId]};}
  if(findSavingThrowEvent(room.data(),eventIdentity))throw Error('This saving throw was removed after the DM recorded it. Review the original event.');
  assertLinkedTargetReview(request,options);
  const captured=request.targets.find(t=>t.tokenId===targetId);if(!captured||captured.collection!=='tokens'||request.sourceCollection!=='tokens')throw new Error('Private saves require a private DM workflow.');
  const from=await tx.get(doc(db,'rooms',roomCode,'tokens',request.sourceTokenId)),to=await tx.get(doc(db,'rooms',roomCode,'tokens',targetId));if(!from.exists()||!to.exists()||link(from.data())!==sourceKind+':'+sourceActorId||link(to.data())!==(captured.characterId?'characters:'+captured.characterId:captured.monsterId?'monsters:'+captured.monsterId:''))throw new Error('A spell token was removed or relinked.');
  for(const [token,sceneId,floorId] of [[from.data(),request.sceneId,request.floorId],[to.data(),captured.sceneId,captured.floorId]])if(String(token.sceneId||'')!==sceneId||String(token.floorId||'')!==floorId)throw new Error('A spell token changed map or floor.');
  if(request.mapId&&String(room.data().currentMap?.id||room.data().currentMapId||'')!==request.mapId)throw new Error('The current map changed.');
  const actors=new Map([[sourceKind+':'+sourceActorId,{ref:sourceRef,value:source,kind:sourceKind,id:sourceActorId,revision:Number(sourceSnap.data().revision)||0,touched:true}]]),tokens=new Map([[request.sourceTokenId,{ref:doc(db,'rooms',roomCode,'tokens',request.sourceTokenId),value:{...cloneFirestoreData(from.data()),id:request.sourceTokenId},touched:false}],[targetId,{ref:doc(db,'rooms',roomCode,'tokens',targetId),value:{...cloneFirestoreData(to.data()),id:targetId},touched:false}]]);
  const key=link(to.data()),split=key.indexOf(':'),kind=key.slice(0,split),id=key.slice(split+1);let target=key===sourceKind+':'+sourceActorId?source:{};
  if(key&&key!==sourceKind+':'+sourceActorId){const ref=doc(db,'rooms',roomCode,kind,id),snap=await tx.get(ref);if(!snap.exists())throw new Error('The linked target no longer exists.');target=cloneFirestoreData(snap.data());actors.set(key,{ref,value:target,kind,id,revision:Number(snap.data().revision)||0,touched:false});}
  const context={worldTime:Number(room.data().worldTime)||0,initiative:room.data().initiativeState||{},spellTurns:room.data().spellTurns},effectState=await readCombatEffectContext(tx,{db,doc,roomCode,token:{...to.data(),id:targetId},context}),effects=effectState.effects,derivedBonus=getActorSavingThrowBonus(target,kind,request.save.ability),bonus=options.bonus??derivedBonus;
  const targetFacts=getSpellTargetFactsState(request.targetFacts,{actor:target,token:{...to.data(),id:targetId},effectContext:{...effectState,context},choices:options.targetFacts||{}});if(targetFacts.needsReview||targetFacts.eligible===false)throw Error(targetFacts.reason);
  const targetType=getSpellTargetTypeState(request,target,to.data(),options.targetCreatureType||'');if(targetType.needsReview||targetType.eligible===false)throw Error(targetType.reason);
  const charmReview=await readCharmTargetReview(tx,{db,doc,roomCode,room:room.data(),request,sourceActor:source,sourceToken:{...from.data(),id:request.sourceTokenId},targetActor:target,targetToken:{...to.data(),id:targetId},choice:options,effectState});if(charmReview&&!charmReview.eligible)throw Error(charmReview.reason);
  if(charmReview&&options.rollMode&&options.rollMode!=='auto'&&(options.charmSaveModeOverride!==true||typeof options.charmSaveOverrideReason!=='string'||!options.charmSaveOverrideReason.trim()||options.charmSaveOverrideReason.length>500))throw Error('Use the charm’s automatic saving throw mode, or record an explicit DM mode override reason.');
  const savingContext=getSavingThrowContext({ability:request.save.ability,actor:target,token:to.data(),effects:[...effects,...targetType.effects,...charmSavingEffects(charmReview)],bonus,coverBonus:options.coverBonus??0,ignoreCover:request.saveRules?.cover==='ignored',automaticSuccessConditions:request.saveRules?.automaticSuccessConditions||[]});savingContext.notes.push(...[targetType.reason,targetType.reviewNote].filter(Boolean));const roll=resolveSavingThrow({dice:savingContext.automaticSuccess?null:(dice||=[1+Math.floor(random()*20),1+Math.floor(random()*20)]),dc:options.dc??request.save.dc,context:savingContext,extraDice:savingContext.automaticFailure||savingContext.automaticSuccess?[]:recordDice(savingContext.bonusDice),rollMode:options.rollMode||'auto',optionalChoice:options.optionalChoice||null});
  if(charmReview){roll.charmReview=charmReview;roll.notes.push(charmReview.reason);if(options.charmSaveModeOverride===true)roll.notes.push('DM charm save mode override: '+options.charmSaveOverrideReason.trim());}
  if(request.linkedTargets)roll.notes.push('DM confirmed primary visibility and declared target geometry.');
  if(request.targetFacts){roll.targetFacts=recordSpellTargetFacts(request.targetFacts,targetFacts,userUid);roll.notes.push(targetFacts.reason);}
  if(request.targetTypeEffects)roll.targetCreatureType=targetType.creatureType;
  if(options.rollMode&&options.rollMode!=='auto')roll.notes.push('DM selected '+options.rollMode+' saving throw mode.');
  if(options.bonus!=null)roll.notes.push('DM supplied the saving throw bonus'+(derivedBonus==null?'.':' (derived bonus '+derivedBonus+').'));
  if(options.dc!=null&&options.dc!==request.save.dc)roll.notes.push('DM supplied DC '+options.dc+' (cast DC '+(request.save.dc??'unknown')+').');
  const consumption=await prepareSavingThrowConsumption(tx,{db,doc,roomCode,effects,ability:request.save.ability,actors,tokens,capture,optionalRoll:roll});
  roll.consumedEffectIds=consumption.ids;roll.recordedAtMillis=Date.now();const event=captureSavingThrowEvent(room.data(),eventIdentity,roll,{actorKey:key,requestFingerprint,recordedByUid:userUid,atMillis:roll.recordedAtMillis});request.saveRolls={...(request.saveRolls||{}),[targetId]:event.roll};scope();
  consumption.write();for(const token of tokens.values())if(token.touched)tx.update(token.ref,{effectConditions:token.value.effectConditions||{},updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  for(const actor of actors.values())if(actor.touched)tx.update(actor.ref,{[actor.kind==='characters'?'combat':'spellcasting']:stateFor(actor.value,actor.kind),revision:actor.revision+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  tx.update(doc(db,'rooms',roomCode),{savingThrowEvents:event.rows,updatedAt:serverTimestamp()});return {alreadyRolled:false,roll:event.roll};
 });
}
