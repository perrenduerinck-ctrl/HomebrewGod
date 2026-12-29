import {baseSpellDurationSeconds} from './spellDuration.js';
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
const exact=(value,fields)=>plain(value)&&Object.keys(value).length===fields.length&&Object.keys(value).every(key=>fields.includes(key));
const fields=['version','kind','targeting','rangeFeet','maximumTargets','descentFeetPerRound','durationSeconds','concentration','endsOnLanding','preventsFallingDamage','allowsUprightLanding'];
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const clock=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1000000000000;
export function validFallingProfile(profile){return exact(profile,fields)&&profile.version===1&&profile.kind==='safe-fall'&&profile.targeting==='falling-creatures'&&profile.rangeFeet===60&&profile.maximumTargets===5&&profile.descentFeetPerRound===60&&profile.durationSeconds===60&&profile.concentration===false&&profile.endsOnLanding===true&&profile.preventsFallingDamage===true&&profile.allowsUprightLanding===true;}
export function validFallingDefinition(spell,profile){
 if(!validFallingProfile(profile)||!plain(spell)||!Number.isInteger(spell.level)||spell.level<1||spell.level>9||!/^1 reaction$/i.test(spell.castingTime||'')||!/^60 feet$/i.test(spell.range||'')||spell.targeting?.range?.type!=='distance'||spell.targeting.range.feet!==60||spell.targeting?.target?.type!=='creature'||spell.concentration!==false||spell.targeting?.duration?.concentration!==false||spell.ritual||baseSpellDurationSeconds(spell)!==60||baseSpellDurationSeconds({duration:spell.duration})!==60||spell.attackType||spell.saveAbility||spell.targeting?.area||spell.targeting?.attack||spell.targeting?.save||spell.areaOfEffect||spell.damageDice||spell.healingDice||spell.condition||spell.followupSaveAbility||spell.placementOnly||Object.keys(spell.temporaryHpBySlotLevel||{}).length)return false;
 return ['damage','healing','effects','conditions','summonForms'].every(key=>spell[key]===undefined||Array.isArray(spell[key])&&spell[key].length===0);
}
export function readSafeFallBenefits(effects=[],{targetActorKey,tokenId,worldTime}={}){
 const benefits=[];if(!actorKey(targetActorKey)||!id(tokenId))return {needsReview:true,reason:'Identify the actual falling creature and public body.',benefits};
 for(const effect of effects){const spell=effect?.spell||effect?.timing?.spell||{};if(spell.mobility?.profile?.kind!=='safe-fall'&&spell.mobilityNeedsReview!==true)continue;if(spell.targetActorKey!==targetActorKey||targetActorKey.startsWith('monsters:')&&effect.targetTokenId!==tokenId)continue;
  if(effect.type!=='buff'||spell.mobilityNeedsReview||!exact(spell.mobility,['version','profile'])||spell.mobility.version!==1||!validFallingProfile(spell.mobility.profile)||!id(effect.id)||!id(spell.id)||!id(spell.castId)||!actorKey(spell.sourceActorKey)||spell.concentrationActorKey)return {needsReview:true,reason:'Review the original saved falling-spell profile and target.',benefits:[]};
  const expiry=effect.duration?.expiresAtWorldTime;if(!clock(worldTime)||!clock(expiry)||effect.duration?.mode!=='world-time'||expiry<60||worldTime<expiry-60)return {needsReview:true,reason:'Refresh the original falling spell and campaign time.',benefits:[]};if(worldTime>=expiry)continue;benefits.push({effectId:effect.id,castId:spell.castId,spellId:spell.id,sourceActorKey:spell.sourceActorKey,expiresAtWorldTime:expiry,descentFeetPerRound:60});
 }
 return {needsReview:false,benefits,descentFeetPerRound:benefits.length?Math.min(...benefits.map(row=>row.descentFeetPerRound)):null};
}
