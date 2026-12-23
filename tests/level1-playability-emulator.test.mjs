import {recordSavingThrow} from '../combat/savingThrowPersistence.js';
// Next-level acceptance evidence; excluded from the cantrip release candidate.
import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,runTransaction,serverTimestamp,Timestamp} from 'firebase/firestore';
import {levelOneMemory} from './fixtures/level1-playability.mjs';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {recordAttackRoll} from '../combat/attackRollPersistence.js';
let env;const ROOM='PROJECTILES';
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);env=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>env?.cleanup());beforeEach(async()=>env.clearFirestore());
const client=(uid='dm')=>env.authenticatedContext(uid).firestore();
const read=async(...path)=>(await getDoc(doc(client(),'rooms',ROOM,...path))).data();
const deps=(db=client(),extra={})=>({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'dm',sourceKind:'characters',sourceActorId:'caster',requestId:'level1-cast',context:{worldTime:100},random:()=>.5,...extra});
for(const id of ['cure-wounds','healing-word','inflict-wounds','magic-missile','guiding-bolt','arms-of-hadar','ray-of-sickness'])test(id+' actual class-paid upcast applies once across two real DM clients and retains native source data',async()=>{
 const f=levelOneMemory(id,{slotLevel:2}),rider=['guiding-bolt','arms-of-hadar','ray-of-sickness'].includes(id);if(rider){f.read('characters','enemy').combat.currentHp=50;f.read('characters','enemy').combat.maxHp=100;}await f.pay();await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,raw]of f.store){const value={...raw};if(path.includes('/characters/')){delete value.id;value.roomCode=ROOM;value.combat={...value.combat,nativeTime:Timestamp.fromMillis(123),nativeRef:doc(db,'rooms',ROOM)};}if(path==='rooms/'+ROOM)value.roomCode=ROOM;await setDoc(doc(db,...path.split('/')),value);}await setDoc(doc(db,'rooms',ROOM,'players','owner'),{uid:'owner',role:'player'});});
 await assert.rejects(applySpellOutcome(deps(client('owner'),{userUid:'owner'})),/Only the current room DM/);
 if(id!=='arms-of-hadar'&&!['cure-wounds','healing-word','magic-missile'].includes(id))await recordAttackRoll(deps(client(),{unitId:'target-token',options:{armorClass:10,nearbyThreat:false}}));
 if(id==='arms-of-hadar')await recordSavingThrow(deps(client(),{targetId:'target-token',options:{bonus:0},random:()=>0}));
 const results=await Promise.all([applySpellOutcome(deps()),applySpellOutcome(deps(client()))]);assert.equal(results.filter(row=>!row.alreadyApplied).length,1);
 const source=await read('characters','caster'),target=await read('characters','enemy');assert.equal(source.magic.slotUsage.normal[2],1);assert.equal(source.combat.spellOutcomes[0].status,'applied');assert.equal(source.combat.nativeTime.toMillis(),123);assert.equal(source.combat.nativeRef.path,'rooms/'+ROOM);assert.equal(target.combat.nativeTime.toMillis(),123);
 const hp=target.combat.currentHp;if(id==='cure-wounds'||id==='healing-word')assert(hp>10);else assert(hp<(rider?50:10));if(rider)assert.equal(Object.keys(target.combat.effectConditions||{}).length,1);assert.equal((await applySpellOutcome(deps())).alreadyApplied,true);assert.equal((await read('characters','enemy')).combat.currentHp,hp);
});
