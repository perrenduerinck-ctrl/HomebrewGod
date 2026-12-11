import {expireCharacterMaximumHp} from '../spells/spellMaximumHpCharacter.js';
import {getHealingEligibility} from '../spells/spellHealingEligibility.js';
import {readTemporaryHpPool,absorbTemporaryHp} from '../spells/spellTemporaryHp.js';
import {reconcileStability,stabilizeCreatureState} from '../spells/spellStabilization.js';
import {enqueueConditionDamageEvent} from '../effects/conditionDamageEvents.js';
import {getHealingBlockReason} from '../effects/healingRules.js';
import { synchronizeConcentrationChecks, enqueueConcentrationCheck, clearConcentrationChecks, resolveConcentrationCheck } from "../combat/concentrationChecks.js";
// Play-session state is intentionally isolated from permanent character choices.
// These helpers mutate only the supplied character snapshot/draft.

import {
  countCharacterAttunedItems,
  getCharacterAttunementLimit
} from "../characterCreator/inventoryEquipment.js";

export const STANDARD_CONDITIONS = Object.freeze([
  "Blinded",
  "Charmed",
  "Deafened",
  "Exhaustion",
  "Frightened",
  "Grappled",
  "Incapacitated",
  "Invisible",
  "Paralyzed",
  "Petrified",
  "Poisoned",
  "Prone",
  "Restrained",
  "Stunned",
  "Unconscious"
]);

// Display spell-backed and legacy conditions without making them personal
// toggles. Removing a manual copy must not end an independently managed effect.
export function getCharacterConditionEntries(character={}){
 character||={};const entries=new Map(),standard=new Map(STANDARD_CONDITIONS.map(label=>[label.toLowerCase(),label]));
 const add=(value,source)=>{const text=typeof value==='string'?value.trim():String(value?.definitionId||value?.id||value?.name||'').trim(),id=text.toLowerCase();if(!id||source==='effect'&&!standard.has(id))return;const entry=entries.get(id)||{id,label:standard.get(id)||text,manual:false,managed:false};if(source==='manual'){entry.manual=true;entry.manualLabel=text;}else entry.managed=true;entries.set(id,entry);};
 for(const value of Array.isArray(character.combat?.conditions)?character.combat.conditions:[])add(value,'manual');
 for(const values of [character.conditions,character.spellcasting?.conditions])for(const value of Array.isArray(values)?values:[])add(value,'legacy');
 for(const values of [character.effectConditions,character.combat?.effectConditions,character.spellcasting?.effectConditions])if(values&&typeof values==='object'&&!Array.isArray(values))for(const value of Object.values(values))add(value,'effect');
 return [...entries.values()];
}

