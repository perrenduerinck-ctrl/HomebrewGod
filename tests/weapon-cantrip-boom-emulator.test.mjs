import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,runTransaction,serverTimestamp,Timestamp,GeoPoint,Bytes} from 'firebase/firestore';
import {weaponCantripMemory} from './fixtures/weapon-cantrips.mjs';
import {mutateActorDocument} from '../combat/actorDocumentMutation.js';
import {applyConfirmedSpellCast,getCharacterSpellSlotOptions} from '../combat/characterCombatCommands.js';
import {createWeaponCantripRequest,weaponCantripItemSignature,prepareWeaponCantripCastingGuard} from '../spells/weaponCantrips.js';
import {recordAttackRoll} from '../combat/attackRollPersistence.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../combat/actionEconomy.js';
import {commandWeaponCantripBoom} from '../spells/weaponCantripBoomPersistence.js';
import {chargedProjectilePosition} from '../spells/chargedProjectiles.js';
import {deleteDoc} from 'firebase/firestore';
import {createMovementCommit,measurement} from './fixtures/booming-movement.mjs';
import {synchronizeMovementState,toRoomMovementFields} from '../combat/movementSystem.js';
import {reconcileWeaponCantripBoom} from '../spells/weaponCantripBoomMovementPersistence.js';
const ROOM='PROJECTILES',DM='dm',OWNER='owner';let env;
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);env=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});after(async()=>env?.cleanup());beforeEach(async()=>env.clearFirestore());
const client=(uid=DM)=>env.authenticatedContext(uid).firestore(),read=async(...path)=>{const snap=await getDoc(doc(client(),'rooms',ROOM,...path));return snap.exists()?snap.data():undefined;};
const deps=(requestId,extra={})=>({db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:DM,sourceKind:'characters',sourceActorId:'caster',requestId,unitId:'target-token',random:()=>.5,...extra});
async function seed(kind='booming-blade',{targetOwner=DM}={}){const f=weaponCantripMemory({kind});await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,raw]of f.store){const value={...raw};if(path.endsWith('/characters/enemy'))value.ownerUid=targetOwner;if(path.includes('/characters/')){delete value.id;value.roomCode=ROOM;value.combat={...value.combat,nativeTime:Timestamp.fromMillis(123),nativePoint:new GeoPoint(1,2),nativeBytes:Bytes.fromUint8Array(new Uint8Array([1,2])),nativeRef:doc(db,'rooms',ROOM)};}if(path==='rooms/'+ROOM){value.roomCode=ROOM;value.initiativeState={combatActive:true,currentCombatantId:'caster-token',turnCounter:1,roundNumber:1,initiativeOrder:[{tokenId:'caster-token'},{tokenId:'target-token'}]};}await setDoc(doc(db,...path.split('/')),value);}await setDoc(doc(db,'rooms',ROOM,'players',OWNER),{uid:OWNER,role:'player'});});const actor={...await read('characters','caster'),id:'caster'},slot=getCharacterSpellSlotOptions(actor,f.spell).find(row=>row.castingSourceId==='warlock'),casterToken={...await read('tokens','caster-token'),id:'caster-token'},targetToken={...await read('tokens','target-token'),id:'target-token'},request=createWeaponCantripRequest({id:'blade-'+kind,spell:f.spell,character:actor,slot,casterToken,targetToken,choice:{...f.choice,itemSignature:weaponCantripItemSignature(actor.equipment.items[0])},context:{worldTime:100,initiative:(await read()).initiativeState},mapId:'map',random:()=>.5});return {...f,slot,request};}
async function pay(f,uid=OWNER){const db=client(uid);return runTransaction(db,async tx=>{const roomRef=doc(db,'rooms',ROOM),ref=doc(db,'rooms',ROOM,'characters','caster'),tokenRef=doc(db,'rooms',ROOM,'tokens','caster-token'),turnRef=doc(db,'rooms',ROOM,'combatTurns','caster-token'),[roomSnap,snap,tokenSnap,turnSnap]=await Promise.all([tx.get(roomRef),tx.get(ref),tx.get(tokenRef),tx.get(turnRef)]),room=roomSnap.data(),before=snap.data(),token={...tokenSnap.data(),id:'caster-token'},after=mutateActorDocument(before,{actorId:'caster',context:{room},mutate:actor=>applyConfirmedSpellCast(actor,f.spell,{...f.slot,outcomeRequest:f.request},{worldTime:room.worldTime})});await prepareWeaponCantripCastingGuard(tx,{db,doc,roomCode:ROOM,before,after,sourceActorId:'caster',token,room});const turn=synchronizeActionEconomy(turnSnap.exists()?turnSnap.data():{},room.initiativeState,'caster-token'),spent=applyActionEconomyCommand(hydrateActorSpellTurnState(turn,before.combat?.spellTurnState,turn.turnKey),{type:'spell',resource:'action',spellLevel:0,castingKind:'action',actorUid:uid});after.combat.spellTurnState=toActorSpellTurnState(spent);tx.update(ref,{combat:after.combat,magic:after.magic,revision:before.revision+1,updatedAt:serverTimestamp()});tx.set(turnRef,{...toCombatTurnDocument(spent),updatedAt:serverTimestamp()});return after;});}
async function retained(id='caster'){const actor=await read('characters',id);assert.equal(actor.combat.nativeTime.toMillis(),123);assert.equal(actor.combat.nativeRef.path,'rooms/'+ROOM);assert.equal(actor.combat.nativeBytes.toBase64(),'AQI=');assert.deepEqual([actor.combat.nativePoint.latitude,actor.combat.nativePoint.longitude],[1,2]);assert.equal(actor.id,undefined);return actor;}
const savedEvent=async()=>(await read()).spellWeaponCantripBooms[0];
const command=(declaration,extra={})=>commandWeaponCantripBoom({...deps('',extra),declaration});
async function activate({legacy=false,targetOwner=DM}={}){
 const f=await seed('booming-blade',{targetOwner});if(legacy){f.request.weaponCantrip.version=1;delete f.request.weaponCantrip.movementStamp;delete f.request.weaponCantrip.followUp;f.request.capabilities=['weapon-cantrip-v1'];}
 await updateDoc(doc(client(),'rooms',ROOM),{spellTurns:{schemaVersion:1,combatSerial:3,revision:10,activeKey:'characters:caster',participants:{'caster-token':'characters:caster','target-token':'characters:enemy'},tokens:{'characters:caster':{starts:2,ends:1},'characters:enemy':{starts:1,ends:1}}}});
 await pay(f);await recordAttackRoll(deps(f.request.id));await applySpellOutcome(deps(f.request.id));return f;
}
async function choice(extra={}){const row=await savedEvent(),target={...await read('tokens','target-token'),id:'target-token'};return {commandId:'boom-decision',eventId:row.id,sourceActorId:'caster',operation:'queue',distanceFeet:5,willing:true,beforeExpiry:true,sameBody:true,overlapReviewed:true,expectedTarget:chargedProjectilePosition(target),note:'The target willingly moved at least five feet before expiry; only this non-stacking copy applies.',...extra};}

