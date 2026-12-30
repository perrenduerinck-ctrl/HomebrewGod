import {guidedCompanionIdentity} from './guidedCompanion.js';

const linked = token => token?.linkedCharacterId ? 'characters:' + token.linkedCharacterId : token?.linkedMonsterId || token?.linkedMonster?.id ? 'monsters:' + (token.linkedMonsterId || token.linkedMonster.id) : '';

export async function prepareGuidedCompanionCastingGuard(tx,{db,doc,roomCode,before={},after={},actorKind='characters',sourceActorId='',room={}}={}) {
  const state = actor => actorKind === 'characters' ? actor.combat : actor.spellcasting;
  const prior = new Set((state(before)?.spellOutcomes || []).map(row => row.id));
  for (const request of state(after)?.spellOutcomes || []) {
    if (prior.has(request.id) || request?.guided?.mode?.version !== 3) continue;
    const identity = guidedCompanionIdentity(request);
    if (identity.roomCode !== roomCode || request.sourceActorKey !== actorKind + ':' + sourceActorId || String(room.currentMap?.id || room.currentMapId || '') !== request.mapId) throw Error('Review the original companion map and casting source before spending a resource.');
    const snapshot = await tx.get(doc(db,'rooms',roomCode,'tokens',request.sourceTokenId)), token = snapshot.data();
    if (!snapshot.exists() || token.visibility === 'dm' || token.spellForm || linked(token) !== request.sourceActorKey || !['single','puzzle'].includes(token.mapMode) || String(token.sceneId || '') !== request.sceneId || String(token.floorId || '') !== request.floorId) throw Error('The original public companion caster or mapped body changed. Preview the actual placement again before spending.');
    if (!Number.isFinite(room.worldTime) || room.worldTime < 0) throw Error('Review the actual campaign clock before starting the servant’s original hour.');
    request.castingContext = {...request.castingContext, worldTime:room.worldTime};
  }
}
