import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from './actorTransaction.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {conditionEffects} from '../effects/combatRules.js';
import {calculateEffectModifiers} from '../effects/effectModifiers.js';
import {getMovementCostRules} from './movementCostRules.js';
import {readSpellTerrainContext,getTerrainMovementRules} from '../spells/spellTerrain.js';
import {prepareConditionMovementGuard} from './conditionMovementGuard.js';
import {readMovementModeSpeed,createMovementTurnKey,synchronizeMovementState,deriveMovementDistance,toRoomMovementFields,normalizeMovementState} from './movementSystem.js';
import {recordSpellMovement} from './spellMovementJournal.js';
import {inspectJumpIntent,reviewJumpIntent} from './jumpMovement.js';
import {createJumpRequest,validJumpRequest,queueJumpRequest,readJumpRequests,pendingJumpFingerprint,jumpRequestContextChanged,jumpRequestSignature} from './jumpRequests.js';

const stateFor=(actor,kind)=>kind==='characters'?(actor.combat||={}):(actor.spellcasting||={});
const keyFor=token=>token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId||token.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const split=key=>{const index=key.indexOf(':');return {kind:key.slice(0,index),id:key.slice(index+1)};};
const horizontalDistance=request=>deriveMovementDistance({startPosition:{...request.intent.start,elevation:0},endPosition:{...request.intent.landing,elevation:0},measurement:request.measurement});
const scope=d=>{const current=d.getCurrentScope?.()||d;if(current.roomCode!==d.roomCode||current.userUid!==d.userUid)throw Error('The room or account changed; no jump was recorded.');};

export function readJumpReceipts(room={}){
 const rows=room.jumpReceipts??[];
 if(!Array.isArray(rows)||rows.length>128||new Set(rows.map(row=>row?.id)).size!==rows.length||new TextEncoder().encode(JSON.stringify(rows)).length>250000)throw Error('Retain and archive the jump history before resolving another request.');
 for(const row of rows)if(!row||row.version!==1||!id(row.id)||!id(row.byUid)||!['applied','rejected'].includes(row.status)||!validJumpRequest(row.request)||row.request.status!=='pending'||row.id!==row.request.id||row.signature!==pendingJumpFingerprint(row.request)||typeof row.message!=='string'||row.message.length>1500||!Number.isSafeInteger(row.atMillis)||row.atMillis<0||row.atWorldTime!==null&&(!Number.isFinite(row.atWorldTime)||row.atWorldTime<0)||row.status==='applied'&&(!row.result||!Number.isFinite(row.result.costFeet)||row.result.costFeet<=0))throw Error('Review the original recorded jump outcome before changing it.');
 return rows;
}

async function readJumpContext(tx,d,room,token,actor){
 const context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns},effectContext=await readCombatEffectContext(tx,{...d,token,context,areaSources:d.areaSources||[]}),effects=effectContext.effects;
 const conditions=[...conditionEffects(actor,token,{inactiveEffectIds:effectContext.inactiveEffectIds}),...effects];
 if(conditions.some(effect=>effect.type==='condition'&&(effect.definitionId||effect.id)==='prone'))throw Error('Stand up through the normal controls before jumping.');
 const initiative=context.initiative,sameTurn=room.movementState?.movementTurnKey===createMovementTurnKey(initiative),mode=sameTurn?room.movementState?.movementMode||'walk':'walk',speed=calculateEffectModifiers({base:{speed:readMovementModeSpeed(token,mode)},effects}).speed,movement=synchronizeMovementState(room,initiative,{activeToken:token,baseSpeed:speed,recalculateSpeed:true});
 if(mode!=='walk'||speed<=0)throw Error('Use actual on-foot movement with nonzero speed for this jump.');
 return {effects,effectContext,conditions,movement,context};
}

