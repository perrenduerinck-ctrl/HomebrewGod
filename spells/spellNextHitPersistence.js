import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {assertNextHitArmedEffect,assertNextHitFrightenedEffect,createNextHitArmedEffect} from './spellNextHitEffect.js';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';
const stateFor=(actor,kind)=>kind==='characters'?(actor.combat||={}):(actor.spellcasting||={});
const index=value=>{if(value===undefined)return{};if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Review the original next-hit effect index.');return{...value};};
export async function nextHitArmedEffectId(request,roomCode){const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(['next-hit-armed-v1',roomCode,request.sourceActorKey,request.id])));return'next-hit-'+[...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('');}
export async function prepareNextHitMutation(tx,{d,room,actor,request,next}){
 if(request.nextHitSpell===undefined)return null;
 const activating=request.guided.status==='awaiting-dm'&&next.guided.status==='active',ending=request.guided.status==='active'&&next.guided.status!=='active';if(!activating&&!ending)return null;
 const effectId=await nextHitArmedEffectId(request,d.roomCode),effectRef=d.doc(d.db,'rooms',d.roomCode,'effects',effectId),tokenRef=d.doc(d.db,'rooms',d.roomCode,'tokens',request.sourceTokenId),[old,tokenSnap]=await Promise.all([tx.get(effectRef),tx.get(tokenRef)]),state=stateFor(actor,d.sourceKind);
 let effect=null,fearRemoval=null;
 if(activating){
  if(old.exists())throw Error('The original next-hit spell is already armed.');
  const token=tokenSnap.data();if(!tokenSnap.exists()||token.visibility==='dm'||token.spellForm||conditionActorKey(token)!==request.sourceActorKey||String(token.sceneId||'')!==request.sceneId||String(token.floorId||'')!==request.floorId||request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId||state.activeSpellForm||actor.visibility==='dm')throw Error('Review the original public next-hit caster and current body.');
  if(!Number.isFinite(room.worldTime)||room.worldTime<request.castingContext.worldTime||room.worldTime>=request.castingContext.worldTime+request.nextHitSpell.profile.durationSeconds)throw Error('The original next-hit duration ended or needs a clock review.');
  effect=createNextHitArmedEffect(next,{effectId,roomCode:d.roomCode,userUid:d.userUid,reviewedSaveDc:d.hitSpellReview?.saveDc??null,concentration:state.concentration});
 }else{
  const fearRef=d.doc(d.db,'rooms',d.roomCode,'effects',effectId+'-fear'),fearSnap=await tx.get(fearRef);
  if(!old.exists()&&!fearSnap.exists())return null;
  const cap=old.exists()?assertNextHitArmedEffect(normalizeEffectInstance({...old.data(),id:effectId})):assertNextHitFrightenedEffect(normalizeEffectInstance({...fearSnap.data(),id:effectId+'-fear'}));if(cap.castId!==request.id||cap.sourceActorKey!==request.sourceActorKey||cap.concentrationStartedAtMillis!==request.concentrationStartedAtMillis)throw Error('Preserve the unrelated next-hit effect and review the original spell.');
  if(fearSnap.exists()){
   if(old.exists())throw Error('Review conflicting armed and frightened next-hit effects.');
   const fear=normalizeEffectInstance({...fearSnap.data(),id:effectId+'-fear'});assertNextHitFrightenedEffect(fear);const prepared=await prepareConditionMutation(tx,{...d,record:fear,remove:true});
   // The parent owns the latest guided state. Share that object with deferred
   // cleanup so an old source clone cannot restore its cast or concentration.
   if(prepared.activationSource)prepared.activationSource.value[d.sourceKind==='characters'?'combat':'spellcasting']=state;
   if(fear.spell.targetActorKey===request.sourceActorKey){const target=prepared.character||prepared.monster;delete state.effectConditions?.[fear.id];target[d.sourceKind==='characters'?'combat':'spellcasting']=state;}
   fearRemoval={write(){prepared.write();tx.delete(fearRef);}};
  }
 }
 const actorIndex=index(state.effectConditions),tokenIndex=index(tokenSnap.data()?.effectConditions);if(activating){actorIndex[effectId]='spell-buff';tokenIndex[effectId]='spell-buff';}else{delete actorIndex[effectId];delete tokenIndex[effectId];if(fearRemoval)delete tokenIndex[effectId+'-fear'];}if(Object.keys(actorIndex).length>100||Object.keys(tokenIndex).length>100)throw Error('Review expired effects before preparing the next hit.');state.effectConditions=actorIndex;
 return{effectId,write(){fearRemoval?.write();if(tokenSnap.exists())tx.update(tokenRef,{effectConditions:tokenIndex,updatedAt:d.serverTimestamp()});if(effect)tx.set(effectRef,{...serializeEffectInstance(effect),updatedAt:d.serverTimestamp()});else tx.delete(effectRef);}};
}
