import {getSpellBehaviorSpec,getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {advanceSpellTurns,prepareSpellTurnTransition} from '../combat/spellTurnClock.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {getSavingThrowContext} from '../combat/savingThrows.js';
import {Timestamp} from 'firebase/firestore';
import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,deleteDoc,runTransaction,serverTimestamp,getDocs,collection} from 'firebase/firestore';
import {createEffectPersistence} from '../effects/effectPersistence.js';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';
import {captureConditionBinding} from '../effects/conditionSourceRules.js';
import {prepareConditionActionGuard} from '../combat/conditionActionGuard.js';
import {prepareConditionMovementGuard} from '../combat/conditionMovementGuard.js';

let environment;
const ROOM='CONDITION-BINDINGS',client=(uid='condition-dm')=>environment.authenticatedContext(uid).firestore();
const source={id:'origin',linkedCharacterId:'charmer',x:60,y:50,visibility:'shared'},target={id:'affected',linkedCharacterId:'affected',ownerUid:'condition-player',x:40,y:50,visibility:'shared'};
const raw=(definitionId='charmed')=>({id:'source-bound',roomCode:ROOM,definitionId,type:'condition',name:definitionId,sourceId:'origin',targetTokenId:'affected',duration:{mode:'until-removed'}});
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);environment=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>{await environment?.cleanup();});
beforeEach(async()=>{
 await environment.clearFirestore();await environment.withSecurityRulesDisabled(async context=>{
  const db=context.firestore();for(const [path,value] of [
   [[],{roomCode:ROOM,dmUid:'condition-dm',worldTime:100}],
   [['players','condition-player'],{uid:'condition-player',role:'player'}],
   [['tokens','origin'],source],[['tokens','affected'],target],
   [['characters','charmer'],{id:'charmer',roomCode:ROOM,ownerUid:'other-owner',revision:1,combat:{currentHp:20,maxHp:20}}],
   [['characters','affected'],{id:'affected',roomCode:ROOM,ownerUid:'condition-player',revision:1,combat:{currentHp:20,maxHp:20,slotsRemaining:2}}],
   [['characters','other'],{id:'other',roomCode:ROOM,ownerUid:'other-owner',revision:1,combat:{effectConditions:{unrelated:'poisoned'}}}]
  ])await setDoc(doc(db,'rooms',ROOM,...path),value);
 });
});
const read=async(...path)=>(await getDoc(doc(client(),'rooms',ROOM,...path))).data();
function persistence(uid='condition-dm',db=client(uid)){
 return createEffectPersistence({db,doc,setDoc,deleteDoc,runTransaction,serverTimestamp,getRoomId:()=>ROOM,getUserId:()=>uid,getIsDm:()=>true,prepareTargetMutation:(tx,record,remove,captureActorRevision,options={})=>prepareConditionMutation(tx,{...options,captureActorRevision,db,doc,roomCode:ROOM,userUid:uid,record,remove,serverTimestamp})});
}

test('a real DM transaction saves typed origins and target mirrors under unchanged deployed rules',async()=>{
 const saved=await persistence().save(raw()),record=await read('effects','source-bound');assert.equal(saved.timing.conditionBinding.sourceActorKey,'characters:charmer');assert.equal(record.timing.conditionBinding.targetActorKey,'characters:affected');assert.equal((await read('characters','affected')).combat.effectConditions['source-bound'],'charmed');assert.equal((await read('tokens','affected')).effectConditions['source-bound'],'charmed');assert.equal((await read('tokens','origin')).updatedAtMillis,undefined);
});
test('an owner cannot forge the DM when saving a source-bound condition or writing its public effect',async()=>{
 await assert.rejects(persistence('condition-player').save(raw()),/Only the current room DM/);assert.equal(await read('effects','source-bound'),undefined);await assertFails(setDoc(doc(client('condition-player'),'rooms',ROOM,'effects','source-bound'),{...raw(),createdByUid:'condition-player'}));
});
test('a source relink preserves the saved original creature and removal clears the original affected actor',async()=>{
 const p=persistence(),saved=await p.save(raw());await updateDoc(doc(client(),'rooms',ROOM,'tokens','origin'),{linkedCharacterId:'other'});const retained=await p.save(saved);assert.equal(retained.timing.conditionBinding.sourceActorKey,'characters:charmer');await updateDoc(doc(client(),'rooms',ROOM,'tokens','affected'),{linkedCharacterId:'other'});const other=await read('characters','other');await p.remove(retained);assert.deepEqual((await read('characters','affected')).combat.effectConditions,{});assert.deepEqual(await read('characters','other'),other);assert.equal(await read('effects','source-bound'),undefined);
});
test('a stale selection rejected by a real transaction leaves no partial condition or actor mutation',async()=>{
 const binding=captureConditionBinding({sourceToken:source,targetToken:target,sourceTokenId:'origin',targetTokenId:'affected'});await updateDoc(doc(client(),'rooms',ROOM,'tokens','origin'),{linkedCharacterId:'other'});await assert.rejects(persistence().save({...raw(),timing:{conditionBinding:binding}}),/source or target changed/);assert.equal(await read('effects','source-bound'),undefined);assert.equal((await read('characters','affected')).revision,1);
});
test('two independent DM clients retain one stable binding and both actor updates remain consistent',async()=>{
 const results=await Promise.all([persistence().save(raw()),persistence().save(raw())]);assert(results.every(row=>row.timing.conditionBinding.sourceActorKey==='characters:charmer'));assert.equal((await read('characters','affected')).revision,3);assert.deepEqual((await read('characters','affected')).combat.effectConditions,{'source-bound':'charmed'});
});
test('a player payment transaction can read the guard but cannot pay to attack its known charmer',async()=>{
 await persistence().save(raw());const db=client('condition-player'),ref=doc(db,'rooms',ROOM,'characters','affected');await assert.rejects(runTransaction(db,async tx=>{const before=(await tx.get(ref)).data(),after=structuredClone(before);after.combat.slotsRemaining--;after.combat.spellOutcomes=[{id:'attempt',sourceTokenId:'affected',sourceCollection:'tokens',attack:{type:'melee'},targets:[{tokenId:'origin',collection:'tokens',characterId:'charmer',sceneId:'',floorId:''}]}];await prepareConditionActionGuard(tx,{db,doc,roomCode:ROOM,token:target,before,after,context:{worldTime:100}});tx.update(ref,{combat:after.combat,revision:before.revision+1});}),/cannot attack/);assert.equal((await read('characters','affected')).combat.slotsRemaining,2);
});
test('fresh fear-source reads reject an approaching player movement without changing its token',async()=>{
 await persistence().save(raw('frightened'));const db=client('condition-player');await assert.rejects(runTransaction(db,async tx=>{await prepareConditionMovementGuard(tx,{db,doc,roomCode:ROOM,token:target,context:{worldTime:100},command:{startPosition:{x:40,y:50},endPosition:{x:50,y:50},measurement:{viewportWidth:1000,viewportHeight:500,pixelsPerSquare:50,feetPerSquare:5}}});tx.update(doc(db,'rooms',ROOM,'tokens','affected'),{x:50});}),/moves closer/);assert.equal((await read('tokens','affected')).x,40);
});

import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {calculateEffectModifiers} from '../effects/effectModifiers.js';
import {submitStandingRequest} from '../combat/standingPersistence.js';

async function seedConditionSpell(id,extra={}){
 const spell=getDefaultSpellById(id),request=createSpellOutcomeRequest({id:'condition-cast-'+id+'-'+globalThis.crypto.randomUUID(),spell,slot:{level:spell.level,spellSaveDc:15,spellAttackBonus:7},target:{affectedTokens:[{id:target.id}]},casterToken:source,tokens:[target],castingContext:{worldTime:100},random:()=>.5});request.concentrationStartedAtMillis=request.concentration?1:0;
 await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore(),casterRef=doc(db,'rooms',ROOM,'characters','charmer'),actor=(await getDoc(casterRef)).data(),targetRef=doc(db,'rooms',ROOM,'characters','affected');await updateDoc(casterRef,{combat:{...actor.combat,concentration:request.concentration?{spellId:id,startedAtMillis:1}:null,spellOutcomes:[request]},revision:actor.revision+1});if(Object.keys(extra).length)await updateDoc(targetRef,extra);});
 return request;
}
const applyConditionSpell=(request,decisions={affected:{outcome:'failed-save'}})=>applySpellOutcome({db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'condition-dm',sourceKind:'characters',sourceActorId:'charmer',requestId:request.id,decisions,context:{worldTime:100}});
const conditionEffects=async()=>(await getDocs(collection(client(),'rooms',ROOM,'effects'))).docs.map(snapshot=>normalizeEffectInstance({...snapshot.data(),id:snapshot.id}));

test('real room rules retain the spell-specific speed restriction and atomically remove its dependency group',async()=>{
 const request=await seedConditionSpell('hypnotic-pattern');await applyConditionSpell(request);const effects=await conditionEffects();assert.equal(calculateEffectModifiers({base:{speed:30},effects}).speed,0);const parent=effects.find(effect=>effect.definitionId==='charmed'),child=effects.find(effect=>effect.definitionId==='incapacitated');assert.equal(child.spell.dependsOnCondition,'charmed');await persistence().remove(parent);assert.deepEqual(await conditionEffects(),[]);assert.deepEqual((await read('characters','affected')).combat.effectConditions,{});assert.deepEqual((await read('tokens','affected')).effectConditions,{});
});
test('charm immunity prevents both Hypnotic Pattern conditions in one real transaction',async()=>{
 const request=await seedConditionSpell('hypnotic-pattern',{conditionImmunities:['charmed']});await applyConditionSpell(request);assert.deepEqual(await conditionEffects(),[]);assert.deepEqual((await read('characters','affected')).combat.effectConditions,{});
});
test('Hold Monster cannot paralyze a known undead creature under real permissions',async()=>{
 const request=await seedConditionSpell('hold-monster',{creatureType:'undead'});await applyConditionSpell(request);assert.deepEqual(await conditionEffects(),[]);assert.equal((await read('characters','affected')).combat.currentHp,20);assert.match((await read('characters','charmer')).combat.spellOutcomes[0].results[0].notes,/no effect on undead/);
});
test('unknown target types require review and a later known type cannot be overridden by a stale choice',async()=>{
 const request=await seedConditionSpell('hold-monster');await assert.rejects(applyConditionSpell(request),/Confirm the target creature type/);assert.equal((await read('characters','affected')).revision,1);await updateDoc(doc(client(),'rooms',ROOM,'characters','affected'),{creatureType:'undead',revision:2});await assert.rejects(applyConditionSpell(request,{affected:{outcome:'failed-save',targetCreatureType:'humanoid'}}),/type changed/);assert.equal((await read('characters','charmer')).combat.spellOutcomes[0].status,'pending');await applyConditionSpell(request);assert.deepEqual(await conditionEffects(),[]);
});
test('an owner cannot stand during Hideous Laughter and becomes eligible after the blocking effect ends',async()=>{
 const request=await seedConditionSpell('hideous-laughter',{abilities:{scores:{int:10}}});await applyConditionSpell(request);const db=client('condition-player'),submit=()=>submitStandingRequest({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'condition-player',tokenId:'affected'});await assert.rejects(submit(),/prevents standing/);assert.equal((await read('characters','affected')).combat.standRequests,undefined);const effect=(await conditionEffects()).find(row=>row.definitionId==='incapacitated');await persistence().remove(effect);const result=await submit();assert.equal(result.direct,false);assert.equal((await read('characters','affected')).combat.standRequests[0].status,'pending');assert.equal((await conditionEffects())[0].definitionId,'prone');
});

