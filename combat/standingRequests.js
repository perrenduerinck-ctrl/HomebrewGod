import {conditionEffects} from '../effects/combatRules.js';
import {calculateEffectModifiers,hasEffectRestriction} from '../effects/effectModifiers.js';
import {createMovementTurnKey,readMovementModeSpeed,synchronizeMovementState,applyStandingMovement} from './movementSystem.js';
import {getMovementCostRules} from './movementCostRules.js';
const play=(actor,kind)=>kind==='characters'?(actor.combat||={}):(actor.spellcasting||={});
const text=(value,max=180)=>typeof value==='string'&&value.length>0&&value.length<=max&&!value.includes('/');
const integer=value=>Number.isSafeInteger(value)&&value>=0;
export function getStandingActorKey(token={}){
 const form=token.spellForm;if(form&&['characters','monsters'].includes(form.originalActorKind)&&form.originalActorId)return form.originalActorKind+':'+form.originalActorId;
 return token.linkedCharacterId?'characters:'+token.linkedCharacterId:(token.linkedMonsterId||token.linkedMonster?.id)?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
}
export function getStandingAvailability({actor={},token={},effects=[],room={}}={}){
 const active=[...conditionEffects(actor,token),...effects],initiative=room.initiativeState||{};
 if(!active.some(e=>e.type==='condition'&&(e.definitionId||e.id)==='prone'))return {available:false,reason:'This creature is not prone.'};
 if(hasEffectRestriction('standing-restriction',active))return {available:false,reason:'An active spell effect prevents standing up.'};
 const sameTurn=room.movementState?.movementTurnKey===createMovementTurnKey(initiative),mode=initiative.combatActive&&sameTurn?room.movementState?.movementMode||'walk':'walk';
 if(getMovementCostRules({effects:active,mode}).requiresFlightDecision)return {available:false,reason:'Resolve hovering, magical support or falling with the DM before standing.'};
 const speed=calculateEffectModifiers({base:{speed:readMovementModeSpeed(token,mode)},effects:active}).speed;
 if(speed<=0)return {available:false,reason:'You cannot stand while your speed is zero.'};
 if(!initiative.combatActive)return {available:true,reason:'Stand up; movement is not being tracked outside combat.',cost:null,movement:null};
 if(initiative.currentCombatantId!==token.id)return {available:false,reason:'Stand up on this creature\'s turn.'};
 const movement=synchronizeMovementState(room,initiative,{activeToken:token,baseSpeed:speed,recalculateSpeed:true});
 try{const next=applyStandingMovement(movement);return {available:true,reason:'Standing costs '+(next.movementSpent-movement.movementSpent)+' feet of movement.',cost:next.movementSpent-movement.movementSpent,movement:next};}catch(error){return {available:false,reason:error.message};}
}
export function createStandingRequest({id=globalThis.crypto.randomUUID(),token,room,userUid}){
 const initiative=room.initiativeState||{};
 return {schemaVersion:1,id,status:'pending',sourceTokenId:token.id,sourceActorKey:getStandingActorKey(token),requesterUid:userUid,combatActive:initiative.combatActive===true,turnKey:createMovementTurnKey(initiative)||'',turnCounter:Number(initiative.turnCounter)||0,combatSerial:Number(room.spellTurns?.combatSerial)||0,mapId:String(room.currentMap?.id||room.currentMapId||''),sceneId:String(token.sceneId||''),floorId:String(token.floorId||''),formId:String(token.spellForm?.id||''),createdAtMillis:Date.now()};
}
export function validStandingRequest(request){
 return request&&request.schemaVersion===1&&text(request.id)&&text(request.sourceTokenId)&&typeof request.sourceActorKey==='string'&&request.sourceActorKey.length<=240&&text(request.requesterUid)&&['pending','applied','rejected','cancelled'].includes(request.status)&&typeof request.combatActive==='boolean'&&typeof request.turnKey==='string'&&request.turnKey.length<=240&&integer(request.turnCounter)&&integer(request.combatSerial)&&['mapId','sceneId','floorId','formId'].every(key=>typeof request[key]==='string'&&request[key].length<=180)&&Number.isFinite(request.createdAtMillis)&&request.createdAtMillis>=0;
}
export function compactStandingRequests(rows){return [...rows.filter(r=>r?.status==='pending'),...rows.filter(r=>r?.status!=='pending').slice(-16)];}
export function queueStandingRequest(actor,request,kind='characters'){
 if(!validStandingRequest(request)||request.status!=='pending')throw new Error('This standing request is invalid.');
 const state=play(actor,kind),rows=Array.isArray(state.standRequests)?state.standRequests:[],prior=rows.find(r=>r?.id===request.id||r?.status==='pending'&&r.sourceTokenId===request.sourceTokenId&&r.turnKey===request.turnKey&&r.turnCounter===request.turnCounter&&r.combatSerial===request.combatSerial&&r.combatActive===request.combatActive);
 if(prior)return prior;if(rows.filter(r=>r?.status==='pending').length>=8)throw new Error('Resolve or cancel a pending standing request first.');state.standRequests=compactStandingRequests([...rows,request]);return request;
}
export function standingContextChanged(request,token,room){
 const initiative=room.initiativeState||{};
 return getStandingActorKey(token)!==request.sourceActorKey||String(token.sceneId||'')!==request.sceneId||String(token.floorId||'')!==request.floorId||String(token.spellForm?.id||'')!==request.formId||String(room.currentMap?.id||room.currentMapId||'')!==request.mapId||(Number(room.spellTurns?.combatSerial)||0)!==request.combatSerial||(initiative.combatActive===true)!==request.combatActive||request.combatActive&&(initiative.currentCombatantId!==request.sourceTokenId||createMovementTurnKey(initiative)!==request.turnKey||(Number(initiative.turnCounter)||0)!==request.turnCounter);
}
