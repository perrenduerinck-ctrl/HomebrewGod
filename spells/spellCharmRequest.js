import {validCharmProfile,validCharmCapture,charmLinkedTargets} from './spellCharmProfile.js';
import {validSpellConditionTimer} from './spellConditionDuration.js';
import {validLinkedTargetCapture} from './spellLinkedTargets.js';
import {validSpellTargetLimitCapture} from './spellTargetLimits.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const equal=(a,b)=>canonical(a)===canonical(b);
const units={seconds:1,minutes:60,hours:3600,days:86400};
export function validCharmRequest(request={}){
 if(request.charm===undefined)return true;
 if(!validCharmCapture(request.charm)||request.schemaVersion!==4||!/^((characters|monsters):[^/]{1,180})$/.test(request.sourceActorKey||'')||request.sourceCollection!=='tokens'||request.concentration!==false||request.save?.ability!=='wis'||request.save.success!=='none'||request.attack!==null||!Number.isInteger(request.slotLevel)||request.slotLevel<1||request.slotLevel>9||!validSpellTargetLimitCapture(request)||request.targetLimit?.maximum!==request.slotLevel||!request.linkedTargets||!validLinkedTargetCapture(request)||!equal(request.linkedTargets.profile,charmLinkedTargets(request.charm.profile))||!Array.isArray(request.capabilities)||!request.capabilities.includes('charm-v1'))return false;
 if(['units','damage','healing','modifiers','riders'].some(key=>request[key]!==undefined&&(!Array.isArray(request[key])||request[key].length))||request.temporaryHp!==0||['hitPointPool','targetFacts','terrain','entity','followUps','forcedMovement','repeatAttack','saveEnding','periodicHealing','healingPool','delayedDamage','maximumHpDamage'].some(key=>request[key]!==undefined))return false;
 const profile=request.charm.profile,rules=request.rules;
 if(!equal(rules?.allowedCreatureTypes,[profile.creatureType])||profile.maximumIntelligence===null&&rules?.abilityScoreLimit!==undefined||profile.maximumIntelligence!==null&&!equal(rules?.abilityScoreLimit,{ability:'int',maximum:profile.maximumIntelligence}))return false;
 if(!Array.isArray(request.conditions)||request.conditions.length!==1)return false;
 const condition=request.conditions[0];return plain(condition)&&Object.keys(condition).every(key=>['id','when','duration'].includes(key))&&condition.id==='charmed'&&condition.when==='failed-save'&&validSpellConditionTimer(condition.duration)&&condition.duration.value*units[condition.duration.unit]===profile.durationSeconds;
}
export function assertCharmPayment(request,spellId,profile,{slotLevel,visibility}={}){
 if(!request||request.kind==='guided')return;
 if(profile===undefined&&request.charm===undefined)return;
 if(visibility==='dm'||!validCharmProfile(profile)||!validCharmRequest(request)||request.spellId!==spellId||request.slotLevel!==slotLevel||!equal(request.charm?.profile,profile))throw Error('The charm rules, targets or selected resource changed. Preview this cast again before spending.');
}
