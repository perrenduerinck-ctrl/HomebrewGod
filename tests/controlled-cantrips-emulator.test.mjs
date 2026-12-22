import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,runTransaction,serverTimestamp,Timestamp,GeoPoint} from 'firebase/firestore';
import {controlledCantripMemory} from './fixtures/controlled-cantrips.mjs';
import {recordControlledCantripAction} from '../spells/controlledCantripPersistence.js';
let env;const ROOM='PROJECTILES';
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);env=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>env?.cleanup());beforeEach(async()=>env.clearFirestore());
const client=(uid='dm')=>env.authenticatedContext(uid).firestore();
const read=async(...path)=>(await getDoc(doc(client(),'rooms',ROOM,...path))).data();
const command=(db,extra={})=>recordControlledCantripAction({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'dm',sourceKind:'characters',sourceActorId:'caster',requestId:'controlled-cast',commandId:'control-one',operation:'control',summary:'Moved the actual hand marker to the nearby table; no magic item or excessive load.',reviewedRules:true,...extra});
for(const id of ['mage-hand','light','dancing-lights'])test(id+' native multiplayer control pays once, preserves data, and rejects player DM impersonation',async()=>{
 const f=controlledCantripMemory(id);await f.pay();await f.activate();if(id==='mage-hand'){f.nextTurn('target-token');f.nextTurn('caster-token');}
 await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,raw]of f.store){const value={...raw};if(path.includes('/characters/')){delete value.id;value.roomCode=ROOM;value.combat={...value.combat,nativeTime:Timestamp.fromMillis(123),nativePoint:new GeoPoint(1,2),nativeRef:doc(db,'rooms',ROOM)};}if(path==='rooms/'+ROOM)value.roomCode=ROOM;await setDoc(doc(db,...path.split('/')),value);}await setDoc(doc(db,'rooms',ROOM,'players','owner'),{uid:'owner',role:'player'});});
 const operation=id==='mage-hand'?'control':id==='light'?'object-update':'move';
 await assert.rejects(command(client('owner'),{operation}));await assert.rejects(command(client('owner'),{operation,userUid:'owner'}));assert.equal((await read()).controlledCantripEvents,undefined);
 const results=await Promise.all([command(client(),{operation}),command(client(),{operation})]);assert.equal(results.filter(row=>!row.alreadyRecorded).length,1);assert.equal((await read()).controlledCantripEvents.length,1);
 const actor=await read('characters','caster');assert.equal(actor.combat.nativeTime.toMillis(),123);assert.equal(actor.combat.nativePoint.latitude,1);assert.equal(actor.combat.nativeRef.path,'rooms/'+ROOM);assert.equal(actor.combat.spellOutcomes[0].guided.status,'active');
 if(id!=='light')await assert.rejects(command(client(),{operation,commandId:'second'}),/action|bonus/i);
 await assert.rejects(command(client(),{operation,summary:'A changed replay must not overwrite the original result.'}),/another choice/);assert.equal((await read()).controlledCantripEvents.length,1);
});
