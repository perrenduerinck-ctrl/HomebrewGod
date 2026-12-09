import {validRepeatAttackState,repeatAttackEnding} from './spellRepeatAttacks.js';
import {readRepeatAttackMarkers,assertRepeatAttackMarkerState,advanceRepeatAttackMarker} from './spellRepeatAttackMarkers.js';
import {readRepeatAttackRequests,settleRepeatAttackRequest} from './spellRepeatAttackRequests.js';
import {nextRepeatAttackRoomRevision} from './spellRepeatAttackResults.js';
import {clearConcentrationForSpell} from '../combat/concentrationChecks.js';
import {runActorTransaction} from '../combat/actorTransaction.js';

const copy=structuredClone;
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const field=kind=>kind==='characters'?'combat':'spellcasting';
const reasons=['duration-ended','concentration-ended','effect-replaced-or-removed','caster-removed','dm-ended','proof-archived'];
function historyRows(room){
 const rows=room.spellRepeatAttackHistory??[];
 if(!Array.isArray(rows)||rows.length>64||rows.some(row=>!row||row.version!==1||Object.keys(row).some(key=>!['version','effectId','reason','note','byUid','worldTime','atMillis'].includes(key))||!id(row.effectId)||!id(row.byUid)||!reasons.includes(row.reason)||typeof row.note!=='string'||row.note.length>500||!Number.isFinite(row.worldTime)||!Number.isFinite(row.atMillis)))throw Error('The saved spell-weapon ending history needs DM review.');
 return rows;
}
function stateRows(state,key){
 const rows=state.spellRepeatAttacks??[];
 if(!Array.isArray(rows)||rows.length>16||rows.some(row=>!validRepeatAttackState(row)||row.sourceActorKey!==key)||new Set(rows.map(row=>row.id)).size!==rows.length)throw Error('The caster’s saved spell weapons need DM review before cleanup.');
 return rows;
}
// A fast recast can resolve before the connected cleanup observer runs. Its
// initial-result transaction must close old requests and record that ending too.
export function settleRepeatAttackReplacementHistory(room,nextMarkers,actorState,userUid){
 const before=readRepeatAttackMarkers(room),after=readRepeatAttackMarkers({spellRepeatAttackMarkers:nextMarkers});
 const replaced=before.filter(marker=>marker.status==='active'&&after.some(row=>row.id===marker.id&&row.status==='ended'));
 if(!replaced.length)return null;
 if(!id(userUid)||!Number.isFinite(room.worldTime))throw Error('Review the current DM and campaign time before replacing a weapon.');
 const ids=new Set(replaced.map(row=>row.id)),requests=readRepeatAttackRequests(actorState),history=historyRows(room);
 if(requests.some(row=>ids.has(row.effectId)&&row.status==='pending'))actorState.spellRepeatAttackRequests=requests.map(row=>ids.has(row.effectId)&&row.status==='pending'?settleRepeatAttackRequest(row,{status:'rejected',byUid:userUid,reason:'A new casting replaced this spell weapon.'}):row);
 const receipts=replaced.map(marker=>({version:1,effectId:marker.id,reason:'effect-replaced-or-removed',note:'A new casting replaced this spell weapon.',byUid:userUid,worldTime:room.worldTime,atMillis:Date.now()}));
 return [...history,...receipts].slice(-64);
}
export function repeatAttackCleanupCandidate(room,actors=[]){
 const rows=readRepeatAttackMarkers(room);
 for(const marker of rows.filter(row=>row.status==='active')){
  const source=actors.find(source=>source.kind+':'+source.id===marker.sourceActorKey),state=source?.value[field(source.kind)],weapons=state?.spellRepeatAttacks;
  if(Number.isFinite(room.worldTime)&&room.worldTime>=marker.expiresAtWorldTime)return {effectId:marker.id,expectedRevision:marker.revision,mode:'automatic'};
  if(!source||!Array.isArray(weapons)||weapons.some(row=>!validRepeatAttackState(row)))continue;
  const weapon=weapons.find(row=>row.id===marker.id);
  if(!weapon)return {effectId:marker.id,expectedRevision:marker.revision,mode:'automatic'};
  if(weapon.status==='active'&&Number.isFinite(room.worldTime)&&room.worldTime>=weapon.startedAtWorldTime&&repeatAttackEnding(weapon,state,{worldTime:room.worldTime})==='concentration-ended')return {effectId:marker.id,expectedRevision:marker.revision,mode:'automatic'};
 }
 // Keep recent receipts; prune only after a fresh transaction proves that no
 // launched attack or pending owner request still needs the older authority.
 const older=rows.filter(row=>row.status==='ended').slice(0,-16);
 for(const marker of older){
  const source=actors.find(source=>source.kind+':'+source.id===marker.sourceActorKey),state=source?.value[field(source.kind)];
  if(state&&((Array.isArray(state.spellOutcomes)&&state.spellOutcomes.some(row=>row?.status==='pending'&&marker.commands.some(command=>command.requestId===row.id)))||(Array.isArray(state.spellRepeatAttackRequests)&&state.spellRepeatAttackRequests.some(row=>row?.status==='pending'&&row.effectId===marker.id))))continue;
  return {effectId:marker.id,expectedRevision:marker.revision,mode:'prune'};
 }
 return null;
}

