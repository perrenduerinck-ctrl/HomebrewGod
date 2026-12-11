import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,getDocs,collection,query,where,runTransaction,serverTimestamp,Timestamp} from 'firebase/firestore';
import {grantSpellMaximumHp} from '../spells/spellMaximumHp.js';
import {expireCharacterMaximumHp} from '../spells/spellMaximumHpCharacter.js';
import {prepareTokenHpChange,tokenHpOwner,assertTokenHpEditContext,validateTokenHpEditContext} from '../tokens/tokenHp.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {applyMonsterConcentrationEvent} from '../combat/monsterSpellcasting.js';
import {readConcentrationChecks} from '../combat/concentrationChecks.js';
import {normalizeTokenVisibility,tokenCollectionForVisibility,tokenCollectionForRecord} from '../tokens/tokenPrivacy.js';

const ROOM='TOKEN-MAXIMUM',DM='token-dm',PLAYER='token-player';let environment;
const tokenSource=await readFile(new URL('../tokens/index.js',import.meta.url),'utf8'),appSource=await readFile(new URL('../app.js',import.meta.url),'utf8');
const updateSource=tokenSource.slice(tokenSource.indexOf('  async function updateToken('),tokenSource.indexOf('  async function updateTokenElevation('));
const menuSource=appSource.slice(appSource.indexOf('async function adjustTokenHpFromContext('),appSource.indexOf('\nfunction getTokenOperationUserUid()'))
  .replace('"./characterSheet/gameplayState.js"',JSON.stringify(new URL('../characterSheet/gameplayState.js',import.meta.url).href));
const syncSource=tokenSource.slice(tokenSource.indexOf('  async function syncLinkedMonsterTokens('),tokenSource.indexOf('  async function updateToken('));
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);environment=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>environment?.cleanup());beforeEach(async()=>environment.clearFirestore());
const client=(uid=DM)=>environment.authenticatedContext(uid).firestore();
const read=async(path,db=client())=>(await getDoc(doc(db,'rooms',ROOM,...path))).data();
function effect(kind='reduction'){return {id:'effect',castId:'cast',spellId:kind==='reduction'?'harm':'aid',sourceActorKey:'characters:cleric',kind,amount:kind==='reduction'?56:10,startsAtWorldTime:100,expiresAtWorldTime:106,removalTags:['spell-ending']};}
async function seed({kind='reduction',unlinked=false,character=false,concentration=false,worldTime=106}={}){
 const token={id:'body',name:'Patient',ownerUid:DM,visibility:'shared',currentHp:100,maxHp:100,temporaryHp:9,...(character?{linkedCharacterId:'hero'}:unlinked?{}:{linkedMonsterId:'ogre'})};
 const actor={roomCode:ROOM,ownerUid:DM,revision:1,currentHp:500,maxHp:500,...(character?{combat:{currentHp:100,maxHp:100,legacySavedAt:Timestamp.fromMillis(123000)}}:{spellcasting:concentration?{concentration:{spellId:'bless',spellName:'Bless',startedAtMillis:1}}:{}})};
 const state=character?actor.combat:token;
 grantSpellMaximumHp(state,effect(kind),{ownerKey:character?'characters:hero':'tokens:body',...(character?{}:{bodyKey:unlinked?'unlinked':'monsters:ogre'}),worldTime:100});
 if(character){token.currentHp=state.currentHp;token.maxHp=state.maxHp;actor.currentHp=state.currentHp;actor.maxHp=state.maxHp;}
 token.hp={current:token.currentHp,maximum:token.maxHp};
 await environment.withSecurityRulesDisabled(async context=>{
  const db=context.firestore(),rows=[[[],{roomCode:ROOM,dmUid:DM,worldTime}],[['players',PLAYER],{uid:PLAYER,role:'player'}],[['tokens','body'],token]];
  if(!unlinked)rows.push([[character?'characters':'monsters',character?'hero':'ogre'],actor]);
  for(const [path,value] of rows)await setDoc(doc(db,'rooms',ROOM,...path),value);
 });return token;
}
const editContext=(ownerKey='monsters:ogre',editCurrent=true)=>({version:1,ownerKey,formId:'',editCurrent,editMaximum:false});
async function updateActual(patch,{uid=DM}={}){
 const db=client(uid),token={...await read(['tokens','body']),id:'body'},notices=[];
 const deps={db,doc,runTransaction,serverTimestamp,updateDoc,getCurrentRoomCode:()=>ROOM,getCurrentUserUid:()=>uid,getCurrentIsDM:()=>uid===DM,onLinkedActorHpChanged:notice=>notices.push(notice)};
 const dependencies={deps,tokenCache:[token],publicTokenCache:[token],privateTokenCache:[],
  normalizeTokenVisibility,tokenCollectionForVisibility,tokenDocumentReference:(room,row)=>doc(db,'rooms',room,tokenCollectionForRecord(row),row.id),
  normalizeToken:value=>value,renderTokenSnapshot:()=>{},setStatus:()=>{},cloneFirestoreData,prepareTokenHpChange,assertTokenHpEditContext,validateTokenHpEditContext,expireCharacterMaximumHp,applyMonsterConcentrationEvent};
 const update=Function(...Object.keys(dependencies),updateSource+'\nreturn updateToken;')(...Object.values(dependencies));
 return {value:await update('body',patch),notices};
}

