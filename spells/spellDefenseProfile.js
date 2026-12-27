import {baseSpellDurationSeconds} from './spellDuration.js';
// Pure versioned contract, independent of effect registries and combat imports.
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const only=(value,keys)=>plain(value)&&Object.keys(value).length===keys.length&&Object.keys(value).every(key=>keys.includes(key));
const unique=(values,allowed)=>Array.isArray(values)&&values.length>0&&values.length<=allowed.length&&new Set(values).size===values.length&&values.every(value=>allowed.includes(value));
const shared=['version','kind','durationSeconds','concentration','requiresWilling','requiresTouch'];
export function validDefenseProfile(profile){
 if(!plain(profile)||profile.version!==1||!Number.isInteger(profile.durationSeconds)||profile.durationSeconds<1||profile.durationSeconds>86400||typeof profile.concentration!=='boolean'||profile.requiresWilling!==true||profile.requiresTouch!==true)return false;
 if(profile.kind==='base-armor')return only(profile,[...shared,'baseArmorClass','ability','requiresUnarmored','endsOnArmor','casterDismissalAction'])&&Number.isInteger(profile.baseArmorClass)&&profile.baseArmorClass>=1&&profile.baseArmorClass<=30&&profile.ability==='dex'&&profile.requiresUnarmored===true&&profile.endsOnArmor===true&&profile.casterDismissalAction===true;
 if(profile.kind==='creature-ward')return profile.concentration===true&&only(profile,[...shared,'creatureTypes','conditions','incomingAttackDisadvantage','newConditionImmunity','existingConditionSaveAdvantage'])&&unique(profile.creatureTypes,['aberration','beast','celestial','construct','dragon','elemental','fey','fiend','giant','humanoid','monstrosity','ooze','plant','undead'])&&unique(profile.conditions,['charmed','frightened','possessed'])&&profile.incomingAttackDisadvantage===true&&profile.newConditionImmunity===true&&profile.existingConditionSaveAdvantage===true;
 return false;
}
export function captureDefense(profile){if(!validDefenseProfile(profile))throw Error('Review the original defense rules.');return {version:1,profile:structuredClone(profile)};}
export function validDefenseCapture(value){return only(value,['version','profile'])&&value.version===1&&validDefenseProfile(value.profile);}
export function normalizeDefenseMetadata(spell={}){if(spell.defense===undefined&&!spell.defenseNeedsReview)return {};return validDefenseCapture(spell.defense)&&!spell.defenseNeedsReview?{defense:structuredClone(spell.defense)}:{defense:null,defenseNeedsReview:true};}
export function validDefenseDefinition(spell,profile){
 if(!validDefenseProfile(profile)||!plain(spell)||spell.level!==1||spell.concentration!==profile.concentration||spell.ritual||String(spell.castingTime).trim().toLowerCase()!=='1 action'||spell.targeting?.range?.type!=='touch'||spell.targeting?.target?.type!=='creature'||spell.targeting.area||spell.targeting.attack||spell.targeting.save||spell.attackType||spell.saveAbility||(spell.damage||[]).length||(spell.healing||[]).length)return false;
 const duration=spell.targeting.duration,scale={second:1,minute:60,hour:3600,day:86400};return duration?.type==='timed'&&duration.concentration===profile.concentration&&scale[duration.unit]*duration.amount===profile.durationSeconds&&baseSpellDurationSeconds({duration:spell.duration})===profile.durationSeconds;
}
