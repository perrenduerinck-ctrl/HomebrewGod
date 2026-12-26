import {prepareSpellTerrainCastingGuard} from '../spells/spellTerrain.js';
import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,runTransaction,serverTimestamp,Timestamp,getDocs,collection} from 'firebase/firestore';
import {levelOneGreaseMemory} from './fixtures/level1-grease.mjs';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {mutateActorDocument} from '../combat/actorDocumentMutation.js';
import {prepareSpellRiderTurnCastingGuard} from '../combat/spellRiderTurnCasting.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../combat/actionEconomy.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {recordSavingThrow} from '../combat/savingThrowPersistence.js';
import {queueTerrainSave} from '../spells/spellTerrainSavePersistence.js';
import {endSpellTerrain} from '../spells/spellTerrainPersistence.js';
let env;const ROOM='PROJECTILES';
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);env=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>env?.cleanup());beforeEach(async()=>env.clearFirestore());
const client=(uid='dm')=>env.authenticatedContext(uid).firestore();
const deps=(db=client(),userUid='dm')=>({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid});
const read=async(...path)=>(await getDoc(doc(client(),'rooms',ROOM,...path))).data();
async function seed(){const f=levelOneGreaseMemory();await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,raw]of f.store){const value={...raw};if(path.includes('/characters/')){delete value.id;value.roomCode=ROOM;value.sdkValue=Timestamp.fromMillis(1234);}if(path==='rooms/'+ROOM)value.roomCode=ROOM;await setDoc(doc(db,...path.split('/')),value);}await setDoc(doc(db,'rooms',ROOM,'players','owner'),{uid:'owner',role:'player'});});return f;}
async function ownerPay(f,request=f.create()){
 const db=client('owner');return runTransaction(db,async tx=>{const ref=doc(db,'rooms',ROOM,'characters','caster'),turnRef=doc(db,'rooms',ROOM,'combatTurns','caster-token'),[roomSnap,snap,turnSnap]=await Promise.all([tx.get(doc(db,'rooms',ROOM)),tx.get(ref),tx.get(turnRef)]),room=roomSnap.data(),before=snap.data(),slot=getCharacterSpellSlotOptions({...before,id:'caster'},f.spell).find(row=>row.kind==='normal'&&row.level===1),after=mutateActorDocument(before,{actorId:'caster',context:{room},mutate:actor=>applyConfirmedSpellCast(actor,f.spell,{...slot,outcomeRequest:request},{worldTime:room.worldTime})}),synced=synchronizeActionEconomy(turnSnap.exists()?turnSnap.data():{},room.initiativeState,'caster-token'),paid=applyActionEconomyCommand(hydrateActorSpellTurnState(synced,before.combat?.spellTurnState,synced.turnKey),{type:'spell',resource:'action',spellLevel:1,actorUid:'owner'});after.combat.spellTurnState=toActorSpellTurnState(paid);prepareSpellTerrainCastingGuard(before,after,{sourceActorId:'caster',token:f.caster,room});await prepareSpellRiderTurnCastingGuard(tx,{db,doc,roomCode:ROOM,before,after,sourceActorId:'caster',token:f.caster,room});tx.update(ref,{combat:after.combat,magic:after.magic,revision:before.revision+1,updatedAt:serverTimestamp()});tx.set(turnRef,{...toCombatTurnDocument(paid),updatedAt:serverTimestamp()});});
}
async function cast(){const f=await seed();await ownerPay(f);await applySpellOutcome({...deps(),sourceKind:'characters',sourceActorId:'caster',requestId:'level1-cast',decisions:{$spell:{terrainReviewed:true,terrainElevation:0},'target-token':{outcome:'saved'}},context:{worldTime:100}});return f;}
const queue=(extra={})=>queueTerrainSave({...deps(),terrainId:'terrain-level1-cast',targetTokenId:'target-token',phase:'enter',reason:'DM confirms actual first entry and contact with this floor.',requestId:'ground-entry',...extra});
const roll=(extra={})=>recordSavingThrow({...deps(),sourceKind:'characters',sourceActorId:'caster',requestId:'ground-entry',targetId:'target-token',options:{bonus:0},random:()=>0,...extra});
const apply=(extra={})=>applySpellOutcome({...deps(),sourceKind:'characters',sourceActorId:'caster',requestId:'ground-entry',decisions:{'target-token':{outcome:'failed-save'}},...extra});
test('native Grease owner pays once and concurrent DM trigger/save/result retries preserve one outcome and SDK values',async()=>{
 await cast();const results=await Promise.all([queue(),queue({requestId:'second-tab'})]);assert.equal(results.filter(row=>!row.alreadyQueued).length,1);const id=results[0].requestId;assert.equal(results[1].requestId,id);assert.equal((await read()).spellTerrainSaves.length,1);await Promise.all([roll({requestId:id}),roll({requestId:id})]);const applied=await Promise.all([apply({requestId:id}),apply({requestId:id})]);assert.equal(applied.filter(row=>!row.alreadyApplied).length,1);const caster=await read('characters','caster'),target=await read('characters','enemy');assert.equal(caster.magic.slotUsage.normal[1],1);assert.equal(caster.sdkValue.toMillis(),1234);assert.equal(target.sdkValue.toMillis(),1234);assert.equal((await read('combatTurns','caster-token')).actionsRemaining,0);assert.equal((await read()).spellTerrainSaves[0].status,'applied');const effects=await getDocs(collection(client(),'rooms',ROOM,'effects'));assert.deepEqual(effects.docs.map(d=>d.data().definitionId),['prone']);
});
test('players cannot write protected ground receipts or queue another trigger',async()=>{
 await cast();const db=client('owner');await assertFails(updateDoc(doc(db,'rooms',ROOM),{spellTerrainSaves:[]}));await assert.rejects(queue({...deps(db,'owner')}),/Only the current/);assert.equal((await read()).spellTerrainSaves,undefined);
});
test('removing the new marker and changing the save on an owner-writable actor cannot bypass the protected record',async()=>{
 await cast();await queue();const db=client('owner'),ref=doc(db,'rooms',ROOM,'characters','caster'),before=(await getDoc(ref)).data(),combat=structuredClone(before.combat),request=combat.spellOutcomes.find(row=>row.id==='ground-entry');delete request.terrainTrigger;request.schemaVersion=1;delete request.capabilities;request.save.dc=30;await updateDoc(ref,{combat,revision:before.revision+1,updatedAt:serverTimestamp()});await assert.rejects(roll(),/declaration changed/);await assert.rejects(apply(),/declaration changed/);await apply({dismiss:true});assert.equal((await read()).spellTerrainSaves[0].status,'dismissed');
});
test('native expiry/end blocks new saves; pending records can be dismissed while existing prone remains',async()=>{
 await cast();await queue();await roll();await apply();const room=await read();assert.equal(room.spellTerrainSaves[0].status,'applied');await updateDoc(doc(client(),'rooms',ROOM),{initiativeState:{...room.initiativeState,turnCounter:1},spellTurns:{...room.spellTurns,highWaterTurnCounter:1}});await queue({requestId:'pending-later'});await endSpellTerrain({...deps(),terrainId:'terrain-level1-cast',reason:'Dispel the original ground only.'});await assert.rejects(roll({requestId:'pending-later'}),/ground area has ended/);await apply({requestId:'pending-later',dismiss:true});assert.equal((await read()).spellTerrainSaves.find(r=>r.id==='pending-later').status,'dismissed');assert.equal((await getDocs(collection(client(),'rooms',ROOM,'effects'))).size,1);
});
test('fresh ground payment rejects altered/erased profiles and anchors duration to actual campaign time',async()=>{
 const f=await seed(),request=f.create(),bad=structuredClone(request);delete bad.terrain;bad.capabilities=[];await assert.rejects(ownerPay(f,bad),/terrain rules/);assert.equal((await read('characters','caster')).magic.slotUsage,undefined);await updateDoc(doc(client(),'rooms',ROOM),{worldTime:150});await ownerPay(f,request);const paid=(await read('characters','caster')).combat.spellOutcomes[0];assert.equal(paid.terrain.expiresAtWorldTime,210);assert.equal(paid.castingContext.worldTime,150);assert.equal(request.terrain.expiresAtWorldTime,160);
});
test('outside-combat ground entries have saved campaign-time receipts, ordinary saves and no extra payment',async()=>{
 await cast();const room=await read();await updateDoc(doc(client(),'rooms',ROOM),{initiativeState:{...room.initiativeState,combatActive:false}});await queue();await roll();await apply();assert.equal((await read()).spellTerrainSaves[0].combatSerial,0);assert.equal((await queue({requestId:'duplicate-entry'})).alreadyQueued,true);await assert.rejects(queue({phase:'end',requestId:'no-turn'}),/Outside initiative/);assert.equal((await read('characters','caster')).magic.slotUsage.normal[1],1);
});
