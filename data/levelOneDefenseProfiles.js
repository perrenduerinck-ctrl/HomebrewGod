export const LEVEL_ONE_DEFENSE_PROFILES=Object.freeze({
 'mage-armor':Object.freeze({version:1,kind:'base-armor',durationSeconds:28800,concentration:false,requiresWilling:true,requiresTouch:true,baseArmorClass:13,ability:'dex',requiresUnarmored:true,endsOnArmor:true,casterDismissalAction:true}),
 'protection-from-evil-and-good':Object.freeze({version:1,kind:'creature-ward',durationSeconds:600,concentration:true,requiresWilling:true,requiresTouch:true,creatureTypes:Object.freeze(['aberration','celestial','elemental','fey','fiend','undead']),conditions:Object.freeze(['charmed','frightened','possessed']),incomingAttackDisadvantage:true,newConditionImmunity:true,existingConditionSaveAdvantage:true})
});
