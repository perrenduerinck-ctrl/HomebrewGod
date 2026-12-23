import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
// First Level 1 acceptance batch. These tests are not part of the immutable
// cantrip release candidate until its separate release checks have finished.
import test from 'node:test';
import assert from 'node:assert/strict';
import {levelOneMemory} from './fixtures/level1-playability.mjs';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {recordAttackRoll} from '../combat/attackRollPersistence.js';
const saved=f=>f.read('characters','caster').combat.spellOutcomes[0];
const apply=(f,extra={})=>applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'level1-cast',context:{worldTime:100},...extra});
for(const id of ['cure-wounds','healing-word','inflict-wounds','magic-missile'])for(const slotLevel of [1,2])test(id+' level-'+slotLevel+' canonical class payment, action, real outcome, replay and cleanup',async()=>{
 const f=levelOneMemory(id,{slotLevel}),request=f.create();await f.pay(request);const actor=f.read('characters','caster');assert.equal(actor.magic.slotUsage.normal[slotLevel],1);assert.equal(saved(f).id,request.id);const economy=f.read('combatTurns','caster-token');assert.equal(id==='healing-word'?economy.bonusActionsRemaining:economy.actionsRemaining,0);if(id==='healing-word')assert.equal(economy.actionsRemaining,1);
 if(request.attack)await recordAttackRoll({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:request.id,unitId:'target-token',options:{armorClass:10,nearbyThreat:false},random:()=>.5});
 await apply(f);const hp=f.read('characters','enemy').combat.currentHp;assert.equal(saved(f).status,'applied');assert.equal((await apply(f)).alreadyApplied,true);assert.equal(f.read('characters','enemy').combat.currentHp,hp);assert.equal(f.read('characters','caster').magic.slotUsage.normal[slotLevel],1);assert.equal(f.read('characters','caster').combat.concentration,undefined);
 if(id==='cure-wounds'||id==='healing-word'){assert.equal(hp,10+request.healing[0].total);assert.equal(request.healing[0].formula,(slotLevel===1?'1':'2')+(id==='cure-wounds'?'d8 + 3':'d4 + 3'));}else assert(hp<10);
});
for(const id of ['cure-wounds','healing-word'])test(id+' respects excluded types, revives a living zero-HP creature and records cancellation without refund',async()=>{
 for(const type of ['undead','construct']){const f=levelOneMemory(id);f.read('characters','enemy').creatureType=type;await f.pay();await apply(f);assert.equal(f.read('characters','enemy').combat.currentHp,10);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);}
 const living=levelOneMemory(id);living.read('characters','enemy').combat.currentHp=0;living.read('characters','enemy').combat.deathSaves={successes:1,failures:2};await living.pay();await apply(living);assert(living.read('characters','enemy').combat.currentHp>0);assert.deepEqual(living.read('characters','enemy').combat.deathSaves,{successes:0,failures:0});
 const cancel=levelOneMemory(id);await cancel.pay();await apply(cancel,{dismiss:true});assert.equal(saved(cancel).status,'dismissed');assert.equal(cancel.read('characters','enemy').combat.currentHp,10);assert.equal(cancel.read('characters','caster').magic.slotUsage.normal[1],1);
});

test('Magic Missile uses its shared dart roll and an active Shield stops every dart at that target',async()=>{
 const f=levelOneMemory('magic-missile'),request=f.create();assert.equal(request.units.length,3);assert(request.units.every(unit=>JSON.stringify(unit.damage)===JSON.stringify(request.units[0].damage)));
 const effect=normalizeEffectInstance({id:'active-shield',definitionId:'spell-buff',name:'Shield',type:'buff',roomCode:'PROJECTILES',targetTokenId:'target-token',targetCharacterId:'enemy',sourceId:'enemy',createdAtMillis:1,modifiers:[],duration:{mode:'world-time',expiresAtWorldTime:106},spell:{id:'shield',wardTags:['force-darts']}});f.store.set('rooms/PROJECTILES/effects/active-shield',serializeEffectInstance(effect));f.read('characters','enemy').combat.effectConditions={'active-shield':{definitionId:'spell-buff'}};f.read('tokens','target-token').effectConditions={'active-shield':{definitionId:'spell-buff'}};
 await f.pay(request);await apply(f);assert.equal(f.read('characters','enemy').combat.currentHp,10);assert.equal(f.read('characters','enemy').combat.temporaryHp,2);assert(saved(f).results[0].notes.includes('Shield'));
});
