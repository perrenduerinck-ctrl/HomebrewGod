import { COUNTERSPELL_2014_PROFILE, validCounterspellProfile } from './castInterruptions.js';
import { getReactionSpellOptions, payReactionSpell } from './reactionSpellOptions.js';

// Kept separate from the public catalog coverage until persistence and UI are
// complete. A copied definition must carry an explicit interruption profile.
export function getCounterspellProfile(spell = {}) {
  const explicit = spell.behavior?.params?.interruption;
  const profile = explicit || (spell.id === 'counterspell' && spell.behavior == null ? COUNTERSPELL_2014_PROFILE : null);
  if (!validCounterspellProfile(profile) || spell.rulesEdition && String(spell.rulesEdition) !== '2014' ||
      !Number.isInteger(spell.level) || spell.level < 3 || spell.level > 9 ||
      !/^1\s+reaction$/i.test(String(spell.castingTime || '').trim()) || !/^60\s+feet$/i.test(String(spell.range || '').trim()) ||
      !/^instantaneous$/i.test(String(spell.duration || '').trim()) || spell.concentration || spell.targeting?.duration?.concentration ||
      spell.damage != null && (!Array.isArray(spell.damage) || spell.damage.length > 0) || spell.healing != null && (!Array.isArray(spell.healing) || spell.healing.length > 0) || spell.damageDice || spell.healingDice ||
      spell.attack?.type || spell.targeting?.attack?.type || spell.attackType ||
      spell.save?.ability || spell.targeting?.save?.ability || spell.saveAbility || spell.targeting?.area ||
      spell.targeting?.range && (spell.targeting.range.type!=='distance'||spell.targeting.range.feet!==60) ||
      spell.targeting?.duration && spell.targeting.duration.type!=='instantaneous' ||
      spell.targeting?.target && spell.targeting.target.type!=='creature' ||
      explicit && (spell.behavior.version!==1 || spell.behavior?.presets?.length !== 1 || spell.behavior.presets[0] !== 'spell-interruption' ||
        Object.keys(spell.behavior.params).some(key => !['interruption', 'manualRules'].includes(key)))) return null;
  return structuredClone(profile);
}
export function getCounterspellOptions(options) {
  return getReactionSpellOptions({ ...options, catalogIds: ['counterspell'], profileKey: 'interruption', getProfile: getCounterspellProfile });
}
export const payCounterspell = payReactionSpell;
