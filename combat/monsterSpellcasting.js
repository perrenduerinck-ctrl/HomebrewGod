import {assertCommandPayment} from '../spells/spellCommandRequest.js';
import {assertOutlinePayment} from '../spells/spellOutlineRequest.js';
import {assertMobilityPayment} from '../spells/spellMobilityRequest.js';
import {assertTemporaryHpRetaliationPayment} from '../spells/spellTemporaryHp.js';
import {assertWeaponBuffPayment} from '../spells/spellWeaponBuffRequest.js';
import {assertDefensePayment} from '../spells/spellDefenseRequest.js';
import {assertCharmPayment} from '../spells/spellCharmRequest.js';
import {assertHitPointPoolPayment} from '../spells/spellHitPointPoolRequest.js';
import {registerControlledSpellAttack} from '../spells/controlledSpellAttacks.js';
import {assertSelfOnlyPayment} from '../spells/selfSpellTargets.js';
import {assertOptionalBonusPayment} from '../spells/spellOptionalBonus.js';
import {assertSpellSaveEndingPayment} from '../spells/spellSaveEnding.js';
import {assertSpellSaveRulesPayment} from '../spells/spellSaveRules.js';
import {assertSpellTargetFactsPayment} from '../spells/spellTargetFacts.js';
import {assertSpellRiderTurnPayment} from '../spells/spellRiderTurnCapture.js';
import {assertSpellCasterExclusionPayment} from '../spells/spellCasterExclusion.js';
import {assertSpellTargetLimitPayment} from '../spells/spellTargetLimits.js';
import {assertDelayedDamagePayment} from '../spells/spellDelayedDamageCapture.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {assertSpellRecoveryPayment} from '../spells/spellRecoveryCapture.js';
import {assertMaximumHpDamagePayment} from '../spells/spellMaximumHpDamageCapture.js';
import {assertReactionMovementPayment} from '../spells/spellReactionMovement.js';
import {assertRandomMovementPayment} from '../spells/spellRandomMovement.js';
import {assertRepeatAttackPayment,registerRepeatAttackCast} from '../spells/spellRepeatAttackCapture.js';
import {assertPeriodicHealingPayment} from '../spells/periodicHealingCapture.js';
import {captureSpellConditionDurations} from '../spells/spellConditionDuration.js';
import {assertSpellTerrainPayment} from '../spells/spellTerrain.js';
import {assertLinkedTargetPayment} from '../spells/spellLinkedTargets.js';
import {getPresetTargetCount,getPresetTargetLimit} from '../spells/spellBehaviorPresets.js';
import {assertSavingThrowRiderPayment} from '../spells/spellRiders.js';
import {assertMovementDamagePayment} from '../spells/spellMovementDamage.js';
import {assertSpellFollowUpPayment} from '../spells/spellFollowUps.js';
import {reconcileStability} from '../spells/spellStabilization.js';
import {enqueueConditionDamageEvent} from '../effects/conditionDamageEvents.js';
import {getPresetSpellDuration,getSpellBehaviorSpec,getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {assertGuidedSpellPayment} from "../spells/guidedSpellCasts.js";
import {queueSpellOutcome} from "../spells/spellOutcomes.js";
import { getSpellcasterBlockReason } from "../spells/spellCastingRules.js";
import { enqueueConcentrationCheck, clearConcentrationChecks, resolveConcentrationCheck, interruptElapsedCasting } from "./concentrationChecks.js";
import { normalizeMonsterSpellcasting, normalizeMonsterSpellReference } from "../monsters/spellcastingEditor.js";

function text(value) {
  return String(value ?? "").trim();
}

const clone = cloneFirestoreData;

function findReference(monster = {}, reference = {}) {
  const spellcasting = {...clone(monster.spellcasting || {}), ...normalizeMonsterSpellcasting(monster.spellcasting)};
  const id = text(reference.id);
  const sourceId = text(reference.sourceId || reference.spellId);
  // An explicit entry ID must never fall through to another grant.
  const exact = id ? spellcasting.spells.filter((entry) => entry.id === id) : [];
  const legacy = !id && sourceId ? spellcasting.spells.filter((entry, index) => entry.sourceId === sourceId && !text(monster.spellcasting?.spells?.[index]?.id)) : [];
  const matches = id ? exact : legacy;
  const spell = matches.length === 1 ? matches[0] : null;
  // Compare only fields supplied by the targeting snapshot, retaining ID-only legacy callers.
  const fields = ["source", "usage", "level", "castingTime", "range"];
  const snapshot = normalizeMonsterSpellReference(reference) || reference;
  const changed = Boolean(spell && (
    (sourceId && sourceId !== spell.sourceId) ||
    fields.some((key) => Object.hasOwn(reference, key) &&
      (key === "level" ? snapshot[key] !== spell[key] : text(snapshot[key]) !== text(spell[key])))
  ));
  return { spellcasting, spell, changed };
}

export function getMonsterSpellAvailability(monster = {}, reference = {}, selection = {}) {
  const blocked = getSpellcasterBlockReason(monster, { actorKind: "monster" });
  if (blocked) return Object.freeze({ available: false, remaining: 0, reason: blocked });
  const { spellcasting, spell, changed } = findReference(monster, reference);
  if (changed) return Object.freeze({ available: false, remaining: 0, reason: "That monster spell reference changed. Select it again." });
  if (!spell || !spellcasting.enabled) {
    return Object.freeze({ available: false, remaining: 0, reason: "This monster spell reference no longer exists." });
  }
  if (spell.usage === "atWill") {
    return Object.freeze({ available: true, remaining: Number.POSITIVE_INFINITY, reason: "", kind: "atWill" });
  }
  if (spell.usage === "slot") {
    const options = Object.entries(spellcasting.slotPools)
      .filter(([level]) => Number(level) >= Math.max(1, spell.level))
      .map(([level, pool]) => ({ kind: "slot", level: Number(level), remaining: Math.max(0, pool.maximum - pool.used), label: `Level ${level} shared slot (${Math.max(0, pool.maximum - pool.used)} remaining)` }))
      .sort((left, right) => left.level - right.level);
    const selected = selection.level != null ? options.find((option) => option.level === Number(selection.level)) : options.find((option) => option.remaining > 0);
    return Object.freeze({ available: Boolean(selected?.remaining > 0), remaining: selected?.remaining || 0, reason: selected?.remaining > 0 ? "" : "No monster spell slots remain.", kind: "slot", options, level: selected?.level });
  }
  const maximum = spell.uses;
  const used = spell.usesUsed;
  const remaining = Math.max(0, maximum - used);
  return Object.freeze({
    available: remaining > 0,
    remaining,
    reason: remaining > 0
      ? ""
      : spell.usage === "slot"
        ? "No monster spell slots remain."
        : "No uses of this monster spell remain.",
    kind: spell.usage
  });
}

export function applyConfirmedMonsterSpellCast(monster = {}, reference = {}, spellDefinition = {}, selection = {}, { completingTrackedCast = false, preserveElapsedCasting = false } = {}) {
  const next = clone(monster);
  const blocked = getSpellcasterBlockReason(next, { actorKind: "monster" });
  if (blocked) throw new Error(blocked);
  if (!completingTrackedCast && !preserveElapsedCasting) interruptElapsedCasting(next.spellcasting);
  const { spellcasting, spell, changed } = findReference(next, reference);
  if (changed) throw new Error("That monster spell reference changed. Select it again.");
  if (!spell) throw new Error("This monster spell reference no longer exists.");
  if (!spellcasting.enabled) throw new Error("Monster spellcasting is disabled.");
  if (reference.sourceId && text(reference.sourceId) !== spell.sourceId) throw new Error("That monster spell reference changed. Select it again.");
  const availability = getMonsterSpellAvailability({ spellcasting }, spell, selection);
  if (spell.usage === "slot" && availability.level < Number(spellDefinition.level || 0)) throw new Error("That monster slot is too low for the saved spell definition.");
  if (!availability.available) throw new Error(availability.reason);

  if(getSpellBehaviorSpec(spellDefinition).params?.command!==undefined||selection.outcomeRequest?.command){const stats=resolveMonsterSpellcastingStats({...next,spellcasting});assertCommandPayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.command,{resourceSelection:{kind:spell.usage==='slot'?'slot':'special',level:spell.usage==='slot'?availability.level:Number(spellDefinition.level)||0,sourceId:spell.id,castingSourceId:''},slotLevel:spell.usage==='slot'?availability.level:Number(spellDefinition.level)||0,saveDc:stats.spellSaveDc,sourceActorKey:next.id?'monsters:'+next.id:'',visibility:next.visibility});}
  if(getSpellBehaviorSpec(spellDefinition).params?.repeatAttack||selection.outcomeRequest?.repeatAttack){const stats=resolveMonsterSpellcastingStats({...next,spellcasting}),actual={...selection,level:spell.usage==='slot'?availability.level:Number(spellDefinition.level)||0,castingSourceId:'',spellcastingAbility:String(spellcasting.ability||'int').toLowerCase(),spellcastingModifier:stats.spellcastingModifier,spellAttackBonus:stats.spellAttackBonus};assertRepeatAttackPayment(selection.outcomeRequest,spellDefinition,actual,{visibility:next.visibility,sourceActorKey:next.id?'monsters:'+next.id:''});}
  if(getSpellBehaviorSpec(spellDefinition).params?.recovery||selection.outcomeRequest?.recovery){const stats=resolveMonsterSpellcastingStats({...next,spellcasting}),actual={level:spell.usage==='slot'?availability.level:Number(spellDefinition.level)||0,spellcastingModifier:stats.spellcastingModifier};assertSpellRecoveryPayment(selection.outcomeRequest,spellDefinition,actual,{visibility:next.visibility,sourceActorKey:next.id?'monsters:'+next.id:''});}
  if(getSpellBehaviorSpec(spellDefinition).params?.maximumHpDamage||selection.outcomeRequest?.maximumHpDamage){const stats=resolveMonsterSpellcastingStats({...next,spellcasting}),actual={level:spell.usage==='slot'?availability.level:Number(spellDefinition.level)||0,spellSaveDc:stats.spellSaveDc,spellcastingModifier:stats.spellcastingModifier};assertMaximumHpDamagePayment(selection.outcomeRequest,spellDefinition,getSpellBehaviorSpec(spellDefinition).params?.maximumHpDamage,actual,{visibility:next.visibility,sourceActorKey:next.id?'monsters:'+next.id:''});}
  if(getSpellBehaviorSpec(spellDefinition).params?.delayedDamage||selection.outcomeRequest?.delayedDamage){const stats=resolveMonsterSpellcastingStats({...next,spellcasting}),actual={level:spell.usage==='slot'?availability.level:Number(spellDefinition.level)||0,spellSaveDc:stats.spellSaveDc,spellcastingModifier:stats.spellcastingModifier,spellAttackBonus:stats.spellAttackBonus};assertDelayedDamagePayment(selection.outcomeRequest,spellDefinition,actual,{visibility:next.visibility,sourceActorKey:next.id?'monsters:'+next.id:''});}
  assertRandomMovementPayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.forcedMovement,{level:Number(selection.level??spellDefinition.level)||0,visibility:next.visibility});
  assertReactionMovementPayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.forcedMovement,{level:Number(selection.level??spellDefinition.level)||0,visibility:next.visibility});
  assertMovementDamagePayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.movementDamage,getSpellBehaviorSpec(spellDefinition).params?.forcedMovement,{level:Number(selection.level??spellDefinition.level)||0,visibility:next.visibility});
  assertPeriodicHealingPayment(selection.outcomeRequest,spellDefinition,selection,{visibility:next.visibility});
  assertOutlinePayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.outline,{slotLevel:Number(selection.level??spellDefinition.level),visibility:next.visibility});
  assertMobilityPayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.mobility,{slotLevel:Number(selection.level??spellDefinition.level),visibility:next.visibility});
  assertTemporaryHpRetaliationPayment(selection.outcomeRequest,spellDefinition,getSpellBehaviorSpec(spellDefinition).params?.temporaryHp,{slotLevel:Number(selection.level??spellDefinition.level),visibility:next.visibility});
  assertWeaponBuffPayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.weaponBuff,{slotLevel:Number(selection.level??spellDefinition.level),visibility:next.visibility});
  assertDefensePayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.defense,{slotLevel:Number(selection.level??spellDefinition.level),visibility:next.visibility});
  assertCharmPayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.charm,{slotLevel:Number(selection.level??spellDefinition.level),visibility:next.visibility});
  assertHitPointPoolPayment(selection.outcomeRequest,spellDefinition,getSpellBehaviorSpec(spellDefinition).params?.hitPointPool,{slotLevel:Number(selection.level??spellDefinition.level),visibility:next.visibility});
  const terrainProfile=getSpellBehaviorSpec(spellDefinition).params?.terrain;
  assertSpellTerrainPayment(selection.outcomeRequest,spellDefinition.id,terrainProfile,{slotLevel:Number(selection.level??spellDefinition.level),visibility:next.visibility,duration:[2,3].includes(terrainProfile?.version)?getPresetSpellDuration(spellDefinition,Number(selection.level??spellDefinition.level)):null,conditions:[2,3].includes(terrainProfile?.version)?captureSpellConditionDurations(getSpellBehavior(spellDefinition).conditions,spellDefinition):[]});
  assertLinkedTargetPayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.linkedTargets,{maxTargets:getPresetTargetCount(spellDefinition,Number(selection.level??spellDefinition.level)),slotLevel:Number(selection.level??spellDefinition.level),visibility:next.visibility});
  assertSavingThrowRiderPayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.riders,next.visibility);
  assertSpellRiderTurnPayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.riders,{slotLevel:Number(selection.level??spellDefinition.level),visibility:next.visibility,sourceActorKey:next.id?'monsters:'+next.id:''});
  assertSpellSaveRulesPayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.saveRules,{slotLevel:Number(selection.level??spellDefinition.level),visibility:next.visibility,sourceActorKey:next.id?'monsters:'+next.id:''});
  assertSpellTargetFactsPayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.targetFacts,{slotLevel:Number(selection.level??spellDefinition.level),visibility:next.visibility,sourceActorKey:next.id?'monsters:'+next.id:''});
  assertSpellCasterExclusionPayment(selection.outcomeRequest,spellDefinition,{slotLevel:Number(selection.level??spellDefinition.level),visibility:next.visibility,sourceActorKey:next.id?'monsters:'+next.id:''});
  assertSelfOnlyPayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.selfOnly,{slotLevel:Number(selection.level??spellDefinition.level),sourceActorKey:next.id?'monsters:'+next.id:'',visibility:next.visibility});
  assertOptionalBonusPayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.optionalBonus,{slotLevel:Number(selection.level??spellDefinition.level),visibility:next.visibility,sourceActorKey:next.id?'monsters:'+next.id:''});
  assertSpellTargetLimitPayment(selection.outcomeRequest,spellDefinition.id,getPresetTargetLimit(spellDefinition,Number(selection.level??spellDefinition.level)),{slotLevel:Number(selection.level??spellDefinition.level),visibility:next.visibility,declared:getSpellBehaviorSpec(spellDefinition).params?.targetLimit!==undefined});
  assertSpellSaveEndingPayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.saveEnding,{slotLevel:Number(selection.level??spellDefinition.level),visibility:next.visibility,sourceActorKey:next.id?'monsters:'+next.id:''});
  assertSpellFollowUpPayment(selection.outcomeRequest,spellDefinition.id,getSpellBehaviorSpec(spellDefinition).params?.followUps,next.visibility);
  if(selection.outcomeRequest?.kind==='guided'){
    const stats=resolveMonsterSpellcastingStats(next),option={kind:spell.usage==='slot'?'slot':'special',level:spell.usage==='slot'?availability.level:Number(spellDefinition.level)||0,sourceId:spell.id,castingSourceId:''};
    assertGuidedSpellPayment(selection.outcomeRequest,spellDefinition,option,{sourceKind:'monsters',sourceActorId:text(next.id),sourceVisibility:next.visibility,ability:String(next.spellcasting?.ability||'int').toLowerCase(),modifier:stats.spellcastingModifier,saveDc:stats.spellSaveDc,attackBonus:stats.spellAttackBonus});
  }
  const stored = spellcasting.spells.find((entry) => entry.id === spell.id);
  if (stored.usage === "slot") spellcasting.slotPools[availability.level].used += 1;
  else if (stored.usage !== "atWill") stored.usesUsed += 1;

  if (
    getPresetSpellDuration(spellDefinition,spell.usage==='slot'?availability.level:Number(spellDefinition.level)||0).concentration
  ) {
    const replacedSpellName = text(spellcasting.concentration?.spellName);
    clearConcentrationChecks(spellcasting);
    spellcasting.concentration = {
      spellId: text(spellDefinition.id || stored.sourceId || stored.id),
      spellName: text(spellDefinition.name || stored.name) || "Spell",
      startedAtMillis: Date.now(),
      ...(replacedSpellName && replacedSpellName !== text(spellDefinition.name || stored.name)
        ? { replacedSpellName }
        : {})
    };
  }

  next.spellcasting = spellcasting;
  queueSpellOutcome(next, selection.outcomeRequest, "monsters");
  registerRepeatAttackCast(next,selection.outcomeRequest?.id,'monsters');
  registerControlledSpellAttack(next,selection.outcomeRequest?.id,'monsters');
  return next;
}

