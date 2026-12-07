// One saving throw per damage source; keep the legacy single-check field as
// the queue head so existing sheets and controls continue to work.
const validId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,180}$/.test(value);
export const concentrationCheckSequence = state => Number.isSafeInteger(state?.concentrationCheckSequence) && state.concentrationCheckSequence >= 0 ? state.concentrationCheckSequence : 0;
export function readConcentrationChecks(state = {}) {
  if (!state.concentration) return [];
  const values = Array.isArray(state.pendingConcentrationChecks) ? state.pendingConcentrationChecks
    : state.pendingConcentrationCheck ? [state.pendingConcentrationCheck] : [];
  return values.filter((entry) => Number.isFinite(Number(entry?.dc)) && Number(entry.dc) > 0)
    .map((entry, index) => ({ ...entry, id: validId(entry.id) ? entry.id : 'legacy-' + (concentrationCheckSequence(state) + index), dc: Math.max(10, Math.floor(Number(entry.dc))), damage: Math.max(0, Number(entry.damage) || 0) }));
}
export function synchronizeConcentrationChecks(state) {
  state.pendingConcentrationChecks = readConcentrationChecks(state);
  state.pendingConcentrationCheck = state.pendingConcentrationChecks[0] || null;
}
export function enqueueConcentrationCheck(state, check) {
  state.pendingConcentrationChecks = [...readConcentrationChecks(state), { ...check, id: globalThis.crypto.randomUUID() }];
  state.pendingConcentrationCheck = state.pendingConcentrationChecks[0];
}
export function clearConcentrationChecks(state) {
  delete state.concentrationSaveRequest;
  state.pendingConcentrationChecks = [];
  state.pendingConcentrationCheck = null;
}
// Ending an interrupted cast must not end a newer, unrelated concentration.
export function clearConcentrationForSpell(state, spellId, startedAtMillis) {
  if (!state?.concentration || state.concentration.spellId !== spellId ||
      !Number.isFinite(startedAtMillis) || state.concentration.startedAtMillis !== startedAtMillis) return false;
  state.concentration = null; clearConcentrationChecks(state); return true;
}
export function resolveConcentrationCheck(state, succeeded) {
  delete state.concentrationSaveRequest;
  const pending = readConcentrationChecks(state);
  if (!succeeded) { state.concentration = null; clearConcentrationChecks(state); return; }
  state.concentrationCheckSequence = concentrationCheckSequence(state) + 1;
  state.pendingConcentrationChecks = pending.slice(1);
  state.pendingConcentrationCheck = state.pendingConcentrationChecks[0] || null;
}

export function interruptElapsedCasting(state = {}) {
  if (!state || typeof state !== "object") return;
  const attempt = state.longCasting;
  if (attempt?.mode !== "elapsed" || !["casting", "ready"].includes(attempt.status)) return;
  state.longCasting = { ...attempt, status: "interrupted", interruptionReason: "Another spell interrupted timed casting." };
  if (state.concentration?.spellId === "casting:" + attempt.id) {
    state.concentration = null;
    clearConcentrationChecks(state);
  }
}
