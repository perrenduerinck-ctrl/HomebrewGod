import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {applyConfirmedMonsterSpellCast} from '../combat/monsterSpellcasting.js';
import {prepareSpellTerrain,activeSpellTerrains,getTerrainMovementRules,prepareSpellTerrainCastingGuard,readSpellTerrainContext} from '../spells/spellTerrain.js';
import {endSpellTerrain} from '../spells/spellTerrainPersistence.js';
import {createIndependentSpellCopy} from '../spells/spellCreator.js';

const profile={version:2,kind:'difficult-ground',duration:'spell-duration'};
const spell=()=>({...structuredClone(getDefaultSpellById('entangle')),behavior:{version:1,presets:['condition-on-save'],params:{conditions:[{id:'restrained',when:'failed-save',escapeCheck:'str'}],terrain:profile}}});
const caster={id:'caster',linkedCharacterId:'source',x:20,y:50},target={id:'target',linkedCharacterId:'victim',x:50,y:50};
const metrics={width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5,tokenPixels:50};
const geometry={shape:'cube',anchor:{x:500,y:500},sizePixels:200,verticalBounds:{minFeet:0,maxFeet:20}};
const make=(extra={})=>createSpellOutcomeRequest({id:'persistent-cast',spell:spell(),slot:{kind:'normal',level:1,spellSaveDc:15},casterToken:caster,tokens:[caster,target],target:{geometry,affectedTokens:[target]},areaMetrics:metrics,mapId:'map',castingContext:{worldTime:100},random:()=>.5,...extra});
const concentration={spellId:'entangle',startedAtMillis:1};
const room=()=>({dmUid:'dm',worldTime:100,currentMap:{id:'map'},terrainConcentrationByActor:{'characters:source':concentration}});
const zone=()=>prepareSpellTerrain({...make(),concentrationStartedAtMillis:1},{terrainReviewed:true,terrainElevation:0},room(),'dm');

