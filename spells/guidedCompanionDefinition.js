import {baseSpellDurationSeconds} from './spellDuration.js';
import {validGuidedCompanionMode} from './guidedCompanion.js';

export function validGuidedCompanionDefinition(spell, profile) {
  if (profile?.version !== 3) return true;
  return spell.level === 1 && /^1 action$/i.test(spell.castingTime || '') && /^60 (?:feet|foot|ft\.?)$/i.test(spell.range || '') && spell.targeting?.range?.type === 'distance' && spell.targeting.range.feet === 60 && spell.targeting.target?.type === 'point' && spell.targeting.area === null && spell.placementOnly === true && !spell.concentration && !spell.targeting.duration?.concentration && baseSpellDurationSeconds(spell) === 3600 && baseSpellDurationSeconds({duration:spell.duration}) === 3600 && !spell.targeting.save && !spell.targeting.attack && !spell.attackType && !spell.saveAbility && !spell.damageDice && !spell.healingDice && !spell.condition && !['damage','healing','conditions','effects','summonForms'].some(key => Array.isArray(spell[key]) && spell[key].length) && !Object.keys(spell.temporaryHpBySlotLevel || {}).length && profile.maxActive === null && profile.recastEndsExisting === false && profile.modes?.length === 1 && profile.modes.every(validGuidedCompanionMode);
}
