import {isSpellOutcomeRequest,createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {validSpellOutcomeProtocol as previousProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {levelOneMemory} from './fixtures/level1-playability.mjs';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {getEffectExpirationReason} from '../effects/effectDuration.js';
import {calculateEffectModifiers} from '../effects/effectModifiers.js';
import {getSavingThrowContext,resolveSavingThrow} from '../combat/savingThrows.js';
import {getAttackRollContext,resolveAttackRoll} from '../combat/attackRolls.js';
import {createRollDiceRecorder} from '../combat/rollDiceModifiers.js';
import {temporaryHpPoolFacts,absorbTemporaryHp} from '../spells/spellTemporaryHp.js';
const effects=f=>[...f.store].filter(([path])=>path.startsWith('rooms/PROJECTILES/effects/')).map(([path,value])=>normalizeEffectInstance({...value,id:path.split('/').at(-1)}));
const apply=(f,extra={})=>applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'level1-cast',context:{worldTime:100,initiative:f.read().initiativeState,spellTurns:f.read().spellTurns},...extra});
for(const id of ['bless','bane'])test(id+' changes actual attack/save dice, same-spell copies do not stack, and concentration/expiry end the bonus',async()=>{
 const f=levelOneMemory(id);await f.pay();await apply(f,{decisions:{'target-token':{outcome:id==='bane'?'failed-save':'automatic'}}});const effect=effects(f)[0];assert(effect);const duplicate=normalizeEffectInstance({...effect,id:'another-'+id,createdAtMillis:effect.createdAtMillis+1}),active=[effect,duplicate],attack=getAttackRollContext({attackerEffects:active}),dice=createRollDiceRecorder(()=>.5);assert.equal(attack.bonusDice.length,1);const rolled=resolveAttackRoll({context:attack,dice:[10,4],bonus:5,extraDice:dice(attack.bonusDice)});assert.equal(rolled.total,id==='bless'?18:12);
 const save=getSavingThrowContext({ability:'wis',bonus:5,effects:active});assert.equal(save.bonusDice.length,1);assert.equal(resolveSavingThrow({context:save,dc:14,dice:[10,4],extraDice:dice(save.bonusDice)}).total,id==='bless'?18:12);
 const source=f.read('characters','caster').combat,ctx={worldTime:100,concentrationByActor:{'characters:caster':source.concentration}};assert.equal(getEffectExpirationReason(effect,ctx),'');assert.equal(getEffectExpirationReason(effect,{...ctx,worldTime:160}),'world-time-expired');assert.equal(getEffectExpirationReason(effect,{...ctx,concentrationByActor:{'characters:caster':{spellId:'other',startedAtMillis:1}}}),'concentration-ended');
});
test('Bane successful saves do not leave a penalty and level-two Bless/Bane bind their four-target limit',async()=>{
 const f=levelOneMemory('bane');await f.pay();await apply(f,{decisions:{'target-token':{outcome:'saved'}}});assert.equal(effects(f).length,0);
 for(const id of ['bless','bane']){const a=levelOneMemory(id,{slotLevel:2}),targets=Array.from({length:5},(_,i)=>({...a.target,id:'target-'+i,linkedCharacterId:'creature-'+i}));assert.doesNotThrow(()=>a.create({tokens:targets,target:{affectedTokens:targets.slice(0,4)}}));assert.throws(()=>a.create({tokens:targets,target:{affectedTokens:targets}}),/4|target/i);}
});
test('Shield of Faith and Longstrider affect ordinary AC/speed and keep their actual concentration/duration rules',async()=>{
 for(const id of ['shield-of-faith','longstrider']){const f=levelOneMemory(id);await f.pay();await apply(f);const effect=effects(f)[0],actual=calculateEffectModifiers({base:{ac:13,speed:30},effects:[effect]});assert.equal(id==='shield-of-faith'?actual.ac:actual.speed,id==='shield-of-faith'?15:40);assert.equal(Boolean(f.read('characters','caster').combat.concentration),id==='shield-of-faith');assert.equal(getEffectExpirationReason(effect,{worldTime:100}),'');assert.equal(getEffectExpirationReason(effect,{worldTime:id==='longstrider'?3700:700}),'world-time-expired');}
});
test('False Life binds its actual caster before payment, supports upcasting and keeps spell-owned temporary HP until expiry',async()=>{
 const f=levelOneMemory('false-life',{slotLevel:2});assert.throws(()=>f.create(),/self-only/);const request=f.create({target:{affectedTokens:[f.caster]}});assert.equal(request.selfOnlyVersion,1);assert.equal(request.temporaryHp,12);await f.pay(request);const source=f.read('characters','caster').combat;await apply(f,{decisions:{'caster-token':{temporaryHpExpected:temporaryHpPoolFacts(source,{worldTime:100}).facts}}});const after=f.read('characters','caster').combat;assert.equal(after.temporaryHp,12);assert.equal(after.temporaryHpGrant.castId,'level1-cast');assert.equal(f.read('characters','caster').magic.slotUsage.normal[2],1);absorbTemporaryHp(after,5,{worldTime:100});assert.equal(after.temporaryHp,7);absorbTemporaryHp(after,0,{worldTime:3700});assert.equal(after.temporaryHp,0);
});
test('False Life replacement never stacks with another temporary-HP pool or erases an unrelated concentration',async()=>{
 const f=levelOneMemory('false-life');f.read('characters','caster').combat.temporaryHp=20;f.read('characters','caster').combat.concentration={spellId:'bless',startedAtMillis:123};await f.pay(f.create({target:{affectedTokens:[f.caster]}}));const source=f.read('characters','caster').combat,facts=()=>temporaryHpPoolFacts(source,{worldTime:100}).facts;await assert.rejects(apply(f,{decisions:{'caster-token':{temporaryHpExpected:facts()}}}),/keep.*replace/);await apply(f,{decisions:{'caster-token':{temporaryHpChoice:'keep',temporaryHpExpected:facts()}}});assert.equal(f.read('characters','caster').combat.temporaryHp,20);assert.equal(f.read('characters','caster').combat.concentration.spellId,'bless');
});

test('new self-only temporary-HP packets reject older clients and another monster body while old paid pools remain readable',()=>{
 const f=levelOneMemory('false-life'),request=f.create({target:{affectedTokens:[f.caster]}});assert.equal(request.schemaVersion,2);assert.equal(previousProtocol(request),false);assert.equal(isSpellOutcomeRequest(request),true);const old=structuredClone(request);delete old.selfOnlyVersion;delete old.capabilities;assert.equal(isSpellOutcomeRequest(old),true);
 const caster={id:'monster-one',linkedMonsterId:'same-template',visibility:'shared'},other={id:'monster-two',linkedMonsterId:'same-template',visibility:'shared'},make=target=>createSpellOutcomeRequest({id:'monster-false-life',spell:getDefaultSpellById('false-life'),slot:{level:1},casterToken:caster,tokens:[caster,other],target:{affectedTokens:[target]},castingContext:{worldTime:100},random:()=>.5});const own=make(caster);assert.equal(own.capabilities.length,2);assert(isSpellOutcomeRequest(own));assert.equal(previousProtocol(own),false);assert.throws(()=>make(other),/self-only/);
});
