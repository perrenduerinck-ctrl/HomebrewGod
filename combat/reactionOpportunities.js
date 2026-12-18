import {assertWeaponHitReceipt} from './weaponHitDamage.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {assertRepeatAttackUseReceipt} from '../spells/spellRepeatAttackMarkers.js';
import {repeatAttackSourceKey,readRepeatAttackActors} from '../spells/spellRepeatAttackSource.js';
import {assertCastInterruptionReleased,castInterruptionRows} from './castInterruptions.js';
import {getSpellRequestWardTag} from '../spells/spellBehaviorPresets.js';
import {runActorTransaction} from './actorTransaction.js';
import {isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {readCombatEffects} from '../effects/combatEffects.js';
import {getReactionDefenseOptions} from './reactionDefenses.js';
import {captureReactionWindow,addReactionWindow,reactionWindows,matchesReactionEvent,reactionEventSignature,reactionActorKey,reactionOwnerKey} from './reactionWindows.js';
import {synchronizeReactionEconomy,hydrateActorSpellTurnState} from './actionEconomy.js';
const state=(a,k)=>k==='characters'?a.combat:a.spellcasting;
// The DM checks fresh public actors before applying an event. A known defense
// creates a persisted pause; a player queue never authorizes the room write.
export async function offerAvailableDefenseWindows(d){
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceKind,sourceActorId,requestId}=d;
 return runActorTransaction(d,async(tx,capture)=>{
  const scope=()=>{const s=d.getCurrentScope?.()||{roomCode,userUid};if(s.roomCode!==roomCode||s.userUid!==userUid)throw new Error('The room or account changed.');};scope();
  const roomRef=doc(db,'rooms',roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw new Error('Only the current room DM can offer defensive reactions.');
  const room=cloneFirestoreData(roomSnap.data()),initiative=room.initiativeState||{};if(!initiative.combatActive)return {opened:0};
  const sourceSnap=await tx.get(doc(db,'rooms',roomCode,sourceKind,sourceActorId));capture(sourceSnap);const request=sourceSnap.exists()?state(sourceSnap.data(),sourceKind)?.spellOutcomes?.find(r=>r.id===requestId):null;
  if(sourceSnap.data()?.visibility==='dm'||!request||request.status!=='pending'||!isSpellOutcomeRequest(request)||!request.attack&&!getSpellRequestWardTag(request)||request.sourceCollection!=='tokens')return {opened:0};
  await assertRepeatAttackUseReceipt(room,request,{sourceActorKey:sourceKind+':'+sourceActorId});
  assertWeaponHitReceipt(room,request,{sourceActorKey:sourceKind+':'+sourceActorId});
  assertCastInterruptionReleased(castInterruptionRows(room),sourceKind,sourceActorId,request);
  const fromSnap=await tx.get(doc(db,'rooms',roomCode,'tokens',request.sourceTokenId)),from=fromSnap.exists()?{...fromSnap.data(),id:request.sourceTokenId}:null;
  if(!from||from.visibility==='dm'||repeatAttackSourceKey(request,from)!==sourceKind+':'+sourceActorId||!request.repeatAction&&(String(from.sceneId||'')!==request.sceneId||String(from.floorId||'')!==request.floorId)||request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId)return {opened:0};
  const repeatActors=new Map([[sourceKind+':'+sourceActorId,{value:sourceSnap.data(),kind:sourceKind,id:sourceActorId}]]);if(request.repeatAction)await readRepeatAttackActors(tx,{...d,token:from,actors:repeatActors});
  let opened=0;const visited=new Set(),context={initiative,worldTime:Number(room.worldTime)||0,spellTurns:room.spellTurns},turnKey=[initiative.roundNumber,initiative.turnCounter,initiative.currentCombatantId].join(':');
  for(const target of request.targets){
   if(target.collection!=='tokens')continue;const toSnap=await tx.get(doc(db,'rooms',roomCode,'tokens',target.tokenId)),to=toSnap.exists()?{...toSnap.data(),id:target.tokenId}:null,expected=target.characterId?'characters:'+target.characterId:target.monsterId?'monsters:'+target.monsterId:'';
   if(!to||to.visibility==='dm'||reactionActorKey(to)!==expected||String(to.sceneId||'')!==request.sceneId||String(to.floorId||'')!==request.floorId)continue;
   if(request.repeatAction)await readRepeatAttackActors(tx,{...d,token:to,actors:repeatActors});
   const owner=reactionOwnerKey(to);if(!owner||visited.has(owner))continue;
   const trigger=request.attack?'attack':'ward',units=trigger==='ward'?[{id:target.tokenId}]:request.units.length?request.units.filter(u=>u.targetId===target.tokenId):[{id:target.tokenId}];
   if(trigger==='ward'&&reactionWindows(room).some(w=>matchesReactionEvent(w,sourceKind,sourceActorId,request.id)&&w.trigger==='ward'&&w.targetActorKey===owner&&(w.rollSignature===reactionEventSignature(request,w.unitId,'ward',w.targetTokenId)||w.finalRollSignature===reactionEventSignature(request,w.unitId,'ward',w.targetTokenId)))){visited.add(owner);continue;}
   const unit=units.find(u=>{if(trigger==='attack'&&!['hit','critical'].includes(request.attackRolls?.[u.id]?.outcome||d.decisions?.[u.id]?.outcome))return false;const sig=reactionEventSignature(request,u.id,trigger,target.tokenId);return !reactionWindows(room).some(w=>matchesReactionEvent(w,sourceKind,sourceActorId,request.id)&&w.unitId===u.id&&(w.rollSignature===sig||w.finalRollSignature===sig));});if(!unit)continue;
   const split=owner.indexOf(':'),kind=owner.slice(0,split),id=owner.slice(split+1);if(!['characters','monsters'].includes(kind)||!id)continue;
   const actorSnap=owner===sourceKind+':'+sourceActorId?sourceSnap:await tx.get(doc(db,'rooms',roomCode,kind,id));if(!actorSnap.exists()||actorSnap.data().visibility==='dm')continue;const actor=actorSnap.data();
   const ledgerSnap=await tx.get(doc(db,'rooms',roomCode,'combatTurns',to.id)),economy=hydrateActorSpellTurnState(synchronizeReactionEconomy(ledgerSnap.exists()?ledgerSnap.data():{},initiative,to.id),state(actor,kind)?.spellTurnState,turnKey);if(!economy.combatActive||!economy.reactionAvailable)continue;
   const effects=await readCombatEffects(tx,{db,doc,roomCode,token:to,context});if(trigger==='ward'&&effects.some(e=>e.spell?.wardTags?.includes(getSpellRequestWardTag(request))))continue;
   if(!getReactionDefenseOptions({actor,kind,token:to,effects}).some(o=>trigger!=='ward'||o.profile.wardTag===getSpellRequestWardTag(request)))continue;
   if(trigger==='attack'&&!request.attackRolls?.[unit.id])throw new Error('Record this external hit in Spell results before applying damage so its defensive reaction can be resolved.');
   const added=addReactionWindow(room,captureReactionWindow({room,sourceKind,sourceActorId,request,unitId:unit.id,sourceToken:from,targetToken:to}));room.reactionWindows=added.rows;if(!added.alreadyOpen)opened++;visited.add(owner);
  }
  if(opened){scope();tx.update(roomRef,{reactionWindows:room.reactionWindows,updatedAt:serverTimestamp()});}return {opened};
 });
}
