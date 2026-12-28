import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,getDocs,collection,runTransaction,serverTimestamp,Timestamp} from 'firebase/firestore';
import {mobilityMemory} from './fixtures/mobility-spells.mjs';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {mutateActorDocument} from '../combat/actorDocumentMutation.js';
import {prepareSpellRiderTurnCastingGuard} from '../combat/spellRiderTurnCasting.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../combat/actionEconomy.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {synchronizeMovementState,toRoomMovementFields} from '../combat/movementSystem.js';
import {captureJumpIntent,creatureJumpDistances} from '../combat/jumpMovement.js';
import {submitJumpRequest,resolveJumpRequest,cancelJumpRequest} from '../combat/jumpPersistence.js';

let env;const ROOM='PROJECTILES';
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);env=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>env?.cleanup());beforeEach(async()=>env.clearFirestore());
const client=(uid='dm')=>env.authenticatedContext(uid).firestore();
const deps=(db=client(),userUid='dm')=>({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid,sourceKind:'characters',sourceActorId:'caster',requestId:'jump-cast'});
const read=async(...path)=>(await getDoc(doc(client(),'rooms',ROOM,...path))).data();
const effects=async()=>(await getDocs(collection(client(),'rooms',ROOM,'effects'))).docs.map(value=>normalizeEffectInstance({...value.data(),id:value.id}));
const native=actor=>{assert(actor.combat.nativeStamp instanceof Timestamp);assert.equal(actor.combat.nativeStamp.toMillis(),3456);assert.equal(actor.combat.nativeRef.path,'rooms/'+ROOM);};
async function seed({slotLevel=1,monsterRecipient=false}={}){
 const f=mobilityMemory({slotLevel,catalog:true});f.read('characters','enemy').ownerUid=f.target.ownerUid='hero-owner';
 if(monsterRecipient){const actor=f.read('characters','enemy');actor.ownerUid='dm';f.store.delete('rooms/'+ROOM+'/characters/enemy');f.store.set('rooms/'+ROOM+'/monsters/enemy',actor);delete f.target.linkedCharacterId;f.target.linkedMonsterId='enemy';}
 await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,raw] of f.store){const value={...raw};if(path.includes('/characters/')||path.includes('/monsters/')){delete value.id;value.roomCode=ROOM;value.combat={...value.combat,nativeStamp:Timestamp.fromMillis(3456),nativeRef:doc(db,'rooms',ROOM),futureData:{preserve:true}};}if(path==='rooms/'+ROOM)value.roomCode=ROOM;await setDoc(doc(db,...path.split('/')),value);}for(const uid of ['owner','hero-owner'])await setDoc(doc(db,'rooms',ROOM,'players',uid),{uid,role:'player'});});return f;
}
async function pay(f){const db=client('owner'),request=f.create();await runTransaction(db,async tx=>{const actorRef=doc(db,'rooms',ROOM,'characters','caster'),turnRef=doc(db,'rooms',ROOM,'combatTurns','caster-token'),[actorSnap,turnSnap,roomSnap]=await Promise.all([tx.get(actorRef),tx.get(turnRef),tx.get(doc(db,'rooms',ROOM))]),room=roomSnap.data(),before=actorSnap.data(),slot=getCharacterSpellSlotOptions({...before,id:'caster'},f.spell).find(row=>row.kind==='normal'&&row.level===f.slot.level&&row.castingSourceId==='druid'),after=mutateActorDocument(before,{actorId:'caster',context:{room},mutate:actor=>applyConfirmedSpellCast(actor,f.spell,{...slot,outcomeRequest:request},{worldTime:room.worldTime})}),synced=synchronizeActionEconomy(turnSnap.exists()?turnSnap.data():{},room.initiativeState,'caster-token'),economy=applyActionEconomyCommand(hydrateActorSpellTurnState(synced,before.combat.spellTurnState,synced.turnKey),{type:'spell',resource:'action',spellLevel:f.slot.level,actorUid:'owner'});await prepareSpellRiderTurnCastingGuard(tx,{...deps(db,'owner'),before,after,sourceActorId:'caster',token:f.caster,room});after.combat.spellTurnState=toActorSpellTurnState(economy);tx.update(actorRef,{combat:after.combat,magic:after.magic,revision:before.revision+1,updatedAt:serverTimestamp()});tx.set(turnRef,{...toCombatTurnDocument(economy),updatedAt:serverTimestamp()});});}
const apply=(extra={})=>applySpellOutcome({...deps(),decisions:{'target-token':{mobilityTouch:true,mobilityNote:'The DM confirmed the actual recipient is within physical touch range.'}},...extra});
const measurement={viewportWidth:1000,viewportHeight:1000,pixelsPerSquare:50,feetPerSquare:5},review={routeReviewed:true,landingReviewed:true,note:'The actual clear route and supported landing were reviewed by the DM. No falling damage is implied for this horizontal jump.'};
async function active(){const f=await seed();await pay(f);await apply();f.nextTurn(f.target.id);const db=client(),ref=doc(db,'rooms',ROOM),room=await read(),token=await read('tokens','target-token'),initiative=f.read().initiativeState,spellTurns=f.read().spellTurns,movement=synchronizeMovementState({...room,initiativeState:initiative,spellTurns},initiative,{activeToken:{...token,id:'target-token'},baseSpeed:30,recalculateSpeed:true});await updateDoc(ref,{initiativeState:initiative,spellTurns,...toRoomMovementFields(movement)});return f;}
async function proposal({high=false}={}){const room=await read(),actor=await read('characters','enemy'),token={...await read('tokens','target-token'),id:'target-token'},intent=captureJumpIntent({actor,token,effects:await effects(),worldTime:room.worldTime,movement:room.movementState,start:{x:token.x,y:token.y,elevation:token.elevation},landing:{x:token.x+(high?0:15),y:token.y,elevation:token.elevation+(high?4.5:0)},horizontalFeet:high?0:15,peakHeightFeet:high?4.5:0,kind:high?'high':'long'});return {...deps(client('hero-owner'),'hero-owner'),requestId:'jump-one',tokenId:'target-token',intent,measurement};}
const approval=(extra={})=>resolveJumpRequest({...deps(),sourceActorId:'enemy',requestId:'jump-one',review,...extra});

