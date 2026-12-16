import {test,expect} from '@playwright/test';

test('saving throws retain the browser Firebase SDK values through concentration and one-use saves',async({page})=>{
 await page.goto('/?smokeTest=1');await expect(page.locator('#homebrewGodSmokeResult')).toContainText('SMOKE TEST PASS',{timeout:60000});
 const actual=await page.evaluate(async()=>{
  const imports=JSON.parse(document.querySelector('script[type="importmap"]').textContent).imports,imp=path=>import(new URL(imports[path]||path,location.href).href);
  const [sdk,{cloneFirestoreData},{resolveConcentrationSave,concentrationSaveSnapshot},{recordSavingThrow},{createSpellOutcomeRequest},{getDefaultSpellById},{normalizeEffectInstance,serializeEffectInstance}]=await Promise.all([
   import('https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js'),imp('./shared/firestoreData.js'),imp('./combat/concentrationSavePersistence.js'),imp('./combat/savingThrowPersistence.js'),imp('./spells/spellOutcomes.js'),imp('./data/defaultSpells.js'),imp('./effects/effectModel.js')
  ]);
  const ROOM='BROWSER-SDK-SAVES',UID='sdk-dm',values={savedAt:sdk.Timestamp.fromMillis(123456),savedReference:sdk.doc(sdk.getFirestore(),'rooms',ROOM,'characters','hero'),savedPoint:new sdk.GeoPoint(12,34),savedBytes:sdk.Bytes.fromUint8Array(Uint8Array.from([1,2,3]))};
  const preserved=value=>value.savedAt instanceof sdk.Timestamp&&value.savedAt.toMillis()===123456&&value.savedReference.path==='rooms/'+ROOM+'/characters/hero'&&value.savedPoint instanceof sdk.GeoPoint&&value.savedPoint.latitude===12&&value.savedPoint.longitude===34&&value.savedBytes instanceof sdk.Bytes&&value.savedBytes.toBase64()==='AQID';
  function transport(){
   const store=new Map([['rooms/'+ROOM,{dmUid:UID,worldTime:100}]]),doc=(_, ...parts)=>parts.join('/');
   const runTransaction=async(_,operation)=>{const pending=[],tx={get:async ref=>({exists:()=>store.has(ref),data:()=>cloneFirestoreData(store.get(ref))}),update:(ref,value)=>pending.push({ref,value}),delete:ref=>pending.push({ref,remove:true})};const result=await operation(tx);for(const row of pending)if(row.remove)store.delete(row.ref);else store.set(row.ref,{...store.get(row.ref),...cloneFirestoreData(row.value)});return result;};
   return {store,doc,db:{},runTransaction,serverTimestamp:()=>null,roomCode:ROOM,userUid:UID};
  }
  const results=[];
  for(const kind of ['characters','monsters']){
   const f=transport(),field=kind==='characters'?'combat':'spellcasting',state={...values,currentHp:20,maxHp:20,concentration:{spellId:'blur',startedAtMillis:1},pendingConcentrationChecks:[{id:'damage-check',dc:10,damage:5,createdAtMillis:2}]};
   f.store.set('rooms/'+ROOM+'/'+kind+'/hero',{id:'hero',ownerUid:UID,revision:1,abilities:kind==='characters'?{scores:{con:10}}:{con:10},[field]:state});f.store.set('rooms/'+ROOM+'/tokens/body',{...values,visibility:'shared',...(kind==='characters'?{linkedCharacterId:'hero'}:{linkedMonsterId:'hero'})});
   const deps={...f,sourceKind:kind,sourceActorId:'hero',targetTokenId:'body',expected:concentrationSaveSnapshot(state),reviewedDamage:true,random:()=>.99},first=await resolveConcentrationSave(deps),again=await resolveConcentrationSave(deps);
   results.push({kind,passed:first.passed,preserved:preserved(f.store.get('rooms/'+ROOM+'/'+kind+'/hero')[field]),replayed:again.alreadyResolved,receipts:f.store.get('rooms/'+ROOM).concentrationSaveReceipts.length});
  }
  const f=transport(),caster={id:'caster',linkedCharacterId:'wizard',visibility:'shared'},target={id:'target',linkedCharacterId:'hero',visibility:'shared'},index={sliver:'spell-rider'};
  const request=createSpellOutcomeRequest({id:'sdk-fireball',spell:getDefaultSpellById('fireball'),slot:{level:3,spellSaveDc:15},casterToken:caster,tokens:[target],target:{affectedTokens:[target]},castingContext:{worldTime:100},random:()=>.5});
  f.store.set('rooms/'+ROOM+'/tokens/caster',caster);f.store.set('rooms/'+ROOM+'/tokens/target',target);f.store.set('rooms/'+ROOM+'/tokens/original',{...values,linkedCharacterId:'hero',effectConditions:{...index}});
  f.store.set('rooms/'+ROOM+'/characters/wizard',{id:'wizard',ownerUid:UID,revision:1,combat:{...values,spellOutcomes:[request]}});f.store.set('rooms/'+ROOM+'/characters/hero',{id:'hero',ownerUid:UID,revision:1,abilities:{scores:{dex:10}},combat:{...values,currentHp:20,maxHp:20,effectConditions:{...index}}});
  const effect=normalizeEffectInstance({id:'sliver',definitionId:'spell-rider',type:'debuff',name:'Next save penalty',createdByUid:UID,roomCode:ROOM,sourceId:'caster',targetTokenId:'original',targetCharacterId:'hero',duration:{mode:'until-removed'},spell:{id:'mind-sliver',targetActorKey:'characters:hero',consumeOn:'saving-throw-made',saveConsumptionVersion:1},modifiers:[{kind:'saving-throw-die',mode:'penalty',value:4}]});f.store.set('rooms/'+ROOM+'/effects/sliver',serializeEffectInstance(effect));
  const deps={...f,sourceKind:'characters',sourceActorId:'wizard',requestId:request.id,targetId:'target',random:()=>.99},roll=await recordSavingThrow(deps),again=await recordSavingThrow(deps);
  return {concentration:results,save:{outcome:roll.roll.outcome,consumed:roll.roll.consumedEffectIds,sourcePreserved:preserved(f.store.get('rooms/'+ROOM+'/characters/wizard').combat),targetPreserved:preserved(f.store.get('rooms/'+ROOM+'/characters/hero').combat),aliasPreserved:preserved(f.store.get('rooms/'+ROOM+'/tokens/original')),aliasIndex:Object.keys(f.store.get('rooms/'+ROOM+'/tokens/original').effectConditions),effectRemoved:!f.store.has('rooms/'+ROOM+'/effects/sliver'),replayed:again.alreadyRolled,receipts:f.store.get('rooms/'+ROOM).savingThrowEvents.length}};
 });
 expect(actual).toEqual({concentration:[{kind:'characters',passed:true,preserved:true,replayed:true,receipts:1},{kind:'monsters',passed:true,preserved:true,replayed:true,receipts:1}],save:{outcome:'saved',consumed:['sliver'],sourcePreserved:true,targetPreserved:true,aliasPreserved:true,aliasIndex:[],effectRemoved:true,replayed:true,receipts:1}});
});

