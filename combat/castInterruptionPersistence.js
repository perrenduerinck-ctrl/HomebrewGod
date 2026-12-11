import {cloneFirestoreData} from '../shared/firestoreData.js';
import {settleInitialRepeatAttack,nextRepeatAttackRoomRevision} from '../spells/spellRepeatAttackResults.js';
import {stopGuidedSpellCast,decideGuidedSpellCast} from '../spells/guidedSpellCasts.js';
import {prepareCounterspellResponses} from './counterspellResponses.js';
import {collectInterruptionParticipants} from './castInterruptionParticipants.js';
import {clearConcentrationForSpell} from './concentrationChecks.js';
import { runActorTransaction } from './actorTransaction.js';
import { isSpellOutcomeRequest } from '../spells/spellOutcomes.js';
import { createCastInterruption, validCastInterruption, castInterruptionSignature, castInterruptionRows,
  activeCastFrame, createCounterspellCheck, resolveCastFrame, dismissCastInterruption, adjudicateCastInterruption } from './castInterruptions.js';
const state = (actor, kind) => kind === 'characters' ? (actor.combat ||= {}) : (actor.spellcasting ||= {});
const copy = cloneFirestoreData;
const scope = d => {
  const current = d.getCurrentScope?.() || d;
  if (current.roomCode !== d.roomCode || current.userUid !== d.userUid) throw new Error('The room or account changed.');
};
const sourceKey = token => token.linkedCharacterId ? 'characters:' + token.linkedCharacterId :
  token.linkedMonsterId || token.linkedMonster?.id ? 'monsters:' + (token.linkedMonsterId || token.linkedMonster.id) : '';
