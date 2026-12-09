import {validRepeatAttackState,repeatAttackIdentity,repeatAttackDurationSeconds} from './spellRepeatAttacks.js';
import {validRepeatAttackRequest} from './spellRepeatAttackRequests.js';
import {repeatAttackUseIntent} from './spellRepeatAttackUse.js';

const copy=structuredClone;
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const only=(value,keys)=>plain(value)&&Object.keys(value).every(key=>keys.includes(key));
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const same=(a,b)=>canonical(a)===canonical(b);
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const scope=value=>typeof value==='string'&&value.length<=180&&!value.includes('/');
const integer=value=>Number.isSafeInteger(value)&&value>=0;
const finite=value=>typeof value==='number'&&Number.isFinite(value);
const hash=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const position=value=>only(value,['x','y','elevation'])&&[value.x,value.y].every(n=>finite(n)&&n>=0&&n<=100)&&finite(value.elevation)&&Math.abs(value.elevation)<=10000;
async function digest(value){const bytes=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return [...new Uint8Array(bytes)].map(n=>n.toString(16).padStart(2,'0')).join('');}
const stateHash=state=>digest(repeatAttackIdentity(state));
const commandCapture=async command=>({id:command.id,requestId:command.requestId,hash:await digest(canonical(command)),intentHash:await digest(command.intent||'')});

// Public pose and opaque integrity proofs only: no class statistics, damage,
// concentration records or DM review text are copied into the room marker.
export function validRepeatAttackMarker(marker){
 return only(marker,['version','id','stateHash','castId','spellId','spellName','sourceActorKey','sourceTokenId','mapId','sceneId','floorId','point','revision','startedAtWorldTime','expiresAtWorldTime','status','commands'])&&marker.version===1&&[marker.id,marker.castId,marker.spellId,marker.sourceTokenId].every(id)&&hash(marker.stateHash)&&typeof marker.spellName==='string'&&marker.spellName.length<=300&&typeof marker.sourceActorKey==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(marker.sourceActorKey)&&[marker.mapId,marker.sceneId,marker.floorId].every(scope)&&position(marker.point)&&integer(marker.revision)&&finite(marker.startedAtWorldTime)&&finite(marker.expiresAtWorldTime)&&marker.expiresAtWorldTime>marker.startedAtWorldTime&&repeatAttackDurationSeconds(marker)<=86400&&['active','ended'].includes(marker.status)&&Array.isArray(marker.commands)&&marker.commands.length<=64&&marker.commands.every(command=>only(command,['id','requestId','hash','intentHash'])&&id(command.id)&&scope(command.requestId)&&hash(command.hash)&&hash(command.intentHash))&&new Set(marker.commands.map(command=>command.id)).size===marker.commands.length;
}
export function readRepeatAttackMarkers(room={}){
 const rows=room.spellRepeatAttackMarkers??[];
 if(!Array.isArray(rows)||rows.length>64||rows.some(row=>!validRepeatAttackMarker(row))||new Set(rows.map(row=>row.id)).size!==rows.length||new TextEncoder().encode(JSON.stringify(rows)).byteLength>256000)throw Error('The saved public weapon markers need DM review.');return rows;
}
async function markerFrom(state){
 if(!validRepeatAttackState(state)||state.status==='pending')throw Error('Only a resolved spell weapon has a public marker.');
 return {version:1,id:state.id,stateHash:await stateHash(state),castId:state.castId,spellId:state.spellId,spellName:state.spellName,sourceActorKey:state.sourceActorKey,sourceTokenId:state.sourceTokenId,mapId:state.mapId,sceneId:state.sceneId,floorId:state.floorId,point:copy(state.point),revision:state.revision,startedAtWorldTime:state.startedAtWorldTime,expiresAtWorldTime:state.expiresAtWorldTime,status:state.status,commands:await Promise.all(state.commands.map(commandCapture))};
}
function bounded(rows){readRepeatAttackMarkers({spellRepeatAttackMarkers:rows});return rows;}
export async function addRepeatAttackMarker(room,state){
 const rows=readRepeatAttackMarkers(room),marker=await markerFrom(state);
 if(state.status!=='active'||state.commands.length)throw Error('Create the public marker when the initial spell weapon activates.');
 const prior=rows.find(row=>row.id===marker.id);if(prior){if(!same(prior,marker))throw Error('This public weapon already has a different saved marker.');return copy(rows);}
 const retained=rows.map(row=>row.status==='active'&&row.sourceActorKey===marker.sourceActorKey&&row.spellId===marker.spellId?{...copy(row),status:'ended',revision:row.revision+1}:copy(row));
 return bounded([...retained,marker]);
}
export async function assertRepeatAttackMarkerState(room,state,{allowEnded=false}={}){
 const rows=readRepeatAttackMarkers(room),marker=rows.find(row=>row.id===state?.id);
 if(!marker||!validRepeatAttackState(state)||state.status==='pending'||!allowEnded&&state.status!=='active'||!same(marker,await markerFrom(state)))throw Error('The public weapon marker and saved caster state disagree. Ask the DM to review them before using an action.');return marker;
}
export async function advanceRepeatAttackMarker(room,before,after){
 const current=await assertRepeatAttackMarkerState(room,before),marker=await markerFrom(after);
 if(marker.stateHash!==current.stateHash||marker.revision!==current.revision+1||current.status!=='active'||marker.commands.length!==current.commands.length+(marker.status==='active'?1:0)||!same(marker.commands.slice(0,current.commands.length),current.commands))throw Error('This weapon marker update does not match one recorded activation or ending.');
 return bounded(readRepeatAttackMarkers(room).map(row=>row.id===marker.id?marker:copy(row)));
}
export async function assertRepeatAttackOwnerReceipt(room,request){
 if(!validRepeatAttackRequest(request)||request.status!=='applied')throw Error('This owner record is not an approved weapon activation.');
 const marker=readRepeatAttackMarkers(room).find(row=>row.id===request.effectId),intentHash=await digest(repeatAttackUseIntent(request.resolution.approvedDeclaration));
 if(!marker||marker.sourceActorKey!==request.sourceActorKey||marker.sourceTokenId!==request.sourceTokenId||marker.stateHash!==await digest(request.effectIdentity)||marker.revision<request.resolution.weaponRevision||!marker.commands.some(command=>command.id===request.id&&command.requestId===request.resolution.requestId&&command.intentHash===intentHash))throw Error('This owner record has no matching DM-approved weapon activation.');return true;
}
export function visibleRepeatAttackMarkers(room,{mapId='',sceneId='',floorId='',worldTime}={}){
 return readRepeatAttackMarkers(room).filter(marker=>marker.status==='active'&&marker.mapId===mapId&&marker.sceneId===sceneId&&marker.floorId===floorId&&finite(worldTime)&&worldTime>=marker.startedAtWorldTime&&worldTime<marker.expiresAtWorldTime).map(row=>copy(row));
}
