import {createGuidedCompanionToken, guidedCompanionTokenId, isOriginalGuidedCompanion} from './guidedCompanion.js';

const companion = request => request?.guided?.mode?.version === 3;
const note = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 500;
const identity = token => token?.linkedCharacterId ? 'characters:' + token.linkedCharacterId : token?.linkedMonsterId || token?.linkedMonster?.id ? 'monsters:' + (token.linkedMonsterId || token.linkedMonster.id) : '';

// All reads happen before the parent transaction writes its decision/resource
// changes. Returned mutations commit atomically with that original decision.
export async function prepareGuidedCompanionActivation(tx, {d, room, actor, request, next}) {
  if (!companion(request) || request.guided.status !== 'awaiting-dm') return null;
  if (next.guided.status !== 'active') {
    if (next.guided.decisions.at(-1)?.outcome === 'resolved') throw Error('Create the lasting servant with Keep active, or record an actual no-effect/cancellation decision.');
    return null;
  }
  const casterRef = d.doc(d.db, 'rooms', d.roomCode, 'tokens', request.sourceTokenId);
  const casterSnap = await tx.get(casterRef), caster = casterSnap.data();
  if (!casterSnap.exists() || caster.visibility === 'dm' || identity(caster) !== request.sourceActorKey || !['single','puzzle'].includes(caster.mapMode) || String(caster.sceneId || '') !== request.sceneId || String(caster.floorId || '') !== request.floorId || String(room.currentMap?.id || room.currentMapId || '') !== request.mapId) throw Error('Return to the original mapped public caster and point before creating this servant.');
  const tokenId = await guidedCompanionTokenId(request), ref = d.doc(d.db, 'rooms', d.roomCode, 'tokens', tokenId);
  const prior = await tx.get(ref);
  if (prior.exists()) throw Error('The original companion token already exists. Review it before creating another body.');
  const token = {...createGuidedCompanionToken(request, {ownerUid: actor.ownerUid || d.userUid}), id:tokenId, mapMode:caster.mapMode, createdByUid:d.userUid};
  return {tokenId, write() { tx.set(ref, {...token, createdAt:d.serverTimestamp()}); }};
}

export async function prepareGuidedCompanionCleanup(tx, {d, request}) {
  if (!companion(request)) return null;
  const tokenId = await guidedCompanionTokenId(request), ref = d.doc(d.db, 'rooms', d.roomCode, 'tokens', tokenId), snapshot = await tx.get(ref);
  if (!snapshot.exists()) return null;
  if (!isOriginalGuidedCompanion(snapshot.data(), request)) {
    if (!note(d.contextReview)) throw Error('The original servant token was replaced or relinked. Restore the actual original force manually and record the DM context review; another body will not be deleted.');
    return null;
  }
  return {tokenId, write() { tx.delete(ref); }};
}

export async function reviewGuidedCompanionOperation(tx, {d, request}) {
  if (!companion(request)) return;
  const tokenId = await guidedCompanionTokenId(request), snapshot = await tx.get(d.doc(d.db, 'rooms', d.roomCode, 'tokens', tokenId));
  if (!snapshot.exists() || !isOriginalGuidedCompanion(snapshot.data(), request)) throw Error('This servant no longer has its original public force token. Review its actual ending instead of issuing a new command.');
  const token = snapshot.data();
  if (d.operation === 'destroyed-end') {
    if (token.currentHp !== 0) throw Error('Record the actual servant at 0 HP before using its destruction ending.');
    return;
  }
  if (token.currentHp !== 1) throw Error('This original one-HP servant is destroyed or needs an actual HP review before continuing its task.');
  if (!['command-task','range-command-end'].includes(d.operation)) return;
  const review = d.companionReview;
  if (!review || Object.keys(review).length !== 2 || !Object.hasOwn(review,'movementFeet') || !Object.hasOwn(review,'taskDistanceFeet') || typeof review.movementFeet !== 'number' || !Number.isFinite(review.movementFeet) || review.movementFeet < 0 || review.movementFeet > 15 || typeof review.taskDistanceFeet !== 'number' || !Number.isFinite(review.taskDistanceFeet) || review.taskDistanceFeet < 0 || review.taskDistanceFeet > 100000) throw Error('Review the actual command movement (0–15 feet) and distance required by the task before spending its bonus action.');
  if (d.operation === 'command-task' && review.taskDistanceFeet > 60 || d.operation === 'range-command-end' && review.taskDistanceFeet <= 60) throw Error('A command requiring work beyond 60 feet ends the original servant. Choose the matching command operation.');
}
