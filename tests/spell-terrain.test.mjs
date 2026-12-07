import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {captureSpellTerrain,validSpellTerrainProfile,validSpellTerrainCapture,prepareSpellTerrain,activeSpellTerrains,terrainPathInterval,mergeTerrainIntervals,getTerrainMovementRules,prepareSpellTerrainCastingGuard} from '../spells/spellTerrain.js';
import {createPendingMovement,confirmPendingMovement} from '../combat/movementSystem.js';
import {endSpellTerrain} from '../spells/spellTerrainPersistence.js';
import {applyConfirmedMonsterSpellCast} from '../combat/monsterSpellcasting.js';
import {createIndependentSpellCopy} from '../spells/spellCreator.js';
import {normalizeHomebrewSpell,homebrewSpellToCharacterCopy} from '../spells/spellModel.js';

const profile={version:1,kind:'difficult-ground',duration:'until-end-source-turn',nextTurn:true};
const metrics={width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5,tokenPixels:50};
const geometry={shape:'cylinder',anchor:{x:500,y:500},sizePixels:200,verticalBounds:{minFeet:0,maxFeet:40}};
const caster={id:'caster',linkedCharacterId:'source',x:20,y:50,elevation:0};
const target={id:'target',linkedCharacterId:'victim',x:50,y:50,elevation:0};
const custom=()=>({...getDefaultSpellById('ice-storm'),id:'terrain-copy',behavior:{version:1,presets:['save-damage'],params:{terrain:profile}}});
const make=(extra={})=>createSpellOutcomeRequest({id:'terrain-cast',spell:custom(),slot:{kind:'normal',level:4,spellSaveDc:15},casterToken:caster,tokens:[caster,target],target:{geometry,affectedTokens:[target]},mapId:'map',areaMetrics:metrics,castingContext:{worldTime:100},random:()=>.5,...extra});
const room=()=>({dmUid:'dm',worldTime:100,currentMap:{id:'map'}});
const zone=()=>prepareSpellTerrain(make(),{terrainReviewed:true,terrainElevation:0},room(),'dm');
const measurement={viewportWidth:1000,viewportHeight:1000,pixelsPerSquare:50,feetPerSquare:5};
const command=(start,end)=>({startPosition:{x:start,y:50,elevation:0},endPosition:{x:end,y:50,elevation:0},measurement});
const movement=(extra={})=>getTerrainMovementRules({room:{...room(),spellTerrains:[zone()]},token:{id:'mover',elevation:0},command:command(20,80),...extra});

test('terrain profiles are explicit and incompatible preset combinations remain manual',()=>{
 assert(validSpellTerrainProfile(profile));assert.equal(getSpellBehavior(custom()).supported,true);
 for(const bad of [{...profile,version:2},{...profile,nextTurn:false},{...profile,kind:'mud'}, {...profile,extra:true}]){assert.equal(validSpellTerrainProfile(bad),false);const spell=custom();spell.behavior.params.terrain=bad;assert.equal(getSpellBehavior(spell).supported,false);}
 const spell=custom();spell.behavior.params.riders=[];assert.equal(getSpellBehavior(spell).supported,false);
});

test('captured terrain keeps mixed damage and higher-slot scaling, including an empty creature area',()=>{
 const request=make();assert(isSpellOutcomeRequest(request));assert.equal(request.schemaVersion,4);assert.deepEqual(request.capabilities,['ground-terrain-v1']);assert.deepEqual(request.damage.map(row=>row.formula),['2d8','4d6']);assert.deepEqual(make({slot:{level:5,spellSaveDc:15}}).damage.map(row=>row.formula),['3d8','4d6']);assert.equal(request.terrain.expiresAtWorldTime,106);
 const empty=make({target:{geometry,affectedTokens:[]}});assert(isSpellOutcomeRequest(empty));assert.equal(empty.targets.length,0);
 const object={id:'object',type:'object',x:50,y:50};assert.equal(make({target:{geometry,affectedTokens:[target,object]},tokens:[caster,target,object]}).targets.length,1);
 const paid=applyConfirmedSpellCast({magic:{knownSpellIds:[custom().id],slots:{4:1}},combat:{}},{...custom(),known:true},{kind:'normal',level:4,outcomeRequest:request});assert.equal(paid.magic.slotUsage.normal[4],1);
});

