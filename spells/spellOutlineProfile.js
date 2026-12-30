import {baseSpellDurationSeconds} from './spellDuration.js';
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&Object.keys(v).every(k=>keys.includes(k));
const fields=['version','kind','rangeFeet','cubeSideFeet','dimLightRadiusFeet','durationSeconds','concentration','colors','requiresAttackSight','deniesInvisibilityBenefits'];
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const actorKey=v=>typeof v==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(v);
const clock=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1e12;
export function validOutlineProfile(p){return exact(p,fields)&&p.version===1&&p.kind==='visible-outline'&&p.rangeFeet===60&&p.cubeSideFeet===20&&p.dimLightRadiusFeet===10&&p.durationSeconds===60&&p.concentration===true&&Array.isArray(p.colors)&&p.colors.length===3&&p.colors.every((c,i)=>c===['blue','green','violet'][i])&&p.requiresAttackSight===true&&p.deniesInvisibilityBenefits===true;}
export function validOutlineDefinition(spell,p){
 if(!validOutlineProfile(p)||!plain(spell)||!Number.isInteger(spell.level)||spell.level<1||spell.level>9||!/^1 action$/i.test(spell.castingTime||'')||!/^60 feet$/i.test(spell.range||'')||spell.concentration!==true||spell.ritual||spell.targeting?.range?.type!=='distance'||spell.targeting.range.feet!==60||spell.targeting?.target?.type!=='point'||spell.targeting?.area?.shape!=='cube'||spell.targeting.area.side!==20||spell.targeting?.duration?.concentration!==true||baseSpellDurationSeconds(spell)!==60||baseSpellDurationSeconds({duration:spell.duration})!==60||spell.targeting?.save?.ability!=='dex'||spell.targeting.save.success!=='none'||spell.targeting.attack||spell.attackType||spell.healingDice||spell.damageDice||spell.condition||spell.followupSaveAbility||spell.placementOnly)return false;
 const effects=spell.effects||[];
 if(!Array.isArray(effects)||effects.length>2||new Set(effects.map(e=>e?.type)).size!==effects.length||effects.some(e=>!(exact(e,['type','ability','success'])&&e.type==='saving-throw'&&e.ability==='dex'&&e.success==='none')&&!(exact(e,['type','size'])&&e.type==='cube'&&e.size===20))||spell.saveAbility&&spell.saveAbility!=='dex'||spell.saveSuccess&&spell.saveSuccess!=='none'||spell.areaOfEffect&&(!exact(spell.areaOfEffect,['type','size'])||spell.areaOfEffect.type!=='cube'||spell.areaOfEffect.size!==20))return false;
 return ['damage','healing','conditions','summonForms'].every(key=>spell[key]===undefined||Array.isArray(spell[key])&&spell[key].length===0)&&Object.keys(spell.temporaryHpBySlotLevel||{}).length===0;
}
export function captureOutline(profile,color){if(!validOutlineProfile(profile)||!profile.colors.includes(color))throw Error('Choose the original supported outline and its blue, green or violet color.');return {version:1,profile:structuredClone(profile),color};}
export const validOutlineCapture=v=>exact(v,['version','profile','color'])&&v.version===1&&validOutlineProfile(v.profile)&&v.profile.colors.includes(v.color);
export function normalizeOutlineMetadata(spell={}){if(spell.outline===undefined&&spell.outlineNeedsReview!==true)return {};return validOutlineCapture(spell.outline)&&spell.outlineNeedsReview!==true?{outline:structuredClone(spell.outline)}:{outlineNeedsReview:true};}
// Callers supply the current, source-verified effects from readCombatEffectContext.
// A supplied concentration snapshot is honored; stale versions/clocks never
// silently grant an outline, sight, light, or immunity to an invisible benefit.
export function readOutlineBenefits(effects=[],{targetActorKey,tokenId,worldTime,concentrationByActor={},concentrationLoadedKinds=[]}={}){
 const effectIds=[],colors=[];if(!actorKey(targetActorKey)||!id(tokenId))return {active:false,needsReview:false,effectIds,colors};
 for(const effect of effects){const spell=effect?.spell||effect?.timing?.spell||{};if(spell.outline===undefined&&spell.outlineNeedsReview!==true)continue;if(spell.targetActorKey!==targetActorKey||targetActorKey.startsWith('monsters:')&&effect.targetTokenId!==tokenId)continue;
  if(!['buff','debuff'].includes(effect.type)||spell.outlineNeedsReview||!validOutlineCapture(spell.outline)||!id(effect.id)||!id(spell.id)||!id(spell.castId)||!actorKey(spell.sourceActorKey)||spell.concentrationActorKey!==spell.sourceActorKey||!Number.isSafeInteger(spell.concentrationStartedAtMillis)||spell.concentrationStartedAtMillis<0)return {active:false,needsReview:true,effectIds:[],colors:[],reason:'Review the original saved outline, physical recipient and concentration binding.'};
  const expiry=effect.duration?.expiresAtWorldTime;if(effect.duration?.mode!=='world-time'||!clock(worldTime)||!clock(expiry)||expiry<60||worldTime<expiry-60)return {active:false,needsReview:true,effectIds:[],colors:[],reason:'Refresh the original outline duration and campaign time before using its benefit.'};if(worldTime>=expiry)continue;
  const source=spell.concentrationActorKey;if(Object.hasOwn(concentrationByActor,source)||concentrationLoadedKinds.includes(source.split(':')[0])){const current=concentrationByActor[source];if(!current||current.spellId!==spell.id||current.startedAtMillis!==spell.concentrationStartedAtMillis)continue;}
  effectIds.push(effect.id);if(!colors.includes(spell.outline.color))colors.push(spell.outline.color);
 }
 return {active:effectIds.length>0,needsReview:false,effectIds,colors,dimLightRadiusFeet:effectIds.length?10:0,deniesInvisibilityBenefits:effectIds.length>0};
}
export function outlineAttackBenefit(benefit,attackerCanSeeTarget){return {advantage:benefit.active===true&&attackerCanSeeTarget===true,needsReview:benefit.needsReview===true||benefit.active===true&&attackerCanSeeTarget===null,reason:benefit.reason||(benefit.active&&attackerCanSeeTarget===null?'Confirm actual sight of the outlined target. Its outline prevents invisibility benefits but does not grant sight through walls, darkness or blindness.':'')};}