test('spell movement observation accepts native browser database values without mutating tokens',async({page})=>{
 await page.goto('/?smokeTest=1');await expect(page.locator('#homebrewGodSmokeResult')).toContainText('SMOKE TEST PASS',{timeout:60000});
 const result=await page.evaluate(async()=>{
  const imports=JSON.parse(document.querySelector('script[type="importmap"]').textContent).imports,imp=path=>import(new URL(imports[path]||path,location.href).href),[sdk,{createSpellOutcomePanel}]=await Promise.all([import('https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js'),imp('./spells/spellOutcomePanel.js')]);
  const root=document.createElement('details');document.body.append(root);let writes=0;const token={id:'native-token',visibility:'shared',linkedCharacterId:'hero',x:10,y:20,savedAt:sdk.Timestamp.fromMillis(123456),savedReference:sdk.doc(sdk.getFirestore(),'rooms','BROWSER-SDK-MOVEMENT','characters','hero'),savedPoint:new sdk.GeoPoint(12,34),savedBytes:sdk.Bytes.fromUint8Array(Uint8Array.from([1,2,3]))};
  const panel=createSpellOutcomePanel({root,db:{},doc:(_db,...parts)=>parts.join('/'),collection:(_db,...parts)=>parts.join('/'),onSnapshot:()=>()=>{},runTransaction:()=>{writes++;throw Error('No database writes are allowed.');},serverTimestamp:()=>null,getRoomCode:()=>'BROWSER-SDK-MOVEMENT',getUserUid:()=>'reader',getIsDm:()=>false,getRoomData:()=>({}),getContext:()=>({worldTime:100}),getTokens:()=>[token]});
  try{panel.observeMovement([token]);panel.observeMovement([{...token,x:11}]);return {writes,x:token.x,time:token.savedAt.toMillis(),reference:token.savedReference.path,point:[token.savedPoint.latitude,token.savedPoint.longitude],bytes:token.savedBytes.toBase64()};}finally{panel.stop();root.remove();}
 });
 expect(result).toEqual({writes:0,x:10,time:123456,reference:'rooms/BROWSER-SDK-MOVEMENT/characters/hero',point:[12,34],bytes:'AQID'});
});
