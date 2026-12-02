// Shared defense presets; copied homebrew definitions can supply the same
// bounded profile through behavior.params.reactionDefense.
export const SPELL_REACTION_PROFILES=Object.freeze({
  shield:Object.freeze({version:1,trigger:'hit-or-ward',armorClassBonus:5,wardTag:'force-darts',duration:'until-start-source-turn'})
});

export function validReactionDefenseProfile(p) {
 return p&&p.version===1&&p.trigger==='hit-or-ward'&&Number.isInteger(p.armorClassBonus)&&p.armorClassBonus>=1&&p.armorClassBonus<=20&&p.duration==='until-start-source-turn'&&(!p.wardTag||p.wardTag==='force-darts');
}
