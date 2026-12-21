import {reconcileWeaponCantripBoom} from './weaponCantripBoomMovementPersistence.js';
import {chargedProjectilePosition} from './chargedProjectiles.js';
export function createBoomMovementObserver({getRoomData,getActors,getTokens,getIsDm,getDependencies,onChange=()=>{},onNotice=()=>{},reconcile=reconcileWeaponCantripBoom}){
 const attempts=new Map(),inflight=new Set(),errors=new Map();let epoch=0;
 function stop(){epoch++;attempts.clear();inflight.clear();errors.clear();}
 function refresh(events){
  if(!getIsDm())return;
  const pending=events.filter(row=>row?.version===2&&row.status==='pending'&&!row.movement.needsReview),ids=new Set(pending.map(row=>row.id));
  for(const id of attempts.keys())if(!ids.has(id)){attempts.delete(id);errors.delete(id);}
  const room=getRoomData(),tokens=getTokens(),actors=getActors();
  for(const row of pending){
   const targetKind=row.primary.characterId?'characters':'monsters',targetId=row.primary.characterId||row.primary.monsterId,actor=actors.find(actor=>actor.kind===targetKind&&actor.id===targetId),target=tokens.find(token=>token.id===row.primary.tokenId),caster=tokens.find(token=>token.id===row.sourceTokenId),deps=getDependencies(),scope=JSON.stringify([deps.roomCode,deps.userUid]);
   const signature=JSON.stringify([scope,row,room.worldTime,room.spellTurns?.revision,room.initiativeState,room.currentMap?.id||room.currentMapId,actor?.value.revision,actor?.value[targetKind==='characters'?'combat':'spellcasting']?.spellMovementJournal,target?chargedProjectilePosition(target):null,target?.movedAtMillis,caster?chargedProjectilePosition(caster):null]);
   if(inflight.has(row.id)||attempts.get(row.id)===signature)continue;
   const generation=epoch;attempts.set(row.id,signature);inflight.add(row.id);
   const current=()=>{const now=getDependencies();return generation===epoch&&scope===JSON.stringify([now.roomCode,now.userUid])&&getIsDm();};
   void Promise.resolve().then(()=>{if(current())return reconcile({...deps,sourceActorId:row.sourceActorId,eventId:row.id});}).then(result=>{if(current()&&result){errors.delete(row.id);if(result.changed)onChange();}}).catch(error=>{if(current()){errors.set(row.id,error.message||'Movement thunder could not synchronize.');onNotice(errors.get(row.id));onChange();}}).finally(()=>{if(generation===epoch){inflight.delete(row.id);queueMicrotask(()=>{const rows=getRoomData().spellWeaponCantripBooms;if(current()&&Array.isArray(rows))refresh(rows);});}});
  }
 }
 function retry(eventId,events){attempts.delete(eventId);errors.delete(eventId);refresh(events);}
 return {refresh,stop,retry,error:eventId=>errors.get(eventId)||''};
}