function isRecord(value) {
  return Boolean(
    value &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function cleanText(value) {
  return String(value ?? "").trim();
}

function integer(value, fallback = 0, minimum = 0) {
  const number = Number(value);
  return Math.max(
    minimum,
    Math.round(Number.isFinite(number) ? number : fallback)
  );
}

function uniqueConditions(values) {
  const seen = new Set();

  return (Array.isArray(values) ? values : [])
    .map(cleanText)
    .filter((value) => {
      const key = value.toLowerCase();

      if (!key || seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    });
}

const CONCENTRATION_ENDING_CONDITIONS = new Set([
  "incapacitated",
  "paralyzed",
  "petrified",
  "stunned",
  "unconscious",
  "dead"
]);

function conditionEndsConcentration(condition) {
  return CONCENTRATION_ENDING_CONDITIONS.has(cleanText(condition).toLowerCase());
}

export function ensureGameplayState(character) {
  if (!isRecord(character)) {
    return null;
  }

  if (!isRecord(character.combat)) {
    character.combat = {};
  }

  const combat = character.combat;
  const maxHp = integer(
    combat.maxHp ?? character.maxHp,
    1,
    1
  );

  combat.maxHp = maxHp;
  combat.currentHp = Math.min(
    maxHp,
    integer(
      combat.currentHp ?? character.currentHp,
      maxHp,
      0
    )
  );
  combat.temporaryHp = integer(
    combat.temporaryHp,
    0,
    0
  );
  combat.inspiration =
    combat.inspiration === true;
  combat.conditions =
    uniqueConditions(combat.conditions);
  combat.deathSaves = {
    successes: Math.min(
      3,
      integer(
        combat.deathSaves?.successes,
        0,
        0
      )
    ),
    failures: Math.min(
      3,
      integer(
        combat.deathSaves?.failures,
        0,
        0
      )
    )
  };
  reconcileStability(combat,{currentHp:combat.currentHp});
  combat.concentration =
    isRecord(combat.concentration) &&
    cleanText(
      combat.concentration.spellName ||
      combat.concentration.spellId
    )
      ? {
          spellId: cleanText(
            combat.concentration.spellId
          ),
          spellName: cleanText(
            combat.concentration.spellName,
            "Spell"
          ),
          startedAtMillis: integer(
            combat.concentration
              .startedAtMillis,
            0,
            0
          ),
          replacedSpellName: cleanText(
            combat.concentration.replacedSpellName
          )
        }
      : null;
  combat.pendingConcentrationCheck =
    combat.concentration &&
    isRecord(combat.pendingConcentrationCheck) &&
    integer(combat.pendingConcentrationCheck.dc, 0, 0) > 0
      ? {
          ...combat.pendingConcentrationCheck,
          dc: integer(combat.pendingConcentrationCheck.dc, 10, 1),
          damage: integer(combat.pendingConcentrationCheck.damage, 0, 0),
          createdAtMillis: integer(
            combat.pendingConcentrationCheck.createdAtMillis,
            0,
            0
          )
        }
      : null;

  synchronizeConcentrationChecks(combat);
  return combat;
}

function findInventoryItem(character, itemId, itemIndex) {
  const items =
    Array.isArray(character?.equipment?.items)
      ? character.equipment.items
      : [];
  const id = cleanText(itemId);
  const index = Number(itemIndex);

  if (id) {
    return items.find((item) => {
      return cleanText(item?.id) === id;
    }) || null;
  }

  return Number.isInteger(index) &&
    index >= 0 &&
    index < items.length
    ? items[index]
    : null;
}

function toggleEquipmentState(character, action) {
  const items =
    Array.isArray(character?.equipment?.items)
      ? character.equipment.items
      : [];
  const item = findInventoryItem(
    character,
    action.itemId,
    action.itemIndex
  );

  if (!item) {
    return {
      changed: false,
      message: "That inventory item is no longer available."
    };
  }

  if (action.type === "toggle-item-attuned") {
    if (
      item.isMagical !== true ||
      item.requiresAttunement !== true
    ) {
      return {
        changed: false,
        message: "This item does not require attunement."
      };
    }

    if (
      item.attuned !== true &&
      countCharacterAttunedItems(
        character
      ) >=
        getCharacterAttunementLimit(
          character
        )
    ) {
      const limit =
        getCharacterAttunementLimit(
          character
        );

      return {
        changed: false,
        message:
          `The attunement limit of ${limit} ` +
          `${limit === 1 ? "item is" : "items are"} already reached.`
      };
    }

    item.attuned = item.attuned !== true;

    return {
      changed: true,
      message: item.attuned
        ? `${cleanText(item.name) || "Item"} attuned.`
        : `${cleanText(item.name) || "Item"} is no longer attuned.`
    };
  }

  if (item.isContainer === true) {
    return {
      changed: false,
      message: "Containers cannot be equipped."
    };
  }

  if (cleanText(item.containerId)) {
    return {
      changed: false,
      message: "Move the item out of its container before equipping it."
    };
  }

  if (
    item.isShield === true &&
    item.equipped !== true &&
    items.some((candidate) => {
      return (
        candidate !== item &&
        candidate?.isShield === true &&
        candidate?.equipped === true &&
        !cleanText(candidate?.containerId)
      );
    })
  ) {
    return {
      changed: false,
      message: "Only one shield can be equipped at a time."
    };
  }

  item.equipped = item.equipped !== true;

  return {
    changed: true,
    message: item.equipped
      ? `${cleanText(item.name) || "Item"} equipped.`
      : `${cleanText(item.name) || "Item"} unequipped.`
  };
}

export function applyGameplayAction(character, action = {}) {
  const touchesHp=['damage','heal','set-current-hp','long-rest-cleanup'].includes(action.type);
  if(!touchesHp||character?.combat?.spellMaximumHp===undefined)return applyGameplayActionWithCurrentMaximum(character,action);
  // Validate and resolve on an isolated HP state so a later invalid damage
  // pool or unavailable clock cannot partially expire the original effects.
  // The HP actions below replace nested HP/check values rather than mutating
  // unrelated cast records. Keep those records' identities for the enclosing
  // spell transaction, which may still be completing this same cast.
  const combat=character.combat,next={...character,combat:{...combat}};
  const maximum=expireCharacterMaximumHp(next,{characterId:action.context?.characterId,worldTime:action.context?.worldTime});
  if(maximum.needsReview)throw Error(maximum.reason);
  const result=applyGameplayActionWithCurrentMaximum(next,action);
  for(const key of Object.keys(combat))if(!Object.hasOwn(next.combat,key))delete combat[key];
  Object.assign(combat,next.combat);
  if(Object.hasOwn(next,'maxHp'))character.maxHp=next.combat.maxHp;
  if(Object.hasOwn(next,'currentHp'))character.currentHp=next.combat.currentHp;
  return maximum.changed?{...result,changed:true,maximumHp:maximum}:result;
}

function applyGameplayActionWithCurrentMaximum(character, action = {}) {
  if(action.type==='damage'&&action.minimumCurrentHp!==undefined&&action.minimumCurrentHp!==1)throw Error('Review the spell’s supported minimum-current-HP rule before applying damage.');
  if(action.type==='heal'&&character&&typeof character==='object'){const life=getHealingEligibility(character);if(!life.eligible||life.needsReview)return {changed:false,message:life.reason};}
  if(action.type==='damage'&&character?.combat?.temporaryHpGrant!=null){const pool=readTemporaryHpPool(character.combat);if(pool.needsReview)throw Error(pool.reason);}
  const combat = ensureGameplayState(character);

  if (!combat) {
    return {
      changed: false,
      message: "Character gameplay data is unavailable."
    };
  }

  const amount = integer(action.amount, 0, 0);

  if (action.type === "damage") {
    if (amount <= 0) {
      return {
        changed: false,
        message: "Enter damage greater than zero."
      };
    }

    const poolState=combat.temporaryHpGrant!=null?{temporaryHp:combat.temporaryHp,temporaryHpGrant:structuredClone(combat.temporaryHpGrant)}:null,pool=poolState?absorbTemporaryHp(poolState,amount,{worldTime:action.context?.worldTime}):null;
    enqueueConditionDamageEvent(combat,amount);
    reconcileStability(combat,{damage:amount});
    const absorbed = pool?.absorbed ?? Math.min(
      combat.temporaryHp,
      amount
    );
    const remaining = amount - absorbed;
    if(poolState){combat.temporaryHp=poolState.temporaryHp;if(poolState.temporaryHpGrant)combat.temporaryHpGrant=poolState.temporaryHpGrant;else combat.temporaryHpGrant=null;}else combat.temporaryHp -= absorbed;
    combat.currentHp = combat.currentHp === 0 ? 0 : Math.max(
      action.minimumCurrentHp ?? 0,
      combat.currentHp - remaining
    );
    const concentrationSpell = cleanText(combat.concentration?.spellName || "spell");
    const concentrationEnded = combat.currentHp === 0 && Boolean(combat.concentration);
    if (concentrationEnded) {
      combat.concentration = null;
      clearConcentrationChecks(combat);
    }
    const concentrationDc = combat.concentration
      ? Math.max(10, Math.floor(amount / 2))
      : null;
    if (concentrationDc !== null) {
      enqueueConcentrationCheck(combat, { dc: concentrationDc, damage: amount, createdAtMillis: Date.now() });
    }

    return {
      changed: true,
      ...(pool?{temporaryHpExpired:pool.expired}:{}),
      concentrationCheck: concentrationDc === null
        ? null
        : { dc: concentrationDc, damage: amount },
      message: `${amount} damage applied.${
        concentrationEnded
          ? ` Concentration on ${concentrationSpell} ended when the character fell unconscious.`
          : concentrationDc === null
          ? ""
          : ` Make a DC ${concentrationDc} Constitution save to maintain concentration.`
      }`
    };
  }

  if (action.type === "request-concentration-check") {
    const pending = combat.pendingConcentrationCheck;
    if (!pending || pending.id !== action.checkId) return { changed: false, message: "The pending concentration check changed. Refresh the sheet." };
    if (combat.concentrationSaveRequest?.checkId === pending.id) return { changed: false, message: "The DM already has this concentration save request." };
    combat.concentrationSaveRequest = { checkId: pending.id, requestedAtMillis: Date.now() };
    return { changed: true, message: "Concentration save requested. The DM can roll it in Spell results." };
  }

  if (action.type === "resolve-concentration-check") {
    const pending = combat.pendingConcentrationCheck;
    if (!combat.concentration || !pending) {
      return {
        changed: false,
        message: "There is no pending concentration check."
      };
    }
    const total = Number.isFinite(Number(action.total))
      ? Math.round(Number(action.total))
      : null;
    const succeeded = action.succeeded === true ||
      (action.succeeded !== false && total !== null && total >= pending.dc);
    const spellName = cleanText(combat.concentration.spellName, "spell");
    resolveConcentrationCheck(combat, succeeded);
    return {
      changed: true,
      succeeded,
      dc: pending.dc,
      message: succeeded
        ? `Concentration on ${spellName} was maintained.`
        : `Concentration on ${spellName} ended after the failed DC ${pending.dc} save.`
    };
  }

  if (action.type === "heal") {
    const blocked=getHealingBlockReason(character,{context:action.context||null});
    if(blocked)return {changed:false,message:blocked};
    if (amount <= 0) {
      return {
        changed: false,
        message: "Enter healing greater than zero."
      };
    }

    const next = Math.min(
      combat.maxHp,
      combat.currentHp + amount
    );
    const changed = next !== combat.currentHp;
    combat.currentHp = next;
    reconcileStability(combat,{currentHp:next,clearDeathSaves:true});

    return {
      changed,
      message: changed
        ? `${amount} healing applied.`
        : "Hit points are already full."
    };
  }

  if (action.type === "set-current-hp") {
    const next = Math.min(
      combat.maxHp,
      integer(action.amount, combat.currentHp, 0)
    );
    const changed = next !== combat.currentHp;
    const damage = Math.max(0, combat.currentHp - next);
    enqueueConditionDamageEvent(combat,damage);
    reconcileStability(combat,{damage,currentHp:next,clearDeathSaves:true});
    combat.currentHp = next;
    if (next === 0 && combat.concentration) { combat.concentration = null; clearConcentrationChecks(combat); }
    else if (damage > 0 && combat.concentration) enqueueConcentrationCheck(combat, { dc: Math.max(10, Math.floor(damage / 2)), damage, createdAtMillis: Date.now() });

    return {
      changed,
      message: changed
        ? "Current hit points updated."
        : "Current hit points were unchanged."
    };
  }

  if (action.type === "set-temp-hp") {
    const next = integer(
      action.amount,
      combat.temporaryHp,
      0
    );
    const changed =
      next !== combat.temporaryHp || combat.temporaryHpGrant!=null;
    combat.temporaryHp = next;
    if(Object.hasOwn(combat,'temporaryHpGrant'))combat.temporaryHpGrant=null;

    return {
      changed,
      message: changed
        ? "Temporary hit points updated."
        : "Temporary hit points were unchanged."
    };
  }

  if (action.type === "toggle-inspiration") {
    combat.inspiration =
      combat.inspiration !== true;

    return {
      changed: true,
      message: combat.inspiration
        ? "Inspiration gained."
        : "Inspiration spent."
    };
  }

  if (action.type === "adjust-death-save") {
    if(combat.stable===true)return {changed:false,message:"The creature is stable. Death saves resume after damage."};
    const field =
      action.kind === "failure"
        ? "failures"
        : "successes";
    const next = Math.min(
      3,
      Math.max(
        0,
        combat.deathSaves[field] +
          Math.round(Number(action.delta) || 0)
      )
    );
    const changed =
      next !== combat.deathSaves[field];
    combat.deathSaves[field] = next;
    if(field==='successes'&&next===3&&combat.currentHp===0&&combat.deathSaves.failures<3)stabilizeCreatureState(combat);

    return {
      changed,
      message: changed
        ? "Death saves updated."
        : "Death saves were unchanged."
    };
  }

  if (action.type === "reset-death-saves") {
    const changed =
      combat.deathSaves.successes !== 0 ||
      combat.deathSaves.failures !== 0;
    combat.deathSaves = {
      successes: 0,
      failures: 0
    };

    return {
      changed,
      message: changed
        ? "Death saves reset."
        : "Death saves were already clear."
    };
  }

  if (action.type === "end-concentration") {
    const activeSpell = cleanText(
      combat.concentration?.spellName,
      "spell"
    );

    if (!combat.concentration) {
      return {
        changed: false,
        message:
          "The character is not concentrating on a spell."
      };
    }

    combat.concentration = null;
    clearConcentrationChecks(combat);
    return {
      changed: true,
      message:
        `Concentration on ${activeSpell} ended.`
    };
  }

  if (action.type === "toggle-condition") {
    const condition = cleanText(action.condition);

    if (!condition) {
      return {
        changed: false,
        message: "Choose or enter a condition first."
      };
    }

    const key = condition.toLowerCase();
    const existingIndex =
      combat.conditions.findIndex((value) => {
        return value.toLowerCase() === key;
      });

    if (existingIndex >= 0) {
      combat.conditions.splice(existingIndex, 1);

      return {
        changed: true,
        message: `${condition} removed.`
      };
    }

    combat.conditions.push(condition);
    const concentrationSpell = cleanText(combat.concentration?.spellName || "spell");
    const concentrationEnded = conditionEndsConcentration(condition) && Boolean(combat.concentration);
    if (concentrationEnded) {
      combat.concentration = null;
      clearConcentrationChecks(combat);
    }

    return {
      changed: true,
      concentrationEnded,
      message: concentrationEnded
        ? `${condition} added. Concentration on ${concentrationSpell} ended.`
        : `${condition} added.`
    };
  }

  if (
    action.type === "toggle-item-equipped" ||
    action.type === "toggle-item-attuned"
  ) {
    return toggleEquipmentState(
      character,
      action
    );
  }

  if (action.type === "long-rest-cleanup") {
    const changed =
      combat.deathSaves.successes !== 0 ||
      combat.deathSaves.failures !== 0 ||
      combat.concentration !== null;
    combat.deathSaves = {
      successes: 0,
      failures: 0
    };
    combat.concentration = null;
    clearConcentrationChecks(combat);

    return {
      changed,
      message: "Long-rest gameplay state updated."
    };
  }

  return {
    changed: false,
    message: "Unknown character-sheet action."
  };
}
