import {
  createEffectId,
  normalizeEffectAnimation,
  normalizeEffectInstance,
  normalizeEffectModifier
} from "./effectModel.js";
import {
  getEffectExpirationReason,
  prepareEffectDuration
} from "./effectDuration.js";

const clone = (value) => value == null ? value : JSON.parse(JSON.stringify(value));
const text = (value) => String(value ?? "").trim();

export function createEffectRuntime({
  registry,
  onChange = () => {},
  onVisual = () => {}
} = {}) {
  if (!registry?.get) throw new Error("Effect runtime requires an effect registry.");
  const records = new Map();
  const recordsByTarget = new Map();
  const recordsByActor = new Map();
  const actorKey = record => record?.spell?.targetActorKey || record?.timing?.conditionBinding?.targetActorKey || (record?.targetCharacterId ? "characters:"+record.targetCharacterId : "");
  const pendingExpirations = new Map();

  function indexRecord(record) {
    const targetTokenId = text(record?.targetTokenId);
    if (!targetTokenId || !record?.id) return;
    if (!recordsByTarget.has(targetTokenId)) recordsByTarget.set(targetTokenId, new Set());
    recordsByTarget.get(targetTokenId).add(record.id);
    const key=actorKey(record);if(key){if(!recordsByActor.has(key))recordsByActor.set(key,new Set());recordsByActor.get(key).add(record.id);}
  }

  function unindexRecord(record) {
    const targetTokenId = text(record?.targetTokenId);
    const ids = recordsByTarget.get(targetTokenId);
    if (!ids) return;
    ids.delete(record?.id);
    const key=actorKey(record),actorIds=recordsByActor.get(key);actorIds?.delete(record?.id);if(actorIds?.size===0)recordsByActor.delete(key);
    if (ids.size === 0) recordsByTarget.delete(targetTokenId);
  }

  function rebuildTargetIndex() {
    recordsByTarget.clear();
    recordsByActor.clear();
    records.forEach(indexRecord);
  }

  function snapshot() {
    return [...records.values()]
      .filter((record) => !pendingExpirations.has(record.id))
      .map((record) => clone(record));
  }

  function emit(reason, detail = null) {
    const value = snapshot();
    try { onChange(value, reason, detail ? clone(detail) : null); } catch {}
    return value;
  }

  function visual(record, phase) {
    try {
      Promise.resolve(onVisual(clone(record), phase)).catch(() => {});
    } catch {
      // Presentation failure never changes authoritative gameplay state.
    }
  }

  function applyEffect(input = {}, context = {}) {
    const definition = registry.get(input.definitionId);
    const definitionId = text(definition?.id || input.definitionId || `custom:${createEffectId("definition")}`);
    const modifiers = [
      ...(definition?.modifiers || []),
      ...(Array.isArray(input.modifiers) ? input.modifiers : [])
    ].map(normalizeEffectModifier).filter(Boolean).slice(0, 24);
    const animation = normalizeEffectAnimation({
      ...(definition?.animation || {}),
      ...(input.animation || {})
    });
    const targetTokenId = text(input.targetTokenId);
    const sourceId = text(input.sourceId);
    const duration = prepareEffectDuration(input.duration, {
      initiative: context.initiative,
      worldTime: context.worldTime,
      sourceTokenId: sourceId,
      targetTokenId
    });
    const record = normalizeEffectInstance({
      ...input,
      id: input.id || createEffectId(),
      definitionId,
      name: input.name || definition?.name,
      type: input.type || definition?.type,
      icon: input.icon || definition?.icon,
      description: input.description || definition?.description,
      tags: [...(definition?.tags || []), ...(Array.isArray(input.tags) ? input.tags : [])],
      modifiers,
      animation,
      duration,
      createdAtMillis: input.createdAtMillis || Date.now(),
      updatedAtMillis: Date.now()
    });
    if (!record) throw new Error("Choose a named effect, room, and target token.");
    pendingExpirations.delete(record.id);
    unindexRecord(records.get(record.id));
    records.set(record.id, record);
    indexRecord(record);
    emit("applied", record);
    visual(record, "start");
    if (record.animation.sustainAnimationId) visual(record, "sustain");
    return clone(record);
  }

  function removeEffect(id, reason = "removed", { visualPhase = true, emitChange = true } = {}) {
    const record = records.get(text(id));
    if (!record) return false;
    pendingExpirations.delete(record.id);
    records.delete(record.id);
    unindexRecord(record);
    if (visualPhase) visual(record, "end");
    if (emitChange) emit(reason, record);
    return true;
  }

  function hydrate(values = [], { replace = true } = {}) {
    const incoming = new Map();
    for (const value of Array.isArray(values) ? values : []) {
      const record = normalizeEffectInstance(value);
      if (record) incoming.set(record.id, record);
    }
    const added = [];
    const removed = [];
    for (const [id, record] of incoming) {
      const previous = records.get(id);
      if (
        !pendingExpirations.has(id) &&
        (!previous || JSON.stringify(previous) !== JSON.stringify(record))
      ) added.push(record);
      records.set(id, record);
    }
    if (replace) {
      for (const [id, record] of [...records]) {
        if (incoming.has(id)) continue;
        records.delete(id);
        if (pendingExpirations.has(id)) pendingExpirations.delete(id);
        else removed.push(record);
      }
    }
    rebuildTargetIndex();
    for (const record of added) {
      if (record.animation.sustainAnimationId) visual(record, "sustain");
    }
    for (const record of removed) visual(record, "end");
    return emit("hydrated", { added, removed });
  }

  function reconcile(context = {}, { canExpire = true } = {}) {
    if (!canExpire) return [];
    const expired = [];
    for (const record of records.values()) {
      if (pendingExpirations.has(record.id)) continue;
      const reason = getEffectExpirationReason(record, context);
      if (reason) expired.push({ record, reason });
    }
    for (const { record, reason } of expired) {
      pendingExpirations.set(record.id, { record, reason });
      visual(record, "end");
      emit("expiration-pending", { ...record, expirationReason: reason });
    }
    return expired.map(({ record, reason }) => ({ id: record.id, reason }));
  }

  return Object.freeze({
    applyEffect,
    removeEffect,
    confirmExpiration(id, reason = "duration-expired") {
      if (!pendingExpirations.has(text(id))) return false;
      return removeEffect(id, reason, { visualPhase: false, emitChange: true });
    },
    cancelExpiration(id, record = null) {
      const key=text(id);if(!pendingExpirations.delete(key))return false;
      if(record){const current=normalizeEffectInstance(record);if(current&&current.id===key){unindexRecord(records.get(key));records.set(key,current);indexRecord(current);}}
      const current=records.get(key);if(current?.animation?.sustainAnimationId)visual(current,'sustain');
      emit('expiration-cancelled',current);return true;
    },
    getPendingExpirations: () => [...pendingExpirations.values()].map(({ record, reason }) => ({
      record: clone(record),
      reason
    })),
    hydrate,
    reconcile,
    getSnapshot: snapshot,
    getById: (id) => clone(records.get(text(id)) || null),
    getForActor(key) {
      return [...(recordsByActor.get(text(key)) || [])].filter(id=>!pendingExpirations.has(id)).map(id=>clone(records.get(id))).filter(Boolean);
    },
    getForToken(tokenId) {
      const ids = recordsByTarget.get(text(tokenId));
      if (!ids) return [];
      const result = [];
      ids.forEach((id) => {
        if (pendingExpirations.has(id)) return;
        const record = records.get(id);
        if (record) result.push(clone(record));
      });
      return result;
    },
    clear(reason = "cleared", { visualPhase = false, emitChange = false } = {}) {
      for (const id of [...records.keys()]) {
        removeEffect(id, reason, { visualPhase, emitChange: false });
      }
      pendingExpirations.clear();
      if (emitChange) emit(reason);
    }
  });
}
