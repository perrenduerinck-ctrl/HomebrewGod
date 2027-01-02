import {normalizeCommandDeclarationMetadata} from '../spells/spellCommandDeclaration.js';
import {normalizeNextHitMetadata} from '../spells/spellNextHitCapture.js';
import {normalizeTurnBuffMetadata} from '../spells/spellTurnBuffProfile.js';
import {normalizeTurnBuffTiming} from '../spells/spellTurnBuffTurns.js';
import {normalizeWeaponMarkMetadata} from '../spells/spellWeaponMark.js';
import {normalizeAfterHitSpellMetadata} from '../spells/spellAfterHitCapture.js';
import {normalizeMobilityMetadata} from '../spells/spellMobilityProfile.js';
import {normalizeOutlineMetadata} from '../spells/spellOutlineProfile.js';
import {normalizeTemporaryHpRetaliationMetadata} from '../spells/spellTemporaryHpRetaliation.js';
import {normalizeWeaponBuffMetadata} from '../spells/spellWeaponBuff.js';
import {normalizeWardManualSourceMetadata} from '../spells/spellWardManualReview.js';
import {normalizeDefenseEffectMetadata} from '../spells/spellDefenseResolution.js';
import {normalizeCharmMetadata} from '../spells/spellCharmProfile.js';
import {normalizeConditionWakeMetadata} from './conditionWake.js';
import {normalizeSaveEndingMetadata} from '../spells/spellSaveEnding.js';
import {normalizeSocialCheckMetadata} from '../spells/spellSocialInfluence.js';
import {normalizeRiderActivationMetadata} from '../spells/spellRiderActivation.js';
import {validOptionalBonusProfile} from '../spells/spellOptionalBonus.js';
import {normalizeSpellTurnReviewHistory} from './spellTurnReviewModel.js';
import {normalizePhysicalTurnExpiryMetadata} from '../combat/physicalTurnExpiry.js';
import {validSavingThrowRiderTiming} from '../spells/spellRiders.js';
import {normalizeConditionRepeatMetadata} from './conditionRepeatSaves.js';
import {normalizeTemporaryHpEffectMetadata} from '../spells/spellTemporaryHp.js';
import {normalizeConditionDamageSaveMetadata} from './conditionDamageEvents.js';
import {normalizeConditionBinding} from './conditionSourceRules.js';
export const EFFECT_TYPES = Object.freeze(["condition", "buff", "debuff", "other"]);
export const EFFECT_DURATION_MODES = Object.freeze([
  "permanent",
  "until-removed",
  "rounds",
  "turns",
  "until-start-source-turn",
  "until-end-source-turn",
  "until-start-target-turn",
  "until-end-target-turn",
  "world-time"
]);
export const EFFECT_MODIFIER_KINDS = Object.freeze([
  "ac",
  "speed",
  "attack-roll",
  "attack-roll-die",
  "saving-throw-die",
  "ability-check-die",
  "incoming-attack-roll",
  "deferred-incoming-attack-roll",
  "ability-check",
  "scoped-ability-check",
  "saving-throw",
  "damage-bonus",
  "damage-resistance",
  "scoped-damage-resistance",
  "damage-immunity",
  "damage-vulnerability",
  "movement-restriction",
  "standing-restriction",
  "action-restriction",
  "reaction-restriction",
  "healing-restriction"
]);
export const EFFECT_MODIFIER_MODES = Object.freeze([
  "bonus",
  "penalty",
  "set",
  "minimum",
  "maximum",
  "multiply",
  "advantage",
  "disadvantage",
  "restricted"
]);

const text = (value, maximum = 240) => String(value ?? "").trim().slice(0, maximum);
const number = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const identifier = (value, maximum = 180) => text(value, maximum)
  .replace(/[^a-zA-Z0-9:_-]/g, "-")
  .replace(/-+/g, "-");