for(const level of [1,2])test('canonical Jump owner payment and two-DM touch application retain slot, action and native values, level '+level,async()=>{
 const f=await seed({slotLevel:level});await pay(f);const result=await Promise.all([apply(),apply()]);assert.equal(result.filter(row=>row.alreadyApplied).length,1);const caster=await read('characters','caster'),target=await read('characters','enemy'),effect=(await effects())[0];assert.equal(caster.magic.slotUsage.normal[level],1);assert.equal((await read('combatTurns','caster-token')).actionsRemaining,0);assert.equal(effect.spell.mobility.profile.multiplier,3);assert.equal(effect.duration.expiresAtWorldTime,160);assert.equal(target.combat.currentHp,30);native(caster);native(target);
});

test('real owner request spends nothing and competing DMs approve one actual movement and protected receipt',async()=>{
 await active();const input=await proposal();await submitJumpRequest(input);assert.equal((await read()).movementState.movementSpent,0);assert.equal((await read('tokens','target-token')).x,30);const result=await Promise.all([approval(),approval()]);assert.equal(result.filter(row=>row.alreadyResolved).length,1);const room=await read();assert.equal(room.jumpReceipts.length,1);assert.equal(room.movementState.movementSpent,15);assert.equal(room.movementState.movementRemaining,15);assert.equal((await read('tokens','target-token')).x,45);assert.equal((await read('characters','enemy')).combat.jumpRequests[0].status,'applied');assert.equal((await read('characters','caster')).magic.slotUsage.normal[1],1);native(await read('characters','enemy'));native(await read('characters','caster'));assert.deepEqual((await read('characters','enemy')).combat.futureData,{preserve:true});
});

test('a real high jump applies the actual supported elevation and fractional movement cost once',async()=>{
 await active();await submitJumpRequest(await proposal({high:true}));await approval({review:{...review,note:'The DM reviewed the actual supported ledge 4.5 feet above the standing jump origin.'}});const room=await read();assert.equal(room.movementState.movementSpent,4.5);assert.equal(room.movementState.movementRemaining,25.5);assert.equal((await read('tokens','target-token')).elevation,4.5);assert.equal(room.jumpReceipts[0].result.distanceFeet,4.5);native(await read('characters','enemy'));
});

