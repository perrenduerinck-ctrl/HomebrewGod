import {readJumpMobility,scaleJumpDistances} from '../spells/spellMobilityProfile.js';
import {readBonusDashBenefits} from '../spells/spellBonusDash.js';
import {
  collectCharacterActions,
  collectCharacterInventory,
  collectCharacterSpells
} from "../characterSheet/index.js";
import { getEconomyResourceForSection } from "./actionEconomy.js";
import {
  getSpellActionResource,
  getSpellReactionTrigger,
  isSpellCastEligible
} from "../spells/spellCastingRules.js";
import { getMonsterSpellAvailability } from "./monsterSpellcasting.js";
import { getDefaultSpellById } from "../data/defaultSpells.js";

function text(value) {
  return String(value ?? "").trim();
}
function number(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeKey(value) {
  return text(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function entry(kind, value, extra = {}) {
  const id = text(value?.id || value?.key || value?.name || extra.id);
  return Object.freeze({
    kind,
    id,
    key: `${kind}:${id || normalizeKey(value?.name || extra.name)}`,
    name: text(value?.name || extra.name) || "Action",
    summary: text(value?.summary || value?.description || extra.summary),
    resource: extra.resource || getEconomyResourceForSection(value?.section),
    raw: value,
    ...extra
  });
}

export const UNIVERSAL_COMBAT_ACTIONS = Object.freeze([
  entry("universal", {}, { id: "stand", name: "Stand Up", summary: "End prone using half your speed. Outside combat, movement is not tracked.", resource: "free" }),
  entry("universal", {}, { id: "cancel-standing", name: "Cancel Standing", summary: "Cancel your saved standing request before the DM resolves it.", resource: "free" }),
  entry("universal", {}, { id: "move", name: "Move", summary: "Drag the token and confirm the existing movement preview.", resource: "free" }),
  entry("universal", {}, { id: "dash", name: "Dash", summary: "Gain this movement mode's speed again for the turn.", resource: "action" }),
  entry("universal", {}, { id: "disengage", name: "Disengage", summary: "Track Disengage for this turn.", resource: "action" }),
  entry("universal", {}, { id: "jump", name: "Jump", summary: "Preview a legal landing point using existing map measurement.", resource: "free" }),
  entry("universal", {}, { id: "shove", name: "Shove", summary: "Choose a target; resolve the contest manually.", resource: "action" }),
  entry("universal", {}, { id: "help", name: "Help", summary: "Track Help and optionally select its target.", resource: "action" }),
  entry("universal", {}, { id: "hide", name: "Hide", summary: "Spend an Action; stealth resolution remains manual.", resource: "action" }),
  entry("universal", {}, { id: "dodge", name: "Dodge", summary: "Track Dodge until this actor's next turn.", resource: "action" }),
  entry("universal", {}, { id: "throw", name: "Throw", summary: "Choose a throwable item, then choose a target.", resource: "action" })
]);

export function getCharacterMovementModes(character = {}, token = {}) {
  const candidates = {
    walk: character?.combat?.baseSpeed?.walk ?? character?.combat?.speed?.walk ?? character?.walkingSpeed ?? token?.movementSpeed ?? token?.baseSpeed,
    fly: character?.combat?.baseSpeed?.fly ?? character?.combat?.speed?.fly ?? character?.speed?.fly,
    swim: character?.combat?.baseSpeed?.swim ?? character?.combat?.speed?.swim ?? character?.speed?.swim,
    climb: character?.combat?.baseSpeed?.climb ?? character?.combat?.speed?.climb ?? character?.speed?.climb,
    burrow: character?.combat?.baseSpeed?.burrow ?? character?.combat?.speed?.burrow ?? character?.speed?.burrow
  };
  return Object.entries(candidates)
    .map(([id, speed]) => ({ id, label: id[0].toUpperCase() + id.slice(1), speed: Math.max(0, Math.round(number(speed, 0))) }))
    .filter((mode) => mode.speed > 0);
}

export function getLegacyJumpProfile(character = {},{effects=[],token={},worldTime}={}) {
  const strength = Math.max(1, Math.round(number(
    character?.abilities?.scores?.str ?? character?.abilities?.strength ?? character?.abilities?.str,
    10
  )));
  const modifier = Math.floor((strength - 10) / 2);
  const targetActorKey=token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId||token.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):character.id?'characters:'+character.id:'';
  const mobility=readJumpMobility(effects,{targetActorKey,tokenId:token.id,worldTime});
  const runningLong = strength;
  const runningHigh = Math.max(0, 3 + modifier);
  const base={
    strength,
    modifier,
    runningLong,
    standingLong: runningLong / 2,
    runningHigh,
    standingHigh: runningHigh / 2
  };
  return Object.freeze(mobility.needsReview?{...base,needsReview:true,reason:mobility.reason}:mobility.multiplier===1?base:scaleJumpDistances(base,mobility));
}

function fastItem(item, raw) {
  const searchable = `${item.name} ${item.category} ${item.description} ${raw?.tags || ""}`.toLowerCase();
  return item.quantity > 0 && (
    item.isWeapon || raw?.throwable === true || raw?.consumable === true ||
    /(potion|scroll|consumable|bomb|flask|poison|charge|usable|throw)/.test(searchable)
  );
}

function monsterEntries(monster = {}) {
  const groups = [
    ["monster-action", monster.actions, "action"],
    ["monster-bonus", monster.bonusActions, "bonus"],
    ["monster-reaction", monster.reactions, "reaction"]
  ];
  const actions = groups.flatMap(([kind, values, resource]) => (
    (Array.isArray(values) ? values : []).map((value, index) => entry(kind, value, {
      id: text(value?.id) || `${kind}-${index}`,
      resource
    }))
  ));
  const spellcasting = monster?.spellcasting;
  const spells = spellcasting?.enabled === true && Array.isArray(spellcasting.spells)
    ? spellcasting.spells.map((spell, index) => {
        const availability = getMonsterSpellAvailability(monster, spell);
        const catalogSpell = getDefaultSpellById(spell.sourceId);
        const spellPresentation = catalogSpell
          ? {
              ...catalogSpell,
              ...spell,
              name: spell.name || catalogSpell.name,
              level: catalogSpell.level,
              castingTime: spell.castingTime || catalogSpell.castingTime,
              range: spell.range || catalogSpell.range
            }
          : spell;
        const raw = {
          ...spellPresentation,
          resourceReference: spell,
          ...(Number.isFinite(availability.remaining)
            ? { remainingUses: availability.remaining }
            : {})
        };
        return entry("monster-spell", raw, {
          id: text(spell?.id || spell?.sourceId) || `monster-spell-${index}`,
          resource: getSpellActionResource(spellPresentation) === "free"
            ? "action"
            : getSpellActionResource(spellPresentation),
          available: availability.available,
          availabilityReason: availability.reason,
          summary: [
            spell?.usage === "atWill" ? "At will" : "",
            spell?.usage === "daily" || spell?.usage === "innate"
              ? `${availability.remaining}/${number(spell?.uses, 1)} uses`
              : "",
            spell?.usage === "slot"
              ? `Shared slots: ${(availability.options || []).map((option) => `L${option.level}: ${option.remaining}`).join("; ")}`
              : "",
            spell?.castingTime || ""
          ].filter(Boolean).join(" · ")
        });
      })
    : [];
  return [...actions, ...spells];
}

export function buildCombatActionBarModel({ token = {}, actor = null, actorKind = "generic", effects=[], context={} } = {}) {
  const isCharacter = actorKind === "character" && actor;
  const actions = isCharacter ? collectCharacterActions(actor) : [];
  const inventory = isCharacter ? collectCharacterInventory(actor).entries : [];
  const rawItems = Array.isArray(actor?.equipment?.items) ? actor.equipment.items : [];
  const weapons = actions.filter((action) => ["weapon","natural-weapon","attack"].includes(action.contentKind))
    .map((action) => entry("weapon", action, {
      resource: "action",
      numberOfAttacks: Math.max(1, Math.round(number(action.numberOfAttacks, 1)))
    }));
  const abilities = actions.filter((action) => !["weapon","natural-weapon","attack"].includes(action.contentKind))
    .map((action) => entry("ability", action));
  const characterSpells = isCharacter
    ? collectCharacterSpells(actor).filter(isSpellCastEligible).map((spell) => {
        const reactionTrigger = getSpellReactionTrigger(spell);
        return entry("spell", spell, {
          resource: getSpellActionResource(spell),
          reactionTrigger,
          summary: reactionTrigger
            ? `Trigger: ${reactionTrigger}${spell.summary ? ` · ${spell.summary}` : ""}`
            : spell.summary
        });
      })
    : [];
  const items = inventory.filter((item) => fastItem(item, rawItems[item.index]))
    .map((item) => entry("item", item, { rawItem: rawItems[item.index], resource: "action" }));
  const monsterActions = actorKind === "monster" ? monsterEntries(actor) : [];
  const monsterSpells = monsterActions.filter((action) => action.kind === "monster-spell");
  const monsterAbilities = monsterActions.filter((action) => action.kind !== "monster-spell");
  const spells = actorKind === "monster" ? monsterSpells : characterSpells;
  const presentedAbilities = actorKind === "monster" ? monsterAbilities : abilities;
  const favorites = new Set((actor?.uiPreferences?.combatActionBarFavorites || []).map((favorite) => text(favorite?.key)));
  const mobility=actor&&['character','monster'].includes(actorKind)?readBonusDashBenefits(effects,{actor,token,worldTime:context.worldTime}):{benefits:[]};
  const universal=mobility.benefits?.length?[...UNIVERSAL_COMBAT_ACTIONS,entry('universal',{}, {id:'spell-dash',name:'Bonus-action Dash',resource:'bonus',effectId:mobility.benefits[0].effectId,summary:'Use the original active movement spell to Dash with one bonus action. No additional spell slot is spent.'})]:UNIVERSAL_COMBAT_ACTIONS;
  const all = [...universal, ...weapons, ...spells, ...presentedAbilities, ...items];
  const favoriteEntries = all.filter((action) => favorites.has(action.key));
  return Object.freeze({
    token,
    actor,
    actorKind,
    universal,
    weapons,
    spells,
    abilities: presentedAbilities,
    items,
    favorites: favoriteEntries,
    favoriteKeys: favorites,
    movementModes: getCharacterMovementModes(actor || {}, token),
    jump: actor&&['character','monster'].includes(actorKind) ? getLegacyJumpProfile(actor,{effects,token,worldTime:context.worldTime}) : null
  });
}

