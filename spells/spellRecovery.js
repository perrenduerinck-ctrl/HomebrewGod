import {validSpellMaximumHpRecoveryProfile} from './spellMaximumHpRecovery.js';
const record=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const exact=(value,keys)=>record(value)&&Object.keys(value).length===keys.length&&Object.keys(value).every(key=>keys.includes(key));
const empty=value=>value===undefined||Array.isArray(value)&&value.length===0;

// Version 1 declares disease-removal recovery, including explicitly tagged
// maximum-HP reductions. Untracked diseases still need a recorded DM decision.
export function validSpellRecoveryProfile(profile){
 return exact(profile,['version','maximumHp','choice','when'])&&profile.version===1&&
  validSpellMaximumHpRecoveryProfile(profile.maximumHp)&&profile.maximumHp.removalTag==='disease-removal'&&profile.maximumHp.selection==='all-eligible'&&
  ['automatic','condition-or-recovery'].includes(profile.choice)&&['affected','healed'].includes(profile.when)&&
  (profile.choice!=='condition-or-recovery'||profile.when==='affected');
}
export function validSpellRecoveryDefinition(spell,profile,params={},presets=[]){
 if(!record(spell)||!record(params)||!Array.isArray(presets)||!validSpellRecoveryProfile(profile)||!Number.isInteger(spell.level)||spell.level<1||spell.level>9||
  !/^instantaneous$/i.test(spell.duration||'')||spell.targeting?.duration?.type!=='instantaneous'||
  spell.concentration||spell.targeting.duration.concentration||spell.targeting?.target?.type!=='creature'||spell.targeting.area||spell.areaOfEffect||
  spell.attack||spell.attackType||spell.targeting.attack||spell.targeting.save||spell.saveAbility||spell.condition||
  !empty(spell.damage)||!empty(spell.conditions)||!empty(spell.summonForms)||
  spell.effects!==undefined&&(!Array.isArray(spell.effects)||spell.effects.some(effect=>effect?.type!=='healing'))||
  !Array.isArray(spell.healing)||presets.length<1||presets.length>2||!presets.includes('restoration')||new Set(presets).size!==presets.length||
  presets.some(value=>!['healing','healing-pool','restoration'].includes(value))||
  !Number.isInteger(params.maxTargets)||params.maxTargets<1||params.maxTargets>24||
  Object.keys(params).some(key=>!['recovery','maxTargets','targets','removesConditions','chooseRemoval','healingPool','healingExcludedCreatureTypes','allowedCreatureTypes','excludedCreatureTypes','manualRules'].includes(key))||
  !Array.isArray(params.removesConditions)||params.removesConditions.length<1||params.removesConditions.length>8||
  profile.choice==='condition-or-recovery'&&(params.chooseRemoval!==true||spell.healing.length!==0||presets.length!==1||params.maxTargets!==1)||
  profile.choice==='automatic'&&params.chooseRemoval===true||profile.when==='healed'&&spell.healing.length===0||
  spell.healing.length>0&&!presets.some(value=>['healing','healing-pool'].includes(value))||
  spell.healing.length===0&&presets.some(value=>['healing','healing-pool'].includes(value)))return false;
 return true;
}
export function spellRecoverySelected(request,decision={}){
 const profile=request?.recovery?.profile;
 return Boolean(validSpellRecoveryProfile(profile)&&(profile.choice==='automatic'||decision.removeCondition==='recovery'));
}

export const recoveryConditionId=value=>String(typeof value==='string'?value:value?.definitionId||value?.id||'').trim().toLowerCase();
