import {LEVEL_ONE_COMMAND_PROFILES} from '../data/levelOneCommandProfiles.js';
import {getSpellTargetEligibility} from './spellConditionRules.js';
import {hitTurnSignature} from './spellHitTurnTiming.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const exact=(value,keys)=>plain(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));
export function validCommandProfile(profile){return plain(profile)&&hitTurnSignature(profile)===hitTurnSignature(LEVEL_ONE_COMMAND_PROFILES.command);}
export function commandLinkedTargets(profile){if(!validCommandProfile(profile))throw Error('Review the original one-word command rules.');return{version:3,primaryRangeFeet:profile.rangeFeet,secondaryRangeFeet:profile.pairRangeFeet,allTargetsWithinRange:true,primaryRequiresSight:true,allPairsWithinRange:true};}
export function commandTargetMaximum(profile,slotLevel){if(!validCommandProfile(profile)||!Number.isInteger(slotLevel)||slotLevel<1||slotLevel>9)throw Error('Choose the actual Command slot or base-level free use.');return slotLevel;}
export function validCommandPreset(spell,params,presets){
 const allowed=['command','maxTargets','targets','linkedTargets','excludedCreatureTypes','manualRules'];
 return validCommandProfile(params.command)&&Array.isArray(presets)&&presets.length===1&&presets[0]==='save-command'&&Object.keys(params).every(key=>allowed.includes(key))&&Number(spell.level)===1&&String(spell.mechanicsEdition||spell.rulesEdition||'2014')==='2014'&&/^1 action$/i.test(spell.castingTime||'')&&/^1 round$/i.test(spell.duration||'')&&!spell.concentration&&!spell.targeting?.duration?.concentration&&(spell.targeting?.save?.ability||spell.saveAbility)==='wis'&&(spell.targeting?.save?.success||spell.saveSuccess)==='none'&&(spell.targeting?.range?.feet===60||/^60 feet$/i.test(spell.range||''))&&!(spell.damage?.length||spell.healing?.length||spell.conditions?.length||spell.attackType)&&(!spell.effects||Array.isArray(spell.effects)&&spell.effects.every(effect=>effect.type==='saving-throw'&&effect.ability==='wis'&&effect.success==='none'))&&params.maxTargets===9&&hitTurnSignature(params.targets)===hitTurnSignature({baseCount:1,baseLevel:1,perSlot:1})&&hitTurnSignature(params.linkedTargets)===hitTurnSignature(commandLinkedTargets(params.command))&&hitTurnSignature(params.excludedCreatureTypes)===hitTurnSignature(['undead']);
}
export function captureCommandChoice(profile,{word='',command='',customInstructions=''}={}){
 if(!validCommandProfile(profile)||typeof word!=='string'||typeof command!=='string'||typeof customInstructions!=='string')throw Error('Review the original word and command behavior.');
 const spoken=String(word).trim(),instructions=String(customInstructions).trim();
 // Spelling alone cannot determine meaning or whether an order is harmful.
 // Preserve the actual word and the DM's selected standard/custom behavior.
 if(spoken.length>80||!/^\p{L}[\p{L}\p{M}]*(?:['’\-][\p{L}\p{M}]+)*$/u.test(spoken)||!profile.commands.includes(command)||instructions.length>1000||(command==='custom'?!instructions:Boolean(instructions)))throw Error('Record one actual spoken word and its standard behavior, or a bounded custom DM instruction.');
 return{version:1,word:spoken,command,customInstructions:instructions};
}
export function validCommandChoice(value){if(!exact(value,['version','word','command','customInstructions'])||value.version!==1)return false;try{return hitTurnSignature(captureCommandChoice(LEVEL_ONE_COMMAND_PROFILES.command,value))===hitTurnSignature(value);}catch{return false;}}

// Current creature type is shared with normal spell eligibility. No charm
// immunity, obedience, language comprehension or harmfulness is invented.
export function reviewCommandTarget(profile,{actor={},token={},choices={}}={}){
 actor ||= {};token ||= {};
 if(!validCommandProfile(profile)||!plain(choices)||Object.keys(choices).some(key=>!['targetCreatureType','casterSight','understandsLanguage','directlyHarmful','note'].includes(key)))throw Error('Review the actual Command target and listed eligibility facts.');
 const type=getSpellTargetEligibility({rules:{excludedCreatureTypes:profile.excludedCreatureTypes},actor,token,choice:choices.targetCreatureType||''});
 if(type.needsReview)return{eligible:null,needsReview:true,reason:type.reason,creatureType:type.creatureType};
 if(!type.eligible)return{eligible:false,needsReview:false,reason:type.reason,creatureType:type.creatureType,facts:{}};
 const facts={};for(const name of ['casterSight','understandsLanguage','directlyHarmful']){const value=choices[name];if(typeof value!=='boolean')return{eligible:null,needsReview:true,reason:'Confirm the actual '+name+' fact for this original Command target.',creatureType:type.creatureType};facts[name]=value;}
 const note=String(choices.note||'').trim();if(!note||note.length>1000)return{eligible:null,needsReview:true,reason:'Record the DM review of the original word, language and direct harm.',creatureType:type.creatureType};
 const eligible=facts.casterSight&&facts.understandsLanguage&&!facts.directlyHarmful;
 return{eligible,needsReview:false,reason:eligible?'':'This original Command has no effect: the caster cannot see the target, the language is not understood, or the order is directly harmful.',creatureType:type.creatureType,facts,note};
}
