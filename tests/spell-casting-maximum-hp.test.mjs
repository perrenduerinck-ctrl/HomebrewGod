import test from 'node:test';
import assert from 'node:assert/strict';
import {grantSpellMaximumHp} from '../spells/spellMaximumHp.js';
import {settleSpellcastingMaximumHp} from '../spells/spellCastingMaximumHp.js';
const copy=value=>structuredClone(value);
function fixture(kind='increase'){
 const actor={id:'hero',combat:{currentHp:40,maxHp:100,temporaryHp:7,concentration:{spellId:'bless'},spellOutcomes:[{id:'new-paid-cast',status:'pending'}]}};
 grantSpellMaximumHp(actor.combat,{id:'effect',castId:'older-cast',spellId:'adjustment',sourceActorKey:'characters:other',kind,amount:20,startsAtWorldTime:100,expiresAtWorldTime:200,removalTags:['spell-ending']},{ownerKey:'characters:hero',worldTime:100});
 return {actor,token:{id:'body',linkedCharacterId:'hero',currentHp:40,maxHp:actor.combat.maxHp}};
}
const options={actorId:'hero',worldTime:200};
test('casting settles expired maximum HP without inventing healing or concentration damage',()=>{
 const {actor,token}=fixture();actor.combat.currentHp=115;const pending=actor.combat.spellOutcomes[0],concentration=actor.combat.concentration;
 const result=settleSpellcastingMaximumHp(actor,token,options);assert(result.changed);assert.equal(actor.combat.currentHp,100);assert.equal(actor.combat.maxHp,100);assert.equal(actor.combat.temporaryHp,7);assert.equal(actor.combat.spellOutcomes[0],pending);assert.equal(actor.combat.concentration,concentration);assert.equal(actor.combat.pendingConcentrationCheck,undefined);assert.equal(token.maxHp,120);
});
test('an expired reduction restores the cap without healing wounds',()=>{const {actor,token}=fixture('reduction');settleSpellcastingMaximumHp(actor,token,options);assert.equal(actor.combat.maxHp,100);assert.equal(actor.combat.currentHp,40);});
test('an active adjustment remains active through payment',()=>{const {actor,token}=fixture(),before=copy(actor);assert.equal(settleSpellcastingMaximumHp(actor,token,{...options,worldTime:199}).changed,false);assert.deepEqual(actor,before);});
for(const worldTime of [undefined,null,'200',99,Infinity])test('casting rejects unsupported tracked time '+String(worldTime)+' without partial HP changes',()=>{const {actor,token}=fixture(),before=copy(actor);assert.throws(()=>settleSpellcastingMaximumHp(actor,token,{...options,worldTime}));assert.deepEqual(actor,before);});
for(const change of [v=>v.token.linkedCharacterId='other',v=>v.token.linkedMonsterId='monster',v=>v.actor.id='other'])test('a changed caster body or document identity cannot settle another pool '+change.toString(),()=>{const v=fixture();change(v);const before=copy(v);assert.throws(()=>settleSpellcastingMaximumHp(v.actor,v.token,options));assert.deepEqual(v,before);});
for(const patch of [{visibility:'dm'},{spellForm:{id:'beast'}}])test('existing private/form casts retain their manual HP path '+JSON.stringify(patch),()=>{const {actor,token}=fixture();Object.assign(token,patch);const before=copy(actor);assert.equal(settleSpellcastingMaximumHp(actor,token,options).changed,false);assert.deepEqual(actor,before);});
test('unadjusted legacy HP and clocks are unaffected',()=>{const actor={combat:{currentHp:12.5,maxHp:25.5}},before=copy(actor);assert.deepEqual(settleSpellcastingMaximumHp(actor,{},{actorId:'hero'}),{changed:false});assert.deepEqual(actor,before);});
test('monster casting settles only its physical pool and preserves the library and another body',()=>{
 const actor={id:'priest',spellcasting:{currentHp:999,maxHp:999}},token={id:'priest-one',linkedMonsterId:'priest',currentHp:115,maxHp:100,hp:{current:115,maximum:100,note:'keep'},temporaryHp:9};token.currentHp=100;token.hp.current=100;
 grantSpellMaximumHp(token,{id:'bonus',castId:'grant',spellId:'adjustment',sourceActorKey:'characters:hero',kind:'increase',amount:20,startsAtWorldTime:100,expiresAtWorldTime:200,removalTags:[]},{ownerKey:'tokens:priest-one',bodyKey:'monsters:priest',worldTime:100});token.currentHp=115;token.hp={...token.hp,current:115,maximum:120};const before=copy(actor),other=copy(token);
 const result=settleSpellcastingMaximumHp(actor,token,{actorKind:'monsters',actorId:'priest',worldTime:200});assert.equal(result.tokenPatch.currentHp,100);assert.equal(token.maxHp,100);assert.equal(token.hp.note,'keep');assert.equal(token.temporaryHp,9);assert.equal(other.currentHp,115);assert.deepEqual(actor,before);
});
