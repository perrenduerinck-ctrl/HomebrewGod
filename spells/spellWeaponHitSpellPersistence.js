import {cloneFirestoreData as copy} from '../shared/firestoreData.js';
import {captureWeaponHitSpellTrigger} from './spellWeaponHitSpells.js';
import {createAfterHitBonusEntry} from './spellAfterHitBonus.js';
import {appendWeaponHitSpellReceipt} from '../combat/weaponHitDamage.js';
import {isSpellOutcomeRequest} from './spellOutcomes.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {createAfterHitSpellEffect,assertAfterHitSpellEffect} from './spellAfterHitEffect.js';
import {assertEnsnaringHitEffect} from './spellEnsnaringEffect.js';
import {prepareEnsnaringActivation} from './spellEnsnaringActivation.js';
import {captureExternalHitTrigger} from './spellExternalHitTrigger.js';
import {createExternalHitResolution} from './spellHitExternalRecords.js';
const canonical=v=>JSON.stringify(v,(_key,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const stateFor=(actor,kind)=>kind==='characters'?actor.combat:actor.spellcasting;
const assertEffect=effect=>effect?.spell?.afterHitSpell?.spellId==='ensnaring-strike'?assertEnsnaringHitEffect(effect):assertAfterHitSpellEffect(effect);
export async function weaponHitSpellEffectId(request,roomCode){const bytes=new TextEncoder().encode(JSON.stringify(['after-hit-spell-v1',roomCode,request.sourceActorKey,request.id])),digest=await crypto.subtle.digest('SHA-256',bytes);return'after-hit-'+[...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('');}
// The original guided decision already authorizes the current DM. Append the
// paid bonus inside that same transaction; keep the base weapon hit immutable.
async function prepareBurningIndexMutation(tx,{d,actor,request,effect,activating,captureRevision}){
 const cap=assertEffect(effect),writes=[],indexMap=value=>{if(value===undefined)return{};if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Review the actual after-hit victim’s effect index.');return{...value};};
 const tokenRef=d.doc(d.db,'rooms',d.roomCode,'tokens',cap.targetTokenId),tokenSnap=await tx.get(tokenRef);
 if(tokenSnap.exists()){
  if(activating&&(tokenSnap.data().visibility==='dm'||conditionActorKey(tokenSnap.data())!==cap.targetActorKey))throw Error('The original burning victim changed.');
  const index=indexMap(tokenSnap.data().effectConditions);if(activating)index[effect.id]=effect.type==='condition'?effect.definitionId:'spell-buff';else delete index[effect.id];if(Object.keys(index).length>100)throw Error('Review expired effects before adding this after-hit spell.');writes.push(()=>tx.update(tokenRef,{effectConditions:index,updatedAt:d.serverTimestamp()}));
 }else if(activating)throw Error('The original burning victim is no longer mapped.');
 if(cap.targetActorKey){
  const key=cap.targetActorKey,at=key.indexOf(':'),kind=key.slice(0,at),same=key===request.sourceActorKey,ref=same?null:d.doc(d.db,'rooms',d.roomCode,kind,key.slice(at+1)),snap=same?null:await tx.get(ref),value=same?actor:snap.exists()?copy(snap.data()):null;
  if(value){if(activating&&value.visibility==='dm')throw Error('Use separate private resolution for the original after-hit victim.');const state=stateFor(value,kind)||{},index=indexMap(state.effectConditions);if(activating)index[effect.id]=effect.type==='condition'?effect.definitionId:'spell-buff';else delete index[effect.id];if(Object.keys(index).length>100)throw Error('Review expired creature effects before adding this after-hit spell.');state.effectConditions=index;value[kind==='characters'?'combat':'spellcasting']=state;
   if(!same){captureRevision?.(snap,{sourceKind:kind,sourceActorId:key.slice(at+1)});writes.push(()=>tx.update(ref,{[kind==='characters'?'combat':'spellcasting']:state,revision:(Number(snap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:d.serverTimestamp()}));}
  }else if(activating)throw Error('The original burning creature no longer exists.');
 }
 return()=>{for(const write of writes)write();};
}
export async function prepareWeaponHitSpellMutation(tx,{d,room,actor,request,next,random=Math.random,captureRevision}){
 if(request.weaponHitSpell===undefined)return null;
 const activating=request.guided.status==='awaiting-dm'&&next.guided.status==='active',ending=request.guided.status==='active'&&next.guided.status!=='active';if(!activating&&!ending)return null;
 const effectId=await weaponHitSpellEffectId(request,d.roomCode),effectRef=d.doc(d.db,'rooms',d.roomCode,'effects',effectId),old=await tx.get(effectRef);
 if(ending){if(!old.exists())return null;const effect=normalizeEffectInstance({...old.data(),id:effectId}),cap=assertEffect(effect);if(cap.castId!==request.id||cap.sourceActorKey!==request.sourceActorKey||cap.startedAtWorldTime!==request.castingContext.worldTime||cap.slotLevel!==request.slotLevel||cap.profile.concentration&&cap.concentrationStartedAtMillis!==request.concentrationStartedAtMillis)throw Error('Preserve the unrelated after-hit effect and review the original cast.');const writeIndex=await prepareBurningIndexMutation(tx,{d,actor,request,effect,activating:false,captureRevision});return{effectId,write(){writeIndex();tx.delete(effectRef);}};}
 if(old.exists())throw Error('The original after-hit effect already exists. Review it instead of creating another.');
 const declared=request.weaponHitSpell,external=declared.trigger.method==='dm-reviewed-hit';
 const state=stateFor(actor,d.sourceKind),index=state?.spellOutcomes?.findIndex(row=>row.id===declared.trigger.requestId),original=index>=0?state.spellOutcomes[index]:null;if(!external&&(!original||!isSpellOutcomeRequest(original)))throw Error('The actual original weapon hit needs review before attaching this paid spell.');
 if(!external&&declared.profile.initialDamage&&!original.weaponDamage&&!original.weaponCantrip)throw Error('This actual unarmed hit needs the separate recorded DM resolution.');
 const [from,to]=await Promise.all([tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',request.sourceTokenId)),tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',declared.trigger.targetTokenId))]);if(!from.exists()||!to.exists())throw Error('The actual original hit creatures are no longer mapped.');
 const source={...from.data(),id:request.sourceTokenId},target={...to.data(),id:declared.trigger.targetTokenId};if(source.spellForm||target.spellForm||state?.activeSpellForm||source.visibility==='dm'||target.visibility==='dm'||conditionActorKey(source)!==request.sourceActorKey||[source,target].some(t=>String(t.sceneId||'')!==request.sceneId||String(t.floorId||'')!==request.floorId)||request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId)throw Error('Review changed/private hit bodies or maps through the separate DM workflow.');
 const targetKey=conditionActorKey(target);if(targetKey&&targetKey!==request.sourceActorKey){const at=targetKey.indexOf(':'),snap=await tx.get(d.doc(d.db,'rooms',d.roomCode,targetKey.slice(0,at),targetKey.slice(at+1)));if(!snap.exists()||snap.data().visibility==='dm'||stateFor(snap.data(),targetKey.slice(0,at))?.activeSpellForm)throw Error('Private or transformed hit victims need separate DM resolution.');}
 const actual=external?captureExternalHitTrigger({...declared.trigger,profile:declared.profile,room,requests:state.spellOutcomes,sourceToken:source,targetToken:target}):captureWeaponHitSpellTrigger({profile:declared.profile,room,request:original,sourceActorKey:request.sourceActorKey,sourceToken:source,targetToken:target,immediateHitReviewed:declared.trigger.immediateHitReviewed,originalCostReviewed:declared.trigger.originalCostReviewed});if(canonical(actual)!==canonical(declared.trigger))throw Error('The actual original hit changed before DM approval.');
 if(typeof room.worldTime!=='number'||!Number.isFinite(room.worldTime)||room.worldTime<request.castingContext.worldTime||room.worldTime>=request.castingContext.worldTime+declared.profile.durationSeconds)throw Error('The original hit spell deadline ended or needs a clock review.');
 if(external){
  const recorded=createExternalHitResolution(room,request,{resolution:d.hitSpellExternalResolution,commandId:d.commandId,userUid:d.userUid});
  const at=targetKey.indexOf(':'),victimSnap=targetKey===request.sourceActorKey?null:await tx.get(d.doc(d.db,'rooms',d.roomCode,targetKey.slice(0,at),targetKey.slice(at+1))),victim=targetKey===request.sourceActorKey?actor:victimSnap.data(),concentration=stateFor(victim,targetKey.slice(0,at))?.concentration;
  if(recorded.row.externalResolution.damage>0&&concentration&&recorded.row.externalResolution.concentrationOutcome==='not-needed')throw Error('Record the actual combined hit concentration outcome; the target is concentrating.');
  const prepared=request.spellId==='ensnaring-strike'?await prepareEnsnaringActivation(tx,{d,room,actor,request,next,effectId,target,random,captureRevision}):null;
  const effect=prepared?null:createAfterHitSpellEffect(next,{effectId,roomCode:d.roomCode,userUid:d.userUid,room,reviewedSaveDc:d.hitSpellReview?.saveDc??null,externalResolution:recorded.row.externalResolution}),writeIndex=effect?await prepareBurningIndexMutation(tx,{d,actor,request,effect,activating:true,captureRevision}):null;
  return{effectId,write(){prepared?.write();writeIndex?.();if(effect)tx.set(effectRef,{...serializeEffectInstance(effect),updatedAt:d.serverTimestamp()});tx.update(d.doc(d.db,'rooms',d.roomCode),{afterHitExternalResolutions:recorded.rows});}};
 }
 if(request.spellId==='ensnaring-strike')return prepareEnsnaringActivation(tx,{d,room,actor,request,next,effectId,target,random,captureRevision});
 const reviewedSaveDc=d.hitSpellReview?.saveDc??null,effect=createAfterHitSpellEffect(next,{effectId,roomCode:d.roomCode,userUid:d.userUid,room,reviewedSaveDc}),writeIndex=await prepareBurningIndexMutation(tx,{d,actor,request,effect,activating:true,captureRevision});
 const after=copy(original),entry=createAfterHitBonusEntry(next,{effectId,random,reviewedSaveDc});after.sourceActorKey=request.sourceActorKey;
 after.weaponHitBonuses=after.weaponHitBonuses?{...after.weaponHitBonuses,entries:[...after.weaponHitBonuses.entries,entry]}:{version:1,sourceActorKey:request.sourceActorKey,worldTime:room.worldTime,recordedAtMillis:original.attackRolls[target.id].recordedAtMillis,entries:[entry]};after.capabilities=[...new Set([...after.capabilities,'weapon-hit-bonuses-v1'])];
 const receipts=appendWeaponHitSpellReceipt(room,original,after,{sourceActorKey:request.sourceActorKey});if(!isSpellOutcomeRequest(after))throw Error('The captured original hit and spell bonus need review.');state.spellOutcomes[index]=after;
 return{effectId:entry.effectId,write(){writeIndex();tx.set(effectRef,{...serializeEffectInstance(effect),updatedAt:d.serverTimestamp()});tx.update(d.doc(d.db,'rooms',d.roomCode),{weaponHitReceipts:receipts});}};
}
