import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {queueSpellOutcome} from './spellOutcomes.js';
import {readWeaponCantripBooms,assertWeaponCantripBoomBytes,createWeaponCantripBoomRequest,weaponCantripBoomRequestSignature} from './weaponCantripBoom.js';
import {advanceBoomMovement} from './weaponCantripBoomMovement.js';
import {movementActorKey} from '../combat/spellMovementJournal.js';
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const sameCreature=(a,b)=>a.primary.characterId?Boolean(b.primary.characterId&&a.primary.characterId===b.primary.characterId):a.primary.tokenId===b.primary.tokenId;
export async function reconcileWeaponCantripBoom(deps){
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceActorId,eventId,getCurrentScope=()=>({roomCode,userUid})}=deps;
 if(![roomCode,userUid,sourceActorId,eventId].every(id))throw Error('Open the original room and caster before processing movement thunder.');
 return runActorTransaction({db,doc,runTransaction,roomCode,userUid,sourceKind:'characters',sourceActorId,getCurrentScope},async(tx,capture)=>{
  const scope=()=>{const now=getCurrentScope();if(now.roomCode!==roomCode||now.userUid!==userUid)throw Error('The room or account changed.');};scope();
  const roomRef=doc(db,'rooms',roomCode),snap=await tx.get(roomRef);if(!snap.exists()||snap.data().dmUid!==userUid)throw Error('Only the current room DM can process automatic movement thunder.');
  const room=snap.data(),rows=cloneFirestoreData(readWeaponCantripBooms(room)),event=rows.find(row=>row.id===eventId&&row.sourceActorId===sourceActorId);
  if(!event||event.version!==2||event.status!=='pending'||event.movement.needsReview)return {changed:false,requestId:''};
  if(!Number.isFinite(room.worldTime)||room.worldTime<event.createdAtWorldTime)throw Error('Review campaign time before processing Booming Blade.');
  const targetKind=event.primary.characterId?'characters':'monsters',targetId=event.primary.characterId||event.primary.monsterId,targetSnap=await tx.get(doc(db,'rooms',roomCode,'tokens',event.primary.tokenId)),targetActorSnap=await tx.get(doc(db,'rooms',roomCode,targetKind,targetId));
  const target=targetSnap.exists()?{...targetSnap.data(),id:event.primary.tokenId}:null,targetActor=targetActorSnap.exists()?targetActorSnap.data():{};
  let result;
  if(!targetActorSnap.exists()||targetActor.visibility==='dm'||targetActor[targetKind==='characters'?'combat':'spellcasting']?.activeSpellForm)result={cursor:{...event.movement,needsReview:'The original target actor or body needs manual resolution.'},operation:'review',receipt:null};
  else if(rows.some(row=>row.id!==event.id&&['pending','queued'].includes(row.status)&&sameCreature(event,row)))result={cursor:{...event.movement,needsReview:'Overlapping Booming Blades need a recorded non-stacking decision.'},operation:'review',receipt:null};
  else result=advanceBoomMovement(event,targetActor,target,room);
  let sourceRef=null,source=null,revision=null,request=null;
  if(result.operation==='queue'){
   const casterSnap=await tx.get(doc(db,'rooms',roomCode,'tokens',event.sourceTokenId));sourceRef=doc(db,'rooms',roomCode,'characters',sourceActorId);const sourceSnap=await tx.get(sourceRef);capture(sourceSnap,{sourceKind:'characters',sourceActorId});
   const caster=casterSnap.exists()?{...casterSnap.data(),id:event.sourceTokenId}:null;
   if(!sourceSnap.exists()||sourceSnap.data().visibility==='dm'||sourceSnap.data().combat?.activeSpellForm||!caster||caster.visibility==='dm'||caster.spellForm||movementActorKey(caster)!=='characters:'+sourceActorId||String(caster.sceneId||'')!==event.sceneId||String(caster.floorId||'')!==event.floorId)result={...result,operation:'review',cursor:{...result.cursor,needsReview:'The original public caster body needs manual resolution.'}};
   else{
    source=cloneFirestoreData(sourceSnap.data());revision=Number(source.revision)||0;
    if(!Number.isSafeInteger(revision)||revision<0||revision>=Number.MAX_SAFE_INTEGER)throw Error('Repair the caster revision before queuing movement thunder.');
    // A verified earlier trigger remains earned when later turns/time advance.
    // The fresh original body must still be supported by the public result path.
    try{request=createWeaponCantripBoomRequest(event,target,{worldTime:room.worldTime});}catch{result={...result,operation:'review',cursor:{...result.cursor,needsReview:'The original public target/map/body needs manual resolution.'}};}
    if(request){if(String(room.currentMap?.id||room.currentMapId||'')!==event.mapId){request=null;result={...result,operation:'review',cursor:{...result.cursor,needsReview:'The current map changed; resolve the earlier trigger manually.'}};}else queueSpellOutcome(source,request);}
   }
  }
  const before=JSON.stringify(event.movement);event.movement=result.cursor;
  if(request||result.operation==='expire'){
   event.status=request?'queued':'expired';event.requestId=request?.id||'';event.requestSignature=request?weaponCantripBoomRequestSignature(request):'';if(!request)event.settledAtWorldTime=room.worldTime;
   const receipt=result.receipt;
   event.decision={commandId:'auto-'+event.castId,intent:JSON.stringify({version:1,operation:request?'queue':'expire',lastSequence:event.movement.lastSequence,triggerCommandId:receipt?.commandId||'',travelledFeet:result.feet??event.movement.feet}),byUid:userUid,atWorldTime:room.worldTime,note:request?'Automatic: saved ordinary willing-travel receipts reached five feet before expiry; applied once without forced travel or critical dice.':'Automatic: verified receipt history and current position show expiry without an earlier five-foot willing-travel trigger.'};
  }
  const changed=before!==JSON.stringify(event.movement)||Boolean(request)||result.operation==='expire';if(!changed)return {changed:false,requestId:''};assertWeaponCantripBoomBytes(rows);scope();
  tx.update(roomRef,{spellWeaponCantripBooms:rows,updatedAt:serverTimestamp()});if(request)tx.update(sourceRef,{combat:source.combat,revision:revision+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  return {changed:true,requestId:request?.id||'',status:event.status,needsReview:event.movement.needsReview};
 });
}
