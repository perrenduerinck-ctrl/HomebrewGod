import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {mutateActorDocument} from '../combat/actorDocumentMutation.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../combat/actionEconomy.js';
import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,runTransaction,serverTimestamp,Timestamp,GeoPoint,updateDoc} from 'firebase/firestore';
import {controlledCantripMemory} from './fixtures/controlled-cantrips.mjs';
import {recordGuidedSpellDecision} from '../spells/guidedSpellPersistence.js';
import {recordControlledCantripAction} from '../spells/controlledCantripPersistence.js';
import {recordAttackRoll} from '../combat/attackRollPersistence.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
let env;const ROOM='PROJECTILES';
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);env=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>env?.cleanup());beforeEach(async()=>env.clearFirestore());
const client=(uid='dm')=>env.authenticatedContext(uid).firestore();
const read=async(...path)=>(await getDoc(doc(client(),'rooms',ROOM,...path))).data();
const deps=(db=client(),extra={})=>({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'dm',sourceKind:'characters',sourceActorId:'caster',random:()=>.5,...extra});
async function seed(initial=false,unpaid=false){
 const f=controlledCantripMemory('produce-flame',{level:5,modeId:initial?'hurl-now':'held-flame'});if(!unpaid)await f.pay();if(!unpaid&&!initial){await f.activate();f.nextTurn('target-token');f.nextTurn('caster-token');}
 await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,raw]of f.store){const value={...raw};if(path.includes('/characters/')){delete value.id;value.roomCode=ROOM;value.combat={...value.combat,nativeTime:Timestamp.fromMillis(123),nativePoint:new GeoPoint(1,2),nativeRef:doc(db,'rooms',ROOM)};}if(path==='rooms/'+ROOM)value.roomCode=ROOM;await setDoc(doc(db,...path.split('/')),value);}await setDoc(doc(db,'rooms',ROOM,'players','owner'),{uid:'owner',role:'player'});});return f;
}
const launch=(db=client(),extra={})=>recordControlledCantripAction({...deps(db),requestId:'controlled-cast',commandId:'hurl-one',operation:'hurl',targetTokenId:'target-token',reviewedDistanceFeet:20,summary:'The DM checked actual range and target; hurled the original flame and removed its map light.',reviewedRules:true,...extra});
for(const initial of [false,true])test((initial?'initial':'later')+' real multiplayer hurl spends once, keeps native data, and applies one saved attack',async()=>{
 await seed(initial);
 const activate=db=>recordGuidedSpellDecision({...deps(db),requestId:'controlled-cast',commandId:'initial-hurl',outcome:'resolved',targetTokenId:'target-token',reviewedDistanceFeet:20,summary:'The DM reviewed the creature, range and path and hurled during the original cast.',reviewedRules:true});
 const outcomes=await Promise.all(initial?[activate(client()),activate(client())]:[launch(client()),launch(client())]);assert.equal(outcomes.filter(row=>initial?row.changed:!row.alreadyRecorded).length,1);
 const source=await read('characters','caster'),attack=source.combat.spellOutcomes.find(row=>row.controlledAttackUse);assert(attack);assert.equal(source.combat.spellOutcomes.find(row=>row.id==='controlled-cast').guided.status,'completed');assert.equal((await read()).controlledCantripEvents.length,1);assert.equal((await read('combatTurns','caster-token')).actionsRemaining,0);assert.equal(source.combat.nativeTime.toMillis(),123);assert.equal(source.combat.nativeRef.path,'rooms/'+ROOM);
 const options=deps(client(),{requestId:attack.id,unitId:'target-token',options:{armorClass:10,nearbyThreat:false}});await assert.rejects(recordAttackRoll({...options,db:client('owner'),userUid:'owner'}),/Only the current room DM/);
 const rolls=await Promise.all([recordAttackRoll(options),recordAttackRoll({...options,db:client()})]);assert.equal(rolls.filter(row=>!row.alreadyRolled).length,1);
 const apply=()=>applySpellOutcome(deps(client(),{requestId:attack.id,context:{worldTime:100}}));await apply();assert.equal((await read('characters','enemy')).combat.currentHp,22);assert.equal((await apply()).alreadyApplied,true);assert.equal((await read('characters','enemy')).combat.currentHp,22);
});
test('real owners cannot launch or impersonate approval and stale/private targets preserve the held flame and action',async()=>{
 await seed();await assert.rejects(launch(client('owner')));await assert.rejects(launch(client('owner'),{userUid:'owner'}));
 await env.withSecurityRulesDisabled(context=>updateDoc(doc(context.firestore(),'rooms',ROOM,'tokens','target-token'),{visibility:'dm'}));await assert.rejects(launch(),/public creature/);assert.equal((await read()).controlledCantripEvents,undefined);assert.equal((await read('characters','caster')).combat.spellOutcomes[0].guided.status,'active');
});
test('real history signature prevents changed damage from being rolled or applied',async()=>{
 await seed();await launch();const actor=await read('characters','caster'),attack=actor.combat.spellOutcomes.find(row=>row.controlledAttackUse);attack.damage[0].rolls=[6,6];attack.damage[0].total=12;
 await env.withSecurityRulesDisabled(context=>updateDoc(doc(context.firestore(),'rooms',ROOM,'characters','caster'),{combat:actor.combat}));
 await assert.rejects(recordAttackRoll(deps(client(),{requestId:attack.id,unitId:'target-token',options:{armorClass:10,nearbyThreat:false}})),/protected attack receipt/);await assert.rejects(applySpellOutcome(deps(client(),{requestId:attack.id,decisions:{'target-token':{outcome:'hit'}}})),/protected attack receipt/);assert.equal((await read('characters','enemy')).combat.currentHp,30);
});

