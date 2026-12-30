import {validControlledCantrip} from './controlledCantripProfiles.js';
import {MAX_SPELL_DURATION_SECONDS} from './spellDuration.js';
import {validGuidedEnvironmentCleanup} from './guidedEnvironmentCleanup.js';
import {validGuidedEnvironmentBounds} from './guidedEnvironmentBounds.js';
import {validGuidedCompanionMode} from './guidedCompanion.js';
import {validSpellConsumableMode} from './spellConsumables.js';
// Typed deterministic choices surrounding a DM-reviewed environmental outcome.
// These profiles do not claim to edit map objects, terrain, or creature senses.
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
const keys=(value,allowed)=>Object.keys(value).every(key=>allowed.includes(key));
const text=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max;
export function validSpellGuidedMode(mode){
 return Boolean(plain(mode)&&keys(mode,['id','label','instructions','prompts','duration','control','environment','companion','consumable'])&&(mode.environment===undefined||validGuidedEnvironmentBounds(mode.environment))&&(mode.companion===undefined||validGuidedCompanionMode(mode))&&(mode.consumable===undefined||validSpellConsumableMode(mode))&&
  typeof mode.id==='string'&&/^[a-z][a-z0-9-]{0,59}$/.test(mode.id)&&text(mode.label,120)&&text(mode.instructions,2000)&&
  Array.isArray(mode.prompts)&&mode.prompts.length>0&&mode.prompts.length<=8&&mode.prompts.every(value=>text(value,500))&&
  plain(mode.duration)&&keys(mode.duration,['kind','seconds','concentration','label'])&&
  ['instantaneous','timed','special'].includes(mode.duration.kind)&&typeof mode.duration.concentration==='boolean'&&(mode.control===undefined?mode.duration.concentration===false:validControlledCantrip(mode.control))&&text(mode.duration.label,120)&&
  (mode.duration.kind==='timed'?Number.isInteger(mode.duration.seconds)&&mode.duration.seconds>0&&mode.duration.seconds<=MAX_SPELL_DURATION_SECONDS:mode.duration.seconds===null));
}
export function validSpellGuidedModes(profile){
 return Boolean(plain(profile)&&keys(profile,['version','maxActive','recastEndsExisting','modes','cleanup'])&&[1,2,3,4].includes(profile.version)&&([2,3].includes(profile.version)?validGuidedEnvironmentCleanup(profile.cleanup):profile.cleanup===undefined)&&
  (profile.maxActive===null||Number.isInteger(profile.maxActive)&&profile.maxActive>=1&&profile.maxActive<=3)&&typeof profile.recastEndsExisting==='boolean'&&
  (!profile.recastEndsExisting||profile.maxActive===1)&&Array.isArray(profile.modes)&&profile.modes.length>0&&profile.modes.length<=8&&
  profile.modes.every(mode=>validSpellGuidedMode(mode)&&(profile.version!==1||mode.environment===undefined)&&(profile.version===3?validGuidedCompanionMode(mode)&&mode.environment===undefined:mode.companion===undefined)&&(profile.version===4?validSpellConsumableMode(mode):mode.consumable===undefined))&&new Set(profile.modes.map(mode=>mode.id)).size===profile.modes.length);
}
export function captureSpellGuidedMode(profile,modeId){
 if(!validSpellGuidedModes(profile))throw Error('Review this spell’s named effect modes.');
 const mode=profile.modes.find(row=>row.id===modeId);
 if(!mode)throw Error('Choose the specific spell effect before casting.');
 return structuredClone({version:profile.version,maxActive:profile.maxActive,recastEndsExisting:profile.recastEndsExisting,mode,...([2,3].includes(profile.version)?{cleanup:profile.cleanup}:{})});
}
export function validSpellGuidedModeCapture(value){
 return Boolean(plain(value)&&keys(value,['version','maxActive','recastEndsExisting','mode','cleanup'])&&
  validSpellGuidedModes({version:value.version,maxActive:value.maxActive,recastEndsExisting:value.recastEndsExisting,modes:[value.mode],...(value.cleanup!==undefined?{cleanup:value.cleanup}:{})}));
}
