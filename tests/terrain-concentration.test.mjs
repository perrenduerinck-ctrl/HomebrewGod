import test from 'node:test';
import assert from 'node:assert/strict';
import {validTerrainConcentration,terrainConcentrationValue,terrainConcentrationStatus,readTerrainConcentrations,createTerrainConcentrationObserver} from '../spells/terrainConcentration.js';
const binding={actorKey:'monsters:mage',spellId:'entangle',startedAtMillis:1};
const zone=()=>({version:2,sourceActorKey:binding.actorKey,spellId:binding.spellId,concentration:{...binding}});
const snap=(data,{pending=false,fromCache=false}={})=>({exists:()=>data!==null,data:()=>structuredClone(data),metadata:{hasPendingWrites:pending,fromCache}});
const flush=()=>new Promise(resolve=>queueMicrotask(resolve));
function fixture(){
 const subscriptions=[],changes=[],observer=createTerrainConcentrationObserver({db:{},doc:(_,...parts)=>parts.join('/'),onSnapshot:(path,options,next,error)=>{const record={path,options,next,error,stopped:false};subscriptions.push(record);return()=>record.stopped=true;},onChange:()=>changes.push(observer.getState())});
 observer.setContext({roomCode:'ROOM',userUid:'player'});return {observer,subscriptions,changes};
}

test('terrain concentration binds a public actor, spell and exact cast identity',()=>{
 assert(validTerrainConcentration(binding));for(const bad of [{...binding,actorKey:'dmMonsters:mage'},{...binding,actorKey:'monsters:bad/path'},{...binding,startedAtMillis:0},{...binding,extra:true}])assert.equal(validTerrainConcentration(bad),false);
 assert.equal(terrainConcentrationStatus(null),'unbound');assert.equal(terrainConcentrationStatus(binding),'unknown');assert.equal(terrainConcentrationStatus(binding,{[binding.actorKey]:null}),'ended');assert.equal(terrainConcentrationStatus(binding,{[binding.actorKey]:{spellId:'entangle',startedAtMillis:1}}),'active');assert.equal(terrainConcentrationStatus(binding,{[binding.actorKey]:{spellId:'entangle',startedAtMillis:2}}),'ended');
});

test('actor reads return only concentration identity and never caster statistics or private notes',async()=>{
 const actor={name:'Do not copy',privateNotes:'Do not copy',abilities:{int:20},spellcasting:{concentration:{spellId:'entangle',spellName:'Do not copy',startedAtMillis:1}}},reads=[];
 const result=await readTerrainConcentrations({get:async path=>{reads.push(path);return snap(actor);}},{db:{},doc:(_,...parts)=>parts.join('/'),roomCode:'ROOM',zones:[zone(),zone()]});assert.deepEqual(reads,['rooms/ROOM/monsters/mage']);assert.deepEqual(result,{[binding.actorKey]:{spellId:'entangle',startedAtMillis:1}});assert(!JSON.stringify(result).includes('Do not copy'));
 assert.throws(()=>terrainConcentrationValue({combat:{concentration:{spellId:'entangle'}}},'characters'),/DM review/);
});

test('unknown, ended and deleted casters stay distinct and private or mismatched references never cause a read',async()=>{
 let reads=0;const args={db:{},doc:(_,...parts)=>parts.join('/'),roomCode:'ROOM',zones:[zone()]},tx={get:async()=>{reads++;return snap(null);}};assert.deepEqual(await readTerrainConcentrations(tx,args),{[binding.actorKey]:null});assert.equal(reads,1);await assert.rejects(readTerrainConcentrations(tx,{...args,zones:[{...zone(),sourceActorKey:'monsters:other'}]}),/another caster/);await assert.rejects(readTerrainConcentrations(tx,{...args,zones:[{...zone(),concentration:{...binding,actorKey:'dmMonsters:secret'}}]}),/another caster/);assert.equal(reads,1);
});

