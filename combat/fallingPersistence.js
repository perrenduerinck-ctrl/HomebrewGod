import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from './actorTransaction.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {recordSpellMovement} from './spellMovementJournal.js';
import {createFallingEvent,readFallingEvents,queueFallingEvent,reviewSafeDescent,concludeFallingEvent} from './fallingEvents.js';
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const scope=d=>{const s=d.getCurrentScope?.()||d;if(s.roomCode!==d.roomCode||s.userUid!==d.userUid)throw Error('The room or account changed; the falling record was retained.');};
const keyFor=t=>t.linkedCharacterId?'characters:'+t.linkedCharacterId:t.linkedMonsterId||t.linkedMonster?.id?'monsters:'+(t.linkedMonsterId||t.linkedMonster.id):'';
async function readDmRoom(tx,d){scope(d);if(!id(d.roomCode)||!id(d.userUid))throw Error('Choose the current room and DM account.');const ref=d.doc(d.db,'rooms',d.roomCode),snap=await tx.get(ref);if(!snap.exists()||snap.data().dmUid!==d.userUid)throw Error('Only the current room DM can record or resolve a falling creature.');return {ref,room:cloneFirestoreData(snap.data())};}
export async function recordFallingCreature(d){
 if(!id(d.tokenId)||!id(d.eventId))throw Error('Choose the original public falling creature and event.');
 return d.runTransaction(d.db,async tx=>{const {ref,room}=await readDmRoom(tx,d),tokenSnap=await tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',d.tokenId));if(!tokenSnap.exists())throw Error('The falling creature is unavailable.');const token={...tokenSnap.data(),id:d.tokenId},prior=readFallingEvents(room).find(e=>e.id===d.eventId);
  if(prior){if(prior.targetTokenId!==d.tokenId||prior.targetActorKey!==keyFor(token)||prior.groundElevation!==d.groundElevation||prior.note!==d.note?.trim())throw Error('This falling event ID belongs to another recorded declaration.');return {alreadyRecorded:true,event:prior};}
  const event=createFallingEvent({id:d.eventId,token,room,groundElevation:d.groundElevation,byUid:d.userUid,note:d.note});const rows=queueFallingEvent(room,event);scope(d);tx.update(ref,{fallingEvents:rows,updatedAt:d.serverTimestamp()});return {alreadyRecorded:false,event};
 });
}
export async function resolveSafeFallDescent(d){
 if(!id(d.eventId)||!id(d.segmentId))throw Error('Choose the original falling event and descent.');
 return runActorTransaction(d,async(tx,capture)=>{const {ref,room}=await readDmRoom(tx,d),rows=readFallingEvents(room),event=rows.find(e=>e.id===d.eventId);if(!event)throw Error('The original falling record is unavailable.');
  const prior=event.segments.find(s=>s.id===d.segmentId);if(prior){if(prior.note!==d.review?.note?.trim()||prior.requestedDistanceFeet!==d.distanceFeet||prior.requestedLandingOnFeet!==(d.landingOnFeet!==false))throw Error('This descent ID belongs to another recorded decision.');return {alreadyResolved:true,event,segment:prior};}
  if(rows.some(e=>e.segments.some(s=>s.id===d.segmentId)))throw Error('This descent ID is already attached to another falling event.');
  const tokenRef=d.doc(d.db,'rooms',d.roomCode,'tokens',event.targetTokenId),tokenSnap=await tx.get(tokenRef);if(!tokenSnap.exists())throw Error('The original falling body is unavailable.');const token=cloneFirestoreData({...tokenSnap.data(),id:event.targetTokenId}),[kind,actorId]=event.targetActorKey.split(':'),actorRef=d.doc(d.db,'rooms',d.roomCode,kind,actorId),actorSnap=await tx.get(actorRef);if(!actorSnap.exists()||actorSnap.data().visibility==='dm')throw Error('The actual public falling creature is unavailable.');capture(actorSnap,{sourceKind:kind,sourceActorId:actorId});const actor=cloneFirestoreData(actorSnap.data()),state=kind==='characters'?(actor.combat||={}):(actor.spellcasting||={});if(state.activeSpellForm)throw Error('Resolve the actual transformed body with the DM before descending.');
  const context={worldTime:room.worldTime,initiative:room.initiativeState,spellTurns:room.spellTurns},effects=await readCombatEffectContext(tx,{...d,token,context}),result=reviewSafeDescent(event,{segmentId:d.segmentId,token,room,effects:effects.knownEffects,distanceFeet:d.distanceFeet,landingOnFeet:d.landingOnFeet!==false,review:d.review,byUid:d.userUid});
  const companionTokens=new Map();for(const effectId of result.endsEffectIds){const record=effects.knownEffects.find(e=>e.id===effectId);if(!record)throw Error('The original landing protection changed.');delete (state.effectConditions||{})[effectId];delete (token.effectConditions||{})[effectId];if(record.targetTokenId!==token.id&&!companionTokens.has(record.targetTokenId)){const otherRef=d.doc(d.db,'rooms',d.roomCode,'tokens',record.targetTokenId),otherSnap=await tx.get(otherRef);if(otherSnap.exists()){const other=cloneFirestoreData(otherSnap.data());if(keyFor(other)===event.targetActorKey)companionTokens.set(record.targetTokenId,{ref:otherRef,value:other});}}for(const entry of companionTokens.values())delete(entry.value.effectConditions||{})[effectId];}
  for(const entry of companionTokens.values())for(const effectId of result.endsEffectIds)delete(entry.value.effectConditions||{})[effectId];
  const proneLanding=result.segment.landed&&result.segment.landingOptionChosen==='prone-option';if(proneLanding){const owner=kind==='characters'?state:token;if(owner.conditions!==undefined&&!Array.isArray(owner.conditions))throw Error('Review the creature’s original conditions before adding a prone landing.');if(!(owner.conditions||[]).some(c=>String(c).toLowerCase()==='prone'))owner.conditions=[...(owner.conditions||[]),'prone'];}
  const stamp=Date.now();recordSpellMovement(actor,{room,token,from:event.current,to:result.event.current,kind:'forced',commandId:d.segmentId,movementStamp:stamp});scope(d);
  tx.update(tokenRef,{elevation:result.event.current.elevation,movedAtMillis:stamp,effectConditions:token.effectConditions||{},...(proneLanding&&kind==='monsters'?{conditions:token.conditions}:{}),updatedAt:d.serverTimestamp()});for(const entry of companionTokens.values())tx.update(entry.ref,{effectConditions:entry.value.effectConditions||{},updatedAt:d.serverTimestamp()});
  tx.update(actorRef,{[kind==='characters'?'combat':'spellcasting']:state,revision:(Number(actorSnap.data().revision)||0)+1,updatedAt:d.serverTimestamp(),updatedAtMillis:stamp});for(const effectId of result.endsEffectIds)tx.delete(d.doc(d.db,'rooms',d.roomCode,'effects',effectId));tx.update(ref,{fallingEvents:rows.map(e=>e.id===event.id?result.event:e),updatedAt:d.serverTimestamp()});return {alreadyResolved:false,...result};
 });
}
// Ordinary falling, catches and exceptional corrections remain actual DM rulings.
// The DM uses existing HP/condition controls first; this records their outcome
// without paying damage a second time or erasing the original protected history.
export async function recordFallingConclusion(d){
 if(!id(d.eventId)||!id(d.conclusionId))throw Error('Choose the original falling event and ending.');
 return d.runTransaction(d.db,async tx=>{const {ref,room}=await readDmRoom(tx,d),rows=readFallingEvents(room),event=rows.find(e=>e.id===d.eventId);if(!event)throw Error('The original falling event is unavailable.');
  if(event.status==='ended'){const c=event.conclusion;if(c.id!==d.conclusionId||c.kind!==d.kind||c.note!==d.note?.trim()||c.hpNote!==d.hpNote?.trim())throw Error('This falling event already has another recorded ending.');return {alreadyResolved:true,event};}
  const snap=await tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',event.targetTokenId));if(!snap.exists())throw Error('Review the removed original falling body with the DM before ending its history.');const token={...snap.data(),id:event.targetTokenId},next=concludeFallingEvent(event,{id:d.conclusionId,room,token,kind:d.kind,note:d.note,hpConfirmed:d.hpConfirmed,hpNote:d.hpNote,byUid:d.userUid});scope(d);tx.update(ref,{fallingEvents:rows.map(e=>e.id===event.id?next:e),updatedAt:d.serverTimestamp()});return {alreadyResolved:false,event:next};
 });
}
