import {cloneFirestoreData as copy} from '../shared/firestoreData.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {validWeaponMarkDeclaration} from './spellWeaponMark.js';
import {createWeaponMarkEffect,weaponMarkEffectId,assertWeaponMarkEffect} from './spellWeaponMarkEffect.js';
const stateFor=(actor,kind)=>kind==='characters'?(actor.combat||={}):(actor.spellcasting||={});
const targetKey=t=>t.characterId?'characters:'+t.characterId:t.monsterId?'monsters:'+t.monsterId:'';
const publicBody=t=>Boolean(t&&t.visibility!=='dm'&&t.collection!=='dmTokens'&&t.type!=='object'&&t.sourceType!=='object'&&!t.linkedObjectId&&!t.guidedCompanion);
const map=value=>{if(value===undefined)return{};if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Review the saved effect index before changing this quarry.');return{...value};};

export async function prepareWeaponMarkCastingGuard(tx,{db,doc,roomCode,before={},after={},actorKind='characters',sourceActorId='',room={}}={}){
 const state=value=>actorKind==='characters'?value.combat:value.spellcasting,prior=new Set((state(before)?.spellOutcomes||[]).map(row=>row.id));
 for(const request of state(after)?.spellOutcomes||[]){
  if(prior.has(request.id)||request.weaponMark===undefined)continue;
  if(before.visibility==='dm'||after.visibility==='dm'||!validWeaponMarkDeclaration(request)||request.sourceActorKey!==actorKind+':'+sourceActorId||request.guided.context.roomCode!==roomCode)throw Error('Review the original public quarry declaration and actual caster before spending.');
  const[sourceSnap,targetSnap]=await Promise.all([tx.get(doc(db,'rooms',roomCode,'tokens',request.sourceTokenId)),tx.get(doc(db,'rooms',roomCode,'tokens',request.targets[0].tokenId))]),source=sourceSnap.data(),target=targetSnap.data();
  if(!sourceSnap.exists()||!targetSnap.exists()||!publicBody(source)||!publicBody(target)||conditionActorKey(source)!==request.sourceActorKey||conditionActorKey(target)!==targetKey(request.targets[0]))throw Error('The original quarry caster or target changed. Choose the actual public creatures again.');
  if(String(source.sceneId||'')!==request.sceneId||String(source.floorId||'')!==request.floorId||String(target.sceneId||'')!==String(source.sceneId||'')||String(target.floorId||'')!==String(source.floorId||'')||request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId)throw Error('The quarry map or floor changed. Review its original casting again.');
  const key=targetKey(request.targets[0]);if(key&&key!==request.sourceActorKey){const at=key.indexOf(':'),snap=await tx.get(doc(db,'rooms',roomCode,key.slice(0,at),key.slice(at+1)));if(!snap.exists()||snap.data().visibility==='dm')throw Error('Use separate private DM resolution for this quarry.');}
  if(typeof room.worldTime!=='number'||!Number.isFinite(room.worldTime)||room.worldTime<0||room.worldTime>Number.MAX_SAFE_INTEGER-86400)throw Error('Confirm the actual campaign clock before starting the original quarry.');
  request.castingContext={...request.castingContext,worldTime:room.worldTime};
 }
}

// The parent guided-decision transaction authorizes the DM and serializes its
// original source. All target/effect reads precede every returned mutation.
export async function prepareWeaponMarkMutation(tx,{d,room,actor,request,next,captureRevision}){
 if(request.weaponMark===undefined)return null;
 const activating=request.guided.status==='awaiting-dm'&&next.guided.status==='active',ending=request.guided.status==='active'&&next.guided.status!=='active';if(!activating&&!ending)return null;
 const effectId=await weaponMarkEffectId(request,d.roomCode),effectRef=d.doc(d.db,'rooms',d.roomCode,'effects',effectId),old=await tx.get(effectRef),writes=[];
 let effect;
 if(activating){
  if(old.exists())throw Error('The original quarry effect already exists; review it instead of creating another.');
  const sourceSnap=await tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',request.sourceTokenId)),targetSnap=await tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',request.targets[0].tokenId));if(!sourceSnap.exists()||!targetSnap.exists())throw Error('The original quarry caster or target is no longer mapped.');
  effect=await createWeaponMarkEffect(next,{roomCode:d.roomCode,userUid:d.userUid,sourceToken:{...sourceSnap.data(),id:request.sourceTokenId},targetToken:{...targetSnap.data(),id:request.targets[0].tokenId},visible:d.markReview?.visible,distanceFeet:d.markReview?.distanceFeet,worldTime:room.worldTime,concentration:stateFor(actor,d.sourceKind).concentration});
 }else{
  if(!old.exists())return null;effect=normalizeEffectInstance({...old.data(),id:effectId});const cap=assertWeaponMarkEffect(effect);if(cap.castId!==request.id||cap.sourceActorKey!==request.sourceActorKey||cap.slotLevel!==request.slotLevel||cap.startedAtWorldTime!==request.castingContext.worldTime||cap.concentrationStartedAtMillis!==request.concentrationStartedAtMillis)throw Error('This effect belongs to another quarry. Preserve it and review the original spell.');
 }
 const cap=assertWeaponMarkEffect(effect),tokenRef=d.doc(d.db,'rooms',d.roomCode,'tokens',cap.targetTokenId),tokenSnap=await tx.get(tokenRef);
 if(tokenSnap.exists()&&tokenSnap.data().visibility!=='dm'){
  const index=map(tokenSnap.data().effectConditions);if(activating)index[effectId]='spell-buff';else delete index[effectId];if(Object.keys(index).length>100)throw Error('Resolve expired target effects before adding this quarry.');writes.push(()=>tx.update(tokenRef,{effectConditions:index,updatedAtMillis:Date.now(),updatedAt:d.serverTimestamp()}));
 }
 if(cap.targetActorKey){
  const key=cap.targetActorKey,at=key.indexOf(':'),kind=key.slice(0,at),actorId=key.slice(at+1),same=key===request.sourceActorKey,ref=same?null:d.doc(d.db,'rooms',d.roomCode,kind,actorId),snap=same?null:await tx.get(ref),value=same?actor:snap.exists()?copy(snap.data()):null;
  if(value&&value.visibility!=='dm'){
   const state=stateFor(value,kind),index=map(state.effectConditions);if(activating)index[effectId]='spell-buff';else delete index[effectId];if(Object.keys(index).length>100)throw Error('Resolve expired creature effects before adding this quarry.');state.effectConditions=index;
   if(!same){captureRevision?.(snap,{sourceKind:kind,sourceActorId:actorId});writes.push(()=>tx.update(ref,{[kind==='characters'?'combat':'spellcasting']:state,revision:(Number(snap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:d.serverTimestamp()}));}
  }else if(activating)throw Error('The original public quarry actor is no longer available.');
 }
 writes.push(()=>activating?tx.set(effectRef,{...serializeEffectInstance(effect),updatedAt:d.serverTimestamp()}):tx.delete(effectRef));
 return{effectId,write(){for(const write of writes)write();}};
}