test('two real DM clients queue and apply movement thunder once while native fields and action payment are preserved',async()=>{
 await activate();const turn=await read('combatTurns','caster-token'),declaration=await choice(),queued=await Promise.all([command(declaration),command(declaration,{db:client()})]);assert.equal(queued.filter(row=>!row.alreadyApplied).length,1);const row=await savedEvent();assert.equal(row.status,'queued');const applied=await Promise.all([applySpellOutcome(deps(row.requestId)),applySpellOutcome(deps(row.requestId,{db:client()}))]);assert.equal(applied.filter(row=>!row.alreadyApplied).length,1);assert.equal((await retained('enemy')).combat.currentHp,10);assert.equal((await savedEvent()).status,'resolved');assert.deepEqual(await read('combatTurns','caster-token'),turn);await retained();
});

test('an owner cannot decide the trigger or alter its protected event, while pruning the primary hit preserves later thunder',async()=>{
 await activate();const declaration=await choice();await assert.rejects(command(declaration,{db:client(OWNER),userUid:OWNER}),/Only the current room DM/);await assert.rejects(updateDoc(doc(client(OWNER),'rooms',ROOM),{spellWeaponCantripBooms:[]}));const actor=await retained();await updateDoc(doc(client(OWNER),'rooms',ROOM,'characters','caster'),{'combat.spellOutcomes':[],revision:actor.revision+1});await command(declaration);const event=await savedEvent();await applySpellOutcome(deps(event.requestId));assert.equal((await retained('enemy')).combat.currentHp,10);await retained();
});

