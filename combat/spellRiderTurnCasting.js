import {prepareCommandCastingGuard} from '../spells/spellCommandCasting.js';
import {prepareTurnBuffCastingGuard} from '../spells/spellTurnBuffCasting.js';
import {prepareNextHitCastingGuard} from '../spells/spellNextHitCasting.js';
import {prepareWeaponHitSpellCastingGuard} from '../spells/spellWeaponHitSpellCasting.js';
import {validDefenseRequest} from '../spells/spellDefenseRequest.js';
import {validCharmRequest} from '../spells/spellCharmRequest.js';
import {validHitPointPoolRequest} from '../spells/spellHitPointPoolRequest.js';
import {captureRiderActivation} from '../spells/spellRiderActivation.js';
import {captureSpellTurnAnchor} from './spellTurnClock.js';
import {validSpellRiderTurnCapture} from '../spells/spellRiderTurnCapture.js';
import {validSpellSaveEndingCapture} from '../spells/spellSaveEnding.js';
import {prepareOutlineCastingGuard} from '../spells/spellOutlineRequest.js';
import {prepareGuidedCompanionCastingGuard} from '../spells/guidedCompanionCasting.js';
import {prepareWeaponMarkCastingGuard} from '../spells/spellWeaponMarkPersistence.js';
import {prepareSpellConsumableCastingGuard} from '../spells/spellConsumableCasting.js';
const actorKey=token=>token?.linkedCharacterId?'characters:'+token.linkedCharacterId:token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'token:'+token?.id;
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');

// All reads and validation precede the enclosing cast's first database write.
// A later result uses this payment-time cursor instead of recapturing a turn.
// Stored save endings also start their duration at payment, not preview time.
export async function prepareSpellRiderTurnCastingGuard(transaction,{db,doc,roomCode,before={},after={},actorKind='characters',sourceActorId='',token,room={}}={}){
 await prepareCommandCastingGuard(transaction,{db,doc,roomCode,before,after,actorKind,sourceActorId,room});
 await prepareOutlineCastingGuard(transaction,{db,doc,roomCode,before,after,actorKind,sourceActorId,token,room});
 await prepareGuidedCompanionCastingGuard(transaction,{db,doc,roomCode,before,after,actorKind,sourceActorId,room});
 await prepareSpellConsumableCastingGuard(transaction,{db,doc,roomCode,before,after,actorKind,sourceActorId,room});
 await prepareWeaponMarkCastingGuard(transaction,{db,doc,roomCode,before,after,actorKind,sourceActorId,room});
 await prepareTurnBuffCastingGuard(transaction,{db,doc,roomCode,before,after,actorKind,sourceActorId,room});
 await prepareNextHitCastingGuard(transaction,{db,doc,roomCode,before,after,actorKind,sourceActorId,room});
 await prepareWeaponHitSpellCastingGuard(transaction,{db,doc,roomCode,before,after,actorKind,sourceActorId,room});
 const state=actor=>actorKind==='characters'?actor.combat:actor.spellcasting,previous=new Set((state(before)?.spellOutcomes||[]).map(row=>row?.id)),rows=state(after)?.spellOutcomes||[],source=actorKind+':'+sourceActorId;
 for(let index=0;index<rows.length;index++){
  const request=rows[index],rider=request?.turnTimingVersion!==undefined,ending=request?.saveEnding!==undefined,pool=request?.hitPointPool!==undefined,charm=request?.charm!==undefined,defense=request?.defense!==undefined;if(previous.has(request?.id)||!rider&&!ending&&!pool&&!charm&&!defense)continue;
  if(!validDefenseRequest(request)||!validCharmRequest(request)||!validHitPointPoolRequest(request)||!validSpellRiderTurnCapture(request)||!validSpellSaveEndingCapture(request)||!['characters','monsters'].includes(actorKind)||!id(sourceActorId)||!token||request.sourceActorKey!==source||request.sourceTokenId!==token.id||request.sourceCollection!=='tokens'||actorKey(token)!==source||token.visibility==='dm')throw Error('The timed spell’s casting creature changed. Select the spell again.');
  if(!Number.isFinite(room.worldTime)||room.worldTime<0)throw Error('Confirm the campaign time before casting a timed effect.');
  if(request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId||String(token.sceneId||'')!==String(request.sceneId||'')||String(token.floorId||'')!==String(request.floorId||''))throw Error('The timed spell’s map or floor changed. Select the spell again.');
  for(const target of request.targets){
   if(!id(target.tokenId)||target.collection!=='tokens')throw Error('Choose a public creature for this timed spell effect.');
   const snap=target.tokenId===token.id?null:await transaction.get(doc(db,'rooms',roomCode,'tokens',target.tokenId));
   if(snap&&!snap.exists())throw Error('A timed spell target no longer exists. Select the target again.');
   const current=snap?{...snap.data(),id:target.tokenId}:token,declared=target.characterId?'characters:'+target.characterId:target.monsterId?'monsters:'+target.monsterId:'token:'+target.tokenId;
   if(current.visibility==='dm'||current.type==='object'||current.sourceType==='object'||current.linkedObjectId||actorKey(current)!==declared||String(current.sceneId||'')!==String(target.sceneId||'')||String(current.floorId||'')!==String(target.floorId||''))throw Error('A timed spell target changed creature, visibility, scene or floor. Select the target again.');
  }
  const initiative=room.initiativeState||{},tracked=room.spellTurns;
  if(initiative.combatActive&&(rider||request.poolTurnTimingVersion===1)){
   if(tracked?.schemaVersion!==1)throw Error('Track the creature turns before casting this timed effect, or resolve the cast with the DM.');
   if(tracked.activeKey!==(tracked.participants?.[initiative.currentCombatantId]||''))throw Error('The tracked current creature changed. Have the DM advance initiative before casting this timed effect.');
   if(request.poolTurnTimingVersion===1){const known=source.startsWith('characters:')?Object.values(tracked.participants||{}).includes(source):tracked.participants?.[token.id]===source;if(!known)throw Error('Track the original caster turn before casting this condition pool.');}
   for(const rule of request.riders||[]){
    const anchors=rule.duration.includes('source')?[[token.id,source]]:request.targets.map(target=>[target.tokenId,target.characterId?'characters:'+target.characterId:target.monsterId?'monsters:'+target.monsterId:'token:'+target.tokenId]);
    for(const [targetId,key]of anchors){const known=key.startsWith('characters:')?Object.values(tracked.participants||{}).includes(key):tracked.participants?.[targetId]===key;if(!known)throw Error('Track the caster or affected creature’s turn before casting this timed effect, or resolve it with the DM.');}
   }
  }
  const prepared={...request,castingContext:{...request.castingContext,worldTime:room.worldTime,initiative:{combatActive:initiative.combatActive===true,currentCombatantId:initiative.currentCombatantId||'',turnCounter:Number(initiative.turnCounter)||0,initiativeOrder:(initiative.initiativeOrder||[]).map(row=>({tokenId:row.tokenId||row.id||row}))}}};
  const captured=captureSpellTurnAnchor(prepared,room,source);
  for(const rule of captured.riders||[])if(rule.activation)captureRiderActivation(captured,rule);
  if(!validDefenseRequest(captured)||!validCharmRequest(captured)||!validHitPointPoolRequest(captured)||!validSpellRiderTurnCapture(captured)||!validSpellSaveEndingCapture(captured))throw Error('The saved timed effect needs DM review before casting.');
  rows[index]=captured;
 }
}