test('Hideous Laughter checks fresh canonical Intelligence and applies no conditions below five',async()=>{
 const request=await seedConditionSpell('hideous-laughter',{abilities:{scores:{int:4}}});await applyConditionSpell(request);assert.deepEqual(await conditionEffects(),[]);assert.equal((await read('characters','affected')).combat.currentHp,20);assert.match((await read('characters','charmer')).combat.spellOutcomes[0].results[0].notes,/INT 4/);
});
test('a missing Intelligence score requires a DM fact without partial writes and records that fact',async()=>{
 const request=await seedConditionSpell('hideous-laughter'),before=await read('characters','affected');await assert.rejects(applyConditionSpell(request),/Confirm the target.*INT score/);assert.deepEqual(await read('characters','affected'),before);assert.deepEqual(await conditionEffects(),[]);await applyConditionSpell(request,{affected:{outcome:'failed-save',targetAbilityScore:10}});assert.equal((await conditionEffects()).length,2);const result=(await read('characters','charmer')).combat.spellOutcomes[0].results[0];assert.match(result.notes,/DM confirmed target INT score: 10/);
});
test('a new canonical Intelligence score cannot be overridden by an earlier DM choice',async()=>{
 const request=await seedConditionSpell('hideous-laughter');await updateDoc(doc(client(),'rooms',ROOM,'characters','affected'),{abilities:{scores:{int:4}},revision:2});await assert.rejects(applyConditionSpell(request,{affected:{outcome:'failed-save',targetAbilityScore:10}}),/score changed to 4/);assert.deepEqual(await conditionEffects(),[]);assert.equal((await read('characters','charmer')).combat.spellOutcomes[0].status,'pending');await applyConditionSpell(request);assert.deepEqual(await conditionEffects(),[]);
});
test('a player cannot resolve spell effects by supplying an unknown target score and claiming DM status',async()=>{
 const request=await seedConditionSpell('hideous-laughter');await assert.rejects(applySpellOutcome({db:client('condition-player'),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'condition-player',getIsDm:()=>true,sourceKind:'characters',sourceActorId:'charmer',requestId:request.id,decisions:{affected:{outcome:'failed-save',targetAbilityScore:10}},context:{worldTime:100}}),/DM|permission/i);assert.deepEqual(await conditionEffects(),[]);assert.equal((await read('characters','charmer')).combat.spellOutcomes[0].status,'pending');
});


import {applyGameplayAction as damageAction} from '../characterSheet/gameplayState.js';
import {resolveConditionDamageEvent} from '../effects/conditionDamagePersistence.js';
async function damageConditionTarget(amount=3){const ref=doc(client('condition-player'),'rooms',ROOM,'characters','affected'),actor=(await getDoc(ref)).data();damageAction(actor,{type:'damage',amount});await updateDoc(ref,{combat:actor.combat,revision:actor.revision+1});return actor.combat.conditionDamageEvents.at(-1);}
const finishDamage=(event,extra={})=>resolveConditionDamageEvent({db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'condition-dm',sourceKind:'characters',sourceActorId:'affected',eventId:event.id,approveRecordedDamage:true,expectedEvent:event,...extra});
test('saved player damage ends both Hypnotic Pattern effects after DM reconnect, cleans aliases and records one receipt',async()=>{
 const request=await seedConditionSpell('hypnotic-pattern');await applyConditionSpell(request);const conditions=(await read('characters','affected')).combat.effectConditions;await setDoc(doc(client(),'rooms',ROOM,'tokens','alias'),{linkedCharacterId:'affected',effectConditions:conditions,visibility:'shared'});const event=await damageConditionTarget();assert.equal((await conditionEffects()).length,2);await Promise.all([finishDamage(event,{aliasTokenIds:['alias']}),finishDamage(event,{aliasTokenIds:['alias']})]);assert.deepEqual(await conditionEffects(),[]);const actor=await read('characters','affected');assert.deepEqual(actor.combat.effectConditions,{});assert.equal(actor.combat.currentHp,17);assert.equal(actor.combat.conditionDamageEvents.length,0);assert.equal(actor.combat.conditionDamageHistory.length,1);assert.equal(actor.combat.conditionDamageHistory[0].endedEffectIds.length,2);assert.deepEqual((await read('tokens','affected')).effectConditions,{});assert.deepEqual((await read('tokens','alias')).effectConditions,{});assert.equal((await finishDamage(event)).alreadyResolved,true);
});
test('delayed damage cleanup preserves a newer cast and an unrelated actor even after a token relinks',async()=>{
 await applyConditionSpell(await seedConditionSpell('hypnotic-pattern'));const event=await damageConditionTarget(),existing=await conditionEffects();await persistence().save({...existing[0],id:'new-pattern',createdAtMillis:event.createdAtMillis+10000,spell:{...existing[0].spell,castId:'new-cast'}});await updateDoc(doc(client(),'rooms',ROOM,'tokens','affected'),{linkedCharacterId:'other',effectConditions:{unrelated:'poisoned'}});await persistence().save({...raw('poisoned'),id:'unrelated-effect',targetTokenId:'origin'});const other=await read('characters','other');await finishDamage(event);assert.deepEqual(await read('characters','other'),other);assert.deepEqual((await read('tokens','affected')).effectConditions,{unrelated:'poisoned'});assert.equal((await conditionEffects()).length,2);assert((await conditionEffects()).some(effect=>effect.id==='new-pattern'));const remaining=(await read('characters','affected')).combat.effectConditions;assert(existing.every(effect=>!remaining[effect.id]));assert(remaining['new-pattern']);
});
test('an owner cannot process condition cleanup with a forged DM claim',async()=>{
 await applyConditionSpell(await seedConditionSpell('hypnotic-pattern'));const event=await damageConditionTarget();await assert.rejects(finishDamage(event,{db:client('condition-player'),userUid:'condition-player',getIsDm:()=>true}),/Only the current room DM/);assert.equal((await conditionEffects()).length,2);assert.equal((await read('characters','affected')).combat.conditionDamageEvents.length,1);
});

test('a linked alias arriving after reconnect is repaired from the receipt without replaying damage or removing a new effect',async()=>{
 await applyConditionSpell(await seedConditionSpell('hypnotic-pattern'));const conditions=(await read('characters','affected')).combat.effectConditions,event=await damageConditionTarget();await finishDamage(event);await setDoc(doc(client(),'rooms',ROOM,'tokens','late-alias'),{linkedCharacterId:'affected',effectConditions:{...conditions,newer:'poisoned'},visibility:'shared'});const before=await read('characters','affected'),result=await finishDamage(event,{aliasTokenIds:['late-alias']});assert.equal(result.alreadyResolved,true);assert.equal(result.cleanedAliases,1);assert.deepEqual((await read('tokens','late-alias')).effectConditions,{newer:'poisoned'});assert.deepEqual(await read('characters','affected'),before);assert.equal((await finishDamage(event,{aliasTokenIds:['late-alias']})).cleanedAliases,0);
});

test('clock skew on the player device cannot suppress a captured damage-ending event',async()=>{
 await applyConditionSpell(await seedConditionSpell('hypnotic-pattern'));const event=await damageConditionTarget(),actor=await read('characters','affected');actor.combat.conditionDamageEvents[0].createdAtMillis=1;event.createdAtMillis=1;await updateDoc(doc(client('condition-player'),'rooms',ROOM,'characters','affected'),{combat:actor.combat,revision:actor.revision+1});await finishDamage(event);assert.deepEqual(await conditionEffects(),[]);assert.equal((await read('characters','affected')).combat.conditionDamageHistory[0].createdAtMillis,1);
});

test('player-entered damage needs a fresh DM confirmation before ending a DM-managed condition',async()=>{
 await applyConditionSpell(await seedConditionSpell('hypnotic-pattern'));const actor=await read('characters','affected'),event={id:'untrusted-player-damage',createdAtMillis:Date.now(),damage:1,effectIds:Object.keys(actor.combat.effectConditions)};actor.combat.conditionDamageEvents=[event];await updateDoc(doc(client('condition-player'),'rooms',ROOM,'characters','affected'),{combat:actor.combat,revision:actor.revision+1});await assert.rejects(finishDamage(event,{approveRecordedDamage:false}),/Confirm.*recorded damage/);await assert.rejects(finishDamage(event,{expectedEvent:{...event,damage:2}}),/recorded damage changed/);assert.equal((await conditionEffects()).length,2);assert.equal((await read('characters','affected')).combat.currentHp,20);await finishDamage(event);assert.equal((await read()).conditionDamageReceipts[0].confirmedRecordedDamageByUid,'condition-dm');assert.deepEqual(await conditionEffects(),[]);
});
test('player-editable actor history cannot authorize alias cleanup without a real DM room receipt',async()=>{
 const ref=doc(client('condition-player'),'rooms',ROOM,'characters','affected'),actor=await read('characters','affected');actor.combat.conditionDamageHistory=[{id:'forged-receipt',endedEffectIds:['unknown-legacy-condition']}];await updateDoc(ref,{combat:actor.combat,revision:actor.revision+1});await setDoc(doc(client(),'rooms',ROOM,'tokens','alias'),{linkedCharacterId:'affected',visibility:'shared',effectConditions:{'unknown-legacy-condition':'charmed'}});const result=await finishDamage({id:'forged-receipt'},{aliasTokenIds:['alias']});assert.equal(result.cleanedAliases,0);assert.deepEqual((await read('tokens','alias')).effectConditions,{'unknown-legacy-condition':'charmed'});await assertFails(updateDoc(doc(client('condition-player'),'rooms',ROOM),{conditionDamageReceipts:[{id:'forged-receipt',sourceActorKey:'characters:affected',endedEffectIds:['unknown-legacy-condition']}]}));
});
test('re-inserting an already confirmed damage ID cannot end effects from a newer cast',async()=>{
 await applyConditionSpell(await seedConditionSpell('hypnotic-pattern'));const event=await damageConditionTarget();await finishDamage(event);const old=(await read()).conditionDamageReceipts[0];await applyConditionSpell(await seedConditionSpell('hypnotic-pattern'));const actor=await read('characters','affected'),newIds=Object.keys(actor.combat.effectConditions);actor.combat.conditionDamageEvents=[{...event,effectIds:newIds}];await updateDoc(doc(client('condition-player'),'rooms',ROOM,'characters','affected'),{combat:actor.combat,revision:actor.revision+1});assert.equal((await finishDamage(event,{expectedEvent:{...event,effectIds:newIds}})).alreadyResolved,true);assert.equal((await conditionEffects()).length,2);assert.equal((await read()).conditionDamageReceipts.length,1);assert.deepEqual((await read()).conditionDamageReceipts[0],old);
});

test('the DM can dismiss a player damage trigger without changing HP or ending conditions',async()=>{
 await applyConditionSpell(await seedConditionSpell('hypnotic-pattern'));const event=await damageConditionTarget(),before=await read('characters','affected');const result=await finishDamage(event,{approveRecordedDamage:false,dismissRecordedDamage:true});assert.equal(result.dismissed,true);assert.equal((await read('characters','affected')).combat.currentHp,before.combat.currentHp);assert.deepEqual((await read('characters','affected')).combat.effectConditions,before.combat.effectConditions);assert.equal((await conditionEffects()).length,2);assert.equal((await read()).conditionDamageReceipts[0].resolution,'dismissed');assert.equal((await read('characters','affected')).combat.conditionDamageEvents.length,0);assert.equal((await finishDamage(event)).alreadyResolved,true);
});


