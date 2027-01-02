import {validCommandRequest} from './spellCommandRequest.js';
import {captureCommandTiming} from './spellCommandTurns.js';
import {captureSpellMovementOrigin} from './spellForcedMovement.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {hitTurnSignature} from './spellHitTurnTiming.js';
const state=(actor,kind)=>kind==='characters'?actor.combat:actor.spellcasting;
const point=token=>{const value=captureSpellMovementOrigin(token);return value?{x:value.x,y:value.y,elevation:value.elevation}:null;};
export async function prepareCommandCastingGuard(tx,{db,doc,roomCode,before={},after={},actorKind='characters',sourceActorId='',room={}}={}){
 const prior=new Set((state(before,actorKind)?.spellOutcomes||[]).map(row=>row.id)),sourceKey=actorKind+':'+sourceActorId;
 for(const request of state(after,actorKind)?.spellOutcomes||[]){
  if(prior.has(request.id)||request.command===undefined)continue;
  if(!validCommandRequest(request)||request.sourceActorKey!==sourceKey||before.visibility==='dm'||after.visibility==='dm'||state(before,actorKind)?.activeSpellForm||state(after,actorKind)?.activeSpellForm||!Number.isFinite(room.worldTime)||room.worldTime<0)throw Error('Review the actual public Command caster, word, body and campaign time before spending.');
  const sourceSnap=await tx.get(doc(db,'rooms',roomCode,'tokens',request.sourceTokenId)),source=sourceSnap.exists()?{...sourceSnap.data(),id:request.sourceTokenId}:null;
  const ordinary=token=>token&&token.visibility!=='dm'&&!token.spellForm&&!token.guidedCompanion&&token.type!=='object'&&token.sourceType!=='object'&&!token.linkedObjectId;
  if(!ordinary(source)||conditionActorKey(source)!==sourceKey||hitTurnSignature(point(source))!==hitTurnSignature(request.linkedTargets.origin)||String(source.sceneId||'')!==String(request.sceneId||'')||String(source.floorId||'')!==String(request.floorId||'')||request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId)throw Error('The original Command caster, position, map or floor changed. Review casting again.');
  for(const recipient of request.command.recipientTurns){
   if(recipient.timing!==null)throw Error('Capture the original recipient turn only when paying this new Command.');
   const snap=recipient.tokenId===source.id?sourceSnap:await tx.get(doc(db,'rooms',roomCode,'tokens',recipient.tokenId)),token=snap.exists()?{...snap.data(),id:recipient.tokenId}:null,original=request.linkedTargets.targets.find(row=>row.tokenId===recipient.tokenId);
   if(!ordinary(token)||conditionActorKey(token)!==recipient.actorKey||hitTurnSignature(point(token))!==hitTurnSignature(original?.origin)||String(token.sceneId||'')!==String(request.sceneId||'')||String(token.floorId||'')!==String(request.floorId||''))throw Error('A Command recipient changed creature, position or floor. Review the original recipients.');
   const at=recipient.actorKey.indexOf(':'),kind=recipient.actorKey.slice(0,at),actor=await tx.get(doc(db,'rooms',roomCode,kind,recipient.actorKey.slice(at+1)));
   if(!actor.exists()||actor.data().visibility==='dm'||state(actor.data(),kind)?.activeSpellForm)throw Error('Review the actual public Command recipient and current body.');
   recipient.timing=captureCommandTiming(room,recipient.tokenId,recipient.actorKey);
  }
  request.castingContext={...request.castingContext,worldTime:room.worldTime};
  if(!validCommandRequest(request))throw Error('The paid Command turn capture needs review.');
 }
}
