import {spellEffectCacheVersion} from './fixtures/spell-effect-release-cache.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase/app';
import {getFirestore,doc as sdkDoc,Timestamp,GeoPoint,Bytes} from 'firebase/firestore';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {resolveConcentrationSave,concentrationSaveSnapshot} from '../combat/concentrationSavePersistence.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {recordSavingThrow} from '../combat/savingThrowPersistence.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';

const ROOM='SDK-SAVES',UID='sdk-dm';
function transport(){
 const store=new Map(),writes=[];
 const doc=(_, ...parts)=>parts.join('/');
 const runTransaction=async(_,operation)=>{
  const pending=[];
  const tx={get:async ref=>({exists:()=>store.has(ref),data:()=>cloneFirestoreData(store.get(ref))}),update:(ref,value)=>pending.push({ref,value}),delete:ref=>pending.push({ref,remove:true})};
  const result=await operation(tx);
  for(const write of pending){writes.push(write);if(write.remove)store.delete(write.ref);else store.set(write.ref,{...store.get(write.ref),...cloneFirestoreData(write.value)});}
  return result;
 };
 store.set('rooms/'+ROOM,{dmUid:UID,worldTime:100});
 return {store,writes,doc,db:{},runTransaction,serverTimestamp:()=>null,roomCode:ROOM,userUid:UID};
}
async function sdkValues(run){
 // These are actual SDK objects. No SDK read, authentication or network write.
 const app=initializeApp({projectId:'demo-homebrew-god',apiKey:'local-audit',appId:'local-audit'},'audit-'+crypto.randomUUID());
 try{
  const db=getFirestore(app),values={savedAt:Timestamp.fromMillis(123456),savedReference:sdkDoc(db,'rooms',ROOM,'characters','hero'),savedPoint:new GeoPoint(12,34),savedBytes:Bytes.fromUint8Array(Uint8Array.from([1,2,3]))};
  await run(values);
 }finally{await deleteApp(app);}
}
function assertPreserved(state){
 assert.equal(state.savedAt.toMillis(),123456);assert.equal(state.savedReference.path,'rooms/'+ROOM+'/characters/hero');
 assert.equal(state.savedPoint.latitude,12);assert.equal(state.savedPoint.longitude,34);assert.equal(state.savedBytes.toBase64(),'AQID');
}
for(const kind of ['characters','monsters'])test('SDK save audit: '+kind+' concentration keeps unrelated opaque values and one saved result',async()=>sdkValues(async values=>{
 const f=transport(),id='hero',field=kind==='characters'?'combat':'spellcasting';
 const state={...values,currentHp:20,maxHp:20,concentration:{spellId:'blur',startedAtMillis:1},pendingConcentrationChecks:[{id:'damage-check',dc:10,damage:5,createdAtMillis:2}]};
 const actor={id,roomCode:ROOM,ownerUid:UID,revision:1,visibility:'shared',abilities:kind==='characters'?{scores:{con:10}}:{con:10},[field]:state};
 f.store.set('rooms/'+ROOM+'/'+kind+'/'+id,actor);
 f.store.set('rooms/'+ROOM+'/tokens/body',{visibility:'shared',...(kind==='characters'?{linkedCharacterId:id}:{linkedMonsterId:id}),...values});
 const expected=concentrationSaveSnapshot(state),deps={...f,sourceKind:kind,sourceActorId:id,targetTokenId:'body',expected,reviewedDamage:true,random:()=>.99};
 const result=await resolveConcentrationSave(deps);assert.equal(result.passed,true);
 const saved=f.store.get('rooms/'+ROOM+'/'+kind+'/'+id)[field];assertPreserved(saved);assert.equal(saved.pendingConcentrationChecks.length,0);assert.equal(saved.concentration.spellId,'blur');
 assert.equal((await resolveConcentrationSave(deps)).alreadyResolved,true);assert.equal(f.store.get('rooms/'+ROOM).concentrationSaveReceipts.length,1);
}));

