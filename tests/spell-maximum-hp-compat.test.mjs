import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateRuleManualHp} from '../characterCreator/rulesMath.js';
import {rebaseCharacterMaximumHp} from '../spells/spellMaximumHpCharacter.js';
import {grantSpellMaximumHp} from '../spells/spellMaximumHp.js';

for(const manualOverride of [80.5,2000000]){
 test(`legacy manual HP ${manualOverride} retains its existing calculation range without adopting a spell ledger`,()=>{
  const actor={id:'hero',combat:{maxHp:100,currentHp:33.25,temporaryHp:4},unknown:{keep:'original'}};
  const calculated=calculateRuleManualHp({manualOverride});assert.equal(calculated,manualOverride);
  const result=rebaseCharacterMaximumHp(actor,calculated);
  assert.equal(result.needsReview,false);assert.equal(actor.combat.maxHp,manualOverride);assert.equal(actor.combat.currentHp,33.25);assert.equal(actor.combat.temporaryHp,4);assert.equal(actor.combat.spellMaximumHp,undefined);assert.deepEqual(actor.unknown,{keep:'original'});
 });
}

test('spell-adjusted HP still requires supported integer bounds and preserves state when a new base is unsupported',()=>{
 const actor={id:'hero',combat:{maxHp:100,currentHp:40}};
 grantSpellMaximumHp(actor.combat,{id:'effect',castId:'cast',spellId:'aid',sourceActorKey:'characters:caster',kind:'increase',amount:10,startsAtWorldTime:100,expiresAtWorldTime:200,removalTags:['spell-ending']},{ownerKey:'characters:hero',worldTime:100});
 const before=structuredClone(actor);
 for(const base of [80.5,2000000]){assert.equal(rebaseCharacterMaximumHp(actor,base).needsReview,true);assert.deepEqual(actor,before);}
});
