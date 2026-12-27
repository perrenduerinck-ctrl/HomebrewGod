// Draft shared profiles. These are not executable recipes until their casting,
// target review, effect and cleanup paths pass individual acceptance.
const profile=value=>Object.freeze({...value,exclusions:Object.freeze(value.exclusions)});
export const LEVEL_ONE_HIT_POINT_PROFILES=Object.freeze({
 sleep:profile({version:1,baseLevel:1,baseDice:5,die:8,dicePerSlot:2,conditionId:'unconscious',exclusions:['unconscious','undead','charm-immunity','magical-sleep-immunity'],ending:'damage-or-wake-action'}),
 'color-spray':profile({version:1,baseLevel:1,baseDice:6,die:10,dicePerSlot:2,conditionId:'blinded',exclusions:['unconscious','cannot-see'],ending:'source-next-turn-end'})
});
