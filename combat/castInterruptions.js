import {validWeaponCantripRequest} from '../spells/weaponCantrips.js';
import {validRepeatAttackCapture} from '../spells/spellRepeatAttackCapture.js';
import {validSpellFollowUpCapture} from '../spells/spellFollowUps.js';
import {isGuidedSpellCast} from '../spells/guidedSpellCasts.js';
import {COUNTERSPELL_2014_PROFILE,validCounterspellProfile} from '../data/spellInterruptionProfiles.js';
export {COUNTERSPELL_2014_PROFILE,validCounterspellProfile} from '../data/spellInterruptionProfiles.js';
import {validCounterspellCheckContext} from './counterspellChecks.js';
import {validInterruptionParticipants,validCounterspellOwnerReceipt} from './counterspellChoices.js';
import {captureInterruptionPosition,validInterruptionPosition,validCounterspellTriggerReceipt} from './counterspellTrigger.js';
import {validForcedMovementScale} from '../spells/spellForcedMovement.js';
// A public cast remains paused until the DM settles the current reaction.
// Resource payment belongs in the same transaction as adding a counterspell
// frame. This model never spends, refunds, or rerolls a spell resource.
export const CAST_INTERRUPTION_LIMITS = Object.freeze({ frames: 32, depth: 8 });
const copy = value => structuredClone(value);
const canonical = value => JSON.stringify(value, (_key, entry) => entry && typeof entry === 'object' && !Array.isArray(entry)
  ? Object.fromEntries(Object.entries(entry).filter(([, child]) => child !== undefined).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) : entry);
const id = value => typeof value === 'string' && value.length > 0 && value.length <= 180 && !value.includes('/');
const level = value => Number.isInteger(value) && value >= 0 && value <= 9;
const actorKey = value => typeof value === 'string' && /^(characters|monsters):[^/]{1,180}$/.test(value);
const note = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 500;
const contextId = value => typeof value === 'string' && value.length <= 180 && !value.includes('/');
const validContext = value => value && ['mapId', 'sceneId', 'floorId', 'currentCombatantId'].every(key => contextId(value[key])) && typeof value.combatActive === 'boolean' &&
  ['combatSerial', 'turnCounter'].every(key => Number.isSafeInteger(value[key]) && value[key] >= 0) && (value.scale === null || validForcedMovementScale(value.scale));
const kinds = new Set(['normal', 'pact', 'special', 'slot', 'daily', 'atWill', 'innate']);


export function castInterruptionSignature(request) {
  const fields = [
    request.id, request.createdAtMillis, request.spellId, request.slotLevel,
    request.sourceCollection, request.sourceTokenId, request.mapId, request.sceneId, request.floorId,
    request.targets, request.damage, request.healing, request.temporaryHp, request.damagePool,
    request.conditions, request.modifiers, request.riders, request.removesConditions, request.chooseRemoval, request.rules, request.maxTargets,
    request.save, request.attack, request.units, request.concentration,
    request.areaPlacement, request.areaBehavior, request.areaInitialDamage,
    request.entity, request.entityPlacement, request.entityInitiativeRoll, request.forcedMovement,
    request.spellDuration, request.castingContext, request.concentrationStartedAtMillis,
    request.areaRadiusFeet, request.areaCharacterLevel, request.areaSaveDc, request.areaCandidates, request.areaCastTargetIds
  ];
  // Keep the historical automatic-cast fingerprint byte-for-byte unchanged.
  if(request.outline!==undefined)fields.push(['visible-outline',request.outline,request.outlinePlacement,request.sourceActorKey]);
  if(request.weaponCantrip!==undefined)fields.push(['weapon-cantrip',request.weaponCantrip]);
  if(request.weaponDamage!==undefined)fields.push(['weapon-hit-damage',request.weaponDamage]);
  if(request.kind==='guided')fields.push(['guided-cast',request.guided]);
  if(request.chargedProjectileUse!==undefined)fields.push(['charged-projectile',request.chargedProjectileUse]);
  if(request.heldWeaponAttack!==undefined)fields.push(['held-weapon-attack',request.heldWeaponAttack]);
  if(request.selfOnlyVersion!==undefined)fields.push(['self-only',request.selfOnlyVersion,request.sourceActorKey]);
  if(request.optionalBonus!==undefined)fields.push(['optional-bonus',request.optionalBonus,request.sourceActorKey]);
  if(request.casterExclusionVersion!==undefined)fields.push(['caster-exclusion',request.casterExclusionVersion,request.sourceActorKey]);
  if(request.command!==undefined)fields.push(['command-next-turn',request.command,request.sourceActorKey]);
  const extensions=Object.fromEntries(['defense','charm','hitPointPool','hitPointPoolArea','poolTurnTimingVersion','terrainTrigger','saveRules','targetFacts','turnTimingVersion','riderActivationVersion','targetLimit','recovery','delayedDamage','targetScopeVersion','maximumHpDamage','conditionalDamage','temporaryHpPool','temporaryHpRoll','healingPool','damageChoices','declaredDamageChoices','targetTypeEffects','stabilization','capabilities','followUps','movementDamage','terrain','linkedTargets','periodicHealing','repeatAttack'].filter(key=>request[key]!==undefined).map(key=>[key,request[key]]));
  if(Object.keys(extensions).length)fields.push(['spell-result-extensions',{schemaVersion:request.schemaVersion,...extensions}]);
  return canonical(fields);
}

