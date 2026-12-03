import { getCounterspellOptions } from './counterspellOptions.js';
import { captureInterruptionPosition, counterspellRangeReview } from './counterspellTrigger.js';
import { readCombatEffects } from '../effects/combatEffects.js';
import { synchronizeReactionEconomy, hydrateActorSpellTurnState } from './actionEconomy.js';
import { validInterruptionParticipants } from './counterspellChoices.js';
const key = token => token.linkedCharacterId ? 'characters:' + token.linkedCharacterId : token.linkedMonsterId || token.linkedMonster?.id ? 'monsters:' + (token.linkedMonsterId || token.linkedMonster.id) : '';
const state = (actor, kind) => kind === 'characters' ? actor.combat : actor.spellcasting;
export async function collectInterruptionParticipants(tx, d, event, parent, descriptors = []) {
  if (!Array.isArray(descriptors) || descriptors.length > 48) throw new Error('Review a bounded group of possible Counterspell casters.');
  const seen = new Set(), result = [], room = event.room, initiative = room.initiativeState || {};
  const scope = event.stack?.context || {sceneId:event.request.sceneId,floorId:event.request.floorId,scale:d.scale||null};
  const context = {initiative, worldTime:Number(room.worldTime)||0, spellTurns:room.spellTurns};
  const turnKey = [initiative.roundNumber, initiative.turnCounter, initiative.currentCombatantId].join(':');
  for (const raw of descriptors) {
    const descriptor = {kind:raw?.kind,id:raw?.id,tokenId:raw?.tokenId,ownerUid:''};
    if (!validInterruptionParticipants([descriptor])) throw new Error('Choose valid public Counterspell participants.');
    const actorKey = descriptor.kind + ':' + descriptor.id;
    if (seen.has(actorKey)) throw new Error('Choose one public token for each reacting creature.'); seen.add(actorKey);
    if (actorKey === parent.actorKey) continue;
    const ref=d.doc(d.db,'rooms',d.roomCode,descriptor.kind,descriptor.id), tokenRef=d.doc(d.db,'rooms',d.roomCode,'tokens',descriptor.tokenId);
    const [actorSnap,tokenSnap,economySnap]=await Promise.all([tx.get(ref),tx.get(tokenRef),tx.get(d.doc(d.db,'rooms',d.roomCode,'combatTurns',descriptor.tokenId))]);
    if (!actorSnap.exists() || !tokenSnap.exists()) continue;
    const actor=actorSnap.data(), token={...tokenSnap.data(),id:descriptor.tokenId};
    if (token.visibility==='dm' || key(token)!==actorKey || String(token.sceneId||'')!==String(scope.sceneId||'') || String(token.floorId||'')!==String(scope.floorId||'')) continue;
    const economy=hydrateActorSpellTurnState(synchronizeReactionEconomy(economySnap.exists()?economySnap.data():{},initiative,token.id),state(actor,descriptor.kind)?.spellTurnState,turnKey);
    if (!economy.combatActive || !economy.reactionAvailable) continue;
    const range=counterspellRangeReview(parent.position||null,captureInterruptionPosition(token),scope.scale);
    if (range.status==='out-of-range') continue;
    const effects=await readCombatEffects(tx,{db:d.db,doc:d.doc,roomCode:d.roomCode,token,context});
    if (!getCounterspellOptions({actor,kind:descriptor.kind,token,effects}).length) continue;
    descriptor.ownerUid=descriptor.kind==='characters' && actor.ownerUid===token.ownerUid ? String(actor.ownerUid||'') : '';
    result.push(descriptor);
  }
  if (!validInterruptionParticipants(result)) throw new Error('This cast has too many reacting creatures. Use a recorded DM resolution for the larger group.');
  return result;
}