test('next-caster-start expiry is recorded without damage and cannot be applied early',async()=>{
 await activate();const row=await savedEvent(),declaration={commandId:'expiry',eventId:row.id,sourceActorId:'caster',operation:'expire',note:'The caster’s next turn began; no earlier willing-movement trigger was missed.',noMissedTrigger:true};await assert.rejects(command(declaration),/not been verified/);const room=await read(),clock=room.spellTurns;clock.tokens['characters:caster'].starts=3;clock.revision++;await updateDoc(doc(client(),'rooms',ROOM),{spellTurns:clock});await command(declaration);assert.equal((await savedEvent()).status,'expired');assert.equal((await retained('enemy')).combat.currentHp,20);assert((await command(declaration)).alreadyApplied);
});

test('a stale review does not consume the event and a queued result may be dismissed without thunder damage',async()=>{
 await activate();const declaration=await choice();await updateDoc(doc(client(),'rooms',ROOM,'tokens','target-token'),{x:25});await assert.rejects(command(declaration),/position or map changed/);assert.equal((await savedEvent()).status,'pending');await command(await choice({commandId:'fresh-review'}));const row=await savedEvent();await applySpellOutcome(deps(row.requestId,{dismiss:true}));assert.equal((await savedEvent()).status,'dismissed');assert.equal((await retained('enemy')).combat.currentHp,20);await retained();
});

test('manual cleanup survives removed tokens and old paid version-one hits are never silently upgraded',async()=>{
 await activate();const row=await savedEvent();await deleteDoc(doc(client(),'rooms',ROOM,'tokens','target-token'));await command({commandId:'manual-end',eventId:row.id,sourceActorId:'caster',operation:'manual',note:'The original creature was removed; the DM recorded its unsupported movement result manually.'});assert.equal((await savedEvent()).status,'manual-resolved');assert.equal((await retained('enemy')).combat.currentHp,20);
 await env.clearFirestore();await activate({legacy:true});assert.equal((await read()).spellWeaponCantripBooms,undefined);await retained();
});

async function startVictimTurn(){
 assert.equal((await read('characters','enemy')).ownerUid,OWNER);await updateDoc(doc(client(),'rooms',ROOM,'tokens','target-token'),{ownerUid:OWNER,movementSpeed:30});
 const room=await read(),token={...await read('tokens','target-token'),id:'target-token'},initiative={...room.initiativeState,currentCombatantId:'target-token',turnCounter:2},clock=room.spellTurns;clock.revision++;clock.activeKey='characters:enemy';clock.tokens['characters:enemy'].starts++;clock.tokens['characters:caster'].ends++;
 await updateDoc(doc(client(),'rooms',ROOM),{initiativeState:initiative,spellTurns:clock,...toRoomMovementFields(synchronizeMovementState({},initiative,{activeToken:token,baseSpeed:30}))});
}
let moveSequence=0;
async function ownerMove(x,{transaction=runTransaction}={}){const room=await read(),token={...await read('tokens','target-token'),id:'target-token'},commit=createMovementCommit(deps('',{db:client(OWNER),runTransaction:transaction}),{userUid:OWNER,getTokens:()=>[token]});return commit({type:'confirm-movement',movementCommandId:'owner-move-'+(++moveSequence),tokenId:token.id,turnKey:room.movementState.movementTurnKey,sceneId:token.sceneId,floorId:token.floorId,startPosition:{x:token.x,y:token.y,elevation:0},endPosition:{x,y:token.y,elevation:0},measurement,costMultiplier:1,force:false},{});}
const automatic=async(extra={})=>{const row=await savedEvent();return reconcileWeaponCantripBoom({...deps('',extra),eventId:row.id});};

