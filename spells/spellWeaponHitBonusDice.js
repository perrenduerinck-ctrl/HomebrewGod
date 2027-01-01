import {rollSpellDice,validSavedSpellDiceRoll} from './spellDice.js';
import {DAMAGE_TYPES} from '../combat/damageResponses.js';
const exact=(value,keys)=>Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key)));
const valid=(formula,damageType,hitKind)=>typeof formula==='string'&&/^[1-9]d(?:4|6|8|10|12)$/.test(formula)&&DAMAGE_TYPES.includes(damageType)&&['hit','critical'].includes(hitKind);

// Shared by persistent weapon buffs and quarry marks. These dice never create
// another attack, action, slot or a second concentration save by themselves.
export function rollWeaponHitBonusDice({formula,damageType,hitKind,random=Math.random}){
 if(!valid(formula,damageType,hitKind))throw Error('Review the actual weapon-hit bonus dice, damage type and hit outcome.');
 const normal=rollSpellDice(formula,random),criticalRoll=rollSpellDice(hitKind==='critical'?formula:'0',random);
 return{...normal,damageType,criticalRoll,criticalBonus:criticalRoll.total};
}
export function validWeaponHitBonusDice(value,{formula,damageType,hitKind}){
 return valid(formula,damageType,hitKind)&&exact(value,['formula','total','rolls','damageType','criticalRoll','criticalBonus'])&&value.formula===formula&&value.damageType===damageType&&validSavedSpellDiceRoll(value)&&validSavedSpellDiceRoll(value.criticalRoll)&&exact(value.criticalRoll,['formula','total','rolls'])&&value.criticalRoll.formula===(hitKind==='critical'?formula:'0')&&value.criticalBonus===value.criticalRoll.total;
}
