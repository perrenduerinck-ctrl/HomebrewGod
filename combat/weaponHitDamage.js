import {cloneFirestoreData} from '../shared/firestoreData.js';
import {rollSpellDice,validSavedSpellDiceRoll} from '../spells/spellDice.js';
import {DAMAGE_TYPES} from './damageResponses.js';
import {reactionRollSignature} from './reactionWindows.js';

const id = value => typeof value === 'string' && value.length > 0 && value.length <= 180 && !value.includes('/');
const plain = value => value && typeof value === 'object' && !Array.isArray(value);
const canonical = value => JSON.stringify(value, (_key, row) => plain(row)
  ? Object.fromEntries(Object.entries(row).filter(([, child]) => child !== undefined).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) : row);
const only = (value, keys) => plain(value) && Object.keys(value).every(key => keys.includes(key));
const supportedDice = value => typeof value === 'string' && /^(?:[1-9]|[1-9]\d)d(?:[2-9]|[1-9]\d{1,2})$/.test(value);
const note = value => typeof value === 'string' && value.trim().length >= 10 && value.length <= 500;

// This opt-in captures base weapon damage at the recorded attack. It does not
// invent Sneak Attack, Smite, special ammunition, rerolls or other hit riders.
export function captureWeaponHitDamage(request, stats, item, roll, choice, random = Math.random) {
  if (!choice) return false;
  if (!only(choice, ['mode', 'reviewed', 'note']) || !['one-hand', 'two-hand'].includes(choice.mode) || choice.reviewed !== true || !note(choice.note)) throw Error('Choose the actual weapon grip and confirm base damage and any separate riders.');
  if (request.rollOnly !== true || !request.heldWeaponAttack || request.attackCategory !== 'weapon' || request.targets?.length !== 1 || request.units?.length || !id(item?.id) || item.id !== request.heldWeaponAttack.itemId || !stats) throw Error('This attack needs its actual saved character weapon before damage can be captured.');
  if (choice.mode === 'two-hand' && (item.ranged === true || !stats.versatileDamageDice && item.twoHanded !== true)) throw Error('This weapon has no supported two-handed damage mode.');
  if (choice.mode === 'one-hand' && item.twoHanded === true) throw Error('This weapon requires its two-handed damage mode.');
  const dice = choice.mode === 'two-hand' && stats.versatileDamageDice ? stats.versatileDamageDice : stats.damageDice;
  if (!supportedDice(dice) || !Number.isInteger(stats.damageModifier) || Math.abs(stats.damageModifier) > 100 || !DAMAGE_TYPES.includes(item.damageType)) throw Error('Record supported weapon dice, modifier and damage type, or keep this attack on manual damage.');
  const formula = dice + (stats.damageModifier > 0 ? '+' + stats.damageModifier : stats.damageModifier < 0 ? String(stats.damageModifier) : '');
  const base = rollSpellDice(formula, random), criticalRoll = rollSpellDice(dice, random);
  request.weaponDamage = {version: 1, itemId: item.id, itemName: String(item.name || item.id).slice(0, 120), mode: choice.mode, ability: stats.abilityId, formula, dice, modifier: stats.damageModifier, damageType: item.damageType, magical: stats.magical === true, heldWeaponEnchantmentId: stats.heldWeaponEnchantmentId || '', reviewNote: choice.note.trim()};
  request.damage = [{...base, damageType: item.damageType, criticalBonus: criticalRoll.total, criticalRoll}];
  delete request.rollOnly;
  delete request.heldWeaponAttack;
  request.capabilities = request.capabilities.filter(value => value !== 'held-weapon-attack-v1').concat('weapon-hit-damage-v1');
  request.notes = 'Base weapon damage was captured with the recorded attack. Additional hit riders, ammunition, grip/hand restrictions and special material defenses require the DM review. ' + choice.note.trim();
  roll.notes.push('Base weapon damage: ' + formula + ' ' + item.damageType + '; ' + (stats.magical ? 'magical' : 'nonmagical') + ' weapon. Critical hits double dice, not flat modifiers. Additional riders remain separate.');
  return true;
}

export function validWeaponHitDamage(request = {}) {
  const value = request.weaponDamage;
  if (value === undefined) return true;
  const component = request.damage?.[0];
  return Boolean(only(value, ['version', 'itemId', 'itemName', 'mode', 'ability', 'formula', 'dice', 'modifier', 'damageType', 'magical', 'heldWeaponEnchantmentId', 'reviewNote']) && Object.keys(value).length === 12 && value.version === 1 && id(value.itemId) && typeof value.itemName === 'string' && value.itemName.length <= 120 && ['one-hand', 'two-hand'].includes(value.mode) && ['str', 'dex', 'con', 'int', 'wis', 'cha'].includes(value.ability) && supportedDice(value.dice) && Number.isInteger(value.modifier) && Math.abs(value.modifier) <= 100 && value.formula === value.dice + (value.modifier > 0 ? '+' + value.modifier : value.modifier < 0 ? String(value.modifier) : '') && DAMAGE_TYPES.includes(value.damageType) && typeof value.magical === 'boolean' && (value.heldWeaponEnchantmentId === '' || id(value.heldWeaponEnchantmentId)) && note(value.reviewNote) && request.schemaVersion === 4 && request.capabilities?.length === 1 && request.capabilities[0] === 'weapon-hit-damage-v1' && request.attackCategory === 'weapon' && request.attack && !request.save && !request.rollOnly && !request.heldWeaponAttack && request.targets?.length === 1 && request.units?.length === 0 && request.damage?.length === 1 && component.formula === value.formula && component.damageType === value.damageType && validSavedSpellDiceRoll(component) && validSavedSpellDiceRoll(component.criticalRoll) && component.criticalRoll.formula === value.dice && component.criticalBonus === component.criticalRoll.total && request.healing?.length === 0 && !request.temporaryHp && request.conditions?.length === 0 && request.modifiers?.length === 0 && request.removesConditions?.length === 0 && !request.concentration && !request.riders && !request.repeatAction && !request.delayedDamage && !request.chargedProjectileUse && !request.areaPlacement && !request.conditionalDamage && !request.damagePool && !request.damageChoices && !request.targetFacts && !request.followUps && !request.forcedMovement && !request.entity && !request.recovery && !request.maximumHpDamage && !request.temporaryHpPool && !request.terrain && !request.movementDamage && !request.linkedTargets && !request.healingPool);
}

