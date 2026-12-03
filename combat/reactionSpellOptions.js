import { getDefaultSpellById } from '../data/defaultSpells.js';
import { getCharacterSpellSlotOptions, applyConfirmedSpellCast } from './characterCombatCommands.js';
import { getMonsterSpellAvailability, applyConfirmedMonsterSpellCast } from './monsterSpellcasting.js';
import { getSpellcasterBlockReason } from '../spells/spellCastingRules.js';
import { getCombatActionBlockReason } from '../effects/combatRules.js';

// Shared resource discovery for reactions. Every selection is re-read and paid
// by its existing canonical spell command inside the committing transaction.
export function getReactionSpellOptions({ actor = {}, kind, token = {}, effects = [], catalogIds = [], profileKey, getProfile }) {
  if (!['characters', 'monsters'].includes(kind) || typeof getProfile !== 'function') return [];
  if (getSpellcasterBlockReason(actor, { token, actorKind: kind === 'characters' ? 'character' : 'monster' }) ||
      getCombatActionBlockReason({ actor, token, effects, resource: 'reaction' })) return [];
  const definitions = new Map();
  if (kind === 'characters') {
    for (const id of catalogIds) { const spell = getDefaultSpellById(id); if (spell) definitions.set(id, { id, spell }); }
    const queue = [actor], seen = new Set(); let inspected = 0;
    while (queue.length && inspected++ < 20000) {
      const value = queue.pop(); if (!value || typeof value !== 'object' || seen.has(value)) continue; seen.add(value);
      if (typeof value.id === 'string' && typeof value.name === 'string' && !getDefaultSpellById(value.id) &&
          value.behavior?.params?.[profileKey] && getProfile(value)) definitions.set(value.id, { id: value.id, spell: value });
      for (const child of Object.values(value)) if (child && typeof child === 'object') queue.push(child);
    }
  } else {
    for (const reference of Array.isArray(actor.spellcasting?.spells) ? actor.spellcasting.spells : []) {
      const catalog = getDefaultSpellById(reference.sourceId);
      const spell = { ...catalog, ...reference, id: catalog?.id || reference.sourceId || reference.id,
        name: reference.name || catalog?.name, level: catalog?.level ?? reference.level,
        castingTime: reference.castingTime || catalog?.castingTime, range: reference.range || catalog?.range, resourceReference: reference };
      definitions.set(reference.id, { id: reference.id, spell });
    }
  }
  const result = [];
  for (const action of definitions.values()) {
    const spell = action.spell, profile = getProfile(spell); if (!profile) continue;
    const available = kind === 'characters' ? null : getMonsterSpellAvailability(actor, spell.resourceReference);
    const slots = kind === 'characters' ? getCharacterSpellSlotOptions(actor, spell) : available.kind === 'slot' ? available.options :
      available.available ? [{ kind: available.kind, level: Number(spell.level) || 1,
        label: available.kind === 'atWill' ? 'At will' : 'Spell use', remaining: available.remaining }] : [];
    for (const slot of slots.filter(slot => slot.kind !== 'ritual' && slot.remaining > 0)) {
      const selection = { kind: slot.kind, level: slot.level, sourceId: slot.sourceId || '', castingSourceId: slot.castingSourceId || '' };
      result.push({ key: JSON.stringify([action.id, selection.kind, selection.level, selection.sourceId, selection.castingSourceId]),
        spell, profile, selection, reference: spell.resourceReference || null, atWill: slot.remaining === Infinity,
        spellcastingAbility: slot.spellcastingAbility || '',
        spellcastingModifier: Number.isFinite(slot.spellcastingModifier) ? slot.spellcastingModifier : null,
        resourceLabel: slot.kind === 'normal' ? 'level ' + slot.level + ' spell slot' : slot.kind === 'pact' ? 'level ' + slot.level + ' Pact slot' :
          slot.kind === 'slot' ? 'level ' + slot.level + ' monster slot' : slot.remaining === Infinity ? 'at-will casting' : 'granted spell use',
        label: spell.name + ' · ' + slot.label });
    }
  }
  return result;
}
export function payReactionSpell(actor, kind, option) {
  const preservation = { preserveElapsedCasting: true };
  if (kind === 'characters') return applyConfirmedSpellCast(actor, option.spell, option.selection, preservation);
  if (kind === 'monsters') return applyConfirmedMonsterSpellCast(actor, option.reference, option.spell, option.selection, preservation);
  throw new Error('Select a linked reacting creature.');
}