import {resolveConditionDamageSave} from '../effects/conditionSavingThrowPersistence.js';
async function queuedLaughter(extra={abilities:{scores:{int:10,wis:10}}}){await applyConditionSpell(await seedConditionSpell('hideous-laughter',extra));const event=await damageConditionTarget();await finishDamage(event);const effect=(await conditionEffects()).find(value=>value.definitionId==='incapacitated');assert.equal(effect.spell.pendingDamageSaves[0].id,event.id);return {event,effect};}
const saveDamage=(effect,event,extra={})=>resolveConditionDamageSave({db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'condition-dm',targetActorKey:'characters:affected',effectId:effect.id,damageEventId:event.id,random:()=>.9,...extra});
test('two DM clients resolve one damage-triggered Wisdom save with advantage, preserve prone and retain one receipt',async()=>{
 const {event,effect}=await queuedLaughter(),results=await Promise.all([saveDamage(effect,event),saveDamage(effect,event)]);assert.equal(results.filter(value=>!value.alreadyResolved).length,1);assert(results.every(value=>value.passed));const actor=await read('characters','affected');assert.equal(actor.combat.conditionSavingThrowHistory.length,1);assert.equal(actor.combat.conditionSavingThrowHistory[0].roll.mode,'advantage');assert.deepEqual(actor.combat.conditionSavingThrowHistory[0].roll.dice,[19,19]);assert.equal((await conditionEffects()).length,1);assert.equal((await conditionEffects())[0].definitionId,'prone');assert(actor.combat.conditionDamageHistory[0].endedEffectIds.includes(effect.id));let draws=0;assert.equal((await saveDamage(effect,event,{random:()=>{draws++;return 0;}})).alreadyResolved,true);assert.equal(draws,0);
});

test('Hideous Laughter damage-save success ends only its original concentration and records the ending',async()=>{
 const {event,effect}=await queuedLaughter();const result=await saveDamage(effect,event);assert(result.passed);assert.equal(result.receipt.spellEnding.ended,true);assert.equal(result.receipt.spellEnding.castId,effect.spell.castId);assert.equal((await read('characters','charmer')).combat.concentration,null);assert.deepEqual((await conditionEffects()).map(e=>e.definitionId),['prone']);
});
test('Hideous Laughter cannot resolve an old damage save against a newer same-spell concentration',async()=>{
 const {event,effect}=await queuedLaughter(),source=await read('characters','charmer');await updateDoc(doc(client(),'rooms',ROOM,'characters','charmer'),{'combat.concentration':{spellId:'hideous-laughter',startedAtMillis:2},revision:source.revision+1});await assert.rejects(saveDamage(effect,event),/expired|concentration ended/);assert.equal((await read('characters','charmer')).combat.concentration.startedAtMillis,2);assert.equal((await read('characters','affected')).combat.conditionSavingThrowHistory,undefined);assert.equal((await conditionEffects()).length,2);
});
test('an unknown saved spell-ending version cannot silently resolve a damage save',async()=>{
 const {event,effect}=await queuedLaughter();await environment.withSecurityRulesDisabled(async c=>updateDoc(doc(c.firestore(),'rooms',ROOM,'effects',effect.id),{'timing.spell.saveEndingVersion':99}));await assert.rejects(saveDamage(effect,event),/ending needs DM review/);assert.equal((await conditionEffects()).length,2);assert.equal((await read('characters','charmer')).combat.concentration.startedAtMillis,1);assert.equal((await read('characters','affected')).combat.conditionSavingThrowHistory,undefined);
});
test('failed damage saves consume just one damage event and later damage gets an independent recorded save',async()=>{
 const {event,effect}=await queuedLaughter();const second=await damageConditionTarget(1);await finishDamage(second);assert.equal((await conditionEffects()).find(value=>value.id===effect.id).spell.pendingDamageSaves.length,2);const failure=await saveDamage(effect,event,{random:()=>0});assert.equal(failure.passed,false);assert.equal(failure.roll.mode,'advantage');assert.deepEqual((await read()).conditionDamageReceipts.find(value=>value.id===event.id).queuedSaveEffectIds,[]);assert.equal((await conditionEffects()).find(value=>value.id===effect.id).spell.pendingDamageSaves.length,1);await saveDamage(effect,second);assert.equal((await conditionEffects()).length,1);assert.equal((await read('characters','affected')).combat.conditionSavingThrowHistory.length,2);
});
test('unknown save bonuses require a DM fact before drawing dice, while newly known bonuses reject stale choices',async()=>{
 const {event,effect}=await queuedLaughter({abilities:{scores:{int:10}}});await assert.rejects(saveDamage(effect,event,{random:()=>{throw Error('must not roll yet');}}),error=>error.code==='condition-save-bonus-required');assert.equal((await read('characters','affected')).combat.conditionSavingThrowHistory,undefined);await updateDoc(doc(client(),'rooms',ROOM,'characters','affected'),{abilities:{scores:{int:10,wis:8}},revision:(await read('characters','affected')).revision+1});await assert.rejects(saveDamage(effect,event,{bonus:2}),/known saving throw bonus/);assert.equal((await conditionEffects()).length,2);const result=await saveDamage(effect,event);assert.equal(result.roll.bonus,-1);assert.equal(result.passed,true);
});
test('an explicitly confirmed unknown bonus is retained with its recorded damage save',async()=>{
 const {event,effect}=await queuedLaughter({abilities:{scores:{int:10}}}),result=await saveDamage(effect,event,{bonus:2});assert.equal(result.roll.bonus,2);assert(result.roll.notes.some(note=>note.includes('DM confirmed saving throw bonus 2')));assert.equal((await read('characters','affected')).combat.conditionSavingThrowHistory[0].roll.total,21);
});
test('damage-save advantage cancels a current disadvantage and includes Bless without consuming either effect',async()=>{
 const {event,effect}=await queuedLaughter();for(const [id,modifiers] of [['save-bless',[{kind:'saving-throw-die',mode:'bonus',value:4}]],['save-disadvantage',[{kind:'saving-throw',mode:'disadvantage',ability:'wis'}]]])await persistence().save({id,definitionId:'spell-buff',type:'buff',name:id,roomCode:ROOM,sourceId:'origin',targetTokenId:'affected',duration:{mode:'until-removed'},modifiers,spell:{id,castId:id,targetActorKey:'characters:affected'}});const sequence=[.5,.9,0];const result=await saveDamage(effect,event,{random:()=>sequence.shift()});assert.equal(result.roll.mode,'normal');assert.equal(result.roll.natural,11);assert.equal(result.roll.extraDice[0].roll,1);assert.equal(result.roll.total,12);assert.equal(result.passed,false);assert.equal((await conditionEffects()).length,4);
});
test('player claims and a changed account cannot resolve a pending condition save',async()=>{
 const {event,effect}=await queuedLaughter();await assert.rejects(saveDamage(effect,event,{db:client('condition-player'),userUid:'condition-player',getIsDm:()=>true}),/Only the current room DM/);let changed=false;await assert.rejects(saveDamage(effect,event,{getCurrentScope:()=>({roomCode:changed?'OTHER':ROOM,userUid:'condition-dm'}),random:()=>{changed=true;return .9;}}),/room or account changed/);assert.equal((await conditionEffects()).length,2);assert.equal((await read('characters','affected')).combat.conditionSavingThrowHistory,undefined);
});

test('a generic damage-triggered Dexterity save automatically fails paralysis without inventing a bonus or rolling',async()=>{
 const {event,effect}=await queuedLaughter();await persistence().save({...effect,spell:{...effect.spell,damageSave:{...effect.spell.damageSave,ability:'dex',rollMode:'advantage'}}});await persistence().save({...raw('paralyzed'),id:'extra-paralysis'});const result=await saveDamage(effect,event,{random:()=>{throw Error('automatic failure must not roll');}});assert.equal(result.passed,false);assert.equal(result.roll.mode,'automatic-failure');assert.equal(result.roll.total,null);assert.equal(result.roll.bonus,null);assert.deepEqual(result.roll.dice,[]);assert.equal((await conditionEffects()).length,3);
});

test('a forged actor save-history entry cannot authorize a saved result or replace the DM-only room receipt',async()=>{
 const {event,effect}=await queuedLaughter(),actor=await read('characters','affected');actor.combat.conditionSavingThrowHistory=[{effectId:effect.id,damageEventId:event.id,passed:true,roll:{total:100}}];await updateDoc(doc(client('condition-player'),'rooms',ROOM,'characters','affected'),{combat:actor.combat,revision:actor.revision+1});const result=await saveDamage(effect,event,{random:()=>0});assert.equal(result.alreadyResolved,false);assert.equal(result.passed,false);assert.equal((await read('characters','affected')).combat.conditionSavingThrowHistory.length,1);assert.equal((await read()).conditionSavingThrowReceipts[0].passed,false);await assertFails(updateDoc(doc(client('condition-player'),'rooms',ROOM),{conditionSavingThrowReceipts:[{...result.receipt,passed:true}]}));assert.equal((await saveDamage(effect,event,{random:()=>{throw Error('must not reroll');}})).passed,false);
});



test('a damage-save success authorizes late alias cleanup through the DM room receipt even if the actor mirror was removed',async()=>{
 const {event,effect}=await queuedLaughter(),oldConditions=(await read('characters','affected')).combat.effectConditions;const actor=await read('characters','affected');delete actor.combat.effectConditions[effect.id];await updateDoc(doc(client('condition-player'),'rooms',ROOM,'characters','affected'),{combat:actor.combat,revision:actor.revision+1});await saveDamage(effect,event);assert((await read()).conditionDamageReceipts.find(value=>value.id===event.id).endedEffectIds.includes(effect.id));await setDoc(doc(client(),'rooms',ROOM,'tokens','save-alias'),{linkedCharacterId:'affected',visibility:'shared',effectConditions:oldConditions});await finishDamage(event,{aliasTokenIds:['save-alias']});assert.equal((await read('tokens','save-alias')).effectConditions[effect.id],undefined);assert(Object.values((await read('tokens','save-alias')).effectConditions).includes('prone'));
});


for(const passed of [false,true])test('one-save damage effects: '+(passed?'success':'failure')+' consumes the penalty, retains unrelated conditions and clears both aliases once',async()=>{
 const {event,effect}=await queuedLaughter();await persistence().save({id:'next-save-penalty',definitionId:'spell-buff',name:'Next saving throw penalty',type:'debuff',roomCode:ROOM,sourceId:'origin',targetTokenId:'affected',duration:{mode:'until-removed'},modifiers:[{kind:'saving-throw-die',mode:'penalty',value:4}],spell:{id:'custom-next-save',castId:'one-use',targetActorKey:'characters:affected',consumeOn:'saving-throw-made',saveConsumptionVersion:1}});const actor=await read('characters','affected');await setDoc(doc(client(),'rooms',ROOM,'tokens','one-save-alias'),{linkedCharacterId:'affected',visibility:'shared',effectConditions:actor.combat.effectConditions});
 const results=await Promise.all([saveDamage(effect,event,{targetTokenId:'one-save-alias',random:()=>passed?.99:0}),saveDamage(effect,event,{targetTokenId:'one-save-alias',random:()=>passed?.99:0})]);assert.equal(results.filter(row=>!row.alreadyResolved).length,1);assert.deepEqual(results[0].roll,results[1].roll);assert.equal(results[0].passed,passed);assert.deepEqual(results[0].roll.consumedEffectIds,['next-save-penalty']);assert.equal((await conditionEffects()).some(row=>row.id==='next-save-penalty'),false);assert.equal((await read('characters','affected')).combat.effectConditions['next-save-penalty'],undefined);for(const token of ['affected','one-save-alias'])assert.equal((await read('tokens',token)).effectConditions['next-save-penalty'],undefined);assert((await conditionEffects()).some(row=>row.definitionId==='prone'));assert.equal((await conditionEffects()).some(row=>row.id===effect.id),!passed);assert.equal((await read()).conditionSavingThrowReceipts.length,1);assert.equal((await read()).conditionSavingThrowReceipts[0].targetTokenId,'one-save-alias');
});


