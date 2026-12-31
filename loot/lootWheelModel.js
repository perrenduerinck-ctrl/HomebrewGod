import { createLibraryInventoryItem } from "../characterCreator/itemLibraryIntegration.js";

export const LOOT_RARITIES = Object.freeze([
  { key: "common", label: "Common", color: "#8298a8", weight: 60, minLevel: 1 },
  { key: "uncommon", label: "Uncommon", color: "#65bba1", weight: 25, minLevel: 1 },
  { key: "rare", label: "Rare", color: "#60a2e7", weight: 10, minLevel: 5 },
  { key: "very-rare", label: "Very rare", color: "#b38ad8", weight: 4, minLevel: 11 },
  { key: "legendary", label: "Legendary", color: "#e3b767", weight: 1, minLevel: 17 }
]);
const DIFFICULTY = Object.freeze({
  easy: [1.15, 1, .8, .6, .4], normal: [1, 1, 1, 1, 1],
  guarded: [.85, 1.15, 1.55, 1.9, 2.4], boss: [.65, 1.2, 2.1, 3.1, 4.5]
});
const HIDDENNESS = Object.freeze({
  obvious: [1, 1, 1, 1, 1], concealed: [.95, 1.1, 1.2, 1.4, 1.6],
  hidden: [.8, 1.15, 1.5, 1.8, 2.2], secret: [.65, 1.2, 1.9, 2.5, 3.3]
});
export const cleanLootText = (value, max = 180) => String(value ?? "").trim().slice(0, max);
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const int = (value, fallback = 1, max = 20) => Number.isFinite(Number(value)) && value !== "" && value != null ? clamp(Math.floor(Number(value)), 1, max) : fallback;
const scalar = (value, fallback = 1, min = .0001, max = 1000000) => Number.isFinite(Number(value)) && value !== "" && value != null ? clamp(Number(value), min, max) : fallback;
const clone = value => JSON.parse(JSON.stringify(value));

export function defaultLootRules() {
  return Object.fromEntries(LOOT_RARITIES.map(r => [r.key, { weight: r.weight, minLevel: r.minLevel }]));
}

export function normalizeLootRarity(value, fallback = "uncommon") {
  const type = cleanLootText(value, 40).toLowerCase().replace(/[\s_]+/g, "-");
  if (type === "artifact") return "legendary";
  if (type === "varies") return "rare";
  if (type === "veryrare") return "very-rare";
  return LOOT_RARITIES.some(r => r.key === type) ? type : fallback;
}

export function normalizeLootConfig(raw = {}) {
  const rules = defaultLootRules();
  for (const r of LOOT_RARITIES) {
    const incoming = raw.rules?.[r.key] ?? raw.rules?.[r.key.replace("-", " ")];
    if (incoming) rules[r.key] = { weight: scalar(incoming.weight, r.weight, 0), minLevel: int(incoming.minLevel, r.minLevel) };
  }
  return {
    mode: raw.mode === "origin" ? "origin" : "chest",
    level: int(raw.level, 1), originMax: int(raw.originMax, 10),
    originOdds: raw.originOdds === "weighted" ? "weighted" : "equal",
    difficulty: Object.hasOwn(DIFFICULTY, raw.difficulty) ? raw.difficulty : "normal",
    hiddenness: Object.hasOwn(HIDDENNESS, raw.hiddenness) ? raw.hiddenness : "obvious",
    category: cleanLootText(raw.category, 100) || "all",
    originCategory: cleanLootText(raw.originCategory, 100) || "all",
    source: ["all", "library", "import"].includes(raw.source) ? raw.source : "all",
    blind: raw.blind !== false,
    rules
  };
}

function stableHash(value) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) { h ^= value.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}

function bool(value, fallback = false) {
  if (value == null || value === "") return fallback;
  return typeof value === "boolean" ? value : ["1", "true", "yes", "y", "unique"].includes(String(value).toLowerCase().trim());
}

const categoryKey = value => cleanLootText(value, 100).toLowerCase().replace(/[_\s]+/g, "-") || "other";
const labelForCategory = category => category.split("-").map(s => s ? s[0].toUpperCase() + s.slice(1) : "").join(" ");
export { labelForCategory };

