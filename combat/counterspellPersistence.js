import {cloneFirestoreData} from '../shared/firestoreData.js';
import {getCounterspellCheckContext} from './counterspellChecks.js';
import {counterspellChoices,validCounterspellChoice} from './counterspellChoices.js';
import {collectInterruptionParticipants} from './castInterruptionParticipants.js';
import { runActorTransaction } from './actorTransaction.js';
import { readCastInterruptionEvent, assertCastInterruptionContext, writeCastInterruption } from './castInterruptionPersistence.js';
import { activeCastFrame, addCounterspellFrame } from './castInterruptions.js';
import { getCounterspellOptions, payCounterspell } from './counterspellOptions.js';
import { captureInterruptionPosition, counterspellRangeReview, confirmCounterspellTrigger } from './counterspellTrigger.js';
import { readCombatEffects } from '../effects/combatEffects.js';
import { synchronizeReactionEconomy, hydrateActorSpellTurnState, applyActionEconomyCommand, toActorSpellTurnState, toCombatTurnDocument } from './actionEconomy.js';
const state = (actor, kind) => kind === 'characters' ? (actor.combat ||= {}) : (actor.spellcasting ||= {});
const actorKey = token => token.linkedCharacterId ? 'characters:' + token.linkedCharacterId : token.linkedMonsterId || token.linkedMonster?.id ? 'monsters:' + (token.linkedMonsterId || token.linkedMonster.id) : '';
const id = value => typeof value === 'string' && value.length > 0 && value.length <= 180 && !value.includes('/');