test('real owner cancellation and recorded DM rejection keep the route and spend no movement',async()=>{
 await active();await submitJumpRequest(await proposal());await cancelJumpRequest({...deps(client('hero-owner'),'hero-owner'),sourceActorId:'enemy',requestId:'jump-one'});assert.equal((await read('characters','enemy')).combat.jumpRequests[0].status,'cancelled');assert.equal((await read()).movementState.movementSpent,0);const next=await proposal();next.requestId='second-jump';await submitJumpRequest(next);await approval({requestId:'second-jump',reject:true,review:{note:'The actual landing is unsupported; the DM rejected this proposed jump.'}});assert.equal((await read()).jumpReceipts[0].status,'rejected');assert.equal((await read()).movementState.movementSpent,0);native(await read('characters','enemy'));
});

test('a jump benefit expiring after submission cannot authorize a stale boosted move',async()=>{
 await active();await submitJumpRequest(await proposal());await updateDoc(doc(client(),'rooms',ROOM),{worldTime:160});await assert.rejects(approval(),/changed/);assert.equal((await read('tokens','target-token')).x,30);assert.equal((await read()).movementState.movementSpent,0);assert.equal((await read()).jumpReceipts,undefined);assert.equal((await read('characters','enemy')).combat.jumpRequests[0].status,'pending');
});

test('a real owner cannot forge protected jump authority even while passing the DM uid',async()=>{
 await active();await submitJumpRequest(await proposal());await assert.rejects(approval({...deps(client('hero-owner'),'hero-owner'),sourceActorId:'enemy',requestId:'jump-one'}),/Only the current room DM/);await assertFails(approval({...deps(client('hero-owner'),'dm'),sourceActorId:'enemy',requestId:'jump-one'}));await assertFails(updateDoc(doc(client('hero-owner'),'rooms',ROOM),{jumpReceipts:[]}));assert.equal((await read()).movementState.movementSpent,0);assert.equal((await read('tokens','target-token')).x,30);
});

test('a changed declaration cannot replay a previously protected actual jump',async()=>{
 await active();await submitJumpRequest(await proposal());await approval();const db=client('hero-owner'),ref=doc(db,'rooms',ROOM,'characters','enemy'),actor=(await getDoc(ref)).data(),request=actor.combat.jumpRequests[0];request.intent.landing.x++;request.intent.horizontalFeet++;await updateDoc(ref,{combat:actor.combat,revision:actor.revision+1});await assert.rejects(approval(),/different recorded declaration/);assert.equal((await read()).movementState.movementSpent,15);assert.equal((await read('tokens','target-token')).x,45);native(await read('characters','enemy'));
});

test('a public monster recipient uses its actual body, Strength and DM-reviewed movement without borrowing a duplicate body',async()=>{
 const f=await seed({monsterRecipient:true});await pay(f);await apply();f.nextTurn(f.target.id);const db=client(),room=await read(),token={...await read('tokens','target-token'),id:'target-token'},actor=await read('monsters','enemy'),initiative=f.read().initiativeState,spellTurns=f.read().spellTurns,movement=synchronizeMovementState({...room,initiativeState:initiative,spellTurns},initiative,{activeToken:token,baseSpeed:30,recalculateSpeed:true});await updateDoc(doc(db,'rooms',ROOM),{initiativeState:initiative,spellTurns,...toRoomMovementFields(movement)});
 const intent=captureJumpIntent({actor,token,effects:await effects(),worldTime:room.worldTime,movement,start:{x:30,y:10,elevation:0},landing:{x:45,y:10,elevation:0},horizontalFeet:15}),submitted=await submitJumpRequest({...deps(),tokenId:token.id,requestId:'monster-jump',intent,measurement});assert.equal(submitted.direct,true);await resolveJumpRequest({...deps(),sourceKind:'monsters',sourceActorId:'enemy',requestId:'monster-jump',directRequest:submitted.request,review});assert.equal((await read()).movementState.movementSpent,15);assert.equal((await read('tokens',token.id)).x,45);assert.equal((await effects())[0].spell.targetActorKey,'monsters:enemy');assert.equal((await read('characters','caster')).magic.slotUsage.normal[1],1);native(await read('monsters','enemy'));
 const duplicate={...token,id:'other-body'},profile=creatureJumpDistances(actor,{token:duplicate,effects:await effects(),worldTime:100});assert.equal(profile.multiplier,1);assert.equal(profile.standingLong,5.5);
});
