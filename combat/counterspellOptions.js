import {COUNTERSPELL_2014_PROFILE,validInterruptionSpellDefinition} from '../data/spellInterruptionProfiles.js';
import { getReactionSpellOptions, payReactionSpell } from './reactionSpellOptions.js';

// A copied definition carries its own explicit interruption profile.
export function getCounterspellProfile(spell = {}) {
  const explicit = spell.behavior?.params?.interruption;
  const profile = explicit || (spell.id === 'counterspell' && spell.behavior == null ? COUNTERSPELL_2014_PROFILE : null);
  if(!validInterruptionSpellDefinition(spell,profile)||explicit&&(spell.behavior.version!==1||spell.behavior?.presets?.length!==1||spell.behavior.presets[0]!=='spell-interruption'||Object.keys(spell.behavior.params).some(key=>!['interruption','manualRules'].includes(key))))return null;
  return structuredClone(profile);
}
export function getCounterspellOptions(options) {
  return getReactionSpellOptions({ ...options, catalogIds: ['counterspell'], profileKey: 'interruption', getProfile: getCounterspellProfile });
}
export const payCounterspell = payReactionSpell;
