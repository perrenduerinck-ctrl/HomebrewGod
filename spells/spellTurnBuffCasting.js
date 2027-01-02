import {captureTurnBuffTiming} from './spellTurnBuffTurns.js';
import {validTurnBuffDeclaration} from './spellTurnBuffDeclaration.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {chargedProjectilePosition} from './chargedProjectiles.js';
const stateFor=(actor,kind)=>kind==='characters'?actor.combat:actor.spellcasting;
export async function prepareTurnBuffCastingGuard(tx,{db,doc,roomCode,before={},after={},actorKind='characters',sourceActorId='',room={}}={}){
 const oldIds=new Set((stateFor(before,actorKind)?.spellOutcomes||[]).map(r=>r.id)),source=actorKind+':'+sourceActorId;
 for(const request of stateFor(after,actorKind)?.spellOutcomes||[]){
  if(oldIds.has(request.id)||request.turnBuff===undefined)continue;
  if(!validTurnBuffDeclaration(request)||request.sourceActorKey!==source||request.guided.context.roomCode!==roomCode||before.visibility==='dm'||after.visibility==='dm'||stateFor(before,actorKind)?.activeSpellForm||stateFor(after,actorKind)?.activeSpellForm)throw Error('Review the original public turn-buff caster and willing touch recipients before spending.');
  const sourceSnap=await tx.get(doc(db,'rooms',roomCode,'tokens',request.sourceTokenId)),caster=sourceSnap.exists()?{...sourceSnap.data(),id:request.sourceTokenId}:null;
  if(!caster||caster.visibility==='dm'||caster.spellForm||caster.guidedCompanion||caster.type==='object'||caster.sourceType==='object'||caster.linkedObjectId||conditionActorKey(caster)!==source||chargedProjectilePosition(caster)!==request.turnBuff.sourcePosition||String(caster.sceneId||'')!==request.sceneId||String(caster.floorId||'')!==request.floorId||request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId)throw Error('The original turn-buff caster, body, position or map changed. Review actual touch again.');
  for(const recipient of request.turnBuff.recipients){
   if(recipient.turnTiming!==null)throw Error('Capture the actual recipient start-turn schedule when paying this new cast.');
   const snapshot=recipient.tokenId===caster.id?sourceSnap:await tx.get(doc(db,'rooms',roomCode,'tokens',recipient.tokenId)),token=snapshot.exists()?{...snapshot.data(),id:recipient.tokenId}:null;
   if(!token||token.visibility==='dm'||token.spellForm||token.guidedCompanion||token.type==='object'||token.sourceType==='object'||token.linkedObjectId||conditionActorKey(token)!==recipient.actorKey||chargedProjectilePosition(token)!==recipient.position||String(token.sceneId||'')!==request.sceneId||String(token.floorId||'')!==request.floorId)throw Error('A willing touch recipient changed creature, position or floor. Review the actual recipients again.');
   const at=recipient.actorKey.indexOf(':'),kind=recipient.actorKey.slice(0,at),snap=await tx.get(doc(db,'rooms',roomCode,kind,recipient.actorKey.slice(at+1)));
   if(!snap.exists()||snap.data().visibility==='dm'||stateFor(snap.data(),kind)?.activeSpellForm)throw Error('Review the actual public recipient and current body.');
  }
  if(!Number.isFinite(room.worldTime)||room.worldTime<0||room.worldTime>1000000000000-request.turnBuff.profile.durationSeconds)throw Error('Review campaign time before casting the turn buff.');
  request.castingContext={...request.castingContext,worldTime:room.worldTime};
  for(const recipient of request.turnBuff.recipients)recipient.turnTiming=captureTurnBuffTiming(room,recipient.tokenId);
 }
}
