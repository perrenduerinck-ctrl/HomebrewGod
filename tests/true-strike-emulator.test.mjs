import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,runTransaction,serverTimestamp,Timestamp,GeoPoint,Bytes} from 'firebase/firestore';
import {activatedRiderMemory} from './fixtures/activated-riders.mjs';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {prepareSpellRiderTurnCastingGuard} from '../combat/spellRiderTurnCasting.js';
import {mutateActorDocument} from '../combat/actorDocumentMutation.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../combat/actionEconomy.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {recordAttackRoll} from '../combat/attackRollPersistence.js';
import {advanceSpellTurns} from '../combat/spellTurnClock.js';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
const ROOM='PROJECTILES',DM='dm',OWNER='owner';let env,attackCount=0;
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);env=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});after(async()=>env?.cleanup());beforeEach(async()=>env.clearFirestore());
const client=(uid=DM)=>env.authenticatedContext(uid).firestore();
const read=async(...path)=>{const snap=await getDoc(doc(client(),'rooms',ROOM,...path));return snap.exists()?snap.data():undefined;};
const deps=(requestId='true-strike-cast',extra={})=>({db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:DM,sourceKind:'characters',sourceActorId:'caster',requestId,unitId:'target-token',random:()=>.5,...extra});
async function seed(){
 const f=activatedRiderMemory();await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,raw]of f.store){const value={...raw};if(path.includes('/characters/')){delete value.id;value.roomCode=ROOM;value.combat={...value.combat,nativeTime:Timestamp.fromMillis(123),nativePoint:new GeoPoint(1,2),nativeBytes:Bytes.fromUint8Array(new Uint8Array([1,2])),nativeRef:doc(db,'rooms',ROOM)};}if(path==='rooms/'+ROOM)value.roomCode=ROOM;await setDoc(doc(db,...path.split('/')),value);}await setDoc(doc(db,'rooms',ROOM,'players',OWNER),{uid:OWNER,role:'player'});});
 const actor={...await read('characters','caster'),id:'caster'},slot=getCharacterSpellSlotOptions(actor,f.spell).find(row=>row.castingSourceId==='warlock'),caster={...await read('tokens','caster-token'),id:'caster-token'},target={...await read('tokens','target-token'),id:'target-token'},room=await read(),request=createSpellOutcomeRequest({id:'true-strike-cast',spell:f.spell,slot,casterToken:caster,tokens:[caster,target],target:{affectedTokens:[target]},mapId:'map',castingContext:{worldTime:room.worldTime,initiative:room.initiativeState,spellTurns:room.spellTurns}});return {...f,slot,request,weaponRequest:f.request};
}
async function pay(f){const db=client(OWNER);return runTransaction(db,async tx=>{
 const roomRef=doc(db,'rooms',ROOM),ref=doc(db,'rooms',ROOM,'characters','caster'),tokenRef=doc(db,'rooms',ROOM,'tokens','caster-token'),turnRef=doc(db,'rooms',ROOM,'combatTurns','caster-token'),[roomSnap,snap,tokenSnap,turnSnap]=await Promise.all([tx.get(roomRef),tx.get(ref),tx.get(tokenRef),tx.get(turnRef)]),room=roomSnap.data(),before=snap.data(),token={...tokenSnap.data(),id:'caster-token'},after=mutateActorDocument(before,{actorId:'caster',context:{room},mutate:actor=>applyConfirmedSpellCast(actor,f.spell,{...f.slot,outcomeRequest:f.request},{worldTime:room.worldTime})});
 await prepareSpellRiderTurnCastingGuard(tx,{db,doc,roomCode:ROOM,before,after,sourceActorId:'caster',token,room});const turn=synchronizeActionEconomy(turnSnap.exists()?turnSnap.data():{},room.initiativeState,'caster-token'),spent=applyActionEconomyCommand(hydrateActorSpellTurnState(turn,before.combat?.spellTurnState,turn.turnKey),{type:'spell',resource:'action',spellLevel:0,castingKind:'action',actorUid:OWNER});after.combat.spellTurnState=toActorSpellTurnState(spent);tx.update(ref,{combat:after.combat,magic:after.magic,revision:before.revision+1,updatedAt:serverTimestamp()});tx.set(turnRef,{...toCombatTurnDocument(spent),updatedAt:serverTimestamp()});return after;
});}
async function retained(id='caster'){const actor=await read('characters',id);assert.equal(actor.combat.nativeTime.toMillis(),123);assert.equal(actor.combat.nativeRef.path,'rooms/'+ROOM);assert.equal(actor.combat.nativeBytes.toBase64(),'AQI=');assert.deepEqual([actor.combat.nativePoint.latitude,actor.combat.nativePoint.longitude],[1,2]);assert.equal(actor.id,undefined);return actor;}
async function activate(){const f=await seed();await pay(f);await applySpellOutcome(deps());return f;}
async function nextTurn(id){const room=await read(),before=room.initiativeState,next={...before,currentCombatantId:id,turnCounter:before.turnCounter+1},from={...await read('tokens',before.currentCombatantId),id:before.currentCombatantId},to={...await read('tokens',id),id};await updateDoc(doc(client(),'rooms',ROOM),{initiativeState:next,spellTurns:advanceSpellTurns(room.spellTurns,before,next,{fromToken:from,toToken:to})});}
async function nextCaster(){await nextTurn('target-token');await nextTurn('caster-token');}
async function attack(f,targetId='target-token'){
 const result={...structuredClone(f.weaponRequest),id:'attack-'+(++attackCount)};
 if(targetId!=='target-token'){const token=await read('tokens',targetId);result.targets=[{...result.targets[0],tokenId:targetId,characterId:token.linkedCharacterId,monsterId:''}];}
 const actor=await read('characters','caster');await updateDoc(doc(client(),'rooms',ROOM,'characters','caster'),{'combat.spellOutcomes':[...actor.combat.spellOutcomes,result],revision:actor.revision+1});return result;
}

