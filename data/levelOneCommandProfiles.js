const freeze=value=>{for(const child of Object.values(value))if(child&&typeof child==='object')freeze(child);return Object.freeze(value);};
// The actual catalog is 2014. This is not charm, fear or immediate damage.
export const LEVEL_ONE_COMMAND_PROFILES=freeze({
 command:{version:1,kind:'one-word-command',edition:'2014',cost:'action',saveAbility:'wis',concentration:false,rangeFeet:60,pairRangeFeet:30,targetsPerSlot:1,requiresCasterSight:true,requiresUnderstoodLanguage:true,forbidsDirectHarm:true,excludedCreatureTypes:['undead'],trigger:'target-next-turn',ending:'end-target-next-turn',commands:['approach','drop','flee','grovel','halt','custom']}
});
