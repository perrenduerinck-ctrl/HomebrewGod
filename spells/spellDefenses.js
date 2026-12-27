import {validDefenseProfile} from './spellDefenseProfile.js';
import {getSpellTargetEligibility} from './spellConditionRules.js';
export function reviewDefenseRecipient(profile,{willing,touching,wearingArmor=null,note}={}){
 if(!validDefenseProfile(profile)||typeof willing!=='boolean'||typeof touching!=='boolean'||typeof note!=='string'||!note.trim()||note.length>1000)throw Error('Confirm this actual creature is willing, can be touched and record the DM circumstances.');
 if(!willing||!touching)return {eligible:false,note:note.trim(),reason:!willing?'The creature is not willing.':'The caster cannot touch this creature.'};
 if(profile.kind==='base-armor'&&typeof wearingArmor!=='boolean')throw Error('Confirm whether this creature is wearing body armor; a shield is separate.');
 return {eligible:profile.kind!=='base-armor'||!wearingArmor,note:note.trim(),reason:profile.kind==='base-armor'&&wearingArmor?'Mage Armor cannot affect a creature wearing body armor.':'The actual willing touch recipient is eligible.'};
}
// normalBaseAc already includes the chosen ordinary AC formula, its shield and
// non-spell bonuses. Apply spell AC bonuses only after choosing this base.
export function mageArmorBase(profile,{normalBaseAc,dexterityModifier,shieldBonus,wearingArmor}={}){
 if(!validDefenseProfile(profile)||profile.kind!=='base-armor'||!Number.isInteger(normalBaseAc)||normalBaseAc<0||normalBaseAc>100||!Number.isInteger(dexterityModifier)||dexterityModifier< -10||dexterityModifier>45||!Number.isInteger(shieldBonus)||shieldBonus<0||shieldBonus>20||typeof wearingArmor!=='boolean')throw Error('Review the actual unarmored AC, Dexterity modifier, shield bonus and current armor state.');
 if(wearingArmor)return {active:false,baseAc:normalBaseAc,reason:'Donning body armor ends this original Mage Armor; retain its ending record.'};
 const candidate=profile.baseArmorClass+dexterityModifier+shieldBonus;return {active:true,baseAc:Math.max(normalBaseAc,candidate),mageArmorAc:candidate,higherBaseRetained:normalBaseAc>candidate,reason:'Choose the better unarmored AC formula, then apply separate spell AC bonuses. The formulas do not add together.'};
}
export function creatureWardInteraction(profile,{kind,conditionId='',sourceActor={},sourceToken={},sourceCreatureType='',originalSourceVerified=false}={}){
 if(!validDefenseProfile(profile)||profile.kind!=='creature-ward'||!['attack','new-condition','existing-condition-save'].includes(kind))throw Error('Choose an actual creature-ward interaction.');
 const empty={attackDisadvantage:false,preventCondition:false,saveAdvantage:false};
 if(kind!=='attack'&&!profile.conditions.includes(conditionId))return {...empty,needsReview:false,reason:'This condition is outside this ward; keep its ordinary rules.'};
 if(kind==='existing-condition-save'&&originalSourceVerified!==true)return {...empty,needsReview:true,reason:'Review which actual creature caused the existing effect before granting its saving throw benefit.'};
 const state=getSpellTargetEligibility({rules:{allowedCreatureTypes:profile.creatureTypes},actor:sourceActor,token:sourceToken,choice:sourceCreatureType});
 if(state.needsReview)return {...empty,needsReview:true,reason:'Review the actual source creature type. '+state.reason};
 if(!state.eligible)return {...empty,needsReview:false,reason:'This source creature type is outside this ward.'};
 return {attackDisadvantage:kind==='attack',preventCondition:kind==='new-condition',saveAdvantage:kind==='existing-condition-save',needsReview:false,reason:kind==='attack'?'This qualifying creature attacks the protected recipient with disadvantage.':kind==='new-condition'?'This ward prevents the qualifying source from applying this new condition.':'The original condition remains; this new save against its verified qualifying source has advantage.'};
}