async function grantOneSavePenalty(extra={}){return persistence().save({id:'next-save-penalty',definitionId:'spell-buff',name:'Next saving throw penalty',type:'debuff',roomCode:ROOM,sourceId:'origin',targetTokenId:'affected',duration:{mode:'until-removed'},modifiers:[{kind:'saving-throw-die',mode:'penalty',value:4}],spell:{id:'custom-next-save',castId:'one-use',targetActorKey:'characters:affected',consumeOn:'saving-throw-made',saveConsumptionVersion:1,...extra}});}
test('one-save damage effects: automatic failure consumes without rolling a penalty die',async()=>{
 const {event,effect}=await queuedLaughter();await persistence().save({...effect,spell:{...effect.spell,damageSave:{...effect.spell.damageSave,ability:'dex',rollMode:'advantage'}}});await persistence().save({...raw('paralyzed'),id:'extra-paralysis'});await grantOneSavePenalty();const result=await saveDamage(effect,event,{random:()=>{throw Error('automatic failure must not roll');}});assert.equal(result.passed,false);assert.equal(result.roll.mode,'automatic-failure');assert.deepEqual(result.roll.consumedEffectIds,['next-save-penalty']);assert.equal(result.roll.extraDice,undefined);assert.equal((await conditionEffects()).some(row=>row.id==='next-save-penalty'),false);assert.equal((await read()).conditionSavingThrowReceipts.length,1);
});
test('one-save damage effects: unknown versions reject before dice or partial consumption',async()=>{
 const {event,effect}=await queuedLaughter();await grantOneSavePenalty({saveConsumptionVersion:2});const before=await read('characters','affected');await assert.rejects(saveDamage(effect,event,{random:()=>{throw Error('must review before rolling');}}),/needs DM review/);assert.deepEqual(await read('characters','affected'),before);assert((await conditionEffects()).some(row=>row.id==='next-save-penalty'));assert.equal((await read()).conditionSavingThrowReceipts,undefined);
});
test('one-save damage effects: incompatible compound condition rules roll back the entire save',async()=>{
 const {event,effect}=await queuedLaughter();await persistence().save({...effect,modifiers:[{kind:'saving-throw-die',mode:'penalty',value:4}],spell:{...effect.spell,consumeOn:'saving-throw-made',saveConsumptionVersion:1}});const before=await read('characters','affected');await assert.rejects(saveDamage(effect,event),/incompatible one-use and damage-save rules/);assert.deepEqual(await read('characters','affected'),before);assert.equal((await conditionEffects()).find(row=>row.id===effect.id).spell.pendingDamageSaves.length,1);assert.equal((await read()).conditionSavingThrowReceipts,undefined);
});


import {conditionRepeatOpportunity} from '../effects/conditionRepeatSaves.js';
import {resolveConditionRepeatSave} from '../effects/conditionRepeatSavePersistence.js';
async function repeatClock(ends=0){const old=await read(),clock=old.spellTurns||{schemaVersion:1,combatSerial:1,revision:1,activeKey:'characters:charmer',participants:{origin:'characters:charmer',affected:'characters:affected'},tokens:{'characters:charmer':{starts:1,ends:0},'characters:affected':{starts:0,ends:0}}};await updateDoc(doc(client(),'rooms',ROOM),{initiativeState:{combatActive:true,currentCombatantId:'origin',turnCounter:ends+1,initiativeOrder:[{tokenId:'origin'},{tokenId:'affected'}]},spellTurns:{...clock,tokens:{...clock.tokens,'characters:affected':{starts:ends,ends}}}});}
async function repeatCondition(id='hold-person',{combat=true}={}){const request=await seedConditionSpell(id,{creatureType:'humanoid',abilities:{scores:{int:10,wis:10}}});if(combat)await repeatClock();await applyConditionSpell(request);return (await conditionEffects()).find(row=>row.spell?.repeatSave);}
async function repeatArgs(effect,extra={}){const opportunity=conditionRepeatOpportunity(effect,await read());return {db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'condition-dm',targetActorKey:'characters:affected',effectId:effect.id,opportunityId:opportunity?.id||'not-due',random:()=>.9,...extra};}

test('two DM clients record one Laughter repeat ending with source SDK metadata and ordinary prone retained',async()=>{
 const effect=await repeatCondition('hideous-laughter'),source=await read('characters','charmer');await updateDoc(doc(client(),'rooms',ROOM,'characters','charmer'),{'combat.nativeEndingTime':Timestamp.fromMillis(123),'combat.nativeEndingRef':doc(client(),'rooms',ROOM),revision:source.revision+1});await repeatClock(1);const args=await repeatArgs(effect),results=await Promise.all([resolveConditionRepeatSave(args),resolveConditionRepeatSave({...args,db:client()})]);assert.equal(results.filter(r=>!r.alreadyResolved).length,1);assert(results[0].passed);assert(results[0].receipt.spellEnding.ended);const after=await read('characters','charmer');assert.equal(after.combat.concentration,null);assert.equal(after.combat.nativeEndingTime.toMillis(),123);assert.equal(after.combat.nativeEndingRef.path,'rooms/'+ROOM);assert.deepEqual((await conditionEffects()).map(e=>e.definitionId),['prone']);
});
test('verified Laughter expiry ends the original concentration and preserves ordinary prone',async()=>{
 const effect=await repeatCondition('hideous-laughter');await assert.rejects(persistence().remove(effect,{automaticReason:'world-time-expired'}),/ending changed|needs DM review/);assert((await read('characters','charmer')).combat.concentration);await updateDoc(doc(client(),'rooms',ROOM),{worldTime:effect.duration.expiresAtWorldTime});await persistence().remove(effect,{automaticReason:'world-time-expired'});assert.equal((await read('characters','charmer')).combat.concentration,null);assert.deepEqual((await conditionEffects()).map(e=>e.definitionId),['prone']);
});
test('repeat saves: the target must end its turn, and two DM clients retain one successful roll',async()=>{
 const effect=await repeatCondition();assert.equal(effect.spell.repeatSaveTiming.mode,'combat');await assert.rejects(resolveConditionRepeatSave(await repeatArgs(effect)),/turn has not ended/);await repeatClock(1);const args=await repeatArgs(effect),results=await Promise.all([resolveConditionRepeatSave(args),resolveConditionRepeatSave({...args,db:client()})]);assert.equal(results.filter(row=>!row.alreadyResolved).length,1);assert.deepEqual(results[0].roll,results[1].roll);assert.equal(results[0].passed,true);assert.equal((await conditionEffects()).length,0);assert.equal((await read()).conditionRepeatSaveReceipts.length,1);assert.equal((await resolveConditionRepeatSave({...args,random:()=>{throw Error('must not reroll');}})).alreadyResolved,true);
});
test('repeat saves: a failed save consumes its penalty once and waits for another completed target turn',async()=>{
 const effect=await repeatCondition();await grantOneSavePenalty();await repeatClock(1);const args=await repeatArgs(effect,{random:()=>0}),first=await resolveConditionRepeatSave(args);assert.equal(first.passed,false);assert.deepEqual(first.roll.consumedEffectIds,['next-save-penalty']);assert.equal((await conditionEffects()).some(row=>row.id==='next-save-penalty'),false);const current=(await conditionEffects())[0];assert.equal(conditionRepeatOpportunity(current,await read()),null);assert.equal((await resolveConditionRepeatSave(args)).alreadyResolved,true);await repeatClock(2);const second=await resolveConditionRepeatSave(await repeatArgs(current,{random:()=>.99}));assert.equal(second.passed,true);assert.deepEqual(second.roll.consumedEffectIds,[]);assert.equal((await read()).conditionRepeatSaveReceipts.length,2);
});
test('repeat saves: legacy and missed opportunities require a recorded DM review',async()=>{
 const effect=await repeatCondition('hideous-laughter',{combat:false}),args=await repeatArgs(effect);await assert.rejects(resolveConditionRepeatSave(args),error=>error.code==='repeat-save-opportunity-review-required');await resolveConditionRepeatSave({...args,reviewedOpportunity:true});assert.equal((await conditionEffects()).length,1);assert.equal((await conditionEffects())[0].definitionId,'prone');
 const later=await repeatCondition();await repeatClock(3);const missed=await repeatArgs(later);await assert.rejects(resolveConditionRepeatSave(missed),error=>error.code==='repeat-save-opportunity-review-required');const result=await resolveConditionRepeatSave({...missed,reviewedOpportunity:true,random:()=>0});assert.equal(result.passed,false);assert(result.roll.notes.some(note=>note.includes('Missed turn')));
});
test('repeat saves: Fear requires an explicit out-of-sight fact without spending an ineligible opportunity',async()=>{
 const effect=await repeatCondition('fear');await repeatClock(1);const args=await repeatArgs(effect);await assert.rejects(resolveConditionRepeatSave(args),error=>error.code==='repeat-save-sight-review-required');assert.equal((await read()).conditionRepeatSaveReceipts,undefined);const result=await resolveConditionRepeatSave({...args,outOfCasterSight:true});assert.equal(result.passed,true);assert(result.roll.notes.some(note=>note.includes('out of the caster line of sight')));
});
test('repeat saves: a player cannot forge DM identity or authorize a roll through their actor history',async()=>{
 const effect=await repeatCondition();await repeatClock(1);const args=await repeatArgs(effect);await assert.rejects(resolveConditionRepeatSave({...args,db:client('condition-player'),userUid:'condition-player'}),/Only the current room DM/);await assert.rejects(resolveConditionRepeatSave({...args,db:client('condition-player')}),/permission-denied|PERMISSION_DENIED/);assert.equal((await read()).conditionRepeatSaveReceipts,undefined);assert.equal((await conditionEffects()).length,1);
});


test('condition saves: damage-triggered saves use the active form ability score while retaining original-actor history',async()=>{
 const {event,effect}=await queuedLaughter({abilities:{scores:{int:10,wis:20}}});await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore(),actor=(await getDoc(doc(db,'rooms',ROOM,'characters','affected'))).data(),token=(await getDoc(doc(db,'rooms',ROOM,'tokens','affected'))).data(),form={id:'save-beast',originalActorKind:'characters',originalActorId:'affected'};await setDoc(doc(db,'rooms',ROOM,'monsters','save-beast'),{id:'save-beast',roomCode:ROOM,ownerUid:'condition-dm',revision:1,abilities:{int:10,wis:6},spellcasting:{},spellEntity:{mode:'transform',originalActorKind:'characters',originalActorId:'affected'}});await updateDoc(doc(db,'rooms',ROOM,'characters','affected'),{'combat.activeSpellForm':form,revision:actor.revision+1});await updateDoc(doc(db,'rooms',ROOM,'tokens','affected'),{linkedCharacterId:null,linkedMonsterId:'save-beast',spellForm:form});});const result=await saveDamage(effect,event,{random:()=>.5});assert.equal(result.roll.bonus,-2);assert.equal(result.roll.total,9);assert.equal(result.passed,false);assert.equal((await read('characters','affected')).combat.conditionSavingThrowHistory.length,1);assert.equal((await read('monsters','save-beast')).spellcasting.conditionSavingThrowHistory,undefined);
});


test('repeat saves: paralysis automatically fails Dexterity and consumes one-save effects without dice',async()=>{
 const effect=await repeatCondition();await persistence().save({...effect,spell:{...effect.spell,repeatSave:'dex'}});await grantOneSavePenalty();await repeatClock(1);const current=(await conditionEffects()).find(row=>row.id===effect.id),result=await resolveConditionRepeatSave(await repeatArgs(current,{random:()=>{throw Error('automatic failure must not draw dice');}}));assert.equal(result.roll.mode,'automatic-failure');assert.equal(result.passed,false);assert.deepEqual(result.roll.consumedEffectIds,['next-save-penalty']);assert.equal((await conditionEffects()).some(row=>row.id==='next-save-penalty'),false);
});
test('repeat saves: an unknown bonus asks the DM before drawing dice and retains the supplied fact',async()=>{
 const effect=await repeatCondition(),actor=await read('characters','affected');await updateDoc(doc(client(),'rooms',ROOM,'characters','affected'),{abilities:{scores:{int:10}},revision:actor.revision+1});await repeatClock(1);const args=await repeatArgs(effect,{random:()=>{throw Error('must confirm unknown bonus');}});await assert.rejects(resolveConditionRepeatSave(args),error=>error.code==='condition-save-bonus-required');assert.equal((await read()).conditionRepeatSaveReceipts,undefined);const result=await resolveConditionRepeatSave({...args,bonus:0,random:()=>0});assert.equal(result.roll.bonus,0);assert(result.roll.notes.some(note=>note.includes('DM confirmed saving throw bonus 0')));
});
test('repeat saves: changing rooms during a roll cannot consume an effect or commit a result',async()=>{
 const effect=await repeatCondition();await grantOneSavePenalty();await repeatClock(1);let changed=false;const before=await read('characters','affected'),args=await repeatArgs(effect,{getCurrentScope:()=>({roomCode:changed?'OTHER':ROOM,userUid:'condition-dm'}),random:()=>{changed=true;return .9;}});await assert.rejects(resolveConditionRepeatSave(args),/room or account changed/);assert.deepEqual(await read('characters','affected'),before);assert((await conditionEffects()).some(row=>row.id==='next-save-penalty'));assert.equal((await read()).conditionRepeatSaveReceipts,undefined);
});

