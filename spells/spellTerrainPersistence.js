import {activeSpellTerrains,readSpellTerrainContext} from './spellTerrain.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {clearConcentrationForSpell} from '../combat/concentrationChecks.js';

export async function endSpellTerrain({db,doc,runTransaction,serverTimestamp,roomCode,userUid,terrainId,reason,getCurrentScope=()=>({roomCode,userUid})}){
 if(typeof reason!=='string'||!reason.trim()||reason.length>600)throw Error('Record why this terrain area is ending early.');
 return runActorTransaction({db,doc,runTransaction,roomCode,userUid,getCurrentScope},async(transaction,capture)=>{
  const scope=getCurrentScope();if(scope.roomCode!==roomCode||scope.userUid!==userUid)throw Error('The room or account changed.');
  const ref=doc(db,'rooms',roomCode),snapshot=await transaction.get(ref);if(!snapshot.exists()||snapshot.data().dmUid!==userUid)throw Error('Only the current room DM can end spell terrain.');
  const room=await readSpellTerrainContext(transaction,{db,doc,roomCode,room:snapshot.data()}),rows=activeSpellTerrains(room),zone=rows.find(row=>row.id===terrainId);if(!zone)return {alreadyEnded:true};
  let caster=null;
  if(zone.concentration){
   const split=zone.sourceActorKey.indexOf(':'),kind=zone.sourceActorKey.slice(0,split),id=zone.sourceActorKey.slice(split+1),sourceRef=doc(db,'rooms',roomCode,kind,id),source=await transaction.get(sourceRef);
   if(!source.exists())throw Error('The terrain caster no longer exists.');
   const actor=structuredClone(source.data()),field=kind==='characters'?'combat':'spellcasting';
   if(!clearConcentrationForSpell(actor[field],zone.concentration.spellId,zone.concentration.startedAtMillis))throw Error('The caster concentration changed. Refresh the active spell areas.');
   capture(source,{sourceKind:kind,sourceActorId:id});caster={ref:sourceRef,field,state:actor[field],revision:(Number(source.data().revision)||0)+1};
  }
  const ended=rows.filter(row=>row.id===terrainId||zone.concentration&&row.concentration?.actorKey===zone.concentration.actorKey&&row.concentration.spellId===zone.concentration.spellId&&row.concentration.startedAtMillis===zone.concentration.startedAtMillis),ids=new Set(ended.map(row=>row.id));
  const history=Array.isArray(room.spellTerrainHistory)?room.spellTerrainHistory:[];
  const current=getCurrentScope();if(current.roomCode!==roomCode||current.userUid!==userUid)throw Error('The room or account changed.');
  if(caster)transaction.update(caster.ref,{[caster.field]:caster.state,revision:caster.revision,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  transaction.update(ref,{spellTerrains:rows.filter(row=>!ids.has(row.id)),spellTerrainHistory:[...history,...ended.map(row=>({...row,status:'ended',endedByUid:userUid,endedAtMillis:Date.now(),reason:reason.trim()}))].slice(-32),updatedAt:serverTimestamp()});return {alreadyEnded:false,endedConcentration:Boolean(caster)};
 });
}
