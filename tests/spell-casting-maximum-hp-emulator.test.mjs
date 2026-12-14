import test,{before,after,beforeEach} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,collection,query,where,getDocs,getDoc,setDoc,updateDoc,deleteDoc,runTransaction,serverTimestamp} from 'firebase/firestore';
import {createTokenSystem} from '../tokens/index.js';
import {grantSpellMaximumHp} from '../spells/spellMaximumHp.js';
import {settleSpellcastingMaximumHp} from '../spells/spellCastingMaximumHp.js';
import {mutateActorDocument} from '../combat/actorDocumentMutation.js';
import {applyConfirmedSpellCast,getCharacterSpellSlotOptions} from '../combat/characterCombatCommands.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {reactionSdkValues,assertReactionSdkValues} from './fixtures/spell-reaction-sdk-values.mjs';
let env;const ROOM='CASTING-HP',DM='casting-dm',PLAYER='casting-player';
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);env=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});after(async()=>env?.cleanup());beforeEach(async()=>env.clearFirestore());
const client=(uid=DM)=>env.authenticatedContext(uid).firestore(),read=async(path=[],db=client())=>(await getDoc(doc(db,'rooms',ROOM,...path))).data();
async function seed(){await env.withSecurityRulesDisabled(async c=>{
 const db=c.firestore(),sdk=reactionSdkValues(db,ROOM),actor={roomCode:ROOM,ownerUid:PLAYER,revision:1,level:11,identity:{name:'Caster',size:'medium'},abilities:{scores:{dex:14}},combat:{currentHp:100,maxHp:100,temporaryHp:7,armorClass:15,baseSpeed:{walk:30},concentration:{spellId:'bless'},...sdk},magic:{knownSpellIds:['fireball'],preparedSpellIds:['fireball'],slots:{3:1}}};
 grantSpellMaximumHp(actor.combat,{id:'expired-bonus',castId:'grant',spellId:'adjustment',sourceActorKey:'characters:other',kind:'increase',amount:20,startsAtWorldTime:100,expiresAtWorldTime:200,removalTags:[]},{ownerKey:'characters:hero',worldTime:100});actor.combat.currentHp=115;
 const body={id:'body',name:'Caster',ownerUid:PLAYER,sourceType:'character',linkedCharacterId:'hero',linkedCharacterRevision:1,visibility:'shared',currentHp:115,maxHp:120,hp:{current:115,maximum:120,...sdk}};
 for(const [path,value]of [[[],{roomCode:ROOM,dmUid:DM,worldTime:200}],[['players',PLAYER],{uid:PLAYER,role:'player'}],[['characters','hero'],actor],[['tokens','body'],body],[['tokens','other-owner'],{...body,id:'other-owner',ownerUid:DM}]])await setDoc(doc(db,'rooms',ROOM,...path),value);
});}
async function pay(){const db=client(PLAYER),ref=doc(db,'rooms',ROOM,'characters','hero');await runTransaction(db,async tx=>{
 const [source,room,body]=await Promise.all([tx.get(ref),tx.get(doc(db,'rooms',ROOM)),tx.get(doc(db,'rooms',ROOM,'tokens','body'))]),before=source.data(),spell=getDefaultSpellById('fireball'),selection=getCharacterSpellSlotOptions(before,spell).find(row=>row.level===3),next=mutateActorDocument(before,{actorId:'hero',mutate:remote=>applyConfirmedSpellCast(remote,spell,selection)});
 settleSpellcastingMaximumHp(next,{...body.data(),id:'body'},{actorId:'hero',worldTime:room.data().worldTime});tx.update(ref,{combat:next.combat,magic:next.magic,revision:before.revision+1});
});return read(['characters','hero']);}
function tokens(uid=PLAYER,overrides={}){return createTokenSystem({autoInit:false,db:client(uid),doc,collection,query,where,getDocs,runTransaction,serverTimestamp,getCurrentRoomCode:()=>ROOM,getCurrentRoomData:()=>({}),getCurrentUserUid:()=>uid,getCurrentIsDM:()=>uid===DM,...overrides});}

