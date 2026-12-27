import {projectMageArmorEffects} from '../spells/spellDefenseResolution.js';
import {calculateEffectModifiers} from './effectModifiers.js';
import {getEffectExpirationReason} from './effectDuration.js';
export function resolveCombatArmorClass({actor={},token={},effects=[],normalBaseAc,context=null}={}){
 const base=normalBaseAc??(Number(token.armorClass??actor.combat?.armorClass??actor.armorClass??actor.ac)||0);
 const active=context?effects.filter(effect=>!getEffectExpirationReason(effect,context)):effects;
 const projected=projectMageArmorEffects({actor,token,effects:active,normalBaseAc:base});
 return {armorClass:calculateEffectModifiers({base:{ac:projected.baseAc},effects:active}).ac,baseAc:projected.baseAc,projections:projected.projections,needsReview:false,reason:projected.projections.length?'Active Mage Armor base formula, followed by other AC bonuses.':''};
}
export function previewCombatArmorClass(options){try{return resolveCombatArmorClass(options);}catch(error){return {armorClass:null,needsReview:true,reason:error.message};}}
