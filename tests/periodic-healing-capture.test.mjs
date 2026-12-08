import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {applyConfirmedMonsterSpellCast} from '../combat/monsterSpellcasting.js';
import {validPeriodicHealingCapture,preparePeriodicHealingCastingGuard,activatePeriodicHealing} from '../spells/periodicHealingCapture.js';
import {periodicHealingOpportunity} from '../spells/periodicHealing.js';
import {createIndependentSpellCopy} from '../spells/spellCreator.js';
import {normalizeHomebrewSpell,validateHomebrewSpell} from '../spells/spellModel.js';
const profile={version:1,amount:1,intervalSeconds:6,trigger:'target-start',stacking:'same-spell-highest'};
const spell=()=>({...structuredClone(getDefaultSpellById('regenerate')),behavior:{version:1,presets:['healing'],params:{maxTargets:1,periodicHealing:profile}}});
const caster={id:'caster',linkedCharacterId:'healer',sceneId:'',floorId:''},target={id:'patient-token',linkedCharacterId:'patient'};
const room=(starts=0,worldTime=100)=>({worldTime,initiativeState:{combatActive:true},spellTurns:{schemaVersion:1,combatSerial:1,revision:starts,activeKey:'characters:patient',tokens:{'characters:patient':{starts,ends:0}}}});
const make=(extra={})=>createSpellOutcomeRequest({id:'regenerate-cast',spell:spell(),slot:{kind:'normal',level:7,spellcastingModifier:4},casterToken:caster,tokens:[target],target:{affectedTokens:[target]},castingContext:{worldTime:100},random:()=>.5,...extra});