test('the actual token editor transaction expires a physical reduction even without concentration state',async()=>{
 await seed();await updateActual({currentHp:80,maxHp:44,hp:{current:80,maximum:44},hpEditContext:editContext()});
 const value=await read(['tokens','body']);assert.equal(value.currentHp,80);assert.equal(value.maxHp,100);assert.equal(value.hp.maximum,100);assert.equal(value.spellMaximumHp.entries.length,0);assert.equal(value.temporaryHp,9);assert.equal(value.hpEditContext,undefined);
});
test('an unrelated editor save preserves newly changed HP instead of restoring the old displayed value',async()=>{
 await seed();await updateDoc(doc(client(),'rooms',ROOM,'tokens','body'),{currentHp:20,'hp.current':20});
 await updateActual({name:'Renamed patient',currentHp:44,maxHp:44,hpEditContext:editContext('monsters:ogre',false)});
 const value=await read(['tokens','body']);assert.equal(value.name,'Renamed patient');assert.equal(value.currentHp,20);assert.equal(value.maxHp,100);assert.equal(value.hpEditContext,undefined);
});
test('expiration clamping does not create a false monster concentration save',async()=>{
 await seed({kind:'increase',concentration:true});await updateDoc(doc(client(),'rooms',ROOM,'tokens','body'),{currentHp:105,'hp.current':105});
 await updateActual({currentHp:100,hpEditContext:editContext()});
 assert.equal((await read(['tokens','body'])).maxHp,100);assert.equal((await read(['monsters','ogre'])).spellcasting.pendingConcentrationCheck,undefined);
});
test('unlinked physical HP and its ledger commit even though no actor update is needed',async()=>{
 await seed({unlinked:true});await updateActual({currentHp:80,hpEditContext:editContext('unlinked')});
 const value=await read(['tokens','body']);assert.equal(value.currentHp,80);assert.equal(value.maxHp,100);assert.equal(value.spellMaximumHp.history[0].reason,'expired');
});
test('the actual linked-character edit uses fresh actor HP, preserves legacy dates and removes request-only context',async()=>{
 await seed({character:true});await environment.withSecurityRulesDisabled(async context=>{
  await updateDoc(doc(context.firestore(),'rooms',ROOM,'characters','hero'),{'combat.currentHp':20,currentHp:20});
 });
 await updateActual({name:'Hero renamed',currentHp:44,maxHp:44,hpEditContext:editContext('characters:hero',false)});
 const actor=await read(['characters','hero']),value=await read(['tokens','body']);
 assert.equal(actor.combat.currentHp,20);assert.equal(actor.combat.maxHp,100);assert.equal(actor.combat.legacySavedAt.toMillis(),123000);assert.equal(value.currentHp,20);assert.equal(value.maxHp,100);assert.equal(actor.revision,2);assert.equal(value.hpEditContext,undefined);
});
test('malformed clocks, changed owners and ordinary players cannot partially save an HP edit',async()=>{
 await seed({worldTime:null});const before=await read(['tokens','body']);
 await assert.rejects(updateActual({name:'Must not persist',currentHp:10,hpEditContext:editContext()}),/campaign time/);assert.deepEqual(await read(['tokens','body']),before);
 await updateDoc(doc(client(),'rooms',ROOM),{worldTime:106});await assert.rejects(updateActual({currentHp:10,hpEditContext:editContext('monsters:other')}),/creature or body changed/);
 await assert.rejects(updateActual({currentHp:10},{uid:PLAYER}),/Only the room DM/);
 await assertFails(updateDoc(doc(client(PLAYER),'rooms',ROOM,'tokens','body'),{currentHp:10}));assert.deepEqual(await read(['tokens','body']),before);
});

