import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,runTransaction,serverTimestamp,Timestamp,GeoPoint,Bytes} from 'firebase/firestore';
import {concentrationSaveSnapshot,resolveConcentrationSave} from '../combat/concentrationSavePersistence.js';
import {recordSavingThrow} from '../combat/savingThrowPersistence.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
const ROOM='SDK-SAVE-VALUES',UID='sdk-dm';let environment;
const client=()=>environment.authenticatedContext(UID).firestore();
const read=async(...path)=>(await getDoc(doc(client(),'rooms',ROOM,...path))).data();
const values=db=>({savedAt:Timestamp.fromMillis(123456),savedReference:doc(db,'rooms',ROOM,'characters','hero'),savedPoint:new GeoPoint(12,34),savedBytes:Bytes.fromUint8Array(Uint8Array.from([1,2,3]))});
function preserved(state){assert.equal(state.savedAt.toMillis(),123456);assert.equal(state.savedReference.path,'rooms/'+ROOM+'/characters/hero');assert.equal(state.savedPoint.latitude,12);assert.equal(state.savedPoint.longitude,34);assert.equal(state.savedBytes.toBase64(),'AQID');}
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);environment=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>environment?.cleanup());beforeEach(async()=>environment.clearFirestore());
for(const kind of ['characters','monsters'])test('real SDK save values: '+kind+' concentration survives competing DM resolutions',async()=>{
 const field=kind==='characters'?'combat':'spellcasting';let expected;
 await environment.withSecurityRulesDisabled(async context=>{
  const db=context.firestore(),state={...values(db),currentHp:20,maxHp:20,concentration:{spellId:'blur',startedAtMillis:1},pendingConcentrationChecks:[{id:'damage-check',dc:10,damage:5,createdAtMillis:2}]};expected=concentrationSaveSnapshot(state);
  await setDoc(doc(db,'rooms',ROOM),{dmUid:UID,worldTime:100});
  await setDoc(doc(db,'rooms',ROOM,kind,'hero'),{id:'hero',roomCode:ROOM,ownerUid:UID,revision:1,visibility:'shared',abilities:kind==='characters'?{scores:{con:10}}:{con:10},[field]:state});
  await setDoc(doc(db,'rooms',ROOM,'tokens','body'),{visibility:'shared',...(kind==='characters'?{linkedCharacterId:'hero'}:{linkedMonsterId:'hero'}),...values(db)});
 });
 const resolve=()=>resolveConcentrationSave({db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:UID,sourceKind:kind,sourceActorId:'hero',targetTokenId:'body',expected,reviewedDamage:true,random:()=>.99});
 const results=await Promise.all([resolve(),resolve()]);assert.equal(results.filter(row=>!row.alreadyResolved).length,1);assert(results.every(row=>row.passed));
 const actor=await read(kind,'hero');preserved(actor[field]);assert.equal(actor[field].pendingConcentrationChecks.length,0);assert.equal(actor[field].concentration.spellId,'blur');assert.equal(actor.revision,2);preserved(await read('tokens','body'));
 assert.equal((await read()).concentrationSaveReceipts.length,1);assert.equal((await resolve()).alreadyResolved,true);
});
test('real SDK save values: an ordinary save consumes its original alias effect once and retains all opaque state',async()=>{
 const caster={id:'caster',linkedCharacterId:'wizard',visibility:'shared'},target={id:'target',linkedCharacterId:'hero',visibility:'shared'};
 const request=createSpellOutcomeRequest({id:'sdk-fireball',spell:getDefaultSpellById('fireball'),slot:{level:3,spellSaveDc:15},casterToken:caster,tokens:[target],target:{affectedTokens:[target]},castingContext:{worldTime:100},random:()=>.5});assert(request);
 await environment.withSecurityRulesDisabled(async context=>{
  const db=context.firestore(),index={sliver:'spell-rider'};
  for(const [path,value] of [
   [[],{dmUid:UID,worldTime:100}],
   [['tokens','caster'],caster],[['tokens','target'],target],
   [['tokens','original'],{id:'original',linkedCharacterId:'hero',visibility:'shared',effectConditions:index,...values(db)}],
   [['characters','wizard'],{id:'wizard',ownerUid:UID,roomCode:ROOM,revision:1,combat:{...values(db),spellOutcomes:[request]}}],
   [['characters','hero'],{id:'hero',ownerUid:UID,roomCode:ROOM,revision:1,abilities:{scores:{dex:10}},combat:{...values(db),currentHp:20,maxHp:20,effectConditions:index}}]
  ])await setDoc(doc(db,'rooms',ROOM,...path),value);
  const effect=normalizeEffectInstance({id:'sliver',definitionId:'spell-rider',type:'debuff',name:'Next save penalty',createdByUid:UID,roomCode:ROOM,sourceId:'caster',targetTokenId:'original',targetCharacterId:'hero',duration:{mode:'until-removed'},spell:{id:'mind-sliver',targetActorKey:'characters:hero',consumeOn:'saving-throw-made',saveConsumptionVersion:1},modifiers:[{kind:'saving-throw-die',mode:'penalty',value:4}]});assert(effect);await setDoc(doc(db,'rooms',ROOM,'effects','sliver'),serializeEffectInstance(effect));
 });
 const resolve=()=>recordSavingThrow({db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:UID,sourceKind:'characters',sourceActorId:'wizard',requestId:request.id,targetId:'target',random:()=>.99});
 const results=await Promise.all([resolve(),resolve()]);assert.equal(results.filter(row=>!row.alreadyRolled).length,1);assert(results.every(row=>row.roll.outcome==='saved'));
 preserved((await read('characters','wizard')).combat);const targetActor=await read('characters','hero');preserved(targetActor.combat);assert.deepEqual(targetActor.combat.effectConditions,{});assert.equal(targetActor.revision,2);
 const original=await read('tokens','original');preserved(original);assert.deepEqual(original.effectConditions,{});assert.equal(await read('effects','sliver'),undefined);
 assert.equal((await read()).savingThrowEvents.length,1);assert.equal((await resolve()).alreadyRolled,true);assert.deepEqual(results[0].roll.consumedEffectIds,['sliver']);
});
