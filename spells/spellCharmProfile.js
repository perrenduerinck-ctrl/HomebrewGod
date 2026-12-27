// Pure profile and serialization contract; safe for effect normalization.
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const only=(value,keys)=>plain(value)&&Object.keys(value).length===keys.length&&Object.keys(value).every(key=>keys.includes(key));
export function validCharmProfile(value){
 return only(value,['version','creatureType','maximumIntelligence','durationSeconds','requiresCasterSight','requiresTargetSight','requiresTargetHearing','fightingSaveAdvantage','pairRangeFeet','friendlyAcquaintance','awarenessOnEnd'])&&value.version===1&&['humanoid','beast'].includes(value.creatureType)&&(value.maximumIntelligence===null||Number.isInteger(value.maximumIntelligence)&&value.maximumIntelligence>=0&&value.maximumIntelligence<=30)&&Number.isInteger(value.durationSeconds)&&value.durationSeconds>0&&value.durationSeconds<=86400&&value.requiresCasterSight===true&&['requiresTargetSight','requiresTargetHearing','fightingSaveAdvantage','friendlyAcquaintance','awarenessOnEnd'].every(key=>typeof value[key]==='boolean')&&(value.pairRangeFeet===null||Number.isInteger(value.pairRangeFeet)&&value.pairRangeFeet>0&&value.pairRangeFeet<=1000);
}
export function charmConditions(){return [{id:'charmed',when:'failed-save'}];}
export function charmLinkedTargets(profile){
 if(!validCharmProfile(profile))throw Error('Review the charm rules.');
 return profile.pairRangeFeet?{version:3,primaryRangeFeet:30,secondaryRangeFeet:profile.pairRangeFeet,allTargetsWithinRange:true,primaryRequiresSight:true,allPairsWithinRange:true}:{version:2,primaryRangeFeet:30,secondaryRangeFeet:60,allTargetsWithinRange:true,primaryRequiresSight:true};
}
export function captureCharm(profile){if(!validCharmProfile(profile))throw Error('Review the charm rules.');return {version:1,profile:structuredClone(profile)};}
export function validCharmCapture(value){return only(value,['version','profile'])&&value.version===1&&validCharmProfile(value.profile);}
export function normalizeCharmMetadata(spell={}){if(spell.charm===undefined&&!spell.charmNeedsReview)return {};return validCharmCapture(spell.charm)&&!spell.charmNeedsReview?{charm:structuredClone(spell.charm)}:{charm:null,charmNeedsReview:true};}
