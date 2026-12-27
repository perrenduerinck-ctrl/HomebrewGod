import {normalizeDefenseMetadata} from './spellDefenseProfile.js';
import {reviewDefenseRecipient,mageArmorBase} from './spellDefenses.js';
import {validDefenseRequest} from './spellDefenseRequest.js';
import {conditionActorKey,conditionEffectMatchesToken} from '../effects/conditionSourceRules.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const note=value=>typeof value==='string'&&value.trim().length>0&&value.length<=1000;
const numericFacts=facts=>[['normalBaseAc',0,100],['dexterityModifier',-10,45],['shieldBonus',0,20]].every(([key,min,max])=>facts[key]===undefined||Number.isInteger(facts[key])&&facts[key]>=min&&facts[key]<=max);
const validFacts=(facts,profile)=>plain(facts)&&numericFacts(facts)&&Object.keys(facts).every(key=>(profile?.kind==='creature-ward'?['willing','touching']:['willing','touching','wearingArmor','normalBaseAc','dexterityModifier','shieldBonus']).includes(key));
function publicBody(actor,token){if(!conditionActorKey(token)||token.visibility==='dm'||token.collection==='dmTokens'||token.spellForm||token.type==='object'||token.sourceType==='object'||token.linkedObjectId||actor.visibility==='dm'||actor.combat?.activeSpellForm||actor.spellcasting?.activeSpellForm)throw Error('Use the original public defense creatures in their current original bodies.');}
export function defenseBodyFacts(actor={}){
 const inventory=Array.isArray(actor.equipment?.items)?actor.equipment.items:[],worn=inventory.filter(item=>item?.equipped===true&&!String(item.containerId||'').trim());
 const numeric=value=>typeof value==='number'?value:typeof value==='string'&&/^[+-]?\d+$/.test(value.trim())?Number(value):null;
 const saved=numeric(actor.abilities?.modifiers?.dex),raw=actor.abilities?.scores?.dex??actor.stats?.dex??actor.abilities?.dex,score=numeric(raw&&typeof raw==='object'?raw.score:raw),modifier=Number.isInteger(saved)&&saved>=-10&&saved<=45?saved:Number.isInteger(score)&&score>=0&&score<=100?Math.floor((score-10)/2):null;
 return {wearingArmor:worn.some(item=>item.baseArmorClass&&item.isShield!==true),dexterityModifier:modifier};
}
export function captureDefenseReview(request,{sourceActor={},sourceToken={},targetActor={},targetToken={},choice={},room={}}={}){
 if(!request.defense||!validDefenseRequest(request))throw Error('Review the saved defense rules before resolving this creature.');
 const target=request.targets[0],expected=target.characterId?'characters:'+target.characterId:'monsters:'+target.monsterId;
 publicBody(sourceActor,sourceToken);publicBody(targetActor,targetToken);
 if(conditionActorKey(sourceToken)!==request.sourceActorKey||sourceToken.id!==request.sourceTokenId||conditionActorKey(targetToken)!==expected||targetToken.id!==target.tokenId)throw Error('The original defense source or recipient changed.');
 const start=request.castingContext?.worldTime;if(!Number.isFinite(start)||!Number.isFinite(room.worldTime)||room.worldTime<start||room.worldTime>=start+request.defense.profile.durationSeconds)throw Error('The original defense duration needs DM review or already ended.');
 if(choice.defenseReviewed!==true||!note(choice.defenseNote)||!validFacts(choice.defenseFacts,request.defense.profile))throw Error('Confirm actual willingness, touch, current armor/AC facts and record the DM review.');
 const armor=request.defense.profile.kind==='base-armor',known=armor?defenseBodyFacts(targetActor):{wearingArmor:false,dexterityModifier:null},facts={...choice.defenseFacts};
 if(known.wearingArmor&&facts.wearingArmor===false)throw Error('This creature is wearing tracked body armor. Review its actual defense eligibility.');
 if(known.dexterityModifier!==null){if(facts.dexterityModifier!==undefined&&facts.dexterityModifier!==known.dexterityModifier)throw Error('The current Dexterity changed. Review its actual base AC.');facts.dexterityModifier=known.dexterityModifier;}
 const eligibility=reviewDefenseRecipient(request.defense.profile,{...facts,note:choice.defenseNote});
 if(eligibility.eligible&&armor)mageArmorBase(request.defense.profile,facts);
 return {version:1,sourceActorKey:request.sourceActorKey,sourceTokenId:request.sourceTokenId,targetActorKey:expected,targetTokenId:targetToken.id,eligible:eligibility.eligible,reason:eligibility.reason,note:choice.defenseNote.trim(),facts};
}
export function validDefenseReview(review,profile){
 if(!plain(review)||Object.keys(review).some(key=>!['version','sourceActorKey','sourceTokenId','targetActorKey','targetTokenId','eligible','reason','note','facts'].includes(key))||review.version!==1||!note(review.note)||!note(review.reason)||typeof review.eligible!=='boolean'||!validFacts(review.facts,profile)||!['sourceActorKey','targetActorKey'].every(key=>/^(characters|monsters):[^/]{1,180}$/.test(review[key]||''))||!['sourceTokenId','targetTokenId'].every(key=>typeof review[key]==='string'&&review[key].length>0&&review[key].length<=180&&!review[key].includes('/')))return false;
 try{const eligibility=reviewDefenseRecipient(profile,{...review.facts,note:review.note});if(eligibility.eligible!==review.eligible)return false;if(review.eligible&&profile.kind==='base-armor')mageArmorBase(profile,review.facts);return true;}catch{return false;}
}
export function projectMageArmorEffects({actor={},token={},effects=[],normalBaseAc}={}){
 const body=defenseBodyFacts(actor),projections=[];let baseAc=Number(normalBaseAc)||0;
 for(const effect of effects){if(!conditionEffectMatchesToken(effect,token))continue;const spell=effect.spell||effect.timing?.spell||{};if(spell.defense===undefined&&!spell.defenseNeedsReview)continue;publicBody(actor,token);
  const profile=spell.defense?.profile,review=spell.defenseReview;
  if(effect.type!=='buff'||spell.defenseNeedsReview||spell.defense?.version!==1||!validDefenseReview(review,profile)||!review.eligible||review.targetActorKey!==conditionActorKey(token)||review.targetTokenId!==effect.targetTokenId||review.sourceActorKey!==spell.sourceActorKey||review.sourceTokenId!==effect.sourceId)throw Error('This saved base-armor defense needs DM review before using its AC.');
  if(profile.kind==='creature-ward')continue;
  const facts={...review.facts,normalBaseAc:Number(normalBaseAc)>0?normalBaseAc:review.facts.normalBaseAc,...(body.dexterityModifier===null?{}:{dexterityModifier:body.dexterityModifier}),wearingArmor:body.wearingArmor||review.facts.wearingArmor},result=mageArmorBase(profile,facts);if(result.active)baseAc=Math.max(baseAc,result.baseAc);projections.push({effectId:effect.id,...result});
 }
 return {baseAc,projections};
}

export function normalizeDefenseEffectMetadata(spell={}){
 const normalized=normalizeDefenseMetadata(spell);if(spell.defense===undefined&&!spell.defenseNeedsReview)return {};
 if(!normalized.defense||!validDefenseReview(spell.defenseReview,normalized.defense.profile))return {defense:null,defenseReview:null,defenseNeedsReview:true};
 return {...normalized,defenseReview:structuredClone(spell.defenseReview)};
}
export function assertDefenseReview(request,targetId,review){
 const target=request.targets?.find(row=>row.tokenId===targetId),expected=target?.characterId?'characters:'+target.characterId:target?.monsterId?'monsters:'+target.monsterId:'';
 if(!validDefenseRequest(request)||!request.defense||!validDefenseReview(review,request.defense.profile)||review.sourceActorKey!==request.sourceActorKey||review.sourceTokenId!==request.sourceTokenId||review.targetActorKey!==expected||review.targetTokenId!==targetId)throw Error('Review the actual defense recipient, willingness, touch and armor facts before applying its effect.');return review;
}
