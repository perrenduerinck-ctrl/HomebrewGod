import {spellConsumableScope,validSpellConsumableCapture,readSpellConsumablePools,createSpellConsumablePool} from './spellConsumables.js';
const linked=token=>token?.linkedCharacterId?'characters:'+token.linkedCharacterId:token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
export async function prepareSpellConsumableCastingGuard(tx,{db,doc,roomCode,before={},after={},actorKind='characters',sourceActorId='',room={}}={}){
 const state=actor=>actorKind==='characters'?actor.combat:actor.spellcasting,prior=new Set((state(before)?.spellOutcomes||[]).map(row=>row.id));
 for(const request of state(after)?.spellOutcomes||[]){
  if(prior.has(request.id)||request?.guided?.mode?.version!==4)continue;
  if(before.visibility==='dm'||after.visibility==='dm')throw Error('Use private DM resolution for private berry creation; shared supplies require a public original source.');
  spellConsumableScope(request);
  if(!validSpellConsumableCapture(request)||request.guided.context.roomCode!==roomCode||request.sourceActorKey!==actorKind+':'+sourceActorId)throw Error('Review the original consumable source before spending.');
  if(request.targets.some(target=>(actorKind==='characters'?target.characterId!==sourceActorId:target.monsterId!==sourceActorId||target.tokenId!==request.sourceTokenId)))throw Error('These berries are created in the actual caster’s hands; no other creature is healed during casting.');
  if(request.sourceTokenId){const snap=await tx.get(doc(db,'rooms',roomCode,'tokens',request.sourceTokenId)),token=snap.data();if(!snap.exists()||token.visibility==='dm'||linked(token)!==request.sourceActorKey)throw Error('The original public caster changed. Preview the actual berry creation again.');}
  if(typeof room.worldTime!=='number'||!Number.isFinite(room.worldTime)||room.worldTime<0||room.worldTime>Number.MAX_SAFE_INTEGER-86400)throw Error('Review the actual campaign clock before starting the berries’ original potency.');
  request.castingContext={...request.castingContext,worldTime:room.worldTime};
 }
}
export function prepareSpellConsumableActivation({room,actor,request,next,commandId,userUid,atMillis}){
 if(request?.guided?.mode?.version!==4||request.guided.status!=='awaiting-dm'||next.guided.status!=='active')return null;
 const rows=readSpellConsumablePools(room),pool=createSpellConsumablePool(next,{commandId,byUid:userUid,atMillis,sourceName:String(actor.identity?.name||actor.name||'Caster').slice(0,120)});
 if(rows.some(row=>row.scope===pool.scope))throw Error('This original supply already has a protected creation record. Review its saved quantity instead of creating another.');
 const result=[...rows,pool];readSpellConsumablePools({spellConsumablePools:result});return result;
}
