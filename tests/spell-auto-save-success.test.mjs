import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {applyConfirmedMonsterSpellCast} from '../combat/monsterSpellcasting.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {getSavingThrowContext,resolveSavingThrow,createExternalSavingThrow,validSavedSavingThrows} from '../combat/savingThrows.js';
import {prepareSavingThrowConsumption} from '../combat/savingThrowConsumption.js';
import {validSpellSaveRulesProfile} from '../spells/spellSaveRules.js';
import {getSpellBehaviorSpec} from '../spells/spellBehaviorPresets.js';
import {isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {levelOneReactionMovementMemory} from './fixtures/level1-reaction-movement.mjs';

const rules = {version:2,automaticSuccessConditions:['deafened']};
const context = extra => getSavingThrowContext({ability:'wis',actor:{combat:{conditions:['deafened']}},automaticSuccessConditions:rules.automaticSuccessConditions,...extra});

test('the shared save profile declares the deafened success exception without changing cover-only rules', () => {
  assert(validSpellSaveRulesProfile(rules));
  assert(validSpellSaveRulesProfile({version:1,cover:'ignored'}));
  assert(!validSpellSaveRulesProfile({...rules,automaticSuccessConditions:['unconscious']}));
  assert.deepEqual(getSpellBehaviorSpec({id:'dissonant-whispers'}).params.saveRules,rules);
});

test('a deafened target succeeds without rolling, knowing a bonus or DC, or spending optional dice', () => {
  const c=context();assert.equal(c.automaticSuccess,true);
  const result=resolveSavingThrow({dc:null,context:c,dice:null});
  assert.equal(result.mode,'automatic-success');assert.equal(result.outcome,'saved');
  assert.deepEqual(result.dice,[]);assert.equal(result.total,null);
  assert(validSavedSavingThrows({target:result},['target']));
  assert.throws(()=>resolveSavingThrow({dc:14,context:c,optionalChoice:{},dice:[1,1]}),/automatic|no.*roll/i);
});

test('ordinary Wisdom saves still use real dice and known bonuses', () => {
  const c=context({actor:{},bonus:0});assert.equal(Boolean(c.automaticSuccess),false);
  assert.equal(resolveSavingThrow({dc:14,context:c,dice:[1,20]}).outcome,'failed-save');
});

test('external failed results require an explicit recorded override of automatic success', () => {
  assert.throws(()=>createExternalSavingThrow({ability:'wis',dc:14,outcome:'failed-save',context:context()}),/automatic.*success|automatically succeeds/i);
  const saved=createExternalSavingThrow({ability:'wis',dc:14,outcome:'saved',context:context()});
  assert.equal(saved.mode,'automatic-success');assert(validSavedSavingThrows({target:saved},['target']));
  const override=createExternalSavingThrow({ability:'wis',dc:14,outcome:'failed-save',context:context(),overrideAutomaticSuccess:true,overrideReason:'The DM rules that this temporary deafness does not block this custom cast.'});
  assert.equal(override.outcome,'failed-save');assert.match(override.notes.join(' '),/override/i);
});

test('automatic success does not consume a next-save or optional bonus effect', async () => {
  const effect={id:'next-save',spell:{consumeOn:'saving-throw-made',saveConsumptionVersion:1},modifiers:[{kind:'saving-throw-die',mode:'bonus',value:4}]};
  const c=context({effects:[effect]});assert(c.consumeEffectIds.includes('next-save'));const roll=resolveSavingThrow({dc:14,context:c,dice:null});
  const result=await prepareSavingThrowConsumption({get(){throw Error('No effect read is needed.');}},{effects:[effect],ability:'wis',actors:new Map(),tokens:new Map(),optionalRoll:roll});
  assert.deepEqual(result.ids,[]);result.write();
});

test('a deafened target takes half psychic damage, spends no reaction and retains a protected automatic save', async () => {
  const f=levelOneReactionMovementMemory();f.read('characters','enemy').combat.conditions=['deafened'];
  const request=f.create();assert(isSpellOutcomeRequest(request));assert(request.capabilities.includes('save-rules-v2'));
  await f.pay(request);await f.apply({decisions:{'target-token':{outcome:'saved'}}});
  assert.equal(f.read('characters','enemy').combat.currentHp,50-Math.max(0,Math.floor(request.damage[0].total/2)-2));
  assert.equal(f.read('tokens','target-token').x,30);assert.equal(f.read('combatTurns','target-token'),undefined);
  assert.equal(f.saved().saveRolls['target-token'].mode,'automatic-success');
  assert.equal(f.saved().results[0].results[0].outcome,'saved');assert.equal((await f.apply()).alreadyApplied,true);
});

test('known deafness cannot be silently overridden to deal full damage and force a reaction', async () => {
  const f=levelOneReactionMovementMemory();f.read('characters','enemy').combat.conditions=['deafened'];
  const request=f.create();await f.pay(request);const before=structuredClone([...f.store]);
  await assert.rejects(f.apply({decisions:{'target-token':f.choice(request)}}),/automatic.*success|automatically succeeds/i);
  assert.deepEqual([...f.store],before);
});

test('automatic-success receipts reject invented dice, bonuses, outcomes, conditions or consumption',()=>{
 const roll=resolveSavingThrow({dc:14,context:context(),dice:null});
 for(const patch of [{dice:[1,20]},{natural:20},{total:20},{outcome:'failed-save'},{automaticSuccessCondition:'paralyzed'},{consumedEffectIds:['resistance']},{optionalBonus:{usedEffectIds:[]}}])assert.equal(validSavedSavingThrows({target:{...roll,...patch}},['target']),false);
 const f=levelOneReactionMovementMemory(),request=f.create();delete request.saveRules;request.capabilities=request.capabilities.filter(cap=>cap!=='save-rules-v2');request.saveRolls={'target-token':roll};assert.equal(isSpellOutcomeRequest(request),false);
});

test('payment cannot drop or substitute the captured automatic-success rule',async()=>{
 for(const mode of ['drop','substitute']){const f=levelOneReactionMovementMemory(),request=f.create();if(mode==='drop'){delete request.saveRules;request.capabilities=request.capabilities.filter(cap=>cap!=='save-rules-v2');}else request.saveRules={version:1,cover:'ignored'};await assert.rejects(f.pay(request));assert.equal(f.read('characters','caster').magic.slotUsage,undefined);}
});

test('an explicit DM exception records its reason before full damage and manually resolved reaction movement',async()=>{
 const f=levelOneReactionMovementMemory();f.read('characters','enemy').combat.conditions=['deafened'];const r=f.create();await f.pay(r);await f.apply({decisions:{'target-token':{outcome:'failed-save',overrideAutomaticSuccess:true,overrideReason:'The DM reviewed the custom exception to this deafness.',forcedMoveAction:'manual',forcedMoveConfirmed:true,forcedMoveReason:'The DM applied the actual safe route and resolved opportunity attacks.'}}});assert.equal(f.saved().saveRolls['target-token'].mode,'external');assert.match(f.saved().saveRolls['target-token'].notes.join(' '),/override of automatic success/i);assert.equal(f.read('combatTurns','target-token').reactionAvailable,false);
});

test('limited-use monster casting preserves both captured save and reaction contracts',()=>{
 const spell=getDefaultSpellById('dissonant-whispers'),actor={id:'mage',spellcasting:{enabled:true,spells:[{id:'whisper-entry',sourceId:'dissonant-whispers',name:'Dissonant Whispers',level:1,usage:'daily',uses:2,usesUsed:0}]}},target={id:'victim',linkedCharacterId:'victim',x:30,y:10,sizeCategory:'medium'},request=createSpellOutcomeRequest({id:'monster-whisper',spell,slot:{level:1,spellSaveDc:13},casterToken:{id:'mage-token',linkedMonsterId:'mage',visibility:'shared',x:10,y:10,sizeCategory:'medium'},tokens:[target],target:{affectedTokens:[target]},castingContext:{worldTime:100},areaMetrics:{width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5},random:()=>.5});assert(isSpellOutcomeRequest(request));const paid=applyConfirmedMonsterSpellCast(actor,{id:'whisper-entry'},spell,{level:1,outcomeRequest:request});assert.equal(paid.spellcasting.spells[0].usesUsed,1);assert.equal(paid.spellcasting.spellOutcomes[0].saveRules.version,2);assert.equal(paid.spellcasting.spellOutcomes[0].forcedMovement.profile.version,3);const dropped=structuredClone(request);delete dropped.saveRules;dropped.capabilities=dropped.capabilities.filter(cap=>cap!=='save-rules-v2');assert.throws(()=>applyConfirmedMonsterSpellCast(actor,{id:'whisper-entry'},spell,{level:1,outcomeRequest:dropped}),/automatic-success rule/);assert.equal(actor.spellcasting.spells[0].usesUsed,0);
});
