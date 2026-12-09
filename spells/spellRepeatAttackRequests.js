import {readRepeatAttackRules,validRepeatAttackRules} from './spellRepeatAttackRules.js';
import {validRepeatAttackState,repeatAttackIdentity,repeatAttackEnding,repeatAttackPointDistance} from './spellRepeatAttacks.js';
import {repeatAttackUseIntent} from './spellRepeatAttackUse.js';
import {repeatAttackReviewFacts} from './spellRepeatAttackResults.js';

const copy=structuredClone;
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const only=(value,keys)=>plain(value)&&Object.keys(value).every(key=>keys.includes(key));
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const same=(a,b)=>canonical(a)===canonical(b);
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const scope=value=>typeof value==='string'&&value.length<=180&&!value.includes('/');
const integer=value=>Number.isSafeInteger(value)&&value>=0;
const position=value=>only(value,['x','y','elevation'])&&[value.x,value.y].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100)&&typeof value.elevation==='number'&&Number.isFinite(value.elevation)&&Math.abs(value.elevation)<=10000;
const actorKey=token=>token?.spellForm?.originalActorKind&&token.spellForm.originalActorId?token.spellForm.originalActorKind+':'+token.spellForm.originalActorId:token?.linkedCharacterId?'characters:'+token.linkedCharacterId:token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
const point=token=>({x:token.x,y:token.y,elevation:token.elevation??0});
const stateFrom=request=>({...JSON.parse(request.effectIdentity),point:request.declaration.destination,revision:request.declaration.expectedRevision,commands:[],status:'active'});

