const plain=v=>Boolean(v&&typeof v==='object'&&!Array.isArray(v));
const feet=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=5000;
export function validGuidedEnvironmentBounds(v){return plain(v)&&Object.keys(v).length===5&&Object.keys(v).every(k=>['version','shape','rangeFeet','baseSizeFeet','sizePerExtraSlotFeet'].includes(k))&&v.version===1&&['sphere','disk'].includes(v.shape)&&feet(v.rangeFeet)&&feet(v.baseSizeFeet)&&v.baseSizeFeet>0&&feet(v.sizePerExtraSlotFeet);}
// Derive from the immutable paid slot; a reopened card cannot use today's slot.
export function guidedEnvironmentBounds(record){const p=record?.mode?.mode?.environment,level=record?.resourceSelection?.level;if(!validGuidedEnvironmentBounds(p)||!Number.isInteger(level)||level<1||level>9)return null;return {shape:p.shape,rangeFeet:p.rangeFeet,sizeFeet:p.baseSizeFeet+p.sizePerExtraSlotFeet*(level-1),sizeKind:p.shape==='sphere'?'radius':'diameter',slotLevel:level};}
import {baseSpellDurationSeconds} from './spellDuration.js';
import {createSpellTargetingData} from '../data/spellTargeting.js';
export function validGuidedEnvironmentDefinition(spell,profile){
 if(profile?.version!==2)return true;
 const targeting=spell.targeting||createSpellTargetingData(spell);
 return Array.isArray(profile.modes)&&profile.modes.every(mode=>{const bounds=mode.environment;if(bounds===undefined)return true;
  const rawRange=String(spell.range||'').match(/^\s*(\d+(?:\.\d+)?)\s*(?:feet|foot|ft\.?)\s*$/i);
  if(!validGuidedEnvironmentBounds(bounds)||spell.level!==1||!/^1 action$/i.test(spell.castingTime||'')||!rawRange||Number(rawRange[1])!==bounds.rangeFeet||targeting?.range?.type!=='distance'||targeting.range.feet!==bounds.rangeFeet||targeting?.target?.type!=='point'||targeting.save||targeting.attack||spell.attackType||spell.saveAbility||spell.damageDice||spell.healingDice||spell.condition||['damage','healing','conditions','summonForms'].some(key=>Array.isArray(spell[key])&&spell[key].length)||Array.isArray(spell.effects)&&spell.effects.some(row=>['damage','healing','condition'].includes(row?.type))||Object.keys(spell.temporaryHpBySlotLevel||{}).length||mode.duration.kind!=='timed'||baseSpellDurationSeconds(spell)!==mode.duration.seconds||baseSpellDurationSeconds({duration:spell.duration})!==mode.duration.seconds)return false;
  return bounds.shape==='sphere'?targeting.area?.shape==='sphere'&&targeting.area.radius===bounds.baseSizeFeet:targeting.area===null&&spell.placementOnly===true;
 });
}
