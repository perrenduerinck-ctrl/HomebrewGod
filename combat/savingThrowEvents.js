import {validSavedSavingThrows} from './savingThrows.js';
import {castInterruptionSignature} from './castInterruptions.js';
// A DM-only room receipt attests a saving throw stored on a writable actor.
// Pending cast receipts survive history trimming until their result is settled.
const clone=value=>structuredClone(value);
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const identifier=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
export const savingThrowEventId=({sourceKind,sourceActorId,requestId,targetId})=>JSON.stringify(['spell-save',sourceKind,sourceActorId,requestId,targetId]);
export async function savingThrowRequestFingerprint(request){
 const bytes=new TextEncoder().encode(castInterruptionSignature(request));
 return [...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes))].map(value=>value.toString(16).padStart(2,'0')).join('');
}
export function savingThrowEventRows(room={}){
 if(room.savingThrowEvents===undefined)return [];
 const rows=room.savingThrowEvents;
 if(!Array.isArray(rows)||rows.length>288||rows.some(row=>!plain(row)||row.version!==1||!['characters','monsters'].includes(row.sourceKind)||!['sourceActorId','requestId','targetId','recordedByUid'].every(key=>identifier(row[key]))||typeof row.actorKey!=='string'||!/^((characters|monsters):[^/]{1,180})?$/.test(row.actorKey)||typeof row.requestFingerprint!=='string'||!/^[a-f0-9]{64}$/.test(row.requestFingerprint)||row.id!==savingThrowEventId(row)||!['pending','applied','dismissed'].includes(row.status)||!plain(row.roll)||!validSavedSavingThrows({[row.targetId]:row.roll},[row.targetId])||row.roll.savingThrowEventId!==row.id||!Number.isSafeInteger(row.recordedAtMillis)||row.recordedAtMillis<0)||new Set(rows.map(row=>row.id)).size!==rows.length)throw Error('The saving throw history needs DM review. No roll was changed.');
 return rows;
}
export function findSavingThrowEvent(room,identity){return savingThrowEventRows(room).find(row=>row.id===savingThrowEventId(identity))||null;}
function compact(rows){
 const pending=rows.filter(row=>row.status==='pending'),settled=rows.filter(row=>row.status!=='pending').slice(-32),next=[...settled,...pending];
 if(pending.length>256||new TextEncoder().encode(JSON.stringify(next)).length>200000)throw Error('Resolve pending saving throws before recording more. Existing rolls were retained.');
 return next;
}
export function captureSavingThrowEvent(room,identity,roll,{actorKey='',requestFingerprint,recordedByUid,atMillis=Date.now()}={}){
 if(!['characters','monsters'].includes(identity.sourceKind)||!['sourceActorId','requestId','targetId'].every(key=>identifier(identity[key]))||!identifier(recordedByUid))throw Error('Choose a valid saved saving throw.');
 const id=savingThrowEventId(identity),savedRoll={...clone(roll),savingThrowEventId:id},previous=findSavingThrowEvent(room,identity);
 if(previous){if(canonical(previous.roll)!==canonical(savedRoll)||previous.requestFingerprint!==requestFingerprint||previous.actorKey!==actorKey||previous.status!=='pending')throw Error('This saving throw already has a different DM record.');return {alreadyRecorded:true,roll:clone(previous.roll),rows:clone(savingThrowEventRows(room))};}
 const receipt={version:1,id,...identity,actorKey,requestFingerprint,roll:savedRoll,status:'pending',recordedByUid,recordedAtMillis:atMillis},rows=compact([...clone(savingThrowEventRows(room)),receipt]);savingThrowEventRows({savingThrowEvents:rows});return {alreadyRecorded:false,roll:savedRoll,rows};
}
export function assertSavingThrowEvent(room,identity,roll,requestFingerprint){
 const saved=findSavingThrowEvent(room,identity);
 if(!saved){if(roll?.savingThrowEventId!==undefined)throw Error('This saving throw has no matching DM receipt. Review the result before applying it.');return null;}
 if(saved.status!=='pending')throw Error('The DM already settled this saving throw result. It cannot be applied again.');
 if(!roll||canonical(saved.roll)!==canonical(roll)||saved.requestFingerprint!==requestFingerprint)throw Error('The saved saving throw or spell declaration changed after the DM recorded it. Review its original result.');
 return clone(saved);
}
export function settleSavingThrowEvents(room,{sourceKind,sourceActorId,requestId},status='applied'){
 if(!['applied','dismissed'].includes(status))throw Error('Choose a valid saving throw result ending.');
 const rows=savingThrowEventRows(room);if(!rows.some(row=>row.sourceKind===sourceKind&&row.sourceActorId===sourceActorId&&row.requestId===requestId&&row.status==='pending'))return null;
 return compact(rows.map(row=>row.sourceKind===sourceKind&&row.sourceActorId===sourceActorId&&row.requestId===requestId&&row.status==='pending'?{...clone(row),status}:clone(row)));
}
export async function assertRequestSavingThrowEvents(room,sourceKind,sourceActorId,request){
 const rows=savingThrowEventRows(room).filter(row=>row.sourceKind===sourceKind&&row.sourceActorId===sourceActorId&&row.requestId===request.id);
 if(!rows.length&&!Object.keys(request.saveRolls||{}).length)return;
 const fingerprint=await savingThrowRequestFingerprint(request);
 for(const targetId of new Set([...Object.keys(request.saveRolls||{}),...rows.map(row=>row.targetId)])){const saved=assertSavingThrowEvent(room,{sourceKind,sourceActorId,requestId:request.id,targetId},request.saveRolls?.[targetId],fingerprint),target=request.targets?.find(row=>row.tokenId===targetId),key=target?.characterId?'characters:'+target.characterId:target?.monsterId?'monsters:'+target.monsterId:'';if(saved&&saved.actorKey!==key)throw Error('The saving throw target changed after the DM recorded it.');}
}
