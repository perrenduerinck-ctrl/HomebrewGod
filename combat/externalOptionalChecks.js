import {optionalRollBonuses,optionalRollPreview,resolveOptionalRollChoice,validOptionalRollMetadata} from './optionalRollBonuses.js';
import {validRecordedRollDice,recordedRollDiceTotal} from './rollDiceModifiers.js';
export function resolveExternalOptionalCheck({kind,context,externalTotal,dc=null,acknowledgeContext=false,acknowledgeDeathRules=false,optionalChoice=null}){
 if(!['ability-check','saving-throw'].includes(kind)||!Number.isInteger(externalTotal)||Math.abs(externalTotal)>300||acknowledgeContext!==true)throw Error('Confirm the original external check total, including its conditions and other dice.');
 if(context.automaticFailure)throw Error('This save automatically fails; there is no rolled saving throw on which to spend an optional die.');
 if(dc!==null&&(!Number.isInteger(dc)||dc<1||dc>100))throw Error('Use a known DC from 1 to 100, or leave it unknown.');
 const death=context.ability==='death';
 if(death&&(kind!=='saving-throw'||dc!==null||acknowledgeDeathRules!==true))throw Error('For a death save, confirm manual natural-1/20 and death-save counter resolution; leave the DC empty.');
 const notes=['The DM recorded the original external total, including conditions and other modifiers. Only the chosen one-use bonus dice were rolled by the app.'];
 if(death)notes.push('Death saving throw: the DM resolves natural 1/20, successes/failures, stability and recovery manually using the original d20. This receipt changes no HP or death-save counters.');
 const choice=resolveOptionalRollChoice(optionalRollPreview({kind,ability:context.ability,bonus:0,dc,mode:'external',bonusDice:[],optionalBonuses:context.optionalBonuses,notes,externalTotal}),optionalChoice);
 if(!choice)throw Error('Choose an active optional bonus for this external check.');
 const total=externalTotal+recordedRollDiceTotal(choice.extraDice),outcome=dc===null?'unresolved':kind==='saving-throw'?total>=dc?'saved':'failed-save':total>=dc?'success':'failure';
 return {external:true,externalVersion:death?3:2,...(death?{deathRulesAcknowledged:true}:{}),ability:context.ability,mode:'external',dice:[],natural:null,bonus:null,externalTotal,total,dc,outcome,notes,extraDice:choice.extraDice,optionalBonus:choice.metadata};
}
export function validExternalOptionalCheck(roll,kind){
 return Boolean(roll&&roll.external===true&&(roll.externalVersion===2&&['str','dex','con','int','wis','cha'].includes(roll.ability)||roll.externalVersion===3&&roll.ability==='death'&&kind==='saving-throw'&&roll.deathRulesAcknowledged===true&&roll.dc===null)&&roll.mode==='external'&&Array.isArray(roll.dice)&&roll.dice.length===0&&roll.natural===null&&roll.bonus===null&&Number.isInteger(roll.externalTotal)&&Math.abs(roll.externalTotal)<=300&&
  validRecordedRollDice(roll.extraDice,kind+'-die')&&validOptionalRollMetadata(roll.optionalBonus,roll.extraDice,kind)&&roll.total===roll.externalTotal+recordedRollDiceTotal(roll.extraDice)&&
  (roll.dc===null?roll.outcome==='unresolved':Number.isInteger(roll.dc)&&roll.dc>=1&&roll.dc<=100&&roll.outcome===(kind==='saving-throw'?roll.total>=roll.dc?'saved':'failed-save':roll.total>=roll.dc?'success':'failure')));
}

export function getExternalDeathSaveContext(effects=[]){
 return {ability:'death',optionalBonuses:optionalRollBonuses(effects,'saving-throw'),automaticFailure:false,bonusDice:[],consumeEffectIds:[],notes:[]};
}
