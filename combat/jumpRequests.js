import {validJumpIntent} from './jumpMovement.js';
import {createMovementTurnKey,normalizeMovementMeasurement} from './movementSystem.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const exact=(value,keys)=>plain(value)&&Object.keys(value).length===keys.length&&Object.keys(value).every(key=>keys.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const text=value=>typeof value==='string'&&value.length<=180&&!value.includes('/');
const integer=value=>Number.isSafeInteger(value)&&value>=0;
export const jumpRequestSignature=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).filter(([,child])=>child!==undefined).sort(([a],[b])=>a.localeCompare(b))):row);
const pendingFields=['version','id','status','requesterUid','sourceTokenId','sourceActorKey','mapId','sceneId','floorId','turnKey','turnCounter','combatSerial','createdAtMillis','measurement','intent'];

export function createJumpRequest({id:requestId=globalThis.crypto.randomUUID(),room,token,userUid,intent,measurement,atMillis=Date.now()}){
 const request={version:1,id:requestId,status:'pending',requesterUid:userUid,sourceTokenId:token.id,sourceActorKey:intent.sourceActorKey,mapId:String(room.currentMap?.id||room.currentMapId||''),sceneId:String(token.sceneId||''),floorId:String(token.floorId||''),turnKey:createMovementTurnKey(room.initiativeState)||'',turnCounter:room.initiativeState?.turnCounter??0,combatSerial:room.spellTurns?.combatSerial??0,createdAtMillis:atMillis,measurement:normalizeMovementMeasurement(measurement),intent:structuredClone(intent)};
 if(!validJumpRequest(request))throw Error('Choose a bounded current-turn jump request.');return request;
}

export function validJumpRequest(request){
 if(!plain(request)||!['pending','applied','rejected','cancelled'].includes(request.status))return false;
 const extra=request.status==='pending'?[]:['resolvedAtMillis','message'];
 return exact(request,[...pendingFields,...extra])&&request.version===1&&[request.id,request.requesterUid,request.sourceTokenId].every(id)&&/^(characters|monsters):[^/]{1,180}$/.test(request.sourceActorKey||'')&&['mapId','sceneId','floorId'].every(key=>text(request[key]))&&typeof request.turnKey==='string'&&request.turnKey.length>0&&request.turnKey.length<=240&&integer(request.turnCounter)&&integer(request.combatSerial)&&integer(request.createdAtMillis)&&normalizeMovementMeasurement(request.measurement)!==null&&validJumpIntent(request.intent)&&request.intent.sourceActorKey===request.sourceActorKey&&request.intent.sourceTokenId===request.sourceTokenId&&(request.status==='pending'||integer(request.resolvedAtMillis)&&typeof request.message==='string'&&request.message.length>0&&request.message.length<=1500);
}

export function pendingJumpFingerprint(request){
 const value=structuredClone(request);value.status='pending';delete value.resolvedAtMillis;delete value.message;delete value.createdAtMillis;return jumpRequestSignature(value);
}

export function readJumpRequests(state={}){
 const rows=state.jumpRequests??[];if(!Array.isArray(rows)||rows.length>24||rows.some(row=>!validJumpRequest(row))||new Set(rows.map(row=>row.id)).size!==rows.length||new TextEncoder().encode(JSON.stringify(rows)).length>150000)throw Error('Review the saved jump requests before changing them.');return rows;
}

export function queueJumpRequest(state,request){
 if(!validJumpRequest(request)||request.status!=='pending')throw Error('Choose an actual pending jump declaration.');
 const rows=readJumpRequests(state),prior=rows.find(row=>row.id===request.id);
 if(prior){if(pendingJumpFingerprint(prior)!==pendingJumpFingerprint(request))throw Error('This jump request ID already belongs to a different declaration.');return prior;}
 if(rows.some(row=>row.status==='pending'&&row.sourceTokenId===request.sourceTokenId))throw Error('Resolve or cancel this creature’s pending jump first.');
 if(rows.filter(row=>row.status==='pending').length>=8)throw Error('Resolve pending jump requests before adding another.');
 const next=[...rows.filter(row=>row.status!=='pending').slice(-15),...rows.filter(row=>row.status==='pending'),structuredClone(request)];readJumpRequests({jumpRequests:next});state.jumpRequests=next;return request;
}

export function jumpRequestContextChanged(request,token,room){
 const key=token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId||token.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'',initiative=room.initiativeState||{};
 return request.sourceActorKey!==key||request.sourceTokenId!==token.id||token.visibility==='dm'||token.spellForm||String(room.currentMap?.id||room.currentMapId||'')!==request.mapId||String(token.sceneId||'')!==request.sceneId||String(token.floorId||'')!==request.floorId||initiative.combatActive!==true||initiative.currentCombatantId!==token.id||createMovementTurnKey(initiative)!==request.turnKey||initiative.turnCounter!==request.turnCounter||(room.spellTurns?.combatSerial??0)!==request.combatSerial;
}
