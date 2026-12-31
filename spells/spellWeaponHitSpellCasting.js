import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {captureWeaponHitSpellTrigger,validWeaponHitSpellDeclaration} from './spellWeaponHitSpells.js';
import {captureExternalHitTrigger} from './spellExternalHitTrigger.js';
import {assertExternalHitOpportunityUnused} from './spellHitExternalRecords.js';
const canonical=v=>JSON.stringify(v,(_key,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const stateFor=(actor,kind)=>kind==='characters'?actor.combat:actor.spellcasting;
const publicCreature=t=>t&&t.visibility!=='dm'&&t.collection!=='dmTokens'&&!t.spellForm&&t.type!=='object'&&t.sourceType!=='object'&&!t.linkedObjectId&&!t.guidedCompanion;
// Revalidate the actual original protected hit before the parent commits its
// selected class resource and Bonus Action. This read phase never creates a hit.
export async function prepareWeaponHitSpellCastingGuard(tx,{db,doc,roomCode,before={},after={},actorKind='characters',sourceActorId='',room={}}={}){
 const oldRows=stateFor(before,actorKind)?.spellOutcomes||[],oldIds=new Set(oldRows.map(row=>row.id)),source=actorKind+':'+sourceActorId;
 for(const request of stateFor(after,actorKind)?.spellOutcomes||[]){
  if(oldIds.has(request.id)||request.weaponHitSpell===undefined)continue;
  if(!['characters','monsters'].includes(actorKind)||before.visibility==='dm'||after.visibility==='dm'||stateFor(before,actorKind)?.activeSpellForm||stateFor(after,actorKind)?.activeSpellForm||!validWeaponHitSpellDeclaration(request)||request.sourceActorKey!==source||request.guided.context.roomCode!==roomCode)throw Error('Review the actual public after-hit spell caster before spending.');
  const declared=request.weaponHitSpell,external=declared.trigger.method==='dm-reviewed-hit',original=oldRows.find(row=>row.id===declared.trigger.requestId);if(!external&&!original)throw Error('The original recorded hit is no longer available. Use separate DM resolution for historical or external hits.');
  const [from,to]=await Promise.all([tx.get(doc(db,'rooms',roomCode,'tokens',declared.trigger.sourceTokenId)),tx.get(doc(db,'rooms',roomCode,'tokens',declared.trigger.targetTokenId))]);if(!from.exists()||!to.exists())throw Error('The actual hit attacker or victim is no longer mapped.');
  const sourceToken={...from.data(),id:declared.trigger.sourceTokenId},targetToken={...to.data(),id:declared.trigger.targetTokenId};if(!publicCreature(sourceToken)||!publicCreature(targetToken)||conditionActorKey(sourceToken)!==source||String(sourceToken.sceneId||'')!==request.sceneId||String(sourceToken.floorId||'')!==request.floorId||String(targetToken.sceneId||'')!==request.sceneId||String(targetToken.floorId||'')!==request.floorId||request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId)throw Error('The actual hit creature, current body, map or floor changed. Review this casting again.');
  const key=conditionActorKey(targetToken);if(key&&key!==source){const at=key.indexOf(':'),snap=await tx.get(doc(db,'rooms',roomCode,key.slice(0,at),key.slice(at+1)));if(!snap.exists()||snap.data().visibility==='dm'||stateFor(snap.data(),key.slice(0,at))?.activeSpellForm)throw Error('Private, transformed or removed hit victims need separate DM resolution.');}
  const actual=external?captureExternalHitTrigger({...declared.trigger,profile:declared.profile,room,requests:oldRows,sourceToken,targetToken}):captureWeaponHitSpellTrigger({profile:declared.profile,room,request:original,sourceActorKey:source,sourceToken,targetToken,immediateHitReviewed:declared.trigger.immediateHitReviewed,originalCostReviewed:declared.trigger.originalCostReviewed});if(canonical(actual)!==canonical(declared.trigger))throw Error('The original eligible hit changed before spell payment. Review it again.');
  if(external)assertExternalHitOpportunityUnused(room,request);
  if(room.initiativeState?.combatActive&&room.initiativeState.currentCombatantId!==sourceToken.id)throw Error('Use the actual caster’s turn and Bonus Action for this after-hit spell.');
  if(typeof room.worldTime!=='number'||!Number.isFinite(room.worldTime)||room.worldTime<0||room.worldTime>Number.MAX_SAFE_INTEGER-60)throw Error('Confirm the actual campaign clock before starting the original hit spell.');
  request.castingContext={...request.castingContext,worldTime:room.worldTime};
 }
}
