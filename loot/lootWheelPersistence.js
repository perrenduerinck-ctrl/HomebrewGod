import { buildLootPool, pickLootSector, createLootInventoryItem, effectiveLootLevel, randomLootNumber } from "./lootWheelModel.js";

const historyLimit = 50;
const normalizeState = raw => ({
  version: 1,
  pending: raw?.pending || null,
  originClaims: Array.isArray(raw?.originClaims) ? raw.originClaims : [],
  uniqueClaims: Array.isArray(raw?.uniqueClaims) ? raw.uniqueClaims : [],
  history: Array.isArray(raw?.history) ? raw.history.slice(0, historyLimit) : []
});
const newId = () => globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random().toString(36).slice(2);
const requireId = id => {
  if (typeof id !== "string" || !id || id.includes("/")) throw new Error("Select a saved character.");
  return id;
};
const appendUnique = (array, value) => [...new Set([...array, value])];

export function createLootWheelPersistence({ db, doc, getDoc, runTransaction, serverTimestamp, getScope, now = Date.now, idFactory = newId, random = randomLootNumber }) {
  function scope() {
    const s = getScope();
    if (!s?.isDm || !s.roomCode || !s.userId) throw new Error("Only the room DM can use Loot Roulette.");
    return { roomCode: s.roomCode, userId: s.userId };
  }
  function verifyScope(s) {
    const current = scope();
    if (current.roomCode !== s.roomCode || current.userId !== s.userId) throw new Error("The room or account changed. Reopen Loot Roulette.");
  }
  function refs(s) {
    return {
      room: doc(db, "rooms", s.roomCode),
      privateRoom: doc(db, "users", s.userId, "rooms", s.roomCode),
      character: id => doc(db, "rooms", s.roomCode, "characters", requireId(id))
    };
  }
  function verifyRoom(s, snap) {
    verifyScope(s);
    if (!snap.exists() || snap.data()?.dmUid !== s.userId || snap.data()?.deletingAt) throw new Error("This room is unavailable or you are no longer its DM.");
  }
  function verifyCharacter(s, snap) {
    const value = snap.exists() ? snap.data() : null;
    if (!value?.ownerUid || (value.roomCode && value.roomCode !== s.roomCode)) throw new Error("This saved character is no longer available.");
    return value;
  }
  function save(tx, ref, privateSnap, s, state) {
    verifyScope(s);
    const initial = privateSnap.exists() ? {} : { roomCode: s.roomCode, role: "dm", updatedAt: serverTimestamp() };
    tx.set(ref, { ...initial, lootWheel: state }, { merge: true });
  }
  async function load() {
    const s = scope(), r = refs(s);
    const [room, privateRoom] = await Promise.all([getDoc(r.room), getDoc(r.privateRoom)]);
    verifyRoom(s, room);
    return normalizeState(privateRoom.data()?.lootWheel);
  }
  async function roll({ entries, config, characterId = "" }) {
    const s = scope(), r = refs(s), id = idFactory(), time = now(), point = random();
    return runTransaction(db, async tx => {
      const room = await tx.get(r.room), privateRoom = await tx.get(r.privateRoom);
      verifyRoom(s, room);
      const state = normalizeState(privateRoom.data()?.lootWheel);
      if (state.pending) throw new Error("Resolve the pending reward before spinning again.");
      const pool = buildLootPool(entries, config, state.uniqueClaims);
      const origin = pool.config.mode === "origin";
      if (origin) {
        const character = await tx.get(r.character(characterId));
        verifyCharacter(s, character);
        if (state.originClaims.includes(characterId)) throw new Error("This character already used their backstory pull.");
      }
      const sector = pickLootSector(pool, () => point), entry = sector.entry;
      const receipt = {
        id, entryKey: entry.key, name: entry.name, category: entry.category, rarity: entry.rarity,
        itemLevel: effectiveLootLevel(entry, pool.config), unique: entry.unique === true,
        mode: pool.config.mode, originCharacterId: origin ? characterId : "", createdAtMillis: time,
        inventoryItem: createLootInventoryItem(entry, id, time)
      };
      state.pending = receipt;
      if (origin) state.originClaims = appendUnique(state.originClaims, characterId);
      save(tx, r.privateRoom, privateRoom, s, state);
      return { state, receipt, pool, sector };
    });
  }
  async function award({ rollId, characterId }) {
    const s = scope(), r = refs(s);
    return runTransaction(db, async tx => {
      const room = await tx.get(r.room), privateRoom = await tx.get(r.privateRoom);
      verifyRoom(s, room);
      const state = normalizeState(privateRoom.data()?.lootWheel);
      const previous = state.history.find(x => x.id === rollId && x.status === "awarded");
      if (previous) {
        if (previous.characterId !== characterId) throw new Error("This reward was already awarded to another character.");
        return { state, alreadyAwarded: true };
      }
      const pending = state.pending;
      if (!pending || pending.id !== rollId) throw new Error("The pending reward changed. Refresh the wheel.");
      if (pending.originCharacterId && pending.originCharacterId !== characterId) throw new Error("Backstory rewards belong to the original character.");
      const ref = r.character(characterId), character = verifyCharacter(s, await tx.get(ref));
      verifyScope(s);
      const items = Array.isArray(character.equipment?.items) ? character.equipment.items : [];
      const exists = items.some(item => item.sourceLootRollId === rollId || item.id === pending.inventoryItem.id);
      const time = now();
      if (!exists) tx.update(ref, {
        equipment: { ...character.equipment, items: [...items, { ...pending.inventoryItem, ownerCharacterId: characterId }] },
        builder: { ...character.builder, lastSavedAtMillis: time },
        roomCode: s.roomCode,
        revision: Math.max(0, Math.floor(Number(character.revision) || 0)) + 1,
        updatedAtMillis: time, updatedAt: serverTimestamp()
      });
      state.pending = null;
      if (pending.unique) state.uniqueClaims = appendUnique(state.uniqueClaims, pending.entryKey);
      const { inventoryItem, ...summary } = pending;
      state.history = [{ ...summary, status: "awarded", characterId, resolvedAtMillis: time }, ...state.history].slice(0, historyLimit);
      save(tx, r.privateRoom, privateRoom, s, state);
      return { state, alreadyAwarded: exists };
    });
  }
  async function discard({ rollId }) {
    const s = scope(), r = refs(s);
    return runTransaction(db, async tx => {
      const room = await tx.get(r.room), privateRoom = await tx.get(r.privateRoom);
      verifyRoom(s, room);
      const state = normalizeState(privateRoom.data()?.lootWheel);
      if (!state.pending || state.pending.id !== rollId) throw new Error("The pending reward changed. Refresh the wheel.");
      const { inventoryItem, ...summary } = state.pending;
      state.history = [{ ...summary, status: "discarded", characterId: "", resolvedAtMillis: now() }, ...state.history].slice(0, historyLimit);
      state.pending = null;
      save(tx, r.privateRoom, privateRoom, s, state);
      return { state };
    });
  }
  return { load, roll, award, discard };
}
