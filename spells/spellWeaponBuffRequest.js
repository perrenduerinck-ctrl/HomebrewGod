import {baseSpellDurationSeconds} from './spellDuration.js';
import {validWeaponBuffCapture,validWeaponBuffDefinition,validWeaponBuffProfile} from './spellWeaponBuff.js';
import {validSelfOnlyProfile,validSelfOnlyRequest} from './selfSpellTargets.js';
import {validSpellTargetLimitCapture} from './spellTargetLimits.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
export function validWeaponBuffPreset(spell,params,presets){
 return plain(params)&&validWeaponBuffDefinition(spell,params.weaponBuff)&&presets.length===1&&presets[0]==='weapon-buff'&&params.maxTargets===1&&canonical(params.targetLimit)===canonical({version:1})&&validSelfOnlyProfile(params.selfOnly)&&Object.keys(params).every(key=>['weaponBuff','selfOnly','maxTargets','targetLimit','manualRules'].includes(key));
}
export function validWeaponBuffRequest(request={}){
 if(request.weaponBuff===undefined)return true;
 if(!validWeaponBuffCapture(request.weaponBuff)||request.schemaVersion!==4||request.sourceCollection!=='tokens'||!validSelfOnlyRequest(request)||request.selfOnlyVersion!==1||!validSpellTargetLimitCapture(request)||request.targetLimit.maximum!==1||request.targets.length!==1||request.concentration!==true||request.attack!==null||request.save!==null||!Number.isInteger(request.slotLevel)||request.slotLevel<1||request.slotLevel>9||baseSpellDurationSeconds({duration:request.spellDuration})!==request.weaponBuff.profile.durationSeconds||!Array.isArray(request.capabilities)||!request.capabilities.includes('weapon-buff-v1')||!Number.isFinite(request.castingContext?.worldTime)||request.castingContext.worldTime<0)return false;
 if(['units','damage','healing','modifiers','riders','conditions','removesConditions'].some(key=>request[key]!==undefined&&(!Array.isArray(request[key])||request[key].length))||request.temporaryHp!==0||['defense','charm','hitPointPool','targetFacts','terrain','entity','followUps','forcedMovement','repeatAttack','repeatAction','saveEnding','periodicHealing','healingPool','delayedDamage','maximumHpDamage','linkedTargets','optionalBonus','temporaryHpPool','weaponCantrip','weaponDamage','heldWeaponAttack','chargedProjectileUse'].some(key=>request[key]!==undefined))return false;
 return (request.rules?.allowedCreatureTypes||[]).length===0&&(request.rules?.healingExcludedCreatureTypes||[]).length===0&&!request.rules?.abilityScoreLimit&&!request.rules?.excludedCreatureTypes&&!request.rules?.wardTag;
}
export function assertWeaponBuffPayment(request,spellId,profile,{slotLevel,visibility}={}){
 if(!request||request.kind==='guided')return;if(profile===undefined&&request.weaponBuff===undefined)return;
 if(visibility==='dm'||!validWeaponBuffProfile(profile)||!validWeaponBuffRequest(request)||request.spellId!==spellId||request.slotLevel!==slotLevel||canonical(request.weaponBuff.profile)!==canonical(profile))throw Error('The original weapon bonus, caster or selected resource changed. Preview this cast again before spending.');
}

export function assertWeaponBuffApplication(request,{sourceActor={},sourceActorKey,worldTime}={}){
 if(!validWeaponBuffRequest(request)||request.sourceActorKey!==sourceActorKey)throw Error('Review the actual source-bound weapon bonus.');
 const state=sourceActorKey.startsWith('characters:')?sourceActor.combat:sourceActor.spellcasting;if(sourceActor.visibility==='dm'||state?.activeSpellForm)throw Error('Use the public original casting body for this weapon bonus.');
 const start=request.castingContext.worldTime;if(!Number.isFinite(worldTime)||worldTime<start||worldTime>=start+request.weaponBuff.profile.durationSeconds)throw Error('The original weapon bonus duration ended or needs a campaign-time review.');
 if(state?.concentration?.spellId!==request.spellId||state.concentration.startedAtMillis!==request.concentrationStartedAtMillis)throw Error('The original weapon bonus concentration ended.');
}