export function isInterruptibleSpellCast(request){
 return Boolean(request&&request.status==='pending'&&(request.kind!=='guided'||isGuidedSpellCast(request))&&request.sourceCollection==='tokens'&&(request.attackCategory!=='weapon'||request.weaponCantrip&&validWeaponCantripRequest(request))&&request.rollOnly!==true&&!request.areaTrigger&&!request.repeatAction&&!request.chargedProjectileUse&&!request.weaponCantripLeap&&!request.weaponCantripBoom);
}

export function createCastInterruption({ id: stackId, sourceKind, sourceActorId, request, sourceToken, context = {} }) {
  if(request?.chargedProjectileUse)throw Error('An attack using an already enchanted projectile is not a new spell casting.');
  if (!id(stackId) || !['characters', 'monsters'].includes(sourceKind) || !id(sourceActorId) ||
      !id(sourceToken?.id) || !id(request?.id) || request.status !== 'pending' ||
      !id(request.spellId) || !level(request.slotLevel) || !Array.isArray(request.targets) || (!request.targets.length && !isGuidedSpellCast(request) && !(request.followUps&&validSpellFollowUpCapture(request)) && !(request.repeatAttack&&validRepeatAttackCapture(request))) || request.targets.length > 24) throw new Error('Choose a saved pending spell cast.');
  if(request.repeatAttack&&(!validRepeatAttackCapture(request)||request.sourceActorKey!==sourceKind+':'+sourceActorId))throw Error('The placed weapon casting source changed.');
  if (request.kind==='guided'&&(!isGuidedSpellCast(request)||request.sourceActorKey!==sourceKind+':'+sourceActorId))throw new Error('The guided casting source changed.');
  if (!isInterruptibleSpellCast(request)) throw new Error('Only a new public spell cast can be interrupted; weapon attacks and ongoing spell effects use their own reactions.');
  if (Object.keys(request.attackRolls || {}).length || Object.keys(request.saveRolls || {}).length || request.results?.length) {
    throw new Error('This spell has already started resolving. Use its current result or record a DM correction.');
  }
  if (sourceToken.visibility === 'dm' || request.sourceCollection !== 'tokens' ||
      request.targets?.some(target => target.collection !== 'tokens')) {
    throw new Error('Private spell interruptions require the private DM workflow.');
  }
  const linked = sourceToken.linkedCharacterId ? 'characters:' + sourceToken.linkedCharacterId : sourceToken.linkedMonsterId || sourceToken.linkedMonster?.id ? 'monsters:' + (sourceToken.linkedMonsterId || sourceToken.linkedMonster.id) : '';
  if (sourceToken.id !== request.sourceTokenId || linked !== sourceKind + ':' + sourceActorId ||
      String(sourceToken.sceneId || '') !== String(request.sceneId || '') || String(sourceToken.floorId || '') !== String(request.floorId || '') ||
      request.mapId && context.mapId !== request.mapId) throw new Error('The casting creature or map changed.');
  const signature = castInterruptionSignature(request);
  if (signature.length > 100000) throw new Error('This cast needs grouped DM resolution.');
  const capturedContext = { mapId: String(context.mapId || ''), sceneId: String(sourceToken.sceneId || ''),
    floorId: String(sourceToken.floorId || ''), combatActive: context.combatActive === true, currentCombatantId: String(context.currentCombatantId || ''), combatSerial: Number(context.combatSerial) || 0,
    turnCounter: Number(context.turnCounter) || 0 };
  capturedContext.scale = context.scale && validForcedMovementScale(context.scale) ? {feetPerPercentX:context.scale.feetPerPercentX,feetPerPercentY:context.scale.feetPerPercentY} : null;
  if (!validContext(capturedContext)) throw new Error('Confirm the current map and turn before opening the interruption.');
  return {
    schemaVersion: 1, id: stackId, status: 'open', rules: 'legacy-2014',
    sourceKind, sourceActorId, requestId: request.id, signature,
    context: capturedContext,
    frames: [{ id: stackId, parentId: '', kind: 'original', status: 'open',
      actorKey: sourceKind + ':' + sourceActorId, tokenId: sourceToken.id,
      spellId: request.spellId, spellName: (String(request.spellName || 'Spell').trim() || 'Spell').slice(0, 120),
      level: request.slotLevel, position: captureInterruptionPosition(sourceToken) }]
  };
}

