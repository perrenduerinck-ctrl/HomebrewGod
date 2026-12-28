import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {LEVEL_ONE_MOBILITY_PROFILES} from '../data/levelOneMobilityProfiles.js';
import {validMobilityProfile,validMobilityDefinition,captureMobility,validMobilityCapture,normalizeMobilityMetadata,readJumpMobility,scaleJumpDistances} from '../spells/spellMobilityProfile.js';
const effect=(extra={})=>({id:'jump-effect',type:'buff',sourceId:'caster',targetTokenId:'target',duration:{mode:'world-time',expiresAtWorldTime:160},spell:{id:'jump',castId:'jump-cast',sourceActorKey:'characters:caster',targetActorKey:'characters:target',mobility:captureMobility(LEVEL_ONE_MOBILITY_PROFILES.jump)},...extra});
const context={targetActorKey:'characters:target',tokenId:'target',worldTime:100};

test('both existing Level1 movement catalog definitions match their immutable profiles',()=>{
 for(const [id,profile] of Object.entries(LEVEL_ONE_MOBILITY_PROFILES)){assert(validMobilityProfile(profile));assert(validMobilityDefinition(getDefaultSpellById(id),profile));assert(Object.isFrozen(profile));const capture=captureMobility(profile);assert(validMobilityCapture(JSON.parse(JSON.stringify(capture))));assert.notEqual(capture.profile,profile);}
});

test('movement profiles reject unknown versions, invented scales and incompatible combined outcomes',()=>{
 const profile=LEVEL_ONE_MOBILITY_PROFILES.jump;
 for(const value of [null,{...profile,version:2},{...profile,multiplier:0},{...profile,multiplier:2.5},{...profile,concentration:true},{...profile,targeting:'self'},{...profile,extra:true}])assert.equal(validMobilityProfile(value),false);
 for(const patch of [{castingTime:'1 bonus action'},{range:'30 feet'},{duration:'2 minutes'},{concentration:true},{damage:[{dice:'1d4'}]},{healing:[{dice:'1d4'}]},{temporaryHpBySlotLevel:{1:'5'}},{effects:[{type:'condition',condition:'prone'}]}])assert.equal(validMobilityDefinition({...getDefaultSpellById('jump'),...patch},profile),false);
 assert.deepEqual(normalizeMobilityMetadata({mobility:{version:9}}),{mobilityNeedsReview:true});assert.deepEqual(normalizeMobilityMetadata({}),{});
});

test('jumping effect is active only during its original duration and copies never multiply one another',()=>{
 const first=effect(),second=effect({id:'other-jump'}),active=readJumpMobility([first,second],context);assert.equal(active.multiplier,3);assert.deepEqual(active.effectIds,['jump-effect','other-jump']);assert.equal(readJumpMobility([first],{...context,worldTime:159.9}).multiplier,3);assert.equal(readJumpMobility([first],{...context,worldTime:160}).multiplier,1);assert.equal(readJumpMobility([first],{...context,worldTime:99}).needsReview,true);
});

test('character aliases share jump distance while separate physical monster bodies do not',()=>{
 assert.equal(readJumpMobility([effect()],{...context,tokenId:'character-alias'}).multiplier,3);const monster=effect();monster.spell.targetActorKey='monsters:beast';assert.equal(readJumpMobility([monster],{...context,targetActorKey:'monsters:beast'}).multiplier,3);assert.equal(readJumpMobility([monster],{...context,targetActorKey:'monsters:beast',tokenId:'different-body'}).multiplier,1);assert.equal(readJumpMobility([effect()],{...context,targetActorKey:'characters:other'}).multiplier,1);
});

test('unknown clocks, saved versions and bindings require review rather than granting an unbounded jump',()=>{
 for(const worldTime of [undefined,null,NaN,Infinity,'100'])assert.equal(readJumpMobility([effect()],{...context,worldTime}).needsReview,true);
 for(const change of [e=>e.spell.mobility.version=9,e=>e.spell.castId='',e=>e.duration.expiresAtWorldTime=undefined,e=>e.spell.sourceActorKey='../other',e=>e.spell.mobilityNeedsReview=true]){const invalid=effect();change(invalid);assert.equal(readJumpMobility([invalid],context).needsReview,true);}
});

test('jump multiplier affects each actual distance without granting speed, movement or another action',()=>{
 const base={strength:11,runningLong:11,standingLong:5.5,runningHigh:3,standingHigh:1.5},result=scaleJumpDistances(base,{needsReview:false,multiplier:3});assert.deepEqual(result,{strength:11,runningLong:33,standingLong:16.5,runningHigh:9,standingHigh:4.5,multiplier:3});assert.equal(result.speed,undefined);assert.equal(result.movementRemaining,undefined);assert.equal(base.runningLong,11);assert.throws(()=>scaleJumpDistances(base,{needsReview:true,reason:'Unknown clock'}),/Unknown clock/);
});
