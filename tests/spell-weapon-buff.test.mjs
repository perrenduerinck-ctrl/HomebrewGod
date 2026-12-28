import test from 'node:test';
import assert from 'node:assert/strict';
import {LEVEL_ONE_WEAPON_BUFF_PROFILES} from '../data/levelOneWeaponBuffProfiles.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {validWeaponBuffProfile,captureWeaponBuff,validWeaponBuffCapture,normalizeWeaponBuffMetadata,rollWeaponBuffHit,validWeaponBuffHitDamage,assertWeaponBuffBinding,validWeaponBuffDefinition} from '../spells/spellWeaponBuff.js';
import {spellDamageComponentTotal} from '../spells/spellDice.js';
import {resolveTypedDamage} from '../combat/damageResponses.js';
const profile=LEVEL_ONE_WEAPON_BUFF_PROFILES['divine-favor'],capture=()=>captureWeaponBuff(profile);
const effect=(key='characters:caster')=>({id:'favor-effect',type:'buff',sourceId:'caster-token',targetTokenId:'caster-token',duration:{mode:'world-time',expiresAtWorldTime:160},spell:{id:'divine-favor',castId:'favor-cast',sourceActorKey:key,targetActorKey:key,concentrationActorKey:key,concentrationStartedAtMillis:1000,weaponBuff:capture()}});
const binding=(key='characters:caster')=>({sourceActorKey:key,sourceTokenId:'caster-token',concentration:{spellId:'divine-favor',startedAtMillis:1000},worldTime:100});
test('weapon-hit profile captures are isolated and unfamiliar or incompatible declarations require review',()=>{
 assert(validWeaponBuffProfile(profile));const saved=capture();saved.profile.damage.dice='1d6';assert.equal(profile.damage.dice,'1d4');assert(validWeaponBuffCapture(saved));
 for(const changed of [{...profile,version:2},{...profile,targeting:'creature'},{...profile,concentration:false},{...profile,critical:'none'},{...profile,damage:{dice:'1d4+99',damageType:'radiant'}},{...profile,damage:{dice:'1d4',damageType:'untyped'}},{...profile,conditions:['frightened']}]){assert(!validWeaponBuffProfile(changed));assert.throws(()=>captureWeaponBuff(changed),/original/);}
 assert.deepEqual(normalizeWeaponBuffMetadata({}),{});assert.deepEqual(normalizeWeaponBuffMetadata({weaponBuff:{version:2,profile}}),{weaponBuff:null,weaponBuffNeedsReview:true});assert.equal(normalizeWeaponBuffMetadata({weaponBuff:capture(),weaponBuffNeedsReview:true}).weaponBuffNeedsReview,true);
});
test('the actual Divine Favor catalog declaration matches a self-only lasting bonus rather than instant attack damage',()=>{
 const spell=getDefaultSpellById('divine-favor');assert(validWeaponBuffDefinition(spell,profile));
 for(const changed of [{...spell,concentration:false},{...spell,castingTime:'1 reaction'},{...spell,effects:[{type:'condition',conditionId:'frightened'}]},{...spell,damage:[...spell.damage,{damageType:'fire',atSlotLevel:{1:'1d4'}}]},{...spell,targeting:{...spell.targeting,save:{ability:'wis'}}},{...spell,damage:[{...spell.damage[0],atSlotLevel:{1:'1d4',2:'2d4'}}]}])assert(!validWeaponBuffDefinition(changed,profile));
});
test('only an actual weapon hit creates bonus damage; misses, spell attacks and cancellation cannot roll it',()=>{
 for(const choices of [{hitKind:'miss',attackCategory:'weapon'},{hitKind:'hit',attackCategory:'spell'},{hitKind:'unresolved',attackCategory:'weapon'},{}])assert.throws(()=>rollWeaponBuffHit(capture(),{...choices,random:()=>{throw Error('No dice should be rolled');}}),/actual weapon hit/);
 const normal=rollWeaponBuffHit(capture(),{hitKind:'hit',attackCategory:'weapon',random:()=>.99});assert.equal(normal.total,4);assert.equal(normal.criticalBonus,0);assert.equal(normal.criticalRoll.formula,'0');assert(validWeaponBuffHitDamage(normal,capture(),'hit'));
});
test('critical bonus dice are captured once and radiant defenses remain separate from the weapon packet',()=>{
 const values=[.24,.99],packet=rollWeaponBuffHit(capture(),{hitKind:'critical',attackCategory:'weapon',random:()=>values.shift()});assert.deepEqual(packet.rolls,[1]);assert.deepEqual(packet.criticalRoll.rolls,[4]);assert(validWeaponBuffHitDamage(packet,capture(),'critical'));assert.equal(spellDamageComponentTotal(packet,{critical:true}),5);
 assert.equal(resolveTypedDamage({amount:5,damageType:'radiant',category:'spell',resistances:['radiant']}).damage,2);assert.equal(resolveTypedDamage({amount:5,damageType:'radiant',category:'spell',immunities:['radiant']}).damage,0);assert.equal(resolveTypedDamage({amount:5,damageType:'radiant',category:'spell',resistances:['slashing']}).damage,5);
 for(const changed of [{...packet,criticalBonus:99},{...packet,damageType:'fire'},{...packet,formula:'2d4'},{...packet,rolls:[5]},{...packet,criticalRoll:{...packet.criticalRoll,total:99}}])assert(!validWeaponBuffHitDamage(changed,capture(),'critical'));
 assert(!validWeaponBuffHitDamage(packet,capture(),'hit'));assert.equal(profile.damage.dice,'1d4');
});
test('a character alias can use its own buff, while another actor or physical monster copy cannot borrow it',()=>{
 assert.deepEqual(assertWeaponBuffBinding(effect(),{...binding(),sourceTokenId:'character-alias'}),capture());assert.throws(()=>assertWeaponBuffBinding(effect(),binding('characters:another')),/casting creature/);
 const monster=effect('monsters:template');assert.deepEqual(assertWeaponBuffBinding(monster,binding('monsters:template')),capture());assert.throws(()=>assertWeaponBuffBinding(monster,{...binding('monsters:template'),sourceTokenId:'another-body'}),/physical/);
 const transferred=effect();transferred.spell.targetActorKey='characters:another';assert.throws(()=>assertWeaponBuffBinding(transferred,binding()),/self-only/);
});
test('original concentration and campaign-time bounds stop expired, premature or replacement buffs without rewriting the saved effect',()=>{
 const original=effect(),before=structuredClone(original);assert.doesNotThrow(()=>assertWeaponBuffBinding(original,{...binding(),worldTime:159}));
 for(const worldTime of [99,160,NaN,undefined])assert.throws(()=>assertWeaponBuffBinding(original,{...binding(),worldTime}),/duration/);
 for(const concentration of [null,{spellId:'bless',startedAtMillis:1000},{spellId:'divine-favor',startedAtMillis:1001}])assert.throws(()=>assertWeaponBuffBinding(original,{...binding(),concentration}),/concentration/);
 const unknown=effect();unknown.spell.weaponBuff.profile.version=2;assert.throws(()=>assertWeaponBuffBinding(unknown,binding()),/self-only/);assert.deepEqual(original,before);
});