export function validCastInterruption(stack) {
  if (!stack || stack.schemaVersion !== 1 || !id(stack.id) || stack.rules !== 'legacy-2014' ||
      !['open', 'released', 'countered', 'dismissed'].includes(stack.status) ||
      !validContext(stack.context) || !['characters', 'monsters'].includes(stack.sourceKind) || !id(stack.sourceActorId) || !id(stack.requestId) ||
      typeof stack.signature !== 'string' || !stack.signature.length || stack.signature.length > 100000 ||
      !Array.isArray(stack.frames) || !stack.frames.length || stack.frames.length > CAST_INTERRUPTION_LIMITS.frames) return false;
  if (stack.manualResolution && (!['released','dismissed'].includes(stack.manualResolution.outcome) || stack.manualResolution.outcome !== stack.status || !note(stack.manualResolution.reason) || Object.keys(stack.manualResolution).some(key=>!['outcome','reason','resolvedByUid','resolvedAtMillis'].includes(key)) || stack.manualResolution.resolvedByUid!=null&&!id(stack.manualResolution.resolvedByUid) || stack.manualResolution.resolvedAtMillis!=null&&(!Number.isFinite(stack.manualResolution.resolvedAtMillis)||stack.manualResolution.resolvedAtMillis<0))) return false;
  const seen = new Map();
  for (const [index, frame] of stack.frames.entries()) {
    if (!id(frame?.id) || seen.has(frame.id) || !actorKey(frame.actorKey) || !id(frame.tokenId) ||
        !id(frame.spellId) || typeof frame.spellName !== 'string' || frame.spellName.length > 120 ||
        frame.checkContext!=null&&!validCounterspellCheckContext(frame.checkContext) || !validCounterspellOwnerReceipt(frame.ownerRequest) || !validInterruptionParticipants(frame.participants??[]) || !level(frame.level) || !validInterruptionPosition(frame.position ?? null) || frame.trigger != null && !validCounterspellTriggerReceipt(frame.trigger) || frame.optionKey != null && (typeof frame.optionKey !== 'string' || frame.optionKey.length > 1000) || !['open', 'resolved'].includes(frame.status)) return false;
    if (!index) {
      if (frame.id !== stack.id || frame.kind !== 'original' || frame.parentId !== '' ||
          frame.actorKey !== stack.sourceKind + ':' + stack.sourceActorId) return false;
    } else if (frame.kind !== 'counterspell' || !seen.has(frame.parentId) || frame.level < 3 ||
        !validCounterspellProfile(frame.profile) || !validCounterspellPayment(frame.payment) || frame.payment.level !== frame.level ||
        frame.actorKey === seen.get(frame.parentId).actorKey) return false;
    if (frame.status === 'resolved' && (!frame.resolution ||
        !['released', 'countered', 'succeeded', 'failed', 'dismissed'].includes(frame.resolution.outcome))) return false;
    seen.set(frame.id, frame);
  }
  if (new Set(stack.frames.slice(1).map(frame => frame.payment.commandId)).size !== stack.frames.length - 1) return false;
  for (const frame of stack.frames) {
    let depth = 0, ancestor = frame;
    while (ancestor) { if (++depth > CAST_INTERRUPTION_LIMITS.depth) return false; ancestor = seen.get(ancestor.parentId); }
    if (frame.status === 'open') {
      if (frame.parentId && seen.get(frame.parentId).status !== 'open') return false;
      continue;
    }
    const resolution = frame.resolution, outcome = resolution.outcome;
    if (outcome === 'dismissed' && !note(resolution.reason)) return false;
    if (outcome === 'countered') {
      const child = seen.get(resolution.byFrameId);
      if (!child || child.parentId !== frame.id || child.resolution?.outcome !== 'succeeded') return false;
    }
    if (frame.kind === 'original') {
      if (!['released', 'countered', 'dismissed'].includes(outcome)) return false;
    } else if (['succeeded', 'failed'].includes(outcome)) {
      const parent = seen.get(frame.parentId), automatic = frame.level >= parent.level;
      if (resolution.automatic !== automatic) return false;
      if (automatic && (outcome !== 'succeeded' || resolution.check != null || resolution.dc != null)) return false;
      if (!automatic && (!validCounterspellCheck(resolution.check) || resolution.dc !== frame.profile.checkBase + parent.level ||
          (resolution.check.total >= resolution.dc) !== (outcome === 'succeeded'))) return false;
      if (outcome === 'succeeded' && (parent.resolution?.outcome !== 'countered' || parent.resolution.byFrameId !== frame.id)) return false;
    } else if (!['countered', 'dismissed'].includes(outcome)) return false;
  }
  const opened = stack.frames.filter(frame => frame.status === 'open'), root = stack.frames[0];
  if (stack.status === 'open') {
    if (root.status !== 'open') return false;
    let ancestor = opened.at(-1), count = 0;
    while (ancestor) { count++; ancestor = seen.get(ancestor.parentId); }
    return count === opened.length;
  }
  return opened.length === 0 && root.resolution?.outcome === stack.status;
}
function requireStack(stack) {
  if (!validCastInterruption(stack)) throw new Error('The saved interruption needs DM review.');
}
export function activeCastFrame(stack) {
  requireStack(stack);
  return stack.status === 'open' ? copy(stack.frames.findLast(frame => frame.status === 'open')) : null;
}
export function validCounterspellPayment(payment) {
  return Boolean(payment && typeof payment === 'object' && !Array.isArray(payment) &&
    Object.keys(payment).every(key => ['commandId', 'kind', 'level', 'sourceId', 'castingSourceId'].includes(key)) && id(payment.commandId) && kinds.has(payment.kind) &&
    Number.isInteger(payment.level) && payment.level >= 3 && payment.level <= 9 &&
    ['sourceId', 'castingSourceId'].every(key => payment[key] == null || typeof payment[key] === 'string' && payment[key].length <= 180));
}

