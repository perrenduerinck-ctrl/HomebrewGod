import {validSavedSavingThrows} from '../combat/savedSavingThrowValidation.js';
import {SPELL_CREATURE_TYPES} from './spellConditionRules.js';
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const only=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
// These are DM-owned results for the confirmed world declaration, never a roll
// copied from the character's still-editable proposal.
export function validCommandSave(value,targetTokenId,saveDc){
 if(!only(value,['version','decisionId','eligible','creatureType','facts','note','roll','byUid','worldTime','atMillis'])||value.version!==1||!id(value.decisionId)||!id(value.byUid)||typeof value.eligible!=='boolean'||!SPELL_CREATURE_TYPES.includes(value.creatureType)||typeof value.note!=='string'||!value.note.trim()||value.note.length>1000||![value.worldTime,value.atMillis].every(n=>Number.isFinite(n)&&n>=0))return false;
 if(value.eligible)return only(value.facts,['casterSight','understandsLanguage','directlyHarmful'])&&value.facts.casterSight===true&&value.facts.understandsLanguage===true&&value.facts.directlyHarmful===false&&value.roll?.ability==='wis'&&value.roll.dc===saveDc&&validSavedSavingThrows({[targetTokenId]:value.roll},[targetTokenId]);
 return value.roll===null&&(value.creatureType==='undead'||only(value.facts,['casterSight','understandsLanguage','directlyHarmful'])&&Object.values(value.facts).every(v=>typeof v==='boolean')&&(!value.facts.casterSight||!value.facts.understandsLanguage||value.facts.directlyHarmful));
}
