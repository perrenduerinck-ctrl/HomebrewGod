import {assertWeaponHitReceipt} from './weaponHitDamage.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {readRepeatAttackActors} from '../spells/spellRepeatAttackSource.js';
import {assertRepeatAttackUseReceipt,saveRepeatAttackRollReceipt} from '../spells/spellRepeatAttackMarkers.js';
import {assertCastInterruptionReleased,castInterruptionRows} from './castInterruptions.js';
import {getSpellRequestWardTag} from '../spells/spellBehaviorPresets.js';
import {runActorTransaction} from './actorTransaction.js';
import {isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {captureReactionWindow,validReactionWindow,addReactionWindow,reactionWindows,reactionActorKey,reactionOwnerKey,reactionContextChanged,recalculateReactionAttack,reactionEventSignature,compactReactionChoices,validReactionChoice} from './reactionWindows.js';
const state=(a,k)=>k==='characters'?(a.combat||={}):(a.spellcasting||={});
const sourceKey=w=>w.sourceKind+':'+w.sourceActorId;
const parts=key=>{const i=key.indexOf(':');return {kind:key.slice(0,i),id:key.slice(i+1)};};
const checkScope=(d)=>{const now=d.getCurrentScope?.()||{roomCode:d.roomCode,userUid:d.userUid};if(now.roomCode!==d.roomCode||now.userUid!==d.userUid)throw new Error('The room or account changed.');};
export async function readReactionEvent(tx,d,room,window) {
  if(!validReactionWindow(window))throw new Error('This reaction window needs DM review.');
  const ref=d.doc(d.db,'rooms',d.roomCode,window.sourceKind,window.sourceActorId),snap=await tx.get(ref);
  if(!snap.exists())throw new Error('The attacking creature no longer exists.');
  const actor=cloneFirestoreData(snap.data()),request=state(actor,window.sourceKind).spellOutcomes?.find(r=>r.id===window.requestId);
  if(!request||!isSpellOutcomeRequest(request))throw new Error('The recorded attack is unavailable.');
  await assertRepeatAttackUseReceipt(room,request,{sourceActorKey:window.sourceKind+':'+window.sourceActorId});
  assertWeaponHitReceipt(room,request,{sourceActorKey:window.sourceKind+':'+window.sourceActorId});
  const read=async id=>{const ref=d.doc(d.db,'rooms',d.roomCode,'tokens',id),s=await tx.get(ref);return s.exists()?{...s.data(),id}:null;};
  const from=await read(window.sourceTokenId),to=await read(window.targetTokenId);
  if(request.repeatAction&&from&&to){const actors=new Map([[window.sourceKind+':'+window.sourceActorId,{ref,value:actor,kind:window.sourceKind,id:window.sourceActorId}]]);await readRepeatAttackActors(tx,{...d,token:from,actors});await readRepeatAttackActors(tx,{...d,token:to,actors});}
  return {ref,snap,actor,request,from,to,changed:!from||!to||reactionContextChanged(window,room,from,to,request)};
}
export async function openAttackReactionWindow(d) {
  const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceKind,sourceActorId,requestId,unitId}=d;
  if(!['characters','monsters'].includes(sourceKind))throw new Error('Choose a saved attacker.');
  const windowId=d.windowId||globalThis.crypto.randomUUID();
  return runActorTransaction({...d},async(tx,capture)=>{
    checkScope(d);const roomRef=doc(db,'rooms',roomCode),roomSnap=await tx.get(roomRef);
    if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw new Error('Only the current room DM can open a reaction window.');
    const room=roomSnap.data(),sourceSnap=await tx.get(doc(db,'rooms',roomCode,sourceKind,sourceActorId));capture(sourceSnap);
    const request=sourceSnap.exists()?state(sourceSnap.data(),sourceKind).spellOutcomes?.find(r=>r.id===requestId):null;
    if(!request||request.status!=='pending'||!isSpellOutcomeRequest(request))throw new Error('The attack is no longer awaiting a result.');
  await assertRepeatAttackUseReceipt(room,request,{sourceActorKey:sourceKind+':'+sourceActorId});
  assertWeaponHitReceipt(room,request,{sourceActorKey:sourceKind+':'+sourceActorId});
  assertCastInterruptionReleased(castInterruptionRows(room),sourceKind,sourceActorId,request);
    const unit=!request.attack&&getSpellRequestWardTag(request)?request.targets.find(t=>t.tokenId===unitId):request.units.length?request.units.find(u=>u.id===unitId):request.targets.find(t=>t.tokenId===unitId),targetId=unit?.targetId||unit?.tokenId;
    if(!targetId)throw new Error('Choose an attack target.');
    const fromSnap=await tx.get(doc(db,'rooms',roomCode,'tokens',request.sourceTokenId)),toSnap=await tx.get(doc(db,'rooms',roomCode,'tokens',targetId));
    if(!fromSnap.exists()||!toSnap.exists())throw new Error('The public attack tokens are unavailable.');
    const sourceToken={...fromSnap.data(),id:request.sourceTokenId},targetToken={...toSnap.data(),id:targetId},captured=request.targets.find(t=>t.tokenId===targetId);
    if(!request.repeatAction&&(String(sourceToken.sceneId||'')!==String(targetToken.sceneId||'')||String(sourceToken.floorId||'')!==String(targetToken.floorId||'')||String(sourceToken.sceneId||'')!==request.sceneId||String(sourceToken.floorId||'')!==request.floorId)||String(targetToken.sceneId||'')!==captured.sceneId||String(targetToken.floorId||'')!==captured.floorId||reactionActorKey(targetToken)!==(captured.characterId?'characters:'+captured.characterId:captured.monsterId?'monsters:'+captured.monsterId:'')||request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId)throw new Error('The attack map or linked target changed.');
    if(request.repeatAction){const actors=new Map([[sourceKind+':'+sourceActorId,{value:sourceSnap.data(),kind:sourceKind,id:sourceActorId}]]);await readRepeatAttackActors(tx,{...d,token:sourceToken,actors});await readRepeatAttackActors(tx,{...d,token:targetToken,actors});}
    const window=captureReactionWindow({id:windowId,room,sourceKind,sourceActorId,request,unitId,sourceToken,targetToken}),result=addReactionWindow(room,window);
    if(!result.alreadyOpen){checkScope(d);tx.update(roomRef,{reactionWindows:result.rows,updatedAt:serverTimestamp()});}
    return result;
  });
}
export async function submitReactionChoice(d) {
  const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,windowId,decision='pass',message=''}=d,id=d.choiceId||globalThis.crypto.randomUUID();
  if(!['pass','request','cast-defense'].includes(decision)||typeof message!=='string'||message.length>500||decision==='request'&&!message.trim())throw new Error('Choose a pass or describe the requested reaction.');
  return runTransaction(db,async tx=>{
    checkScope(d);const roomSnap=await tx.get(doc(db,'rooms',roomCode)),room=roomSnap.data(),window=reactionWindows(room).find(w=>w?.id===windowId);
    if(!roomSnap.exists()||!validReactionWindow(window)||window.status!=='open')throw new Error('This reaction window is no longer open.');
    const p=parts(window.targetActorKey);if(p.kind!=='characters'||!p.id)throw new Error('Ask the DM to resolve this creature reaction.');
    const ref=doc(db,'rooms',roomCode,'characters',p.id),snap=await tx.get(ref),token=await tx.get(doc(db,'rooms',roomCode,'tokens',window.targetTokenId));
    if(!snap.exists()||!token.exists()||snap.data().ownerUid!==userUid||token.data().ownerUid!==userUid||token.data().visibility==='dm'||reactionOwnerKey(token.data())!==window.targetActorKey)throw new Error('You do not own this reacting character and public token.');
    const actor=cloneFirestoreData(snap.data()),rows=(Array.isArray(actor.combat?.reactionChoices)?actor.combat.reactionChoices:[]).map(r=>r?.status==='pending'&&!reactionWindows(room).some(w=>w.id===r.windowId&&w.status==='open')?{...r,status:'expired',resolvedAtMillis:Date.now()}:r),prior=rows.find(r=>r?.id===id||r?.windowId===windowId&&r.status==='pending');
    if(prior)return {choice:prior,alreadySubmitted:true};if(rows.filter(r=>r?.status==='pending').length>=8)throw new Error('Resolve or cancel another pending reaction first.');
    const choice={schemaVersion:1,id,windowId,decision,message:message.trim(),status:'pending',requesterUid:userUid,targetActorKey:window.targetActorKey,targetTokenId:window.targetTokenId,...(decision==='cast-defense'?{optionKey:d.optionKey}:{}),createdAtMillis:Date.now()};
    if(!validReactionChoice(choice))throw new Error('This reaction choice is invalid.');actor.combat||={};actor.combat.reactionChoices=compactReactionChoices([...rows,choice]);checkScope(d);tx.update(ref,{combat:actor.combat,revision:(Number(snap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});return {choice,alreadySubmitted:false};
  });
}
export async function cancelReactionChoice(d) {
  const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceActorId,choiceId}=d;
  return runTransaction(db,async tx=>{checkScope(d);const ref=doc(db,'rooms',roomCode,'characters',sourceActorId),snap=await tx.get(ref);if(!snap.exists()||snap.data().ownerUid!==userUid)throw new Error('You cannot cancel this reaction request.');const actor=cloneFirestoreData(snap.data()),choice=(Array.isArray(actor.combat?.reactionChoices)?actor.combat.reactionChoices:[]).find(r=>r?.id===choiceId);if(!choice||choice.status!=='pending')return {alreadyResolved:true};choice.status='cancelled';choice.resolvedAtMillis=Date.now();checkScope(d);tx.update(ref,{combat:actor.combat,revision:(Number(snap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});return {cancelled:true};});
}
export async function resolveReactionWindow(d) {
  const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,windowId,decision='pass',reason='',adjustment=null,choiceId=''}=d;
  if(!['pass','manual','cancel'].includes(decision))throw new Error('Choose a supported reaction resolution.');
  if(decision!=='pass'&&(typeof reason!=='string'||!reason.trim()||reason.length>500))throw new Error('Record a short reason for this reaction resolution.');
  return runTransaction(db,async tx=>{
    checkScope(d);const roomRef=doc(db,'rooms',roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw new Error('Only the current room DM can resolve reactions.');
    const room=cloneFirestoreData(roomSnap.data()),window=reactionWindows(room).find(w=>w?.id===windowId);if(!window||!validReactionWindow(window))throw new Error('This reaction window is unavailable.');if(window.status!=='open')return {alreadyResolved:true,window};
    const event=await readReactionEvent(tx,d,room,window),p=parts(window.targetActorKey);let responder=null,choice=null;
    if(choiceId&&decision!=='cancel'){if(p.kind!=='characters'||!p.id)throw new Error('This reaction request has no owned character.');const ref=doc(db,'rooms',roomCode,'characters',p.id),snap=sourceKey(window)===window.targetActorKey?event.snap:await tx.get(ref);if(!snap.exists())throw new Error('The reacting character no longer exists.');responder={ref,snap,actor:sourceKey(window)===window.targetActorKey?event.actor:cloneFirestoreData(snap.data())};choice=(Array.isArray(responder.actor.combat?.reactionChoices)?responder.actor.combat.reactionChoices:[]).find(r=>r?.id===choiceId);if(!choice||choice.status!=='pending')return {alreadyResolved:true,window};if(!validReactionChoice(choice))throw new Error('This saved reaction choice needs DM review.');if(choice.windowId!==window.id||choice.targetActorKey!==window.targetActorKey||choice.requesterUid!==responder.actor.ownerUid||choice.requesterUid!==event.to?.ownerUid||choice.targetTokenId!==window.targetTokenId)throw new Error('The reaction requester no longer owns this character and token.');if(decision==='pass'&&choice.decision!=='pass')throw new Error('The requested reaction needs an explicit DM resolution.');}
    const expired=event.changed;window.status=expired?'expired':decision==='cancel'?'cancelled':'closed';window.resolution={decision:expired?'expired':decision,reason:expired?'The turn, map, linked creature or recorded attack changed.':reason.trim()||'Reaction passed.',resolvedByUid:userUid,resolvedAtMillis:Date.now(),...(choice?{choiceId:choice.id,requestedByUid:choice.requesterUid,message:choice.message}: {})};
    if(!expired&&decision==='manual'&&window.trigger==='ward'){if(adjustment?.wardNegated!==true)throw new Error('Confirm that the projectile ward negated this creature’s darts.');window.resolution.wardTag=getSpellRequestWardTag(event.request);window.resolution.spellName='DM-recorded projectile ward';}
    if(!expired&&decision==='manual'&&window.trigger!=='ward'){event.request.attackRolls[window.unitId]=recalculateReactionAttack(event.request.attackRolls[window.unitId],{...adjustment,reason});window.resolution.originalRollSignature=window.rollSignature;}
    if(!expired&&window.status==='closed')window.finalRollSignature=reactionEventSignature(event.request,window.unitId,window.trigger,window.targetTokenId);
    if(choice){choice.status=expired?'expired':'resolved';choice.resolvedAtMillis=Date.now();choice.resolution=window.resolution;}
    const repeatMarkers=!expired&&decision==='manual'?await saveRepeatAttackRollReceipt(room,event.request):null;
    checkScope(d);if(!expired&&decision==='manual'||responder&&responder.actor===event.actor)tx.update(event.ref,{[window.sourceKind==='characters'?'combat':'spellcasting']:state(event.actor,window.sourceKind),revision:(Number(event.snap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
    if(responder&&responder.actor!==event.actor)tx.update(responder.ref,{combat:responder.actor.combat,revision:(Number(responder.snap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
    tx.update(roomRef,{reactionWindows:room.reactionWindows,...(repeatMarkers?{spellRepeatAttackMarkers:repeatMarkers}:{}),updatedAt:serverTimestamp()});return {alreadyResolved:false,window};
  });
}