export function addCounterspellFrame(stack, frame) {
  requireStack(stack);
  if (!frame || !id(frame.id) || !id(frame.parentId) || !actorKey(frame.actorKey) || !id(frame.tokenId) ||
      !id(frame.spellId) || !note(frame.spellName) || frame.spellName.length > 120 ||
      frame.checkContext!=null&&!validCounterspellCheckContext(frame.checkContext) || !validCounterspellOwnerReceipt(frame.ownerRequest) || !validInterruptionParticipants(frame.participants??[]) || !level(frame.level) || frame.level < 3 || !validCounterspellProfile(frame.profile) ||
      !validCounterspellPayment(frame.payment) || frame.payment.level !== frame.level || !validInterruptionPosition(frame.position ?? null) || frame.trigger != null && !validCounterspellTriggerReceipt(frame.trigger) || frame.optionKey != null && (typeof frame.optionKey !== 'string' || frame.optionKey.length > 1000)) throw new Error('Choose a valid Counterspell and its paid resource.');
  const normalized = { id: frame.id, parentId: frame.parentId, kind: 'counterspell', status: 'open',
    actorKey: frame.actorKey, tokenId: frame.tokenId, spellId: frame.spellId,
    spellName: frame.spellName, level: frame.level, profile: copy(frame.profile), payment: copy(frame.payment),
    ...(frame.checkContext ? {checkContext:copy(frame.checkContext)} : {}), ...(frame.ownerRequest ? {ownerRequest:copy(frame.ownerRequest)} : {}), ...(frame.participants ? {participants:copy(frame.participants)} : {}), ...(frame.position ? {position:copy(frame.position)} : {}), ...(frame.trigger ? {trigger:copy(frame.trigger)} : {}), ...(frame.optionKey != null ? {optionKey:frame.optionKey} : {}) };
  const prior = stack.frames.find(row => row.id === frame.id);
  if (prior) {
    const comparable = { ...prior, status: 'open' }; delete comparable.resolution; delete comparable.responses;
    if (canonical(comparable) !== canonical(normalized)) throw new Error('This Counterspell command was already used for a different event.');
    return { stack: copy(stack), alreadyPresent: true };
  }
  if (stack.frames.some(row => row.payment?.commandId === frame.payment.commandId)) throw new Error('This spell payment already belongs to another interruption.');
  const parent = activeCastFrame(stack);
  if (!parent || parent.id !== frame.parentId) throw new Error('The interrupted spell changed. Review the current reaction before paying.');
  if (parent.actorKey === frame.actorKey) throw new Error('A creature cannot interrupt its own spell casting.');
  let depth = 0, ancestor = parent;
  while (ancestor) { depth++; ancestor = stack.frames.find(row => row.id === ancestor.parentId); }
  if (depth >= CAST_INTERRUPTION_LIMITS.depth || stack.frames.length >= CAST_INTERRUPTION_LIMITS.frames) {
    throw new Error('This long interruption chain needs a recorded DM resolution.');
  }
  const next = copy(stack); next.frames.push(normalized);
  return { stack: next, alreadyPresent: false };
}

