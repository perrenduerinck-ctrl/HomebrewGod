import {validSpellTerrainZone,terrainExpirationReason} from './spellTerrain.js';
import {savingThrowRequestFingerprint} from '../combat/savingThrowEvents.js';

const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const only=(value,keys)=>plain(value)&&Object.keys(value).every(key=>keys.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const nonnegative=value=>Number.isSafeInteger(value)&&value>=0;
const link=token=>token.linkedCharacterId?'characters:'+token.linkedCharacterId:(token.linkedMonsterId||token.linkedMonster?.id)?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
const clone=structuredClone;
export function terrainSaveRows(room={}){
 const rows=room.spellTerrainSaves??[];
 if(!Array.isArray(rows)||rows.length>288||rows.some(row=>!only(row,['version','id','terrainId','eventKey','sourceActorKey','targetKey','phase','turnCounter','combatSerial','status','requestFingerprint','byUid','atMillis','reason'])||row.version!==1||!id(row.id)||!id(row.terrainId)||!actorKey(row.sourceActorKey)||!id(row.byUid)||!['pending','applied','dismissed'].includes(row.status)||!['enter','end'].includes(row.phase)||!nonnegative(row.turnCounter)||!nonnegative(row.combatSerial)||!nonnegative(row.atMillis)||typeof row.targetKey!=='string'||row.targetKey.length>200||typeof row.eventKey!=='string'||row.eventKey.length>650||typeof row.reason!=='string'||!row.reason.trim()||row.reason.length>600||!/^[a-f0-9]{64}$/.test(row.requestFingerprint))||new Set(rows.map(row=>row.sourceActorKey+':'+row.id)).size!==rows.length||new Set(rows.map(row=>row.eventKey)).size!==rows.length)throw Error('The saved ground-trigger history needs DM review. Existing results were retained.');
 return rows;
}
export function compactTerrainSaveRows(rows,room={}){
 const retained=row=>row.status==='pending'||row.combatSerial===room.spellTurns?.combatSerial&&row.turnCounter===room.initiativeState?.turnCounter||room.initiativeState?.combatActive!==true&&row.combatSerial===0&&row.turnCounter===Math.round(room.worldTime*1000);
 const pending=rows.filter(retained),settled=rows.filter(row=>!retained(row)).slice(-32),next=[...settled,...pending];
 if(pending.length>256||new TextEncoder().encode(JSON.stringify(next)).length>200000)throw Error('Resolve pending ground saves before adding more; existing results were retained.');
 terrainSaveRows({spellTerrainSaves:next});return next;
}
export function validTerrainSaveTrigger(request={}){
 const marker=request.terrainTrigger;if(marker===undefined)return true;
 return only(marker,['version','terrainId','eventKey'])&&marker.version===1&&id(marker.terrainId)&&typeof marker.eventKey==='string'&&marker.eventKey.length<=650&&request.schemaVersion===4&&request.concentration===false&&request.spellDuration==='Instantaneous'&&request.targets?.length===1&&request.maxTargets===1&&request.damage?.length===0&&request.healing?.length===0&&request.units?.length===0&&request.temporaryHp===0&&request.attack===null&&JSON.stringify(request.conditions)===JSON.stringify([{id:'prone',when:'failed-save',duration:'until-removed'}])&&request.save?.ability==='dex'&&Number.isInteger(request.save.dc)&&request.save.dc>=1&&request.save.dc<=100&&request.save.success==='none'&&['terrain','riders','modifiers','saveEnding','targetFacts','targetLimit','followUps','areaTrigger','areaPlacement','entity','repeatAttack','forcedMovement','periodicHealing','healingPool','temporaryHpPool','removesConditions'].every(key=>request[key]===undefined||Array.isArray(request[key])&&request[key].length===0);
}
export function groundSaveTargetKey(token){return token.linkedCharacterId?'characters:'+token.linkedCharacterId:'token:'+token.id;}
export function groundSaveTargetInside(zone,token){
 if(!validSpellTerrainZone(zone)||zone.version!==3||!id(token.id)||!link(token)||token.visibility==='dm'||token.spellForm||token.type==='object'||token.sourceType==='object'||token.linkedObjectId||String(token.sceneId||'')!==zone.sceneId||String(token.floorId||'')!==zone.floorId)return false;
 const x=Number(token.x),y=Number(token.y),z=Number(token.elevation??token.elevationFeet??0),a=zone.area,scale={tiny:.5,small:1,medium:1,large:2,huge:3,gargantuan:4}[String(token.sizeCategory||token.creatureSize||'medium').toLowerCase()];
 if(![x,y,z].every(Number.isFinite)||x<0||x>100||y<0||y>100||Math.abs(z-zone.groundElevation)>.1||scale===undefined||token.movementMode==='fly'||token.flying===true)return false;
 const dx=Math.max(0,Math.abs(x-a.x)-a.halfTokenX*scale)/a.radiusX,dy=Math.max(0,Math.abs(y-a.y)-a.halfTokenY*scale)/a.radiusY;
 return a.shape==='box'?Math.max(dx,dy)<=1:dx*dx+dy*dy<=1;
}
export function terrainSaveTurn(room,token,phase){
 const initiative=room.initiativeState,clock=room.spellTurns;
 if(initiative?.combatActive!==true){
  if(phase!=='enter'||!Number.isFinite(room.worldTime)||room.worldTime<0||!Number.isSafeInteger(Math.round(room.worldTime*1000)))throw Error('Outside initiative, record an actual entry at the current campaign time. Turn-end and historical events need a recorded DM correction.');
  return {combatSerial:0,turnCounter:Math.round(room.worldTime*1000)};
 }
 if(!['enter','end'].includes(phase)||initiative?.combatActive!==true||!id(initiative.currentCombatantId)||!nonnegative(initiative.turnCounter)||clock?.schemaVersion!==1||!nonnegative(clock.combatSerial)||clock.combatSerial<1||clock.highWaterTurnCounter!==initiative.turnCounter||!clock.participants?.[initiative.currentCombatantId])throw Error('Start tracked initiative before recording a first-entry or turn-end ground save. Missed historical events need a recorded DM correction.');
 const active=clock.participants[initiative.currentCombatantId],key=link(token);
 if(phase==='end'&&(token.linkedCharacterId?active!==key:initiative.currentCombatantId!==token.id))throw Error('Record this end-turn save before advancing the affected creature’s turn.');
 return {turnCounter:initiative.turnCounter,combatSerial:clock.combatSerial};
}
export function createTerrainSaveRequest(zone,token,sourceToken,room,{phase,id:requestId,reason,userUid}){
 if(!groundSaveTargetInside(zone,token))throw Error('Choose a linked public creature touching the original ground area at its recorded elevation. Flying, unusual footprints and historical crossings need a recorded DM correction.');
 if(!id(requestId)||!id(userUid)||typeof reason!=='string'||!reason.trim()||reason.length>600)throw Error('Record the actual trigger and ground-contact decision.');
 const turn=terrainSaveTurn(room,token,phase),targetKey=groundSaveTargetKey(token),eventKey=JSON.stringify([zone.id,turn.combatSerial,turn.turnCounter,phase,targetKey]);
 const request={schemaVersion:4,capabilities:['ground-save-trigger-v1'],id:requestId,status:'pending',spellId:zone.spellId,spellName:zone.spellName+' · '+(phase==='enter'?'first entry this turn':'end of turn'),sourceTokenId:sourceToken.id,sourceCollection:'tokens',sourceActorKey:zone.sourceActorKey,sceneId:String(sourceToken.sceneId||''),floorId:String(sourceToken.floorId||''),mapId:zone.mapId,createdAtMillis:Date.now(),slotLevel:zone.slotLevel,maxTargets:1,targets:[{tokenId:token.id,name:token.name||'Target',collection:'tokens',characterId:token.linkedCharacterId||'',monsterId:token.linkedMonsterId||token.linkedMonster?.id||'',sceneId:zone.sceneId,floorId:zone.floorId}],damage:[],healing:[],temporaryHp:0,conditions:[{id:'prone',when:'failed-save',duration:'until-removed'}],removesConditions:[],chooseRemoval:false,castingContext:{worldTime:room.worldTime,initiative:clone(room.initiativeState)},save:clone(zone.save),attack:null,units:[],concentration:false,concentrationStartedAtMillis:0,spellDuration:'Instantaneous',rules:{},notes:reason.trim(),terrainTrigger:{version:1,terrainId:zone.id,eventKey}};
 return {request,receipt:{version:1,id:requestId,terrainId:zone.id,eventKey,sourceActorKey:zone.sourceActorKey,targetKey,phase,...turn,status:'pending',requestFingerprint:'',byUid:userUid,atMillis:Date.now(),reason:reason.trim()}};
}
export async function assertTerrainSaveReceipt(room,request,sourceActorKey,{allowEnded=false}={}){
 const receipt=terrainSaveRows(room).find(row=>row.id===request.id&&row.sourceActorKey===sourceActorKey);
 if(!receipt){if(request.terrainTrigger!==undefined)throw Error('This ground save has no protected DM trigger record.');return null;}
 if(receipt.status!=='pending'||!validTerrainSaveTrigger(request)||!request.terrainTrigger||request.terrainTrigger.terrainId!==receipt.terrainId||request.terrainTrigger.eventKey!==receipt.eventKey||await savingThrowRequestFingerprint(request)!==receipt.requestFingerprint)throw Error('The ground-save declaration changed after the DM recorded it. Review the original event.');
 const zone=room.spellTerrains?.find(zone=>zone.id===receipt.terrainId);
 if(!allowEnded&&(!validSpellTerrainZone(zone)||zone.version!==3||!Number.isFinite(room.worldTime)||terrainExpirationReason(zone,{worldTime:room.worldTime})))throw Error('The original ground area has ended. Dismiss this pending save and record any historical correction with the DM.');
 return receipt;
}
export async function settleTerrainSave(room,request,sourceActorKey,status){
 const receipt=status==='dismissed'?terrainSaveRows(room).find(row=>row.id===request.id&&row.sourceActorKey===sourceActorKey):await assertTerrainSaveReceipt(room,request,sourceActorKey);
 if(!receipt)return null;
 if(receipt.status!=='pending')throw Error('This ground trigger was already settled.');
 return compactTerrainSaveRows(terrainSaveRows(room).map(row=>row===receipt?{...clone(row),status}:clone(row)),room);
}