export async function submitJumpRequest(d){
 if(!id(d.tokenId)||!id(d.userUid)||!id(d.roomCode))throw Error('Choose the original jumping creature.');
 const requestId=d.requestId||globalThis.crypto.randomUUID();
 return d.runTransaction(d.db,async tx=>{
  scope(d);const roomSnap=await tx.get(d.doc(d.db,'rooms',d.roomCode)),tokenSnap=await tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',d.tokenId));if(!roomSnap.exists()||!tokenSnap.exists())throw Error('The room or jumping token is unavailable.');
  const room=roomSnap.data(),token={...tokenSnap.data(),id:d.tokenId},key=keyFor(token),parts=split(key),isDm=room.dmUid===d.userUid;
  if(!['characters','monsters'].includes(parts.kind)||!id(parts.id)||token.visibility==='dm'||token.spellForm||!isDm&&token.ownerUid!==d.userUid)throw Error('Use an actual public creature you control.');
  const ref=d.doc(d.db,'rooms',d.roomCode,parts.kind,parts.id),actorSnap=await tx.get(ref);if(!actorSnap.exists())throw Error('The jumping creature is unavailable.');const actor=cloneFirestoreData(actorSnap.data());if(actor.visibility==='dm'||!isDm&&(parts.kind!=='characters'||actor.ownerUid!==d.userUid))throw Error('Ask the DM to move this creature.');
  const request=createJumpRequest({id:requestId,room,token,userUid:d.userUid,intent:d.intent,measurement:d.measurement}),current=await readJumpContext(tx,d,room,token,actor);
  if(jumpRequestContextChanged(request,token,room))throw Error('Use the actual current combat turn for this jump.');
  inspectJumpIntent(request.intent,{actor,token,effects:current.effects,worldTime:room.worldTime,movement:current.movement,verifiedHorizontalFeet:horizontalDistance(request)});
  if(isDm)return {direct:true,request,sourceKind:parts.kind,sourceActorId:parts.id};
  const state=stateFor(actor,parts.kind),prior=readJumpRequests(state).find(row=>row.id===request.id);queueJumpRequest(state,request);scope(d);if(!prior)tx.update(ref,{combat:state,revision:(Number(actorSnap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:d.serverTimestamp()});return {direct:false,request,sourceKind:parts.kind,sourceActorId:parts.id};
 });
}

export async function cancelJumpRequest(d){
 return d.runTransaction(d.db,async tx=>{
  scope(d);const roomSnap=await tx.get(d.doc(d.db,'rooms',d.roomCode)),ref=d.doc(d.db,'rooms',d.roomCode,'characters',d.sourceActorId),snapshot=await tx.get(ref);if(!roomSnap.exists()||!snapshot.exists()||roomSnap.data().dmUid!==d.userUid&&snapshot.data().ownerUid!==d.userUid)throw Error('You cannot cancel this jump request.');
  const receipt=readJumpReceipts(roomSnap.data()).find(row=>row.id===d.requestId&&row.request.sourceActorKey==='characters:'+d.sourceActorId);if(receipt)return {alreadyResolved:true,receipt};
  const actor=cloneFirestoreData(snapshot.data()),request=readJumpRequests(actor.combat).find(row=>row.id===d.requestId);if(!request||request.status!=='pending')return {alreadyResolved:true};request.status='cancelled';request.resolvedAtMillis=Date.now();request.message='The owner cancelled the pending jump. No movement was spent.';scope(d);tx.update(ref,{combat:actor.combat,revision:(Number(snapshot.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:d.serverTimestamp()});return {cancelled:true,request};
 });
}

export async function resolveJumpRequest(d){
 if(!['characters','monsters'].includes(d.sourceKind)||!id(d.sourceActorId))throw Error('Choose the original jumping creature.');
 const key=d.sourceKind+':'+d.sourceActorId;
 return runActorTransaction(d,async(tx,capture)=>{
  scope(d);const roomRef=d.doc(d.db,'rooms',d.roomCode),actorRef=d.doc(d.db,'rooms',d.roomCode,d.sourceKind,d.sourceActorId),[roomSnap,actorSnap]=await Promise.all([tx.get(roomRef),tx.get(actorRef)]);
  if(!roomSnap.exists()||roomSnap.data().dmUid!==d.userUid)throw Error('Only the current room DM can approve a jump.');if(!actorSnap.exists())throw Error('The original jumping creature is unavailable.');capture(actorSnap);
  const room=roomSnap.data(),actor=cloneFirestoreData(actorSnap.data()),state=stateFor(actor,d.sourceKind),request=d.directRequest?structuredClone(d.directRequest):readJumpRequests(state).find(row=>row.id===d.requestId),rows=cloneFirestoreData(readJumpReceipts(room));
  if(!request||!validJumpRequest(request)||request.sourceActorKey!==key)throw Error('Review the actual saved jump declaration.');
  const prior=rows.find(row=>row.id===request.id);if(prior){if(prior.signature!==pendingJumpFingerprint(request))throw Error('This jump ID belongs to a different recorded declaration.');return {alreadyResolved:true,receipt:prior};}
  if(request.status!=='pending')throw Error('This jump has no pending declaration to approve.');if(d.directRequest&&request.requesterUid!==d.userUid)throw Error('Direct jump decisions require the actual DM request.');
  const tokenRef=d.doc(d.db,'rooms',d.roomCode,'tokens',request.sourceTokenId),tokenSnap=await tx.get(tokenRef);if(!tokenSnap.exists())throw Error('The jumping token is unavailable.');const token={...tokenSnap.data(),id:request.sourceTokenId};
  if(!d.directRequest&&(d.sourceKind!=='characters'||request.requesterUid!==actor.ownerUid||token.ownerUid!==actor.ownerUid))throw Error('The requester no longer owns this character and token.');
  const original=structuredClone(request);let result=null,message;
  if(d.reject===true){if(typeof d.review?.note!=='string'||!d.review.note.trim()||d.review.note.length>1000)throw Error('Record why the DM rejected this actual jump.');message=d.review.note.trim();}
  else{
   if(jumpRequestContextChanged(request,token,room))throw Error('The jump’s turn, map, floor or linked creature changed. Reject it and preview again.');
   const current=await readJumpContext(tx,d,room,token,actor),command={tokenId:token.id,startPosition:request.intent.start,endPosition:request.intent.landing,measurement:request.measurement},terrainRoom=await readSpellTerrainContext(tx,{...d,room}),cost=getTerrainMovementRules({room:terrainRoom,token,command,mode:'walk',baseRules:getMovementCostRules({effects:current.effects,mode:'walk'})});
   if(cost.requiresFlightDecision)throw Error('Resolve the creature’s actual ground support before this jump.');
   if(request.intent.peakHeightFeet>0&&current.conditions.some(effect=>effect.type==='condition'&&(effect.definitionId||effect.id)==='frightened'))throw Error('This airborne fear interaction needs a recorded DM path resolution; it cannot be inferred from the horizontal line.');
   await prepareConditionMovementGuard(tx,{...d,token,command:{...command,endPosition:{...command.endPosition,elevation:command.startPosition.elevation}},context:current.context,sourceTokenIds:d.sourceTokenIds||[]});
   let multiplier=cost.costMultiplier;if(d.review?.costMultiplier!==undefined){if(!Number.isFinite(d.review.costMultiplier)||d.review.costMultiplier<1||d.review.costMultiplier>10||typeof d.review.costReason!=='string'||!d.review.costReason.trim()||d.review.costReason.length>500)throw Error('Record the actual DM-reviewed movement cost.');multiplier=d.review.costMultiplier;}
   result=reviewJumpIntent(request.intent,{actor,token,effects:current.effects,worldTime:room.worldTime,movement:{...current.movement,jumpCostMultiplier:multiplier},verifiedHorizontalFeet:horizontalDistance(request),review:d.review});result.terrainReview={mapCostMultiplier:cost.costMultiplier,appliedCostMultiplier:multiplier,reason:d.review?.costReason?.trim()||cost.costReason||'Used the mapped movement cost.'};
   result.movement=normalizeMovementState({...current.movement,movementRemaining:current.movement.movementRemaining-result.costFeet,movementSpent:current.movement.movementSpent+result.costFeet,pendingMovement:null,lastConfirmedPosition:result.landing,lastMoveForced:false,movementOverage:0});message='Jump approved: '+result.distanceFeet+' feet, spending '+result.costFeet+' feet of movement. No action, reaction or spell slot was spent.';
  }
  const atMillis=Date.now(),receipt={version:1,id:request.id,signature:pendingJumpFingerprint(original),request:original,status:result?'applied':'rejected',message,result,byUid:d.userUid,atMillis,atWorldTime:Number.isFinite(room.worldTime)?room.worldTime:null};rows.push(receipt);readJumpReceipts({jumpReceipts:rows});
  request.status=receipt.status;request.resolvedAtMillis=atMillis;request.message=message;if(d.directRequest)queueJumpRequest(state,original);const saved=readJumpRequests(state).find(row=>row.id===request.id);if(saved){saved.status=request.status;saved.resolvedAtMillis=atMillis;saved.message=message;}
  if(result)recordSpellMovement(actor,{room,token,from:request.intent.start,to:result.landing,measurement:request.measurement,kind:'review',commandId:request.id,movementStamp:atMillis});
  scope(d);tx.update(actorRef,{[d.sourceKind==='characters'?'combat':'spellcasting']:stateFor(actor,d.sourceKind),revision:(Number(actorSnap.data().revision)||0)+1,updatedAtMillis:atMillis,updatedAt:d.serverTimestamp()});
  if(result)tx.update(tokenRef,{x:result.landing.x,y:result.landing.y,elevation:result.landing.elevation,movedAtMillis:atMillis,updatedAtMillis:atMillis,updatedAt:d.serverTimestamp()});
  tx.update(roomRef,{jumpReceipts:rows,...(result?toRoomMovementFields(result.movement):{}),updatedAt:d.serverTimestamp()});return {alreadyResolved:false,receipt};
 });
}