test('real owner turn moves and journal checkpoints preserve native fields and two DMs recover one earned out-and-back trigger',async()=>{
 await activate({targetOwner:OWNER});await startVictimTurn();const economy=await read('combatTurns','caster-token');await ownerMove(16.5);await automatic();assert.equal((await savedEvent()).movement.feet,2.5);await retained('enemy');await ownerMove(14);const actor=await retained('enemy');assert.equal(actor.combat.spellMovementJournal.receipts.length,1);assert.equal(actor.combat.spellMovementJournal.receipts[0].sequence,2);
 const room=await read(),clock=room.spellTurns;clock.tokens['characters:caster'].starts++;clock.revision++;await updateDoc(doc(client(),'rooms',ROOM),{spellTurns:clock});
 const queued=await Promise.all([automatic(),automatic({db:client()})]);assert.equal(queued.filter(row=>row.requestId).length,1);const row=await savedEvent();assert.equal(row.status,'queued');await applySpellOutcome(deps(row.requestId));assert.equal((await retained('enemy')).combat.currentHp,10);assert.deepEqual(await read('combatTurns','caster-token'),economy);await retained();
});

test('player receipt draining is forbidden and a quiet caster-next-start expires automatically without HP changes',async()=>{
 await activate({targetOwner:OWNER});await startVictimTurn();await ownerMove(16);await assert.rejects(automatic({db:client(OWNER),userUid:OWNER}),/Only the current room DM/);await automatic();const room=await read(),clock=room.spellTurns;clock.tokens['characters:caster'].starts++;clock.revision++;await updateDoc(doc(client(),'rooms',ROOM),{spellTurns:clock});await automatic();assert.equal((await savedEvent()).status,'expired');assert.equal((await retained('enemy')).combat.currentHp,20);
});

test('an unjournaled free move that returns to the original position still requires DM review instead of silent expiry',async()=>{
 await activate({targetOwner:OWNER});await startVictimTurn();const token=await read('tokens','target-token');await updateDoc(doc(client(),'rooms',ROOM,'tokens','target-token'),{x:25,movedAtMillis:123});await updateDoc(doc(client(),'rooms',ROOM,'tokens','target-token'),{x:token.x,movedAtMillis:124});const room=await read(),clock=room.spellTurns;clock.tokens['characters:caster'].starts++;clock.revision++;await updateDoc(doc(client(),'rooms',ROOM),{spellTurns:clock});await automatic();assert.equal((await savedEvent()).status,'pending');assert.match((await savedEvent()).movement.needsReview,/without a matching receipt/);assert.equal((await retained('enemy')).combat.currentHp,20);
});
test('owner movement racing a genuine DM actor revision preserves both the movement receipt and the DM HP update',async()=>{
 await activate({targetOwner:OWNER});await startVictimTurn();let injected=false;
 const transaction=(db,fn)=>runTransaction(db,async tx=>{const result=await fn(tx);if(!injected){injected=true;const actor=await read('characters','enemy');await updateDoc(doc(client(),'rooms',ROOM,'characters','enemy'),{'combat.temporaryHp':3,revision:actor.revision+1});}return result;});
 await ownerMove(16,{transaction});const actor=await retained('enemy');assert(injected);assert.equal(actor.combat.temporaryHp,3);assert.equal(actor.combat.spellMovementJournal.receipts.length,1);assert.equal((await read('tokens','target-token')).x,16);
});
