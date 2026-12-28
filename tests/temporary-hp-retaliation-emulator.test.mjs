import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,getDocs,collection,runTransaction,serverTimestamp,Timestamp} from 'firebase/firestore';
import {temporaryHpRetaliationMemory} from './fixtures/temporary-hp-retaliation.mjs';
import {applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {mutateActorDocument} from '../combat/actorDocumentMutation.js';
import {prepareSpellRiderTurnCastingGuard} from '../combat/spellRiderTurnCasting.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../combat/actionEconomy.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {queueSpellOutcome} from '../spells/spellOutcomes.js';
import {endTemporaryHpEffect} from '../spells/spellTemporaryHpPersistence.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';

let env;const ROOM='PROJECTILES';
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);env=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>env?.cleanup());beforeEach(async()=>env.clearFirestore());
const client=(uid='dm')=>env.authenticatedContext(uid).firestore();
const deps=(db=client(),userUid='dm')=>({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid,sourceKind:'characters',sourceActorId:'caster',requestId:'icy-armor'});
const read=async(...path)=>(await getDoc(doc(client(),'rooms',ROOM,...path))).data();
const effects=async()=>(await getDocs(collection(client(),'rooms',ROOM,'effects'))).docs.map(value=>normalizeEffectInstance({...value.data(),id:value.id}));
const native=actor=>{assert(actor.combat.nativeStamp instanceof Timestamp);assert.equal(actor.combat.nativeStamp.toMillis(),3456);assert.equal(actor.combat.nativeRef.path,'rooms/'+ROOM);};
async function seed({slotLevel=1}={}){
 const f=temporaryHpRetaliationMemory({slotLevel,catalog:true});
 await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,raw] of f.store){const value={...raw};if(path.includes('/characters/')){delete value.id;value.roomCode=ROOM;value.combat={...value.combat,nativeStamp:Timestamp.fromMillis(3456),nativeRef:doc(db,'rooms',ROOM)};}if(path==='rooms/'+ROOM)value.roomCode=ROOM;await setDoc(doc(db,...path.split('/')),value);}await setDoc(doc(db,'rooms',ROOM,'players','owner'),{uid:'owner',role:'player'});});return f;
}
async function pay(f){const db=client('owner'),request=f.create();await runTransaction(db,async tx=>{const actorRef=doc(db,'rooms',ROOM,'characters','caster'),turnRef=doc(db,'rooms',ROOM,'combatTurns','caster-token'),[actorSnap,turnSnap,roomSnap]=await Promise.all([tx.get(actorRef),tx.get(turnRef),tx.get(doc(db,'rooms',ROOM))]),room=roomSnap.data(),before=actorSnap.data(),after=mutateActorDocument(before,{actorId:'caster',context:{room},mutate:actor=>applyConfirmedSpellCast(actor,f.spell,{...f.slot,outcomeRequest:request},{worldTime:room.worldTime})}),synced=synchronizeActionEconomy(turnSnap.exists()?turnSnap.data():{},room.initiativeState,'caster-token'),economy=applyActionEconomyCommand(hydrateActorSpellTurnState(synced,before.combat.spellTurnState,synced.turnKey),{type:'spell',resource:'action',spellLevel:f.slot.level,actorUid:'owner'});await prepareSpellRiderTurnCastingGuard(tx,{...deps(db,'owner'),before,after,sourceActorId:'caster',token:f.caster,room});after.combat.spellTurnState=toActorSpellTurnState(economy);tx.update(actorRef,{combat:after.combat,magic:after.magic,revision:before.revision+1,updatedAt:serverTimestamp()});tx.set(turnRef,{...toCombatTurnDocument(economy),updatedAt:serverTimestamp()});});}
const apply=(extra={})=>applySpellOutcome({...deps(),...extra});
async function active(options){const f=await seed(options);await pay(f);await apply();return f;}
async function queueHit(f,options){const request=f.attack(options),db=client(),ref=doc(db,'rooms',ROOM,'characters','enemy');await runTransaction(db,async tx=>{const snapshot=await tx.get(ref),actor=snapshot.data();queueSpellOutcome(actor,request);tx.update(ref,{combat:actor.combat,revision:actor.revision+1});});return {sourceActorId:'enemy',requestId:request.id,decisions:Object.fromEntries((request.units.length?request.units:[{id:f.caster.id}]).map(row=>[row.id,{outcome:'hit',attackReviewNote:'The DM confirmed this actual melee hit.'}]))};}