const signature = request => canonical([request.id, request.createdAtMillis, request.spellId, request.spellName, request.sourceTokenId, request.sourceCollection, request.mapId, request.sceneId, request.floorId, request.targets, request.attack, request.damage, request.weaponDamage]);
const receiptKey = (requestId, sourceActorKey) => sourceActorKey + ':' + requestId;
export function readWeaponHitReceipts(room = {}) {
  const rows = room.weaponHitReceipts ?? [];
  if (!Array.isArray(rows) || rows.length > 128 || rows.some(row => !only(row, ['version', 'key', 'sourceActorKey', 'requestId', 'unitId', 'signature', 'rollSignature']) || row.version !== 1 || !id(row.requestId) || !id(row.unitId) || !/^characters:[^/]{1,180}$/.test(row.sourceActorKey) || row.key !== receiptKey(row.requestId, row.sourceActorKey) || typeof row.signature !== 'string' || row.signature.length > 40000 || typeof row.rollSignature !== 'string' || row.rollSignature.length > 20000) || new Set(rows.map(row => row.key)).size !== rows.length) throw Error('The protected weapon-hit history needs DM review.');
  return rows;
}
export function saveWeaponHitReceipt(room, request, {sourceActorKey, unitId}) {
  if (!request.weaponDamage) return null;
  if (!validWeaponHitDamage(request)) throw Error('The saved weapon damage needs review.');
  const rows = cloneFirestoreData(readWeaponHitReceipts(room)), key = receiptKey(request.id, sourceActorKey);
  if (rows.some(row => row.key === key) || rows.length >= 128) throw Error('Retain and archive the existing weapon-hit history before adding another result.');
  rows.push({version: 1, key, sourceActorKey, requestId: request.id, unitId, signature: signature(request), rollSignature: reactionRollSignature(request.attackRolls?.[unitId])});
  if (new TextEncoder().encode(JSON.stringify(rows)).length > 250000) throw Error('Retain and archive the full weapon-hit history before adding another result.');
  return rows;
}
export function assertWeaponHitReceipt(room, request, {sourceActorKey}) {
  if (!request.weaponDamage) {
    if (Array.isArray(room.weaponHitReceipts) && room.weaponHitReceipts.some(row => row.requestId === request.id && row.sourceActorKey === sourceActorKey)) throw Error('This recorded weapon damage cannot be stripped from its protected receipt.');
    return;
  }
  const row = readWeaponHitReceipts(room).find(row => row.requestId === request.id && row.sourceActorKey === sourceActorKey);
  if (!row || !validWeaponHitDamage(request) || row.signature !== signature(request)) throw Error('The weapon target, item or saved damage changed after its recorded attack.');
  const current = reactionRollSignature(request.attackRolls?.[row.unitId]), reachable = new Set([row.rollSignature]);
  // Legitimate DM reactions can revise an existing roll. Their protected room
  // records form a bounded chain; owner edits cannot invent an intermediate hit.
  const windows = (Array.isArray(room.reactionWindows) ? room.reactionWindows : []).filter(window => window.sourceKind + ':' + window.sourceActorId === sourceActorKey && window.requestId === request.id && window.unitId === row.unitId && window.status === 'closed' && typeof window.finalRollSignature === 'string');
  for (let i = 0; i < windows.length; i++) for (const window of windows) if (reachable.has(window.rollSignature)) reachable.add(window.finalRollSignature);
  if (!reachable.has(current)) throw Error('The protected weapon attack roll changed. Record a DM reaction adjustment before applying damage.');
}

export function weaponDefenseReview(actor = {}, token = {}) {
  const rows = ['damageImmunities', 'damageResistances', 'damageVulnerabilities'].flatMap(field => [actor[field], actor.combat?.[field], actor.derived?.[field], actor.defenses?.[field], token[field]].flatMap(value => Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : []).map(value => String(value).trim().toLowerCase()).filter(value => value && value !== 'all' && !DAMAGE_TYPES.includes(value)).map(value => [field, value]));
  return {required: rows.length > 0, facts: canonical(rows), descriptions: rows.map(([field, value]) => field + ': ' + value)};
}
export function assertWeaponDefenseReview(request, actor, token, decision = {}) {
  if (!request.weaponDamage) return '';
  const review = weaponDefenseReview(actor, token);
  if (!review.required) return '';
  if (decision.weaponDefenseReviewed !== true || decision.weaponDefenseFacts !== review.facts || !note(decision.weaponDefenseNote)) throw Error('Review this target’s current conditional weapon defenses and record the adjustment before applying damage.');
  return 'Conditional weapon defenses reviewed: ' + review.descriptions.join('; ') + '. DM: ' + decision.weaponDefenseNote.trim();
}
