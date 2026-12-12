import {previewSpellTargetRecovery} from '../spells/spellRecoveryResolution.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {createSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {createIndependentSpellCopy} from '../spells/spellCreator.js';
const token={id:'target',linkedMonsterId:'patient',currentHp:5,maxHp:20};
const make=(spell=getDefaultSpellById('mass-heal'))=>{const request=createSpellOutcomeRequest({id:'mass-heal-types',spell,slot:{level:9,spellcastingModifier:4},casterToken:{id:'caster',linkedCharacterId:'cleric'},tokens:[token],target:{affectedTokens:[token]},castingContext:{worldTime:100},random:()=>.5});assert(request,JSON.stringify(getSpellBehavior(spell).errors));return request;};
const amounts=(request,actor,choice={})=>{const context={worldTime:100},decision={healingAllocation:10,...choice,...(request.recovery?{recoveryExpected:previewSpellTargetRecovery(request,'target',actor,token,context,choice).expected}:{})};return getSpellTargetAmounts(request,'target',{target:decision},actor,token,{context});};

test('canonical healing spells carry the creature exclusions stated in their descriptions',()=>{
 for(const id of ['cure-wounds','healing-word','prayer-of-healing','mass-healing-word','mass-cure-wounds','heal','mass-heal'])assert.deepEqual(getSpellBehavior(getDefaultSpellById(id)).rules.healingExcludedCreatureTypes,['undead','construct'],id);
});
for(const creatureType of ['undead','construct'])test('Mass Heal cannot heal or restore conditions on a known '+creatureType,()=>{
 const result=amounts(make(),{creatureType});assert.equal(result.healing,0);assert.deepEqual(result.removesConditions,[]);assert.match(result.notes,/no effect|cannot|excluded|undead|construct/i);
});
test('Mass Heal retains ordinary healing and actual-healed condition restoration for an eligible creature',()=>{
 const result=amounts(make(),{creatureType:'humanoid'});assert.equal(result.healing,10);assert.deepEqual(result.removesConditions,['blinded','deafened']);
});
test('Mass Heal requires an explicit unknown-type decision and retains its selected outcome',()=>{
 const request=make();assert.throws(()=>amounts(request,{}),/creature type/i);
 assert.equal(amounts(request,{}, {targetCreatureType:'humanoid'}).healing,10);
 const excluded=amounts(request,{}, {targetCreatureType:'undead'});assert.equal(excluded.healing,0);assert.deepEqual(excluded.removesConditions,[]);
});
test('Mass Heal cannot override fresh excluded creature facts with an earlier eligible choice',()=>{
 assert.throws(()=>amounts(make(),{creatureType:'construct'},{targetCreatureType:'humanoid'}),/changed|current|creature type/i);
});
test('Mass Heal skip and zero allocation need no irrelevant creature-type fact',()=>{
 for(const choice of [{healingAllocation:0},{outcome:'skip',healingAllocation:10}]){const result=amounts(make(),{},choice);assert.equal(result.healing,0);assert.deepEqual(result.removesConditions,[]);}
});
test('a new independent Mass Heal copy retains the complete shared targeting rule',()=>{
 const spell=createIndependentSpellCopy(getDefaultSpellById('mass-heal'));spell.id='independent-mass-heal';spell.name='Independent Healing Wave';assert.deepEqual(getSpellBehavior(spell).rules.healingExcludedCreatureTypes,['undead','construct']);assert.equal(amounts(make(spell),{creatureType:'undead'}).healing,0);
});
test('an explicit older homebrew pool retains its saved broader creature policy',()=>{
 const spell=structuredClone(getDefaultSpellById('mass-heal'));spell.id='legacy-all-creatures';spell.name='Legacy Universal Healing';spell.behavior={version:1,presets:['healing-pool','restoration'],params:{maxTargets:24,healingPool:{version:1,allocation:'per-target',restoration:'healed-targets'},removesConditions:['blinded','deafened']}};const before=structuredClone(spell);assert.equal(amounts(make(spell),{creatureType:'undead'}).healing,10);assert.deepEqual(spell,before);
});