async function menuActual(requested){
 const db=client(),token={...await read(['tokens','body']),id:'body'},events=[];
 const dependencies={db,doc,runTransaction,serverTimestamp,currentIsDM:true,currentRoomCode:ROOM,currentUser:{uid:DM,displayName:'DM'},
  globalThis:{prompt:()=>String(requested)},tokenCollectionForRecord,prepareTokenHpChange,tokenHpOwner,cloneFirestoreData,applyMonsterConcentrationEvent,
  applySpellFormDamage:()=>{throw Error('Unexpected form fixture.');},reconcileCombatPresentationEffects:()=>{},setBattleGameFeelStatus:()=>{},initiativeSystem:{getState:()=>({})},
  document:{dispatchEvent:event=>events.push(event.detail)},CustomEvent:class{constructor(_name,{detail}){this.detail=detail;}},tokenSystem:null};
 const run=Function(...Object.keys(dependencies),menuSource+'\nreturn adjustTokenHpFromContext;')(...Object.values(dependencies));
 await run(token);return events;
}
test('the actual context-menu HP command settles physical expiry before applying the requested value',async()=>{
 await seed({concentration:true});const events=await menuActual(80),value=await read(['tokens','body']);
 assert.equal(value.currentHp,80);assert.equal(value.maxHp,100);assert.equal(value.spellMaximumHp.entries.length,0);assert.equal(events[0].previousHp,44);assert.equal(events[0].nextHp,80);assert.deepEqual(readConcentrationChecks((await read(['monsters','ogre'])).spellcasting),[]);
});
test('the actual context-menu expiry clamp is not reported as damage or a concentration trigger',async()=>{
 await seed({kind:'increase',concentration:true});await updateDoc(doc(client(),'rooms',ROOM,'tokens','body'),{currentHp:105,'hp.current':105});
 const events=await menuActual(100);assert.equal(events[0].amount,0);assert.equal(events[0].previousHp,100);assert.equal((await read(['monsters','ogre'])).spellcasting.pendingConcentrationCheck,undefined);
});
test('refreshing a monster template changes statistics while preserving every physical token HP pool',async()=>{
 await seed({worldTime:100});const db=client(),before=await read(['tokens','body']);
 await setDoc(doc(db,'rooms',ROOM,'tokens','second'),{id:'second',ownerUid:DM,visibility:'shared',linkedMonsterId:'ogre',currentHp:25,maxHp:70,hp:{current:25,maximum:70},temporaryHp:4});
 const dependencies={deps:{db,doc,collection,query,where,getDocs,updateDoc,serverTimestamp,getCurrentRoomCode:()=>ROOM,getCurrentRoomData:()=>({}),getCurrentIsDM:()=>true},tokenCache:[before],normalizeToken:value=>value,
  getLinkedMonsterId:value=>value.id,buildMonsterLinkedTokenPatch:value=>({name:value.name,armorClass:value.ac,currentHp:value.hp,maxHp:value.hp,hp:{current:value.hp,maximum:value.hp}})};
 const run=Function(...Object.keys(dependencies),syncSource+'\nreturn syncLinkedMonsterTokens;')(...Object.values(dependencies));
 const result=await run({id:'ogre',name:'Updated ogre',hp:500,ac:18}),first=await read(['tokens','body']),second=await read(['tokens','second']);
 assert.equal(result.updatedCount,2);assert.equal(result.preservedInstanceHp,true);assert.equal(first.name,'Updated ogre');assert.equal(first.armorClass,18);assert.equal(first.currentHp,before.currentHp);assert.equal(first.maxHp,44);assert.deepEqual(first.spellMaximumHp,before.spellMaximumHp);assert.equal(first.temporaryHp,9);assert.equal(second.currentHp,25);assert.equal(second.maxHp,70);assert.equal(second.temporaryHp,4);
});
