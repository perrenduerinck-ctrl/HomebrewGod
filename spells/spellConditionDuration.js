import {baseSpellDurationSeconds,MAX_SPELL_DURATION_SECONDS} from './spellDuration.js';
const units={seconds:1,minutes:60,hours:3600,days:86400};
const special=new Set(['until-removed','until-start-source-turn','until-end-source-turn','until-start-target-turn','until-end-target-turn']);
export function validSpellConditionTimer(value){
 return Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(key=>['version','value','unit'].includes(key))&&value.version===1&&Number.isInteger(value.value)&&value.value>=1&&value.value<=9999&&Object.hasOwn(units,value.unit)&&value.value*units[value.unit]<=MAX_SPELL_DURATION_SECONDS);
}
function inheritedTimer(spell){
 const seconds=baseSpellDurationSeconds(spell);if(!Number.isSafeInteger(seconds)||seconds<1||seconds>MAX_SPELL_DURATION_SECONDS)return null;
 for(const unit of ['days','hours','minutes','seconds'])if(seconds%units[unit]===0&&seconds/units[unit]<=9999)return {version:1,value:seconds/units[unit],unit};
 return null;
}
export function validSpellConditionDuration(condition,spell){
 return condition?.duration===undefined?Boolean(inheritedTimer(spell)):special.has(condition.duration)||validSpellConditionTimer(condition.duration);
}
export function captureSpellConditionDurations(conditions,spell){
 return conditions.map(condition=>{
  if(!validSpellConditionDuration(condition,spell))throw Error('Choose a supported duration for every spell condition.');
  return {...structuredClone(condition),duration:condition.duration===undefined?inheritedTimer(spell):structuredClone(condition.duration)};
 });
}
export function validSpellConditionDurationCapture(request={}){
 if(!Array.isArray(request.conditions))return false;
 return request.conditions.every(condition=>{
  if(!condition||typeof condition!=='object')return false;
  if(validSpellConditionTimer(condition.duration))return request.schemaVersion===4;
  if(condition.duration!==undefined)return special.has(condition.duration);
  // Legacy inherited timers used seconds and were clamped at 9999 by effects.
  // Ambiguous or truncated snapshots require review instead of a silent repair.
  const seconds=baseSpellDurationSeconds({duration:request.spellDuration});return Number.isSafeInteger(seconds)&&seconds>0&&seconds<=9999;
 });
}
export function resolveSpellConditionDuration(request,condition){
 if(validSpellConditionTimer(condition.duration))return {mode:'world-time',value:condition.duration.value,unit:condition.duration.unit};
 if(condition.duration==='until-removed')return {mode:'until-removed'};
 if(special.has(condition.duration)){const context=request.castingContext||{};return context.initiative?.combatActive?{mode:condition.duration,expiresAtWorldTime:(context.worldTime||0)+6}:{mode:'world-time',value:6,unit:'seconds'};}
 const seconds=baseSpellDurationSeconds({duration:request.spellDuration});
 if(condition.duration!==undefined||!Number.isSafeInteger(seconds)||seconds<1||seconds>9999)throw Error('This saved condition duration needs DM review before applying it.');
 return {mode:'world-time',value:seconds,unit:'seconds'};
}
