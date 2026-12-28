import {clearConcentrationForSpell} from '../combat/concentrationChecks.js';
import {rollSpellDice,validSavedSpellDiceRoll} from './spellDice.js';
import {baseSpellDurationSeconds} from './spellDuration.js';
import {DAMAGE_TYPES} from '../combat/damageResponses.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const exact=(value,keys)=>plain(value)&&Object.keys(value).length===keys.length&&Object.keys(value).every(key=>keys.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const dice=value=>typeof value==='string'&&/^[1-6]d(?:4|6|8|10|12)$/.test(value);
export function validWeaponBuffProfile(profile){
 return exact(profile,['version','kind','targeting','durationSeconds','concentration','damage','critical'])&&profile.version===1&&profile.kind==='weapon-hit-bonus'&&profile.targeting==='self'&&Number.isInteger(profile.durationSeconds)&&profile.durationSeconds>0&&profile.durationSeconds<=86400&&profile.concentration===true&&exact(profile.damage,['dice','damageType'])&&dice(profile.damage.dice)&&DAMAGE_TYPES.includes(profile.damage.damageType)&&profile.critical==='double-dice';
}
export function captureWeaponBuff(profile){if(!validWeaponBuffProfile(profile))throw Error('Review the original weapon-hit bonus rules.');return {version:1,profile:structuredClone(profile)};}
export function validWeaponBuffCapture(value){return exact(value,['version','profile'])&&value.version===1&&validWeaponBuffProfile(value.profile);}
export function normalizeWeaponBuffMetadata(spell={}){if(spell.weaponBuff===undefined&&!spell.weaponBuffNeedsReview)return {};return validWeaponBuffCapture(spell.weaponBuff)&&!spell.weaponBuffNeedsReview?{weaponBuff:structuredClone(spell.weaponBuff)}:{weaponBuff:null,weaponBuffNeedsReview:true};}
// The DM confirms an actual weapon hit. The base attack already paid its action;
// this roll creates no attack, spell slot, reaction, concentration or critical.
export function rollWeaponBuffHit(capture,{hitKind,attackCategory,random=Math.random}={}){
 if(!validWeaponBuffCapture(capture)||attackCategory!=='weapon'||!['hit','critical'].includes(hitKind))throw Error('Choose an actual weapon hit or critical hit before resolving its spell bonus.');
 const formula=capture.profile.damage.dice,normal=rollSpellDice(formula,random),criticalRoll=rollSpellDice(hitKind==='critical'?formula:'0',random);
 return {...normal,damageType:capture.profile.damage.damageType,criticalRoll,criticalBonus:criticalRoll.total};
}
export function validWeaponBuffHitDamage(value,capture,hitKind){
 return validWeaponBuffCapture(capture)&&['hit','critical'].includes(hitKind)&&exact(value,['formula','total','rolls','damageType','criticalRoll','criticalBonus'])&&value.formula===capture.profile.damage.dice&&value.damageType===capture.profile.damage.damageType&&validSavedSpellDiceRoll(value)&&validSavedSpellDiceRoll(value.criticalRoll)&&exact(value.criticalRoll,['formula','total','rolls'])&&value.criticalRoll.formula===(hitKind==='critical'?capture.profile.damage.dice:'0')&&value.criticalBonus===value.criticalRoll.total;
}
export function assertWeaponBuffBinding(effect,{sourceActorKey,sourceTokenId,concentration,worldTime}={}){
 const spell=effect?.spell||effect?.timing?.spell||{},capture=spell.weaponBuff;
 if(effect?.type!=='buff'||spell.weaponBuffNeedsReview||!validWeaponBuffCapture(capture)||!actorKey(sourceActorKey)||!id(sourceTokenId)||spell.sourceActorKey!==sourceActorKey||spell.targetActorKey!==sourceActorKey||spell.concentrationActorKey!==sourceActorKey||!id(effect.id)||!id(spell.id)||!id(spell.castId)||!id(effect.sourceId)||!id(effect.targetTokenId))throw Error('Review the original self-only weapon bonus and its casting creature.');
 // Character aliases represent one creature; physical monster bodies do not.
 if(sourceActorKey.startsWith('monsters:')&&(sourceTokenId!==effect.sourceId||effect.targetTokenId!==effect.sourceId))throw Error('Use the original physical casting creature for this weapon bonus.');
 if(!Number.isFinite(worldTime)||worldTime<0||effect.duration?.mode!=='world-time'||!Number.isFinite(effect.duration.expiresAtWorldTime)||effect.duration.expiresAtWorldTime< capture.profile.durationSeconds||worldTime<effect.duration.expiresAtWorldTime-capture.profile.durationSeconds||worldTime>=effect.duration.expiresAtWorldTime)throw Error('The original weapon bonus duration ended or needs a campaign-time review.');
 if(!Number.isSafeInteger(spell.concentrationStartedAtMillis)||spell.concentrationStartedAtMillis<0||concentration?.spellId!==spell.id||concentration.startedAtMillis!==spell.concentrationStartedAtMillis)throw Error('The original weapon bonus concentration ended.');
 return capture;
}

export function validWeaponBuffDefinition(spell,profile){
 if(!validWeaponBuffProfile(profile)||!plain(spell)||!Number.isInteger(spell.level)||spell.level<1||spell.level>9||spell.concentration!==profile.concentration||spell.ritual||!['1 action','1 bonus action'].includes(String(spell.castingTime).trim().toLowerCase())||spell.targeting?.range?.type!=='self'||spell.targeting.target?.type!=='self'||spell.targeting.area||spell.targeting.attack||spell.targeting.save||spell.attackType||spell.saveAbility||(spell.healing||[]).length||spell.healingDice||spell.conditions?.length)return false;
 if(baseSpellDurationSeconds(spell)!==profile.durationSeconds||spell.targeting.duration?.concentration!==profile.concentration)return false;
 const damage=spell.damage;if(!Array.isArray(damage)||damage.length!==1||damage[0].damageType!==profile.damage.damageType||!plain(damage[0].atSlotLevel)||Object.keys(damage[0].atCharacterLevel||{}).length)return false;
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);if(spell.effects!==undefined&&(!Array.isArray(spell.effects)||spell.effects.length!==1||!exact(spell.effects[0],['type','damageType','atCharacterLevel','atSlotLevel'])||spell.effects[0].type!=='damage'||spell.effects[0].damageType!==damage[0].damageType||!same(spell.effects[0].atCharacterLevel,damage[0].atCharacterLevel)||!same(spell.effects[0].atSlotLevel,damage[0].atSlotLevel)))return false;
 const table=damage[0].atSlotLevel;return Object.keys(table).length>0&&Object.keys(table).length<=9&&Object.hasOwn(table,String(spell.level))&&Object.entries(table).every(([level,formula])=>/^[1-9]$/.test(level)&&Number(level)>=spell.level&&formula===profile.damage.dice);
}

export function finishWeaponBuffConcentration(state,record){
 const spell=record?.spell||record?.timing?.spell||{};if(record?.type!=='buff'||spell.weaponBuffNeedsReview||!validWeaponBuffCapture(spell.weaponBuff)||!actorKey(spell.sourceActorKey)||spell.sourceActorKey!==spell.targetActorKey||spell.sourceActorKey!==spell.concentrationActorKey||!id(record.sourceId)||!id(record.targetTokenId)||spell.sourceActorKey.startsWith('monsters:')&&record.sourceId!==record.targetTokenId)return false;
 return clearConcentrationForSpell(state,spell.id,spell.concentrationStartedAtMillis);
}
