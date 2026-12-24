import test from 'node:test';
import assert from 'node:assert/strict';
import {levelOneMemory} from './fixtures/level1-playability.mjs';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior,getSpellBehaviorSpec} from '../spells/spellBehaviorPresets.js';
import {getSpellReactionTrigger} from '../spells/spellCastingRules.js';
import {getSpellTargetFactsState,recordSpellTargetFacts,validSpellTargetFactsReceipt} from '../spells/spellTargetFacts.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {validSpellOutcomeProtocol as oldProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';

const fact=value=>({damagedCaster:{value,reason:value?'The DM confirmed this visible creature just damaged the caster within 60 feet.':'This selected creature did not cause the triggering damage.'}});
function fixture(slotLevel=1){const f=levelOneMemory('hellish-rebuke',{slotLevel});f.read('characters','enemy').combat.currentHp=50;f.read('characters','enemy').combat.maxHp=100;const apply=extra=>applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'level1-cast',context:{worldTime:f.read().worldTime},decisions:{'target-token':{outcome:'failed-save',targetFacts:fact(true)}},...extra});return {...f,apply,saved:()=>f.read('characters','caster').combat.spellOutcomes[0]};}

test('Hellish Rebuke retains one actual public target and a versioned damage trigger before canonical payment',async()=>{
 const f=fixture(),request=f.create();assert.equal(request.targetFacts.version,2);assert.equal(request.targetLimit.maximum,1);assert(request.capabilities.includes('target-trigger-facts-v1'));assert(isSpellOutcomeRequest(request));assert.equal(oldProtocol(request),false);assert.match(getSpellReactionTrigger(f.spell),/within 60 feet damages you/);
 const duplicate={...f.target,id:'another',linkedCharacterId:'another'};assert.throws(()=>f.create({tokens:[f.caster,f.target,duplicate],target:{affectedTokens:[f.target,duplicate]}}),/no more than 1/);
 for(const key of ['targetFacts','targetLimit']){const forged=structuredClone(request);delete forged[key];await assert.rejects(f.pay(forged),/rules changed|target limit/);assert.equal(f.read('characters','caster').magic.slotUsage,undefined);}
 const incompatible={...f.spell,castingTime:'1 action'};assert(getSpellBehavior(incompatible).errors.some(e=>/instantaneous reaction/.test(e)));const bad=structuredClone(request);bad.capabilities=bad.capabilities.filter(c=>c!=='target-trigger-facts-v1');assert.equal(isSpellOutcomeRequest(bad),false);
});

for(const slotLevel of [1,2])for(const outcome of ['failed-save','saved'])test('Hellish Rebuke level '+slotLevel+' '+outcome+' pays one reaction/slot and saves actual fire damage once',async()=>{
 const f=fixture(slotLevel),request=f.create(),hp=f.read('characters','caster').combat.currentHp;await f.pay(request);assert.equal(f.read('combatTurns','caster-token').reactionAvailable,false);assert.equal(f.read('combatTurns','caster-token').actionsRemaining,1);await f.apply({decisions:{'target-token':{outcome,targetFacts:fact(true)}}});const damage=outcome==='saved'?Math.floor(request.damage[0].total/2):request.damage[0].total;assert.equal(f.read('characters','enemy').combat.currentHp,50-Math.max(0,damage-2));assert.equal(f.read('characters','caster').combat.currentHp,hp);assert.equal(f.read('characters','caster').magic.slotUsage.normal[slotLevel],1);assert.equal(f.saved().results[0].targetFacts.recordedByUid,'dm');assert.equal(f.saved().results[0].targetFacts.version,2);assert.equal((await f.apply()).alreadyApplied,true);assert.equal(f.read('characters','enemy').combat.currentHp,50-Math.max(0,damage-2));
});

test('unknown damage trigger blocks result writes; a recorded invalid trigger has no effect and retains payment',async()=>{
 const f=fixture();await f.pay();const before=structuredClone([...f.store]);await assert.rejects(f.apply({decisions:{'target-token':{outcome:'failed-save'}}}),/must confirm/);assert.deepEqual([...f.store],before);await f.apply({decisions:{'target-token':{targetFacts:fact(false)}}});assert.equal(f.read('characters','enemy').combat.currentHp,50);assert.equal(f.saved().results[0].targetFacts.eligible,false);assert.match(f.saved().results[0].notes,/trigger did not occur/);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);
});

test('damage trigger facts require a current DM decision and preserve older paid target-fact packets',()=>{
 const profile={version:2,requiresDamagingTarget:true};for(const choices of [{},{hearing:{value:true,reason:'wrong fact'}}]){if(choices.hearing)assert.throws(()=>getSpellTargetFactsState(profile,{choices}),/declared/);else assert.equal(getSpellTargetFactsState(profile,{choices}).needsReview,true);}
 const state=getSpellTargetFactsState(profile,{choices:fact(true)}),receipt=recordSpellTargetFacts(profile,state,'dm',100);assert(validSpellTargetFactsReceipt(profile,receipt));assert.equal(validSpellTargetFactsReceipt(profile,{...receipt,version:1}),false);assert.equal(validSpellTargetFactsReceipt(profile,{...receipt,facts:{damagedCaster:{...receipt.facts.damagedCaster,source:'equipment'}}}),false);assert.equal(getSpellTargetFactsState(profile,{actor:{visibility:'dm'},choices:fact(true)}).needsReview,true);
 const spell=getDefaultSpellById('hellish-rebuke'),behavior=getSpellBehaviorSpec(spell);delete behavior.params.targetFacts;delete behavior.params.targetLimit;const old=createSpellOutcomeRequest({id:'old-paid',spell:{...spell,behavior},slot:{level:1},casterToken:{id:'old-caster'},tokens:[{id:'old-target'}],target:{affectedTokens:[{id:'old-target'}]},random:()=>.5});assert(isSpellOutcomeRequest(old));assert.equal(old.targetFacts,undefined);
});

test('fire immunity and dismissing a paid damage reaction retain the original result and do not spend again',async()=>{
 const immune=fixture();immune.read('characters','enemy').damageImmunities=['fire'];await immune.pay();await immune.apply();assert.equal(immune.read('characters','enemy').combat.currentHp,50);const cancelled=fixture();await cancelled.pay();await cancelled.apply({dismiss:true,decisions:{}});assert.equal(cancelled.saved().status,'dismissed');assert.equal(cancelled.read('characters','enemy').combat.currentHp,50);assert.equal(cancelled.read('characters','caster').magic.slotUsage.normal[1],1);
});