test('saved terrain cannot lose its protocol capability, resource identity, geometry, source or timing',()=>{
 for(const mutate of [r=>r.schemaVersion=1,r=>r.capabilities=[],r=>r.terrain.area.radiusX=-1,r=>r.terrain.expiresAtWorldTime=107,r=>r.terrain.sourceActorKey='characters:someone',r=>r.terrain.extra=true]){const request=make();mutate(request);assert.equal(isSpellOutcomeRequest(request),false);}
 const request=make(),changed=structuredClone(request);changed.terrain.profile.nextTurn=false;assert.throws(()=>applyConfirmedSpellCast({magic:{knownSpellIds:[custom().id],slots:{4:1}},combat:{}},{...custom(),known:true},{kind:'normal',level:4,outcomeRequest:changed}),/terrain rules/);
 const requestWithoutClock=()=>make({castingContext:{worldTime:100,initiative:{combatActive:true,currentCombatantId:'caster',initiativeOrder:[{tokenId:'caster'}]}}});assert.throws(requestWithoutClock,/tracked caster turn/);
 assert.throws(()=>captureSpellTerrain({...request,id:'x'.repeat(180)},profile,request.terrain.area),/saved public caster/);
 for(const mutate of [r=>r.temporaryHp=5,r=>r.conditions=[{id:'paralyzed',when:'failed-save'}],r=>r.modifiers=[{kind:'speed',mode:'override',value:0}],r=>r.rules.allowedCreatureTypes=['humanoid']]){const invalid=make();mutate(invalid);assert.equal(isSpellOutcomeRequest(invalid),false);}
});

test('terrain review and actual campaign time precede any activation; delayed expired terrain stays expired',()=>{
 assert.throws(()=>prepareSpellTerrain(make(),{},room(),'dm'),/Confirm the mapped ground/);assert.throws(()=>prepareSpellTerrain(make(),{terrainReviewed:true,terrainElevation:''},room(),'dm'),/ground elevation/);assert.equal(prepareSpellTerrain(make(),{terrainReviewed:true,terrainElevation:0},{...room(),worldTime:106},'dm'),null);assert.equal(activeSpellTerrains({...room(),worldTime:106,spellTerrains:[zone()]}).length,0);
});

test('source turn anchoring survives current-turn end and expires after the next caster turn, with fresh payment anchoring',()=>{
 const clock={schemaVersion:1,combatSerial:1,revision:1,activeKey:'characters:source',tokens:{'characters:source':{starts:1,ends:0}}},initiative={combatActive:true,currentCombatantId:'caster',turnCounter:1,initiativeOrder:[{tokenId:'caster'},{tokenId:'other'}]},request=make({castingContext:{worldTime:100,initiative,spellTurns:clock}}),current={...room(),spellTurns:clock,initiativeState:initiative};assert.equal(request.terrain.turnExpiry.threshold,2);const z=prepareSpellTerrain(request,{terrainReviewed:true,terrainElevation:0},current,'dm');assert.equal(activeSpellTerrains({...current,worldTime:106,spellTurns:{...clock,tokens:{'characters:source':{starts:1,ends:1}}},spellTerrains:[z]}).length,1);assert.equal(activeSpellTerrains({...current,spellTurns:{...clock,tokens:{'characters:source':{starts:2,ends:2}}},spellTerrains:[z]}).length,0);
 const next={combat:{spellOutcomes:[structuredClone(request)]}},fresh={...current,spellTurns:{...clock,revision:2,tokens:{'characters:source':{starts:2,ends:1}}}};prepareSpellTerrainCastingGuard({combat:{}},next,{sourceActorId:'source',token:caster,room:fresh});assert.equal(next.combat.spellOutcomes[0].terrain.turnExpiry.threshold,3);assert(validSpellTerrainCapture(next.combat.spellOutcomes[0]));assert.throws(()=>prepareSpellTerrainCastingGuard({combat:{}},next,{sourceActorId:'other',token:caster,room:fresh}),/caster, map or floor/);
});

test('analytic path clipping handles ellipses, boxes, tangency, endpoints and merged overlapping terrain',()=>{
 const area=zone().area;assert.deepEqual(terrainPathInterval(area,{x:20,y:50},{x:80,y:50}),[1/6,5/6]);assert.equal(terrainPathInterval(area,{x:20,y:70},{x:80,y:70}),null);assert.equal(terrainPathInterval(area,{x:20,y:80},{x:80,y:80}),null);assert.deepEqual(terrainPathInterval({...area,shape:'box'},{x:20,y:50},{x:80,y:50}),[1/6,5/6]);assert.deepEqual(mergeTerrainIntervals([[.1,.4],[.2,.7],[.8,.9]]),[[.1,.7],[.8,.9]]);
});

