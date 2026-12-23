import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,runTransaction,serverTimestamp,Timestamp,updateDoc} from 'firebase/firestore';
import {levelOneSenseMemory} from './fixtures/level1-senses.mjs';
import {recordGuidedSpellDecision} from '../spells/guidedSpellPersistence.js';
import {recordControlledCantripAction} from '../spells/controlledCantripPersistence.js';
let env;const ROOM='PROJECTILES';
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);env=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>env?.cleanup());beforeEach(async()=>env.clearFirestore());
const client=(uid='dm')=>env.authenticatedContext(uid).firestore();
const read=async(...path)=>(await getDoc(doc(client(),'rooms',ROOM,...path))).data();
const deps=(db=client(),extra={})=>({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'dm',sourceKind:'characters',sourceActorId:'caster',requestId:'sense-cast',commandId:'observe-once',operation:'observe',summary:'The DM reviewed actual range and barriers and recorded only the safe shared finding.',reviewedRules:true,...extra});
async function seed(id){const f=levelOneSenseMemory(id);await f.pay();await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,raw]of f.store){const value={...raw};if(path.includes('/characters/')){delete value.id;value.roomCode=ROOM;value.combat={...value.combat,nativeTime:Timestamp.fromMillis(123),nativeRef:doc(db,'rooms',ROOM)};}if(path==='rooms/'+ROOM)value.roomCode=ROOM;await setDoc(doc(db,...path.split('/')),value);}await setDoc(doc(db,'rooms',ROOM,'players','owner'),{uid:'owner',role:'player'});});await recordGuidedSpellDecision(deps(client(),{commandId:'activate-sense',outcome:'ongoing',operation:undefined}));return f;}
for(const id of ['detect-magic','detect-evil-and-good','detect-poison-and-disease'])test(id+' real protected observations replay once, preserve native data and cannot be approved by owners',async()=>{
 await seed(id);const operation=id==='detect-magic'?'presence':'observe';await assert.rejects(recordControlledCantripAction(deps(client('owner'),{operation})));await assert.rejects(recordControlledCantripAction(deps(client('owner'),{operation,userUid:'owner'})));
 const result=await Promise.all([recordControlledCantripAction(deps(client(),{operation})),recordControlledCantripAction(deps(client(),{operation}))]);assert.equal(result.filter(row=>!row.alreadyRecorded).length,1);assert.equal((await read()).controlledCantripEvents.length,1);const caster=await read('characters','caster');assert.equal(caster.magic.slotUsage.normal[1],1);assert.equal(caster.combat.nativeTime.toMillis(),123);assert.equal(caster.combat.nativeRef.path,'rooms/'+ROOM);assert.equal(caster.combat.concentration.spellId,id);assert.equal((await read('characters','enemy')).combat.currentHp,10);
 await env.withSecurityRulesDisabled(context=>updateDoc(doc(context.firestore(),'rooms',ROOM),{worldTime:700}));await assert.rejects(recordControlledCantripAction(deps(client(),{operation,commandId:'expired'})),/ended/);await recordGuidedSpellDecision(deps(client(),{sync:true,commandId:'expire-sense'}));assert.equal((await read('characters','caster')).combat.concentration,null);assert.equal((await read('characters','caster')).combat.spellOutcomes[0].guided.status,'expired');
});
test('a DM context note cannot use a now-private caster and never copies a hidden target record',async()=>{
 const f=await seed('detect-magic');await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();await updateDoc(doc(db,'rooms',ROOM,'tokens','caster-token'),{visibility:'dm'});await setDoc(doc(db,'rooms',ROOM,'dmTokens','hidden'),{id:'hidden',name:'Hidden secret creature',ownerUid:'dm',visibility:'dm',x:12,y:12});});
 await assert.rejects(recordControlledCantripAction(deps(client(),{operation:'presence',contextReview:'A note must not override private source scope.'})),/public caster/);assert.equal((await read()).controlledCantripEvents,undefined);assert.equal((await read('characters','caster')).combat.spellOutcomes[0].guided.status,'active');assert.equal(f.spell.id,'detect-magic');
});