for(const level of [1,2])test('canonical Armor of Agathys owner payment and two-DM application preserve selected slot, action and SDK fields, level '+level,async()=>{
 const f=await seed({slotLevel:level});await pay(f);const result=await Promise.all([apply(),apply()]);assert.equal(result.filter(row=>row.alreadyApplied).length,1);const caster=await read('characters','caster'),effect=(await effects())[0],turn=await read('combatTurns','caster-token');assert.equal(caster.magic.slotUsage.normal[level],1);assert.equal(caster.combat.temporaryHp,level*5);assert.equal(effect.spell.temporaryHpRetaliation.amount,level*5);assert.equal(effect.duration.expiresAtWorldTime,3700);assert.equal(turn.actionsRemaining,0);assert.equal(turn.bonusActionsRemaining,1);assert.equal(turn.reactionAvailable,true);native(caster);native(await read('characters','enemy'));
});

test('two DMs save and apply exactly one final-hit retaliation after automatic pool cleanup',async()=>{
 const f=await active(),effect=(await effects())[0],args=await queueHit(f);const result=await Promise.all([apply(args),apply(args)]);assert.equal(result.filter(row=>row.alreadyApplied).length,1);const room=await read(),event=room.spellTemporaryHpRetaliations[0];assert.equal(room.spellTemporaryHpRetaliations.length,1);assert.equal(event.remainingBeforeHit,5);assert.equal((await read('characters','caster')).combat.currentHp,28);assert.equal((await read('characters','caster')).combat.temporaryHp,0);await endTemporaryHpEffect({...deps(),effectId:effect.id});assert.equal((await effects()).length,0);
 const applied=await Promise.all([apply({requestId:event.request.id}),apply({requestId:event.request.id})]);assert.equal(applied.filter(row=>row.alreadyApplied).length,1);assert.equal((await read('characters','enemy')).combat.currentHp,27);assert.equal((await read()).spellTemporaryHpRetaliations[0].status,'applied');native(await read('characters','caster'));native(await read('characters','enemy'));assert.equal((await read('characters','caster')).magic.slotUsage.normal[1],1);assert.equal((await read('combatTurns','caster-token')).reactionAvailable,true);
});

test('individual melee hits stop triggering when the original pool runs out, even within one packet',async()=>{
 const f=await active(),args=await queueHit(f,{units:3,damage:'3'});await apply(args);const rows=(await read()).spellTemporaryHpRetaliations;assert.equal(rows.length,2);assert.deepEqual(rows.map(row=>row.remainingBeforeHit),[5,2]);assert.equal((await read('characters','caster')).combat.currentHp,26);
});

for(const defense of ['resistance','immunity'])test('saved retaliation uses cold '+defense+' and one actual concentration damage event',async()=>{
 const f=await active(),db=client(),ref=doc(db,'rooms',ROOM,'characters','enemy'),actor=await read('characters','enemy');await updateDoc(ref,{[defense==='resistance'?'damageResistances':'damageImmunities']:['cold'],combat:{...actor.combat,temporaryHp:0,concentration:{spellId:'attacker-focus',startedAtMillis:12}},revision:actor.revision+1});await apply(await queueHit(f));const event=(await read()).spellTemporaryHpRetaliations[0];await apply({requestId:event.request.id});const target=await read('characters','enemy');assert.equal(target.combat.currentHp,defense==='resistance'?28:30);assert.equal((target.combat.pendingConcentrationChecks||[]).length,defense==='resistance'?1:0);if(defense==='resistance')assert.equal(target.combat.pendingConcentrationChecks[0].damage,2);native(target);
});

test('players cannot forge protected retaliation history or operate the DM result controls',async()=>{
 const f=await active();await apply(await queueHit(f));const row=(await read()).spellTemporaryHpRetaliations[0];await assertFails(updateDoc(doc(client('owner'),'rooms',ROOM),{spellTemporaryHpRetaliations:[]}));await assert.rejects(applySpellOutcome({...deps(client('owner'),'owner'),requestId:row.request.id}),/Only the current room DM/);assert.equal((await read('characters','enemy')).combat.currentHp,30);
});

test('tampered or stripped retaliation requests cannot change target HP even when the owner edits its saved caster',async()=>{
 for(const stripped of [false,true]){await env.clearFirestore();const f=await active();await apply(await queueHit(f));const db=client('owner'),ref=doc(db,'rooms',ROOM,'characters','caster'),actor=(await getDoc(ref)).data(),request=actor.combat.spellOutcomes.find(row=>row.temporaryHpRetaliation);if(stripped){delete request.temporaryHpRetaliation;request.schemaVersion=1;delete request.capabilities;}else{request.targets[0].characterId='caster';}await updateDoc(ref,{combat:actor.combat,revision:actor.revision+1});await assert.rejects(apply({requestId:request.id}),/retaliation|manual resolution/);assert.equal((await read('characters','enemy')).combat.currentHp,30);}
});
