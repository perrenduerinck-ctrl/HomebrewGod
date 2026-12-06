// Additional rules belong to the condition that owns their duration and ending
// events. They must not change what Incapacitated or Prone means for every spell.
export const SPELL_CREATURE_TYPES=Object.freeze('aberration beast celestial construct dragon elemental fey fiend giant humanoid monstrosity ooze plant undead'.split(' '));
export function validSpellCreatureTypeRules(rules={}){
 if(!rules||typeof rules!=='object'||Array.isArray(rules))return false;
 return ['allowedCreatureTypes','excludedCreatureTypes'].every(key=>rules[key]===undefined||Array.isArray(rules[key])&&rules[key].length<=14&&new Set(rules[key]).size===rules[key].length&&rules[key].every(type=>SPELL_CREATURE_TYPES.includes(type)))&&!(rules.allowedCreatureTypes||[]).some(type=>rules.excludedCreatureTypes?.includes(type));
}

const abilities=new Set(['str','dex','con','int','wis','cha']);
export function validSpellAbilityScoreLimit(value){
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!['ability','minimum','maximum'].includes(key))||!abilities.has(value.ability))return false;
 const keys=['minimum','maximum'].filter(key=>Object.hasOwn(value,key));
 return keys.length>0&&keys.every(key=>Number.isInteger(value[key])&&value[key]>=0&&value[key]<=100)&&!(keys.length===2&&value.minimum>value.maximum);
}
export function validSpellTargetRules(rules={}){
 return validSpellCreatureTypeRules(rules)&&validSpellAbilityScoreLimit(rules.abilityScoreLimit)&&(rules.healingExcludedCreatureTypes===undefined||Array.isArray(rules.healingExcludedCreatureTypes)&&rules.healingExcludedCreatureTypes.length<=14&&rules.healingExcludedCreatureTypes.every(type=>SPELL_CREATURE_TYPES.includes(type)));
}
function scoreValue(value){
 const number=typeof value==='number'?value:typeof value==='string'&&/^\d+$/.test(value.trim())?Number(value.trim()):null;
 return Number.isInteger(number)&&number>=0&&number<=100?number:null;
}

