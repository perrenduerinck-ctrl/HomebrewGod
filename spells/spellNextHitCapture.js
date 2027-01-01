import {validWeaponHitSpellProfile,weaponHitSpellDice} from './spellWeaponHitSpellProfile.js';
import {rollWeaponHitBonusDice,validWeaponHitBonusDice} from './spellWeaponHitBonusDice.js';
const exact=(value,fields)=>Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===fields.length&&fields.every(key=>Object.hasOwn(value,key)));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const actor=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const fields=['version','profile','spellId','castId','sourceActorKey','sourceTokenId','slotLevel','startedAtWorldTime','expiresAtWorldTime','concentrationStartedAtMillis','saveDc'];

// A next-hit spell is paid before its trigger. It must never inherit the
// after-hit Bonus Action, upcast scaling or repeat-save rules of other smites.
export function validNextHitProfile(profile){return validWeaponHitSpellProfile(profile)&&profile.kind==='next-hit-spell';}
export function validNextHitCapture(value){
 return exact(value,fields)&&value.version===1&&validNextHitProfile(value.profile)&&value.spellId==='wrathful-smite'&&id(value.castId)&&actor(value.sourceActorKey)&&id(value.sourceTokenId)&&Number.isInteger(value.slotLevel)&&value.slotLevel>=1&&value.slotLevel<=9&&Number.isFinite(value.startedAtWorldTime)&&value.startedAtWorldTime>=0&&value.startedAtWorldTime<=Number.MAX_SAFE_INTEGER-value.profile.durationSeconds&&value.expiresAtWorldTime===value.startedAtWorldTime+value.profile.durationSeconds&&Number.isSafeInteger(value.concentrationStartedAtMillis)&&value.concentrationStartedAtMillis>0&&Number.isInteger(value.saveDc)&&value.saveDc>=1&&value.saveDc<=100;
}
export function captureNextHitScope(value){
 const capture={version:1,...Object.fromEntries(fields.filter(key=>key!=='version').map(key=>[key,value?.[key]]))};
 if(!validNextHitCapture(capture))throw Error('Review the original pre-cast next-hit spell, paid slot, DC, concentration and deadline.');
 return structuredClone(capture);
}
export function assertNextHitActive(capture,{sourceActorKey,sourceTokenId,worldTime,concentration}={}){
 if(!validNextHitCapture(capture)||sourceActorKey!==capture.sourceActorKey||!id(sourceTokenId)||sourceActorKey.startsWith('monsters:')&&sourceTokenId!==capture.sourceTokenId)throw Error('Use the original next-hit caster and actual physical creature.');
 if(!Number.isFinite(worldTime)||worldTime<capture.startedAtWorldTime||worldTime>=capture.expiresAtWorldTime)throw Error('The original next-hit duration ended or needs a clock review.');
 if(concentration?.spellId!==capture.spellId||concentration.startedAtMillis!==capture.concentrationStartedAtMillis)throw Error('The original next-hit spell concentration ended.');
 return capture;
}
export function rollNextHitDamage(capture,{hitKind,random=Math.random}={}){
 if(!validNextHitCapture(capture))throw Error('Review the original next-hit damage capture.');
 const damage=weaponHitSpellDice(capture.profile,capture.slotLevel);return rollWeaponHitBonusDice({formula:damage.formula,damageType:damage.damageType,hitKind,random});
}
export function validNextHitDamage(value,capture,hitKind){
 if(!validNextHitCapture(capture))return false;const damage=weaponHitSpellDice(capture.profile,capture.slotLevel);return validWeaponHitBonusDice(value,{formula:damage.formula,damageType:damage.damageType,hitKind});
}
const triggerFields=['version','method','opportunityId','requestId','sourceActorKey','sourceTokenId','targetActorKey','targetTokenId','hitKind','attackKind','attackType','firstEligibleHitReviewed','precastOrderReviewed','originalCostReviewed','note'];
export function validNextHitTrigger(value,capture){
 return Boolean(validNextHitCapture(capture)&&value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===triggerFields.length&&triggerFields.every(k=>Object.hasOwn(value,k))&&value.version===1&&value.method==='dm-reviewed-next-hit'&&id(value.opportunityId)&&value.opportunityId===value.opportunityId.trim()&&(value.requestId===''||id(value.requestId))&&value.sourceActorKey===capture.sourceActorKey&&id(value.sourceTokenId)&&(!value.sourceActorKey.startsWith('monsters:')||value.sourceTokenId===capture.sourceTokenId)&&actor(value.targetActorKey)&&id(value.targetTokenId)&&['hit','critical'].includes(value.hitKind)&&value.attackKind==='weapon'&&value.attackType==='melee'&&value.firstEligibleHitReviewed===true&&value.precastOrderReviewed===true&&value.originalCostReviewed===true&&typeof value.note==='string'&&value.note.trim().length>=10&&value.note.length<=1000);
}
export function normalizeNextHitMetadata(spell={}){
 if(spell.nextHitSpell===undefined&&!spell.nextHitSpellNeedsReview)return{};
 return validNextHitCapture(spell.nextHitSpell)&&!spell.nextHitSpellNeedsReview&&(spell.nextHitTrigger===undefined||validNextHitTrigger(spell.nextHitTrigger,spell.nextHitSpell))?{nextHitSpell:structuredClone(spell.nextHitSpell),...(spell.nextHitTrigger!==undefined?{nextHitTrigger:structuredClone(spell.nextHitTrigger)}:{})}:{nextHitSpell:null,nextHitSpellNeedsReview:true};
}
