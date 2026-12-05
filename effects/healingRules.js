import {isKnownDeadCreature} from '../spells/spellHealingEligibility.js';
import {getEffectExpirationReason} from './effectDuration.js';

// Actor summaries protect ordinary sheet healing as well as spell outcomes.
// They are written/removed alongside their source effect. Authoritative callers
// pass the current room clock and initiative; an unverified summary is retained.
export function getHealingBlockReason(actor={}, {effects=[],context=null,token={}}={}) {
 if(isKnownDeadCreature(actor,token))return 'Ordinary healing cannot restore a dead creature.';
 const state=actor?.combat||actor?.spellcasting||{};
 const records=[...Object.values(state.spellHealingBlocks||{}),...(Array.isArray(effects)?effects:[])];
 const block=records.find(record=>Array.isArray(record?.modifiers)&&record.modifiers.some(m=>m.kind==='healing-restriction'&&m.mode==='restricted')&&(!context||!getEffectExpirationReason(record,context)));
 return block?'Healing is prevented by '+(block.name||'an active spell')+'.':'';
}
export function summarizeHealingBlock(record) {
 return Array.isArray(record?.modifiers)&&record.modifiers.some(m=>m.kind==='healing-restriction'&&m.mode==='restricted')
  ? {id:record.id,name:record.name,sourceId:record.sourceId,duration:structuredClone(record.duration),spell:structuredClone(record.spell||record.timing?.spell||{}),modifiers:[{kind:'healing-restriction',mode:'restricted'}]} : null;
}
