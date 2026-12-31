import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getWeaponHitSpellProfile} from '../spells/spellWeaponHitSpellProfile.js';
import {captureNextHitScope,validNextHitProfile,validNextHitCapture,assertNextHitActive,rollNextHitDamage,validNextHitDamage,normalizeNextHitMetadata} from '../spells/spellNextHitCapture.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
const profile=getWeaponHitSpellProfile(getDefaultSpellById('wrathful-smite'));
const scope=extra=>captureNextHitScope({profile,spellId:'wrathful-smite',castId:'precast-wrathful',sourceActorKey:'characters:caster',sourceTokenId:'caster-token',slotLevel:1,startedAtWorldTime:100,expiresAtWorldTime:160,concentrationStartedAtMillis:1000,saveDc:14,...extra});
const context=extra=>({sourceActorKey:'characters:caster',sourceTokenId:'caster-token',worldTime:100,concentration:{spellId:'wrathful-smite',startedAtMillis:1000},...extra});

test('the actual legacy catalog uses a pre-cast next melee weapon hit, fixed psychic dice and a Wisdom Action check',()=>{
 assert(validNextHitProfile(profile));assert.equal(profile.trigger,'next-melee-weapon-hit');assert.equal(profile.concentration,true);assert.equal(profile.eligibleAttack,'melee-weapon');assert.equal(profile.initialSave.ability,'wis');assert.equal(profile.escape.ability,'wis');assert.equal(profile.escape.skill,null);assert.equal(profile.escape.cost,'action');assert.equal(profile.periodic,null);
 assert.equal(validNextHitProfile(getWeaponHitSpellProfile(getDefaultSpellById('searing-smite'))),false);assert.equal(validNextHitProfile(getWeaponHitSpellProfile(getDefaultSpellById('ensnaring-strike'))),false);
});
test('higher paid slots never increase Wrathful dice and only critical initial dice double',()=>{
 for(const slotLevel of [1,2,3,5,9])for(const hitKind of ['hit','critical']){const cap=scope({slotLevel}),damage=rollNextHitDamage(cap,{hitKind,random:()=>.5});assert.equal(damage.formula,'1d6');assert.equal(damage.total,4);assert.equal(damage.criticalBonus,hitKind==='critical'?4:0);assert(validNextHitDamage(damage,cap,hitKind));}
 const cap=scope();assert.throws(()=>rollNextHitDamage(cap,{hitKind:'miss'}));const changed=rollNextHitDamage(cap,{hitKind:'hit',random:()=>.5});changed.total++;assert.equal(validNextHitDamage(changed,cap,'hit'),false);
});
test('original concentration/deadline survive aliases while distinct physical monster casters remain separate',()=>{
 const cap=scope();assert.equal(assertNextHitActive(cap,context()),cap);assert.equal(assertNextHitActive(cap,context({sourceTokenId:'caster-alias'})),cap);
 for(const change of [{worldTime:99},{worldTime:160},{sourceActorKey:'characters:other'},{concentration:null},{concentration:{spellId:'wrathful-smite',startedAtMillis:1001}},{concentration:{spellId:'bless',startedAtMillis:1000}}])assert.throws(()=>assertNextHitActive(cap,context(change)));
 const monster=scope({sourceActorKey:'monsters:caster'});assertNextHitActive(monster,context({sourceActorKey:'monsters:caster'}));assert.throws(()=>assertNextHitActive(monster,context({sourceActorKey:'monsters:caster',sourceTokenId:'other-copy'})),/physical/);
});
test('captured rules are immutable and malformed metadata stays visibly reviewable through ordinary Effect serialization',()=>{
 const input={...scope(),profile:structuredClone(profile)},copied=captureNextHitScope(input);input.profile.initialDamage.dice='2d6';assert.equal(copied.profile.initialDamage.dice,'1d6');
 const cap=scope(),record=normalizeEffectInstance({id:'armed-wrathful',name:'Wrathful Smite — armed',roomCode:'NEXT-HIT',definitionId:'spell-next-hit-armed',type:'buff',sourceId:'caster-token',targetTokenId:'caster-token',duration:{mode:'world-time',expiresAtWorldTime:160},spell:{id:'wrathful-smite',castId:cap.castId,sourceActorKey:cap.sourceActorKey,targetActorKey:cap.sourceActorKey,nextHitSpell:cap}});assert.deepEqual(normalizeEffectInstance(serializeEffectInstance(record)).spell.nextHitSpell,cap);
 for(const extra of [{saveDc:null},{slotLevel:0},{expiresAtWorldTime:161},{concentrationStartedAtMillis:0},{spellId:'searing-smite'},{profile:{...profile,initialDamage:{...profile.initialDamage,dice:'2d6'}}}])assert.throws(()=>scope(extra));
 const invalid={...cap,saveDc:null};assert.equal(validNextHitCapture(invalid),false);assert.equal(normalizeNextHitMetadata({nextHitSpell:invalid}).nextHitSpellNeedsReview,true);const serialized=serializeEffectInstance(record);serialized.timing.spell.nextHitSpell.saveDc=null;assert.equal(normalizeEffectInstance(serialized).spell.nextHitSpellNeedsReview,true);assert.deepEqual(normalizeNextHitMetadata({}),{});
});
