import test from 'node:test';
import assert from 'node:assert/strict';
import {levelOneGreaseMemory} from './fixtures/level1-grease.mjs';
import {isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {activeSpellTerrains,getTerrainMovementRules} from '../spells/spellTerrain.js';
import {endSpellTerrain} from '../spells/spellTerrainPersistence.js';
import {queueTerrainSave} from '../spells/spellTerrainSavePersistence.js';
import {recordSavingThrow} from '../combat/savingThrowPersistence.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {groundSaveTargetInside,compactTerrainSaveRows,terrainSaveRows} from '../spells/spellTerrainSaves.js';
import {createIndependentSpellCopy} from '../spells/spellCreator.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {validSpellOutcomeProtocol as oldProtocol} from './fixtures/spell-outcome-protocol-pre-save-ending.mjs';
import {applyConfirmedMonsterSpellCast} from '../combat/monsterSpellcasting.js';
const initialSaved={decisions:{$spell:{terrainReviewed:true,terrainElevation:0},'target-token':{outcome:'saved'}}};
async function setup(){const f=levelOneGreaseMemory();await f.pay();await f.apply(initialSaved);return f;}
const queue=(f,extra={})=>queueTerrainSave({...f.deps,terrainId:'terrain-level1-cast',targetTokenId:'target-token',phase:'enter',reason:'Confirmed first entry this turn with feet touching the greased floor.',requestId:'ground-entry',...extra});
const roll=(f,extra={})=>recordSavingThrow({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'ground-entry',targetId:'target-token',options:{bonus:0},random:()=>0,...extra});
const apply=(f,extra={})=>applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'ground-entry',decisions:{'target-token':{outcome:'failed-save'}},...extra});
test('Grease captures a ten-foot square and one minute of nonconcentration ground, including an initially empty area',()=>{
 const f=levelOneGreaseMemory(),r=f.create();assert(isSpellOutcomeRequest(r));assert.equal(r.terrain.area.shape,'box');assert.equal(r.terrain.area.radiusX,5);assert.equal(r.terrain.area.radiusY,5);assert.equal(r.terrain.durationSeconds,60);assert.equal(r.terrain.concentration,false);assert.equal(r.concentration,false);assert.deepEqual(r.conditions,[{id:'prone',when:'failed-save',duration:'until-removed'}]);assert(isSpellOutcomeRequest(f.create({target:{geometry:f.geometry,affectedTokens:[]}})));
});
test('casting and initial save apply prone with persistent difficult ground without disturbing existing concentration',async()=>{
 const f=levelOneGreaseMemory();f.read('characters','caster').combat.concentration={spellId:'other',startedAtMillis:2};await f.pay();await f.apply();assert.equal(f.read('characters','caster').combat.concentration.spellId,'other');assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);const zone=f.read().spellTerrains[0];assert.equal(zone.concentration,null);assert.equal(zone.expiresAtWorldTime,160);assert([...f.store].some(([key,row])=>key.includes('/effects/')&&row.definitionId==='prone'));
});
test('a successful initial save avoids prone while the difficult ground remains and expires at its original time',async()=>{
 const f=levelOneGreaseMemory();await f.pay();await f.apply({decisions:{$spell:{terrainReviewed:true,terrainElevation:0},'target-token':{outcome:'saved'}}});assert.equal([...f.store].filter(([key])=>key.includes('/effects/')).length,0);assert.equal(activeSpellTerrains(f.read()).length,1);f.read().worldTime=160;assert.equal(activeSpellTerrains(f.read()).length,0);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);
});
test('early area removal records the decision and leaves ordinary prone and unrelated concentration untouched',async()=>{
 const f=levelOneGreaseMemory();await f.pay();await f.apply();f.read('characters','caster').combat.concentration={spellId:'other',startedAtMillis:2};const zone=f.read().spellTerrains[0];await endSpellTerrain({...f.deps,terrainId:zone.id,reason:'The DM ends the original grease area.'});assert.equal(f.read().spellTerrains.length,0);assert.equal(f.read().spellTerrainHistory[0].reason,'The DM ends the original grease area.');assert.equal(f.read('characters','caster').combat.concentration.spellId,'other');assert([...f.store].some(([key,row])=>key.includes('/effects/')&&row.definitionId==='prone'));assert.equal((await endSpellTerrain({...f.deps,terrainId:zone.id,reason:'Replay.'})).alreadyEnded,true);
});
test('a first-entry trigger retains original DC and saves/applies once without another slot or action',async()=>{
 const f=await setup(),before=structuredClone(f.read('combatTurns','caster-token'));assert.equal((await queue(f)).alreadyQueued,false);const request=f.read('characters','caster').combat.spellOutcomes.at(-1);assert(isSpellOutcomeRequest(request));assert.equal(request.save.dc,14);f.read('characters','caster').abilities.scores.int=20;const saved=await roll(f);assert.equal(saved.roll.dc,14);assert.equal(saved.roll.outcome,'failed-save');await apply(f);assert.equal(f.read().spellTerrainSaves[0].status,'applied');assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);assert.deepEqual(f.read('combatTurns','caster-token'),before);assert([...f.store].some(([key,row])=>key.includes('/effects/')&&row.definitionId==='prone'));assert.equal((await apply(f)).alreadyApplied,true);assert.equal((await queue(f,{requestId:'second-click'})).alreadyQueued,true);assert.equal(f.read().spellTerrainSaves.length,1);
});
test('a successful later save creates no prone and end-turn is a separately recorded trigger',async()=>{
 const f=await setup();await queue(f);await roll(f,{random:()=>.99});await apply(f,{decisions:{'target-token':{outcome:'saved'}}});assert.equal([...f.store].filter(([key])=>key.includes('/effects/')).length,0);await assert.rejects(queue(f,{phase:'end',requestId:'wrong-turn'}),/before advancing/);f.nextTurn('target-token');await queue(f,{phase:'end',requestId:'ground-end',reason:'Confirmed the creature ends its turn standing in the original grease.'});await roll(f,{requestId:'ground-end'});await apply(f,{requestId:'ground-end'});assert.deepEqual(f.read().spellTerrainSaves.map(row=>row.phase),['enter','end']);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);
});
test('later turns may trigger another first entry; aliases share the same creature receipt',async()=>{
 const f=await setup();await queue(f);const target=f.read('tokens','target-token');f.store.set('rooms/PROJECTILES/tokens/alias',{...structuredClone(target),id:'alias'});assert.equal((await queue(f,{targetTokenId:'alias',requestId:'alias-entry'})).alreadyQueued,true);f.nextTurn('target-token');await queue(f,{requestId:'next-turn-entry'});assert.equal(f.read().spellTerrainSaves.length,2);
});
test('ground validation respects occupied footprint, elevation, private bodies and known flight',async()=>{
 const f=await setup(),zone=f.read().spellTerrains[0],token={...f.read('tokens','target-token'),id:'target-token'};assert(groundSaveTargetInside(zone,token));assert(groundSaveTargetInside(zone,{...token,x:37,creatureSize:'medium'}));for(const extra of [{x:40},{elevation:5},{visibility:'dm'},{movementMode:'fly'},{flying:true},{spellForm:{id:'other'}},{sizeCategory:'unusual'},{floorId:'other'},{linkedCharacterId:'',linkedMonsterId:''}])assert.equal(groundSaveTargetInside(zone,{...token,...extra}),false);f.read('tokens','target-token').elevation=5;await assert.rejects(queue(f),/original ground area/);assert.equal(f.read().spellTerrainSaves,undefined);
});
test('ending/expiration blocks new triggers and saves but retains a safe recorded dismissal',async()=>{
 for(const ending of ['early','expiry']){const f=await setup();await queue(f);if(ending==='early')await endSpellTerrain({...f.deps,terrainId:f.read().spellTerrains[0].id,reason:'The ground area is dispelled.'});else f.read().worldTime=160;await assert.rejects(roll(f),/ground area has ended/);await assert.rejects(apply(f),/ground area has ended/);await assert.rejects(queue(f),/ended/);await apply(f,{dismiss:true});assert.equal(f.read().spellTerrainSaves[0].status,'dismissed');assert.equal([...f.store].filter(([key])=>key.includes('/effects/')).length,0);}
});
test('an altered or stripped trigger cannot roll/apply but DM can dismiss the altered copy',async()=>{
 for(const alter of [r=>r.save.dc=30,r=>{delete r.terrainTrigger;r.capabilities=[];r.schemaVersion=1;},r=>r.terrainTrigger.version=99]){const f=await setup();await queue(f);alter(f.read('characters','caster').combat.spellOutcomes.at(-1));await assert.rejects(roll(f),/recorded|awaiting|original event/);await assert.rejects(apply(f),/declaration changed/);await apply(f,{dismiss:true});assert.equal(f.read().spellTerrainSaves[0].status,'dismissed');}
});
test('ground triggers reject non-DM, changed scope, replayed turn counters and unrecorded judgment',async()=>{
 const f=await setup();await assert.rejects(queue(f,{userUid:'owner'}),/Only the current/);await assert.rejects(queue(f,{getCurrentScope:()=>({roomCode:'other',userUid:'dm'})}),/account changed/);await assert.rejects(queue(f,{reason:''}),/actual trigger/);f.read().initiativeState.turnCounter=2;await assert.rejects(queue(f),/tracked initiative/);assert.equal(f.read().spellTerrainSaves,undefined);
});
test('receipt compaction retains every current-turn event beyond the small history window',async()=>{
 const f=await setup();await queue(f);const first=f.read().spellTerrainSaves[0],rows=Array.from({length:60},(_,i)=>({...first,id:'entry-'+i,eventKey:'event-'+i,status:'applied'}));const saved=compactTerrainSaveRows(rows,f.read());assert.equal(saved.length,60);assert.equal(terrainSaveRows({spellTerrainSaves:saved}).length,60);f.nextTurn('target-token');assert.equal(compactTerrainSaveRows(rows,f.read()).length,32);
});
test('outside initiative, recorded entries use campaign time and never invent turn endings',async()=>{
 const f=await setup();f.read().initiativeState.combatActive=false;await queue(f);await roll(f);await apply(f);assert.equal(f.read().spellTerrainSaves[0].combatSerial,0);assert.equal((await queue(f,{requestId:'same-time'})).alreadyQueued,true);await assert.rejects(queue(f,{phase:'end',requestId:'not-a-turn'}),/Outside initiative/);f.read().worldTime=106;await queue(f,{requestId:'later-entry'});assert.equal(f.read().spellTerrainSaves.length,2);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);
});
test('saved custom ground profiles retain their semantics and older readers refuse new declarations',async()=>{
 const f=await setup(),copy=createIndependentSpellCopy(f.spell);assert.equal(getSpellBehavior(copy).terrain.version,3);assert.equal(oldProtocol(f.create()),false);await queue(f);assert.equal(oldProtocol(f.read('characters','caster').combat.spellOutcomes.at(-1)),false);for(const change of [s=>s.concentration=true,s=>s.behavior.params.conditions[0].id='paralyzed',s=>s.behavior.params.terrain.version=99]){const bad=structuredClone(copy);change(bad);assert.equal(getSpellBehavior(bad).supported,false);}const old=f.create();delete old.terrain;delete old.capabilities;old.schemaVersion=1;assert(isSpellOutcomeRequest(old));
});
test('Grease movement cost covers only its ground path and does not stack overlapping copies',async()=>{
 const f=await setup(),zone=f.read().spellTerrains[0],command={startPosition:{x:20,y:10,elevation:0},endPosition:{x:40,y:10,elevation:0},measurement:{viewportWidth:1000,viewportHeight:1000,pixelsPerSquare:50,feetPerSquare:5}};const room={...f.read(),spellTerrains:[zone,{...zone,id:'another'}]};assert.equal(getTerrainMovementRules({room,token:{...f.target,elevation:0},command}).costMultiplier,1.5);assert.equal(getTerrainMovementRules({room,token:{...f.target,elevation:0},command,mode:'fly'}).costMultiplier,1);room.worldTime=160;assert.equal(getTerrainMovementRules({room,token:{...f.target,elevation:0},command}).costMultiplier,1);
});
test('upcasting Grease pays the selected higher slot without inventing area or duration scaling',async()=>{
 const f=levelOneGreaseMemory({slotLevel:2});await f.pay();await f.apply(initialSaved);const zone=f.read().spellTerrains[0];assert.equal(zone.slotLevel,2);assert.equal(zone.area.radiusX,5);assert.equal(zone.durationSeconds,60);assert.equal(f.read('characters','caster').magic.slotUsage.normal[2],1);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],undefined);
});
test('monster slot and daily uses retain the same saved ground profile and selected resource',()=>{
 const f=levelOneGreaseMemory();for(const usage of ['slot','daily']){const ref={id:'ground',sourceId:'grease'},actor={id:'mage',spellcasting:{enabled:true,ability:'int',saveDc:14,slotPools:{1:{maximum:2,used:0}},spells:[{...ref,source:'library',name:'Grease',level:1,usage,uses:2}]}},request=f.create({casterToken:{...f.caster,linkedCharacterId:'',linkedMonsterId:'mage'}}),selection={kind:usage==='slot'?'slot':'special',level:1,sourceId:'ground',outcomeRequest:request},paid=applyConfirmedMonsterSpellCast(actor,ref,f.spell,selection);assert.equal(paid.spellcasting.spellOutcomes[0].terrain.version,3);assert.equal(paid.spellcasting.spellOutcomes[0].sourceActorKey,'monsters:mage');assert.equal(paid.spellcasting.spellOutcomes[0].concentration,false);assert.throws(()=>applyConfirmedMonsterSpellCast({...actor,visibility:'dm'},ref,f.spell,selection),/terrain rules/);const bad=structuredClone(request);bad.terrain.conditions[0].id='paralyzed';assert.throws(()=>applyConfirmedMonsterSpellCast(actor,ref,f.spell,{...selection,outcomeRequest:bad}),/terrain rules/);}
});
