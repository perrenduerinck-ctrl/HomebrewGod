import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {activeSpellTerrains,readSpellTerrainContext} from './spellTerrain.js';
import {createTerrainSaveRequest,terrainSaveRows,compactTerrainSaveRows} from './spellTerrainSaves.js';
import {queueSpellOutcome} from './spellOutcomes.js';
import {savingThrowRequestFingerprint} from '../combat/savingThrowEvents.js';

export async function queueTerrainSave({db,doc,runTransaction,serverTimestamp,roomCode,userUid,terrainId,targetTokenId,phase,reason,requestId=globalThis.crypto.randomUUID(),getCurrentScope=()=>({roomCode,userUid})}){
 return runActorTransaction({db,doc,runTransaction,roomCode,userUid,getCurrentScope},async(tx,capture)=>{
  const scope=()=>{const s=getCurrentScope();if(s.roomCode!==roomCode||s.userUid!==userUid)throw Error('The room or account changed.');};scope();
  const roomRef=doc(db,'rooms',roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw Error('Only the current room DM can record ground triggers.');
  const room=await readSpellTerrainContext(tx,{db,doc,roomCode,room:roomSnap.data()}),zone=activeSpellTerrains(room).find(row=>row.id===terrainId);
  if(!zone||zone.version!==3)throw Error('This ground area has ended or its older declaration requires DM review.');
  if(zone.mapId!==String(room.currentMap?.id||room.currentMapId||''))throw Error('Return to the original map before recording this ground save.');
  if(typeof targetTokenId!=='string'||!targetTokenId||targetTokenId.length>180||targetTokenId.includes('/'))throw Error('Choose a public ground target.');
  const split=zone.sourceActorKey.indexOf(':'),sourceKind=zone.sourceActorKey.slice(0,split),sourceActorId=zone.sourceActorKey.slice(split+1),sourceRef=doc(db,'rooms',roomCode,sourceKind,sourceActorId);
  const [sourceSnap,from,to]=await Promise.all([tx.get(sourceRef),tx.get(doc(db,'rooms',roomCode,'tokens',zone.sourceTokenId)),tx.get(doc(db,'rooms',roomCode,'tokens',targetTokenId))]);
  if(!sourceSnap.exists()||sourceSnap.data().visibility==='dm'||!from.exists()||from.data().visibility==='dm'||!to.exists())throw Error('The original public caster or chosen target is unavailable. Record a DM correction instead.');
  const sourceToken={...from.data(),id:zone.sourceTokenId},sourceLink=sourceToken.linkedCharacterId?'characters:'+sourceToken.linkedCharacterId:'monsters:'+(sourceToken.linkedMonsterId||sourceToken.linkedMonster?.id||'');
  if(sourceLink!==zone.sourceActorKey||sourceToken.spellForm)throw Error('The original ground caster body changed. Record a DM correction instead.');
  capture(sourceSnap,{sourceKind,sourceActorId});const actor=cloneFirestoreData(sourceSnap.data()),target={...to.data(),id:targetTokenId};
  const targetKind=target.linkedCharacterId?'characters':'monsters',targetActorId=target.linkedCharacterId||target.linkedMonsterId||target.linkedMonster?.id;
  if(!targetActorId)throw Error('Choose a linked public creature.');const targetSnap=await tx.get(doc(db,'rooms',roomCode,targetKind,targetActorId));if(!targetSnap.exists()||targetSnap.data().visibility==='dm')throw Error('The target requires private DM resolution.');
  const {request,receipt}=createTerrainSaveRequest(zone,target,sourceToken,room,{phase,id:requestId,reason,userUid}),prior=terrainSaveRows(room),existing=prior.find(row=>row.eventKey===receipt.eventKey||row.id===requestId&&row.sourceActorKey===zone.sourceActorKey);
  if(existing){if(existing.eventKey!==receipt.eventKey)throw Error('This request ID belongs to another ground trigger.');return {alreadyQueued:true,requestId:existing.id};}
  queueSpellOutcome(actor,request,sourceKind);receipt.requestFingerprint=await savingThrowRequestFingerprint(request);const rows=compactTerrainSaveRows([...prior,receipt],room);scope();
  tx.update(sourceRef,{[sourceKind==='characters'?'combat':'spellcasting']:sourceKind==='characters'?actor.combat:actor.spellcasting,revision:(Number(sourceSnap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  tx.update(roomRef,{spellTerrainSaves:rows,updatedAt:serverTimestamp()});return {alreadyQueued:false,requestId};
 });
}
