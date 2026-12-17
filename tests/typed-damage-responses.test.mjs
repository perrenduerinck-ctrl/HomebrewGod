import test from 'node:test';
import assert from 'node:assert/strict';
import {collectDamageResponses} from '../effects/effectModifiers.js';
import {adjustTypedDamageAmount,resolveTypedDamage} from '../combat/damageResponses.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
const ward={id:'weapon-ward',name:'Weapon ward',type:'buff',createdAtMillis:1,modifiers:['bludgeoning','piercing','slashing'].map(damageType=>({kind:'damage-resistance',mode:'set',damageType,attackCategory:'weapon'}))};

for(const category of ['weapon','spell','other'])test('conditional defenses distinguish '+category+' damage',()=>{
 const result=resolveTypedDamage({amount:11,damageType:'slashing',category,effects:[ward]});assert.equal(result.damage,category==='weapon'?5:11);
 assert.equal(resolveTypedDamage({amount:11,damageType:'fire',category,effects:[ward]}).damage,11);
});
test('an unknown source requires a decision instead of guessing whether conditional resistance applies',()=>{
 assert.equal(collectDamageResponses([ward]).requiresSourceReview,true);
 assert.throws(()=>resolveTypedDamage({amount:11,damageType:'slashing',effects:[ward]}),error=>error.code==='damage-source-required');
 assert.throws(()=>collectDamageResponses([ward],{category:'unknown'}),/Choose weapon/);
 assert.equal(collectDamageResponses([]).requiresSourceReview,undefined);
});
test('ordinary resistance, vulnerability, immunity and rounding preserve the existing damage order',()=>{
 assert.equal(adjustTypedDamageAmount({amount:11,damageType:'cold',resistances:['cold','cold'],vulnerabilities:['cold']}).damage,10);
 assert.equal(adjustTypedDamageAmount({amount:11,damageType:'cold',immunities:['all'],vulnerabilities:['cold']}).damage,0);
 assert.equal(adjustTypedDamageAmount({amount:11,damageType:'cold',adjustment:'resistant'}).damage,5);
 assert.equal(resolveTypedDamage({amount:11,damageType:'cold',effects:[{id:'stone',modifiers:[{kind:'damage-resistance',mode:'set',damageType:'all'}]}]}).damage,5);
 assert.throws(()=>adjustTypedDamageAmount({amount:-1,damageType:'cold'}),/Review the damage/);
});
test('the real saved spell result excludes weapon-only defenses even when the spell deals physical damage',()=>{
 const spell=structuredClone(getDefaultSpellById('fire-bolt'));spell.damage[0].damageType='bludgeoning';
 const target={id:'target',linkedCharacterId:'hero'},request=createSpellOutcomeRequest({id:'physical-spell',spell,slot:{kind:'cantrip',level:0},casterToken:{id:'caster',linkedCharacterId:'mage'},tokens:[target],target:{affectedTokens:[target]},random:()=>.5});
 const decisions={target:{outcome:'hit'}},base=getSpellTargetAmounts(request,'target',decisions,{},target).damage;
 assert(base>0);assert.equal(getSpellTargetAmounts(request,'target',decisions,{},target,{effects:[ward]}).damage,base);
 const unconditional={...ward,modifiers:ward.modifiers.map(({attackCategory,...modifier})=>modifier)};
 assert.equal(getSpellTargetAmounts(request,'target',decisions,{},target,{effects:[unconditional]}).damage,Math.floor(base/2));
});
