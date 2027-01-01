import {readTemporaryHpPool,releaseTemporaryHpPool} from './spellTemporaryHp.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {getEffectExpirationReason} from '../effects/effectDuration.js';
import {assertTurnBuffEffect} from './spellTurnBuffTurns.js';

// HP resolution cannot depend on an open DM Effects panel. Settle the marked
// pool against its actual original Effect and concentration inside the same
// transaction before any damage absorption. Legacy/nonconcentrating pools keep
// their existing format and behavior; a later manual pool has severed ownership.
export async function reconcileTurnBuffTemporaryHp(tx,{db,doc,roomCode,state,targetActorKey,tokenId='',context={},actors=null}={}){
 if(state?.temporaryHpGrant?.version!==2||state.temporaryHpGrant.turnBuff!==true)return{changed:false};
 const pool=readTemporaryHpPool(state);if(pool.needsReview)throw Error(pool.reason);const grant=pool.grant;
 if(!Number.isFinite(context.worldTime)||context.worldTime<0)throw Error('Refresh campaign time before resolving spell-owned temporary HP.');
 const snap=await tx.get(doc(db,'rooms',roomCode,'effects',grant.effectId));let reason='The original turn-buff Effect was removed.';
 if(snap.exists()){
  const effect=normalizeEffectInstance({...snap.data(),id:grant.effectId}),cap=assertTurnBuffEffect(effect);
  if(context.worldTime<cap.startedAtWorldTime)throw Error('Restore the original campaign time before using turn-buff temporary HP.');
  if(effect.roomCode!==roomCode||cap.castId!==grant.castId||cap.targetActorKey!==targetActorKey||targetActorKey.startsWith('monsters:')&&cap.targetTokenId!==tokenId||cap.amount!==grant.maximum||cap.expiresAtWorldTime!==grant.expiresAtWorldTime)throw Error('Review the original turn-buff temporary-HP ownership and recipient.');
  const at=cap.sourceActorKey.indexOf(':'),kind=cap.sourceActorKey.slice(0,at),source=actors?.get(cap.sourceActorKey)?.value;
  let concentration;if(source)concentration=source[kind==='characters'?'combat':'spellcasting']?.concentration;else{const snapshot=await tx.get(doc(db,'rooms',roomCode,kind,cap.sourceActorKey.slice(at+1)));concentration=snapshot.data()?.[kind==='characters'?'combat':'spellcasting']?.concentration;}
  const ending=getEffectExpirationReason(effect,{...context,concentrationByActor:{[cap.sourceActorKey]:concentration||null}});if(!ending)return{changed:false};reason=ending;
 }
 const result=releaseTemporaryHpPool(state,{effectId:grant.effectId,castId:grant.castId});if(result.needsReview)throw Error(result.reason);return{changed:result.released,effectId:grant.effectId,castId:grant.castId,removed:result.removed||0,reason};
}