function pickItemData(raw, source, category, name) {
  // Only keep supported item fields. In an uploaded loot list, "weight" means
  // probability; "itemWeight" (or a full library item) is physical weight.
  const item = { name };
  const strings = ["itemType", "type", "rarity", "description", "notes", "imageUrl", "attunementRequirements",
    "cost", "armorMaterial", "armorCategory", "weaponType", "attackAbility", "damageDice", "damageType", "versatileDamageDice",
    "sourceWorkshopAssetId", "sourceAuthorUid", "copiedFromLibraryId"];
  const nums = ["baseArmorClass", "dexterityCap", "strengthRequirement", "rangeNormal", "rangeLong", "armorClassBonus", "sourceWorkshopVersion"];
  const flags = ["requiresAttunement", "isMagical", "isShield", "stealthDisadvantage", "finesse", "light", "thrown", "heavy", "twoHanded", "reach", "loading", "ammunition"];
  for (const k of strings) if (raw[k] != null) item[k] = cleanLootText(raw[k], k === "description" || k === "notes" ? 8000 : k === "imageUrl" ? 2048 : 500);
  for (const k of nums) if (raw[k] === null || Number.isFinite(Number(raw[k])) && raw[k] !== undefined && raw[k] !== "") item[k] = raw[k] === null ? null : Number(raw[k]);
  for (const k of flags) if (raw[k] != null && raw[k] !== "") item[k] = bool(raw[k]);
  if (raw.id != null) item.id = cleanLootText(raw.id, 160);
  const physical = raw.itemWeight ?? raw.physicalWeight ?? (source === "library" || raw.itemType ? raw.weight : undefined);
  if (physical != null && physical !== "" && Number.isFinite(Number(physical))) item.weight = Math.max(0, Number(physical));
  if (Array.isArray(raw.tags)) item.tags = raw.tags.map(x => cleanLootText(x, 60)).filter(Boolean).slice(0, 16);
  if (raw.charges && typeof raw.charges === "object") {
    const n = x => x === null || x === undefined || x === "" || !Number.isFinite(Number(x)) ? null : Math.max(0, Math.round(Number(x)));
    item.charges = { maximum: n(raw.charges.maximum), current: n(raw.charges.current), recharge: cleanLootText(raw.charges.recharge, 240) };
  }
  if (Array.isArray(raw.effects)) item.effects = raw.effects.slice(0, 30).map((x, i) => ({
    id: cleanLootText(x?.id, 100) || "effect-" + (i + 1), name: cleanLootText(x?.name, 120),
    description: cleanLootText(x?.description, 4000), activation: cleanLootText(x?.activation, 80),
    chargeCost: x?.chargeCost != null && Number.isFinite(Number(x.chargeCost)) ? Math.max(0, Math.round(Number(x.chargeCost))) : null
  }));
  if (category === "devil-fruit") {
    item.itemType = "consumable";
    item.tags = [...new Set([...(item.tags || []), "devil-fruit"])].slice(0, 16);
  }
  return item;
}

export function normalizeLootEntry(value, { source = "import", defaultCategory = "devil-fruit", defaultRarity = "uncommon", defaultUnique = true } = {}) {
  const raw = typeof value === "string" ? { name: value } : value;
  if (!raw || typeof raw !== "object") return null;
  const name = cleanLootText(raw.name || raw.title || raw.fruit || raw.item || raw["item name"] || raw.data?.name, 120);
  if (!name) return null;
  const fromLibrary = source === "library";
  const data = raw.data && typeof raw.data === "object" ? raw.data : raw;
  const tags = (Array.isArray(data.tags) ? data.tags : []).map(x => cleanLootText(x, 60).toLowerCase());
  const tagged = prefix => tags.find(t => t.startsWith(prefix + ":"))?.slice(prefix.length + 1);
  const isFruit = tags.some(t => ["devil-fruit", "devil fruit"].includes(t));
  const category = categoryKey(raw.category || tagged("loot-category") || (isFruit ? "devil-fruit" : data.itemType || data.type || defaultCategory));
  const originalRarity = raw.rarity || tagged("loot-rarity") || data.rarity || defaultRarity;
  const rarity = normalizeLootRarity(originalRarity, normalizeLootRarity(defaultRarity));
  const minLevel = int(raw.minLevel ?? raw.min_level ?? raw["min level"] ?? raw.level ?? tagged("loot-level"), null);
  const weight = scalar(raw.rollWeight ?? raw.lootWeight ?? tagged("loot-weight") ?? (!fromLibrary && (raw.data || !raw.itemType) ? raw.weight : undefined), 1);
  const unique = bool(raw.unique, isFruit || category === "devil-fruit" || tags.includes("loot-unique") || (!fromLibrary && defaultUnique));
  const originalId = cleanLootText(raw.id || raw.data?.id, 160);
  if (fromLibrary && !originalId) return null;
  const key = fromLibrary ? "library:" + originalId : cleanLootText(raw.key, 180).startsWith("import:") ? cleanLootText(raw.key, 180) : "import:" + (originalId || stableHash(category + "|" + name.toLowerCase()));
  return {
    key, source: fromLibrary ? "library" : "import", name, category, rarity, minLevel, weight, unique,
    disabled: raw.disabled === true || raw.claimed === true,
    data: pickItemData(data, source, category, name)
  };
}

