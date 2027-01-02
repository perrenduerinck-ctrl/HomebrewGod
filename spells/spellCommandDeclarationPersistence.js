import {cloneFirestoreData as copy} from '../shared/firestoreData.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {snapshotCommandDeclaration,commandDeclarationSignature,commandDeclarationHash,captureCommandDeclaration,commandDeclarationEffectId,assertCommandDeclarationEffect} from './spellCommandDeclaration.js';
import {assertCastInterruptionReleased,castInterruptionRows,finishCastInterruption} from '../combat/castInterruptions.js';
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const stateFor=(actor,kind)=>kind==='characters'?(actor.combat||={}):(actor.spellcasting||={});
const indexes=value=>{if(value===undefined)return{};if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Review the original Command effect index.');return{...value};};
export function commandDecisionHistory(rows,event){if(rows!==undefined&&(!Array.isArray(rows)||rows.length>64))throw Error('Review the retained Command decision history.');const next=[...(rows||[]).slice(-63),event];if(new TextEncoder().encode(JSON.stringify(next)).length>200000)throw Error('Archive the retained Command decision history before recording another result.');return next;}

// Character documents are editable proposals. This DM transaction establishes
// the authoritative declaration in ordinary DM-owned Effects plus a bounded
// audit receipt. Later execution must read that capture, never the proposal.
export async function approveCommandDeclaration(d){
 if(d.dismiss!==undefined&&typeof d.dismiss!=='boolean')throw Error('Choose whether to confirm or dismiss the original Command.');
 if(d.commandId!==undefined&&!id(d.commandId))throw Error('Use a bounded Command decision identity.');
 if(!['characters','monsters'].includes(d.sourceKind)||!id(d.sourceActorId)||!id(d.requestId)||d.reviewedRules!==true||typeof d.note!=='string'||!d.note.trim()||d.note.length>1000)throw Error('Confirm the original Command word, actual resource/Action and recipients with a bounded DM note.');
 const assertScope=()=>{const current=d.getCurrentScope?.()||d;if(current.roomCode!==d.roomCode||current.userUid!==d.userUid)throw Error('The room or account changed. No Command was confirmed.');};assertScope();const now=Date.now(),sourceKey=d.sourceKind+':'+d.sourceActorId,expectedHash=await commandDeclarationHash(d.expectedDeclaration);
 const attempt=()=>d.runTransaction(d.db,async tx=>{
  assertScope();const roomRef=d.doc(d.db,'rooms',d.roomCode),sourceRef=d.doc(d.db,'rooms',d.roomCode,d.sourceKind,d.sourceActorId),[roomSnap,sourceSnap]=await Promise.all([tx.get(roomRef),tx.get(sourceRef)]),room=roomSnap.exists()?roomSnap.data():null;
  if(!room||room.dmUid!==d.userUid)throw Error('Only the current room DM can confirm the original Command.');
  const history=room.commandEvents;if(history!==undefined&&(!Array.isArray(history)||history.length>64))throw Error('Review the retained Command decision history.');
  const earlier=history?.find(row=>row.version===1&&['declaration','dismissal'].includes(row.kind)&&row.sourceActorKey===sourceKey&&row.castId===d.requestId);if(earlier){if(earlier.declarationHash!==expectedHash||(earlier.kind==='dismissal')!==(d.dismiss===true))throw Error('This cast already has a different DM-confirmed declaration. Use its original world record.');if(!Array.isArray(earlier.effectIds)||earlier.kind==='declaration'&&!earlier.effectIds.length||earlier.effectIds.length>9||!earlier.effectIds.every(id))throw Error('Review the original Command confirmation receipt.');return{alreadyApproved:true,dismissed:earlier.kind==='dismissal',effectIds:copy(earlier.effectIds),receipt:copy(earlier)};}
  if(!sourceSnap.exists())throw Error('The original Command caster no longer exists.');const source=copy(sourceSnap.data()),sourceState=stateFor(source,d.sourceKind),request=sourceState.spellOutcomes?.find(row=>row.id===d.requestId),approved=snapshotCommandDeclaration(request);
  if(approved.sourceActorKey!==sourceKey||commandDeclarationSignature(approved)!==d.expectedDeclaration||source.visibility==='dm'||sourceState.activeSpellForm)throw Error('The proposed Command changed. Review the actual original word, resource and recipients again.');
  if(!Number.isFinite(room.worldTime)||room.worldTime<approved.castingContext.worldTime)throw Error('Review campaign time before confirming the original Command.');
  if(d.dismiss!==true)assertCastInterruptionReleased(castInterruptionRows(room),d.sourceKind,d.sourceActorId,request);
  const closed=finishCastInterruption(room,d.sourceKind,d.sourceActorId,request,{dismiss:d.dismiss===true});
  if(d.dismiss===true){
   const receipt={version:1,kind:'dismissal',declarationHash:expectedHash,id:d.commandId||crypto.randomUUID(),sourceActorKey:sourceKey,castId:approved.id,word:approved.command.choice.word,command:approved.command.choice.command,resourceSelection:copy(approved.command.resourceSelection),saveDc:approved.save.dc,targetTokenIds:approved.targets.map(row=>row.tokenId),effectIds:[],note:d.note.trim(),worldTime:room.worldTime,byUid:d.userUid,atMillis:now};
   const nextHistory=commandDecisionHistory(history,receipt);request.status='dismissed';request.resolvedAtMillis=now;request.commandDismissalId=receipt.id;if(closed.receipt)request.interruption=closed.receipt;assertScope();
   tx.update(sourceRef,{[d.sourceKind==='characters'?'combat':'spellcasting']:sourceState,revision:(Number(source.revision)||0)+1,updatedAt:d.serverTimestamp()});tx.update(roomRef,{commandEvents:nextHistory,...(closed.receipt?{castInterruptions:closed.rows}:{})});return{alreadyApproved:false,dismissed:true,effectIds:[],receipt};
  }
  const actors=new Map([[sourceKey,{kind:d.sourceKind,id:d.sourceActorId,ref:sourceRef,value:source,source:true}]]),tokens=new Map(),effects=[];
  for(const recipient of approved.command.recipientTurns){
   const tokenRef=d.doc(d.db,'rooms',d.roomCode,'tokens',recipient.tokenId),snap=await tx.get(tokenRef),token=snap.exists()?{...copy(snap.data()),id:recipient.tokenId}:null;
   if(!token||token.visibility==='dm'||token.spellForm||token.guidedCompanion||token.type==='object'||token.sourceType==='object'||token.linkedObjectId||conditionActorKey(token)!==recipient.actorKey)throw Error('Review the actual public Command recipient and current body.');
   let actor=actors.get(recipient.actorKey);if(!actor){const at=recipient.actorKey.indexOf(':'),kind=recipient.actorKey.slice(0,at),actorId=recipient.actorKey.slice(at+1),ref=d.doc(d.db,'rooms',d.roomCode,kind,actorId),row=await tx.get(ref);if(!row.exists())throw Error('The original Command recipient no longer exists.');actor={kind,id:actorId,ref,value:copy(row.data()),source:false};actors.set(recipient.actorKey,actor);}
   if(actor.value.visibility==='dm'||stateFor(actor.value,actor.kind).activeSpellForm)throw Error('Review the original public Command recipient and current body.');
   const effectId=await commandDeclarationEffectId(d.roomCode,approved,recipient),ref=d.doc(d.db,'rooms',d.roomCode,'effects',effectId),old=await tx.get(ref);if(old.exists()){assertCommandDeclarationEffect(normalizeEffectInstance({...old.data(),id:effectId}));throw Error('Retain the original Command effect and review its existing confirmation instead of replacing it.');}
   const declaration=captureCommandDeclaration(approved,recipient),effect=normalizeEffectInstance({id:effectId,definitionId:'spell-command-control',name:approved.spellName,type:'debuff',roomCode:d.roomCode,sourceId:approved.sourceTokenId,targetTokenId:recipient.tokenId,targetCharacterId:recipient.actorKey.startsWith('characters:')?recipient.actorKey.slice(11):'',createdByUid:d.userUid,createdAtMillis:now,description:'DM-confirmed word: '+approved.command.choice.word+'. Awaiting this original recipient’s eligibility and Wisdom save; no immediate movement, Prone or action restriction has been applied.',duration:{mode:'until-removed'},modifiers:[],tags:['spell','command','pending-save'],spell:{id:approved.spellId,castId:approved.id,sourceActorKey:sourceKey,targetActorKey:recipient.actorKey,commandDeclaration:declaration,commandState:'awaiting-save'}});assertCommandDeclarationEffect(effect);effects.push({ref,effect});
   const state=stateFor(actor.value,actor.kind);state.effectConditions=indexes(state.effectConditions);state.effectConditions[effectId]='spell-command';actor.dirty=true;token.effectConditions=indexes(token.effectConditions);token.effectConditions[effectId]='spell-command';tokens.set(recipient.tokenId,{ref:tokenRef,value:token});
  }
  const receipt={version:1,kind:'declaration',declarationHash:expectedHash,id:d.commandId||crypto.randomUUID(),sourceActorKey:sourceKey,castId:approved.id,word:approved.command.choice.word,command:approved.command.choice.command,resourceSelection:copy(approved.command.resourceSelection),saveDc:approved.save.dc,targetTokenIds:approved.targets.map(row=>row.tokenId),effectIds:effects.map(row=>row.effect.id),note:d.note.trim(),worldTime:room.worldTime,byUid:d.userUid,atMillis:now};
  const nextHistory=commandDecisionHistory(history,receipt);request.status='applied';request.appliedAtMillis=now;request.commandApprovalId=receipt.id;if(closed.receipt)request.interruption=closed.receipt;actors.get(sourceKey).dirty=true;assertScope();
  for(const {ref,effect}of effects)tx.set(ref,{...serializeEffectInstance(effect),updatedAt:d.serverTimestamp()});
  for(const actor of actors.values())if(actor.dirty)tx.update(actor.ref,{[actor.kind==='characters'?'combat':'spellcasting']:stateFor(actor.value,actor.kind),revision:(Number(actor.value.revision)||0)+1,updatedAt:d.serverTimestamp()});
  for(const {ref,value}of tokens.values())tx.update(ref,{effectConditions:value.effectConditions,updatedAt:d.serverTimestamp()});
  tx.update(roomRef,{commandEvents:nextHistory,...(closed.receipt?{castInterruptions:closed.rows}:{})});return{alreadyApproved:false,effectIds:receipt.effectIds,receipt};
 });
 try{return await attempt();}catch(error){
  // A competing commit can satisfy a revision before the service reports its
  // conflict. Recover only a matching, already committed DM receipt.
  if(!['permission-denied','aborted','failed-precondition'].some(code=>String(error.code||'').endsWith(code)))throw error;
  return d.runTransaction(d.db,async tx=>{assertScope();const snap=await tx.get(d.doc(d.db,'rooms',d.roomCode)),room=snap.exists()?snap.data():null;if(!room||room.dmUid!==d.userUid)throw error;const receipt=Array.isArray(room.commandEvents)?room.commandEvents.find(row=>row.version===1&&['declaration','dismissal'].includes(row.kind)&&row.sourceActorKey===sourceKey&&row.castId===d.requestId&&row.declarationHash===expectedHash&&(row.kind==='dismissal')===(d.dismiss===true)):null;if(!receipt||!Array.isArray(receipt.effectIds)||receipt.kind==='declaration'&&!receipt.effectIds.length||receipt.effectIds.length>9||!receipt.effectIds.every(id))throw error;return{alreadyApproved:true,dismissed:receipt.kind==='dismissal',effectIds:copy(receipt.effectIds),receipt:copy(receipt)};});
 }
}
