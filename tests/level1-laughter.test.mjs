import test from 'node:test';
import assert from 'node:assert/strict';
import {levelOneMemory} from './fixtures/level1-playability.mjs';
import {isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {conditionRepeatOpportunity} from '../effects/conditionRepeatSaves.js';
import {resolveConditionRepeatSave} from '../effects/conditionRepeatSavePersistence.js';
import {finishSaveEnding,validSpellSaveEndingProfile,validSpellSaveEndingDefinition} from '../spells/spellSaveEnding.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {createIndependentSpellCopy} from '../spells/spellCreator.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {applyConfirmedSpellCast,getCharacterSpellSlotOptions} from '../combat/characterCombatCommands.js';
import {applyConfirmedMonsterSpellCast} from '../combat/monsterSpellcasting.js';
import {validSpellOutcomeProtocol as previousProtocol} from './fixtures/spell-outcome-protocol-pre-save-ending.mjs';
import {normalizeConditionRepeatMetadata as previousRepeatMetadata} from './fixtures/condition-repeat-pre-save-ending.mjs';
import {normalizeConditionDamageSaveMetadata as previousDamageMetadata} from './fixtures/condition-damage-pre-save-ending.mjs';
import {normalizeConditionRepeatMetadata} from '../effects/conditionRepeatSaves.js';
import {normalizeConditionDamageSaveMetadata} from '../effects/conditionDamageEvents.js';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';
import {prepareSpellRiderTurnCastingGuard} from '../combat/spellRiderTurnCasting.js';
const make=()=>{const f=levelOneMemory('hideous-laughter');f.read('characters','enemy').abilities={scores:{int:10,wis:10}};return f;};
test('fresh Hideous Laughter captures one creature at ordinary and higher spell slots',()=>{
 for(const slotLevel of [1,2]){const f=levelOneMemory('hideous-laughter',{slotLevel}),r=f.create();assert.equal(r.maxTargets,1);assert.deepEqual(r.targetLimit,{version:1,maximum:1});assert(r.capabilities.includes('target-limit-v1'));assert(isSpellOutcomeRequest(r));assert.throws(()=>f.create({target:{affectedTokens:[f.target,f.caster]}}),/target|creature/i);}
});
test('the class payment rejects erased or inflated target contracts without spending a slot or action',async()=>{
 for(const change of [r=>{delete r.targetLimit;r.capabilities=r.capabilities.filter(v=>v!=='target-limit-v1');},r=>{r.targetLimit.maximum=2;r.maxTargets=2;}]){const f=make(),r=f.create();change(r);await assert.rejects(f.pay(r),/target limit/);assert.equal(f.read('characters','caster').magic.slotUsage,undefined);assert.equal(f.read('characters','caster').combat.spellOutcomes.length,0);assert.equal(f.read('combatTurns','caster-token'),undefined);}
});
test('new one-target cast applies both initial conditions on failure without adding damage',async()=>{
 const f=make(),r=f.create();await f.pay(r);await applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:r.id,decisions:{'target-token':{outcome:'failed-save'}},context:{worldTime:100}});const effects=[...f.store].filter(([key])=>key.includes('/effects/')).map(([,value])=>value);assert.deepEqual(effects.map(e=>e.definitionId).sort(),['incapacitated','prone']);assert.equal(f.read('characters','enemy').combat.currentHp,10);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);
});
test('already-paid older declarations remain valid; a new payment cannot omit the new contract',async()=>{
 const f=make();await f.pay();const state=f.read('characters','caster').combat,r=state.spellOutcomes[0];delete r.targetLimit;delete r.saveEnding;r.maxTargets=24;r.capabilities=r.capabilities.filter(v=>!['target-limit-v1','save-ending-v1'].includes(v));assert(isSpellOutcomeRequest(r));await applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:r.id,decisions:{'target-token':{outcome:'saved'}},context:{worldTime:100}});assert.equal(f.read('characters','caster').combat.spellOutcomes[0].status,'applied');assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);
});
test('successful Hideous Laughter repeat save ends the original spell concentration while prone remains',async()=>{
 const f=make(),r=f.create();await f.pay(r);await applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:r.id,decisions:{'target-token':{outcome:'failed-save'}},context:{worldTime:100}});f.nextTurn('target-token');f.nextTurn('caster-token');
 const record=[...f.store].filter(([key])=>key.includes('/effects/')).map(([,value])=>value).find(e=>e.definitionId==='incapacitated'),opportunity=conditionRepeatOpportunity(record,f.read());assert(opportunity);
 const result=await resolveConditionRepeatSave({...f.deps,effectId:record.id,targetActorKey:'characters:enemy',targetTokenId:'target-token',opportunityId:opportunity.id,random:()=>.99});assert(result.passed);assert.equal(f.read('effects',record.id),undefined);assert([...f.store].some(([key,value])=>key.includes('/effects/')&&value.definitionId==='prone'));assert.equal(f.read('characters','caster').combat.concentration,null);
});
test('a saved initial save and known low intelligence finish the original cast without refunding its action or slot',async()=>{
 for(const lowInt of [false,true]){const f=make(),r=f.create();if(lowInt)f.read('characters','enemy').abilities.scores.int=4;await f.pay(r);await applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:r.id,decisions:{'target-token':{outcome:lowInt?'failed-save':'saved'}},context:{worldTime:100}});const source=f.read('characters','caster');assert.equal(source.combat.concentration,null);assert.equal(source.combat.spellOutcomes[0].saveEndingResult.ended,true);assert.equal(source.magic.slotUsage.normal[1],1);assert.equal(f.read('combatTurns','caster-token').actionsRemaining,0);assert.equal([...f.store].filter(([key])=>key.includes('/effects/')).length,0);}
});
test('a failed repeat save retains the concentration and records a non-ending decision',async()=>{
 const f=make();await f.pay();await applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'level1-cast',decisions:{'target-token':{outcome:'failed-save'}},context:{worldTime:100}});f.nextTurn('target-token');f.nextTurn('caster-token');const record=[...f.store].filter(([key])=>key.includes('/effects/')).map(([,v])=>v).find(e=>e.definitionId==='incapacitated'),opportunity=conditionRepeatOpportunity(record,f.read()),result=await resolveConditionRepeatSave({...f.deps,effectId:record.id,targetActorKey:'characters:enemy',targetTokenId:'target-token',opportunityId:opportunity.id,random:()=>0});assert.equal(result.passed,false);assert.equal(result.receipt.spellEnding.ended,false);assert.equal(f.read('characters','caster').combat.concentration.spellId,'hideous-laughter');assert(f.read('effects',record.id));
});
test('the stored ending cannot clear a newer concentration instance, and unknown effect versions require review',()=>{
 const spell={id:'homebrew-laughter',castId:'cast',saveEndingVersion:1,sourceActorKey:'characters:source',concentrationActorKey:'characters:source',concentrationStartedAtMillis:10},state={concentration:{spellId:spell.id,startedAtMillis:11}};assert.equal(finishSaveEnding(state,{spell}),false);assert.equal(state.concentration.startedAtMillis,11);state.concentration.startedAtMillis=10;assert.equal(finishSaveEnding(state,{spell}),true);assert.equal(state.concentration,null);const record=normalizeEffectInstance({id:'bad',roomCode:'ROOM',type:'condition',definitionId:'incapacitated',name:'Unknown ending',targetTokenId:'target',duration:{mode:'until-removed'},spell:{...spell,saveEndingVersion:99}});assert(record.spell.saveEndingNeedsReview);assert.throws(()=>finishSaveEnding({},record),/DM review/);
});
test('fresh payment cannot erase the stored ending profile or replace its condition',async()=>{
 for(const change of [r=>{delete r.saveEnding;r.capabilities=r.capabilities.filter(c=>c!=='save-ending-v1');},r=>r.saveEnding.conditionId='prone',r=>r.saveEnding.version=99]){const f=make(),r=f.create();change(r);await assert.rejects(f.pay(r),/successful-save ending/);assert.equal(f.read('characters','caster').magic.slotUsage,undefined);assert.equal(f.read('characters','caster').combat.spellOutcomes.length,0);}
});
test('renamed custom copies retain the ending profile and malformed profiles do not become executable',()=>{
 const f=make(),copy=createIndependentSpellCopy(getDefaultSpellById('hideous-laughter'));copy.id='saved-custom-laughter';copy.name='Custom laughter';
 assert(getSpellBehavior(copy).supported);assert.deepEqual(getSpellBehavior(copy).saveEnding,{version:1,conditionId:'incapacitated'});
 const source=f.read('characters','caster');source.magic.spellSources[0].selectedSpellIds.push(copy.id);source.magic.spellSources[0].spellStates[copy.id]={known:true,prepared:true};
 const slot=getCharacterSpellSlotOptions(source,copy).find(s=>s.kind==='normal'&&s.level===1);assert(slot);
 const r=createSpellOutcomeRequest({id:'custom-laughter-cast',spell:copy,slot,casterToken:f.caster,tokens:[f.target],target:{affectedTokens:[f.target]},castingContext:{worldTime:100}});
 assert.equal(applyConfirmedSpellCast(source,copy,{...slot,outcomeRequest:r}).combat.spellOutcomes[0].saveEnding.version,1);
 for(const profile of [null,{version:2,conditionId:'incapacitated'},{version:1,conditionId:'incapacitated',unexpected:true}]){assert.equal(validSpellSaveEndingProfile(profile),false);assert.equal(validSpellSaveEndingDefinition(copy,{conditions:[],saveEnding:profile},['condition-on-save']),false);}
});
test('a published older result reader rejects the new ending semantics instead of partially applying them',()=>{
 const f=make(),r=f.create();assert(isSpellOutcomeRequest(r));assert.equal(previousProtocol(r),false);const missing=structuredClone(r);missing.capabilities=missing.capabilities.filter(c=>c!=='save-ending-v1');assert.equal(isSpellOutcomeRequest(missing),false);
});
test('limited-use monster casting retains the typed ending and rejects erased rules before any resource mutation',()=>{
 const f=make(),ref={id:'laughter',sourceId:'hideous-laughter'},monster={id:'mage',spellcasting:{enabled:true,ability:'cha',saveDc:15,spells:[{...ref,source:'library',name:'Hideous Laughter',level:1,usage:'daily',uses:2}]}},selection={kind:'special',sourceId:'laughter',level:1},r=createSpellOutcomeRequest({id:'monster-laughter',spell:f.spell,slot:{...selection,spellSaveDc:15},casterToken:{...f.caster,id:'monster-caster',linkedCharacterId:'',linkedMonsterId:'mage'},tokens:[f.target],target:{affectedTokens:[f.target]},castingContext:{worldTime:100}}),bad=structuredClone(r),before=structuredClone(monster);delete bad.saveEnding;bad.capabilities=bad.capabilities.filter(c=>c!=='save-ending-v1');assert.throws(()=>applyConfirmedMonsterSpellCast(monster,ref,f.spell,{...selection,outcomeRequest:bad}),/successful-save ending/);assert.deepEqual(monster,before);const paid=applyConfirmedMonsterSpellCast(monster,ref,f.spell,{...selection,outcomeRequest:r});assert.equal(paid.spellcasting.spellOutcomes[0].saveEnding.version,1);assert.deepEqual(monster,before);
});
test('older clients reject repeat/damage ending metadata while current readers retain both required markers',async()=>{
 const f=make();await f.pay();await applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'level1-cast',decisions:{'target-token':{outcome:'failed-save'}},context:{worldTime:100}});const record=[...f.store].filter(([key])=>key.includes('/effects/')).map(([,r])=>normalizeEffectInstance(r)).find(r=>r.definitionId==='incapacitated');assert.equal(record.spell.saveEndingVersion,1);assert.equal(previousRepeatMetadata(record.spell).repeatSaveTimingNeedsReview,true);assert.equal(previousDamageMetadata(record.spell).damageSaveNeedsReview,true);assert.equal(normalizeConditionRepeatMetadata(record.spell).repeatSaveTiming.saveEndingVersion,1);assert.equal(normalizeConditionDamageSaveMetadata(record.spell).damageSave.saveEndingVersion,1);
});
test('verified one-minute expiry clears original concentration, while premature cleanup cannot end the spell',async()=>{
 const f=make();await f.pay();await applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'level1-cast',decisions:{'target-token':{outcome:'failed-save'}},context:{worldTime:100}});const record=normalizeEffectInstance([...f.store].find(([key,r])=>key.includes('/effects/')&&r.definitionId==='incapacitated')[1]);
 const expire=()=>f.deps.runTransaction(f.deps.db,async tx=>{const prepared=await prepareConditionMutation(tx,{...f.deps,record,remove:true,automaticReason:'world-time-expired'});tx.delete('rooms/PROJECTILES/effects/'+record.id);prepared.write();});await assert.rejects(expire(),/ending changed|needs DM review/);assert(f.read('characters','caster').combat.concentration);f.read().worldTime=record.duration.expiresAtWorldTime;await expire();assert.equal(f.read('characters','caster').combat.concentration,null);assert([...f.store].some(([key,r])=>key.includes('/effects/')&&r.definitionId==='prone'));assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);
});
test('malformed custom condition collections are rejected rather than crashing the shared ending validator',()=>{
 const f=make(),r=f.create();for(const conditions of [null,{},'incapacitated',[null]]){const bad=structuredClone(r);bad.conditions=conditions;assert.equal(isSpellOutcomeRequest(bad),false);assert.equal(validSpellSaveEndingDefinition(f.spell,{conditions,saveEnding:{version:1,conditionId:'incapacitated'},maxTargets:1},['condition-on-save']),false);}
});
test('duration starts at actual payment time rather than an older casting preview',async()=>{
 const f=make(),r=f.create();f.read().worldTime=150;await f.pay(r);const paid=f.read('characters','caster').combat.spellOutcomes[0];assert.equal(r.castingContext.worldTime,100);assert.equal(paid.castingContext.worldTime,150);f.read().worldTime=180;const before=structuredClone(f.read('characters','caster')),after=structuredClone(before);await f.deps.runTransaction(f.deps.db,tx=>prepareSpellRiderTurnCastingGuard(tx,{...f.deps,before,after,sourceActorId:'caster',token:f.caster,room:f.read()}));assert.deepEqual(after,before);await applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:r.id,decisions:{'target-token':{outcome:'failed-save'}},context:{worldTime:180}});const record=normalizeEffectInstance([...f.store].find(([key,r])=>key.includes('/effects/')&&r.definitionId==='incapacitated')[1]);assert.equal(record.duration.expiresAtWorldTime,210);
});