import {enqueueConcentrationCheck,readConcentrationChecks} from '../combat/concentrationChecks.js';
import {concentrationSaveSnapshot,resolveConcentrationSave} from '../combat/concentrationSavePersistence.js';
async function queuedConcentration({monster=false,legacy=false,unknown=false}={}){
 const kind=monster?'monsters':'characters',id=monster?'concentration-monster':'affected',state={currentHp:20,maxHp:20,concentration:{spellId:'bless',spellName:'Bless',startedAtMillis:100}};
 if(legacy)state.pendingConcentrationCheck={dc:10,damage:3};else{enqueueConcentrationCheck(state,{dc:10,damage:3});enqueueConcentrationCheck(state,{dc:10,damage:3});}
 const previous=await read(kind,id),actor={id,roomCode:ROOM,ownerUid:monster?'condition-dm':'condition-player',revision:(Number(previous?.revision)||0)+1,...(monster?{abilities:unknown?{}:{con:14},spellcasting:state}:{abilities:{scores:unknown?{}:{con:14}},combat:state})};
 await setDoc(doc(client(),'rooms',ROOM,kind,id),actor);if(monster)await setDoc(doc(client(),'rooms',ROOM,'tokens','affected'),{...target,linkedCharacterId:'',linkedMonsterId:id});
 return {kind,id,expected:concentrationSaveSnapshot(state)};
}
const concentrationSave=(queued,extra={})=>resolveConcentrationSave({db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'condition-dm',sourceKind:queued.kind,sourceActorId:queued.id,targetTokenId:'affected',expected:queued.expected,reviewedDamage:true,random:()=>.99,...extra});
test('concentration saves: two DM clients record one roll, one-use cleanup and one FIFO advancement across aliases',async()=>{
 const queued=await queuedConcentration();await grantOneSavePenalty();const original=await read('characters','affected');await setDoc(doc(client(),'rooms',ROOM,'tokens','concentration-alias'),{...target,id:'concentration-alias',effectConditions:original.combat.effectConditions});
 const results=await Promise.all([concentrationSave(queued,{targetTokenId:'concentration-alias'}),concentrationSave(queued,{targetTokenId:'concentration-alias'})]);assert.equal(results.filter(row=>!row.alreadyResolved).length,1);assert.deepEqual(results[0].roll,results[1].roll);assert.equal(results[0].roll.total,18);assert.equal(results[0].passed,true);assert.deepEqual(results[0].roll.consumedEffectIds,['next-save-penalty']);const actor=await read('characters','affected');assert.equal(actor.combat.pendingConcentrationChecks.length,1);assert.notEqual(actor.combat.pendingConcentrationCheck.id,queued.expected.check.id);assert.equal(actor.combat.concentrationSaveHistory.length,1);for(const token of ['affected','concentration-alias'])assert.equal((await read('tokens',token)).effectConditions['next-save-penalty'],undefined);assert.equal(await read('effects','next-save-penalty'),undefined);assert.equal((await read()).concentrationSaveReceipts.length,1);assert.equal((await concentrationSave(queued)).alreadyResolved,true);assert.equal((await read('characters','affected')).combat.pendingConcentrationChecks.length,1);
});
test('concentration saves: failure ends that spell and its queue, retaining the original damage and receipt',async()=>{
 const queued=await queuedConcentration();await grantOneSavePenalty();const before=await read('characters','affected'),result=await concentrationSave(queued,{random:()=>0});assert.equal(result.passed,false);const actor=await read('characters','affected');assert.equal(actor.combat.concentration,null);assert.deepEqual(readConcentrationChecks(actor.combat),[]);assert.equal(actor.combat.currentHp,before.combat.currentHp);assert.equal((await concentrationSave(queued)).alreadyResolved,true);assert.equal((await read()).concentrationSaveReceipts.length,1);
});
test('concentration saves: an owner cannot forge a DM claim or room receipt',async()=>{
 const queued=await queuedConcentration();await grantOneSavePenalty();const before=await read('characters','affected');await assert.rejects(concentrationSave(queued,{db:client('condition-player'),userUid:'condition-player',getIsDm:()=>true}),/Only the current room DM/);await assertFails(updateDoc(doc(client('condition-player'),'rooms',ROOM),{concentrationSaveReceipts:[{id:'forged'}]}));assert.deepEqual(await read('characters','affected'),before);assert(await read('effects','next-save-penalty'));
});
test('concentration saves: an owner authenticated as a player cannot commit a supplied DM user ID even for their own actor',async()=>{
 const queued=await queuedConcentration(),before=await read('characters','affected');await assert.rejects(concentrationSave(queued,{db:client('condition-player'),userUid:'condition-dm'}),/permission.denied|PERMISSION_DENIED/i);assert.deepEqual(await read('characters','affected'),before);assert.equal((await read()).concentrationSaveReceipts,undefined);
});
test('concentration saves: saved player damage and older queues need explicit DM review before any dice',async()=>{
 for(const options of [{},{monster:true,legacy:true}]){const queued=await queuedConcentration(options);let dice=0;await assert.rejects(concentrationSave(queued,{reviewedDamage:false,random:()=>{dice++;return .99;}}),/Confirm.*recorded damage/);assert.equal(dice,0);assert.equal((await concentrationSave(queued)).passed,true);}
});
test('concentration saves: a newer spell or changed first check rejects the stale click with no consumed effect',async()=>{
 const queued=await queuedConcentration();await grantOneSavePenalty();const ref=doc(client(),'rooms',ROOM,'characters','affected'),actor=await read('characters','affected');actor.combat.concentration.startedAtMillis++;await updateDoc(ref,{combat:actor.combat,revision:actor.revision+1});const before=await read('characters','affected');await assert.rejects(concentrationSave(queued),/first pending check changed/);assert.deepEqual(await read('characters','affected'),before);assert(await read('effects','next-save-penalty'));assert.equal((await read()).concentrationSaveReceipts,undefined);
});
test('concentration saves: clearing an editable actor mirror cannot replay the first save against a newer one-use effect',async()=>{
 const queued=await queuedConcentration();await grantOneSavePenalty();const first=await concentrationSave(queued),ref=doc(client('condition-player'),'rooms',ROOM,'characters','affected'),actor=await read('characters','affected');actor.combat.concentrationSaveHistory=[];await updateDoc(ref,{combat:actor.combat,revision:actor.revision+1});await grantOneSavePenalty({castId:'new-one-use'});const before=await read('characters','affected');assert.deepEqual((await concentrationSave(queued)).roll,first.roll);assert.deepEqual(await read('characters','affected'),before);assert(await read('effects','next-save-penalty'));assert.equal((await read()).concentrationSaveReceipts.length,1);
});
test('concentration saves: current transformation supplies CON statistics while the original actor owns the check',async()=>{
 const queued=await queuedConcentration();const ref=doc(client(),'rooms',ROOM,'characters','affected'),actor=await read('characters','affected');actor.combat.activeSpellForm={id:'concentration-form'};await updateDoc(ref,{combat:actor.combat,revision:actor.revision+1});await setDoc(doc(client(),'rooms',ROOM,'monsters','concentration-form'),{roomCode:ROOM,ownerUid:'condition-dm',revision:1,abilities:{con:8},spellEntity:{mode:'transform',originalActorKind:'characters',originalActorId:'affected'}});await setDoc(doc(client(),'rooms',ROOM,'tokens','affected'),{...target,linkedCharacterId:'',linkedMonsterId:'concentration-form',spellForm:{id:'concentration-form',originalActorKind:'characters',originalActorId:'affected'}});const result=await concentrationSave(queued);assert.equal(result.roll.bonus,-1);assert.equal((await read('characters','affected')).combat.concentrationSaveHistory.length,1);assert.equal((await read('monsters','concentration-form')).spellcasting,undefined);
});
test('concentration saves: persistent save dice remain active and the explicit situational mode is recorded',async()=>{
 const queued=await queuedConcentration();await grantOneSavePenalty();await persistence().save({id:'ongoing-bless',roomCode:ROOM,definitionId:'spell-buff',name:'Bless',type:'buff',targetTokenId:'affected',targetCharacterId:'affected',duration:{mode:'until-removed'},modifiers:[{kind:'saving-throw-die',mode:'bonus',value:4}],spell:{id:'bless',targetActorKey:'characters:affected'}});const result=await concentrationSave(queued,{rollMode:'advantage',bonusAdjustment:3,bonusAdjustmentReason:'Nearby aura confirmed by DM'});assert.equal(result.roll.bonus,5);assert.match(result.roll.notes.join(' '),/Nearby aura/);assert.equal(result.roll.mode,'advantage');assert.equal(result.roll.extraDice.length,2);assert.deepEqual(result.roll.consumedEffectIds,['next-save-penalty']);assert(await read('effects','ongoing-bless'));assert.match(result.roll.notes.join(' '),/DM selected advantage/);
});
test('concentration saves: an unknown one-use version rolls back before rolling or changing the queue',async()=>{
 const queued=await queuedConcentration();await grantOneSavePenalty({saveConsumptionVersion:2});const before=await read('characters','affected');await assert.rejects(concentrationSave(queued,{random:()=>{throw Error('must review before rolling');}}),/needs DM review/);assert.deepEqual(await read('characters','affected'),before);assert(await read('effects','next-save-penalty'));assert.equal((await read()).concentrationSaveReceipts,undefined);
});
test('concentration saves: a private token never copies its save or actor facts into the shared room history',async()=>{
 const queued=await queuedConcentration();await grantOneSavePenalty();await environment.withSecurityRulesDisabled(async context=>updateDoc(doc(context.firestore(),'rooms',ROOM,'tokens','affected'),{visibility:'dm'}));const before=await read('characters','affected');await assert.rejects(concentrationSave(queued),/public token/);assert.deepEqual(await read('characters','affected'),before);assert.equal((await read()).concentrationSaveReceipts,undefined);assert(await read('effects','next-save-penalty'));
});

