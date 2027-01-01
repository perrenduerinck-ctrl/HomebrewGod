const freeze=value=>{for(const child of Object.values(value))if(child&&typeof child==='object')freeze(child);return Object.freeze(value);};
// A turn grant is separate from casting and never heals ordinary HP.
export const LEVEL_ONE_TURN_BUFF_PROFILES=freeze({
 heroism:{version:1,kind:'start-turn-temporary-hp',cost:'action',durationSeconds:60,concentration:true,requiresWilling:true,requiresTouch:true,targetsPerSlot:1,initialGrant:false,trigger:'start-target-turn',amountSource:'original-casting-modifier',minimumAmount:0,conditionImmunities:['frightened'],poolChoice:'keep-or-replace',cleanup:'remove-only-original-owned-pool'}
});
