export const COUNTERSPELL_2014_PROFILE=Object.freeze({version:1,rules:'legacy-2014',rangeFeet:60,resolution:'slot-or-ability-check',checkBase:10});
export function validCounterspellProfile(profile){
 return Boolean(profile&&typeof profile==='object'&&!Array.isArray(profile)&&Object.keys(profile).every(key=>Object.hasOwn(COUNTERSPELL_2014_PROFILE,key))&&Object.entries(COUNTERSPELL_2014_PROFILE).every(([key,value])=>profile[key]===value));
}
export function validInterruptionSpellDefinition(spell={},profile){
 if(!validCounterspellProfile(profile)||spell.rulesEdition&&String(spell.rulesEdition)!=='2014'||spell.mechanicsEdition&&String(spell.mechanicsEdition)!=='2014'||!Number.isInteger(spell.level)||spell.level<3||spell.level>9||
   !/^1\s+reaction\b/i.test(String(spell.castingTime||'').trim())||!/^60\s*(feet|ft\.?)$/i.test(String(spell.range||'').trim())||!/^instantaneous$/i.test(String(spell.duration||'').trim())||
   spell.concentration||spell.targeting?.duration?.concentration||spell.damage!=null&&(!Array.isArray(spell.damage)||spell.damage.length>0)||spell.healing!=null&&(!Array.isArray(spell.healing)||spell.healing.length>0)||spell.damageDice||spell.healingDice||spell.temporaryHp||Object.keys(spell.temporaryHpBySlotLevel||{}).length||spell.condition||spell.conditions!=null&&(!Array.isArray(spell.conditions)||spell.conditions.length>0)||spell.effects!=null&&(!Array.isArray(spell.effects)||spell.effects.length>0)||spell.placementOnly||spell.followupSaveAbility||spell.healingTiming||spell.areaOfEffect||spell.areaShape||spell.targetType&&spell.targetType!=='creature'||
   spell.attack?.type||spell.targeting?.attack?.type||spell.attackType||spell.save?.ability||spell.targeting?.save?.ability||spell.saveAbility||spell.targeting?.area||
   spell.targeting?.range&&(spell.targeting.range.type!=='distance'||spell.targeting.range.feet!==60)||spell.targeting?.duration&&spell.targeting.duration.type!=='instantaneous'||spell.targeting?.target&&spell.targeting.target.type!=='creature')return false;
 return true;
}