import {captureSpellTurnAnchor} from '../combat/spellTurnClock.js';
import {readCombatEffects} from '../effects/combatEffects.js';
const nextSavePreset=()=>({...getDefaultSpellById('mind-sliver'),id:'custom-next-save-rider',behavior:{version:1,presets:['save-damage'],params:{initialDamage:true,maxTargets:1,riders:[{id:'next-save',when:'failed-save',duration:'until-end-source-turn',nextTurn:true,consumeOn:'saving-throw-made',saveConsumptionVersion:1,modifiers:[{kind:'saving-throw-die',mode:'penalty',value:4}]}]}}});
async function queueNextSavePreset({untracked=false,canonical=false}={}){
 const room={worldTime:100,initiativeState:{combatActive:true,currentCombatantId:'origin-alias',turnCounter:1,initiativeOrder:[{tokenId:'origin-alias'},{tokenId:'affected'}]},spellTurns:{schemaVersion:1,combatSerial:1,revision:1,activeKey:'characters:charmer',participants:{'origin-alias':'characters:charmer',affected:'characters:affected'},tokens:{'characters:charmer':{starts:1,ends:0},'characters:affected':{starts:0,ends:0}}}},s=canonical?getDefaultSpellById('mind-sliver'):nextSavePreset();
 let request=createSpellOutcomeRequest({id:'next-save-cast-'+crypto.randomUUID(),spell:s,slot:{level:0,spellSaveDc:15},target:{affectedTokens:[{id:'affected'}]},casterToken:source,tokens:[target],castingContext:{worldTime:100},random:()=>.5});request=captureSpellTurnAnchor(request,room,'characters:charmer');if(untracked)delete request.castingContext.spellTurns;
 await updateDoc(doc(client(),'rooms',ROOM),room);const caster=await read('characters','charmer');await updateDoc(doc(client(),'rooms',ROOM,'characters','charmer'),{'combat.spellOutcomes':[request],revision:caster.revision+1});return {request,room};
}
async function concentrationAfterNextSave(){
 const ref=doc(client('condition-player'),'rooms',ROOM,'characters','affected'),actor=await read('characters','affected');actor.abilities={scores:{con:14,int:10}};actor.combat.concentration={spellId:'bless',spellName:'Bless',startedAtMillis:200};enqueueConcentrationCheck(actor.combat,{dc:10,damage:1});await updateDoc(ref,{abilities:actor.abilities,combat:actor.combat,revision:actor.revision+1});return {kind:'characters',id:'affected',expected:concentrationSaveSnapshot(actor.combat)};
}
test('next-save presets: real DM result creates one versioned source-anchored effect and the next concentration save consumes it once',async()=>{
 const {request}=await queueNextSavePreset();const results=await Promise.all([applyConditionSpell(request),applyConditionSpell(request)]);assert.equal(results.filter(row=>!row.alreadyApplied).length,1);const effects=await conditionEffects();assert.equal(effects.length,1);const effect=effects[0];assert.equal(effect.spell.saveConsumptionVersion,1);assert.equal(effect.spell.sourceActorKey,'characters:charmer');assert.equal(effect.spell.turnExpiry.key,'characters:charmer');assert.equal(effect.spell.turnExpiry.threshold,2);assert.equal(effect.spell.saveConsumptionNeedsReview,undefined);const queued=await concentrationAfterNextSave(),saves=await Promise.all([concentrationSave(queued),concentrationSave(queued)]);assert.equal(saves.filter(row=>!row.alreadyResolved).length,1);assert.equal(saves[0].roll.total,18);assert.deepEqual(saves[0].roll.consumedEffectIds,[effect.id]);assert.deepEqual(await conditionEffects(),[]);assert.equal((await read()).concentrationSaveReceipts.length,1);
});
test('next-save presets: expired source-turn penalties cannot affect or be consumed by a later concentration save',async()=>{
 const {request,room}=await queueNextSavePreset();await applyConditionSpell(request);const effect=(await conditionEffects())[0];const current={...room.spellTurns,tokens:{...room.spellTurns.tokens,'characters:charmer':{starts:2,ends:2}}};await updateDoc(doc(client(),'rooms',ROOM),{spellTurns:current});const queued=await concentrationAfterNextSave(),result=await concentrationSave(queued);assert.equal(result.roll.total,22);assert.deepEqual(result.roll.consumedEffectIds,[]);assert(await read('effects',effect.id));assert.equal((await read('characters','affected')).combat.effectConditions[effect.id],'spell-rider');
});
test('next-save presets: an untracked combat declaration rejects HP, effect and receipt changes atomically',async()=>{
 const {request}=await queueNextSavePreset({untracked:true}),before=await read('characters','affected');await assert.rejects(applyConditionSpell(request),/tracked caster turn/);assert.deepEqual(await read('characters','affected'),before);assert.deepEqual(await conditionEffects(),[]);assert.equal((await read()).savingThrowEvents,undefined);assert.equal((await read('characters','charmer')).combat.spellOutcomes[0].status,'pending');
});
test('next-save presets: an owner cannot apply the effect with a supplied DM user ID',async()=>{
 const {request}=await queueNextSavePreset(),before=await read('characters','affected');await assert.rejects(applySpellOutcome({db:client('condition-player'),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'condition-dm',sourceKind:'characters',sourceActorId:'charmer',requestId:request.id,decisions:{affected:{outcome:'failed-save'}}}),/permission.denied|PERMISSION_DENIED/i);assert.deepEqual(await read('characters','affected'),before);assert.deepEqual(await conditionEffects(),[]);assert.equal((await read()).savingThrowEvents,undefined);
});


test('canonical Mind Sliver: real owner cantrip payment, two-DM damage and one-use concentration penalty retain one result',async()=>{
 const {request}=await queueNextSavePreset({canonical:true});await environment.withSecurityRulesDisabled(async context=>updateDoc(doc(context.firestore(),'rooms',ROOM,'characters','charmer'),{ownerUid:'condition-player',magic:{knownSpellIds:['mind-sliver'],slots:{1:2},slotUsage:{normal:{1:1}}},'combat.spellOutcomes':[]}));const {applyConfirmedSpellCast}=await import('../combat/characterCombatCommands.js'),db=client('condition-player'),ref=doc(db,'rooms',ROOM,'characters','charmer');await runTransaction(db,async tx=>{const actor=(await tx.get(ref)).data(),room=(await tx.get(doc(db,'rooms',ROOM))).data(),next=applyConfirmedSpellCast(actor,{...getDefaultSpellById('mind-sliver'),known:true},{kind:'cantrip',level:0,outcomeRequest:captureSpellTurnAnchor(request,room,'characters:charmer')});tx.update(ref,{magic:next.magic,combat:next.combat,revision:actor.revision+1});});await assert.rejects(applySpellOutcome({db:client('condition-player'),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'condition-dm',sourceKind:'characters',sourceActorId:'charmer',requestId:request.id,decisions:{affected:{outcome:'failed-save'}}}),/permission.denied|PERMISSION_DENIED/i);const results=await Promise.all([applyConditionSpell(request),applyConditionSpell(request)]);assert.equal(results.filter(row=>!row.alreadyApplied).length,1);assert.equal((await read('characters','affected')).combat.currentHp,16);assert.equal((await read('characters','charmer')).magic.slotUsage.normal[1],1);const effect=(await conditionEffects())[0];assert.equal(effect.spell.id,'mind-sliver');const queued=await concentrationAfterNextSave(),saves=await Promise.all([concentrationSave(queued),concentrationSave(queued)]);assert.equal(saves.filter(row=>!row.alreadyResolved).length,1);assert.equal(saves[0].roll.total,18);assert.deepEqual(saves[0].roll.consumedEffectIds,[effect.id]);assert.deepEqual(await conditionEffects(),[]);assert.equal((await read()).concentrationSaveReceipts.length,1);
});
test('canonical Mind Sliver: successful Intelligence save leaves both HP and the next save unchanged',async()=>{
 const {request}=await queueNextSavePreset({canonical:true});await applyConditionSpell(request,{affected:{outcome:'saved'}});assert.equal((await read('characters','affected')).combat.currentHp,20);assert.deepEqual(await conditionEffects(),[]);assert.equal((await read('characters','charmer')).combat.spellOutcomes[0].status,'applied');
});
test('canonical Mind Sliver: psychic immunity preserves its failed-save rider and exact caster expiry stops later consumption',async()=>{
 const {request,room}=await queueNextSavePreset({canonical:true});await environment.withSecurityRulesDisabled(async context=>updateDoc(doc(context.firestore(),'rooms',ROOM,'characters','affected'),{damageImmunities:['psychic']}));await applyConditionSpell(request);assert.equal((await read('characters','affected')).combat.currentHp,20);const effect=(await conditionEffects())[0];assert.equal(effect.spell.id,'mind-sliver');await updateDoc(doc(client(),'rooms',ROOM),{spellTurns:{...room.spellTurns,tokens:{...room.spellTurns.tokens,'characters:charmer':{starts:2,ends:2}}}});const queued=await concentrationAfterNextSave(),result=await concentrationSave(queued);assert.equal(result.roll.total,22);assert.deepEqual(result.roll.consumedEffectIds,[]);assert(await read('effects',effect.id));
});

const monsterCopies=['monster-first','monster-second'];
async function seedMonsterRepeatConditions({spellId='hold-monster',singleTarget=false,reverseConditions=false,applyCast=true}={}){
 const tokens=monsterCopies.map(id=>({id,name:id,ownerUid:'condition-player',linkedMonsterId:'ogre',visibility:'shared',currentHp:20,maxHp:20}));
 const initiativeState={combatActive:true,currentCombatantId:'origin',turnCounter:0,initiativeOrder:['origin',...monsterCopies].map(tokenId=>({tokenId}))},participants={origin:'characters:charmer',...Object.fromEntries(monsterCopies.map(id=>[id,'monsters:ogre']))},clock=advanceSpellTurns(undefined,{combatActive:false},initiativeState,{toToken:source,participants});
 const selected=singleTarget?tokens.slice(0,1):tokens,spell=structuredClone(getDefaultSpellById(spellId));if(reverseConditions){spell.id='reordered-'+spell.id;spell.behavior=structuredClone(getSpellBehaviorSpec(getDefaultSpellById(spellId)));spell.behavior.params.conditions.reverse();}
 const request=createSpellOutcomeRequest({id:'condition-physical-monsters-'+spellId,spell,slot:{level:spellId==='hold-monster'?6:spell.level,spellSaveDc:15},casterToken:source,tokens,target:{affectedTokens:selected},castingContext:{worldTime:100,initiative:initiativeState,spellTurns:clock},random:()=>0});request.concentrationStartedAtMillis=1;assert.equal(request.targets.length,selected.length);
 await environment.withSecurityRulesDisabled(async context=>{
  const db=context.firestore(),casterRef=doc(db,'rooms',ROOM,'characters','charmer'),caster=(await getDoc(casterRef)).data();
  await updateDoc(doc(db,'rooms',ROOM),{initiativeState,spellTurns:clock});
  await setDoc(doc(db,'rooms',ROOM,'monsters','ogre'),{roomCode:ROOM,ownerUid:'condition-dm',revision:1,visibility:'shared',creatureType:'giant',abilities:{wis:10,dex:10,int:10},spellcasting:{legacySavedAt:Timestamp.fromMillis(123000),legacyReference:doc(db,'rooms',ROOM,'monsters','ogre')}});
  for(const token of tokens)await setDoc(doc(db,'rooms',ROOM,'tokens',token.id),token);
  await updateDoc(casterRef,{combat:{...caster.combat,concentration:{spellId:spell.id,startedAtMillis:1},spellOutcomes:[request]},revision:caster.revision+1});
 });
 if(!applyCast)return [];
 await applyConditionSpell(request,Object.fromEntries(selected.map(token=>[token.id,{outcome:'failed-save'}])));
 const effects=(await conditionEffects()).filter(row=>row.spell?.castId===request.id);assert.equal(effects.length,getSpellBehavior(spell).conditions.length*selected.length);assert(effects.filter(row=>row.spell.repeatSave).every(row=>row.spell.repeatSaveTiming.version===2));return effects;
}
async function moveMonsterRepeatTurn(tokenId){
 const db=client();return runTransaction(db,async tx=>{const ref=doc(db,'rooms',ROOM),old=(await tx.get(ref)).data(),previous=old.initiativeState,next={...previous,currentCombatantId:tokenId,turnCounter:previous.turnCounter+1},clock=await prepareSpellTurnTransition(tx,{db,doc,roomCode:ROOM,clock:old.spellTurns,previous,next});tx.update(ref,{initiativeState:next,spellTurns:clock});return clock;});
}
async function physicalRepeatArgs(effect,extra={}){const opportunity=conditionRepeatOpportunity(effect,await read());return {db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'condition-dm',targetActorKey:'monsters:ogre',effectId:effect.id,targetTokenId:effect.targetTokenId,opportunityId:opportunity?.id||'not-due',random:()=>.99,...extra};}