export function createCounterspellCheck({ bonus, mode = 'normal', random = Math.random, externalTotal, reason } = {}) {
  if (externalTotal != null) {
    if (!Number.isInteger(externalTotal) || Math.abs(externalTotal) > 200 || !note(reason)) throw new Error('Record the external ability-check total and its reason.');
    return { external: true, total: externalTotal, reason: reason.trim() };
  }
  if (!Number.isInteger(bonus) || Math.abs(bonus) > 100 || !['normal', 'advantage', 'disadvantage'].includes(mode)) {
    throw new Error('Confirm the spellcasting ability-check bonus and any advantage or disadvantage.');
  }
  const dice = Array.from({ length: mode === 'normal' ? 1 : 2 }, () => {
    const value = random(); if (!Number.isFinite(value) || value < 0 || value >= 1) throw new Error('The ability-check die is unavailable.');
    return 1 + Math.floor(value * 20);
  });
  const natural = mode === 'advantage' ? Math.max(...dice) : Math.min(...dice);
  if(reason!=null&&reason!==''&&!note(reason))throw new Error('Record a bounded reason for the check adjustment.');
  return { external: false, mode, dice, natural, bonus, total: natural + bonus, ...(note(reason)?{reason:reason.trim()}:{}) };
}
export function validCounterspellCheck(check) {
  if (!check || !Number.isInteger(check.total)) return false;
  if (check.external === true) return Object.keys(check).every(key => ['external', 'total', 'reason'].includes(key)) && Math.abs(check.total) <= 200 && note(check.reason);
  return Object.keys(check).every(key => ['external', 'mode', 'dice', 'natural', 'bonus', 'total', 'reason'].includes(key)) && check.external === false && (check.reason==null||note(check.reason)) && ['normal', 'advantage', 'disadvantage'].includes(check.mode) &&
    Array.isArray(check.dice) && check.dice.length === (check.mode === 'normal' ? 1 : 2) &&
    check.dice.every(die => Number.isInteger(die) && die >= 1 && die <= 20) &&
    Number.isInteger(check.bonus) && Math.abs(check.bonus) <= 100 &&
    check.natural === (check.mode === 'advantage' ? Math.max(...check.dice) : Math.min(...check.dice)) &&
    check.total === check.natural + check.bonus;
}