export { castInterruptionRows } from './castInterruptions.js';
export function currentCastInterruptionContext(room) {
  const initiative = room.initiativeState || {};
  return { mapId: String(room.currentMap?.id || room.currentMapId || ''), combatSerial: Number(room.spellTurns?.combatSerial) || 0,
    turnCounter: Number(initiative.turnCounter) || 0, combatActive: initiative.combatActive === true,
    currentCombatantId: String(initiative.currentCombatantId || '') };
}
export function assertCastInterruptionCapacity(rows) {
  if (rows.length > 64 || rows.filter(row => row.status === 'open').length > 24 ||
      new TextEncoder().encode(JSON.stringify(rows)).length > 350000) {
    throw new Error('Settle or archive completed spell interruptions before opening another. Pending events were retained.');
  }
}
export async function readCastInterruptionEvent(tx, d, captureRevision = () => {}) {
  scope(d);
  if (!['characters', 'monsters'].includes(d.sourceKind) || !d.sourceActorId || !d.requestId) throw new Error('Choose a saved spell cast.');
  const roomRef = d.doc(d.db, 'rooms', d.roomCode), sourceRef = d.doc(d.db, 'rooms', d.roomCode, d.sourceKind, d.sourceActorId);
  const [roomSnap, sourceSnap] = await Promise.all([tx.get(roomRef), tx.get(sourceRef)]);
  if (!roomSnap.exists() || roomSnap.data().dmUid !== d.userUid) throw new Error('Only the current room DM can settle spell interruptions.');
  if (!sourceSnap.exists()) throw new Error('The casting creature no longer exists.');
  captureRevision(sourceSnap);
  const room = copy(roomSnap.data()), actor = copy(sourceSnap.data()), actorState = state(actor, d.sourceKind);
  const request = actorState.spellOutcomes?.find(row => row.id === d.requestId);
  if (!request || !isSpellOutcomeRequest(request) || request.kind==='guided'&&request.sourceActorKey!==d.sourceKind+':'+d.sourceActorId) throw new Error('The saved spell cast is unavailable.');
  const rows = copy(castInterruptionRows(room));
  const stack = rows.find(row => row.sourceKind === d.sourceKind && row.sourceActorId === d.sourceActorId && row.requestId === d.requestId);
  if (stack && (!validCastInterruption(stack) || d.stackId && stack.id !== d.stackId)) throw new Error('This saved interruption needs DM review.');
  return { roomRef, roomSnap, room, sourceRef, sourceSnap, actor, actorState, request, rows, stack };
}
export async function assertCastInterruptionContext(tx, d, event) {
  const { stack, room, request } = event;
  if (request.status !== 'pending' || stack.signature !== castInterruptionSignature(request)) throw new Error('The original spell changed or has already resolved.');
  const now = currentCastInterruptionContext(room);
  if (Object.entries(now).some(([key, value]) => stack.context[key] !== value)) throw new Error('The map or turn changed. Record a DM resolution before resuming this interruption.');
  const tokenSnap = await tx.get(d.doc(d.db, 'rooms', d.roomCode, 'tokens', request.sourceTokenId));
  const token = tokenSnap.data();
  if (!tokenSnap.exists() || token.visibility === 'dm' || sourceKey(token) !== d.sourceKind + ':' + d.sourceActorId ||
      String(token.sceneId || '') !== stack.context.sceneId || String(token.floorId || '') !== stack.context.floorId) {
    throw new Error('The casting token, linked creature or floor changed. No reaction resource was spent.');
  }
  return { ...token, id: request.sourceTokenId };
}
export function writeCastInterruption(tx, d, event, stack, sourcePatch = {}) {
  const index = event.rows.findIndex(row => row.id === stack.id);
  if (index >= 0) event.rows[index] = stack; else event.rows.push(stack);
  assertCastInterruptionCapacity(event.rows);
  event.request.interruption = { id: stack.id, status: stack.status, rules: stack.rules,
    ...(stack.status === 'open' ? {} : { frames: copy(stack.frames), context: copy(stack.context), ...(stack.manualResolution?{manualResolution:copy(stack.manualResolution)}:{}) }) };
  if (['countered', 'dismissed'].includes(stack.status)) {
    if(event.request.repeatAttack){event.request.repeatAttackResult=settleInitialRepeatAttack(event.actorState,event.request,{status:'dismissed',worldTime:event.room?.worldTime,byUid:d.userUid});tx.update(event.roomRef,{spellRepeatAttackRevision:nextRepeatAttackRoomRevision(event.room),updatedAt:d.serverTimestamp()});}
    if (event.request.concentration) clearConcentrationForSpell(event.actorState, event.request.spellId, event.request.concentrationStartedAtMillis);
    if(event.request.kind==='guided'){
      const decision={commandId:stack.id,byUid:d.userUid,summary:stack.status==='countered'?'The spell was countered before its effects resolved.':'The DM cancelled this cast.',atMillis:Date.now()};
      const result=stack.status==='countered'?stopGuidedSpellCast(event.request,{...decision,outcome:'countered'}):decideGuidedSpellCast(event.request,{...decision,outcome:'cancelled'});
      Object.assign(event.request,result.record);
    }else{event.request.status = 'dismissed'; event.request.resolvedAtMillis = Date.now();}
    event.request.dismissalReason = stack.status === 'countered' ? 'The spell was countered before its effects resolved.' : 'The DM cancelled this cast.';
  }
  scope(d);
  tx.update(event.sourceRef, { ...sourcePatch, [d.sourceKind === 'characters' ? 'combat' : 'spellcasting']: event.actorState,
    revision: (Number(event.sourceSnap.data().revision) || 0) + 1,
    updatedAtMillis: Date.now(), updatedAt: d.serverTimestamp() });
  tx.update(event.roomRef, { castInterruptions: event.rows, updatedAt: d.serverTimestamp() });
}
export async function openCastInterruption(d) {
  const stackId = d.stackId || globalThis.crypto.randomUUID();
  return runActorTransaction(d, async (tx, captureRevision) => {
    const event = await readCastInterruptionEvent(tx, d, captureRevision);
    if (event.stack) return { alreadyOpened: true, stack: copy(event.stack) };
    if (event.request.status !== 'pending') throw new Error('This spell has already resolved.');
    const sourceTokenSnap = await tx.get(d.doc(d.db, 'rooms', d.roomCode, event.request.sourceCollection, event.request.sourceTokenId));
    if (!sourceTokenSnap.exists()) throw new Error('The casting token no longer exists.');
    const stack = createCastInterruption({ id: stackId, sourceKind: d.sourceKind, sourceActorId: d.sourceActorId,
      request: event.request, sourceToken: { ...sourceTokenSnap.data(), id: event.request.sourceTokenId }, context: {...currentCastInterruptionContext(event.room),scale:d.scale||null} });
    stack.frames[0].participants = await collectInterruptionParticipants(tx,d,event,stack.frames[0],d.participants??[]);
    if(d.onlyIfParticipants && !stack.frames[0].participants.length)return {alreadyOpened:false,opened:false};
    event.rows = event.rows.filter(row => !row.archived || row.status === 'open').concat(event.rows.filter(row => row.archived && row.status !== 'open').slice(-16));
    writeCastInterruption(tx, d, event, stack); return { alreadyOpened: false, stack };
  });
}
export async function continueCastInterruption(d) {
  // A transaction retry reuses these dice. Statistics can be re-read without
  // turning a competing write into another chance to roll.
  let savedRandomValues; const submittedCheck = copy(d.check || {});
  return runActorTransaction(d, async (tx, captureRevision) => {
    const event = await readCastInterruptionEvent(tx, d, captureRevision);
    if (!event.stack) throw new Error('This spell interruption is unavailable.');
    const previous = event.stack.frames.find(row => row.id === d.frameId);
    if (previous?.status === 'resolved') return { alreadyResolved: true, stack: copy(event.stack) };
    await assertCastInterruptionContext(tx, d, event);
    const checkOptions=copy(submittedCheck);
    const frame = activeCastFrame(event.stack);
    if (!frame || frame.id !== d.frameId) throw new Error('Settle the most recent interruption first.');
    const responsePlan=await prepareCounterspellResponses(tx,d,event,frame);
    const target = event.stack.frames.find(row => row.id === frame.parentId);
    let check;
    if (frame.kind === 'counterspell' && frame.level < target.level) {
      const captured=frame.checkContext, explanations=[];
      if(captured?.requiresFearChoice&&typeof checkOptions.fearSourceVisible!=='boolean')throw new Error('Confirm whether the fear source is in sight before this ability check.');
      const advantage=captured?.advantage===true,disadvantage=captured?.disadvantage===true||(captured?.requiresFearChoice&&checkOptions.fearSourceVisible===true);
      const derivedMode=advantage&&disadvantage?'normal':advantage?'advantage':disadvantage?'disadvantage':'normal';
      if(checkOptions.externalTotal!=null){if(checkOptions.acknowledgeContext!==true)throw new Error('Confirm that the external check includes the listed class features and conditions.');}
      else{
        if(checkOptions.bonus==null)checkOptions.bonus=captured?.bonus;
        else if(checkOptions.bonus!==captured?.bonus)explanations.push('DM supplied check bonus '+checkOptions.bonus+(captured?.bonus==null?'.':' (derived '+captured.bonus+').'));
        if(checkOptions.mode==null||checkOptions.mode==='auto')checkOptions.mode=derivedMode;
        else if(checkOptions.mode!==derivedMode)explanations.push('DM selected '+checkOptions.mode+' (derived '+derivedMode+').');
        if(captured?.requiresFearChoice)explanations.push('Fear source in sight: '+(checkOptions.fearSourceVisible?'yes.':'no.'));
        if(checkOptions.reason)explanations.push(checkOptions.reason);
        checkOptions.reason=explanations.join(' ');
      }
      if (checkOptions.externalTotal == null) {
        createCounterspellCheck({...checkOptions,random:()=>0});
        if (!savedRandomValues) savedRandomValues = Array.from({length:checkOptions.mode==='advantage'||checkOptions.mode==='disadvantage'?2:1}, () => (d.random || Math.random)());
      }
      let index = 0; check = createCounterspellCheck({ ...checkOptions, random: () => savedRandomValues[index++] });
    }
    else if (Object.keys(checkOptions).length) throw new Error('This spell resolves without a Counterspell ability check.');
    const result = resolveCastFrame(event.stack, { frameId: frame.id, check });
    result.stack.frames.find(row=>row.id===frame.id).responses=responsePlan.responses;
    responsePlan.write();writeCastInterruption(tx, d, event, result.stack); return result;
  });
}
export async function cancelInterruptedCast(d) {
  return runActorTransaction(d, async (tx, captureRevision) => {
    const event = await readCastInterruptionEvent(tx, d, captureRevision);
    if (!event.stack) throw new Error('This spell interruption is unavailable.');
    if (event.stack.status !== 'open') return { alreadyResolved: true, stack: copy(event.stack) };
    const stack = dismissCastInterruption(event.stack, d.reason);
    writeCastInterruption(tx, d, event, stack); return { alreadyResolved: false, stack };
  });
}