for(const rich of ['source','target','original-token'])test('SDK save audit: ordinary saves retain '+rich+' opaque state while recording and replaying a result',async()=>sdkValues(async values=>{
 const f=transport(),caster={id:'caster',linkedCharacterId:'wizard',visibility:'shared'},target={id:'target',linkedCharacterId:'hero',visibility:'shared'};
 const request=createSpellOutcomeRequest({id:'sdk-fireball',spell:getDefaultSpellById('fireball'),slot:{level:3,spellSaveDc:15},casterToken:caster,tokens:[target],target:{affectedTokens:[target]},castingContext:{worldTime:100},random:()=>.5});
 assert(request);
 f.store.set('rooms/'+ROOM+'/tokens/caster',caster);f.store.set('rooms/'+ROOM+'/tokens/target',target);
 const index={sliver:'spell-rider'};f.store.set('rooms/'+ROOM+'/tokens/original',{id:'original',linkedCharacterId:'hero',visibility:'shared',effectConditions:{...index},...(rich==='original-token'?values:{})});
 const effect=normalizeEffectInstance({id:'sliver',definitionId:'spell-rider',type:'debuff',name:'Next save penalty',roomCode:ROOM,sourceId:'caster',targetTokenId:'original',targetCharacterId:'hero',duration:{mode:'until-removed'},spell:{id:'mind-sliver',targetActorKey:'characters:hero',consumeOn:'saving-throw-made',saveConsumptionVersion:1},modifiers:[{kind:'saving-throw-die',mode:'penalty',value:4}]});assert(effect);f.store.set('rooms/'+ROOM+'/effects/sliver',serializeEffectInstance(effect));
 f.store.set('rooms/'+ROOM+'/characters/wizard',{id:'wizard',ownerUid:UID,roomCode:ROOM,revision:1,combat:{spellOutcomes:[request],...(rich==='source'?values:{})}});
 f.store.set('rooms/'+ROOM+'/characters/hero',{id:'hero',ownerUid:UID,roomCode:ROOM,revision:1,abilities:{scores:{dex:10}},combat:{currentHp:20,maxHp:20,effectConditions:{...index},...(rich==='target'?values:{})}});
 const deps={...f,sourceKind:'characters',sourceActorId:'wizard',requestId:request.id,targetId:'target',random:()=>.99};
 const result=await recordSavingThrow(deps);assert.equal(result.roll.outcome,'saved');
 if(rich==='original-token')assertPreserved(f.store.get('rooms/'+ROOM+'/tokens/original'));else assertPreserved(f.store.get('rooms/'+ROOM+'/characters/'+(rich==='source'?'wizard':'hero')).combat);
 assert.deepEqual(result.roll.consumedEffectIds,['sliver']);assert.equal(f.store.has('rooms/'+ROOM+'/effects/sliver'),false);assert.deepEqual(f.store.get('rooms/'+ROOM+'/tokens/original').effectConditions,{});
 assert.equal((await recordSavingThrow(deps)).alreadyRolled,true);assert.equal(f.store.get('rooms/'+ROOM).savingThrowEvents.length,1);
}));


test('SDK save modules and historical import aliases load the checked persistence version',async()=>{
 const fs=await import('node:fs/promises'),html=await fs.readFile(new URL('../index.html',import.meta.url),'utf8'),imports=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
 for(const path of ['./combat/concentrationSavePersistence.js','./combat/savingThrowPersistence.js','./combat/savingThrowConsumption.js']){assert.equal(imports[path],path+'?v='+spellEffectCacheVersion(path,'spell-save-data-20261211'));for(const [key,value] of Object.entries(imports))if(key.split('?')[0]===path)assert.equal(value,imports[path]);}
 const pkg=JSON.parse(await fs.readFile(new URL('../package.json',import.meta.url),'utf8'));assert(pkg.scripts['test:unit'].includes('tests/spell-save-sdk-values.test.mjs'));assert(pkg.scripts['test:spell-audit:emulator'].includes('tests/spell-save-sdk-emulator.test.mjs'));assert(pkg.scripts['test:browser'].includes('tests/spell-save-sdk-values.spec.mjs'));
});
