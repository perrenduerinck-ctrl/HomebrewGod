import {optionalRollPreview,resolveOptionalRollChoice,validOptionalRollMetadata} from './optionalRollBonuses.js';
import {validRecordedRollDice,recordedRollDiceTotal} from './rollDiceModifiers.js';
export function resolveExternalOptionalCheck({kind,context,externalTotal,dc=null,acknowledgeContext=false,optionalChoice=null}){
 if(!['ability-check','saving-throw'].includes(kind)||!Number.isInteger(externalTotal)||Math.abs(externalTotal)>300||acknowledgeContext!==true)throw Error('Confirm the original external check total, including its conditions and other dice.');
 if(context.automaticFailure)throw Error('This save automatically fails; there is no rolled saving throw on which to spend an optional die.');
 if(dc!==null&&(!Number.isInteger(dc)||dc<1||dc>100))throw Error('Use a known DC from 1 to 100, or leave it unknown.');
 const notes=['The DM recorded the original external total, including conditions and other modifiers. Only the chosen one-use bonus dice were rolled by the app.'];
 const choice=resolveOptionalRollChoice(optionalRollPreview({kind,ability:context.ability,bonus:0,dc,mode:'external',bonusDice:[],optionalBonuses:context.optionalBonuses,notes,externalTotal}),optionalChoice);
 if(!choice)throw Error('Choose an active optional bonus for this external check.');
 const total=externalTotal+recordedRollDiceTotal(choice.extraDice),outcome=dc===null?'unresolved':kind==='saving-throw'?total>=dc?'saved':'failed-save':total>=dc?'success':'failure';
 return {external:true,externalVersion:2,ability:context.ability,mode:'external',dice:[],natural:null,bonus:null,externalTotal,total,dc,outcome,notes,extraDice:choice.extraDice,optionalBonus:choice.metadata};
}
export function validExternalOptionalCheck(roll,kind){
 return Boolean(roll&&roll.external===true&&roll.externalVersion===2&&roll.mode==='external'&&['str','dex','con','int','wis','cha'].includes(roll.ability)&&Array.isArray(roll.dice)&&roll.dice.length===0&&roll.natural===null&&roll.bonus===null&&Number.isInteger(roll.externalTotal)&&Math.abs(roll.externalTotal)<=300&&
  validRecordedRollDice(roll.extraDice,kind+'-die')&&validOptionalRollMetadata(roll.optionalBonus,roll.extraDice,kind)&&roll.total===roll.externalTotal+recordedRollDiceTotal(roll.extraDice)&&
  (roll.dc===null?roll.outcome==='unresolved':Number.isInteger(roll.dc)&&roll.dc>=1&&roll.dc<=100&&roll.outcome===(kind==='saving-throw'?roll.total>=roll.dc?'saved':'failed-save':roll.total>=roll.dc?'success':'failure')));
}
