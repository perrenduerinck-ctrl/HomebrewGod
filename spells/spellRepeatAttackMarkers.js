import {validRepeatAttackState,repeatAttackIdentity,repeatAttackDurationSeconds} from './spellRepeatAttacks.js';
import {validRepeatAttackRequest} from './spellRepeatAttackRequests.js';
import {repeatAttackUseIntent,validRepeatAttackUseRequest} from './spellRepeatAttackUse.js';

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
const commandCapture=async(command,prior,request)=>{
 const saved={id:command.id,requestId:command.requestId,hash:await digest(canonical(command)),intentHash:await digest(command.intent||'')};
 if(prior){if(!same({...prior,requestHash:'',rollHash:''},{...saved,requestHash:'',rollHash:''}))throw Error('The saved weapon command proof changed.');return {...saved,requestHash:prior.requestHash,rollHash:prior.rollHash};}
 if(command.requestId&&(!request?.repeatAction||!validRepeatAttackUseRequest(request)||!same(request.repeatAction.command,command)))throw Error('Bind the queued attack to its approved weapon command.');
 return {...saved,requestHash:command.requestId?await attackHash(request):'',rollHash:''};
};
const attackFields=['schemaVersion','capabilities','id','spellId','spellName','slotLevel','sourceTokenId','sourceActorKey','sourceCollection','mapId','sceneId','floorId','createdAtMillis','maxTargets','attackCategory','attack','targets','damage','healing','temporaryHp','units','rules','modifiers','conditions','removesConditions','chooseRemoval','save','concentration','spellDuration','castingContext','notes','repeatAction'];
const attackHash=request=>digest(canonical(Object.fromEntries(attackFields.map(key=>[key,request[key]]))));
const rollsHash=request=>request.attackRolls&&Object.keys(request.attackRolls).length?digest(canonical(request.attackRolls)):'';

