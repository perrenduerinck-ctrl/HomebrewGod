import {conditionEffects} from '../effects/combatRules.js';
import {conditionEffectMatchesToken} from '../effects/conditionSourceRules.js';
import {getEffectExpirationReason} from '../effects/effectDuration.js';
import {spellTurnReviewReason} from '../effects/spellTurnReviewModel.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
export function validSightFactChoice(value){return plain(value)&&Object.keys(value).every(key=>['value','reason','sense'].includes(key))&&typeof value.value==='boolean'&&typeof value.reason==='string'&&Boolean(value.reason.trim())&&value.reason.length<=1000&&['vision','blindsight','truesight','other'].includes(value.sense);}
function condition(id,actor,token,context={}){
 const effects=[...conditionEffects(actor,token,{inactiveEffectIds:context.inactiveEffectIds||[]}),...(context.effects||[]).filter(effect=>conditionEffectMatchesToken(effect,token)&&!getEffectExpirationReason(effect,context.context||{}))];
 const matches=effects.filter(effect=>effect.type==='condition'&&(effect.definitionId||effect.id)===id);
 return {present:matches.length>0,uncertain:matches.some(effect=>spellTurnReviewReason(effect,context.context||{}))};
}
// A map polygon is not proof of light, intervening objects or special senses.
// The decision is explicit; current physical conditions still constrain it.
export function resolveSpellSightFact({source,actor={},token={},effectContext={},choice,recordedSight}={}){
 const pending=reason=>({needsReview:true,reason});
 if(recordedSight){const {source:recordedBy,...saved}=recordedSight;if(recordedBy!=='dm'||!validSightFactChoice(saved))return pending('Review the recorded sight decision.');if(choice!==undefined&&(!validSightFactChoice(choice)||choice.value!==saved.value||choice.sense!==saved.sense||choice.reason.trim()!==saved.reason))return pending('The saving throw already recorded its sight decision. Review the original receipt instead of replacing it.');return {needsReview:false,fact:{...recordedSight}};}
 if(!source||!source.token||!source.actor)return pending('Review the current caster and its physical visibility before resolving this seen-target spell.');
 if(source.token.visibility==='dm'||source.actor.visibility==='dm')return pending('Resolve this caster through the DM’s private workflow.');
 const blind=condition('blinded',source.actor,source.token,source.effectContext),invisible=condition('invisible',actor,token,effectContext);
 if(blind.uncertain||invisible.uncertain)return pending('Review the sight-affecting condition’s turn ending before recording visibility.');
 if(!validSightFactChoice(choice))return pending('The DM must confirm whether the caster can see this target, choose the sense used, and record the visibility reason (light, walls and any special-sense limits).');
 if(choice.value&&blind.present&&['vision','truesight'].includes(choice.sense))return pending('The caster is blinded. Ordinary vision and truesight cannot establish sight; confirm a qualifying nonvisual special sense and its limits, or record that the caster cannot see the target.');
 if(choice.value&&invisible.present&&choice.sense==='vision')return pending('The target is invisible. Confirm a qualifying special sense and its limits, or record that the caster cannot see the target.');
 return {needsReview:false,fact:{value:choice.value,source:'dm',sense:choice.sense,reason:choice.reason.trim()}};
}