export function createEffectId(prefix = "effect") {
  return `${identifier(prefix, 32) || "effect"}-${globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
}

export function normalizeEffectAnimation(value = {}) {
  const source = value && typeof value === "object" ? value : {};
  return Object.freeze({
    startAnimationId: text(source.startAnimationId, 180),
    sustainAnimationId: text(source.sustainAnimationId, 180),
    endAnimationId: text(source.endAnimationId, 180)
  });
}

export function normalizeEffectModifier(value = {}) {
  const kind = text(value.kind, 60).toLowerCase();
  const mode = text(value.mode, 40).toLowerCase();
  if (!EFFECT_MODIFIER_KINDS.includes(kind) || !EFFECT_MODIFIER_MODES.includes(mode)) {
    return null;
  }
  if (['attack-roll-die','saving-throw-die','ability-check-die'].includes(kind) &&
      (!['bonus','penalty'].includes(mode) || !Number.isInteger(number(value.value)) || number(value.value)<2 || number(value.value)>100)) return null;
  if(['saving-throw-die','ability-check-die'].includes(kind)&&value.ability&&!['str','dex','con','int','wis','cha'].includes(text(value.ability,20).toLowerCase()))return null;
  if(kind==='attack-roll-die'&&value.ability)return null;
  if(kind==='scoped-damage-resistance'&&(!['weapon','spell'].includes(value.attackCategory)||!value.damageType||mode!=='set'))return null;
  const modifier = {
    kind,
    mode,
    value: Math.max(-9999, Math.min(9999, number(value.value, 0))),
    ability: text(value.ability, 20).toLowerCase(),
    damageType: text(value.damageType, 40).toLowerCase(),
    ...(value.attackCategory?{attackCategory:['weapon','spell'].includes(value.attackCategory)?value.attackCategory:'any'}:{}),
    ...(value.against==='source'?{against:'source'}:{}),
    priority: Math.max(-100, Math.min(100, Math.round(number(value.priority, 0))))
  };
  if (["advantage", "disadvantage", "restricted"].includes(mode)) {
    modifier.value = 0;
  }
  return Object.freeze(modifier);
}

export function normalizeEffectDuration(value = {}) {
  const source = value && typeof value === "object" ? value : {};
  const mode = EFFECT_DURATION_MODES.includes(text(source.mode, 60).toLowerCase())
    ? text(source.mode, 60).toLowerCase()
    : "until-removed";
  const unit = ["seconds", "minutes", "hours", "days"].includes(text(source.unit, 20).toLowerCase())
    ? text(source.unit, 20).toLowerCase()
    : "minutes";
  return Object.freeze({
    mode,
    value: Math.max(1, Math.min(9999, Math.round(number(source.value, 1)))),
    unit,
    remaining: Math.max(0, number(source.remaining, number(source.value, 1))),
    expiresAtTurnCounter: source.expiresAtTurnCounter == null
      ? null
      : Math.max(0, Math.round(number(source.expiresAtTurnCounter, 0))),
    expiresAtWorldTime: source.expiresAtWorldTime == null
      ? null
      : Math.max(0, number(source.expiresAtWorldTime, 0))
  });
}

export function normalizeEffectDefinition(value = {}) {
  const id = identifier(value.id || value.definitionId, 180);
  const name = text(value.name, 120);
  if (!id || !name) throw new Error("Effect definitions require a stable ID and name.");
  const type = EFFECT_TYPES.includes(text(value.type, 40).toLowerCase())
    ? text(value.type, 40).toLowerCase()
    : "other";
  return Object.freeze({
    id,
    name,
    type,
    icon: text(value.icon, 12) || "◆",
    description: text(value.description, 1200),
    tags: Object.freeze((Array.isArray(value.tags) ? value.tags : [])
      .map((entry) => text(entry, 40).toLowerCase()).filter(Boolean).slice(0, 20)),
    modifiers: Object.freeze((Array.isArray(value.modifiers) ? value.modifiers : [])
      .map(normalizeEffectModifier).filter(Boolean).slice(0, 24)),
    animation: normalizeEffectAnimation(value.animation)
  });
}

export function normalizeEffectInstance(value = {}) {
  const spell = value.spell || value.timing?.spell;
  const id = identifier(value.id, 180);
  const definitionId = identifier(value.definitionId || "custom", 180);
  const name = text(value.name, 120);
  const roomCode = text(value.roomCode, 32).toUpperCase();
  const targetTokenId = text(value.targetTokenId, 180);
  const conditionBinding=normalizeConditionBinding(value.timing?.conditionBinding,{sourceTokenId:text(value.sourceId,180),targetTokenId});
  if(conditionBinding===null)return null;
  if (!id || !definitionId || !name || !roomCode || !targetTokenId) {
    return null;
  }
  const type = EFFECT_TYPES.includes(text(value.type, 40).toLowerCase())
    ? text(value.type, 40).toLowerCase()
    : "other";
  return Object.freeze({
    id,
    definitionId,
    ...(spell ? {spell: Object.freeze({
      ...normalizeCharmMetadata(spell),
      ...normalizeMobilityMetadata(spell),...normalizeTemporaryHpRetaliationMetadata(spell),...normalizeWeaponBuffMetadata(spell),...normalizeWeaponMarkMetadata(spell),...normalizeDefenseEffectMetadata(spell),
      ...normalizeOutlineMetadata(spell),
      ...normalizeAfterHitSpellMetadata(spell),
      ...normalizeNextHitMetadata(spell),
      ...normalizeCommandDeclarationMetadata(spell),
      ...normalizeTurnBuffMetadata(spell),
      ...normalizeTurnBuffTiming(spell),
      ...normalizeSocialCheckMetadata(spell),
      ...normalizeSaveEndingMetadata(spell),
      ...normalizeConditionWakeMetadata(spell),
      ...normalizeRiderActivationMetadata(spell,text(value.sourceId,180)),
      ...normalizeTemporaryHpEffectMetadata(spell,value.duration),
      ...(spell.optionalBonus!==undefined||spell.optionalBonusNeedsReview?validOptionalBonusProfile(spell.optionalBonus)&&!spell.optionalBonusNeedsReview?{optionalBonus:{...spell.optionalBonus}}:{optionalBonus:null,optionalBonusNeedsReview:true}:{}),
      ...(Array.isArray(spell.wardTags)?{wardTags:[...new Set(spell.wardTags.filter(tag=>tag==='force-darts'))].slice(0,1)}:{}),
      id: text(spell.id,180), castId: identifier(spell.castId,180),
      targetActorKey: text(spell.targetActorKey,240),
      concentrationActorKey: text(spell.concentrationActorKey,240),
      concentrationStartedAtMillis: Math.max(0,number(spell.concentrationStartedAtMillis)),
      repeatSave: text(spell.repeatSave,10),escapeCheck:text(spell.escapeCheck,10),repeatWhen:text(spell.repeatWhen,60),saveDc: spell.saveDc == null ? null : number(spell.saveDc),
      endsOnDamage: spell.endsOnDamage === true,
      ...normalizeConditionDamageSaveMetadata(spell),
      ...normalizeConditionRepeatMetadata(spell),
      ...(spell.dependsOnCondition?{dependsOnCondition:text(spell.dependsOnCondition,40)}:{}),
      ...(spell.sourceActorKey?{sourceActorKey:text(spell.sourceActorKey,240)}:{}),
      ...(spell.turnExpiry&&['starts','ends'].includes(spell.turnExpiry.phase)&&Number.isSafeInteger(spell.turnExpiry.threshold)&&spell.turnExpiry.threshold>0?{turnExpiry:{key:text(spell.turnExpiry.key,240),tokenId:text(spell.turnExpiry.tokenId,180),phase:spell.turnExpiry.phase,threshold:spell.turnExpiry.threshold,combatSerial:Math.max(0,number(spell.turnExpiry.combatSerial)),revision:Math.max(0,number(spell.turnExpiry.revision))}}:{}),
      ...normalizePhysicalTurnExpiryMetadata(spell),
      ...(['attack-made','attack-against-target','saving-throw-made'].includes(spell.consumeOn)?{consumeOn:spell.consumeOn,...(spell.consumeOn==='saving-throw-made'?{saveConsumptionVersion:spell.saveConsumptionVersion===1?1:null,...(spell.saveConsumptionVersion!==1||spell.saveConsumptionNeedsReview||!validSavingThrowRiderTiming(spell,value.duration)?{saveConsumptionNeedsReview:true}:{})}:{})}:{}),
      ...(spell.riderId ? {riderId: identifier(spell.riderId,60),...(spell.castTurnCounter!=null?{castTurnCounter:Math.max(0,Math.round(number(spell.castTurnCounter)))}:{})} : {})
    })} : {}),
    name,
    type,
    icon: text(value.icon, 12) || "◆",
    description: text(value.description, 1200),
    roomCode,
    sourceId: text(value.sourceId, 180),
    sourceType: text(value.sourceType, 40) || "token",
    targetTokenId,
    targetCharacterId: text(value.targetCharacterId, 180),
    duration: normalizeEffectDuration(value.duration),
    timing: Object.freeze({
      ...normalizeWardManualSourceMetadata(value.timing,{sourceTokenId:text(value.sourceId,180),targetTokenId}),
      ...(normalizeSpellTurnReviewHistory(value.timing?.spellTurnReview)?{spellTurnReview:normalizeSpellTurnReviewHistory(value.timing.spellTurnReview)}:{}),
      ...(conditionBinding?{conditionBinding}:{}),
      apply: text(value.timing?.apply, 40) || "immediate",
      startOfTurn: value.timing?.startOfTurn === true,
      endOfTurn: value.timing?.endOfTurn === true
    }),
    modifiers: Object.freeze((Array.isArray(value.modifiers) ? value.modifiers : [])
      .map(normalizeEffectModifier).filter(Boolean).slice(0, 24)),
    tags: Object.freeze((Array.isArray(value.tags) ? value.tags : [])
      .map((entry) => text(entry, 40).toLowerCase()).filter(Boolean).slice(0, 20)),
    animation: normalizeEffectAnimation(value.animation),
    createdByUid: text(value.createdByUid, 180),
    createdAtMillis: Math.max(0, number(value.createdAtMillis, Date.now())),
    updatedAtMillis: Math.max(0, number(value.updatedAtMillis, Date.now()))
  });
}


// Concentration and repeat-save timing travels inside the existing timing map.
// This keeps saved effects compatible with the deployed room permission rules.
export function serializeEffectInstance(record) {
  const {spell,...saved}=record;
  return spell ? {...saved,timing:{...saved.timing,spell}} : saved;
}