// Public pose and opaque integrity proofs only: no class statistics, damage,
// concentration records or DM review text are copied into the room marker.
export function validRepeatAttackMarker(marker){
 return only(marker,['version','id','stateHash','castId','spellId','spellName','sourceActorKey','sourceTokenId','mapId','sceneId','floorId','point','revision','startedAtWorldTime','expiresAtWorldTime','status','commands'])&&marker.version===1&&[marker.id,marker.castId,marker.spellId,marker.sourceTokenId].every(id)&&hash(marker.stateHash)&&typeof marker.spellName==='string'&&marker.spellName.length<=300&&typeof marker.sourceActorKey==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(marker.sourceActorKey)&&[marker.mapId,marker.sceneId,marker.floorId].every(scope)&&position(marker.point)&&integer(marker.revision)&&finite(marker.startedAtWorldTime)&&finite(marker.expiresAtWorldTime)&&marker.expiresAtWorldTime>marker.startedAtWorldTime&&repeatAttackDurationSeconds(marker)<=86400&&['active','ended'].includes(marker.status)&&Array.isArray(marker.commands)&&marker.commands.length<=64&&marker.commands.every(command=>only(command,['id','requestId','hash','intentHash','requestHash','rollHash'])&&id(command.id)&&scope(command.requestId)&&hash(command.hash)&&hash(command.intentHash)&&(command.requestId?hash(command.requestHash):command.requestHash==='')&&(command.rollHash===''||hash(command.rollHash)))&&new Set(marker.commands.map(command=>command.id)).size===marker.commands.length;
}
export function readRepeatAttackMarkers(room={}){
 const rows=room.spellRepeatAttackMarkers??[];
 if(!Array.isArray(rows)||rows.length>64||rows.some(row=>!validRepeatAttackMarker(row))||new Set(rows.map(row=>row.id)).size!==rows.length||new TextEncoder().encode(JSON.stringify(rows)).byteLength>256000)throw Error('The saved public weapon markers need DM review.');const requests=rows.flatMap(row=>row.commands.map(command=>command.requestId).filter(Boolean));if(new Set(requests).size!==requests.length)throw Error('The saved weapon attack identities need DM review.');return rows;
}
async function markerFrom(state,priorCommands=[],request=null){
 if(!validRepeatAttackState(state)||state.status==='pending')throw Error('Only a resolved spell weapon has a public marker.');
 return {version:1,id:state.id,stateHash:await stateHash(state),castId:state.castId,spellId:state.spellId,spellName:state.spellName,sourceActorKey:state.sourceActorKey,sourceTokenId:state.sourceTokenId,mapId:state.mapId,sceneId:state.sceneId,floorId:state.floorId,point:copy(state.point),revision:state.revision,startedAtWorldTime:state.startedAtWorldTime,expiresAtWorldTime:state.expiresAtWorldTime,status:state.status,commands:await Promise.all(state.commands.map(command=>commandCapture(command,priorCommands.find(row=>row.id===command.id),request)))};
}
function bounded(rows){readRepeatAttackMarkers({spellRepeatAttackMarkers:rows});return rows;}
export async function addRepeatAttackMarker(room,state){
 if(!validRepeatAttackState(state)||state.status==='pending')throw Error('Only a resolved spell weapon has a public marker.');
 if(state.status!=='active'||state.commands.length)throw Error('Create the public marker when the initial spell weapon activates.');
 const rows=readRepeatAttackMarkers(room),marker=await markerFrom(state);
 const prior=rows.find(row=>row.id===marker.id);if(prior){if(!same(prior,marker))throw Error('This public weapon already has a different saved marker.');return copy(rows);}
 const retained=rows.map(row=>row.status==='active'&&row.sourceActorKey===marker.sourceActorKey&&row.spellId===marker.spellId?{...copy(row),status:'ended',revision:row.revision+1}:copy(row));
 return bounded([...retained,marker]);
}
export async function assertRepeatAttackMarkerState(room,state,{allowEnded=false}={}){
 const rows=readRepeatAttackMarkers(room),marker=rows.find(row=>row.id===state?.id);
 if(!marker||!validRepeatAttackState(state)||state.status==='pending'||!allowEnded&&state.status!=='active'||!same(marker,await markerFrom(state,marker.commands)))throw Error('The public weapon marker and saved caster state disagree. Ask the DM to review them before using an action.');return marker;
}
export async function advanceRepeatAttackMarker(room,before,after,request=null){
 const current=await assertRepeatAttackMarkerState(room,before);
 if(!validRepeatAttackState(after)||await stateHash(after)!==current.stateHash)throw Error('This weapon marker update does not match the original definition.');
 const marker=await markerFrom(after,current.commands,request);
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

// Later results survive ending/recasting; the room retains their immutable
// command and dice proof. Owner-writable queue rows alone are never authority.
export async function assertRepeatAttackUseReceipt(room,request,{sourceActorKey=request?.sourceActorKey}={}){
 if(!request?.repeatAction&&!(Array.isArray(room.spellRepeatAttackMarkers)&&room.spellRepeatAttackMarkers.some(marker=>Array.isArray(marker?.commands)&&marker.commands.some(command=>command?.requestId&&command.requestId===request?.id))))return null;
 const markers=readRepeatAttackMarkers(room),owned=markers.flatMap(marker=>marker.commands.filter(command=>command.requestId&&command.requestId===request?.id).map(command=>({marker,command})));
 if(!request?.repeatAction){if(owned.length)throw Error('This approved weapon attack lost its saved action definition.');return null;}
 if(!validRepeatAttackUseRequest(request)||owned.length!==1)throw Error('This weapon attack has no unique DM-approved activation.');
 const {marker,command}=owned[0],use=request.repeatAction;
 if(marker.id!==use.definition.id||marker.sourceActorKey!==sourceActorKey||request.sourceActorKey!==sourceActorKey||marker.sourceTokenId!==request.sourceTokenId||marker.stateHash!==await digest(canonical(use.definition))||command.id!==use.command.id||command.hash!==await digest(canonical(use.command))||command.requestHash!==await attackHash(request))throw Error('This weapon attack differs from its DM-approved activation or saved damage.');
 if(command.rollHash!==await rollsHash(request))throw Error('This weapon attack roll differs from its DM-recorded result.');
 return {marker,command};
}
// Called only after the old receipt was checked, in the same real-DM commit
// which records an attack, a reviewed external result or a defensive reaction.
export async function saveRepeatAttackRollReceipt(room,request){
 if(!request?.repeatAction)return null;
 const rows=readRepeatAttackMarkers(room),marker=rows.find(row=>row.id===request.repeatAction.definition.id),command=marker?.commands.find(row=>row.id===request.repeatAction.command.id&&row.requestId===request.id);
 if(!command||command.requestHash!==await attackHash(request))throw Error('The original approved weapon attack changed before recording its roll.');
 const rollHash=await rollsHash(request);
 return rows.map(row=>row.id===marker.id?{...copy(row),commands:row.commands.map(saved=>saved.id===command.id?{...saved,rollHash}:copy(saved))}:copy(row));
}
