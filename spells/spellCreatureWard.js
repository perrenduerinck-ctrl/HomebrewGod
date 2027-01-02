import {clearConcentrationForSpell} from '../combat/concentrationChecks.js';
import {validDefenseReview} from './spellDefenseResolution.js';
import {creatureWardInteraction} from './spellDefenses.js';
import {conditionActorKey,conditionEffectMatchesToken} from '../effects/conditionSourceRules.js';
import {getEffectExpirationReason} from '../effects/effectDuration.js';
import {turnBuffConditionImmunities} from './spellTurnBuffProfile.js';
export function creatureWardsForRecipient({actor={},token={},effects=[],context=null}={}){
 const rows=[];
 for(const effect of effects){
  if(!conditionEffectMatchesToken(effect,token)||context&&getEffectExpirationReason(effect,context))continue;
  const spell=effect.spell||effect.timing?.spell||{};
  if(spell.defenseNeedsReview)throw Error('This saved defense needs DM review before its protection can apply.');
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

export function reviewCreatureWardCondition({sourceActor={},sourceToken={},targetActor={},targetToken={},targetEffects=[],conditionId,sourceCreatureType='',sourceReviewNote=''}={}){
 if(turnBuffConditionImmunities(targetEffects,{targetActorKey:conditionActorKey(targetToken),tokenId:targetToken.id}).includes(conditionId))return {prevented:true,notes:['An active spell makes this creature immune to '+conditionId+'.'],wardEffectIds:[]};
 const wards=creatureWardsForRecipient({actor:targetActor,token:targetToken,effects:targetEffects}).filter(effect=>effect.spell.defense.profile.conditions.includes(conditionId));
 if(!wards.length)return {prevented:false,notes:[],wardEffectIds:[]};
 if(sourceCreatureType&&(typeof sourceReviewNote!=='string'||!sourceReviewNote.trim()||sourceReviewNote.length>1000))throw Error('Record the actual source creature type review before resolving this ward.');
 const interactions=wards.map(effect=>({effectId:effect.id,...creatureWardInteraction(effect.spell.defense.profile,{kind:'new-condition',conditionId,sourceActor,sourceToken,sourceCreatureType})}));
 const pending=interactions.find(row=>row.needsReview);if(pending)throw Error(pending.reason);
 const prevented=interactions.some(row=>row.preventCondition);
 return {prevented,wardEffectIds:interactions.filter(row=>row.preventCondition).map(row=>row.effectId),notes:[...(prevented?['The creature ward prevents this new '+conditionId+' condition from the qualifying source.']:['The creature ward does not prevent this condition from the reviewed source type.']),...(sourceCreatureType?['DM source creature type '+sourceCreatureType+': '+sourceReviewNote.trim()]:[])]};
}

export function finishCreatureWardConcentration(state,record){const spell=record.spell||record.timing?.spell||{},review=spell.defenseReview;if(spell.defenseNeedsReview||spell.defense?.profile?.kind!=='creature-ward'||!validDefenseReview(review,spell.defense.profile)||!review.eligible||spell.sourceActorKey!==spell.concentrationActorKey||review.sourceActorKey!==spell.sourceActorKey||review.sourceTokenId!==record.sourceId||review.targetTokenId!==record.targetTokenId||review.targetActorKey!==spell.targetActorKey)return false;return clearConcentrationForSpell(state,spell.id,spell.concentrationStartedAtMillis);}
