// Additional rules belong to the condition that owns their duration and ending
// events. They must not change what Incapacitated or Prone means for every spell.
export const SPELL_CREATURE_TYPES=Object.freeze('aberration beast celestial construct dragon elemental fey fiend giant humanoid monstrosity ooze plant undead'.split(' '));
export function validSpellCreatureTypeRules(rules={}){
 if(!rules||typeof rules!=='object'||Array.isArray(rules))return false;
 return ['allowedCreatureTypes','excludedCreatureTypes'].every(key=>rules[key]===undefined||Array.isArray(rules[key])&&rules[key].length<=14&&new Set(rules[key]).size===rules[key].length&&rules[key].every(type=>SPELL_CREATURE_TYPES.includes(type)))&&!(rules.allowedCreatureTypes||[]).some(type=>rules.excludedCreatureTypes?.includes(type));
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
export function getSpellTargetEligibility({rules={},actor={},token={},choice=''}={}){
 if(!validSpellCreatureTypeRules(rules))throw Error('This saved spell has invalid creature-type rules. Ask the DM to review it.');
 const raw=actor.creatureType||actor.type?.type||(typeof actor.type==='string'?actor.type:'')||actor.species?.creatureType||token.creatureType||'',type=String(raw).trim().toLowerCase(),known=SPELL_CREATURE_TYPES.includes(type)?type:'';
 if(choice&&!SPELL_CREATURE_TYPES.includes(choice))throw Error('Confirm a supported target creature type.');
 if(known&&choice&&choice!==known)return {eligible:null,needsReview:true,creatureType:known,reason:'The target creature type changed. Review its current type again.'};
 const restricted=Boolean(rules.allowedCreatureTypes?.length||rules.excludedCreatureTypes?.length),resolved=known||choice;
 if(restricted&&!resolved)return {eligible:null,needsReview:true,creatureType:'',reason:'Confirm the target creature type before resolving this spell.'};
 const eligible=!resolved||(!rules.allowedCreatureTypes?.length||rules.allowedCreatureTypes.includes(resolved))&&!rules.excludedCreatureTypes?.includes(resolved);
 return {eligible,needsReview:false,creatureType:resolved,reason:eligible?'':'This spell has no effect on '+resolved+' creatures.'};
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