export function mergeLootEntries(library = [], imported = []) {
  const byKey = new Map();
  for (const raw of library) {
    const entry = normalizeLootEntry(raw, { source: "library", defaultCategory: "magic-item", defaultUnique: false });
    if (entry) byKey.set(entry.key, entry);
  }
  for (const raw of imported) {
    const entry = normalizeLootEntry(raw);
    if (entry) byKey.set(entry.key, entry);
  }
  return [...byKey.values()];
}

export function effectiveLootLevel(entry, config) {
  return Math.max(config.rules[entry.rarity]?.minLevel || 1, entry.minLevel || 1);
}

export function buildLootPool(entries, rawConfig = {}, claimed = []) {
  const config = normalizeLootConfig(rawConfig);
  const origin = config.mode === "origin", cap = origin ? config.originMax : config.level;
  const equal = origin && config.originOdds === "equal";
  const category = origin ? config.originCategory : config.category;
  const taken = new Set(claimed);
  const groups = LOOT_RARITIES.map(() => []);
  for (const entry of entries) {
    const i = LOOT_RARITIES.findIndex(r => r.key === entry.rarity);
    if (i < 0 || entry.disabled || (entry.unique && taken.has(entry.key)) || config.rules[entry.rarity].weight <= 0) continue;
    if (config.source !== "all" && entry.source !== config.source) continue;
    if (category !== "all" && entry.category !== category) continue;
    if (effectiveLootLevel(entry, config) > cap) continue;
    groups[i].push(entry);
  }
  const groupWeights = groups.map((group, i) => group.length ? (equal ? group.length : config.rules[LOOT_RARITIES[i].key].weight * (origin ? 1 : DIFFICULTY[config.difficulty][i] * HIDDENNESS[config.hiddenness][i])) : 0);
  const total = groupWeights.reduce((a, b) => a + b, 0);
  const odds = groupWeights.map(w => total > 0 ? w / total : 0);
  const sectors = [];
  groups.forEach((group, i) => {
    if (!odds[i]) return;
    const groupTotal = group.reduce((n, entry) => n + entry.weight, 0);
    for (const entry of group) sectors.push({ entry, probability: equal ? 1 / total : odds[i] * entry.weight / groupTotal, rarityIndex: i });
  });
  sectors.sort((a, b) => stableHash(a.entry.key).localeCompare(stableHash(b.entry.key)) || a.entry.key.localeCompare(b.entry.key));
  let sum = 0;
  sectors.forEach((s, i) => { s.start = sum; sum += s.probability; s.end = i === sectors.length - 1 ? 1 : sum; });
  return { config, sectors, odds, count: sectors.length };
}

export function randomLootNumber() {
  if (globalThis.crypto?.getRandomValues) {
    const a = new Uint32Array(2); globalThis.crypto.getRandomValues(a);
    return ((a[0] >>> 5) * 67108864 + (a[1] >>> 6)) / 9007199254740992;
  }
  return Math.random();
}

export function pickLootSector(pool, random = randomLootNumber) {
  if (!pool.sectors.length) throw new Error("No eligible items. Import items or change the loot conditions.");
  const point = Math.min(1 - Number.EPSILON, Math.max(0, Number(random()) || 0));
  let lo = 0, hi = pool.sectors.length - 1;
  while (lo < hi) { const mid = (lo + hi) >>> 1; if (point < pool.sectors[mid].end) hi = mid; else lo = mid + 1; }
  return pool.sectors[lo];
}