export function resolveCastFrame(stack, { frameId, check } = {}) {
  requireStack(stack);
  const prior = stack.frames.find(frame => frame.id === frameId);
  if (prior?.status === 'resolved') return { stack: copy(stack), alreadyResolved: true };
  const current = activeCastFrame(stack);
  if (!current || current.id !== frameId) throw new Error('Settle the most recent interruption first.');
  const next = copy(stack), frame = next.frames.find(row => row.id === frameId);
  if (frame.kind === 'original') {
    if (check != null) throw new Error('The original spell does not make a Counterspell check.');
    frame.status = 'resolved'; frame.resolution = { outcome: 'released' }; next.status = 'released';
  } else {
    const target = next.frames.find(row => row.id === frame.parentId), automatic = frame.level >= target.level;
    if (automatic && check != null) throw new Error('This Counterspell succeeds without an ability check.');
    if (!automatic && !validCounterspellCheck(check)) throw new Error('Record this Counterspell ability check before resuming the earlier spell.');
    const succeeded = automatic || check.total >= frame.profile.checkBase + target.level;
    frame.status = 'resolved'; frame.resolution = { outcome: succeeded ? 'succeeded' : 'failed',
      automatic, ...(automatic ? {} : { dc: frame.profile.checkBase + target.level, check: copy(check) }) };
    if (succeeded) {
      target.status = 'resolved'; target.resolution = { outcome: 'countered', byFrameId: frame.id };
      if (target.kind === 'original') next.status = 'countered';
    }
  }
  return { stack: next, alreadyResolved: false };
}

export function dismissCastInterruption(stack, reason) {
  requireStack(stack);
  if (!note(reason)) throw new Error('Record why the DM is cancelling this cast.');
  if (stack.status !== 'open') throw new Error('This cast has already settled. Record a correction instead.');
  const next = copy(stack); next.status = 'dismissed';
  for (const frame of next.frames) if (frame.status === 'open') {
    frame.status = 'resolved'; frame.resolution = { outcome: 'dismissed', reason: reason.trim() };
  }
  return next;
}

export function assertCastInterruptionReleased(stacks, sourceKind, sourceActorId, request) {
  for (const stack of stacks || []) {
    if (stack?.sourceKind !== sourceKind || stack.sourceActorId !== sourceActorId || stack.requestId !== request.id) continue;
    requireStack(stack);
    if (stack.status !== 'released') throw new Error(stack.status === 'open' ? 'This spell is paused for Counterspell reactions.' : 'This spell was stopped before its effects resolved.');
    if (stack.signature !== castInterruptionSignature(request)) throw new Error('The saved spell changed after its interruption. Ask the DM to review it.');
  }
}

export const castInterruptionRows = room => Array.isArray(room?.castInterruptions) ? room.castInterruptions : [];
export function finishCastInterruption(room, sourceKind, sourceActorId, request, { dismiss = false } = {}) {
  const rows = copy(castInterruptionRows(room)); let receipt = null;
  for (let index = 0; index < rows.length; index++) {
    let stack = rows[index];
    if (stack.sourceKind !== sourceKind || stack.sourceActorId !== sourceActorId || stack.requestId !== request.id) continue;
    requireStack(stack);
    if (dismiss && stack.status === 'open') stack = dismissCastInterruption(stack, 'The original spell result was dismissed by the DM.');
    if (!dismiss && stack.status !== 'released') throw new Error('Settle this spell interruption before applying its results.');
    rows[index] = { ...stack, archived: true };
    receipt = { id: stack.id, status: stack.status, rules: stack.rules, frames: copy(stack.frames), context: copy(stack.context), ...(stack.manualResolution?{manualResolution:copy(stack.manualResolution)}:{}) };
  }
  return { rows, receipt };
}
export function adjudicateCastInterruption(stack, { outcome, reason } = {}) {
  requireStack(stack);
  if (!['released', 'dismissed'].includes(outcome) || !note(reason)) throw new Error('Choose a recorded DM resolution and explain it.');
  if (stack.status !== 'open') throw new Error('This cast has already settled. Record a correction instead.');
  const next = copy(stack);
  for (const frame of next.frames) if (frame.status === 'open') {
    frame.status = 'resolved'; frame.resolution = frame.kind === 'original' && outcome === 'released' ? { outcome: 'released' } : { outcome: 'dismissed', reason: reason.trim() };
  }
  next.status = outcome; next.manualResolution = { outcome, reason: reason.trim() }; return next;
}
