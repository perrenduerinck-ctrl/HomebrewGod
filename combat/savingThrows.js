import {savingThrowConsumedEffectIds} from './savingThrowConsumption.js';
import {getRollDiceModifiers,resolveRollDice,validRecordedRollDice,recordedRollDiceTotal,describeRecordedRollDice} from './rollDiceModifiers.js';
import {conditionEffects} from '../effects/combatRules.js';
import {resolveRollMode,resolveNumericEffectValue} from '../effects/effectModifiers.js';
const abilities=new Set(['str','dex','con','int','wis','cha']);
const finiteBonus=value=>Number.isInteger(value)&&Math.abs(value)<=100;
export function getSavingThrowContext({ability,actor={},token={},effects=[],bonus=null}={}) {
 if(!abilities.has(ability))throw new Error('Choose a valid saving throw ability.');
 const active=[...conditionEffects(actor,token),...effects],conditions=new Set(active.filter(e=>e.type==='condition').map(e=>e.definitionId||e.id));
 const automaticFailure=['str','dex'].includes(ability)&&['paralyzed','petrified','stunned','unconscious'].some(id=>conditions.has(id));
 return {consumeEffectIds:savingThrowConsumedEffectIds(active,ability),bonusDice:getRollDiceModifiers(active,'saving-throw-die',{ability}),ability,automaticFailure,rollMode:resolveRollMode('saving-throw',active,{ability}),bonus:finiteBonus(bonus)?resolveNumericEffectValue('saving-throw',bonus,active,{ability}):null,notes:automaticFailure?['An active condition automatically fails this '+ability.toUpperCase()+' saving throw.']:[]};
}
export function resolveSavingThrow({dice,dc,context,rollMode='auto',extraDice=[]}) {
 if(!Number.isInteger(dc)||dc<1||dc>100)throw new Error('Confirm the saving throw DC.');
 if(context.automaticFailure)return {ability:context.ability,mode:'automatic-failure',dice:[],natural:null,bonus:context.bonus,total:null,dc,outcome:'failed-save',notes:[...context.notes]};
 if(!finiteBonus(context.bonus))throw new Error('Confirm the target saving throw bonus.');
 if(!Array.isArray(dice)||dice.length!==2||dice.some(n=>!Number.isInteger(n)||n<1||n>20))throw new Error('Two saved d20 results are required.');
 const mode=rollMode==='auto'?context.rollMode:rollMode;if(!['normal','advantage','disadvantage'].includes(mode))throw new Error('Choose a valid saving throw roll mode.');
 const natural=mode==='advantage'?Math.max(...dice):mode==='disadvantage'?Math.min(...dice):dice[0],total=natural+context.bonus+resolveRollDice(context.bonusDice,extraDice);
 // Ordinary ability saves do not automatically succeed/fail on natural 20/1.
 return {ability:context.ability,mode,dice:[...dice],natural,bonus:context.bonus,total,dc,outcome:total>=dc?'saved':'failed-save',notes:[...context.notes,...extraDice.map(d=>describeRecordedRollDice([d]))],...(extraDice.length?{extraDice}:{} )};
}
export function validSavedSavingThrows(value,targetIds=[]) {
 if(value==null)return true;
 return typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length<=24&&Object.entries(value).every(([id,r])=>targetIds.includes(id)&&r&&(r.savingThrowEventId===undefined||typeof r.savingThrowEventId==='string'&&r.savingThrowEventId.length>0&&r.savingThrowEventId.length<=1000)&&(r.consumedEffectIds===undefined||Array.isArray(r.consumedEffectIds)&&r.consumedEffectIds.length<=100&&new Set(r.consumedEffectIds).size===r.consumedEffectIds.length&&r.consumedEffectIds.every(value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/')))&&validRecordedRollDice(r.extraDice,'saving-throw-die')&&abilities.has(r.ability)&&Number.isInteger(r.dc)&&r.dc>=1&&r.dc<=100&&Array.isArray(r.notes)&&r.notes.length<=50&&r.notes.every(n=>typeof n==='string'&&n.length<=1000)&&(r.mode==='automatic-failure'?(!r.extraDice||r.extraDice.length===0)&&r.outcome==='failed-save'&&r.natural===null&&r.total===null&&(r.bonus===null||finiteBonus(r.bonus))&&Array.isArray(r.dice)&&r.dice.length===0:['normal','advantage','disadvantage'].includes(r.mode)&&Array.isArray(r.dice)&&r.dice.length===2&&r.dice.every(n=>Number.isInteger(n)&&n>=1&&n<=20)&&r.natural===(r.mode==='advantage'?Math.max(...r.dice):r.mode==='disadvantage'?Math.min(...r.dice):r.dice[0])&&finiteBonus(r.bonus)&&r.total===r.natural+r.bonus+recordedRollDiceTotal(r.extraDice)&&r.outcome===(r.total>=r.dc?'saved':'failed-save')));
}
