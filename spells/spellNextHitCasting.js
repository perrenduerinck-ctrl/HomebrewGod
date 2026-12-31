import {validNextHitDeclaration} from './spellNextHitDeclaration.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
const stateFor=(actor,kind)=>kind==='characters'?actor.combat:actor.spellcasting;
export async function prepareNextHitCastingGuard(tx,{db,doc,roomCode,before={},after={},actorKind='characters',sourceActorId='',room={}}={}){
 const oldIds=new Set((stateFor(before,actorKind)?.spellOutcomes||[]).map(r=>r.id)),source=actorKind+':'+sourceActorId;
 for(const request of stateFor(after,actorKind)?.spellOutcomes||[]){
  if(oldIds.has(request.id)||request.nextHitSpell===undefined)continue;
  if(!validNextHitDeclaration(request)||request.sourceActorKey!==source||request.guided.context.roomCode!==roomCode||before.visibility==='dm'||after.visibility==='dm'||stateFor(before,actorKind)?.activeSpellForm||stateFor(after,actorKind)?.activeSpellForm)throw Error('Review the actual public next-hit caster before spending.');
  const snap=await tx.get(doc(db,'rooms',roomCode,'tokens',request.sourceTokenId)),token=snap.exists()?{...snap.data(),id:request.sourceTokenId}:null;
  if(!token||token.visibility==='dm'||token.spellForm||token.guidedCompanion||token.type==='object'||token.sourceType==='object'||token.linkedObjectId||conditionActorKey(token)!==source||String(token.sceneId||'')!==request.sceneId||String(token.floorId||'')!==request.floorId||request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId)throw Error('The original next-hit caster, body, map or floor changed.');
  if(typeof room.worldTime!=='number'||!Number.isFinite(room.worldTime)||room.worldTime<0||room.worldTime>Number.MAX_SAFE_INTEGER-request.nextHitSpell.profile.durationSeconds)throw Error('Review campaign time before preparing the next weapon hit.');
  request.castingContext={...request.castingContext,worldTime:room.worldTime};
 }
}