test('only the covered part costs extra, overlapping difficult terrain does not stack, and prone cost is additive',()=>{
 const rules=movement();assert(Math.abs(rules.costMultiplier-(1+2/3))<1e-9);const same=zone();same.id='terrain-second';const overlap=movement({room:{...room(),spellTerrains:[zone(),same]}});assert.equal(overlap.costMultiplier,rules.costMultiplier);const prone=movement({baseRules:{costMultiplier:2,costReason:'Crawling'}});assert(Math.abs(prone.costMultiplier-(2+2/3))<1e-9);
 const state={combatActive:true,activeTokenId:'mover',baseSpeed:100,movementRemaining:100,movementSpent:0,movementTurnKey:'turn',lastConfirmedPosition:{x:20,y:50,elevation:0}},preview=createPendingMovement(state,{tokenId:'mover',turnKey:'turn',...command(20,80),...rules});assert.equal(preview.pendingMovement.distanceFeet,60);assert.equal(preview.pendingMovement.costFeet,100);assert.equal(confirmPendingMovement(preview).movementRemaining,0);assert.equal(createPendingMovement(state,{tokenId:'mover',...command(20,80),...prone}).pendingMovement.costFeet,160);
});

test('map, scene, floor and altitude isolate ground terrain; flight bypasses ground while ambiguous traversal asks the DM',()=>{
 assert.equal(movement({room:{...room(),currentMap:{id:'another'},spellTerrains:[zone()]}}).costMultiplier,1);assert.equal(movement({token:{id:'mover',floorId:'other',elevation:0}}).costMultiplier,1);assert.equal(movement({mode:'fly'}).costMultiplier,1);const high=command(20,80);high.startPosition.elevation=10;high.endPosition.elevation=10;assert.equal(movement({token:{elevation:10},command:high}).costMultiplier,1);assert.throws(()=>movement({mode:'swim'}),/Resolve that surface/);assert.throws(()=>movement({token:{elevation:5}}),/elevation changed/);assert.throws(()=>movement({room:{...room(),spellTerrains:[{...zone(),area:{}}]}}),/DM review/);
});

test('ending an area requires the real DM, records the reason and replays without writing another history row',async()=>{
 let value={...room(),spellTerrains:[zone()]},writes=0;const args={db:{},doc:(_,...parts)=>parts.join('/'),runTransaction:async(_,fn)=>fn({get:async()=>({exists:()=>true,data:()=>structuredClone(value)}),update:(_,next)=>{value={...value,...structuredClone(next)};writes++;}}),serverTimestamp:()=>0,roomCode:'ROOM',userUid:'dm',terrainId:zone().id,reason:'Hailstones cleared by the DM.'};await assert.rejects(endSpellTerrain({...args,userUid:'player'}),/Only the current room DM/);assert.equal(writes,0);await assert.rejects(endSpellTerrain({...args,reason:''}),/Record why/);assert.equal((await endSpellTerrain(args)).alreadyEnded,false);assert.equal(value.spellTerrains.length,0);assert.equal(value.spellTerrainHistory[0].reason,args.reason);assert.equal((await endSpellTerrain(args)).alreadyEnded,true);assert.equal(writes,1);
});

test('renamed homebrew and character copies retain the terrain profile and do not rewrite older independent damage spells',()=>{
 const original=getDefaultSpellById('ice-storm'),before=structuredClone(original),saved=normalizeHomebrewSpell({...createIndependentSpellCopy(original),name:'Independent Hail'}),character=homebrewSpellToCharacterCopy(saved,{idFactory:()=> 'independent-hail'});assert.deepEqual(getSpellBehavior(character).terrain,profile);assert.equal(getSpellBehavior(character).supported,true);assert.deepEqual(original,before);const legacy={...original,id:'older-hail',behavior:{version:1,presets:['save-damage'],params:{manualRules:['The DM handles terrain.']}}},previous=structuredClone(legacy);assert.equal(getSpellBehavior(legacy).terrain,null);assert.deepEqual(legacy,previous);
});

test('monster slots and daily uses retain terrain, reject another slot level and keep private automatic casts out of shared results',()=>{
 for(const usage of ['slot','daily']){const spell=custom(),reference={id:'hail-reference',sourceId:spell.id},actor={id:'mage',abilities:{int:18},spellcasting:{enabled:true,ability:'int',saveDc:16,slotPools:{4:{maximum:2,used:0},5:{maximum:1,used:0}},spells:[{...reference,source:'library',name:spell.name,level:4,usage,uses:2}]}},request=make({casterToken:{id:'monster-caster',linkedMonsterId:'mage'}}),selection={kind:usage==='slot'?'slot':'special',level:4,sourceId:reference.id,outcomeRequest:request},before=structuredClone(actor),paid=applyConfirmedMonsterSpellCast(actor,reference,spell,selection);assert.deepEqual(paid.spellcasting.spellOutcomes[0].terrain,request.terrain);assert.equal(paid.spellcasting.slotPools[4].used,usage==='slot'?1:0);assert.equal(paid.spellcasting.spells[0].usesUsed,usage==='daily'?1:0);assert.deepEqual(actor,before);assert.throws(()=>applyConfirmedMonsterSpellCast({...actor,visibility:'dm'},reference,spell,selection),/terrain rules/);assert.throws(()=>applyConfirmedMonsterSpellCast(actor,reference,spell,{...selection,level:5}),/terrain rules/);}
});
