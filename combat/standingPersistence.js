import {runActorTransaction} from './actorTransaction.js';
import {getStandingActorKey,getStandingAvailability,createStandingRequest,validStandingRequest,queueStandingRequest,compactStandingRequests,standingContextChanged} from './standingRequests.js';
import {readCombatEffects} from '../effects/combatEffects.js';
import {toRoomMovementFields} from './movementSystem.js';
const play=(actor,kind)=>kind==='characters'?(actor.combat||={}):(actor.spellcasting||={});
const splitKey=key=>{const i=key.indexOf(':');return {kind:key.slice(0,i),id:key.slice(i+1)};};
const withoutProne=rows=>rows.filter(value=>String(value?.id||value||'').trim().toLowerCase()!=='prone');
const assertScope=(getCurrentScope,roomCode,userUid)=>{const now=getCurrentScope();if(now.roomCode!==roomCode||now.userUid!==userUid)throw new Error('The room or account changed.');};

export async function submitStandingRequest({db,doc,runTransaction,serverTimestamp,roomCode,userUid,tokenId,areaSources=[],requestId=globalThis.crypto.randomUUID(),getCurrentScope=()=>({roomCode,userUid})}){
 return runTransaction(db,async tx=>{
  assertScope(getCurrentScope,roomCode,userUid);const roomSnap=await tx.get(doc(db,'rooms',roomCode)),tokenSnap=await tx.get(doc(db,'rooms',roomCode,'tokens',tokenId));if(!roomSnap.exists()||!tokenSnap.exists())throw new Error('The public creature token is unavailable.');
  const room=roomSnap.data(),token={...tokenSnap.data(),id:tokenId},isDm=room.dmUid===userUid;if(token.visibility==='dm')throw new Error('Use the private DM controls for this token.');if(!isDm&&token.ownerUid!==userUid)throw new Error('You do not control this token.');
  const key=getStandingActorKey(token),parts=key?splitKey(key):{kind:'',id:''},sourceRef=key?doc(db,'rooms',roomCode,parts.kind,parts.id):null,sourceSnap=sourceRef?await tx.get(sourceRef):null,actor=sourceSnap?.exists()?structuredClone(sourceSnap.data()):{};
  if(key&&!sourceSnap?.exists())throw new Error('The linked creature is unavailable.');if(!isDm&&(parts.kind!=='characters'||actor.ownerUid!==userUid))throw new Error('Ask the DM to stand up this creature.');
  const effects=await readCombatEffects(tx,{db,doc,roomCode,token,areaSources,context:{worldTime:room.worldTime||0,initiative:room.initiativeState||{},spellTurns:room.spellTurns}}),available=getStandingAvailability({actor,token,effects,room});if(!available.available)throw new Error(available.reason);
  const request=createStandingRequest({id:requestId,token,room,userUid});if(!validStandingRequest(request))throw new Error('Invalid standing request.');
  // A DM acts directly. An owner-writable request claiming DM authority is never trusted.
  if(isDm)return {direct:true,request,sourceKind:parts.kind,sourceActorId:parts.id};
  const queued=queueStandingRequest(actor,request,'characters');if(queued===request){assertScope(getCurrentScope,roomCode,userUid);tx.update(sourceRef,{combat:actor.combat,revision:(Number(sourceSnap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});}
  return {direct:false,request:queued,sourceKind:'characters',sourceActorId:parts.id};
 });
}

export async function cancelStandingRequest({db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceActorId,requestId,getCurrentScope=()=>({roomCode,userUid})}){
 return runTransaction(db,async tx=>{assertScope(getCurrentScope,roomCode,userUid);const room=await tx.get(doc(db,'rooms',roomCode)),ref=doc(db,'rooms',roomCode,'characters',sourceActorId),snap=await tx.get(ref);if(!room.exists()||!snap.exists()||room.data().dmUid!==userUid&&snap.data().ownerUid!==userUid)throw new Error('You cannot cancel this standing request.');const actor=structuredClone(snap.data()),request=(Array.isArray(actor.combat?.standRequests)?actor.combat.standRequests:[]).find(r=>r?.id===requestId);if(!request||request.status!=='pending')return {alreadyResolved:true};request.status='cancelled';request.resolvedAtMillis=Date.now();assertScope(getCurrentScope,roomCode,userUid);tx.update(ref,{combat:actor.combat,revision:(Number(snap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});return {cancelled:true};});
}

export async function resolveStandingRequest({db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceKind='',sourceActorId='',requestId,directRequest=null,aliasTokenIds=[],areaSources=[],getCurrentScope=()=>({roomCode,userUid})}){
 const key=sourceKind&&sourceActorId?sourceKind+':'+sourceActorId:'';if(key&&!['characters','monsters'].includes(sourceKind))throw new Error('Invalid standing actor.');if(!directRequest&&!key)throw new Error('Select a standing request.');
 const operation=async(tx,capture=()=>{})=>{
  assertScope(getCurrentScope,roomCode,userUid);const roomRef=doc(db,'rooms',roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw new Error('Only the current room DM can resolve standing.');const room=roomSnap.data(),sourceRef=key?doc(db,'rooms',roomCode,sourceKind,sourceActorId):null,sourceSnap=sourceRef?await tx.get(sourceRef):null;if(sourceSnap)capture(sourceSnap);if(key&&!sourceSnap?.exists())throw new Error('The standing creature is unavailable.');
  const actor=sourceSnap?.exists()?structuredClone(sourceSnap.data()):{},state=key?play(actor,sourceKind):null,request=directRequest?structuredClone(directRequest):(Array.isArray(state?.standRequests)?state.standRequests:[]).find(r=>r?.id===requestId);
  if(!request)throw new Error('The standing request is unavailable.');if(!directRequest&&request.status!=='pending')return {alreadyResolved:true,request};if(!validStandingRequest(request)||request.status!=='pending'||request.sourceActorKey!==key)throw new Error('This standing request is invalid.');
  const receipt=(Array.isArray(room.standingReceipts)?room.standingReceipts:[]).find(r=>r?.id===request.id);if(receipt){if(receipt.sourceTokenId!==request.sourceTokenId||receipt.sourceActorKey!==key)throw new Error('The standing request ID was already used.');return {alreadyResolved:true,request:receipt};}
  const finishSource=()=>{if(sourceRef)tx.update(sourceRef,{[sourceKind==='characters'?'combat':'spellcasting']:play(actor,sourceKind),...(Array.isArray(actor.conditions)?{conditions:actor.conditions}:{}),...(sourceKind==='characters'&&actor.spellcasting?.conditions?{spellcasting:actor.spellcasting}:{}),...(sourceKind==='monsters'&&actor.combat?.conditions?{combat:actor.combat}:{}),revision:(Number(sourceSnap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});};
  const reject=reason=>{if(directRequest)throw new Error(reason);request.status='rejected';request.reason=reason;request.resolvedAtMillis=Date.now();assertScope(getCurrentScope,roomCode,userUid);finishSource();return {rejected:true,request};};
  const tokenRef=doc(db,'rooms',roomCode,'tokens',request.sourceTokenId),tokenSnap=await tx.get(tokenRef);if(!tokenSnap.exists()||tokenSnap.data().visibility==='dm')return reject('The public creature token is unavailable.');const token={...tokenSnap.data(),id:request.sourceTokenId};
  if(!directRequest&&(sourceKind!=='characters'||request.requesterUid!==actor.ownerUid||token.ownerUid!==actor.ownerUid))return reject('The requester does not own this character and token.');
  if(standingContextChanged(request,token,room))return reject('The turn, map or linked creature changed. Submit a new standing request.');if(token.spellForm&&actor.combat?.activeSpellForm?.id!==token.spellForm.id&&actor.spellcasting?.activeSpellForm?.id!==token.spellForm.id)return reject('The transformation changed. Submit a new standing request.');
  const effects=await readCombatEffects(tx,{db,doc,roomCode,token,areaSources,context:{worldTime:room.worldTime||0,initiative:room.initiativeState||{},spellTurns:room.spellTurns}}),available=getStandingAvailability({actor,token,effects,room});if(!available.available)return reject(available.reason);const prone=effects.filter(e=>e.type==='condition'&&(e.definitionId||e.id)==='prone'),ids=new Set(prone.map(e=>e.id));
  const tokenEntries=new Map([[token.id,{ref:tokenRef,value:token}]]),extraIds=new Set([...prone.map(e=>e.targetTokenId),...(key?aliasTokenIds:[])].filter(id=>id&&id!==token.id));if(extraIds.size>64)throw new Error('Too many linked tokens to stand together. Ask the DM to clean up duplicate tokens.');
  for(const id of extraIds){const ref=doc(db,'rooms',roomCode,'tokens',id),snap=await tx.get(ref);if(snap.exists()&&snap.data().visibility!=='dm'&&getStandingActorKey(snap.data())===key)tokenEntries.set(id,{ref,value:snap.data()});}
  const clear=value=>{if(Array.isArray(value.conditions))value.conditions=withoutProne(value.conditions);value.effectConditions={...(value.effectConditions||{})};for(const id of ids){delete value.effectConditions[id];if(value.spellHealingBlocks)delete value.spellHealingBlocks[id];}};
  if(key){if(Array.isArray(actor.conditions))actor.conditions=withoutProne(actor.conditions);for(const field of ['combat','spellcasting'])if(actor[field])clear(actor[field]);}
  for(const entry of tokenEntries.values())clear(entry.value);
  request.status='applied';request.cost=available.cost;request.resolvedAtMillis=Date.now();request.removedEffectIds=[...ids];request.message=available.cost==null?'Stood up outside tracked combat.':'Stood up using '+available.cost+' feet of movement.';
  if(directRequest&&state)state.standRequests=compactStandingRequests([...(Array.isArray(state.standRequests)?state.standRequests:[]),request]);
  assertScope(getCurrentScope,roomCode,userUid);finishSource();for(const entry of tokenEntries.values())tx.update(entry.ref,{...(Array.isArray(entry.value.conditions)?{conditions:entry.value.conditions}:{}),effectConditions:entry.value.effectConditions,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});for(const effect of prone)if(effect.id&&effect.definitionId)tx.delete(doc(db,'rooms',roomCode,'effects',effect.id));
  tx.update(roomRef,{...(available.movement?toRoomMovementFields(available.movement):{}),standingReceipts:[...(Array.isArray(room.standingReceipts)?room.standingReceipts:[]),request].slice(-64),updatedAt:serverTimestamp()});return {alreadyResolved:false,request};
 };
 return key?runActorTransaction({db,doc,runTransaction,roomCode,userUid,sourceKind,sourceActorId,getCurrentScope},operation):runTransaction(db,tx=>operation(tx));
}