export function validSpellConditionDependencies(entries){
 if(!Array.isArray(entries)||entries.length>8)return false;
 const byId=new Map(entries.map(entry=>[entry?.id,entry]));
 if(entries.some(entry=>entry?.requiresCondition!==undefined)&&byId.size!==entries.length)return false;
 for(const entry of entries){
  const seen=new Set([entry?.id]);let current=entry;
  while(current?.requiresCondition!==undefined){
   const parent=current.requiresCondition;
   if(typeof parent!=='string'||!parent||!byId.has(parent)||seen.has(parent))return false;
   seen.add(parent);current=byId.get(parent);
  }
 }
 return true;
}
export function getSpellTargetEligibility({rules={},actor={},token={},choice='',abilityScoreChoice=null}={}){
 if(!validSpellTargetRules(rules))throw Error('This saved spell has invalid target rules. Ask the DM to review it.');
 // Character/player/enemy describe record roles, not creature types. An
 // explicitly unknown canonical type must not borrow a stale token mirror.
 const category=typeof actor.type==='string'?actor.type.trim().toLowerCase():'';
 const raw=Object.hasOwn(actor,'creatureType')?actor.creatureType:actor.type?.type??(SPELL_CREATURE_TYPES.includes(category)?category:actor.species?.creatureType??token.creatureType??'');
 const type=String(raw??'').trim().toLowerCase(),known=SPELL_CREATURE_TYPES.includes(type)?type:'';
 if(choice&&!SPELL_CREATURE_TYPES.includes(choice))throw Error('Confirm a supported target creature type.');
 if(known&&choice&&choice!==known)return {eligible:null,needsReview:true,needsCreatureType:true,creatureType:known,reason:'The target creature type changed. Review its current type again.'};
 const restricted=Boolean(rules.allowedCreatureTypes?.length||rules.excludedCreatureTypes?.length),resolved=known||choice;
 if(restricted&&!resolved)return {eligible:null,needsReview:true,needsCreatureType:true,creatureType:'',reason:'Confirm the target creature type before resolving this spell.'};
 const eligible=!resolved||(!rules.allowedCreatureTypes?.length||rules.allowedCreatureTypes.includes(resolved))&&!rules.excludedCreatureTypes?.includes(resolved);
 let reviewNote=!known&&choice?'DM confirmed target creature type: '+choice+'.':'';
 const base={eligible,needsReview:false,creatureType:resolved,reason:eligible?'':'This spell has no effect on '+resolved+' creatures.'};
 if(!eligible||!rules.abilityScoreLimit)return {...base,...(reviewNote?{reviewNote}:{})};
 const limit=rules.abilityScoreLimit,label=limit.ability.toUpperCase(),linked=token.linkedCharacterId||token.linkedMonsterId||token.linkedMonster?.id||token.spellForm;
 let rawScore,found=false;for(const values of [actor.abilities?.scores,actor.abilities,actor.stats])if(values&&Object.hasOwn(values,limit.ability)){rawScore=values[limit.ability];found=true;break;}if(!found&&!linked)rawScore=token.abilities?.[limit.ability];
 const knownScore=scoreValue(rawScore),hasChoice=abilityScoreChoice!==null&&abilityScoreChoice!==undefined&&String(abilityScoreChoice).trim()!=='',selected=hasChoice?scoreValue(abilityScoreChoice):null;
 const pending=reason=>({...base,eligible:null,needsReview:true,needsAbilityScore:true,requiredAbility:limit.ability,reason});
 if(hasChoice&&selected===null)return pending('Confirm a whole-number target '+label+' score from 0 to 100.');
 if(knownScore!==null&&hasChoice&&selected!==knownScore)return pending('The target '+label+' score changed to '+knownScore+'. Review its current score again.');
 const score=knownScore??selected;if(score===null)return pending('Confirm the target\'s '+label+' score before resolving this spell.');
 if(knownScore===null&&hasChoice)reviewNote=[reviewNote,'DM confirmed target '+label+' score: '+score+'.'].filter(Boolean).join(' ');
 const accepted=(!Object.hasOwn(limit,'minimum')||score>=limit.minimum)&&(!Object.hasOwn(limit,'maximum')||score<=limit.maximum),bounds=[...(Object.hasOwn(limit,'minimum')?['at least '+limit.minimum]:[]),...(Object.hasOwn(limit,'maximum')?['at most '+limit.maximum]:[])].join(' and ');
 return {...base,eligible:accepted,reason:accepted?'':'This spell has no effect on a creature with '+label+' '+score+' (requires '+label+' '+bounds+').',requiredAbility:limit.ability,abilityScore:score,...(reviewNote?{reviewNote}:{})};
}

export function validSpellConditionModifiers(values){
 if(values===undefined)return true;
 if(!Array.isArray(values)||values.length>4)return false;
 const keys=new Set();
 return values.every(value=>{
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!['kind','mode','value'].includes(key)))return false;
  const key=value.kind+':'+value.mode;if(keys.has(key))return false;keys.add(key);
  if(value.kind==='standing-restriction')return value.mode==='restricted'&&(!Object.hasOwn(value,'value')||value.value===0);
  return value.kind==='speed'&&['bonus','penalty','set','minimum','maximum'].includes(value.mode)&&typeof value.value==='number'&&Number.isFinite(value.value)&&value.value>=0&&value.value<=100;
 });
}

export function describeSpellConditionModifiers(values=[]){
 if(!validSpellConditionModifiers(values))throw Error('Choose supported rules for this condition.');
 return values.map(value=>value.kind==='standing-restriction'?'Cannot stand up while this effect lasts':value.kind==='speed'&&value.mode==='maximum'&&value.value===0?'Speed is 0 while this effect lasts':value.kind==='speed'?'Speed '+value.mode+' '+value.value+' feet':'').filter(Boolean);
}
