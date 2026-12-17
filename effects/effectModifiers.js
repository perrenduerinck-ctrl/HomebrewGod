import { normalizeEffectModifier } from "./effectModel.js";

function matchingModifiers(effects = [], kind, { ability = "", damageType = "" } = {}) {
  const active=Array.isArray(effects)?effects:[],buffs=new Map();
  const group=effect=>effect?.spell?.riderId?'rider:'+effect.spell.id+':'+effect.spell.riderId:effect?.type==='buff'&&effect.spell?.id?'buff:'+effect.spell.id:'';
  for(const effect of active){const key=group(effect);if(!key)continue;const old=buffs.get(key);if(!old||Number(effect.createdAtMillis)>Number(old.createdAtMillis))buffs.set(key,effect);}
  return active.filter(effect=>!group(effect)||buffs.get(group(effect))===effect).flatMap((effect) =>
    (Array.isArray(effect?.modifiers) ? effect.modifiers : []).map((modifier, index) => ({
      modifier: normalizeEffectModifier(modifier),
      effectId: String(effect?.id || effect?.definitionId || ""),
      index
    })))
    .filter(({ modifier }) => modifier && modifier.kind === kind)
    .filter(({ modifier }) => !ability || !modifier.ability || modifier.ability === ability)
    .filter(({ modifier }) => !damageType || !modifier.damageType ||
      modifier.damageType === damageType || modifier.damageType === "all");
}

export function resolveNumericEffectValue(kind, baseValue, effects = [], context = {}) {
  const candidates = matchingModifiers(effects, kind, context);
  const sets = candidates.filter(({ modifier }) => modifier.mode === "set")
    .sort((left, right) =>
      right.modifier.priority - left.modifier.priority ||
      left.effectId.localeCompare(right.effectId) ||
      left.index - right.index);
  let value = sets.length ? sets[0].modifier.value : Number(baseValue) || 0;
  // Numeric stacking has fixed phases so snapshot order never changes the
  // answer: chosen set, all arithmetic, strongest floor, then strictest cap.
  value += candidates
    .filter(({ modifier }) => modifier.mode === "bonus")
    .reduce((sum, { modifier }) => sum + modifier.value, 0);
  value -= candidates
    .filter(({ modifier }) => modifier.mode === "penalty")
    .reduce((sum, { modifier }) => sum + Math.abs(modifier.value), 0);
  const minimums = candidates
    .filter(({ modifier }) => modifier.mode === "minimum")
    .map(({ modifier }) => modifier.value);
  if (minimums.length) value = Math.max(value, ...minimums);
  const maximums = candidates
    .filter(({ modifier }) => modifier.mode === "maximum")
    .map(({ modifier }) => modifier.value);
  if (maximums.length) value = Math.min(value, ...maximums);
  const multipliers=candidates.filter(({modifier})=>modifier.mode==='multiply').map(({modifier})=>modifier.value);
  if(multipliers.length)value*=multipliers.reduce((a,b)=>a*b,1);
  return value;
}

export function resolveRollMode(kind, effects = [], context = {}) {
  const modes = new Set(matchingModifiers(effects, kind, context)
    .map(({ modifier }) => modifier.mode));
  if (modes.has("advantage") && modes.has("disadvantage")) return "normal";
  if (modes.has("advantage")) return "advantage";
  if (modes.has("disadvantage")) return "disadvantage";
  return "normal";
}

export function hasEffectRestriction(kind, effects = []) {
  return matchingModifiers(effects, kind)
    .some(({ modifier }) => modifier.mode === "restricted");
}

export function collectDamageResponses(effects = [], {category=''} = {}) {
  if(!['','weapon','spell','other'].includes(category))throw Error('Choose weapon, spell or other damage before resolving conditional defenses.');
  let requiresSourceReview=false;
  const response = { resistance: new Set(), immunity: new Set(), vulnerability: new Set() };
  const map = {
    "damage-resistance": "resistance",
    "scoped-damage-resistance": "resistance",
    "damage-immunity": "immunity",
    "damage-vulnerability": "vulnerability"
  };
  for (const kind of Object.keys(map)) {
    for (const { modifier } of matchingModifiers(effects, kind)) {
      if(['weapon','spell'].includes(modifier.attackCategory)){if(!category){requiresSourceReview=true;continue;}if(modifier.attackCategory!==category)continue;}
      if (modifier.damageType) response[map[kind]].add(modifier.damageType);
    }
  }
  return Object.freeze({...Object.fromEntries(
    Object.entries(response).map(([key, values]) => [key, Object.freeze([...values].sort())])
  ),...(requiresSourceReview?{requiresSourceReview:true}:{})});
}

// Condition-aware ability checks require a visibility fact. The lower-level
// roll-mode reducer still combines the explicitly supplied modifiers, as used
// by saved Counterspell checks and other specialized command contexts.
export function getAbilityCheckEffectContext({effects=[],ability="",fearSourceVisible=null}={}) {
  if(fearSourceVisible!==null&&typeof fearSourceVisible!=='boolean')throw Error('Confirm whether at least one fear source is visible.');
  const frightened=effect=>effect?.type==='condition'&&(effect.definitionId||effect.id)==='frightened';
  const rows=Array.isArray(effects)?effects:[];
  const hasFear=rows.some(frightened);
  const active=rows.filter(effect=>!frightened(effect)||fearSourceVisible===true);
  return Object.freeze({rollMode:resolveRollMode('ability-check',active,{ability}),needsReview:hasFear&&fearSourceVisible===null});
}

export function calculateEffectModifiers({ base = {}, effects = [], ability = "", fearSourceVisible = null } = {}) {
  const abilityCheck=getAbilityCheckEffectContext({effects,ability,fearSourceVisible});
  return Object.freeze({
    ac: resolveNumericEffectValue("ac", base.ac, effects),
    speed: hasEffectRestriction("movement-restriction",effects)?0:Math.max(0, resolveNumericEffectValue("speed", base.speed, effects)),
    damageBonus: resolveNumericEffectValue("damage-bonus", base.damageBonus, effects),
    attackRoll: resolveRollMode("attack-roll", effects),
    abilityCheck: abilityCheck.rollMode,
    abilityCheckNeedsReview: abilityCheck.needsReview,
    savingThrow: resolveRollMode("saving-throw", effects, { ability }),
    movementRestricted: hasEffectRestriction("movement-restriction", effects),
    actionRestricted: hasEffectRestriction("action-restriction", effects),
    reactionRestricted: hasEffectRestriction("reaction-restriction", effects),
    damage: collectDamageResponses(effects)
  });
}
