import {rollSpellDice,validSavedSpellDiceRoll} from '../spells/spellDice.js';
import {DAMAGE_TYPES} from './damageResponses.js';
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const note=value=>typeof value==='string'&&value.trim().length>=10&&value.length<=500;
const dice=value=>typeof value==='string'&&/^(?:[1-9]|[1-9]\d)d(?:[2-9]|[1-9]\d{1,2})$/.test(value);
export function captureBaseWeaponDamage(stats,item,choice,random=Math.random){
 if(!choice||typeof choice!=='object'||Object.keys(choice).some(key=>!['mode','reviewed','note'].includes(key))||!['one-hand','two-hand'].includes(choice.mode)||choice.reviewed!==true||!note(choice.note))throw Error('Choose the actual weapon grip and confirm base damage and any separate riders.');
 if(!id(item?.id)||!stats)throw Error('Identify the actual saved weapon before capturing damage.');
 if(choice.mode==='two-hand'&&(item.ranged===true||!stats.versatileDamageDice&&item.twoHanded!==true))throw Error('This weapon has no supported two-handed damage mode.');
 if(choice.mode==='one-hand'&&item.twoHanded===true)throw Error('This weapon requires its two-handed damage mode.');
 const selected=choice.mode==='two-hand'&&stats.versatileDamageDice?stats.versatileDamageDice:stats.damageDice;
 if(!dice(selected)||!Number.isInteger(stats.damageModifier)||Math.abs(stats.damageModifier)>100||!DAMAGE_TYPES.includes(item.damageType))throw Error('Record supported weapon dice, modifier and damage type, or keep this attack on manual damage.');
 const formula=selected+(stats.damageModifier>0?'+'+stats.damageModifier:stats.damageModifier<0?String(stats.damageModifier):''),base=rollSpellDice(formula,random),criticalRoll=rollSpellDice(selected,random);
 return {snapshot:{version:1,itemId:item.id,itemName:String(item.name||item.id).slice(0,120),mode:choice.mode,ability:stats.abilityId,formula,dice:selected,modifier:stats.damageModifier,damageType:item.damageType,magical:stats.magical===true,heldWeaponEnchantmentId:stats.heldWeaponEnchantmentId||'',reviewNote:choice.note.trim()},component:{...base,damageType:item.damageType,criticalBonus:criticalRoll.total,criticalRoll}};
}
export function validBaseWeaponDamage(snapshot,component){
 const keys=['version','itemId','itemName','mode','ability','formula','dice','modifier','damageType','magical','heldWeaponEnchantmentId','reviewNote'];
 return Boolean(snapshot&&typeof snapshot==='object'&&!Array.isArray(snapshot)&&Object.keys(snapshot).length===keys.length&&Object.keys(snapshot).every(key=>keys.includes(key))&&snapshot.version===1&&id(snapshot.itemId)&&typeof snapshot.itemName==='string'&&snapshot.itemName.length<=120&&['one-hand','two-hand'].includes(snapshot.mode)&&['str','dex','con','int','wis','cha'].includes(snapshot.ability)&&dice(snapshot.dice)&&Number.isInteger(snapshot.modifier)&&Math.abs(snapshot.modifier)<=100&&snapshot.formula===snapshot.dice+(snapshot.modifier>0?'+'+snapshot.modifier:snapshot.modifier<0?String(snapshot.modifier):'')&&DAMAGE_TYPES.includes(snapshot.damageType)&&typeof snapshot.magical==='boolean'&&(snapshot.heldWeaponEnchantmentId===''||id(snapshot.heldWeaponEnchantmentId))&&note(snapshot.reviewNote)&&component&&component.formula===snapshot.formula&&component.damageType===snapshot.damageType&&validSavedSpellDiceRoll(component)&&validSavedSpellDiceRoll(component.criticalRoll)&&component.criticalRoll.formula===snapshot.dice&&component.criticalBonus===component.criticalRoll.total);
}