test('owner casting expires its bonus with one payment; actual token sync obeys current permissions and retains SDK fields',async()=>{
 await seed();const paid=await pay();assert.equal(paid.combat.currentHp,100);assert.equal(paid.combat.maxHp,100);assert.equal(paid.combat.temporaryHp,7);assert.equal(paid.combat.pendingConcentrationCheck,undefined);assert.equal(paid.magic.slotUsage.normal[3],1);assertReactionSdkValues(paid.combat,ROOM);
 assert.equal((await read(['tokens','body'])).maxHp,120);const result=await tokens().syncLinkedCharacterTokens({...paid,id:'hero'});assert.equal(result.updatedCount,1);assert.equal(result.skippedCount,1);const body=await read(['tokens','body']);assert.equal(body.currentHp,100);assert.equal(body.maxHp,100);assertReactionSdkValues(body.hp,ROOM);assert.equal((await read(['tokens','other-owner'])).maxHp,120);
 const dmResult=await tokens(DM).syncLinkedCharacterTokens({...paid,id:'hero'});assert.equal(dmResult.updatedCount,2);assert.equal((await read(['tokens','other-owner'])).maxHp,100);await assert.rejects(pay());assert.equal((await read(['characters','hero'])).magic.slotUsage.normal[3],1);
});
test('later wounds win over the paid casting snapshot used by the caller',async()=>{await seed();const paid=await pay();await updateDoc(doc(client(),'rooms',ROOM,'characters','hero'),{'combat.currentHp':79,revision:3});await tokens().syncLinkedCharacterTokens({...paid,id:'hero'});const body=await read(['tokens','body']);assert.equal(body.currentHp,79);assert.equal(body.linkedCharacterRevision,3);});
for(const patch of [{linkedCharacterId:'different'},{spellForm:{id:'form'}},{linkedMonsterId:'different'},{ownerUid:DM},{visibility:'dm'}])test('a query-time alias change is checked again before writing '+JSON.stringify(patch),async()=>{
 await seed();const paid=await pay();let changed=false;const getCandidates=async q=>{const snapshots=await getDocs(q);if(!changed){changed=true;if(patch.visibility==='dm'){const old=await read(['tokens','body']);await setDoc(doc(client(),'rooms',ROOM,'dmTokens','body'),{...old,...patch});await deleteDoc(doc(client(),'rooms',ROOM,'tokens','body'));}else await updateDoc(doc(client(),'rooms',ROOM,'tokens','body'),patch);}return snapshots;};
 const result=await tokens(PLAYER,{getDocs:getCandidates}).syncLinkedCharacterTokens({...paid,id:'hero'});assert.equal(result.updatedCount,0);const body=await read([patch.visibility==='dm'?'dmTokens':'tokens','body']);if(patch.visibility==='dm')await assert.rejects(read(['dmTokens','body'],client(PLAYER)),/permission|PERMISSION_DENIED/i);assert.equal(body.currentHp,115);assert.equal(body.maxHp,120);for(const [key,value]of Object.entries(patch))assert.deepEqual(body[key],value);
});
test('two refreshes never restore a stale HP value or spend another resource',async()=>{await seed();const paid=await pay();await Promise.all([tokens().syncLinkedCharacterTokens({...paid,id:'hero'}),tokens().syncLinkedCharacterTokens({...paid,id:'hero'})]);assert.equal((await read(['tokens','body'])).currentHp,100);assert.equal((await read(['characters','hero'])).magic.slotUsage.normal[3],1);});
test('unknown casting clocks roll back payment and HP together',async()=>{await seed();for(const worldTime of [null,'200',99]){await updateDoc(doc(client(),'rooms',ROOM),{worldTime});await assert.rejects(pay());assert.equal((await read(['characters','hero'])).magic.slotUsage,undefined);assert.equal((await read(['characters','hero'])).combat.maxHp,120);}});