test('physical repeat saves: two copies from one actual cast wait for their own end and concurrent DMs remove only the saved condition',async()=>{
 const effects=await seedMonsterRepeatConditions(),one=effects.find(row=>row.targetTokenId===monsterCopies[0]),two=effects.find(row=>row.targetTokenId===monsterCopies[1]);
 await moveMonsterRepeatTurn(monsterCopies[0]);assert.equal(conditionRepeatOpportunity(one,await read()),null);await moveMonsterRepeatTurn(monsterCopies[1]);
 let dice=0;await assert.rejects(resolveConditionRepeatSave(await physicalRepeatArgs(two,{random:()=>{dice++;return .99;}})),/turn has not ended/);assert.equal(dice,0);
 await assert.rejects(resolveConditionRepeatSave(await physicalRepeatArgs(one,{targetTokenId:monsterCopies[1],random:()=>{dice++;return .99;}})),/physical monster token/);assert.equal(dice,0);
 const args=await physicalRepeatArgs(one),results=await Promise.all([resolveConditionRepeatSave(args),resolveConditionRepeatSave({...args,db:client()})]);assert.equal(results.filter(row=>!row.alreadyResolved).length,1);assert(results[0].passed);assert.deepEqual(results[0].roll,results[1].roll);
 assert.equal(await read('effects',one.id),undefined);assert(await read('effects',two.id));assert.deepEqual((await read('tokens',monsterCopies[0])).effectConditions,{});assert.equal((await read('tokens',monsterCopies[1])).effectConditions[two.id],'paralyzed');
 const actor=await read('monsters','ogre');assert.equal(actor.spellcasting.effectConditions[one.id],undefined);assert.equal(actor.spellcasting.effectConditions[two.id],'paralyzed');assert.equal(actor.spellcasting.legacySavedAt.toMillis(),123000);assert.equal(actor.spellcasting.legacyReference.path,'rooms/'+ROOM+'/monsters/ogre');assert.equal((await read()).conditionRepeatSaveReceipts.length,1);
 const db=client(),context=await runTransaction(db,async tx=>readCombatEffectContext(tx,{db,doc,roomCode:ROOM,token:await read('tokens',monsterCopies[0]),context:{worldTime:100}}));assert.deepEqual(context.effects,[]);assert.equal(getSavingThrowContext({ability:'dex',actor,token:await read('tokens',monsterCopies[0]),effects:context.effects,bonus:0}).automaticFailure,false);
 await moveMonsterRepeatTurn('origin');assert.equal(conditionRepeatOpportunity(two,await read()).needsReview,false);
});

test('physical repeat saves: another copy’s one-save penalty is not used or consumed',async()=>{
 const effects=await seedMonsterRepeatConditions(),one=effects.find(row=>row.targetTokenId===monsterCopies[0]),two=effects.find(row=>row.targetTokenId===monsterCopies[1]);
 await persistence().save({id:'other-copy-penalty',definitionId:'spell-buff',name:'Second creature penalty',type:'debuff',roomCode:ROOM,sourceId:'origin',targetTokenId:monsterCopies[1],duration:{mode:'until-removed'},modifiers:[{kind:'saving-throw-die',mode:'penalty',value:4}],spell:{id:'custom-next-save',castId:'other-copy-penalty',targetActorKey:'monsters:ogre',consumeOn:'saving-throw-made',saveConsumptionVersion:1}});
 await moveMonsterRepeatTurn(monsterCopies[0]);await moveMonsterRepeatTurn(monsterCopies[1]);const first=await resolveConditionRepeatSave(await physicalRepeatArgs(one,{random:()=>0}));assert.equal(first.passed,false);assert.deepEqual(first.roll.consumedEffectIds,[]);assert(await read('effects','other-copy-penalty'));
 const updated=(await conditionEffects()).find(row=>row.id===one.id);assert.equal(conditionRepeatOpportunity(updated,await read()),null);
 await moveMonsterRepeatTurn('origin');const second=await resolveConditionRepeatSave(await physicalRepeatArgs(two,{random:()=>.99}));assert.equal(second.passed,true);assert.deepEqual(second.roll.consumedEffectIds,['other-copy-penalty']);assert.equal(await read('effects','other-copy-penalty'),undefined);assert(await read('effects',one.id));
 assert.equal((await read('monsters','ogre')).spellcasting.legacySavedAt.toMillis(),123000);
});

test('physical repeat saves: legacy counters require recorded review before adopting a physical baseline',async()=>{
 const effects=await seedMonsterRepeatConditions(),one=effects.find(row=>row.targetTokenId===monsterCopies[0]),old=await read('effects',one.id);await updateDoc(doc(client(),'rooms',ROOM,'effects',one.id),{'timing.spell.repeatSaveTiming':{version:1,mode:'combat',sequence:0,combatSerial:(await read()).spellTurns.combatSerial,endCount:0}});
 await moveMonsterRepeatTurn(monsterCopies[0]);await moveMonsterRepeatTurn(monsterCopies[1]);const legacy=normalizeEffectInstance({...one,spell:{...one.spell,repeatSaveTiming:{version:1,mode:'combat',sequence:0,combatSerial:(await read()).spellTurns.combatSerial,endCount:0}}});
 let dice=0;const args=await physicalRepeatArgs(legacy,{random:()=>{dice++;return 0;}});await assert.rejects(resolveConditionRepeatSave(args),error=>error.code==='repeat-save-opportunity-review-required');assert.equal(dice,0);
 const result=await resolveConditionRepeatSave({...args,reviewedOpportunity:true});assert.equal(result.passed,false);const saved=(await conditionEffects()).find(row=>row.id===one.id);assert.equal(saved.spell.repeatSaveTiming.version,2);assert.equal(saved.spell.repeatSaveTiming.tokenId,monsterCopies[0]);assert.equal(conditionRepeatOpportunity(saved,await read()),null);
 const clock=(await read()).spellTurns;await updateDoc(doc(client(),'rooms',ROOM),{'spellTurns.physicalTurns':{...clock.physicalTurns,generation:clock.physicalTurns.generation+1}});const reset=await physicalRepeatArgs(saved,{random:()=>{throw Error('unreviewed reset must not draw dice');}});await assert.rejects(resolveConditionRepeatSave(reset),error=>error.code==='repeat-save-opportunity-review-required');assert.equal((await read()).conditionRepeatSaveReceipts.length,1);
});

test('physical repeat saves: players controlling a token cannot resolve or forge the DM receipt',async()=>{
 const one=(await seedMonsterRepeatConditions()).find(row=>row.targetTokenId===monsterCopies[0]);await moveMonsterRepeatTurn(monsterCopies[0]);await moveMonsterRepeatTurn(monsterCopies[1]);const args=await physicalRepeatArgs(one);
 await assert.rejects(resolveConditionRepeatSave({...args,db:client('condition-player'),userUid:'condition-player'}),/Only the current room DM/);await assert.rejects(resolveConditionRepeatSave({...args,db:client('condition-player')}),/permission.denied|PERMISSION_DENIED/i);await assertFails(updateDoc(doc(client('condition-player'),'rooms',ROOM),{conditionRepeatSaveReceipts:[{id:args.opportunityId}]}));assert(await read('effects',one.id));assert.equal((await read()).conditionRepeatSaveReceipts,undefined);
});

test('physical condition damage saves retain saved monster metadata and reject another copy before rolling',async()=>{
 const one=(await seedMonsterRepeatConditions()).find(row=>row.targetTokenId===monsterCopies[0]),event={id:'hit-first-monster',createdAtMillis:2,damage:3};
 await persistence().save({...one,spell:{...one.spell,damageSave:{ability:'wis',rollMode:'advantage'},pendingDamageSaves:[event]}});
 const args={db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'condition-dm',targetActorKey:'monsters:ogre',effectId:one.id,damageEventId:event.id,targetTokenId:monsterCopies[0],random:()=>0};
 let dice=0;await assert.rejects(resolveConditionDamageSave({...args,targetTokenId:monsterCopies[1],random:()=>{dice++;return .99;}}),/physical monster token/);assert.equal(dice,0);
 const result=await resolveConditionDamageSave(args);assert.equal(result.passed,false);const actor=await read('monsters','ogre');assert.equal(actor.spellcasting.legacySavedAt.toMillis(),123000);assert.equal(actor.spellcasting.legacyReference.path,'rooms/'+ROOM+'/monsters/ogre');assert(await read('effects',one.id));assert.equal((await read()).conditionSavingThrowReceipts.length,1);assert.equal((await read()).conditionSavingThrowReceipts[0].targetTokenId,monsterCopies[0]);
});

for(const reverseConditions of [false,true])test('multi-condition monster lifecycle '+(reverseConditions?'reordered homebrew':'canonical')+' keeps both actor mirrors and ends incapacitation without removing prone',async()=>{
 const effects=await seedMonsterRepeatConditions({spellId:'hideous-laughter',singleTarget:true,reverseConditions}),incapacitated=effects.find(row=>row.definitionId==='incapacitated'),prone=effects.find(row=>row.definitionId==='prone');assert(incapacitated);assert(prone);
 const actor=await read('monsters','ogre'),token=await read('tokens',monsterCopies[0]);assert.equal(actor.spellcasting.effectConditions[incapacitated.id],'incapacitated');assert.equal(actor.spellcasting.effectConditions[prone.id],'prone');assert.equal(token.effectConditions[incapacitated.id],'incapacitated');assert.equal(token.effectConditions[prone.id],'prone');assert.equal(actor.spellcasting.legacySavedAt.toMillis(),123000);
 await moveMonsterRepeatTurn(monsterCopies[0]);await moveMonsterRepeatTurn(monsterCopies[1]);const result=await resolveConditionRepeatSave(await physicalRepeatArgs(incapacitated));assert.equal(result.passed,true);
 const after=await read('monsters','ogre'),body=await read('tokens',monsterCopies[0]);assert.equal(after.spellcasting.effectConditions[incapacitated.id],undefined);assert.equal(after.spellcasting.effectConditions[prone.id],'prone');assert.equal(body.effectConditions[incapacitated.id],undefined);assert.equal(body.effectConditions[prone.id],'prone');assert.equal(await read('effects',incapacitated.id),undefined);assert(await read('effects',prone.id));assert.equal((await read('tokens',monsterCopies[1])).effectConditions,undefined);assert.equal(after.spellcasting.legacySavedAt.toMillis(),123000);
});

async function seedPhysicalConditionSource(definitionId){
 const original={...source,linkedCharacterId:'',linkedMonsterId:'source-ogre'},copy={...original,id:'origin-copy',x:20};
 await setDoc(doc(client(),'rooms',ROOM,'monsters','source-ogre'),{roomCode:ROOM,ownerUid:'condition-dm',revision:1,spellcasting:{}});
 await setDoc(doc(client(),'rooms',ROOM,'tokens','origin'),original);await setDoc(doc(client(),'rooms',ROOM,'tokens','origin-copy'),copy);await persistence().save(raw(definitionId));return {original,copy};
}
async function commitHarmAgainstMonsterSource(tokenId){
 const db=client('condition-player'),ref=doc(db,'rooms',ROOM,'characters','affected');return runTransaction(db,async tx=>{const before=(await tx.get(ref)).data(),after=structuredClone(before);after.combat.slotsRemaining--;after.combat.spellOutcomes=[{id:'physical-target-attempt',sourceTokenId:'affected',sourceCollection:'tokens',attack:{type:'melee'},targets:[{tokenId,collection:'tokens',monsterId:'source-ogre',sceneId:'',floorId:''}]}];await prepareConditionActionGuard(tx,{db,doc,roomCode:ROOM,token:target,before,after,context:{worldTime:100}});tx.update(ref,{combat:after.combat,revision:before.revision+1});});
}

