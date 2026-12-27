import test from 'node:test';
import assert from 'node:assert/strict';
import {LEVEL_ONE_CHARM_PROFILES} from '../data/levelOneCharmProfiles.js';
import {captureCharm,normalizeCharmMetadata,charmLinkedTargets} from '../spells/spellCharmProfile.js';
import {validCharmRequest,assertCharmPayment} from '../spells/spellCharmRequest.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {captureSpellConditionDurations} from '../spells/spellConditionDuration.js';
import {captureLinkedTargets} from '../spells/spellLinkedTargets.js';
const source={id:'caster-token',linkedCharacterId:'caster',x:50,y:50},target={id:'target-token',linkedCharacterId:'target',x:60,y:50},metrics={width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5};
function request(id='charm-person',slotLevel=1){const profile=LEVEL_ONE_CHARM_PROFILES[id];return {schemaVersion:4,spellId:id,sourceActorKey:'characters:caster',sourceTokenId:source.id,sourceCollection:'tokens',concentration:false,save:{ability:'wis',success:'none',dc:14},attack:null,slotLevel,maxTargets:slotLevel,targetLimit:{version:1,maximum:slotLevel},targets:[{tokenId:target.id,characterId:'target',collection:'tokens'}],linkedTargets:captureLinkedTargets({profile:charmLinkedTargets(profile),casterToken:source,targets:[target],primaryTokenId:target.id,metrics,maxTargets:slotLevel}),capabilities:['charm-v1','condition-timing-v1','target-limit-v1','linked-targets-v'+charmLinkedTargets(profile).version],charm:captureCharm(profile),conditions:captureSpellConditionDurations([{id:'charmed',when:'failed-save'}],getDefaultSpellById(id)),rules:{allowedCreatureTypes:[profile.creatureType],...(profile.maximumIntelligence===null?{}:{abilityScoreLimit:{ability:'int',maximum:profile.maximumIntelligence}})},units:[],damage:[],healing:[],modifiers:[],temporaryHp:0};}
for(const id of ['charm-person','animal-friendship'])test(id+' typed capture retains its actual base/upcast bound and full condition duration',()=>{
 for(const level of [1,2,9]){const r=request(id,level);assert(validCharmRequest(r));assert.doesNotThrow(()=>assertCharmPayment(r,id,LEVEL_ONE_CHARM_PROFILES[id],{slotLevel:level}));assert.equal(r.targetLimit.maximum,level);assert.equal(r.charm.profile.durationSeconds,id==='charm-person'?3600:86400);}
});
test('missing, inflated or future capture semantics cannot spend a new canonical charm',()=>{
 const p=LEVEL_ONE_CHARM_PROFILES['charm-person'];for(const mutate of [r=>delete r.charm,r=>delete r.linkedTargets,r=>r.capabilities={},r=>r.charm.version=99,r=>r.charm.profile.durationSeconds=86400,r=>r.targetLimit.maximum=9,r=>r.capabilities=r.capabilities.filter(x=>x!=='charm-v1'),r=>r.conditions=[],r=>r.conditions[0].duration.value=2,r=>r.rules.allowedCreatureTypes=['beast'],r=>r.linkedTargets.profile.allPairsWithinRange=false,r=>r.conditions[0].endsOnDamage=true]){const r=request();mutate(r);assert.throws(()=>assertCharmPayment(r,'charm-person',p,{slotLevel:1}),/charm rules/);}
});
test('renamed canonical copies retain their own profile while mismatched resources, private casting and combined effects reject',()=>{
 const r=request(),profile=structuredClone(r.charm.profile);r.spellId='custom-person-charm';assert.doesNotThrow(()=>assertCharmPayment(r,r.spellId,profile,{slotLevel:1}));assert.throws(()=>assertCharmPayment(r,r.spellId,profile,{slotLevel:2}),/selected resource/);assert.throws(()=>assertCharmPayment(r,r.spellId,profile,{slotLevel:1,visibility:'dm'}),/selected resource/);for(const patch of [{attack:{bonus:7}},{damage:[{total:1}]},{concentration:true},{hitPointPool:{}},{targetFacts:{version:1,requiresHearing:true}},{temporaryHp:2}])assert.equal(validCharmRequest({...r,...patch}),false);
});
test('existing unrelated requests and old paid manual declarations are not reconstructed as new charms',()=>{
 assert(validCharmRequest({spellId:'old-untyped-charm',conditions:[]}));assert.doesNotThrow(()=>assertCharmPayment({spellId:'unrelated'},'unrelated',undefined,{slotLevel:1}));assert.doesNotThrow(()=>assertCharmPayment({kind:'guided',spellId:'old-copy'},'old-copy',undefined));assert.deepEqual(normalizeCharmMetadata({id:'old-spell'}),{});
});
test('effect metadata preserves known rules, marks unfamiliar versions for review and never mutates captures',()=>{
 const original=captureCharm(LEVEL_ONE_CHARM_PROFILES['animal-friendship']),normalized=normalizeCharmMetadata({charm:original});assert.deepEqual(normalized.charm,original);normalized.charm.profile.durationSeconds=1;assert.equal(original.profile.durationSeconds,86400);assert.deepEqual(normalizeCharmMetadata({charm:{...original,version:99}}),{charm:null,charmNeedsReview:true});assert.deepEqual(normalizeCharmMetadata({charm:original,charmNeedsReview:true}),{charm:null,charmNeedsReview:true});
});
