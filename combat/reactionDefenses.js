import {getReactionSpellOptions,payReactionSpell} from './reactionSpellOptions.js';
import {SPELL_REACTION_PROFILES,validReactionDefenseProfile} from '../data/spellReactionProfiles.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
export {validReactionDefenseProfile} from '../data/spellReactionProfiles.js';
export function getReactionDefenseProfile(spell={}) {
 const behavior=getSpellBehavior(spell),p=behavior.reactionDefense;
 return behavior.supported&&validReactionDefenseProfile(p)?structuredClone(p):null;
}
export function getReactionDefenseOptions(options) {
 return getReactionSpellOptions({...options,catalogIds:Object.keys(SPELL_REACTION_PROFILES),profileKey:'reactionDefense',getProfile:getReactionDefenseProfile});
}
export const payReactionDefense=payReactionSpell;
