import {readCharmTargetReview,charmSavingEffects} from '../spells/spellCharmResolution.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {recordSpellTargetFacts} from '../spells/spellTargetFacts.js';
import {getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {getSpellTargetTypeState} from '../spells/spellTargetTypeEffects.js';
import {getSavingThrowContext,createExternalSavingThrow} from './savingThrows.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {prepareSavingThrowConsumption} from './savingThrowConsumption.js';
import {captureSavingThrowEvent,savingThrowRequestFingerprint} from './savingThrowEvents.js';
const linkedKey=token=>token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId||token.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
// External outcomes and effect consumption join the caller's HP transaction.
// This function performs reads and prepares changes; it does not write them.
export async function prepareManualSavingThrowEvents(transaction,{db,doc,roomCode,userUid,room,request,decisions,sourceKind,sourceActorId,sourceToken,tokenEntries,actors,extraTokens,deletes,context}){
 if(!request.save)return {room};
 if(request.sourceCollection!=='tokens'||sourceToken.visibility==='dm'||actors.get(sourceKind+':'+sourceActorId)?.value.visibility==='dm')throw Error('Private saves require a private DM workflow.');
 let savedRoom=room;const fingerprint=await savingThrowRequestFingerprint(request),tokens=new Map();
 for(const entry of [...tokenEntries,...extraTokens])if(!tokens.has(entry.id))tokens.set(entry.id,{ref:entry.ref,value:entry.token,touched:false});
 if(!tokens.has(request.sourceTokenId))tokens.set(request.sourceTokenId,{ref:doc(db,'rooms',roomCode,'tokens',request.sourceTokenId),value:{...cloneFirestoreData(sourceToken),id:request.sourceTokenId},touched:false});
 for(const entry of tokenEntries){
  const choice=decisions[entry.id]||{};if(choice.outcome==='skip')continue;
  const actor=actors.get(linkedKey(entry.token))?.value||{};if(entry.token.visibility==='dm'||actor.visibility==='dm')throw Error('Private saves require a private DM workflow.');
  const effectState=await readCombatEffectContext(transaction,{db,doc,roomCode,token:{...entry.token,id:entry.id},context}),effects=effectState.effects.filter(effect=>!deletes.has(effect.id)),existing=request.saveRolls?.[entry.id];
  const charmReview=await readCharmTargetReview(transaction,{db,doc,roomCode,room,request,sourceActor:actors.get(sourceKind+':'+sourceActorId)?.value||{},sourceToken:{...sourceToken,id:request.sourceTokenId},targetActor:actor,targetToken:{...entry.token,id:entry.id},choice,effectState});
  if(existing){
   if(charmReview&&choice.outcome&&choice.outcome!==existing.outcome)throw Error('Use the protected charm saving throw outcome, or record a DM correction.');
   if(existing.mode==='automatic-success'&&!existing.savingThrowEventId)throw Error('This automatic success needs a protected DM record. Record the save again.');
   if(request.targetTypeEffects){const type=getSpellTargetTypeState(request,actor,entry.token,choice.targetCreatureType||'');if(!type.needsReview&&type.eligible!==false&&existing.targetCreatureType!==type.creatureType&&getSavingThrowContext({ability:request.save.ability,actor,token:entry.token,effects}).consumeEffectIds.length)throw Error('Review the changed creature type and its next-save effects with the DM. This older roll cannot resolve that change automatically.');}
   if(!existing.savingThrowEventId){const info=getSavingThrowContext({ability:request.save.ability,actor,token:entry.token,effects});if(info.consumeEffectIds.length&&(!Number.isSafeInteger(existing.recordedAtMillis)||effects.some(effect=>info.consumeEffectIds.includes(effect.id)&&effect.createdAtMillis<=existing.recordedAtMillis)))throw Error('This older saving throw has no DM receipt for its next-save effects. Review the original roll and effects with the DM before applying it.');const adopted=captureSavingThrowEvent(savedRoom,{sourceKind,sourceActorId,requestId:request.id,targetId:entry.id},existing,{actorKey:linkedKey(entry.token),requestFingerprint:fingerprint,recordedByUid:userUid});savedRoom={...savedRoom,savingThrowEvents:adopted.rows};request.saveRolls={...request.saveRolls,[entry.id]:adopted.roll};}
   continue;
  }
  const planned=getSpellTargetAmounts(request,entry.id,decisions,actor,entry.token,{...effectState,effects,context,charmReview});if(planned.results.every(row=>row.outcome==='skip'||row.targetEligibility))continue;
  const type=getSpellTargetTypeState(request,actor,entry.token,choice.targetCreatureType||''),info=getSavingThrowContext({ability:request.save.ability,actor,token:entry.token,effects:[...effects,...type.effects,...charmSavingEffects(charmReview)],coverBonus:choice.saveCoverBonus??0,ignoreCover:request.saveRules?.cover==='ignored',automaticSuccessConditions:request.saveRules?.automaticSuccessConditions||[]}),outcome=planned.results[0]?.outcome;
  if(charmReview&&choice.acknowledgeCharmSave!==true)throw Error('Confirm the external charm save used the original Wisdom DC, combat advantage and any canceling disadvantage.');
  const roll=createExternalSavingThrow({ability:request.save.ability,dc:request.save.dc??null,outcome,context:info,acknowledgeModifiers:choice.acknowledgeSaveModifiers===true,overrideAutomaticFailure:choice.overrideAutomaticFailure===true,overrideAutomaticSuccess:choice.overrideAutomaticSuccess===true,overrideReason:choice.overrideReason,acknowledgeCoverRule:choice.acknowledgeSaveCoverRule===true,acknowledgeOptionalBonus:choice.acknowledgeOptionalBonus===true});
  if(charmReview){roll.charmReview=charmReview;roll.notes.push('DM confirmed original charm save DC, combat advantage and any canceling disadvantage.');}
  if(request.targetFacts){roll.targetFacts=recordSpellTargetFacts(request.targetFacts,planned.targetFacts,userUid);roll.notes.push(planned.targetFacts.reason);}
  if(request.targetTypeEffects)roll.targetCreatureType=type.creatureType;roll.notes.push(...[type.reason,type.reviewNote].filter(Boolean));
  const consumption=await prepareSavingThrowConsumption(transaction,{db,doc,roomCode,effects,ability:request.save.ability,actors,tokens,optionalRoll:roll});roll.consumedEffectIds=consumption.ids;roll.recordedAtMillis=Date.now();
  const captured=captureSavingThrowEvent(savedRoom,{sourceKind,sourceActorId,requestId:request.id,targetId:entry.id},roll,{actorKey:linkedKey(entry.token),requestFingerprint:fingerprint,recordedByUid:userUid,atMillis:roll.recordedAtMillis});savedRoom={...savedRoom,savingThrowEvents:captured.rows};request.saveRolls={...(request.saveRolls||{}),[entry.id]:captured.roll};
  for(const id of consumption.ids)deletes.set(id,doc(db,'rooms',roomCode,'effects',id));
 }
 for(const [id,entry] of tokens)if(entry.touched&&!tokenEntries.some(row=>row.id===id)&&!extraTokens.some(row=>row.id===id))extraTokens.push({ref:entry.ref,id,token:entry.value});
 return {room:savedRoom};
}