export function repeatAttackOwnerDeclaration(input){
 if(!only(input,['effectId','commandId','expectedRevision','destination','targetTokenId','moveSight','reviewedElevation','reviewNote']))throw Error('Choose a weapon position and optional creature for this request.');
 const declaration=JSON.parse(repeatAttackUseIntent(input));
 if(declaration.moveSight!=='unknown'||declaration.reviewedElevation!==false||declaration.reviewNote!=='')throw Error('The DM must supply sight and vertical-reach approvals.');
 return declaration;
}
function requestContext(room,sourceToken){
 const initiative=room.initiativeState||{};
 return {rules:readRepeatAttackRules(room),mapId:String(room.currentMap?.id||room.currentMapId||''),sceneId:String(sourceToken.sceneId||''),floorId:String(sourceToken.floorId||''),formId:String(sourceToken.spellForm?.id||''),sourcePoint:point(sourceToken),combatActive:initiative.combatActive===true,combatSerial:room.spellTurns?.combatSerial??0,turnCounter:initiative.turnCounter??0,roundNumber:initiative.roundNumber??0,currentCombatantId:String(initiative.currentCombatantId||'')};
}
export function validRepeatAttackRequest(request){
 try{
  if(!only(request,['schemaVersion','id','status','sourceActorKey','sourceTokenId','requesterUid','effectId','effectIdentity','declaration','targetFacts','context','createdAtMillis','resolution'])||request.schemaVersion!==1||![request.id,request.sourceTokenId,request.requesterUid,request.effectId].every(id)||request.id.length>173||!['pending','applied','cancelled','rejected'].includes(request.status)||typeof request.effectIdentity!=='string'||request.effectIdentity.length>6000||!integer(request.createdAtMillis)||request.createdAtMillis===0)return false;
  const state=stateFrom(request),declaration=repeatAttackOwnerDeclaration(request.declaration),context=request.context;
  if(!validRepeatAttackState(state)||repeatAttackIdentity(state)!==request.effectIdentity||!same(declaration,request.declaration)||request.id!==declaration.commandId||request.effectId!==state.id||declaration.effectId!==state.id||request.sourceActorKey!==state.sourceActorKey||request.sourceTokenId!==state.sourceTokenId)return false;
  if(!validRepeatAttackRules(context?.rules)||!only(context,['rules','mapId','sceneId','floorId','formId','sourcePoint','combatActive','combatSerial','turnCounter','roundNumber','currentCombatantId'])||!['mapId','sceneId','floorId','formId','currentCombatantId'].every(key=>scope(context[key]))||context.mapId!==state.mapId||!position(context.sourcePoint)||typeof context.combatActive!=='boolean'||!integer(context.combatSerial)||!integer(context.turnCounter)||!integer(context.roundNumber))return false;
  if(declaration.targetTokenId){
   const fact=request.targetFacts;if(!only(fact,['tokenId','characterId','monsterId','formId','sceneId','floorId','x','y','elevation','sizeCategory'])||fact.tokenId!==declaration.targetTokenId||!['characterId','monsterId','formId'].every(key=>scope(fact[key]))||fact.characterId&&fact.monsterId)return false;
   if(repeatAttackPointDistance({...state,point:declaration.destination},{...fact,id:fact.tokenId,visibility:'shared'}).horizontalFeet>state.profile.reachFeet+1e-6)return false;
  }else if(request.targetFacts!==null)return false;
  if(request.status==='pending')return request.resolution===undefined;
  const resolved=request.resolution;if(!only(resolved,['byUid','atMillis','reason','requestId','weaponRevision','approvedDeclaration'])||!id(resolved.byUid)||!integer(resolved.atMillis)||resolved.atMillis===0||typeof resolved.reason!=='string'||resolved.reason.length>500||!scope(resolved.requestId)||!integer(resolved.weaponRevision))return false;
  if(request.status!=='applied')return resolved.approvedDeclaration===null&&resolved.requestId===''&&resolved.reason.trim().length>0&&resolved.weaponRevision===declaration.expectedRevision;
  const approved=resolved.approvedDeclaration,expected=JSON.parse(repeatAttackUseIntent(approved));
  return same(approved,expected)&&same({...approved,moveSight:'unknown',reviewedElevation:false,reviewNote:''},declaration)&&resolved.requestId===(declaration.targetTokenId?'attack-'+request.id:'')&&resolved.weaponRevision===declaration.expectedRevision+1;
 }catch{return false;}
}
export function createRepeatAttackRequest({state,actorState={},sourceToken,target=null,room,userUid,declaration,createdAtMillis=Date.now()}={}){
 const desired=repeatAttackOwnerDeclaration(declaration);
 if(!validRepeatAttackState(state)||state.id!==desired.effectId||state.revision!==desired.expectedRevision||state.sourceTokenId!==sourceToken?.id||state.sourceActorKey!==actorKey(sourceToken)||sourceToken.visibility==='dm'||!id(userUid)||!room||room.currentMap?.id!==state.mapId&&String(room.currentMapId||'')!==state.mapId)throw Error('The public weapon, caster or map changed.');
 const ending=repeatAttackEnding(state,actorState,{worldTime:room.worldTime});if(ending)throw Error('This weapon cannot be activated: '+ending+'.');
 if(room.initiativeState?.combatActive&&room.initiativeState.currentCombatantId!==sourceToken.id)throw Error('Request this activation on its caster’s turn.');
 if((target?.id||'')!==desired.targetTokenId||target?.visibility==='dm'||target?.collection==='dmTokens')throw Error('Choose the current public creature for this request.');
 const distance=Math.hypot((desired.destination.x-state.point.x)*state.scale.feetPerPercentX,(desired.destination.y-state.point.y)*state.scale.feetPerPercentY,desired.destination.elevation-state.point.elevation);
 if(distance>state.profile.moveFeet+1e-6)throw Error('Move this weapon no more than '+state.profile.moveFeet+' feet per activation.');
 if(!target&&same(desired.destination,state.point))throw Error('Choose movement or an attack target before requesting an activation.');
 if(target)repeatAttackPointDistance({...state,point:desired.destination},target);
 const request={schemaVersion:1,id:desired.commandId,status:'pending',sourceActorKey:state.sourceActorKey,sourceTokenId:state.sourceTokenId,requesterUid:userUid,effectId:state.id,effectIdentity:repeatAttackIdentity(state),declaration:desired,targetFacts:target?repeatAttackReviewFacts([target])[0]:null,context:requestContext(room,sourceToken),createdAtMillis};
 if(!validRepeatAttackRequest(request))throw Error('Review the requested weapon reach, creature, turn and map facts.');return request;
}
export function readRepeatAttackRequests(actorState={}){
 const rows=actorState.spellRepeatAttackRequests??[];
 if(!Array.isArray(rows)||rows.length>64||rows.some(row=>!validRepeatAttackRequest(row))||new Set(rows.map(row=>row.id)).size!==rows.length)throw Error('The saved spell-weapon requests need DM review.');return rows;
}
export function findRepeatAttackRequestReplay(actorState,declaration,userUid){
 const desired=repeatAttackOwnerDeclaration(declaration),prior=readRepeatAttackRequests(actorState).find(row=>row.id===desired.commandId);
 if(prior&&(prior.requesterUid!==userUid||!same(prior.declaration,desired)))throw Error('This request ID already belongs to a different declaration.');return prior||null;
}
export function queueRepeatAttackRequest(actorState,request){
 const rows=readRepeatAttackRequests(actorState);if(!validRepeatAttackRequest(request)||request.status!=='pending')throw Error('Choose a valid pending weapon request.');
 const prior=findRepeatAttackRequestReplay(actorState,request.declaration,request.requesterUid);if(prior)return {alreadyQueued:true,request:copy(prior)};
 if(rows.filter(row=>row.status==='pending').length>=8)throw Error('Resolve or cancel pending spell-weapon requests first.');
 const states=actorState.spellRepeatAttacks;if(!Array.isArray(states)||states.some(state=>!validRepeatAttackState(state)))throw Error('Review the caster’s active weapons before requesting an action.');
 const source=states.find(state=>state.id===request.effectId);if(!source||source.status!=='active'||source.revision!==request.declaration.expectedRevision||repeatAttackIdentity(source)!==request.effectIdentity)throw Error('The active weapon changed before its request was queued.');
 const active=new Set(states.filter(state=>state.status!=='ended').map(state=>state.id)),kept=rows.filter(row=>row.status==='pending'||active.has(row.effectId)),history=rows.filter(row=>row.status!=='pending'&&!active.has(row.effectId)).slice(-16);
 if(kept.length+history.length>=64)throw Error('End an old spell weapon and resolve its requests before adding more.');
 actorState.spellRepeatAttackRequests=[...copy(history),...copy(kept),copy(request)];return {alreadyQueued:false,request:copy(request)};
}
export function assertRepeatAttackRequestCurrent(request,{state,sourceToken,target=null,room}={}){
 if(!validRepeatAttackRequest(request)||request.status!=='pending'||!validRepeatAttackState(state)||repeatAttackIdentity(state)!==request.effectIdentity||state.revision!==request.declaration.expectedRevision||sourceToken?.visibility==='dm'||actorKey(sourceToken)!==state.sourceActorKey||sourceToken.id!==state.sourceTokenId||!same(request.context,requestContext(room,sourceToken))||!same(request.targetFacts,target?repeatAttackReviewFacts([target])[0]:null)||target?.visibility==='dm'||target?.collection==='dmTokens')throw Error('The weapon, turn or creature facts changed. Cancel this request and submit a fresh one.');
}
export function approveRepeatAttackRequestDeclaration(request,review={}){
 if(!validRepeatAttackRequest(request)||request.status!=='pending'||!only(review,['moveSight','reviewedElevation','reviewNote']))throw Error('Review this pending weapon request with the DM.');
 const approved={...copy(request.declaration),...copy(review)};return JSON.parse(repeatAttackUseIntent(approved));
}
export function settleRepeatAttackRequest(request,{status,byUid,reason='',requestId='',weaponRevision,approvedDeclaration=null,atMillis=Date.now()}={}){
 if(!validRepeatAttackRequest(request)||request.status!=='pending'||!['applied','cancelled','rejected'].includes(status)||typeof reason!=='string')throw Error('This weapon request is no longer pending.');
 const next={...copy(request),status,resolution:{byUid,atMillis,reason:reason.trim(),requestId,weaponRevision:weaponRevision??request.declaration.expectedRevision,approvedDeclaration:copy(approvedDeclaration)}};
 if(!validRepeatAttackRequest(next))throw Error('Review this weapon request resolution before saving.');return next;
}