export function restoreMonsterSpellResources(monster = {}, restType = "long") {
  const next = clone(monster);
  const spellcasting = {...clone(next.spellcasting || {}), ...normalizeMonsterSpellcasting(next.spellcasting)};
  if (restType !== "long") {
    next.spellcasting = spellcasting;
    return next;
  }
  Object.values(spellcasting.slotPools).forEach((pool) => { pool.used = 0; });
  spellcasting.spells.forEach((spell) => {
    if (spell.usage === "slot") spell.slotsUsed = 0;
    if (spell.usage === "daily" || spell.usage === "innate") {
      spell.usesUsed = 0;
    }
  });
  next.spellcasting = spellcasting;
  return next;
}

export function applyMonsterConcentrationEvent(monster = {}, event = {}) {
  const next = clone(monster);
  next.spellcasting = {...(next.spellcasting||{}),...normalizeMonsterSpellcasting(next.spellcasting)};
  const state = next.spellcasting;
  if(event.type==='damage')enqueueConditionDamageEvent(state,Number(event.amount));
  reconcileStability(state,{damage:event.type==='damage'?event.amount:0,currentHp:event.currentHp,clearDeathSaves:event.type==='hp'});
  if (!state.concentration) return next;
  const endingConditions = ["incapacitated", "paralyzed", "petrified", "stunned", "unconscious", "dead"];
  if (event.type === "end" || event.currentHp === 0 ||
    (event.type === "condition" && endingConditions.includes(text(event.condition).toLowerCase()))) {
    state.concentration = null;
    clearConcentrationChecks(state);
  } else if (event.type === "damage" && Number(event.amount) > 0) {
    enqueueConcentrationCheck(state, { dc: Math.max(10, Math.floor(Number(event.amount) / 2)), damage: Number(event.amount) });
  } else if (event.type === "save" && state.pendingConcentrationCheck) {
    if (!Number.isFinite(Number(event.total))) throw new Error("Enter the Constitution save total.");
    resolveConcentrationCheck(state, Number(event.total) >= state.pendingConcentrationCheck.dc);
  }
  return next;
}


export function resolveMonsterSpellcastingStats(monster = {}) {
  const casting=monster.spellcasting || {},ability=String(casting.ability || "int").toLowerCase();
  const score=monster.abilities?.[ability];
  const modifier=score != null && String(score).trim()!=="" && Number.isFinite(Number(score)) ? Math.floor((Number(score)-10)/2) : null;
  const numberOrUnknown=value=>value==null||String(value).trim()===''||!Number.isFinite(Number(value))?null:Number(value);
  return {spellcastingModifier:modifier,spellSaveDc:numberOrUnknown(casting.saveDc),spellAttackBonus:numberOrUnknown(casting.attackBonus)};
}
