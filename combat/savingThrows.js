import {optionalRollBonuses,optionalRollPreview,resolveOptionalRollChoice} from './optionalRollBonuses.js';
import {savingThrowCover,validSavingThrowCover} from './savingThrowCover.js';
import {savingThrowConsumedEffectIds} from './savingThrowConsumption.js';
import {getRollDiceModifiers,resolveRollDice,describeRecordedRollDice} from './rollDiceModifiers.js';
import {activeCombatEffects} from '../effects/combatRules.js';
import {resolveRollMode,resolveNumericEffectValue} from '../effects/effectModifiers.js';
const abilities=new Set(['str','dex','con','int','wis','cha']);
const finiteBonus=value=>Number.isInteger(value)&&Math.abs(value)<=100;
export function getSavingThrowContext({ability,actor={},token={},effects=[],bonus=null,coverBonus=0,ignoreCover=false,automaticSuccessConditions=[]}={}) {
 if(!abilities.has(ability))throw new Error('Choose a valid saving throw ability.');
 const cover=savingThrowCover({ability,coverBonus,ignoreCover}),active=activeCombatEffects({actor,token,effects}),conditions=new Set(active.filter(e=>e.type==='condition').map(e=>e.definitionId||e.id));
 const automaticFailure=['str','dex'].includes(ability)&&['paralyzed','petrified','stunned','unconscious'].some(id=>conditions.has(id)),base=finiteBonus(bonus)?resolveNumericEffectValue('saving-throw',bonus,active,{ability}):null,total=base===null?null:base+(cover?.appliedBonus||0),notes=automaticFailure?['An active condition automatically fails this '+ability.toUpperCase()+' saving throw.']:[];
 if(cover&&total!==null&&!finiteBonus(total))throw Error('The saving throw bonus including declared cover is outside the supported range.');
 if(cover)notes.push(cover.ignored?'This spell grants no cover benefit on its Dexterity save; declared +'+cover.declaredBonus+' cover adds +0.':'The DM declared a +'+cover.appliedBonus+' cover bonus for this Dexterity save.');
 if(!Array.isArray(automaticSuccessConditions)||automaticSuccessConditions.some(id=>id!=='deafened'))throw Error('Review the automatic saving throw rule.');
 const automaticSuccessCondition=automaticSuccessConditions.find(id=>conditions.has(id));
 if(automaticSuccessCondition&&automaticFailure)throw Error('The automatic saving throw rules conflict. Record a DM ruling.');
 if(automaticSuccessCondition)notes.push('This spell automatically succeeds against a deafened target.');
 const optionalBonuses=optionalRollBonuses(effects,'saving-throw');
 return {...(automaticSuccessCondition?{automaticSuccess:true,automaticSuccessCondition}:{}),...(optionalBonuses.length?{optionalBonuses}:{}),consumeEffectIds:savingThrowConsumedEffectIds(active,ability),bonusDice:getRollDiceModifiers(active,'saving-throw-die',{ability}),ability,automaticFailure,rollMode:resolveRollMode('saving-throw',active,{ability}),bonus:total,notes,...(cover?{cover}:{} )};
}
export function resolveSavingThrow({dice,dc,context,rollMode='auto',extraDice=[],optionalChoice=null,allowUnknownDc=false}) {
 if(!validSavingThrowCover(context.cover,context.ability))throw Error('Review the saving throw cover declaration.');
 if(!((allowUnknownDc||context.automaticSuccess)&&dc===null)&&(!Number.isInteger(dc)||dc<1||dc>100))throw new Error('Confirm the saving throw DC.');
 if(context.automaticSuccess){if(optionalChoice)throw Error('Automatic success has no roll on which to spend this bonus.');return {ability:context.ability,mode:'automatic-success',automaticSuccessCondition:context.automaticSuccessCondition,dice:[],natural:null,bonus:context.bonus,total:null,dc,outcome:'saved',notes:[...context.notes]};}
 if(context.automaticFailure&&optionalChoice)throw Error('An automatic failure has no saving throw roll on which to spend this bonus.');
 if(context.automaticFailure)return {ability:context.ability,mode:'automatic-failure',dice:[],natural:null,bonus:context.bonus,total:null,dc,outcome:'failed-save',notes:[...context.notes],...(context.cover?{cover:{...context.cover}}:{})};
 if(!finiteBonus(context.bonus))throw new Error('Confirm the target saving throw bonus.');
 if(!Array.isArray(dice)||dice.length!==2||dice.some(n=>!Number.isInteger(n)||n<1||n>20))throw new Error('Two saved d20 results are required.');
 const mode=rollMode==='auto'?context.rollMode:rollMode;if(!['normal','advantage','disadvantage'].includes(mode))throw new Error('Choose a valid saving throw roll mode.');
 const chosen=resolveOptionalRollChoice(optionalRollPreview({kind:'saving-throw',ability:context.ability,bonus:context.bonus,dc,mode,bonusDice:context.bonusDice,optionalBonuses:context.optionalBonuses||[],notes:context.notes}),optionalChoice);
 if(chosen){dice=chosen.dice;extraDice=chosen.extraDice;}
 const descriptors=chosen?[...context.bonusDice,...(context.optionalBonuses||[]).filter(row=>chosen.metadata.usedEffectIds.includes(row.effectId))]:context.bonusDice;
 const natural=mode==='advantage'?Math.max(...dice):mode==='disadvantage'?Math.min(...dice):dice[0],total=natural+context.bonus+resolveRollDice(descriptors,extraDice);
 // Ordinary ability saves do not automatically succeed/fail on natural 20/1.
 return {...(chosen?{optionalBonus:chosen.metadata}:{}),ability:context.ability,mode,dice:[...dice],natural,bonus:context.bonus,total,dc,outcome:dc===null?'unresolved':total>=dc?'saved':'failed-save',notes:[...context.notes,...extraDice.map(d=>describeRecordedRollDice([d]))],...(extraDice.length?{extraDice}:{} ),...(context.cover?{cover:{...context.cover}}:{})};
}
// An externally supplied outcome has no app-generated d20 or total.
export function createExternalSavingThrow({ability,dc=null,outcome,context,acknowledgeModifiers=false,overrideAutomaticFailure=false,overrideAutomaticSuccess=false,overrideReason='',acknowledgeCoverRule=false,acknowledgeOptionalBonus=false}){
 if(!abilities.has(ability)||dc!==null&&(!Number.isInteger(dc)||dc<1||dc>100)||!['saved','failed-save'].includes(outcome))throw Error('Choose a valid external saving throw result and DC.');
 if(!validSavingThrowCover(context.cover,ability))throw Error('Review the saving throw cover declaration.');
 if(context.automaticSuccess){if(outcome==='saved')return resolveSavingThrow({dice:null,dc,context});if(overrideAutomaticSuccess!==true||typeof overrideReason!=='string'||!overrideReason.trim()||overrideReason.length>500)throw Error('This target automatically succeeds. Record a DM override reason to change that automatic success.');}
 if(context.cover?.ignored&&acknowledgeCoverRule!==true)throw Error('Confirm that this external saving throw gained no cover bonus.');
 if(context.optionalBonuses?.length&&acknowledgeOptionalBonus!==true)throw Error('Confirm that the external save declined its optional bonus, or use and record that bonus before applying this outcome.');
 const notes=['Saving throw outcome supplied by the DM; no dice or total were generated by the app.',...(context.notes||[]).filter(note=>/cover/i.test(note))];
 if(context.automaticSuccess)notes.push('DM override of automatic success: '+overrideReason.trim());
 if(context.automaticFailure){if(outcome==='saved'){if(overrideAutomaticFailure!==true||typeof overrideReason!=='string'||!overrideReason.trim()||overrideReason.length>500)throw Error('This condition automatically fails the saving throw. Record a DM override reason to change it.');notes.push('DM override of automatic failure: '+overrideReason.trim());}else notes.push('An active condition automatically failed this saving throw.');}
 if((!context.automaticFailure||outcome==='saved')&&(context.bonusDice.length||context.consumeEffectIds.length)&&acknowledgeModifiers!==true)throw Error('Confirm that this external saving throw used its extra-die and next-save effects, or record a saving throw first.');
 if(!context.automaticFailure||outcome==='saved')notes.push(...context.bonusDice.map(d=>'External saving throw acknowledged '+d.name+' d'+d.sides+'.'));
 return {external:true,externalVersion:1,ability,mode:'external',dice:[],natural:null,bonus:null,total:null,dc,outcome,notes,...(context.cover?{cover:{...context.cover}}:{})};
}
export {validSavedSavingThrows} from './savedSavingThrowValidation.js';
