import {resolveCharacterSpellcastingStats} from '../spells/spellCastingRules.js';
import {conditionEffects} from '../effects/combatRules.js';
import {resolveNumericEffectValue,resolveRollMode} from '../effects/effectModifiers.js';
const abilities=['str','dex','con','int','wis','cha'];
const bounded=value=>Number.isInteger(value)&&Math.abs(value)<=100;
const classLevel=entry=>Number.isInteger(Number(entry?.level))&&Number(entry.level)>=1&&Number(entry.level)<=20?Number(entry.level):null;
const classId=entry=>String(entry?.classId||entry?.className||'').trim().toLowerCase();
function classEntries(actor){
 if(Array.isArray(actor.classProgression?.classes))return actor.classProgression.classes;
 if(Array.isArray(actor.classProgression))return actor.classProgression;
 return actor.classId||actor.className?[{classId:actor.classId,className:actor.className,subclassId:actor.subclassId,subclassName:actor.subclassName,level:actor.level}]:[];
}
export function getCounterspellCheckContext({actor={},kind,spell={},selection={},token={},effects=[],fearSourceVisible=null}={}){
 let ability='',baseBonus=null,featureBonus=0,proficiencyBonus=null,needsReview=false;const notes=[];
 if(kind==='characters'){
  const stats=resolveCharacterSpellcastingStats(actor,spell,{sourceId:selection.castingSourceId||''});ability=stats.ability;baseBonus=stats.spellcastingModifier;
  const entries=classEntries(actor),knownClasses=entries.length>0&&entries.every(entry=>classLevel(entry)!==null&&['artificer','barbarian','bard','cleric','druid','fighter','monk','paladin','ranger','rogue','sorcerer','warlock','wizard'].includes(classId(entry)));
  const explicit=actor.combat?.proficiencyBonus,total=knownClasses?entries.reduce((sum,entry)=>sum+classLevel(entry),0):Number(actor.classProgression?.totalLevel||actor.level||actor.combat?.level);
  if(Number.isInteger(explicit)&&explicit>=0&&explicit<=20)proficiencyBonus=explicit;
  else if(Number.isInteger(total)&&total>=1&&total<=20)proficiencyBonus=2+Math.floor((total-1)/4);
  const jack=entries.some(entry=>classId(entry)==='bard'&&classLevel(entry)>=2);
  const abjurer=entries.some(entry=>classId(entry)==='wizard'&&classLevel(entry)>=10&&(['abjuration','wizard:abjuration'].includes(String(entry.subclassId||'').toLowerCase())||!entry.subclassId&&/^(school of )?abjuration$/i.test(String(entry.subclassName||''))));
  const school=String(spell.school?.id||spell.school?.name||spell.school||'').trim().toLowerCase();
  if(abjurer&&!school){needsReview=true;notes.push('Confirm whether Improved Abjuration applies to this custom spell school.');}
  if(abjurer&&school==='abjuration'){
   if(proficiencyBonus===null)needsReview=true;else{featureBonus=proficiencyBonus;notes.push('Improved Abjuration +'+featureBonus+' (proficiency).');}
  }else if(jack){
   if(proficiencyBonus===null)needsReview=true;else{featureBonus=Math.floor(proficiencyBonus/2);notes.push('Jack of All Trades +'+featureBonus+' (half proficiency).');}
  }
  if(!knownClasses){needsReview=true;notes.push('The class check features need DM review.');}
 }else if(kind==='monsters'){
  ability=String(actor.spellcasting?.ability||'').toLowerCase();const score=actor.abilities?.[ability];
  baseBonus=abilities.includes(ability)&&typeof score==='number'&&Number.isFinite(score)?Math.floor((score-10)/2):null;
 }
 if(!abilities.includes(ability))ability='';
 if(!bounded(baseBonus)){baseBonus=null;needsReview=true;notes.push('Confirm the spellcasting ability-check bonus.');}
 const own=[...conditionEffects(actor,token),...effects],frightened=own.some(effect=>effect.type==='condition'&&(effect.definitionId||effect.id)==='frightened');
 const active=own.filter(effect=>!(effect.type==='condition'&&(effect.definitionId||effect.id)==='frightened')||fearSourceVisible===true);
 const withoutMode=excluded=>active.map(effect=>({...effect,modifiers:(effect.modifiers||[]).filter(modifier=>modifier.mode!==excluded)}));
 const advantage=resolveRollMode('ability-check',withoutMode('disadvantage'),{ability})==='advantage';
 const disadvantage=resolveRollMode('ability-check',withoutMode('advantage'),{ability})==='disadvantage';
 const mode=advantage&&disadvantage?'normal':advantage?'advantage':disadvantage?'disadvantage':'normal';
 const requiresFearChoice=frightened&&typeof fearSourceVisible!=='boolean';
 if(requiresFearChoice)notes.push('Confirm whether the fear source is in sight for this ability check.');
 for(const effect of active)if((effect.modifiers||[]).some(modifier=>modifier.kind==='ability-check'&&(!modifier.ability||modifier.ability===ability)))notes.push(String(effect.name||effect.id||'Ability-check effect').slice(0,120)+' affects this check.');
 if(active.some(effect=>(effect.spell||effect.timing?.spell)?.optionalBonus?.kind==='ability-check'))notes.unshift('A one-use ability bonus is active. Record it with the active-effect controls, then supply the adjusted external check total here; this automatic Counterspell check does not spend that bonus.');
 const computed=baseBonus===null?null:resolveNumericEffectValue('ability-check',baseBonus+featureBonus,active,{ability});
 const bonus=needsReview||!bounded(computed)?null:computed;
 return {ability,baseBonus,featureBonus,proficiencyBonus,bonus,advantage,disadvantage,mode,requiresFearChoice,needsReview,notes:[...new Set(notes)].slice(0,10)};
}
export function validCounterspellCheckContext(context){
 return Boolean(context&&typeof context==='object'&&!Array.isArray(context)&&Object.keys(context).every(key=>['ability','baseBonus','featureBonus','proficiencyBonus','bonus','advantage','disadvantage','mode','requiresFearChoice','needsReview','notes'].includes(key))&&
  (context.ability===''||abilities.includes(context.ability))&&['baseBonus','bonus'].every(key=>context[key]===null||bounded(context[key]))&&bounded(context.featureBonus)&&
  (context.proficiencyBonus===null||Number.isInteger(context.proficiencyBonus)&&context.proficiencyBonus>=0&&context.proficiencyBonus<=20)&&
  ['advantage','disadvantage','requiresFearChoice','needsReview'].every(key=>typeof context[key]==='boolean')&&['normal','advantage','disadvantage'].includes(context.mode)&&
  Array.isArray(context.notes)&&context.notes.length<=10&&context.notes.every(note=>typeof note==='string'&&note.length<=500));
}
