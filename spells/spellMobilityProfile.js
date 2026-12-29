import {baseSpellDurationSeconds} from './spellDuration.js';
import {validFallingProfile,validFallingDefinition} from './spellFallingProfile.js';

const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const exact=(value,keys)=>plain(value)&&Object.keys(value).length===keys.length&&Object.keys(value).every(key=>keys.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const clock=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1000000000000;
const common=['version','kind','targeting','durationSeconds','concentration'];

export function validMobilityProfile(profile){
 if(profile?.kind==='safe-fall')return validFallingProfile(profile);
 if(!plain(profile)||profile.version!==1)return false;
 if(profile.kind==='jump-distance')return exact(profile,[...common,'multiplier'])&&profile.targeting==='touch'&&profile.durationSeconds===60&&profile.concentration===false&&Number.isInteger(profile.multiplier)&&profile.multiplier>=2&&profile.multiplier<=10;
 if(profile.kind==='bonus-dash')return exact(profile,[...common,'initialDash'])&&profile.targeting==='self'&&profile.durationSeconds===600&&profile.concentration===true&&profile.initialDash===true;
 return false;
}

export function validMobilityDefinition(spell,profile){
 if(profile?.kind==='safe-fall')return validFallingDefinition(spell,profile);
 if(!validMobilityProfile(profile)||!plain(spell)||!Number.isInteger(spell.level)||spell.level<1||spell.level>9||spell.ritual||spell.concentration!==profile.concentration||spell.targeting?.duration?.concentration!==profile.concentration||baseSpellDurationSeconds(spell)!==profile.durationSeconds||baseSpellDurationSeconds({duration:spell.duration})!==profile.durationSeconds||spell.attackType||spell.saveAbility||spell.targeting?.attack||spell.targeting?.save||spell.targeting?.area||spell.areaOfEffect||spell.damageDice||spell.healingDice||spell.condition||spell.followupSaveAbility||spell.placementOnly||['damage','healing','effects','conditions','summonForms'].some(key=>spell[key]!==undefined&&(!Array.isArray(spell[key])||spell[key].length))||Object.keys(spell.temporaryHpBySlotLevel||{}).length)return false;
 if(profile.targeting==='touch')return /^1 action$/i.test(spell.castingTime||'')&&/^Touch$/i.test(spell.range||'')&&spell.targeting.range?.type==='touch'&&spell.targeting.target?.type==='creature';
 return /^1 bonus action$/i.test(spell.castingTime||'')&&/^Self$/i.test(spell.range||'')&&spell.targeting.range?.type==='self'&&spell.targeting.target?.type==='self';
}

export function captureMobility(profile){
 if(!validMobilityProfile(profile))throw Error('Review the original movement-spell rules.');
 return {version:1,profile:structuredClone(profile)};
}

export const validMobilityCapture=value=>exact(value,['version','profile'])&&value.version===1&&validMobilityProfile(value.profile);

export function normalizeMobilityMetadata(spell={}){
 if(spell.mobility===undefined&&spell.mobilityNeedsReview!==true)return {};
 return validMobilityCapture(spell.mobility)&&spell.mobilityNeedsReview!==true?{mobility:structuredClone(spell.mobility)}:{mobilityNeedsReview:true};
}

// Character aliases share a creature. Monster tokens represent separate bodies.
// Unknown versions and clocks need review instead of silently losing the buff.
export function readJumpMobility(effects=[],{targetActorKey,tokenId,worldTime}={}){
 let multiplier=1;const effectIds=[];
 for(const effect of effects){
  const spell=effect?.spell||effect?.timing?.spell||{};
  if(spell.mobility===undefined&&spell.mobilityNeedsReview!==true)continue;
  if(spell.targetActorKey!==targetActorKey||targetActorKey?.startsWith('monsters:')&&effect.targetTokenId!==tokenId)continue;
  if(!actorKey(targetActorKey)||!id(tokenId)||effect.type!=='buff'||spell.mobilityNeedsReview||!validMobilityCapture(spell.mobility))return {needsReview:true,reason:'Review the original movement-spell profile and target body.'};
  const profile=spell.mobility.profile;if(profile.kind!=='jump-distance')continue;
  const expiry=effect.duration?.expiresAtWorldTime;
  if(!clock(worldTime)||!clock(expiry)||effect.duration?.mode!=='world-time'||expiry<profile.durationSeconds||worldTime<expiry-profile.durationSeconds)return {needsReview:true,reason:'Refresh campaign time before using the jumping spell.'};
  if(worldTime>=expiry)continue;
  if(!id(effect.id)||!id(spell.castId)||!id(spell.id)||!actorKey(spell.sourceActorKey))return {needsReview:true,reason:'Review the original jump effect identity.'};
  multiplier=Math.max(multiplier,profile.multiplier);effectIds.push(effect.id);
 }
 return {needsReview:false,multiplier,effectIds};
}

export function scaleJumpDistances(base,mobility){
 if(mobility?.needsReview||!Number.isInteger(mobility?.multiplier)||mobility.multiplier<1||mobility.multiplier>10)throw Error(mobility?.reason||'Review the current jump multiplier.');
 const keys=['runningLong','standingLong','runningHigh','standingHigh'];
 if(!plain(base)||keys.some(key=>typeof base[key]!=='number'||!Number.isFinite(base[key])||base[key]<0||base[key]>1000))throw Error('Review the creature’s actual base jump distances.');
 return {...base,...Object.fromEntries(keys.map(key=>[key,base[key]*mobility.multiplier])),multiplier:mobility.multiplier};
}
