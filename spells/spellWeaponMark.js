import {conditionActorKey,conditionEffectMatchesToken} from '../effects/conditionSourceRules.js';
import {rollWeaponHitBonusDice} from './spellWeaponHitBonusDice.js';
import {baseSpellDurationSeconds,resolveSpellDuration} from './spellDuration.js';
const exact=(value,keys)=>Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key)));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const worldTime=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=Number.MAX_SAFE_INTEGER-86400;
const counter=value=>Number.isSafeInteger(value)&&value>=0;
const slots=Object.freeze({1:3600,2:3600,3:28800,4:28800,5:86400,6:86400,7:86400,8:86400,9:86400});
export const WEAPON_QUARRY_PROFILE=Object.freeze({version:1,kind:'weapon-quarry',rangeFeet:90,damageDice:'1d6',damageType:'weapon',critical:'double-dice',concentration:true,durationBySlotSeconds:slots,retargetCost:'bonus',retargetAfter:'zero-hp-subsequent-source-turn',searchAbility:'wis',searchSkills:Object.freeze(['perception','survival']),searchPurpose:'find-marked-creature'});
export function validWeaponMarkProfile(value){return exact(value,Object.keys(WEAPON_QUARRY_PROFILE))&&Object.entries(WEAPON_QUARRY_PROFILE).every(([key,item])=>JSON.stringify(value[key])===JSON.stringify(item));}
export function validWeaponMarkDefinition(spell,profile){return validWeaponMarkProfile(profile)&&spell?.level===1&&String(spell.castingTime).trim().toLowerCase()==='1 bonus action'&&spell.targeting?.range?.type==='distance'&&spell.targeting.range.feet===profile.rangeFeet&&spell.targeting.target?.type==='creature'&&spell.targeting.area===null&&spell.concentration===true&&spell.targeting.duration?.concentration===true&&baseSpellDurationSeconds(spell)===3600&&!spell.ritual&&!spell.attackType&&!spell.saveAbility&&!spell.targeting.attack&&!spell.targeting.save&&!spell.damageDice&&!spell.healingDice&&!['damage','healing','effects','conditions','summonForms'].some(key=>Array.isArray(spell[key])&&spell[key].length);}
export function validWeaponMarkDurationProfile(spell,profile,duration){if(!validWeaponMarkDefinition(spell,profile)||!duration)return false;try{return Array.from({length:9},(_,i)=>{const result=resolveSpellDuration(spell,i+1,duration);return result.kind==='timed'&&result.concentration===true&&result.seconds===profile.durationBySlotSeconds[i+1];}).every(Boolean);}catch{return false;}}
export function declareWeaponMark(profile){if(!validWeaponMarkProfile(profile))throw Error('Review the original quarry profile before declaring this spell.');return{version:1,profile:structuredClone(profile)};}
export function validWeaponMarkDeclaration(event){
 const value=event?.weaponMark;if(value===undefined)return true;
 return exact(value,['version','profile'])&&value.version===1&&validWeaponMarkProfile(value.profile)&&event.kind==='guided'&&event.guided?.schemaVersion===2&&event.concentration===true&&event.guided.duration?.kind==='timed'&&Number.isInteger(event.slotLevel)&&event.slotLevel>=1&&event.slotLevel<=9&&event.guided.duration.seconds===value.profile.durationBySlotSeconds[event.slotLevel]&&event.targets?.length===1&&id(event.targets[0].tokenId)&&event.sourceCollection==='tokens'&&id(event.sourceTokenId)&&!(event.guided.decisions||[]).some(row=>row.outcome==='resolved');
}
export function weaponMarkDuration(profile,slotLevel){if(!validWeaponMarkProfile(profile)||!Number.isInteger(slotLevel)||slotLevel<1||slotLevel>9)throw Error('Review the original quarry rules and paid spell slot.');return profile.durationBySlotSeconds[slotLevel];}
const publicCreature=token=>Boolean(token&&id(token.id)&&token.visibility!=='dm'&&token.collection!=='dmTokens'&&token.type!=='object'&&token.sourceType!=='object'&&!token.linkedObjectId&&!token.guidedCompanion);
function eligibility(token,{visible,distanceFeet}={}){if(!publicCreature(token)||visible!==true||typeof distanceFeet!=='number'||!Number.isFinite(distanceFeet)||distanceFeet<0||distanceFeet>90)throw Error('Choose the actual seen creature within 90 feet for this mark.');}
const fields=['version','profile','spellId','castId','sourceActorKey','sourceTokenId','targetActorKey','targetTokenId','slotLevel','startedAtWorldTime','expiresAtWorldTime','concentrationStartedAtMillis'];
export function validWeaponMarkCapture(value){return exact(value,fields)&&value.version===1&&validWeaponMarkProfile(value.profile)&&id(value.spellId)&&id(value.castId)&&actorKey(value.sourceActorKey)&&id(value.sourceTokenId)&&(value.targetActorKey===''||actorKey(value.targetActorKey))&&id(value.targetTokenId)&&Number.isInteger(value.slotLevel)&&value.slotLevel>=1&&value.slotLevel<=9&&worldTime(value.startedAtWorldTime)&&value.expiresAtWorldTime===value.startedAtWorldTime+value.profile.durationBySlotSeconds[value.slotLevel]&&counter(value.concentrationStartedAtMillis);}
export function normalizeWeaponMarkMetadata(spell={}){if(spell.weaponMark===undefined&&!spell.weaponMarkNeedsReview)return{};return validWeaponMarkCapture(spell.weaponMark)&&!spell.weaponMarkNeedsReview?{weaponMark:structuredClone(spell.weaponMark)}:{weaponMark:null,weaponMarkNeedsReview:true};}
export function captureWeaponMark({profile=WEAPON_QUARRY_PROFILE,spellId,castId,sourceToken,targetToken,slotLevel,startedAtWorldTime,concentrationStartedAtMillis,visible,distanceFeet}){
 eligibility(targetToken,{visible,distanceFeet});if(!publicCreature(sourceToken))throw Error('Choose the actual public quarry caster.');
 const result={version:1,profile:structuredClone(profile),spellId,castId,sourceActorKey:conditionActorKey(sourceToken),sourceTokenId:sourceToken.id,targetActorKey:conditionActorKey(targetToken),targetTokenId:targetToken.id,slotLevel,startedAtWorldTime,expiresAtWorldTime:startedAtWorldTime+weaponMarkDuration(profile,slotLevel),concentrationStartedAtMillis};
 if(!validWeaponMarkCapture(result))throw Error('Review the original quarry source, target, paid slot and duration.');return result;
}
export function weaponMarkMatchesTarget(capture,token){return validWeaponMarkCapture(capture)&&publicCreature(token)&&conditionEffectMatchesToken({targetTokenId:capture.targetTokenId,spell:{targetActorKey:capture.targetActorKey}},token);}
export function weaponMarkActive(capture,{worldTime:now,concentration}={}){return validWeaponMarkCapture(capture)&&worldTime(now)&&now>=capture.startedAtWorldTime&&now<capture.expiresAtWorldTime&&concentration?.spellId===capture.spellId&&concentration.startedAtMillis===capture.concentrationStartedAtMillis;}
function assertSource(capture,sourceToken){if(!publicCreature(sourceToken)||conditionActorKey(sourceToken)!==capture.sourceActorKey||capture.sourceActorKey.startsWith('monsters:')&&sourceToken.id!==capture.sourceTokenId)throw Error('Use the original quarry caster, not another physical creature.');}
export function rollWeaponMarkHit(capture,{sourceToken,targetToken,worldTime,concentration,attackCategory,hitKind,weaponDamageType,random=Math.random}){
 if(!weaponMarkActive(capture,{worldTime,concentration})||!weaponMarkMatchesTarget(capture,targetToken)||attackCategory!=='weapon')throw Error('Only the original active quarry and an actual weapon hit qualify for this bonus.');assertSource(capture,sourceToken);
 return rollWeaponHitBonusDice({formula:capture.profile.damageDice,damageType:weaponDamageType,hitKind,random});
}
export function weaponMarkSearchAdvantage(capture,{sourceToken,targetToken,worldTime,concentration,ability,skill,purpose}={}){
 if(!weaponMarkActive(capture,{worldTime,concentration})||!weaponMarkMatchesTarget(capture,targetToken))return false;
 try{assertSource(capture,sourceToken);}catch{return false;}
 return ability===capture.profile.searchAbility&&capture.profile.searchSkills.includes(skill)&&purpose===capture.profile.searchPurpose;
}
// The runtime must supply a protected actual zero-HP receipt and fresh source
// turn counters. Retargeting never restarts the paid concentration deadline.
export function retargetWeaponMark(capture,{sourceToken,targetToken,worldTime,concentration,visible,distanceFeet,defeatedAtSourceTurn,sourceTurnStarts,isSourceTurn}={}){
 if(!weaponMarkActive(capture,{worldTime,concentration}))throw Error('The original quarry concentration or duration ended.');assertSource(capture,sourceToken);eligibility(targetToken,{visible,distanceFeet});
 if(!counter(defeatedAtSourceTurn)||!counter(sourceTurnStarts)||sourceTurnStarts<=defeatedAtSourceTurn||isSourceTurn!==true)throw Error('Retarget only on a subsequent actual caster turn after the protected zero-HP event.');
 return{...structuredClone(capture),targetTokenId:targetToken.id,targetActorKey:conditionActorKey(targetToken)};
}
// A recorded DM timing decision is a separate path from verified turn counters.
// It never fabricates a zero-HP event or resets the original casting deadline.
export function reviewWeaponMarkRetarget(capture,{sourceToken,targetToken,worldTime,concentration,visible,distanceFeet,zeroHpAfterMarkReviewed,laterCasterTurnReviewed,historicalDefeatReviewed=false,oldQuarryHp=null,summary}={}){
 if(!weaponMarkActive(capture,{worldTime,concentration}))throw Error('The original quarry concentration or duration ended.');
 assertSource(capture,sourceToken);eligibility(targetToken,{visible,distanceFeet});
 if(weaponMarkMatchesTarget(capture,targetToken))throw Error('Choose a different creature for this retarget.');
 if(zeroHpAfterMarkReviewed!==true||laterCasterTurnReviewed!==true||typeof summary!=='string'||summary.trim().length<10||summary.length>1000||oldQuarryHp!==0&&historicalDefeatReviewed!==true)throw Error('Record the actual defeat after marking and a subsequent caster turn; review historical defeat when current HP does not establish it.');
 return{...structuredClone(capture),targetTokenId:targetToken.id,targetActorKey:conditionActorKey(targetToken)};
}
