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
 return createEffectPersistence({db,doc,setDoc,deleteDoc,runTransaction,serverTimestamp,getRoomId:()=>ROOM,getUserId:()=>uid,getIsDm:()=>true,prepareTargetMutation:(tx,record,remove,captureActorRevision)=>prepareConditionMutation(tx,{captureActorRevision,db,doc,roomCode:ROOM,userUid:uid,record,remove,serverTimestamp})});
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
 const spell=getDefaultSpellById(id),request=createSpellOutcomeRequest({id:'condition-cast-'+id,spell,slot:{level:spell.level,spellSaveDc:15,spellAttackBonus:7},target:{affectedTokens:[{id:target.id}]},casterToken:source,tokens:[target],castingContext:{worldTime:100},random:()=>.5});request.concentrationStartedAtMillis=request.concentration?1:0;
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
