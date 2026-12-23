import test from 'node:test';
import assert from 'node:assert/strict';
import {levelOneMemory} from './fixtures/level1-playability.mjs';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {recordAttackRoll} from '../combat/attackRollPersistence.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {getEffectExpirationReason} from '../effects/effectDuration.js';
import {getCombatActionBlockReason} from '../effects/combatRules.js';
import {getAttackRollContext} from '../combat/attackRolls.js';
const effects=f=>[...f.store].filter(([path])=>path.startsWith('rooms/PROJECTILES/effects/')).map(([path,value])=>normalizeEffectInstance({...value,id:path.split('/').at(-1)}));
const context=f=>({worldTime:f.read().worldTime,initiative:f.read().initiativeState,spellTurns:f.read().spellTurns});
const apply=(f,decision)=>applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'level1-cast',context:context(f),decisions:{'target-token':{outcome:decision}}});
const roll=(f,requestId,random=()=>.5)=>recordAttackRoll({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId,unitId:'target-token',options:{armorClass:10,nearbyThreat:false},random});
test('Guiding Bolt grants one next incoming attack advantage, consumes on a miss and retains original next-turn expiry',async()=>{
 const f=levelOneMemory('guiding-bolt');f.read('characters','enemy').combat.currentHp=100;f.read('characters','enemy').combat.maxHp=100;await f.pay();await roll(f,'level1-cast');await apply(f,'hit');const effect=effects(f)[0];assert.equal(effect.spell.consumeOn,'attack-against-target');assert.equal(getEffectExpirationReason(effect,context(f)),'');
 f.nextTurn('target-token');assert.equal(getEffectExpirationReason(effect,context(f)),'');f.nextTurn('caster-token');assert.equal(getEffectExpirationReason(effect,context(f)),'');
 await f.pay(f.create({id:'second-bolt'}));const second=await roll(f,'second-bolt',()=>0);assert.equal(second.roll.mode,'advantage');assert.equal(second.roll.outcome,'miss');assert.equal(effects(f).length,0);assert.equal(f.read('characters','enemy').combat.effectConditions[effect.id],undefined);
 const quiet=levelOneMemory('guiding-bolt');await quiet.pay();await apply(quiet,'hit');const remaining=effects(quiet)[0];quiet.nextTurn('target-token');quiet.nextTurn('caster-token');assert.equal(getEffectExpirationReason(remaining,context(quiet)),'');quiet.nextTurn('target-token');assert.equal(getEffectExpirationReason(remaining,context(quiet)),'turn-duration-expired');
});
test('Arms of Hadar failed saves deny reactions until that target starts; successful saves only take half damage',async()=>{
 const f=levelOneMemory('arms-of-hadar');await f.pay();await apply(f,'failed-save');const effect=effects(f)[0],victim=f.read('characters','enemy');assert.match(getCombatActionBlockReason({actor:victim,token:f.target,effects:[effect],resource:'reaction'}),/prevents reactions/);assert.equal(getEffectExpirationReason(effect,context(f)),'');f.nextTurn('target-token');assert.equal(getEffectExpirationReason(effect,context(f)),'turn-duration-expired');
 const success=levelOneMemory('arms-of-hadar');await success.pay();const amount=success.read('characters','caster').combat.spellOutcomes[0].damage[0].total;await apply(success,'saved');assert.equal(effects(success).length,0);assert.equal(success.read('characters','enemy').combat.currentHp,10-Math.max(0,Math.floor(amount/2)-2));
});
test('Ray of Sickness follows the catalog poison-on-hit rule, poison immunity and end of next caster turn',async()=>{
 const f=levelOneMemory('ray-of-sickness');await f.pay();await roll(f,'level1-cast');await apply(f,'hit');const poison=effects(f)[0];assert.equal(poison.definitionId,'poisoned');const attack=getAttackRollContext({attacker:f.read('characters','enemy'),attackerToken:f.target,attackerEffects:[poison]});assert.equal(attack.rollMode,'disadvantage');
 f.nextTurn('target-token');f.nextTurn('caster-token');assert.equal(getEffectExpirationReason(poison,context(f)),'');f.nextTurn('target-token');assert.equal(getEffectExpirationReason(poison,context(f)),'turn-duration-expired');
 const immune=levelOneMemory('ray-of-sickness');immune.read('characters','enemy').conditionImmunities=['poisoned'];await immune.pay();await apply(immune,'hit');assert.equal(effects(immune).length,0);
 const miss=levelOneMemory('ray-of-sickness');await miss.pay();await apply(miss,'miss');assert.equal(effects(miss).length,0);assert.equal(miss.read('characters','enemy').combat.currentHp,10);
});