test('physical charm source: an owner action cannot attack its charmer but can target a distinct template copy',async()=>{
 await seedPhysicalConditionSource('charmed');await assert.rejects(commitHarmAgainstMonsterSource('origin'),/cannot attack/);assert.equal((await read('characters','affected')).combat.slotsRemaining,2);
 await commitHarmAgainstMonsterSource('origin-copy');assert.equal((await read('characters','affected')).combat.slotsRemaining,1);assert.equal((await read('characters','affected')).combat.spellOutcomes[0].targets[0].tokenId,'origin-copy');
});

test('physical charm source: deleting the original source cannot use a template copy to bypass source review',async()=>{
 await seedPhysicalConditionSource('charmed');await deleteDoc(doc(client(),'rooms',ROOM,'tokens','origin'));await assert.rejects(commitHarmAgainstMonsterSource('origin-copy'),/charm source is unknown/);assert.equal((await read('characters','affected')).combat.slotsRemaining,2);
});

test('physical fear source: a missing source is not replaced by another template copy’s movement origin',async()=>{
 await seedPhysicalConditionSource('frightened');await deleteDoc(doc(client(),'rooms',ROOM,'tokens','origin'));
 const db=client('condition-player');await assert.rejects(runTransaction(db,async tx=>{await prepareConditionMovementGuard(tx,{db,doc,roomCode:ROOM,token:target,context:{worldTime:100},sourceTokenIds:['origin-copy'],command:{startPosition:{x:40,y:50},endPosition:{x:50,y:50},measurement:{viewportWidth:1000,viewportHeight:500,pixelsPerSquare:50,feetPerSquare:5}}});tx.update(doc(db,'rooms',ROOM,'tokens','affected'),{x:50});}),/fear source or its position is unknown/);assert.equal((await read('tokens','affected')).x,40);
});

async function queuePhysicalFollowup(spellId,tokenId,suffix=''){
 const spell=getDefaultSpellById(spellId),token={...await read('tokens',tokenId),id:tokenId},current=await read(),request=createSpellOutcomeRequest({id:'followup-'+spellId+'-'+tokenId+suffix,spell,slot:{level:spell.level,spellSaveDc:15,spellAttackBonus:7,spellcastingModifier:0},casterToken:source,tokens:[token],target:{affectedTokens:[token]},castingContext:{worldTime:current.worldTime,initiative:current.initiativeState,spellTurns:current.spellTurns},random:()=>0});
 assert(request,'The followup fixture needs a supported complete spell declaration');
 Object.assign(request,captureSpellTurnAnchor(request,current,'characters:charmer'));
 const caster=await read('characters','charmer');await updateDoc(doc(client(),'rooms',ROOM,'characters','charmer'),{combat:{...caster.combat,spellOutcomes:[...caster.combat.spellOutcomes,request]},revision:caster.revision+1});return request;
}
async function omitTokenPayloadIds(){for(const id of monsterCopies){const value=await read('tokens',id);delete value.id;await setDoc(doc(client(),'rooms',ROOM,'tokens',id),value);}}

for(const own of [false,true])test('physical outcome scope '+(own?'keeps own paralysis without a payload ID':'does not borrow another copy’s paralysis'),async()=>{
 const [condition]=await seedMonsterRepeatConditions({singleTarget:true});await omitTokenPayloadIds();const id=monsterCopies[own?0:1],request=await queuePhysicalFollowup('sacred-flame',id);
 if(own){await assert.rejects(applyConditionSpell(request,{[id]:{outcome:'saved',acknowledgeSaveCoverRule:true}}),/automatically fails/);assert.equal((await read('tokens',id)).currentHp,20);}
 await applyConditionSpell(request,{[id]:{outcome:own?'failed-save':'saved',acknowledgeSaveCoverRule:true}});assert.equal((await read('tokens',id)).currentHp,own?19:20);assert(await read('effects',condition.id));assert.equal((await read('tokens',id)).id,undefined);
});

test('physical outcome scope restoration on another copy cannot remove the original condition',async()=>{
 const [condition]=await seedMonsterRepeatConditions({singleTarget:true});await omitTokenPayloadIds();const other=await queuePhysicalFollowup('lesser-restoration',monsterCopies[1]);await applyConditionSpell(other,{[monsterCopies[1]]:{removeCondition:'paralyzed'}});
 assert(await read('effects',condition.id));assert.equal((await read('tokens',monsterCopies[0])).effectConditions[condition.id],'paralyzed');assert.equal((await read('monsters','ogre')).spellcasting.effectConditions[condition.id],'paralyzed');
 const own=await queuePhysicalFollowup('lesser-restoration',monsterCopies[0]);await applyConditionSpell(own,{[monsterCopies[0]]:{removeCondition:'paralyzed'}});assert.equal(await read('effects',condition.id),undefined);assert.equal((await read('monsters','ogre')).spellcasting.effectConditions[condition.id],undefined);assert.equal((await read('tokens',monsterCopies[0])).id,undefined);
});

test('physical outcome scope damage on another copy does not end an existing damage-ending condition',async()=>{
 const conditions=await seedMonsterRepeatConditions({spellId:'hypnotic-pattern',singleTarget:true});await omitTokenPayloadIds();const request=await queuePhysicalFollowup('fire-bolt',monsterCopies[1]);await applyConditionSpell(request,{[monsterCopies[1]]:{outcome:'hit'}});
 for(const condition of conditions){assert(await read('effects',condition.id));assert.equal((await read('tokens',monsterCopies[0])).effectConditions[condition.id],condition.definitionId);}assert.equal((await read('tokens',monsterCopies[1])).currentHp,19);
});

for(const legacy of ['new','legacy','legacy-without-indexes'])test('physical healing scope '+legacy+' blocks only its affected monster',async()=>{
 await seedMonsterRepeatConditions({singleTarget:true,applyCast:false});await omitTokenPayloadIds();
 const touch=await queuePhysicalFollowup('chill-touch',monsterCopies[0]);await applyConditionSpell(touch,{[monsterCopies[0]]:{outcome:'hit'}});
 const [block]=await conditionEffects();assert(block.modifiers.some(row=>row.kind==='healing-restriction'));let value=await read('monsters','ogre');const summary={...value.spellcasting.spellHealingBlocks[block.id]};assert.equal(summary.targetTokenId,monsterCopies[0]);
 if(legacy!=='new'){delete summary.targetTokenId;const state={...value.spellcasting,spellHealingBlocks:{[block.id]:summary}};if(legacy==='legacy-without-indexes'){state.effectConditions={};await updateDoc(doc(client(),'rooms',ROOM,'tokens',monsterCopies[0]),{effectConditions:{}});}await updateDoc(doc(client(),'rooms',ROOM,'monsters','ogre'),{spellcasting:state,revision:value.revision+1});}
 await updateDoc(doc(client(),'rooms',ROOM,'tokens',monsterCopies[1]),{currentHp:5,hp:{current:5,maximum:20},effectConditions:{[block.id]:'spell-rider'}});
 const other=await queuePhysicalFollowup('cure-wounds',monsterCopies[1]);await applyConditionSpell(other,{});assert.equal((await read('tokens',monsterCopies[1])).currentHp,6);assert.equal((await read('tokens',monsterCopies[0])).currentHp,19);assert(await read('effects',block.id));
 const own=await queuePhysicalFollowup('cure-wounds',monsterCopies[0]);await applyConditionSpell(own,{});assert.equal((await read('tokens',monsterCopies[0])).currentHp,19);assert.equal((await read('tokens',monsterCopies[0])).id,undefined);assert.equal((await read('monsters','ogre')).spellcasting.legacySavedAt.toMillis(),123000);
});

test('physical healing scope an orphaned legacy restriction requires review without completing the paid cast',async()=>{
 await seedMonsterRepeatConditions({singleTarget:true,applyCast:false});await omitTokenPayloadIds();const touch=await queuePhysicalFollowup('chill-touch',monsterCopies[0]);await applyConditionSpell(touch,{[monsterCopies[0]]:{outcome:'hit'}});
 const [block]=await conditionEffects(),value=await read('monsters','ogre'),summary={...value.spellcasting.spellHealingBlocks[block.id]};delete summary.targetTokenId;await updateDoc(doc(client(),'rooms',ROOM,'monsters','ogre'),{'spellcasting.spellHealingBlocks':{[block.id]:summary},revision:value.revision+1});await deleteDoc(doc(client(),'rooms',ROOM,'effects',block.id));
 await updateDoc(doc(client(),'rooms',ROOM,'tokens',monsterCopies[1]),{currentHp:5,hp:{current:5,maximum:20}});const request=await queuePhysicalFollowup('cure-wounds',monsterCopies[1]),before=await read('characters','charmer');await assert.rejects(applyConditionSpell(request,{}),/healing restriction.*review/);assert.equal((await read('tokens',monsterCopies[1])).currentHp,5);assert.deepEqual(await read('characters','charmer'),before);
});

async function moveBlockToLegacyCombat(recordId){
 const value=await read('monsters','ogre'),state={...value.spellcasting},combat={...(value.combat||{}),effectConditions:{...state.effectConditions},spellHealingBlocks:{...state.spellHealingBlocks},legacySavedAt:Timestamp.fromMillis(456000),legacyReference:doc(client(),'rooms',ROOM,'monsters','ogre')};state.effectConditions={};delete state.spellHealingBlocks;await updateDoc(doc(client(),'rooms',ROOM,'monsters','ogre'),{spellcasting:state,combat,revision:value.revision+1});assert(combat.spellHealingBlocks[recordId]);
}

test('physical healing scope ending a legacy combat-state block clears its mirrors and preserves SDK data',async()=>{
 await seedMonsterRepeatConditions({singleTarget:true,applyCast:false});await omitTokenPayloadIds();const touch=await queuePhysicalFollowup('chill-touch',monsterCopies[0]);await applyConditionSpell(touch,{[monsterCopies[0]]:{outcome:'hit'}});const [block]=await conditionEffects();await moveBlockToLegacyCombat(block.id);
 const before=await queuePhysicalFollowup('cure-wounds',monsterCopies[0]);await applyConditionSpell(before,{});assert.equal((await read('tokens',monsterCopies[0])).currentHp,19);
 await persistence().remove(block);const actor=await read('monsters','ogre');assert.deepEqual(actor.combat.spellHealingBlocks,{});assert.equal(actor.combat.effectConditions[block.id],undefined);assert.equal(actor.combat.legacySavedAt.toMillis(),456000);assert.equal(actor.combat.legacyReference.path,'rooms/'+ROOM+'/monsters/ogre');assert.equal(actor.spellcasting.legacySavedAt.toMillis(),123000);
 const after=await queuePhysicalFollowup('cure-wounds',monsterCopies[0],'-after-end');await applyConditionSpell(after,{});assert.equal((await read('tokens',monsterCopies[0])).currentHp,20);
});

test('physical healing scope restoration atomically clears a legacy condition and its healing cache',async()=>{
 await seedMonsterRepeatConditions({singleTarget:true,applyCast:false});await omitTokenPayloadIds();const id='legacy-poison-restriction',record=await persistence().save({id,definitionId:'poisoned',type:'condition',name:'Poisoned healing restriction',roomCode:ROOM,sourceId:'origin',targetTokenId:monsterCopies[0],duration:{mode:'until-removed'},modifiers:[{kind:'healing-restriction',mode:'restricted'}],spell:{id:'custom-poison',castId:id,targetActorKey:'monsters:ogre'}});await moveBlockToLegacyCombat(record.id);
 const request=await queuePhysicalFollowup('lesser-restoration',monsterCopies[0]);await applyConditionSpell(request,{[monsterCopies[0]]:{removeCondition:'poisoned'}});const actor=await read('monsters','ogre');assert.equal(await read('effects',id),undefined);assert.equal(actor.combat.spellHealingBlocks[id],undefined);assert.equal(actor.combat.effectConditions[id],undefined);assert.equal((await read('tokens',monsterCopies[0])).effectConditions[id],undefined);assert.equal(actor.combat.legacySavedAt.toMillis(),456000);
});