export function createLootInventoryItem(entry, rollId, now = Date.now()) {
  const data = clone(entry.data || {});
  const id = "loot-" + cleanLootText(rollId, 130);
  const isMagical = entry.source === "library" || entry.category === "devil-fruit" || entry.category === "magic-item" || data.isMagical === true || Boolean(data.itemType && data.rarity);
  let inventory;
  if (isMagical) {
    inventory = createLibraryInventoryItem({ ...data, id: data.id || entry.key, name: entry.name, rarity: data.rarity || entry.rarity, itemType: data.itemType || (["weapon", "armor", "consumable"].includes(entry.category) ? entry.category : "wondrous-item") }, { idFactory: () => id, now });
    if (entry.source !== "library") {
      inventory.source = "custom";
      inventory.sourceLibraryItemId = "";
      inventory.copiedFromLibraryItemId = "";
    }
  } else {
    const { id: _ignored, itemType, type, tags, ...other } = data;
    inventory = { ...other, id, name: entry.name, category: entry.category, rarity: entry.rarity,
      quantity: 1, weight: data.weight ?? null, source: "custom", isMagical: false, requiresAttunement: false, equipped: false, attuned: false };
  }
  return { ...inventory, id, quantity: 1, equipped: false, attuned: false, containerId: "",
    sourceLootRollId: rollId, sourceLootEntryId: entry.key, ownerCharacterId: "" };
}

function parseCSV(text, delimiter) {
  let row = [], value = "", quoted = false; const rows = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { value += '"'; i++; }
      else if (ch === '"') quoted = false;
      else value += ch;
    } else if (ch === '"' && value === "") quoted = true;
    else if (ch === delimiter) { row.push(value); value = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(value); if (row.some(x => x.trim())) rows.push(row); row = []; value = "";
    } else value += ch;
  }
  if (quoted) throw new Error("The CSV includes an unclosed quote.");
  row.push(value); if (row.some(x => x.trim())) rows.push(row); return rows;
}
const HEADER_NAMES = { minlevel: "minLevel", rollweight: "rollWeight", lootweight: "lootWeight", itemweight: "itemWeight", physicalweight: "physicalWeight", itemtype: "itemType", ismagical: "isMagical" };

export function parseLootImport(text, options = {}) {
  const input = String(text ?? "").replace(/^\uFEFF/, "").trim();
  if (!input) throw new Error("Choose a file or paste a list.");
  let raw;
  if (/^[\[{]/.test(input)) {
    let data; try { data = JSON.parse(input); } catch { throw new Error("Invalid JSON."); }
    raw = Array.isArray(data) ? data : data?.entries ?? data?.items ?? data?.fruits;
    if (!Array.isArray(raw)) throw new Error("JSON must contain an array of items.");
  } else {
    const lines = input.split(/\r?\n/).filter(x => x.trim());
    const header = /^\s*"?\s*(name|item|title|fruit|item name)\s*"?\s*[,;\t|]/i.test(lines[0]);
    const delimiter = header ? [",", ";", "\t", "|"].find(d => lines[0].includes(d)) : options.filename?.toLowerCase().endsWith(".csv") ? "," : null;
    if (delimiter) {
      const rows = parseCSV(input, delimiter);
      const headers = header ? rows.shift().map(x => { const k = x.trim().toLowerCase(); return HEADER_NAMES[k] || k; }) : ["name", "category", "rarity", "minLevel", "weight", "unique"];
      raw = rows.map(row => Object.fromEntries(headers.map((key, i) => [key, row[i] ?? ""])));
    } else raw = lines.map(x => x.trim().replace(/^[-*]\s+|^\d+[.)]\s+/, ""));
  }
  const entries = raw.map(x => normalizeLootEntry(x, { ...options, source: "import" })).filter(Boolean);
  const deduped = [...new Map(entries.map(e => [e.key, e])).values()];
  if (!deduped.length) throw new Error("No valid loot entries found.");
  return { entries: deduped, skipped: raw.length - deduped.length };
}
