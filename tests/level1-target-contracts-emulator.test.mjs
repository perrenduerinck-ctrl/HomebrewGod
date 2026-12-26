// Native acceptance for canonical target limits and caster-only temporary HP.
import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,runTransaction,serverTimestamp} from 'firebase/firestore';
import {levelOneMemory} from './fixtures/level1-playability.mjs';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {mutateActorDocument} from '../combat/actorDocumentMutation.js';
import {prepareSpellRiderTurnCastingGuard} from '../combat/spellRiderTurnCasting.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../combat/actionEconomy.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {temporaryHpPoolFacts} from '../spells/spellTemporaryHp.js';
let env;const ROOM='PROJECTILES';
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);env=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>env?.cleanup());beforeEach(async()=>env.clearFirestore());
const client=(uid='dm')=>env.authenticatedContext(uid).firestore();
const read=async(...path)=>(await getDoc(doc(client(),'rooms',ROOM,...path))).data();
async function seed(id){const f=levelOneMemory(id,{slotLevel:2});await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,raw]of f.store){const value={...raw};if(path.includes('/characters/')){delete value.id;value.roomCode=ROOM;}if(path==='rooms/'+ROOM)value.roomCode=ROOM;await setDoc(doc(db,...path.split('/')),value);}await setDoc(doc(db,'rooms',ROOM,'players','owner'),{uid:'owner',role:'player'});});return f;}
async function ownerPay(f,request){
 const db=client('owner');return runTransaction(db,async tx=>{const roomRef=doc(db,'rooms',ROOM),ref=doc(db,'rooms',ROOM,'characters','caster'),turnRef=doc(db,'rooms',ROOM,'combatTurns','caster-token'),[roomSnap,snap,turnSnap]=await Promise.all([tx.get(roomRef),tx.get(ref),tx.get(turnRef)]),room=roomSnap.data(),before=snap.data(),slot=getCharacterSpellSlotOptions({...before,id:'caster'},f.spell).find(row=>row.kind==='normal'&&row.level===2),after=mutateActorDocument(before,{actorId:'caster',context:{room},mutate:actor=>applyConfirmedSpellCast(actor,f.spell,{...slot,outcomeRequest:request},{worldTime:room.worldTime})}),synced=synchronizeActionEconomy(turnSnap.exists()?turnSnap.data():{},room.initiativeState,'caster-token'),paid=applyActionEconomyCommand(hydrateActorSpellTurnState(synced,before.combat?.spellTurnState,synced.turnKey),{type:'spell',resource:'action',spellLevel:2,actorUid:'owner'});after.combat.spellTurnState=toActorSpellTurnState(paid);await prepareSpellRiderTurnCastingGuard(tx,{db,doc,roomCode:ROOM,before,after,sourceActorId:'caster',token:f.caster,room});tx.update(ref,{combat:after.combat,magic:after.magic,revision:before.revision+1,updatedAt:serverTimestamp()});tx.set(turnRef,{...toCombatTurnDocument(paid),updatedAt:serverTimestamp()});});
}
for(const id of ['bless','bane','longstrider','hideous-laughter'])test(id+' real owner cannot inflate the paid upcast target bound',async()=>{
 const f=await seed(id),request=f.create(),bad=structuredClone(request);bad.targetLimit.maximum++;bad.maxTargets++;await assert.rejects(ownerPay(f,bad),/target limit/);const before=await read('characters','caster');assert.equal(before.magic.slotUsage,undefined);assert.equal(before.combat.spellOutcomes.length,0);await ownerPay(f,request);const paid=await read('characters','caster');assert.equal(paid.magic.slotUsage.normal[2],1);assert.equal(paid.combat.spellOutcomes[0].targetLimit.maximum,id==='longstrider'?2:id==='hideous-laughter'?1:4);
});
test('False Life real owner self-targets once and competing DMs preserve the spell-owned pool',async()=>{
 const f=await seed('false-life'),request=f.create({target:{affectedTokens:[f.caster]}}),bad=structuredClone(request);bad.targets[0].tokenId='target-token';bad.targets[0].characterId='enemy';await assert.rejects(ownerPay(f,bad),/self-only/);assert.equal((await read('characters','caster')).magic.slotUsage,undefined);await ownerPay(f,request);const source=await read('characters','caster'),expected=temporaryHpPoolFacts(source.combat,{worldTime:100}).facts;
 const apply=db=>applySpellOutcome({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'dm',sourceKind:'characters',sourceActorId:'caster',requestId:request.id,decisions:{'caster-token':{temporaryHpExpected:expected}},context:{worldTime:100}});const results=await Promise.all([apply(client()),apply(client())]);assert.equal(results.filter(row=>!row.alreadyApplied).length,1);const after=await read('characters','caster');assert.equal(after.combat.temporaryHp,12);assert.equal(after.magic.slotUsage.normal[2],1);assert.equal(after.combat.temporaryHpGrant.castId,request.id);assert.equal((await read('characters','enemy')).combat.currentHp,10);
});

test('an actual owner Laughter upcast cannot omit its ending rule; an initial save ends it once under two DMs',async()=>{
 const f=await seed('hideous-laughter'),request=f.create(),bad=structuredClone(request);delete bad.saveEnding;bad.capabilities=bad.capabilities.filter(c=>c!=='save-ending-v1');await assert.rejects(ownerPay(f,bad),/successful-save ending/);assert.equal((await read('characters','caster')).magic.slotUsage,undefined);await ownerPay(f,request);
 const apply=db=>applySpellOutcome({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'dm',sourceKind:'characters',sourceActorId:'caster',requestId:request.id,decisions:{'target-token':{outcome:'saved',targetAbilityScore:10}},context:{worldTime:100}}),results=await Promise.all([apply(client()),apply(client())]);assert.equal(results.filter(r=>!r.alreadyApplied).length,1);const after=await read('characters','caster');assert.equal(after.combat.concentration,null);assert.equal(after.magic.slotUsage.normal[2],1);assert.equal(after.combat.spellOutcomes[0].saveEndingResult.ended,true);assert.equal((await read('combatTurns','caster-token')).actionsRemaining,0);
});
test('actual owner payment refreshes a stale Laughter preview clock without resetting it at result application',async()=>{
 const f=await seed('hideous-laughter'),request=f.create();await updateDoc(doc(client(),'rooms',ROOM),{worldTime:150});await ownerPay(f,request);const paid=await read('characters','caster');assert.equal(paid.combat.spellOutcomes[0].castingContext.worldTime,150);assert.equal(request.castingContext.worldTime,100);await updateDoc(doc(client(),'rooms',ROOM),{worldTime:180});await applySpellOutcome({db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'dm',sourceKind:'characters',sourceActorId:'caster',requestId:request.id,decisions:{'target-token':{outcome:'failed-save',targetAbilityScore:10}},context:{worldTime:180}});assert.equal((await read('effects','spell-'+request.id+'-0-incapacitated')).duration.expiresAtWorldTime,210);assert.equal((await read('characters','caster')).magic.slotUsage.normal[2],1);
});
