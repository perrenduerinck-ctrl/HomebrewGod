import {scopedAbilityCheckEffects} from '../spells/spellSocialInfluence.js';
import {getAbilityCheckEffectContext,resolveNumericEffectValue} from '../effects/effectModifiers.js';
import {getRollDiceModifiers,resolveRollDice,describeRecordedRollDice,validRecordedRollDice,recordedRollDiceTotal} from './rollDiceModifiers.js';
import {optionalRollBonuses,optionalRollPreview,resolveOptionalRollChoice,validOptionalRollMetadata} from './optionalRollBonuses.js';
const abilities=new Set(['str','dex','con','int','wis','cha']);
export function getAbilityCheckContext({ability,bonus,effects=[],fearSourceVisible=null,directedTarget=null}={}){
 if(!abilities.has(ability)||!Number.isInteger(bonus)||Math.abs(bonus)>100)throw Error('Choose the check ability and a whole-number bonus from -100 to 100, including any proficiency.');
 const scoped=scopedAbilityCheckEffects(effects,ability,directedTarget);effects=scoped.effects;
 const mode=getAbilityCheckEffectContext({ability,effects,fearSourceVisible});if(mode.needsReview)throw Error('Confirm whether a fear source is visible for this ability check.');
 const total=resolveNumericEffectValue('ability-check',bonus,effects,{ability});if(!Number.isInteger(total)||Math.abs(total)>100)throw Error('Review the combined ability check bonus.');
 return {ability,bonus:total,rollMode:mode.rollMode,bonusDice:getRollDiceModifiers(effects,'ability-check-die',{ability}),optionalBonuses:optionalRollBonuses(effects,'ability-check'),notes:scoped.notes,...(scoped.applied.length?{scopedBenefits:scoped.applied}:{})};
}
export function resolveAbilityCheck({context,dice,dc=null,extraDice=[],optionalChoice=null}={}){
 if(dc!==null&&(!Number.isInteger(dc)||dc<1||dc>100))throw Error('Use a check DC from 1 to 100, or leave it unknown.');
 const choice=resolveOptionalRollChoice(optionalRollPreview({kind:'ability-check',ability:context.ability,bonus:context.bonus,dc,mode:context.rollMode,bonusDice:context.bonusDice,optionalBonuses:context.optionalBonuses,notes:context.notes}),optionalChoice);
 if(choice){dice=choice.dice;extraDice=choice.extraDice;}
 if(!Array.isArray(dice)||dice.length!==2||dice.some(value=>!Number.isInteger(value)||value<1||value>20))throw Error('Two recorded d20 results are required.');
 const mode=context.rollMode,natural=mode==='advantage'?Math.max(...dice):mode==='disadvantage'?Math.min(...dice):dice[0],descriptors=[...context.bonusDice,...context.optionalBonuses.filter(row=>choice?.metadata.usedEffectIds.includes(row.effectId))];
 const total=natural+context.bonus+resolveRollDice(descriptors,extraDice);
 return {ability:context.ability,mode,dice:[...dice],natural,bonus:context.bonus,total,dc,outcome:dc===null?'unresolved':total>=dc?'success':'failure',notes:[...context.notes,...extraDice.map(row=>describeRecordedRollDice([row]))],...(extraDice.length?{extraDice}:{}),...(choice?{optionalBonus:choice.metadata}:{})};
}
export function validAbilityCheck(roll){
 return Boolean(roll&&abilities.has(roll.ability)&&['normal','advantage','disadvantage'].includes(roll.mode)&&Array.isArray(roll.dice)&&roll.dice.length===2&&roll.dice.every(value=>Number.isInteger(value)&&value>=1&&value<=20)&&
  roll.natural===(roll.mode==='advantage'?Math.max(...roll.dice):roll.mode==='disadvantage'?Math.min(...roll.dice):roll.dice[0])&&Number.isInteger(roll.bonus)&&Math.abs(roll.bonus)<=100&&
  validRecordedRollDice(roll.extraDice,'ability-check-die')&&validOptionalRollMetadata(roll.optionalBonus,roll.extraDice||[],'ability-check')&&roll.total===roll.natural+roll.bonus+recordedRollDiceTotal(roll.extraDice)&&
  (roll.dc===null?roll.outcome==='unresolved':Number.isInteger(roll.dc)&&roll.dc>=1&&roll.dc<=100&&roll.outcome===(roll.total>=roll.dc?'success':'failure')));
}
