import {CORE_CONDITION_DEFINITIONS} from './effectRegistry.js';
import {calculateEffectModifiers} from './effectModifiers.js';

export function conditionEffects(actor={},token={}) {
 actor ||= {};token ||= {};
 const ids=new Set([actor.conditions,actor.combat?.conditions,actor.spellcasting?.conditions,token.conditions].flatMap(v=>Array.isArray(v)?v:[]).map(v=>String(v?.id||v||'').trim().toLowerCase()));
 return CORE_CONDITION_DEFINITIONS.filter(c=>ids.has(c.id));
}
export function getCombatActionBlockReason({actor={},token={},effects=[],resource='free'}={}) {
 const restrictions=calculateEffectModifiers({effects:[...conditionEffects(actor,token),...effects]});
 if(['action','bonus'].includes(resource)&&restrictions.actionRestricted)return 'An active condition prevents actions and bonus actions.';
 if(resource==='reaction'&&restrictions.reactionRestricted)return 'An active effect prevents reactions.';
 return '';
}
