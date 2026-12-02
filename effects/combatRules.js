import {CORE_CONDITION_DEFINITIONS} from './effectRegistry.js';
import {calculateEffectModifiers} from './effectModifiers.js';

export function conditionEffects(actor={},token={}) {
 actor ||= {};token ||= {};
 const ids=new Set([actor.conditions,actor.combat?.conditions,actor.spellcasting?.conditions,token.conditions,...[actor.combat?.effectConditions,actor.spellcasting?.effectConditions,actor.effectConditions,token.effectConditions].map(value=>Object.values(value||{}))].flatMap(v=>Array.isArray(v)?v:[]).map(v=>String(v?.definitionId||v?.id||v?.name||v||'').trim().toLowerCase()));
 return CORE_CONDITION_DEFINITIONS.filter(c=>ids.has(c.id));
}
export function getCombatActionBlockReason({actor={},token={},effects=[],resource='free'}={}) {
 const active=[...conditionEffects(actor,token),...effects];
 const restrictions=calculateEffectModifiers({effects:active});
 const names=[...new Set(active.filter(e=>e.type==='condition').map(e=>e.definitionId||e.id))];
 const detail=names.length?' ('+names.join(', ')+')':'';
 if(['action','bonus'].includes(resource)&&restrictions.actionRestricted)return 'An active condition'+detail+' prevents actions and bonus actions (incapacitated).';
 if(resource==='reaction'&&restrictions.reactionRestricted)return 'An active effect prevents reactions.';
 return '';
}
