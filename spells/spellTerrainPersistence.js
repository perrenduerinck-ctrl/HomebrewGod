import {activeSpellTerrains} from './spellTerrain.js';

export async function endSpellTerrain({db,doc,runTransaction,serverTimestamp,roomCode,userUid,terrainId,reason,getCurrentScope=()=>({roomCode,userUid})}){
 if(typeof reason!=='string'||!reason.trim()||reason.length>600)throw Error('Record why this terrain area is ending early.');
 return runTransaction(db,async transaction=>{
  const scope=getCurrentScope();if(scope.roomCode!==roomCode||scope.userUid!==userUid)throw Error('The room or account changed.');
  const ref=doc(db,'rooms',roomCode),snapshot=await transaction.get(ref);if(!snapshot.exists()||snapshot.data().dmUid!==userUid)throw Error('Only the current room DM can end spell terrain.');
  const room=snapshot.data(),rows=activeSpellTerrains(room),zone=rows.find(row=>row.id===terrainId);if(!zone)return {alreadyEnded:true};
  const history=Array.isArray(room.spellTerrainHistory)?room.spellTerrainHistory:[];
  const current=getCurrentScope();if(current.roomCode!==roomCode||current.userUid!==userUid)throw Error('The room or account changed.');
  transaction.update(ref,{spellTerrains:rows.filter(row=>row.id!==terrainId),spellTerrainHistory:[...history.slice(-31),{...zone,status:'ended',endedByUid:userUid,endedAtMillis:Date.now(),reason:reason.trim()}],updatedAt:serverTimestamp()});return {alreadyEnded:false};
 });
}
