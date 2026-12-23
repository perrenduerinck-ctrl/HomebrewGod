import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,runTransaction,serverTimestamp,Timestamp,updateDoc} from 'firebase/firestore';
import {levelOneWardMemory} from './fixtures/level1-wards.mjs';
import {recordGuidedSpellDecision} from '../spells/guidedSpellPersistence.js';
import {recordControlledCantripAction} from '../spells/controlledCantripPersistence.js';
let env;const ROOM='PROJECTILES';
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);env=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>env?.cleanup());beforeEach(async()=>env.clearFirestore());
const client=(uid='dm')=>env.authenticatedContext(uid).firestore();
const read=async(...path)=>(await getDoc(doc(client(),'rooms',ROOM,...path))).data();
const deps=(db=client(),extra={})=>({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'dm',sourceKind:'characters',sourceActorId:'caster',requestId:'ward-cast',commandId:'entry-once',operation:'trigger-review',summary:'The DM checked the original fixed ward, actual entry, exclusions and notification range. Secret details remain private.',reviewedRules:true,...extra});
async function seed(modeId){const f=levelOneWardMemory();await f.finish({modeId});await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,raw]of f.store){const value={...raw};if(path.includes('/characters/')){delete value.id;value.roomCode=ROOM;value.combat={...value.combat,nativeTime:Timestamp.fromMillis(123),nativeRef:doc(db,'rooms',ROOM)};}if(path==='rooms/'+ROOM)value.roomCode=ROOM;await setDoc(doc(db,...path.split('/')),value);}await setDoc(doc(db,'rooms',ROOM,'players','owner'),{uid:'owner',role:'player'});});await recordGuidedSpellDecision(deps(client(),{commandId:'activate-ward',outcome:'ongoing'}));return f;}
for(const modeId of ['mental-ward','audible-ward'])test('Alarm '+modeId+' protected trigger races once, preserves SDK values and expires independently of caster concentration',async()=>{
 await seed(modeId);await assert.rejects(recordControlledCantripAction(deps(client('owner'),{userUid:'owner'})));await assert.rejects(recordControlledCantripAction(deps(client('owner'))));
 const result=await Promise.all([recordControlledCantripAction(deps()),recordControlledCantripAction(deps())]);assert.equal(result.filter(row=>!row.alreadyRecorded).length,1);assert.equal((await read()).controlledCantripEvents.length,1);const caster=await read('characters','caster');assert.equal(caster.magic.slotUsage.normal[1],1);assert.equal(caster.combat.nativeTime.toMillis(),123);assert.equal(caster.combat.nativeRef.path,'rooms/'+ROOM);assert.equal(caster.combat.spellOutcomes[0].guided.mode.mode.id,modeId);
 await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();await updateDoc(doc(db,'rooms',ROOM),{worldTime:28960});await updateDoc(doc(db,'rooms',ROOM,'characters','caster'),{'combat.concentration':{spellId:'bless',startedAtMillis:999}});});await assert.rejects(recordControlledCantripAction(deps(client(),{commandId:'late'})),/ended/);await recordGuidedSpellDecision(deps(client(),{sync:true,commandId:'expire-ward'}));const done=await read('characters','caster');assert.equal(done.combat.spellOutcomes[0].guided.status,'expired');assert.equal(done.combat.concentration.spellId,'bless');assert.equal((await read()).controlledCantripEvents.length,1);
});
test('passive Alarm records no hidden caster-body data after moving and does not borrow its turn',async()=>{
 await seed('mental-ward');await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();await updateDoc(doc(db,'rooms',ROOM,'tokens','caster-token'),{visibility:'dm',sceneId:'secret',linkedCharacterId:'other',name:'HIDDEN BODY'});await updateDoc(doc(db,'rooms',ROOM,'characters','caster'),{conditions:['unconscious']});});await recordControlledCantripAction(deps());assert(!JSON.stringify((await read()).controlledCantripEvents).includes('HIDDEN BODY'));assert.equal((await read('characters','caster')).combat.spellOutcomes[0].guided.context.mapId,'map');assert.equal((await getDoc(doc(client(),'rooms',ROOM,'combatTurns','caster-token'))).exists(),false);
});