test('a real owner payment captures original scaling and class statistics before protected initial resolution',async()=>{
 const f=await seed(true,true),db=client('owner'),request=f.create();
 await runTransaction(db,async tx=>{const roomRef=doc(db,'rooms',ROOM),sourceRef=doc(db,'rooms',ROOM,'characters','caster'),turnRef=doc(db,'rooms',ROOM,'combatTurns','caster-token'),[roomSnap,sourceSnap,turnSnap]=await Promise.all([tx.get(roomRef),tx.get(sourceRef),tx.get(turnRef)]),room=roomSnap.data(),before=sourceSnap.data(),slot=getCharacterSpellSlotOptions({...before,id:'caster'},f.spell).find(row=>row.castingSourceId==='warlock'),after=mutateActorDocument(before,{actorId:'caster',context:{room},mutate:actor=>applyConfirmedSpellCast(actor,f.spell,{...slot,outcomeRequest:request},{worldTime:room.worldTime})}),synced=synchronizeActionEconomy(turnSnap.exists()?turnSnap.data():{},room.initiativeState,'caster-token'),paid=applyActionEconomyCommand(hydrateActorSpellTurnState(synced,before.combat?.spellTurnState,synced.turnKey),{type:'spell',resource:'action',spellLevel:0,actorUid:'owner'});after.combat.spellTurnState=toActorSpellTurnState(paid);tx.update(sourceRef,{combat:after.combat,magic:after.magic,revision:before.revision+1,updatedAt:serverTimestamp()});tx.set(turnRef,{...toCombatTurnDocument(paid),updatedAt:serverTimestamp()});});
 const saved=await read('characters','caster');assert.equal(saved.combat.spellOutcomes[0].guided.mode.mode.control.attack.capture.formula,'2d8');assert.equal(saved.combat.spellOutcomes[0].guided.castingStats.attackBonus,7);assert.equal((await read('combatTurns','caster-token')).actionsRemaining,0);
 await recordGuidedSpellDecision({...deps(),requestId:'controlled-cast',commandId:'actual-initial',outcome:'resolved',targetTokenId:'target-token',reviewedDistanceFeet:20,summary:'Original paid cast hurls at the reviewed creature.',reviewedRules:true});assert.equal((await read()).controlledCantripEvents.length,1);
});