// DM room authority, exact caster state, request closure, concentration and
// retained result proofs commit together. No map switch, slot, HP or action is
// needed to end an effect. Already launched attacks are deliberately retained.
export async function endRepeatSpellAttack(d){
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,effectId,expectedRevision,mode='automatic'}=d;
 const note=typeof d.reason==='string'?d.reason.trim():'';
 if(!id(effectId)||!id(roomCode)||!id(userUid)||!Number.isSafeInteger(expectedRevision)||expectedRevision<0||!['automatic','end','prune'].includes(mode)||note.length>500||mode==='end'&&!note)throw Error('Choose a current spell weapon and record why it is ending.');
 const scope=()=>{const current=d.getCurrentScope?.()||d;if(current.roomCode!==roomCode||current.userUid!==userUid)throw Error('The room or account changed before ending this weapon.');};
 return runActorTransaction({...d},async(tx,capture)=>{
  scope();const roomRef=doc(db,'rooms',roomCode),roomSnap=await tx.get(roomRef);
  if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw Error('Only the current room DM can end or clean up a spell weapon.');
  const room=roomSnap.data(),markers=readRepeatAttackMarkers(room),history=historyRows(room),marker=markers.find(row=>row.id===effectId);
  if(!marker)return {alreadyEnded:true,archived:true};
  if(mode!=='prune'&&marker.status==='ended')return {alreadyEnded:true};
  if(marker.revision!==expectedRevision)throw Error('This weapon moved or changed. Refresh before ending it.');
  if(!Number.isFinite(room.worldTime)||room.worldTime<marker.startedAtWorldTime)throw Error('Review the current campaign time before ending this weapon.');
  const split=marker.sourceActorKey.indexOf(':'),kind=marker.sourceActorKey.slice(0,split),actorId=marker.sourceActorKey.slice(split+1),sourceRef=doc(db,'rooms',roomCode,kind,actorId),sourceSnap=await tx.get(sourceRef),actor=sourceSnap.exists()?copy(sourceSnap.data()):null,state=actor?.[field(kind)]||{};
  if(actor)capture(sourceSnap,{sourceKind:kind,sourceActorId:actorId});
  const weapons=stateRows(state,marker.sourceActorKey),weapon=weapons.find(row=>row.id===marker.id),requests=kind==='characters'?readRepeatAttackRequests(state):[];
  let reason='',nextMarkers,writeActor=false;
  if(mode==='prune'){
   if(marker.status!=='ended'||!markers.filter(row=>row.status==='ended').slice(0,-16).some(row=>row.id===marker.id))return {alreadyEnded:true,retained:true};
   const outcomes=state.spellOutcomes??[];
   if(!Array.isArray(outcomes)||outcomes.length>24||outcomes.some(row=>!row||!id(row.id)||!['pending','applied','dismissed'].includes(row.status)))throw Error('Review the saved result queue before archiving weapon proofs.');
   if(outcomes.some(row=>row.status==='pending'&&marker.commands.some(command=>command.requestId===row.id))||requests.some(row=>row.effectId===marker.id&&row.status==='pending'))return {alreadyEnded:true,retained:true};
   reason='proof-archived';nextMarkers=markers.filter(row=>row.id!==marker.id);
  }else{
   if(weapon){
    await assertRepeatAttackMarkerState(room,weapon);
    reason=mode==='end'?'dm-ended':repeatAttackEnding(weapon,state,{worldTime:room.worldTime});
    if(!reason)return {waiting:true};
    if(!['duration-ended','concentration-ended','dm-ended'].includes(reason))throw Error('Review this weapon state before ending it.');
    const ended={...copy(weapon),status:'ended',revision:weapon.revision+1};
    nextMarkers=await advanceRepeatAttackMarker(room,weapon,ended);
    state.spellRepeatAttacks=weapons.map(row=>row.id===weapon.id?ended:row);
    if(weapon.concentration)clearConcentrationForSpell(state,weapon.concentration.spellId,weapon.concentration.startedAtMillis);
    writeActor=true;
   }else{
    reason=actor?'effect-replaced-or-removed':'caster-removed';
    nextMarkers=markers.map(row=>row.id===marker.id?{...copy(row),status:'ended',revision:row.revision+1}:copy(row));
   }
   if(kind==='characters'&&requests.some(row=>row.effectId===marker.id&&row.status==='pending')){
    state.spellRepeatAttackRequests=requests.map(row=>row.effectId===marker.id&&row.status==='pending'?settleRepeatAttackRequest(row,{status:'rejected',byUid:userUid,reason:'The spell weapon ended: '+reason+'.'}):row);
    writeActor=true;
   }
  }
  readRepeatAttackMarkers({spellRepeatAttackMarkers:nextMarkers});
  const receipt={version:1,effectId:marker.id,reason,note,byUid:userUid,worldTime:room.worldTime,atMillis:Date.now()};
  scope();
  if(actor&&writeActor){const revision=actor.revision??0;if(!Number.isSafeInteger(revision)||revision<0||revision>=Number.MAX_SAFE_INTEGER)throw Error('Review the caster revision before ending this weapon.');tx.update(sourceRef,{[field(kind)]:state,revision:revision+1,updatedAtMillis:receipt.atMillis,updatedAt:serverTimestamp()});}
  tx.update(roomRef,{spellRepeatAttackRevision:nextRepeatAttackRoomRevision(room),spellRepeatAttackMarkers:nextMarkers,spellRepeatAttackHistory:[...history.slice(-63),receipt],updatedAt:serverTimestamp()});
  return {alreadyEnded:false,receipt};
 });
}
