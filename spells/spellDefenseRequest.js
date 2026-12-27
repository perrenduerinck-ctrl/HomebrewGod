import {baseSpellDurationSeconds} from './spellDuration.js';
import {validDefenseProfile,validDefenseCapture,validDefenseDefinition} from './spellDefenseProfile.js';
import {validSpellTargetLimitCapture} from './spellTargetLimits.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const equal=(a,b)=>canonical(a)===canonical(b);
export function validDefensePreset(spell,params,presets){
 return plain(params)&&validDefenseDefinition(spell,params.defense)&&presets.length===1&&presets[0]==='typed-defense'&&params.maxTargets===1&&equal(params.targetLimit,{version:1})&&Object.keys(params).every(key=>['defense','maxTargets','targetLimit','manualRules'].includes(key))&&!spell.condition&&!spell.conditions?.length&&!spell.effects?.length&&!spell.damageDice&&!spell.healingDice&&!spell.summonForms?.length;
}
export function validDefenseRequest(request={}){
 if(request.defense===undefined)return true;
 if(!validDefenseCapture(request.defense)||baseSpellDurationSeconds({duration:request.spellDuration})!==request.defense.profile.durationSeconds||request.schemaVersion!==4||!/^((characters|monsters):[^/]{1,180})$/.test(request.sourceActorKey||'')||request.sourceCollection!=='tokens'||request.concentration!==request.defense.profile.concentration||request.save!==null||request.attack!==null||!Number.isInteger(request.slotLevel)||request.slotLevel<1||request.slotLevel>9||!validSpellTargetLimitCapture(request)||request.targetLimit?.maximum!==1||request.targets?.length!==1||!Array.isArray(request.capabilities)||!request.capabilities.includes('defense-v1')||request.defense.profile.kind==='creature-ward'&&!request.capabilities.includes('creature-ward-v1'))return false;
 if(['units','damage','healing','modifiers','riders','conditions','removesConditions'].some(key=>request[key]!==undefined&&(!Array.isArray(request[key])||request[key].length))||request.temporaryHp!==0||['charm','hitPointPool','targetFacts','terrain','entity','followUps','forcedMovement','repeatAttack','saveEnding','periodicHealing','healingPool','delayedDamage','maximumHpDamage','linkedTargets','optionalBonus','temporaryHpPool','selfOnlyVersion'].some(key=>request[key]!==undefined))return false;
 return (request.rules?.allowedCreatureTypes||[]).length===0&&(request.rules?.healingExcludedCreatureTypes||[]).length===0&&!request.rules?.abilityScoreLimit&&!request.rules?.excludedCreatureTypes&&!request.rules?.wardTag;
}
export function assertDefensePayment(request,spellId,profile,{slotLevel,visibility}={}){
 if(!request||request.kind==='guided')return;if(profile===undefined&&request.defense===undefined)return;
 if(visibility==='dm'||!validDefenseProfile(profile)||!validDefenseRequest(request)||request.spellId!==spellId||request.slotLevel!==slotLevel||!equal(request.defense?.profile,profile))throw Error('The original defense rules, target or selected resource changed. Preview this cast again before spending.');
}
