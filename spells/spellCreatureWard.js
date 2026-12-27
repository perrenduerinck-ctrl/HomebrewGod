import {validDefenseReview} from './spellDefenseResolution.js';
import {creatureWardInteraction} from './spellDefenses.js';
import {conditionActorKey,conditionEffectMatchesToken} from '../effects/conditionSourceRules.js';
import {getEffectExpirationReason} from '../effects/effectDuration.js';
export function creatureWardsForRecipient({actor={},token={},effects=[],context=null}={}){
 const rows=[];
 for(const effect of effects){
  if(!conditionEffectMatchesToken(effect,token)||context&&getEffectExpirationReason(effect,context))continue;
  const spell=effect.spell||effect.timing?.spell||{};
  if(spell.defense?.profile?.kind!=='creature-ward')continue;
  if(actor.visibility==='dm'||token.visibility==='dm'||token.collection==='dmTokens'||token.spellForm||actor.combat?.activeSpellForm||actor.spellcasting?.activeSpellForm)throw Error('This creature ward needs separate DM review for its current body or visibility.');
  const review=spell.defenseReview;
  if(effect.type!=='buff'||spell.defenseNeedsReview||spell.defense.version!==1||!validDefenseReview(review,spell.defense.profile)||!review.eligible||review.targetActorKey!==conditionActorKey(token)||review.targetTokenId!==effect.targetTokenId||review.sourceActorKey!==spell.sourceActorKey||review.sourceTokenId!==effect.sourceId)throw Error('This saved creature ward needs DM review before its protection can apply.');
  rows.push(effect);
 }
 return rows;
}
export function creatureWardAttackContext({attacker={},attackerToken={},target={},targetToken={},targetEffects=[],timingContext=null,sourceCreatureType=''}={}){
 const wards=creatureWardsForRecipient({actor:target,token:targetToken,effects:targetEffects,context:timingContext});
 const interactions=wards.map(effect=>({effectId:effect.id,...creatureWardInteraction(effect.spell.defense.profile,{kind:'attack',sourceActor:attacker,sourceToken:attackerToken,sourceCreatureType})}));
 return {disadvantage:interactions.some(row=>row.attackDisadvantage),needsReview:interactions.some(row=>row.needsReview),interactions};
}
