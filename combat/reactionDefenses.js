import {SPELL_REACTION_PROFILES,validReactionDefenseProfile} from '../data/spellReactionProfiles.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from './characterCombatCommands.js';
import {getMonsterSpellAvailability,applyConfirmedMonsterSpellCast} from './monsterSpellcasting.js';
import {getSpellcasterBlockReason} from '../spells/spellCastingRules.js';
import {getCombatActionBlockReason} from '../effects/combatRules.js';
export {validReactionDefenseProfile} from '../data/spellReactionProfiles.js';
export function getReactionDefenseProfile(spell={}) {
 const behavior=getSpellBehavior(spell),p=behavior.reactionDefense;
 return behavior.supported&&validReactionDefenseProfile(p)?structuredClone(p):null;
}
export function getReactionDefenseOptions({actor={},kind,token={},effects=[]}) {
 if(!['characters','monsters'].includes(kind))return [];
 if(getSpellcasterBlockReason(actor,{token,actorKind:kind==='characters'?'character':'monster'})||getCombatActionBlockReason({actor,token,effects,resource:'reaction'}))return [];
 const definitions=new Map();
 if(kind==='characters'){
  for(const id of Object.keys(SPELL_REACTION_PROFILES)){const spell=getDefaultSpellById(id);if(spell)definitions.set(id,{id,spell});}
  // Saved custom definitions retain their shared defense profile. Scan only
  // bounded actor data, without loading the sheet UI, weapons or inventory.
  const queue=[actor],seen=new Set();let inspected=0;
  while(queue.length&&inspected++<20000){const value=queue.pop();if(!value||typeof value!=='object'||seen.has(value))continue;seen.add(value);if(typeof value.id==='string'&&typeof value.name==='string'&&!getDefaultSpellById(value.id)&&validReactionDefenseProfile(value.behavior?.params?.reactionDefense))definitions.set(value.id,{id:value.id,spell:value});for(const child of Object.values(value))if(child&&typeof child==='object')queue.push(child);}
 }else for(const reference of Array.isArray(actor.spellcasting?.spells)?actor.spellcasting.spells:[]){const catalog=getDefaultSpellById(reference.sourceId);const spell={...catalog,...reference,id:catalog?.id||reference.sourceId||reference.id,name:reference.name||catalog?.name,level:catalog?.level??reference.level,castingTime:reference.castingTime||catalog?.castingTime,resourceReference:reference};definitions.set(reference.id,{id:reference.id,spell});}
 const result=[];
 for(const action of definitions.values()){const spell=action.spell,profile=getReactionDefenseProfile(spell);if(!profile)continue;
  const available=kind==='characters'?null:getMonsterSpellAvailability(actor,spell.resourceReference);
  const slots=kind==='characters'?getCharacterSpellSlotOptions(actor,spell):(available.kind==='slot'?available.options:available.available?[{kind:available.kind,level:Number(spell.level)||1,label:available.kind==='atWill'?'At will':'Spell use',remaining:available.remaining}]:[]);
  for(const slot of slots.filter(s=>s.kind!=='ritual'&&s.remaining>0)){
   const selection={kind:slot.kind,level:slot.level,sourceId:slot.sourceId||'',castingSourceId:slot.castingSourceId||''};
   result.push({key:JSON.stringify([action.id,selection.kind,selection.level,selection.sourceId,selection.castingSourceId]),spell,profile,selection,reference:spell.resourceReference||null,atWill:slot.remaining===Infinity,resourceLabel:slot.kind==='normal'?'level '+slot.level+' spell slot':slot.kind==='pact'?'level '+slot.level+' Pact slot':slot.kind==='slot'?'level '+slot.level+' monster slot':slot.remaining===Infinity?'at-will casting':'granted spell use',label:spell.name+' · '+slot.label});
  }
 }
 return result;
}
export function payReactionDefense(actor,kind,option) {
 const preservation={preserveElapsedCasting:true};
 return kind==='characters'?applyConfirmedSpellCast(actor,option.spell,option.selection,preservation):applyConfirmedMonsterSpellCast(actor,option.reference,option.spell,option.selection,preservation);
}