export async function castCounterspell(d) {
  d={...d,trigger:structuredClone(d.trigger||{}),participants:structuredClone(d.participants??[])};
  if (!id(d.counterId) || !id(d.commandId) || !id(d.parentFrameId) || !['characters', 'monsters'].includes(d.reactorKind) ||
      !id(d.reactorActorId) || !id(d.reactorTokenId) || typeof d.optionKey !== 'string' || d.optionKey.length > 1000) throw new Error('Choose a valid reacting creature and Counterspell resource.');
  return runActorTransaction(d, async (tx, captureRevision) => {
    const event = await readCastInterruptionEvent(tx, d, captureRevision);
    if (!event.stack) throw new Error('Open this spell interruption before requesting Counterspell.');
    const reactorKey = d.reactorKind + ':' + d.reactorActorId;
    const prior = event.stack.frames.find(frame => frame.id === d.counterId);
    if (prior) {
      if (prior.kind !== 'counterspell' || prior.parentId !== d.parentFrameId || prior.actorKey !== reactorKey || prior.tokenId !== d.reactorTokenId ||
          prior.optionKey !== d.optionKey || prior.payment.commandId !== d.commandId || (prior.ownerRequest?.choiceId||'') !== (d.choiceId||'')) throw new Error('This Counterspell command belongs to a different event.');
      return { alreadyCast: true, stack: structuredClone(event.stack), frame: structuredClone(prior) };
    }
    await assertCastInterruptionContext(tx, d, event);
    const parent = activeCastFrame(event.stack), initiative = event.room.initiativeState || {};
    if (!parent || parent.id !== d.parentFrameId) throw new Error('The current interrupted spell changed. No spell resource was spent.');
    if (!initiative.combatActive) throw new Error('Use initiative to track an automated Counterspell reaction. Outside combat, record the DM resolution.');
    if (event.stack.frames.some(frame => frame.kind === 'counterspell' && frame.actorKey === reactorKey)) throw new Error('This creature already spent its reaction in this interruption chain.');
    const same = reactorKey === d.sourceKind + ':' + d.sourceActorId;
    const reactorRef = same ? event.sourceRef : d.doc(d.db, 'rooms', d.roomCode, d.reactorKind, d.reactorActorId);
    const reactorSnap = same ? event.sourceSnap : await tx.get(reactorRef);
    if (!reactorSnap.exists()) throw new Error('The reacting creature no longer exists.');
    const reactor = same ? event.actor : cloneFirestoreData(reactorSnap.data());
    const reactorTokenRef = d.doc(d.db, 'rooms', d.roomCode, 'tokens', d.reactorTokenId);
    const reactorTokenSnap = await tx.get(reactorTokenRef), parentTokenSnap = await tx.get(d.doc(d.db, 'rooms', d.roomCode, 'tokens', parent.tokenId));
    const reactorToken = { ...reactorTokenSnap.data(), id: d.reactorTokenId }, parentToken = parentTokenSnap.data();
    if (!reactorTokenSnap.exists() || !parentTokenSnap.exists() || reactorToken.visibility === 'dm' || parentToken.visibility === 'dm' ||
        actorKey(reactorToken) !== reactorKey || actorKey(parentToken) !== parent.actorKey ||
        [reactorToken, parentToken].some(token => String(token.sceneId || '') !== event.stack.context.sceneId || String(token.floorId || '') !== event.stack.context.floorId)) {
      throw new Error('Public casting and reacting tokens on this map and floor are required.');
    }
    if (parent.position && ['x','y','elevation'].some(key=>parent.position[key]!==captureInterruptionPosition(parentToken)?.[key])) throw new Error('The casting creature moved. Review the interruption before spending Counterspell.');
    const pendingChoices=counterspellChoices(reactor).filter(choice=>validCounterspellChoice(choice)&&choice.stackId===event.stack.id&&choice.frameId===parent.id&&choice.status==='pending');
    let approvedChoice=null;
    if(d.choiceId){
      approvedChoice=pendingChoices.find(choice=>choice.id===d.choiceId);
      const participant=parent.participants?.find(p=>p.kind===d.reactorKind&&p.id===d.reactorActorId&&p.tokenId===d.reactorTokenId);
      if(!approvedChoice||approvedChoice.decision!=='counterspell'||approvedChoice.optionKey!==d.optionKey||approvedChoice.reactorTokenId!==d.reactorTokenId||approvedChoice.reactorActorId!==d.reactorActorId||approvedChoice.sourceKind!==d.sourceKind||approvedChoice.sourceActorId!==d.sourceActorId||approvedChoice.requestId!==d.requestId||approvedChoice.requesterUid!==reactor.ownerUid||approvedChoice.requesterUid!==reactorToken.ownerUid||approvedChoice.requesterUid!==participant?.ownerUid)throw new Error('The owner withdrew this request, or its ownership or selected resource changed.');
    }else if(pendingChoices.length)throw new Error('Approve or decline the pending owner response before casting this reaction.');
    const context = { initiative, spellTurns: event.room.spellTurns, worldTime: Number(event.room.worldTime) || 0 };
    const effects = await readCombatEffects(tx, { db: d.db, doc: d.doc, roomCode: d.roomCode, token: reactorToken, context });
    const option = getCounterspellOptions({ actor: reactor, kind: d.reactorKind, token: reactorToken, effects }).find(option => option.key === d.optionKey);
    if (!option) throw new Error('That Counterspell or selected resource is no longer available.');
    const position = captureInterruptionPosition(reactorToken);
    const range = counterspellRangeReview(parent.position || null, position, event.stack.context.scale, option.profile.rangeFeet);
    const trigger = confirmCounterspellTrigger({ ...d.trigger, range });
    const economyRef = d.doc(d.db, 'rooms', d.roomCode, 'combatTurns', d.reactorTokenId), economySnap = await tx.get(economyRef);
    const turnKey = [initiative.roundNumber, initiative.turnCounter, initiative.currentCombatantId].join(':');
    const economy = hydrateActorSpellTurnState(synchronizeReactionEconomy(economySnap.exists() ? economySnap.data() : {}, initiative, d.reactorTokenId), state(reactor, d.reactorKind).spellTurnState, turnKey);
    if (!economy.combatActive) throw new Error('Add the reacting creature to initiative before tracking Counterspell.');
    const spent = applyActionEconomyCommand(economy, { type: 'spell', resource: 'reaction', castingKind: 'reaction', spellLevel: option.spell.level, actorUid: d.userUid, updatedAtMillis: Date.now() });
    const participants=await collectInterruptionParticipants(tx,d,event,{actorKey:reactorKey,tokenId:d.reactorTokenId,position},d.participants??[]);
    const added = addCounterspellFrame(event.stack, { id: d.counterId, parentId: parent.id, actorKey: reactorKey, tokenId: d.reactorTokenId,
      spellId: option.spell.id, spellName: option.spell.name, level: option.selection.level, profile: option.profile,
      payment: { commandId: d.commandId, ...option.selection }, optionKey: option.key, position, trigger, participants, checkContext:getCounterspellCheckContext({actor:reactor,kind:d.reactorKind,spell:option.spell,selection:option.selection,token:reactorToken,effects,fearSourceVisible:d.trigger?.fearSourceVisible??null}), ...(approvedChoice?{ownerRequest:{choiceId:approvedChoice.id,requesterUid:approvedChoice.requesterUid}}:{}) });
    const paid = payCounterspell(reactor, d.reactorKind, option), paidState = state(paid, d.reactorKind);
    if(approvedChoice){const choice=paidState.counterspellChoices.find(row=>row.id===approvedChoice.id);choice.status='resolved';choice.counterId=d.counterId;choice.resolvedAtMillis=Date.now();choice.resolutionReason='The DM approved the selected Counterspell resource.';}
    paidState.spellTurnState = toActorSpellTurnState(spent, turnKey);
    const paymentPatch = d.reactorKind === 'characters' ? { magic: paid.magic, ...(paid.featMechanics ? { featMechanics: paid.featMechanics } : {}) } : {};
    if (same) {
      event.actor = paid; event.actorState = paidState; event.request = paidState.spellOutcomes.find(request => request.id === d.requestId);
    }
    writeCastInterruption(tx, d, event, added.stack, same ? paymentPatch : {});
    if (!same) tx.update(reactorRef, { ...paymentPatch, [d.reactorKind === 'characters' ? 'combat' : 'spellcasting']: paidState,
      revision: (Number(reactorSnap.data().revision) || 0) + 1, updatedAtMillis: Date.now(), updatedAt: d.serverTimestamp() });
    tx.set(economyRef, { ...toCombatTurnDocument(spent), updatedAt: d.serverTimestamp() });
    return { alreadyCast: false, stack: added.stack, frame: added.stack.frames.at(-1) };
  });
}
