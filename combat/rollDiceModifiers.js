// Extra dice belong to one recorded roll, never to a cast-wide random bonus.
const kinds = new Set(['attack-roll-die', 'saving-throw-die', 'ability-check-die']);
const text = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;
export function validRollDieModifier(value) {
  return value && kinds.has(value.kind) && ['bonus', 'penalty'].includes(value.mode) &&
    Number.isInteger(value.value) && value.value >= 2 && value.value <= 100 && !value.against &&
    (value.kind==='attack-roll-die' ? !value.ability && (!value.attackCategory || ['any','weapon','spell'].includes(value.attackCategory)) :
      !value.attackCategory && (!value.ability || ['str','dex','con','int','wis','cha'].includes(value.ability)));
}
export function validSpellBuffModifier(value) {
  return validRollDieModifier(value) || value && ['ac','speed'].includes(value.kind) &&
    ['bonus','penalty','set','minimum','maximum'].includes(value.mode) &&
    Number.isFinite(value.value) && value.value >= 0 && value.value <= 100;
}
export function validSpellBuffModifiers(values) {
  return Array.isArray(values) && values.length <= 12 && values.every(validSpellBuffModifier) &&
    new Set(values.filter(v=>kinds.has(v.kind)).map(v=>v.kind)).size === values.filter(v=>kinds.has(v.kind)).length;
}
export function getRollDiceModifiers(effects = [], kind, { ability = '', category = '' } = {}) {
  const chosen = new Map();
  for (const effect of effects) for (const modifier of effect?.modifiers || []) {
    if (!validRollDieModifier(modifier) || modifier.kind !== kind ||
        ability && modifier.ability && modifier.ability !== ability ||
        category && modifier.attackCategory && !['any', category].includes(modifier.attackCategory)) continue;
    const effectId = String(effect.id || effect.definitionId || '');
    if (!text(effectId, 180)) throw new Error('An extra-die effect needs a valid saved identity.');
    const spellId = String(effect.spell?.id || ''), group = spellId ? 'spell:' + spellId : 'effect:' + effectId;
    const candidate = { effectId, spellId, name: String(effect.name || 'Effect').slice(0, 120), kind,
      sides: modifier.value, sign: modifier.mode === 'penalty' ? -1 : 1 };
    const previous = chosen.get(group), time = Number(effect.createdAtMillis) || 0;
    // Copies of the same spell do not stack. Keep the strongest die, then newest
    // equal effect. Stable identity breaks equal timestamp ties on every client.
    if (!previous || candidate.sides > previous.value.sides || candidate.sides === previous.value.sides &&
        (time > previous.time || time === previous.time && effectId.localeCompare(previous.value.effectId) > 0)) {
      chosen.set(group, { value: candidate, time });
    }
  }
  if (chosen.size > 24) throw new Error('Too many extra-die effects. Ask the DM to review them before rolling.');
  return [...chosen.values()].map(e => e.value).sort((a, b) => a.effectId.localeCompare(b.effectId));
}
export function createRollDiceRecorder(random = Math.random) {
  const saved = new Map();
  return descriptors => descriptors.map(descriptor => {
    const key = JSON.stringify([descriptor.effectId,descriptor.spellId,descriptor.kind,descriptor.sides,descriptor.sign]);
    if (!saved.has(key)) {
      const fraction = random();
      if (!(fraction >= 0 && fraction < 1)) throw new Error('The extra-die random result is invalid.');
      saved.set(key, 1 + Math.floor(fraction * descriptor.sides));
    }
    return { ...descriptor, roll: saved.get(key) };
  });
}
export function validRecordedRollDice(value, kind = '') {
  if (value == null) return true; // Older saved rolls contain no extra-dice field.
  return Array.isArray(value) && value.length <= 24 && new Set(value.map(v => v?.effectId)).size === value.length &&
    value.every(v => v && text(v.effectId, 180) && typeof v.spellId === 'string' && v.spellId.length <= 180 &&
      text(v.name, 120) && kinds.has(v.kind) && (!kind || v.kind === kind) &&
      Number.isInteger(v.sides) && v.sides >= 2 && v.sides <= 100 && [1, -1].includes(v.sign) &&
      Number.isInteger(v.roll) && v.roll >= 1 && v.roll <= v.sides);
}
export function resolveRollDice(descriptors = [], values = []) {
  if (!validRecordedRollDice(values) || values.length !== descriptors.length || descriptors.some((d, i) =>
      ['effectId', 'spellId', 'name', 'kind', 'sides', 'sign'].some(key => d[key] !== values[i][key]))) {
    throw new Error('Roll and record the current extra-die effects before resolving this roll.');
  }
  return values.reduce((sum, v) => sum + v.sign * v.roll, 0);
}
export const recordedRollDiceTotal = values => (values || []).reduce((sum, v) => sum + v.sign * v.roll, 0);
export const describeRecordedRollDice = values => (values || []).map(v =>
  v.name + ' d' + v.sides + ': ' + (v.sign > 0 ? '+' : '-') + v.roll).join('; ');