test('player observer reads only declared public caster documents and waits for server-confirmed concentration changes',async()=>{
 const {observer,subscriptions}=fixture();observer.update([zone()]);assert.equal(subscriptions.length,1);assert.equal(subscriptions[0].path,'rooms/ROOM/monsters/mage');assert.deepEqual(observer.getState().loading,[binding.actorKey]);subscriptions[0].next(snap({spellcasting:{concentration:{spellId:'entangle',startedAtMillis:1}}}));await flush();assert.equal(terrainConcentrationStatus(binding,observer.getSnapshot()),'active');subscriptions[0].next(snap({spellcasting:{concentration:null}},{pending:true}));await flush();assert.equal(terrainConcentrationStatus(binding,observer.getSnapshot()),'active');subscriptions[0].next(snap({spellcasting:{concentration:null}}));await flush();assert.equal(terrainConcentrationStatus(binding,observer.getSnapshot()),'ended');
});

test('replacement concentration does not keep an old terrain area active or alter the new cast',async()=>{
 const {observer,subscriptions}=fixture();observer.update([zone()]);const source={name:'Hidden from this model',spellcasting:{concentration:{spellId:'entangle',startedAtMillis:2},secretStatistic:99}};subscriptions[0].next(snap(source));await flush();assert.equal(terrainConcentrationStatus(binding,observer.getSnapshot()),'ended');assert.deepEqual(observer.getSnapshot(),{[binding.actorKey]:{spellId:'entangle',startedAtMillis:2}});assert.equal(source.spellcasting.concentration.startedAtMillis,2);
});

test('permission errors and malformed metadata require review instead of inventing an ended concentration',async()=>{
 const {observer,subscriptions}=fixture();observer.update([zone()]);subscriptions[0].error(Error('Do not copy a secret failure path'));await flush();assert.equal(terrainConcentrationStatus(binding,observer.getSnapshot()),'unknown');assert.equal(Object.keys(observer.getState().errors).length,1);assert(!JSON.stringify(observer.getState()).includes('secret'));subscriptions[0].next(snap({spellcasting:{concentration:{spellId:'entangle'}}}));await flush();assert.equal(terrainConcentrationStatus(binding,observer.getSnapshot()),'unknown');
});

test('removing an area, exiting a room or changing accounts unsubscribes and ignores late snapshots',async()=>{
 const {observer,subscriptions}=fixture();observer.update([zone()]);const old=subscriptions[0];observer.update([]);assert.equal(old.stopped,true);old.next(snap({spellcasting:{concentration:{spellId:'entangle',startedAtMillis:1}}}));await flush();assert.deepEqual(observer.getSnapshot(),{});observer.update([zone()]);const next=subscriptions[1];observer.setContext({roomCode:'ANOTHER',userUid:'another-player'});assert.equal(next.stopped,true);next.error(Error('Old room'));await flush();assert.deepEqual(observer.getSnapshot(),{});observer.update([zone()]);assert.equal(subscriptions[2].path,'rooms/ANOTHER/monsters/mage');observer.stop();assert.equal(subscriptions[2].stopped,true);
});

test('a cached ended spell cannot settle concentration before server confirmation, and a failed observer can be retried',async()=>{
 const {observer,subscriptions}=fixture();observer.update([zone()]);subscriptions[0].next(snap(null,{fromCache:true}));await flush();assert.equal(terrainConcentrationStatus(binding,observer.getSnapshot()),'unknown');subscriptions[0].error(Error('Offline'));await flush();observer.retry();assert(subscriptions[0].stopped);observer.update([zone()]);assert.equal(subscriptions.length,2);subscriptions[1].next(snap({spellcasting:{concentration:{spellId:'entangle',startedAtMillis:1}}}));await flush();assert.equal(terrainConcentrationStatus(binding,observer.getSnapshot()),'active');assert.deepEqual(observer.getState().errors,{});subscriptions[0].next(snap(null));await flush();assert.equal(terrainConcentrationStatus(binding,observer.getSnapshot()),'active');
});

test('a new room still receives its notification when an old room has a queued callback',async()=>{
 const {observer,subscriptions,changes}=fixture();observer.update([zone()]);subscriptions[0].next(snap(null));observer.setContext({roomCode:'NEW',userUid:'player'});observer.update([zone()]);subscriptions[1].next(snap({spellcasting:{concentration:{spellId:'entangle',startedAtMillis:1}}}));await flush();assert.equal(changes.length,1);assert.equal(terrainConcentrationStatus(binding,changes[0].values),'active');
});