export async function recordCastInterruptionAdjudication(d) {
  return runActorTransaction(d, async (tx, captureRevision) => {
    const event = await readCastInterruptionEvent(tx, d, captureRevision);
    if (!event.stack || event.request.status !== 'pending') throw new Error('This cast is no longer awaiting a DM resolution.');
    if (d.outcome === 'released' && event.stack.signature !== castInterruptionSignature(event.request)) throw new Error('The saved spell payload changed. Record its manual resolution and dismiss it instead of applying changed results.');
    const stack = adjudicateCastInterruption(event.stack, {outcome:d.outcome,reason:d.reason});
    stack.manualResolution.resolvedByUid=d.userUid; stack.manualResolution.resolvedAtMillis=Date.now();
    writeCastInterruption(tx, d, event, stack); return {stack};
  });
}
export async function addCastInterruptionParticipants(d){
 return runActorTransaction(d,async(tx,captureRevision)=>{
  const event=await readCastInterruptionEvent(tx,d,captureRevision);if(!event.stack)throw new Error('This interruption is unavailable.');await assertCastInterruptionContext(tx,d,event);
  const frame=activeCastFrame(event.stack);if(frame.id!==d.frameId)throw new Error('The current interrupted spell changed.');
  const existing=frame.participants??[],keys=new Set(existing.map(p=>p.kind+':'+p.id));
  const added=await collectInterruptionParticipants(tx,d,event,frame,(d.participants??[]).filter(p=>!keys.has(p.kind+':'+p.id)));
  if(!added.length)return {added:0,stack:event.stack};frame.participants=[...existing,...added];
  const next=copy(event.stack);next.frames.find(row=>row.id===frame.id).participants=frame.participants;
  if(frame.participants.length>24)throw new Error('This reaction group needs a recorded DM resolution.');writeCastInterruption(tx,d,event,next);return {added:added.length,stack:next};
 });
}
export async function closeOrphanedCastInterruption(d){
 if(typeof d.reason!=='string'||!d.reason.trim()||d.reason.length>500)throw new Error('Record why the DM closes this stale casting window.');
 return d.runTransaction(d.db,async tx=>{
  scope(d);const roomRef=d.doc(d.db,'rooms',d.roomCode),roomSnap=await tx.get(roomRef),room=roomSnap.data();
  if(!roomSnap.exists()||room.dmUid!==d.userUid)throw new Error('Only the current room DM can close this casting window.');
  const rows=copy(castInterruptionRows(room)),stack=rows.find(row=>row.id===d.stackId);if(!validCastInterruption(stack))throw new Error('The saved casting window needs DM review.');
  if(stack.status!=='open')return {alreadyClosed:true,stack};
  const snap=await tx.get(d.doc(d.db,'rooms',d.roomCode,stack.sourceKind,stack.sourceActorId)),actor=snap.data();
  const request=actor?state(actor,stack.sourceKind).spellOutcomes?.find(row=>row.id===stack.requestId):null;
  if(request?.status==='pending'&&isSpellOutcomeRequest(request))throw new Error('This original cast is still pending. Resolve or cancel it through its casting window.');
  const closed=adjudicateCastInterruption(stack,{outcome:'dismissed',reason:d.reason});closed.archived=true;closed.cleanupOnly=true;
  rows[rows.findIndex(row=>row.id===stack.id)]=closed;scope(d);tx.update(roomRef,{castInterruptions:rows,updatedAt:d.serverTimestamp()});return {alreadyClosed:false,stack:closed};
 });
}
