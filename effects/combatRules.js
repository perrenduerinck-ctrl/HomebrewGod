import {conditionActorKey} from './conditionSourceRules.js';
import {CORE_CONDITION_DEFINITIONS} from './effectRegistry.js';
import {calculateEffectModifiers} from './effectModifiers.js';
import {turnBuffConditionImmunities} from '../spells/spellTurnBuffProfile.js';

export function conditionEffects(actor={},token={}, {inactiveEffectIds=[],effects=[]}={}) {
 actor ||= {};token ||= {};
 const inactive=new Set(inactiveEffectIds),physicalMonster=conditionActorKey(token).startsWith('monsters:');
 const ids=new Set([actor.conditions,actor.combat?.conditions,actor.spellcasting?.conditions,token.conditions,...[...(!physicalMonster?[actor.combat?.effectConditions,actor.spellcasting?.effectConditions,actor.effectConditions]:[]),token.effectConditions].map(value=>Object.entries(value||{}).filter(([id])=>!inactive.has(id)).map(([,row])=>row))].flatMap(v=>Array.isArray(v)?v:[]).map(v=>String(v?.definitionId||v?.id||v?.name||v||'').trim().toLowerCase()));
 const immune=new Set(turnBuffConditionImmunities(effects.filter(effect=>!inactive.has(effect.id)),{targetActorKey:conditionActorKey(token),tokenId:token.id}));
 return CORE_CONDITION_DEFINITIONS.filter(c=>ids.has(c.id)&&!immune.has(c.id));
}
// Suppression is a current projection. It must not delete a fear source, end
// its concentration, or restart its duration when the immunity later ends.
export function activeCombatEffects({actor={},token={},effects=[],inactiveEffectIds=[]}={}){
 actor ||= {};token ||= {};
 const inactive=new Set(inactiveEffectIds),current=effects.filter(effect=>!inactive.has(effect.id)),immune=new Set(turnBuffConditionImmunities(current,{targetActorKey:conditionActorKey(token),tokenId:token.id}));
 return [...conditionEffects(actor,token,{inactiveEffectIds,effects:current}),...current].filter(effect=>effect.type!=='condition'||!immune.has(effect.definitionId||effect.id));
}
export function getCombatActionBlockReason({actor={},token={},effects=[],resource='free',inactiveEffectIds=[]}={}) {
 const active=activeCombatEffects({actor,token,effects,inactiveEffectIds});
 if(active.some(effect=>effect.commandBlocksFreeActions))return 'Command: this creature must halt or has ended its commanded turn. Advance the actual turn before taking another action.';
 const restrictions=calculateEffectModifiers({effects:active});
 const names=[...new Set(active.filter(e=>e.type==='condition').map(e=>e.definitionId||e.id))];
 const detail=names.length?' ('+names.join(', ')+')':'';
 if(['action','bonus'].includes(resource)&&restrictions.actionRestricted)return 'An active condition'+detail+' prevents actions and bonus actions (incapacitated).';
 if(resource==='reaction'&&restrictions.reactionRestricted)return 'An active effect prevents reactions.';
 return '';
}