test('the complete recurring-healing declaration preserves initial healing and explicitly negotiates its capability',()=>{
 assert(getSpellBehavior(spell()).supported);const request=make();assert(isSpellOutcomeRequest(request));assert(validPeriodicHealingCapture(request));assert.equal(request.healing[0].formula,'4d8 + 15');assert.equal(request.healing[0].total,35);assert.equal(request.periodicHealing.durationSeconds,3600);assert.equal(request.periodicHealing.targets[0].actorKey,'characters:patient');assert.deepEqual(request.capabilities,['periodic-healing-v1']);for(const change of [r=>r.schemaVersion=1,r=>r.capabilities=[],r=>r.periodicHealing.durationSeconds=60,r=>r.periodicHealing.targets[0].bodyActorKey='characters:someone',r=>r.createdAtMillis=0,r=>r.damage=[{formula:'1d6',total:3,rolls:[3],damageType:'fire'}]]){const bad=make();change(bad);assert.equal(isSpellOutcomeRequest(bad),false);}
});
test('incompatible homebrew recipes and missing public or tracked targets fail before a resource can be spent',()=>{
 for(const change of [s=>s.behavior.params.maxTargets=2,s=>s.behavior.presets.push('condition-on-save'),s=>s.concentration=true,s=>s.behavior.params.riders=[]]){const changed=spell();change(changed);assert.equal(getSpellBehavior(changed).supported,false);}
 assert.throws(()=>make({tokens:[{id:'patient-token'}]}),/Link this public creature/);assert.throws(()=>make({id:'x'.repeat(180)}),/Recurring healing needs/);assert.throws(()=>make({castingContext:{worldTime:100,initiative:{combatActive:true}}}),/Track this creature/);const inCombat=make({castingContext:{worldTime:100,initiative:{combatActive:true},spellTurns:room().spellTurns}});assert(isSpellOutcomeRequest(inCombat));
});
test('character and public-monster payments bind the original duration, initial dice, recurring amount and selected slot',()=>{
 const s=spell(),request=make(),actor={magic:{knownSpellIds:['regenerate'],slots:{7:1}},combat:{}},before=structuredClone(actor),paid=applyConfirmedSpellCast(actor,{...s,known:true},{kind:'normal',level:7,outcomeRequest:request});assert.equal(paid.magic.slotUsage.normal[7],1);assert.deepEqual(actor,before);const ref={id:'regen-entry',sourceId:'regenerate'},monster={spellcasting:{enabled:true,spells:[{...ref,name:'Regenerate',source:'library',usage:'slot',level:7}],slotPools:{7:{maximum:1,used:0}}}};assert.equal(applyConfirmedMonsterSpellCast(monster,ref,s,{kind:'slot',level:7,sourceId:ref.id,outcomeRequest:request}).spellcasting.slotPools[7].used,1);
 for(const change of [r=>r.periodicHealing.profile.amount=2,r=>r.healing[0].formula='8d8 + 15',r=>r.periodicHealing=undefined,r=>r.slotLevel=8]){const bad=structuredClone(request);change(bad);assert.throws(()=>applyConfirmedSpellCast(actor,{...s,known:true},{kind:'normal',level:7,outcomeRequest:bad}),/recurring-healing rules/);assert.throws(()=>applyConfirmedMonsterSpellCast(monster,ref,s,{kind:'slot',level:7,sourceId:ref.id,outcomeRequest:bad}),/recurring-healing rules/);}
});
test('actual payment refreshes campaign time and target counters, so delayed resolution retains missed healing for review',async()=>{
 const request=make(),after={combat:{spellOutcomes:[request]}},fresh=room(1,160),args={db:{},doc:(_,...parts)=>parts.join('/'),roomCode:'ROOM',before:{combat:{}},after,sourceActorId:'healer',token:caster,room:fresh},transaction={get:async()=>({exists:()=>true,data:()=>target})};await preparePeriodicHealingCastingGuard(transaction,args);assert.equal(request.castingContext.worldTime,160);assert.equal(request.periodicHealing.targets[0].turn.starts,1);assert.equal(request.periodicHealing.expiresAtWorldTime,3760);const schedule=activatePeriodicHealing(request,{token:target,userUid:'dm',room:room(3,172)});assert.equal(schedule.cursor.starts,1);assert.equal(periodicHealingOpportunity(schedule,room(3,172)).kind,'review');assert.equal(periodicHealingOpportunity(schedule,room(3,172)).ticks,2);
});
test('payment cannot redirect a declared creature or resolve a relinked target after another client changes it',async()=>{
 const request=make(),args={db:{},doc:(_,...parts)=>parts.join('/'),roomCode:'ROOM',before:{combat:{}},after:{combat:{spellOutcomes:[request]}},sourceActorId:'healer',token:caster,room:{worldTime:100}};await assert.rejects(preparePeriodicHealingCastingGuard({get:async()=>({exists:()=>true,data:()=>({...target,linkedCharacterId:'other'})})},args),/target changed/);assert.throws(()=>activatePeriodicHealing(request,{token:{...target,linkedCharacterId:'other'},userUid:'dm',room:{worldTime:100}}),/target binding/);
});
test('a transformation binds recurring recovery to the original creature without confusing its current form body',()=>{
 const form={id:'patient-token',linkedMonsterId:'form-body',spellForm:{id:'form-body',originalActorKind:'characters',originalActorId:'patient'}},request=make({tokens:[form],target:{affectedTokens:[form]}});assert.equal(request.periodicHealing.targets[0].bodyActorKey,'monsters:form-body');assert.equal(request.periodicHealing.targets[0].actorKey,'characters:patient');assert.equal(activatePeriodicHealing(request,{token:form,userUid:'dm',room:{worldTime:100}}).targetActorKey,'characters:patient');
});
test('the canonical recipe and renamed homebrew copies keep recurring healing and timed recovery while older manual copies remain independent',()=>{
 const canonical=getDefaultSpellById('regenerate'),copied=createIndependentSpellCopy(canonical);copied.id='returning-limbs';copied.name='Returning Limbs';const normalized=normalizeHomebrewSpell(copied);assert.deepEqual(validateHomebrewSpell(normalized),[]);assert.equal(getSpellBehavior(normalized).periodicHealing.amount,1);assert.equal(getSpellBehavior(normalized).followUps.tasks[0].delaySeconds,120);const request=make({spell:normalized});assert(isSpellOutcomeRequest(request));assert.equal(request.periodicHealing.durationSeconds,3600);assert.equal(request.followUps.targets[0].characterId,'patient');const legacy={...structuredClone(canonical),behavior:{version:1,presets:['manual'],params:{}}};assert.equal(getSpellBehavior(legacy).supported,false);assert.equal(getSpellBehavior(legacy).periodicHealing,null);
});
test('fresh payment refuses changed floors and private creature records without changing the preview',async()=>{
 for(const privateActor of [false,true]){const request=make(),before=structuredClone(request),args={db:{},doc:(_,...parts)=>parts.join('/'),roomCode:'ROOM',before:{combat:{}},after:{combat:{spellOutcomes:[request]}},sourceActorId:'healer',token:caster,room:{worldTime:100}};await assert.rejects(preparePeriodicHealingCastingGuard({get:async ref=>({exists:()=>true,data:()=>ref.includes('/tokens/')?{...target,...(!privateActor?{floorId:'other'}:{})}:{visibility:'dm'}})},args),privateActor?/public creature record/:/scene or floor/);assert.deepEqual(request,before);}
});
test('payment refuses an old base-body alias when the creature has already transformed',async()=>{
 const request=make(),args={db:{},doc:(_,...parts)=>parts.join('/'),roomCode:'ROOM',before:{combat:{}},after:{combat:{spellOutcomes:[request]}},sourceActorId:'healer',token:caster,room:{worldTime:100}};await assert.rejects(preparePeriodicHealingCastingGuard({get:async ref=>({exists:()=>true,data:()=>ref.includes('/tokens/')?target:{combat:{activeSpellForm:{id:'wolf'}}}})},args),/changed body/);
});