test('persistent ground preserves initial-save conditions, their escape ability check and the actual spell duration',()=>{
 assert(getSpellBehavior(spell()).supported);const request=make();assert(isSpellOutcomeRequest(request));assert.equal(request.terrain.durationSeconds,60);assert.equal(request.terrain.concentration,true);assert.equal(request.terrain.turnExpiry,null);assert.equal(request.conditions[0].escapeCheck,'str');assert.deepEqual(request.conditions[0].duration,{version:1,value:1,unit:'minutes'});assert.deepEqual(request.capabilities,['condition-timing-v1','ground-terrain-v2']);assert.deepEqual(request.damage,[]);assert(isSpellOutcomeRequest(make({target:{geometry,affectedTokens:[]}})));assert.equal(zone().concentration.startedAtMillis,1);
});
test('terrain profile rejects incompatible, permanent and contradictory durations rather than dropping conditions',()=>{
 for(const change of [s=>s.behavior.presets=['save-damage'],s=>s.duration='Instantaneous',s=>s.concentration=false,s=>s.behavior.params.terrain={...profile,nextTurn:true},s=>s.behavior.params.riders=[],s=>s.behavior.params.conditions[0].when='always']){const value=spell();change(value);assert.equal(getSpellBehavior(value).supported,false);}
 for(const change of [r=>r.capabilities=['ground-terrain-v1'],r=>r.terrain.conditions[0].id='paralyzed',r=>r.conditions=[],r=>r.terrain.durationSeconds=61,r=>r.terrain.concentration=false,r=>r.terrain.turnExpiry={},r=>r.damage=[{formula:'1d6',total:3,type:'fire'}]]){const request=make();change(request);assert.equal(isSpellOutcomeRequest(request),false);}
});
test('character payment binds duration, conditions and slot to the original spell and does not mutate the actor',()=>{
 const original={magic:{knownSpellIds:['entangle'],slots:{1:2}},combat:{}},before=structuredClone(original),request=make(),paid=applyConfirmedSpellCast(original,{...spell(),known:true},{kind:'normal',level:1,outcomeRequest:request});assert.deepEqual(original,before);assert.equal(paid.magic.slotUsage.normal[1],1);assert(paid.combat.concentration.startedAtMillis>0);assert.equal(paid.combat.spellOutcomes[0].concentrationStartedAtMillis,paid.combat.concentration.startedAtMillis);
 for(const change of [s=>{s.duration='Up to 2 minutes';s.targeting.duration.amount=2;},s=>s.behavior.params.conditions[0].escapeCheck='dex']){const changed=spell();change(changed);assert.throws(()=>applyConfirmedSpellCast(original,{...changed,known:true},{kind:'normal',level:1,outcomeRequest:request}),/terrain rules/);}
 assert.throws(()=>applyConfirmedSpellCast(original,{...spell(),known:true},{kind:'normal',level:2,outcomeRequest:request}),/terrain rules/);
});
test('monster slot and limited-use payments retain exact persistent-ground cast identity',()=>{
 for(const usage of ['slot','daily']){const ref={id:'vines',sourceId:'entangle'},actor={id:'mage',spellcasting:{enabled:true,ability:'wis',saveDc:15,slotPools:{1:{maximum:2,used:0}},spells:[{...ref,source:'library',name:'Entangle',level:1,usage,uses:2}]}},request=make({casterToken:{id:'monster-caster',linkedMonsterId:'mage'}}),paid=applyConfirmedMonsterSpellCast(actor,ref,spell(),{kind:usage==='slot'?'slot':'special',level:1,sourceId:'vines',outcomeRequest:request});assert.equal(paid.spellcasting.spellOutcomes[0].terrain.version,2);assert.equal(paid.spellcasting.spellOutcomes[0].concentrationStartedAtMillis,paid.spellcasting.concentration.startedAtMillis);assert.throws(()=>applyConfirmedMonsterSpellCast({...actor,visibility:'dm'},ref,spell(),{kind:'slot',level:1,sourceId:'vines',outcomeRequest:request}),/terrain rules/);}
});
test('fresh payment reanchors campaign time outside initiative while replayed casts keep their paid expiration',()=>{
 for(const timed of [false,true]){const value=timed?spell():getDefaultSpellById('ice-storm'),request=make({spell:value,slot:{level:timed?1:4,spellSaveDc:15}}),after={combat:{spellOutcomes:[structuredClone(request)]}};prepareSpellTerrainCastingGuard({combat:{}},after,{sourceActorId:'source',token:caster,room:{...room(),worldTime:105}});assert.equal(after.combat.spellOutcomes[0].castingContext.worldTime,105);assert.equal(after.combat.spellOutcomes[0].terrain.expiresAtWorldTime,timed?165:111);const before=structuredClone(after);prepareSpellTerrainCastingGuard(before,after,{sourceActorId:'source',token:caster,room:{...room(),worldTime:120}});assert.deepEqual(after,before);}
});
test('concentration end, replacement and timed expiry stop movement costs without requiring DM record cleanup',()=>{
 const z=zone(),command={startPosition:{x:45,y:50,elevation:0},endPosition:{x:55,y:50,elevation:0},measurement:{viewportWidth:1000,viewportHeight:1000,pixelsPerSquare:50,feetPerSquare:5}},base={...room(),spellTerrains:[z]};assert.equal(getTerrainMovementRules({room:base,token:{},command}).costMultiplier,2);
 for(const end of [null,{spellId:'entangle',startedAtMillis:2},{spellId:'blur',startedAtMillis:1}]){const ended={...base,terrainConcentrationByActor:{'characters:source':end}};assert.equal(activeSpellTerrains(ended).length,0);assert.equal(getTerrainMovementRules({room:ended,token:{},command}).costMultiplier,1);assert.equal(base.spellTerrains.length,1);}
 assert.equal(activeSpellTerrains({...base,worldTime:160,terrainConcentrationByActor:{}}).length,0);assert.throws(()=>activeSpellTerrains({...base,terrainConcentrationByActor:{}}),/still being checked/);
});
test('fresh command reads overwrite stale cached concentration and do not query unrelated actors',async()=>{
 const paths=[],fresh=await readSpellTerrainContext({get:async ref=>{paths.push(ref);return {exists:()=>true,data:()=>({combat:{concentration:null},secretNotes:'ignored'})};}},{db:{},doc:(_,...parts)=>parts.join('/'),roomCode:'ROOM',room:{...room(),spellTerrains:[zone()]}});assert.deepEqual(paths,['rooms/ROOM/characters/source']);assert.deepEqual(fresh.terrainConcentrationByActor,{'characters:source':null});assert.equal(activeSpellTerrains(fresh).length,0);
});
test('early ending atomically clears only the matching caster concentration, pending checks and active ground',async()=>{
 const data=new Map([['rooms/ROOM',{...room(),spellTerrains:[zone()]}],['rooms/ROOM/characters/source',{revision:4,combat:{concentration,pendingConcentrationCheck:{dc:10},pendingConcentrationChecks:[{dc:10}],concentrationSaveRequest:{id:'old'}}}]]),writes=[];
 const args={db:{},doc:(_,...parts)=>parts.join('/'),roomCode:'ROOM',userUid:'dm',terrainId:zone().id,reason:'Plants wilt.',serverTimestamp:()=>0,runTransaction:async(_,fn)=>fn({get:async ref=>({exists:()=>data.has(ref),data:()=>structuredClone(data.get(ref))}),update:(ref,patch)=>writes.push([ref,patch])})};
 assert.equal((await endSpellTerrain(args)).endedConcentration,true);assert.equal(writes.length,2);for(const [ref,patch] of writes)data.set(ref,{...data.get(ref),...patch});assert.equal(data.get('rooms/ROOM/characters/source').revision,5);assert.equal(data.get('rooms/ROOM/characters/source').combat.concentration,null);assert.deepEqual(data.get('rooms/ROOM/characters/source').combat.pendingConcentrationChecks,[]);assert.equal(data.get('rooms/ROOM').spellTerrains.length,0);assert.equal(data.get('rooms/ROOM').spellTerrainHistory[0].reason,'Plants wilt.');assert.equal((await endSpellTerrain(args)).alreadyEnded,true);assert.equal(writes.length,2);
 data.set('rooms/ROOM',{...room(),spellTerrains:[zone()]});data.set('rooms/ROOM/characters/source',{revision:8,combat:{concentration:{spellId:'entangle',startedAtMillis:2}}});assert.equal((await endSpellTerrain(args)).alreadyEnded,true);assert.equal(writes.length,2);assert.equal(data.get('rooms/ROOM/characters/source').revision,8);
});
test('renamed copies retain persistent terrain while earlier independent Entangle copies keep their saved declaration',()=>{
 const copy=createIndependentSpellCopy(spell());copy.name='Independent Plants';assert.deepEqual(getSpellBehavior(copy).terrain,profile);const legacy={...spell(),id:'legacy',behavior:{version:1,presets:['condition-on-save'],params:{conditions:[{id:'restrained',when:'failed-save',escapeCheck:'str'}]}}};assert.equal(getSpellBehavior(legacy).terrain,null);
});
