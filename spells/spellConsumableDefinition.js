import {validSpellConsumableMode} from './spellConsumables.js';
export function validSpellConsumableDefinition(spell,profile){
 if(profile?.version!==4)return true;
 return spell.level===1&&/^1 action$/i.test(spell.castingTime||'')&&/^Touch$/i.test(spell.range||'')&&/^Instantaneous$/i.test(spell.duration||'')&&spell.targeting?.range?.type==='touch'&&spell.targeting.target?.type==='self'&&spell.targeting.area===null&&spell.targeting.duration?.type==='instantaneous'&&!spell.concentration&&!spell.ritual&&!spell.targeting.save&&!spell.targeting.attack&&!spell.attackType&&!spell.saveAbility&&!spell.damageDice&&!spell.healingDice&&!spell.condition&&!['damage','healing','conditions','effects','summonForms'].some(key=>Array.isArray(spell[key])&&spell[key].length)&&!Object.keys(spell.temporaryHpBySlotLevel||{}).length&&profile.maxActive===null&&profile.recastEndsExisting===false&&profile.modes?.length===1&&profile.modes.every(validSpellConsumableMode);
}
