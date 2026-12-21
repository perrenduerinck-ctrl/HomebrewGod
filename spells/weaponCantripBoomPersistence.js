import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {queueSpellOutcome} from './spellOutcomes.js';
import {chargedProjectilePosition} from './chargedProjectiles.js';
import {readWeaponCantripBooms,boomCommandIntent,createWeaponCantripBoomRequest,weaponCantripBoomRequestSignature,assertWeaponCantripBoomBytes,weaponCantripBoomTiming} from './weaponCantripBoom.js';
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const sameCreature=(a,b)=>a.primary.characterId?Boolean(b.primary.characterId&&a.primary.characterId===b.primary.characterId):a.primary.tokenId===b.primary.tokenId;
// Explicit DM decisions remain available for movement paths without reliable
// receipts. Moving a token alone never implies willing travel.
export async function commandWeaponCantripBoom(deps){
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,declaration,getCurrentScope=()=>({roomCode,userUid})}=deps,intent=boomCommandIntent(declaration);
 if(!id(roomCode)||!id(userUid))throw Error('Open a signed-in room before resolving Booming Blade.');
 return runActorTransaction({db,doc,runTransaction,roomCode,userUid,sourceKind:'characters',sourceActorId:declaration.sourceActorId,getCurrentScope},async(tx,capture)=>{
  const scope=()=>{const now=getCurrentScope();if(now.roomCode!==roomCode||now.userUid!==userUid)throw Error('The room or account changed.');};scope();
  const roomRef=doc(db,'rooms',roomCode),snap=await tx.get(roomRef);if(!snap.exists()||snap.data().dmUid!==userUid)throw Error('Only the current room DM can decide a Booming Blade follow-up.');
  const room=snap.data(),rows=cloneFirestoreData(readWeaponCantripBooms(room)),event=rows.find(row=>row.id===declaration.eventId);
  if(!event||event.sourceActorId!==declaration.sourceActorId)throw Error('Choose the original caster and Booming Blade follow-up.');
  if(event.decision?.commandId===declaration.commandId){if(event.decision.intent!==intent)throw Error('This command already records a different movement decision.');return {alreadyApplied:true,event:cloneFirestoreData(event),requestId:event.requestId};}
  if(event.status!=='pending')throw Error('This Booming Blade was already triggered or ended. Use its saved result or recorded correction.');
  if(!Number.isFinite(room.worldTime)||room.worldTime<event.createdAtWorldTime)throw Error('Review campaign time before deciding Booming Blade.');
  let sourceRef=null,source=null,revision=null,request=null;
  if(declaration.operation==='queue'){
   if(rows.some(row=>row.id!==event.id&&['pending','queued'].includes(row.status)&&sameCreature(event,row)))throw Error('Overlapping Booming Blades need a recorded manual non-stacking decision. End the other follow-ups before queuing a single trigger.');
   const targetSnap=await tx.get(doc(db,'rooms',roomCode,'tokens',event.primary.tokenId));if(!targetSnap.exists())throw Error('The original public creature token is missing; record a manual result.');
   const target={...targetSnap.data(),id:event.primary.tokenId};
   if(chargedProjectilePosition(target)!==declaration.expectedTarget||String(room.currentMap?.id||room.currentMapId||'')!==event.mapId)throw Error('The reviewed target position or map changed. Review the movement decision again.');
   const targetKind=event.primary.characterId?'characters':'monsters',targetId=event.primary.characterId||event.primary.monsterId,targetActor=await tx.get(doc(db,'rooms',roomCode,targetKind,targetId));
   if(!targetActor.exists()||targetActor.data().visibility==='dm'||targetActor.data()[targetKind==='characters'?'combat':'spellcasting']?.activeSpellForm)throw Error('The original target body needs manual DM resolution.');
   sourceRef=doc(db,'rooms',roomCode,'characters',event.sourceActorId);const saved=await tx.get(sourceRef);capture(saved,{sourceKind:'characters',sourceActorId:event.sourceActorId});
   if(!saved.exists()||saved.data().visibility==='dm'||saved.data().combat?.activeSpellForm)throw Error('The original caster needs manual DM resolution.');
   source=cloneFirestoreData(saved.data());revision=Number(source.revision)||0;if(!Number.isSafeInteger(revision)||revision<0||revision>=Number.MAX_SAFE_INTEGER)throw Error('Repair the caster revision before queuing thunder.');
   // The DM affirms when the travel occurred, including an earlier trigger found
   // after reconnect. Current expiry never erases already-earned thunder damage.
   request=createWeaponCantripBoomRequest(event,target,{worldTime:room.worldTime});queueSpellOutcome(source,request);event.status='queued';event.requestId=request.id;event.requestSignature=weaponCantripBoomRequestSignature(request);
  }else{
   if(declaration.operation==='expire'&&weaponCantripBoomTiming(event,room)!=='elapsed')throw Error('The caster’s next turn or six-second fallback has not been verified. Record a manual timing decision if the clock is unavailable.');
   event.status=declaration.operation==='expire'?'expired':'manual-resolved';event.settledAtWorldTime=room.worldTime;
  }
  event.decision={commandId:declaration.commandId,intent,byUid:userUid,atWorldTime:room.worldTime,note:declaration.note.trim()};assertWeaponCantripBoomBytes(rows);scope();
  tx.update(roomRef,{spellWeaponCantripBooms:rows,updatedAt:serverTimestamp()});if(request)tx.update(sourceRef,{combat:source.combat,revision:revision+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  return {alreadyApplied:false,event:cloneFirestoreData(event),requestId:request?.id||''};
 });
}
