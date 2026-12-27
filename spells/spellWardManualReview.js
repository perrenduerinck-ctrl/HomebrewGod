import {SPELL_CREATURE_TYPES} from './spellConditionRules.js';
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const key=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
export function validWardManualSourceReview(review,{sourceTokenId,targetTokenId}={}){
 return Boolean(review&&typeof review==='object'&&!Array.isArray(review)&&Object.keys(review).length===8&&Object.keys(review).every(name=>['version','sourceTokenId','targetTokenId','sourceActorKey','targetActorKey','creatureType','note','method'].includes(name))&&review.version===1&&review.method==='manual-condition-source'&&(review.sourceTokenId===''||id(review.sourceTokenId))&&id(review.targetTokenId)&&(review.sourceActorKey===''||key(review.sourceActorKey))&&(review.targetActorKey===''||key(review.targetActorKey))&&[...SPELL_CREATURE_TYPES,'non-creature'].includes(review.creatureType)&&typeof review.note==='string'&&review.note.trim().length>0&&review.note.length<=1000&&(sourceTokenId===undefined||review.sourceTokenId===sourceTokenId)&&(targetTokenId===undefined||review.targetTokenId===targetTokenId));
}
export function normalizeWardManualSourceMetadata(timing={},binding={}){
 if(timing.wardSourceReview===undefined&&!timing.wardSourceReviewNeedsReview)return {};
 return !timing.wardSourceReviewNeedsReview&&validWardManualSourceReview(timing.wardSourceReview,binding)?{wardSourceReview:structuredClone(timing.wardSourceReview)}:{wardSourceReviewNeedsReview:true};
}
