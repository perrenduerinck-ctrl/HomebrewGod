import {cloneFirestoreData as copy} from '../shared/firestoreData.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {serializeEffectInstance,normalizeEffectInstance} from '../effects/effectModel.js';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';
import {releaseTemporaryHpPool} from './spellTemporaryHp.js';
import {assertTurnBuffEffect} from './spellTurnBuffTurns.js';
import {createTurnBuffEffect,turnBuffEffectId} from './spellTurnBuffEffect.js';
const stateFor=(actor,kind)=>kind==='characters'?(actor.combat||={}):(actor.spellcasting||={});
const index=value=>{if(value===undefined)return{};if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Review the original turn-buff effect index.');return{...value};};
export function turnBuffDecisionSummary(request,d){
 const summary=String(d.summary||'').trim();if(!request.turnBuff||d.sync===true||d.outcome!=='ongoing')return summary;
 const known=request.guided.castingStats.modifier,reviewed=d.turnBuffReview?.castingModifier??null;
 if(reviewed!==null&&(!Number.isInteger(reviewed)||Math.abs(reviewed)>100||known!==null&&known!==reviewed))throw Error('Preserve the original turn-buff casting modifier.');
 if(known!==null)return summary;const note=String(d.turnBuffReview?.note||'').trim();if(reviewed===null||!note||note.length>500)throw Error('Record the DM review of the unknown original casting modifier.');
 const result=summary+'\nDM original casting modifier: '+reviewed+'. '+note;if(result.length>3000)throw Error('Keep the original casting-modifier review within the decision history limit.');return result;
}

// Use normal per-recipient Effects and indexes. Sharing the parent source state
// prevents self-target cleanup from restoring an older cast or concentration.
export async function prepareTurnBuffMutation(tx,{d,room,actor,request,next,captureRevision}){
 if(request.turnBuff===undefined)return null;
 const activating=request.guided.status==='awaiting-dm'&&next.guided.status==='active',ending=request.guided.status==='active'&&next.guided.status!=='active';if(!activating&&!ending)return null;
 const actors=new Map([[request.sourceActorKey,{value:actor,kind:d.sourceKind,actorId:d.sourceActorId,source:true}]]),tokens=new Map(),effects=[],removals=[],writes=[];
 async function readActor(key){if(actors.has(key))return actors.get(key);const at=key.indexOf(':'),kind=key.slice(0,at),actorId=key.slice(at+1),ref=d.doc(d.db,'rooms',d.roomCode,kind,actorId),snap=await tx.get(ref),entry={kind,actorId,ref,snap,value:snap.exists()?copy(snap.data()):null,source:false};actors.set(key,entry);return entry;}
 async function readToken(id){if(tokens.has(id))return tokens.get(id);const ref=d.doc(d.db,'rooms',d.roomCode,'tokens',id),snap=await tx.get(ref),entry={ref,snap,value:snap.exists()?{...copy(snap.data()),id}:null};tokens.set(id,entry);return entry;}
 let reviewedModifier=d.turnBuffReview?.castingModifier??null;
 if(activating&&(actor.visibility==='dm'||stateFor(actor,d.sourceKind).activeSpellForm))throw Error('Review the original public turn-buff caster and current body.');
 if(activating&&(!Number.isFinite(room.worldTime)||room.worldTime<request.castingContext.worldTime||room.worldTime>=request.castingContext.worldTime+request.turnBuff.profile.durationSeconds))throw Error('The original turn-buff duration ended or needs a clock review.');
 for(const recipient of request.turnBuff.recipients){
  const effectId=await turnBuffEffectId(request,recipient,d.roomCode),effectRef=d.doc(d.db,'rooms',d.roomCode,'effects',effectId),old=await tx.get(effectRef),target=await readActor(recipient.actorKey),token=await readToken(recipient.tokenId),state=target.value?stateFor(target.value,target.kind):null;
  if(activating){
   if(old.exists())throw Error('Retain the original turn-buff recipient effect instead of activating it twice.');
   if(!target.value||target.value.visibility==='dm'||state.activeSpellForm||!token.value||token.value.visibility==='dm'||token.value.spellForm||token.value.guidedCompanion||token.value.type==='object'||token.value.sourceType==='object'||token.value.linkedObjectId||conditionActorKey(token.value)!==recipient.actorKey)throw Error('Review the original public turn-buff recipient and current body.');
   const effect=createTurnBuffEffect(next,recipient,{effectId,roomCode:d.roomCode,userUid:d.userUid,concentration:stateFor(actor,d.sourceKind).concentration,reviewedModifier});effects.push({ref:effectRef,effect});
   state.effectConditions=index(state.effectConditions);state.effectConditions[effectId]='spell-buff';token.value.effectConditions=index(token.value.effectConditions);token.value.effectConditions[effectId]='spell-buff';target.dirty=true;token.dirty=true;
  }else if(old.exists()){
   const effect=normalizeEffectInstance({...old.data(),id:effectId}),cap=assertTurnBuffEffect(effect);if(cap.castId!==request.id||cap.sourceActorKey!==request.sourceActorKey||cap.targetActorKey!==recipient.actorKey||cap.targetTokenId!==recipient.tokenId||cap.slotLevel!==request.slotLevel||cap.startedAtWorldTime!==request.castingContext.worldTime||cap.concentrationStartedAtMillis!==request.concentrationStartedAtMillis)throw Error('Preserve the unrelated recipient effect and review the original turn buff.');
   const prepared=await prepareConditionMutation(tx,{...d,record:effect,remove:true,captureActorRevision:captureRevision}),preparedActor=prepared.character||prepared.monster;
   if(state){state.effectConditions=index(state.effectConditions);delete state.effectConditions[effectId];if(target.kind==='characters'){const released=releaseTemporaryHpPool(state,{effectId,castId:request.id});if(released.needsReview)throw Error(released.reason);}if(preparedActor)preparedActor[target.kind==='characters'?'combat':'spellcasting']=state;target.dirty=true;}
   removals.push({ref:effectRef,prepared});
  }else{
   // A normal manual removal may already have deleted this Effect. Clean an
   // orphaned pool only when its exact saved grant still names this paid cast.
   if(state){state.effectConditions=index(state.effectConditions);delete state.effectConditions[effectId];if(target.kind==='characters'){const released=releaseTemporaryHpPool(state,{effectId,castId:request.id});if(released.needsReview)throw Error(released.reason);if(released.released&&token.value&&conditionActorKey(token.value)===recipient.actorKey&&!token.value.spellForm)writes.push(()=>tx.update(token.ref,{temporaryHp:0,temporaryHpGrant:null,updatedAt:d.serverTimestamp()}));}target.dirty=true;}
   if(token.value){token.value.effectConditions=index(token.value.effectConditions);delete token.value.effectConditions[effectId];token.dirty=true;if(target.kind==='monsters'&&conditionActorKey(token.value)===recipient.actorKey&&!token.value.spellForm){const released=releaseTemporaryHpPool(token.value,{effectId,castId:request.id});if(released.needsReview)throw Error(released.reason);if(released.released)writes.push(()=>tx.update(token.ref,{temporaryHp:0,temporaryHpGrant:null,updatedAt:d.serverTimestamp()}));}}
  }
  if(state&&Object.keys(state.effectConditions||{}).length>100||token.value&&Object.keys(token.value.effectConditions||{}).length>100)throw Error('Resolve expired recipient effects before activating this turn buff.');
 }
 for(const entry of actors.values())if(entry.dirty&&!entry.source&&entry.snap?.exists())captureRevision?.(entry.snap,{sourceKind:entry.kind,sourceActorId:entry.actorId});
 return{effectIds:effects.map(e=>e.effect.id),write(){
  for(const removal of removals){removal.prepared.write();tx.delete(removal.ref);}
  for(const entry of actors.values())if(entry.dirty&&!entry.source&&entry.value)tx.update(entry.ref,{[entry.kind==='characters'?'combat':'spellcasting']:stateFor(entry.value,entry.kind),revision:(Number(entry.snap.data().revision)||0)+1,updatedAt:d.serverTimestamp()});
  for(const entry of tokens.values())if(entry.dirty&&entry.value)tx.update(entry.ref,{effectConditions:entry.value.effectConditions||{},updatedAt:d.serverTimestamp()});
  for(const write of writes)write();for(const {ref,effect}of effects)tx.set(ref,{...serializeEffectInstance(effect),updatedAt:d.serverTimestamp()});
 }};
}