const effectId='spell-true-strike-cast-0-first-next-turn-attack';
async function cleanup(automaticReason){const d=deps();return runActorTransaction(d,async(tx,capture)=>{const ref=doc(d.db,'rooms',ROOM,'effects',effectId),snap=await tx.get(ref),record=normalizeEffectInstance({...snap.data(),id:effectId}),prepared=await prepareConditionMutation(tx,{...d,record,remove:true,automaticReason,captureActorRevision:capture});tx.delete(ref);prepared.write();});}

test('real owner casting pays one spell action and activation/application retains native values without damage or an attack',async()=>{
 const f=await seed(),before=await retained('enemy');await pay(f);const turn=await read('combatTurns','caster-token');assert.equal(turn.actionsRemaining,0);assert.equal((await retained()).magic.slotUsage,undefined);await applySpellOutcome(deps());assert.equal((await retained('enemy')).combat.currentHp,before.combat.currentHp);const effect=normalizeEffectInstance({...await read('effects',effectId),id:effectId});assert.equal(effect.spell.activation.turn.threshold,2);assert.equal(effect.spell.concentrationActorKey,'characters:caster');assert.equal((await retained()).combat.spellOutcomes[0].attack,null);
});
test('two DMs record the first qualifying attack once, consuming the benefit and original concentration atomically',async()=>{
 const f=await activate();await nextCaster();const request=await attack(f),results=await Promise.all([recordAttackRoll(deps(request.id)),recordAttackRoll(deps(request.id,{db:client()}))]);assert.equal(results.filter(row=>!row.alreadyRolled).length,1);assert.equal(results[0].roll.mode,'advantage');assert.deepEqual(results[0].roll.consumedEffectIds,[effectId]);assert.equal(await read('effects',effectId),undefined);assert.equal((await retained()).combat.concentration,null);assert.equal((await retained('enemy')).combat.effectConditions[effectId],undefined);
});
test('same-turn and other-target attacks leave the next-turn benefit pending',async()=>{
 const f=await activate(),same=await attack(f);assert.equal((await recordAttackRoll(deps(same.id))).roll.mode,'normal');assert(await read('effects',effectId));await nextCaster();const other=await attack(f,'ally-token');assert.equal((await recordAttackRoll(deps(other.id,{unitId:'ally-token'}))).roll.mode,'normal');assert(await read('effects',effectId));const qualifying=await attack(f);assert.equal((await recordAttackRoll(deps(qualifying.id))).roll.mode,'advantage');await retained();
});
test('an externally resolved miss acknowledges and consumes the one-use benefit with no extra HP changes',async()=>{
 const f=await activate();await nextCaster();const request=await attack(f);await assert.rejects(applySpellOutcome(deps(request.id,{decisions:{'target-token':{outcome:'miss'}}})),/Confirm that this external attack/);await applySpellOutcome(deps(request.id,{decisions:{'target-token':{outcome:'miss',acknowledgeModifiers:true}}}));assert.equal(await read('effects',effectId),undefined);assert.equal((await retained()).combat.concentration,null);assert.equal((await retained('enemy')).combat.currentHp,30);
});
test('next-turn end expiry clears the effect and original concentration while retaining native actor data',async()=>{
 await activate();await nextCaster();await nextTurn('target-token');await cleanup('turn-duration-expired');assert.equal(await read('effects',effectId),undefined);assert.equal((await retained()).combat.concentration,null);assert.equal((await retained('enemy')).combat.effectConditions[effectId],undefined);
});
test('replacement concentration survives automatic cleanup of the older paid benefit',async()=>{
 await activate();const actor=await retained();await updateDoc(doc(client(),'rooms',ROOM,'characters','caster'),{'combat.concentration':{spellId:'new-spell',startedAtMillis:123},revision:actor.revision+1});await cleanup('concentration-ended');assert.equal((await retained()).combat.concentration.spellId,'new-spell');assert.equal(await read('effects',effectId),undefined);
});
test('missing initiative prevents payment and players cannot record the authoritative attack roll',async()=>{
 const f=await seed(),actor=await retained();await updateDoc(doc(client(),'rooms',ROOM),{initiativeState:{combatActive:false}});await assert.rejects(pay(f),/tracked initiative/);assert.deepEqual((await retained()).combat.concentration,actor.combat.concentration);assert.equal(await read('combatTurns','caster-token'),undefined);
 await env.clearFirestore();const next=await activate();await nextCaster();const request=await attack(next);await assert.rejects(recordAttackRoll(deps(request.id,{db:client(OWNER),userUid:OWNER})),/Only the current room DM/);assert(await read('effects',effectId));
});
