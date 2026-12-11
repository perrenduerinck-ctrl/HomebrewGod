import {
  assertMonsterMutationAccess,
  friendlyServiceError,
  getRecordRevisionMillis
} from "../shared/securityPersistence.js";
import {
  createRealtimeListenerRegistry
} from "../shared/realtimeListeners.js";
import { openCombatAnimationPanel } from "../vfx/combatAnimationPanel.js";
import { inferCombatAnimationFamily } from "../vfx/combatPresentationSystem.js";
import { assertPersistentAnimationReferences } from "../vfx/animationReferences.js";
import {
  MONSTER_ENTRY_FIELDS,
  createMonsterEntryEditor,
  formatMonsterNamedEntries,
  parseMonsterNamedEntries,
  stableMonsterActionId
} from "./entryEditor.js";
import {
  createMonsterStatBlockPreview,
  ensureMonsterCreatorWorkspace
} from "./statBlockPreview.js";
import { ensureMonsterCreatorStyles } from "./monsterCreatorStyles.js";
import {
  createMonsterSpellcastingEditor,
  normalizeMonsterSpellcasting
} from "./spellcastingEditor.js";
import {
  createMonsterBossTools,
  normalizeMonsterBossTools
} from "./bossTools.js";
import { createMonsterMathPanel } from "./monsterMathPanel.js";
import { requestAppConfirmation } from "../ui/visualPolish.js";
import { createCreatorDraftLifecycle } from "../shared/creatorDraftLifecycle.js";

export { parseMonsterNamedEntries, stableMonsterActionId } from "./entryEditor.js";

const MONSTER_SIZES = [
  "Tiny",
  "Small",
  "Medium",
  "Large",
  "Huge",
  "Gargantuan"
];

const MONSTER_TYPES = [
  "Aberration",
  "Beast",
  "Celestial",
  "Construct",
  "Dragon",
  "Elemental",
  "Fey",
  "Fiend",
  "Giant",
  "Humanoid",
  "Monstrosity",
  "Ooze",
  "Plant",
  "Undead"
];

const NAMED_ENTRY_FIELDS = MONSTER_ENTRY_FIELDS;

const LIST_FIELDS = [
  "senses",
  "savingThrows",
  "skills",
  "damageImmunities",
  "damageResistances",
  "damageVulnerabilities",
  "conditionImmunities"
];

export const DEFAULT_MONSTER = {
  name: "",
  size: "Medium",
  type: "Beast",
  alignment: "Unaligned",
  imageUrl: "",
  ac: 10,
  hp: 1,
  speed: "30 ft.",
  cr: "0",
  abilities: {
    str: 10,
    dex: 10,
    con: 10,
    int: 10,
    wis: 10,
    cha: 10
  },
  traits: [],
  actions: [],
  bonusActions: [],
  reactions: [],
  legendaryActions: [],
  lairActions: [],
  spellcasting: normalizeMonsterSpellcasting(),
  boss: normalizeMonsterBossTools(),
  actionAnimations: {},
  senses: [],
  savingThrows: [],
  skills: [],
  damageImmunities: [],
  damageResistances: [],
  damageVulnerabilities: [],
  conditionImmunities: [],
  notes: ""
};

function getElement(id) {
  return document.getElementById(id);
}

function setElementText(element, value) {
  if (element) {
    element.textContent = value;
  }
}

function normalizeText(value, fallback = "") {
  const text = String(value == null ? "" : value).trim();
  return text || fallback;
}

function normalizeNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizeChoice(value, choices, fallback) {
  const requested = normalizeText(value).toLowerCase();
  return choices.find(function (choice) {
    return choice.toLowerCase() === requested;
  }) || fallback;
}

function normalizeStringList(value) {
  const entries = Array.isArray(value)
    ? value
    : String(value == null ? "" : value).split(/\r?\n/);

  return entries
    .map(function (entry) {
      if (entry && typeof entry === "object") {
        return normalizeText(entry.name || entry.value || entry.label);
      }

      return normalizeText(entry);
    })
    .filter(Boolean);
}

function normalizeMultiattackSequence(sequence = []) {
  return (Array.isArray(sequence) ? sequence : [])
    .map((entry) => typeof entry === "string"
      ? { actionId: normalizeText(entry), count: 1 }
      : {
          actionId: normalizeText(entry?.actionId || entry?.id || entry?.key),
          count: Math.max(1, Math.min(8, Math.round(normalizeNumber(entry?.count, 1))))
        })
    .filter((entry) => entry.actionId)
    .slice(0, 16);
}

function formatStringList(entries) {
  return normalizeStringList(entries).join("\n");
}

export function normalizeMonsterRecord(rawMonster) {
  const source =
    rawMonster && typeof rawMonster === "object"
      ? rawMonster
      : {};

  const abilities =
    source.abilities &&
    typeof source.abilities === "object"
      ? source.abilities
      : {};

  const normalized = {
    ...DEFAULT_MONSTER,
    ownerUid: normalizeText(source.ownerUid),
    name: normalizeText(source.name),
    size: normalizeChoice(
      source.size,
      MONSTER_SIZES,
      DEFAULT_MONSTER.size
    ),
    type: normalizeChoice(
      source.type,
      MONSTER_TYPES,
      DEFAULT_MONSTER.type
    ),
    alignment: normalizeText(
      source.alignment,
      DEFAULT_MONSTER.alignment
    ),
    imageUrl: normalizeText(
      source.imageUrl ||
      source.image?.url
    ),
    ac: Math.max(
      0,
      Math.round(
        normalizeNumber(
          source.ac,
          DEFAULT_MONSTER.ac
        )
      )
    ),
    hp: Math.max(
      1,
      Math.round(
        normalizeNumber(
          source.hp,
          DEFAULT_MONSTER.hp
        )
      )
    ),
    speed: normalizeText(
      source.speed,
      DEFAULT_MONSTER.speed
    ),
    cr: normalizeText(
      source.cr,
      DEFAULT_MONSTER.cr
    ),
    abilities: {
      str: normalizeNumber(abilities.str, 10),
      dex: normalizeNumber(abilities.dex, 10),
      con: normalizeNumber(abilities.con, 10),
      int: normalizeNumber(abilities.int, 10),
      wis: normalizeNumber(abilities.wis, 10),
      cha: normalizeNumber(abilities.cha, 10)
    },
    actionAnimations:
      source.actionAnimations &&
      typeof source.actionAnimations === "object" &&
      !Array.isArray(source.actionAnimations)
        ? JSON.parse(JSON.stringify(source.actionAnimations))
        : {},
    spellcasting: normalizeMonsterSpellcasting(source.spellcasting),
    boss: normalizeMonsterBossTools(source.boss),
    notes: normalizeText(source.notes)
  };

  NAMED_ENTRY_FIELDS.forEach(function (field) {
    normalized[field] = parseMonsterNamedEntries(source[field]).map((entry, index) => ({
      ...entry,
      id: entry.id || stableMonsterActionId(field, entry.name, index),
      ...(entry.sequence ? { sequence: normalizeMultiattackSequence(entry.sequence) } : {})
    }));
  });

  LIST_FIELDS.forEach(function (field) {
    normalized[field] =
      normalizeStringList(source[field]);
  });

  [
    "id",
    "roomCode",
    "ownerUid",
    "ownerName",
    "revision",
    "updatedAtMillis",
    "createdAt",
    "updatedAt"
  ].forEach(function (field) {
    if (source[field] != null) {
      normalized[field] = source[field];
    }
  });

  return normalized;
}

function timestampToMillis(value) {
  if (!value) return 0;
  if (typeof value.toMillis === "function") return value.toMillis();
  if (value instanceof Date) return value.getTime();
  if (typeof value.seconds === "number") return value.seconds * 1000;

  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function timestampToJson(value) {
  const millis = timestampToMillis(value);
  return millis ? new Date(millis).toISOString() : null;
}

function makeJsonFileName(name) {
  const safeName = normalizeText(name, "monster")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return (safeName || "monster") + ".json";
}

function ensureStyles() {
  ensureMonsterCreatorStyles(document);
}

function ensureButton(actionBar, id, label, afterElement) {
  let button = getElement(id);

  if (button || !actionBar) {
    return button;
  }

  button = document.createElement("button");
  button.id = id;
  button.type = "button";
  button.textContent = label;

  if (afterElement && afterElement.parentNode === actionBar) {
    afterElement.insertAdjacentElement("afterend", button);
  } else {
    actionBar.appendChild(button);
  }

  return button;
}

function ensureSelect(existingControl, id, choices, fallback) {
  let select = existingControl;
  const previousValue = existingControl ? existingControl.value : "";

  if (!select || select.tagName !== "SELECT") {
    select = document.createElement("select");
    select.id = id;

    if (existingControl && existingControl.parentNode) {
      existingControl.replaceWith(select);
    }
  }

  select.innerHTML = "";

  choices.forEach(function (choice) {
    const option = document.createElement("option");
    option.value = choice;
    option.textContent = choice;
    select.appendChild(option);
  });

  select.value = normalizeChoice(previousValue, choices, fallback);
  return select;
}

function ensureLabeledControl(control, labelText) {
  if (!control || control.closest(".monster-field")) {
    return;
  }

  const label = document.createElement("label");
  label.className = "monster-field";
  const caption = document.createElement("span");
  caption.textContent = labelText;

  control.parentNode.insertBefore(label, control);
  label.appendChild(caption);
  label.appendChild(control);
}

function ensureMonsterAdvancedPanel(editorGrid) {
  if (!editorGrid) return {};
  let panel = getElement("monsterAdvancedCreatorPanel");
  if (!panel) {
    panel = document.createElement("section");
    panel.id = "monsterAdvancedCreatorPanel";
    panel.className = "toolPanelMini creatorWidePanel monster-advanced-panel";
    panel.innerHTML = `
      <div id="monsterSpellcastingEditor"></div>
      <div id="monsterMathGuidance"></div>
      <div id="monsterBossTools"></div>
    `;
    const entriesPanel = getElement("monsterEntryEditors")?.closest(".toolPanelMini");
    if (entriesPanel?.parentNode === editorGrid) entriesPanel.insertAdjacentElement("afterend", panel);
    else editorGrid.append(panel);
  }
  return {
    spellcastingRoot: getElement("monsterSpellcastingEditor"),
    mathRoot: getElement("monsterMathGuidance"),
    bossRoot: getElement("monsterBossTools")
  };
}

function ensureMonsterCreatorUi() {
  const screen = getElement("monsterCreatorScreen");

  if (!screen) {
    return null;
  }

  ensureStyles();

  const actionBar = screen.querySelector(".creatorActionBar");
  const saveButton = getElement("saveMonsterButton");
  const duplicateButton = ensureButton(
    actionBar,
    "duplicateMonsterButton",
    "Duplicate Monster",
    saveButton
  );
  const deleteButton = ensureButton(
    actionBar,
    "deleteMonsterButton",
    "Delete Monster",
    duplicateButton
  );
  const publishButton = ensureButton(
    actionBar,
    "publishMonsterWorkshopButton",
    "Publish to Workshop",
    deleteButton
  );
  const browseWorkshopButton = ensureButton(
    actionBar,
    "browseWorkshopMonstersButton",
    "Browse Workshop Monsters",
    publishButton
  );
  const overflowPanel = actionBar?.querySelector(".hg-overflow-menu-panel");
  if (overflowPanel) {
    [duplicateButton, publishButton, browseWorkshopButton, deleteButton]
      .filter(Boolean)
      .forEach((button) => overflowPanel.append(button));
  }

  const basicsPanel = getElement("monsterNameInput")
    ? getElement("monsterNameInput").closest(".toolPanelMini")
    : null;
  const type = ensureSelect(
    getElement("monsterTypeInput"),
    "monsterTypeInput",
    MONSTER_TYPES,
    DEFAULT_MONSTER.type
  );

  let alignment = getElement("monsterAlignmentInput");
  if (!alignment && basicsPanel) {
    alignment = document.createElement("input");
    alignment.id = "monsterAlignmentInput";
    alignment.type = "text";
    alignment.placeholder = "Alignment";
    basicsPanel.appendChild(alignment);
  }

  const elements = {
    screen,
    status: getElement("monsterCreatorStatus"),
    library: getElement("monsterLibraryList"),
    newButton: getElement("newMonsterButton"),
    saveButton,
    duplicateButton,
    deleteButton,
    publishButton,
    browseWorkshopButton,
    tokenButton: getElement("createMonsterTokenButton"),
    copyButton: getElement("copyMonsterJsonButton"),
    exportButton: getElement("exportMonsterJsonButton"),
    importInput: getElement("importMonsterJsonInput"),
    backButton: getElement("backFromMonsterCreatorButton"),
    name: getElement("monsterNameInput"),
    size: getElement("monsterSizeSelect"),
    type,
    alignment,
    imageUrl: getElement("monsterImageUrlInput"),
    ac: getElement("monsterAcInput"),
    hp: getElement("monsterHpInput"),
    speed: getElement("monsterSpeedInput"),
    cr: getElement("monsterCrInput"),
    str: getElement("monsterStrInput"),
    dex: getElement("monsterDexInput"),
    con: getElement("monsterConInput"),
    int: getElement("monsterIntInput"),
    wis: getElement("monsterWisInput"),
    cha: getElement("monsterChaInput"),
    traits: getElement("monsterTraitsInput"),
    actions: getElement("monsterActionsInput"),
    bonusActions: getElement("monsterBonusActionsInput"),
    reactions: getElement("monsterReactionsInput"),
    legendaryActions: getElement("monsterLegendaryActionsInput"),
    lairActions: getElement("monsterLairActionsInput"),
    senses: getElement("monsterSensesInput"),
    savingThrows: getElement("monsterSavingThrowsInput"),
    skills: getElement("monsterSkillsInput"),
    damageImmunities: getElement("monsterDamageImmunitiesInput"),
    damageResistances: getElement("monsterDamageResistancesInput"),
    damageVulnerabilities: getElement("monsterDamageVulnerabilitiesInput"),
    conditionImmunities: getElement("monsterConditionImmunitiesInput"),
    notes: getElement("monsterNotesInput")
  };

  const editorGrid = screen.querySelector(".creatorFullGrid");
  elements.statBlockPreview = ensureMonsterCreatorWorkspace({
    screen,
    editor: editorGrid,
    document
  });
  const entriesPanel = elements.traits?.closest(".toolPanelMini");
  let entryRoot = getElement("monsterEntryEditors");
  if (!entryRoot && entriesPanel) {
    entryRoot = document.createElement("div");
    entryRoot.id = "monsterEntryEditors";
    entryRoot.className = "monster-entry-editors";
    entriesPanel.insertBefore(entryRoot, elements.traits);
  }
  elements.entryRoot = entryRoot;
  Object.assign(elements, ensureMonsterAdvancedPanel(editorGrid));

  if (elements.actions && !getElement("monsterActionAnimationControls")) {
    const controls = document.createElement("div");
    controls.id = "monsterActionAnimationControls";
    controls.className = "monster-animation-actions";
    controls.innerHTML = `
      <select id="monsterAnimationActionSelect" aria-label="Monster action animation"></select>
      <button id="monsterConfigureActionAnimationButton" type="button">Add Animation</button>
      <button id="monsterUseActionOnMapButton" type="button">Use on Map</button>
      <small id="monsterActionAnimationSummary">Choose an action to configure its presentation.</small>
    `;
    (entryRoot || elements.actions).insertAdjacentElement("afterend", controls);
  }
  elements.animationActionSelect = getElement("monsterAnimationActionSelect");
  elements.configureActionAnimationButton = getElement("monsterConfigureActionAnimationButton");
  elements.useActionOnMapButton = getElement("monsterUseActionOnMapButton");
  elements.actionAnimationSummary = getElement("monsterActionAnimationSummary");

  elements.size = ensureSelect(
    elements.size,
    "monsterSizeSelect",
    MONSTER_SIZES,
    DEFAULT_MONSTER.size
  );

  [
    [elements.name, "Monster Name"],
    [elements.size, "Size"],
    [elements.type, "Type"],
    [elements.alignment, "Alignment"],
    [elements.imageUrl, "Token Image URL (optional)"],
    [elements.ac, "Armor Class"],
    [elements.hp, "Hit Points"],
    [elements.speed, "Speed"],
    [elements.cr, "Challenge Rating"],
    [elements.str, "Strength"],
    [elements.dex, "Dexterity"],
    [elements.con, "Constitution"],
    [elements.int, "Intelligence"],
    [elements.wis, "Wisdom"],
    [elements.cha, "Charisma"]
  ].forEach(function (entry) {
    ensureLabeledControl(entry[0], entry[1]);
  });

  return elements;
}

export function createMonsterCreator(config) {
  const elements = ensureMonsterCreatorUi();

  if (!elements) {
    console.warn("Monster Creator screen was not found.");
    return {
      destroy: function () {},
      refresh: function () {},
      cleanupListeners: function () {},
      getListenerSnapshot: function () {
        return {
          activeCount: 0,
          active: [],
          metrics: {}
        };
      }
    };
  }

  let selectedMonsterId = null;
  let loadedMonsterRevision = 0;
  let loadedMonsterUpdatedAtMillis = 0;
  let remoteMonsterChanged = false;
  let monsters = [];
  let actionAnimations = {};
  let actionIdentities = {};
  let listeningRoomCode = null;
  let isBusy = false;
  const removeDomListeners = [];
  const statBlockPreview = createMonsterStatBlockPreview({
    container: elements.statBlockPreview
  });
  const entryEditor = createMonsterEntryEditor({
    root: elements.entryRoot,
    legacyControls: Object.fromEntries(
      NAMED_ENTRY_FIELDS.map((field) => [field, elements[field]])
    ),
    onChange(field, entries) {
      actionIdentities[field] = entries.map((entry) => ({ ...entry }));
      renderMonsterActionAnimations();
      renderMonsterPreview();
    },
    hasAnimation({ field, entry }) {
      const legacyKey = monsterActionKey(field, entry.name);
      return Boolean(actionAnimations[entry.id] || actionAnimations[legacyKey]);
    },
    onConfigureAnimation({ entry }) {
      if (elements.animationActionSelect) elements.animationActionSelect.value = entry.id;
      renderMonsterActionAnimations();
      configureMonsterActionAnimation();
    }
  });
  const spellcastingEditor = createMonsterSpellcastingEditor({
    root: elements.spellcastingRoot,
    onChange: renderMonsterPreview,
    listSpellReferences: config.listSpellReferences
  });
  const bossTools = createMonsterBossTools({
    root: elements.bossRoot,
    onChange: renderMonsterPreview
  });
  const mathPanel = createMonsterMathPanel({ root: elements.mathRoot });
  const realtimeListeners =
    createRealtimeListenerRegistry({
      onStopError: (error) => {
        console.warn(
          "Could not stop monster creator listener:",
          error
        );
      }
    });

  function getRoomCode() {
    return normalizeText(
      config.getCurrentRoomCode &&
      config.getCurrentRoomCode()
    );
  }

  function getRoomData() {
    return config.getCurrentRoomData
      ? config.getCurrentRoomData() || {}
      : {};
  }

  function canEdit() {
    return Boolean(
      config.getCurrentIsDM &&
      config.getCurrentIsDM()
    );
  }

  function getMutationIdentity() {
    const roomData =
      getRoomData();

    return {
      actorUid:
        config.getCurrentUserUid
          ? config.getCurrentUserUid()
          : "",
      roomDmUid:
        roomData.dmUid || ""
    };
  }

  function snapshotExists(snapshot) {
    if (
      snapshot &&
      typeof snapshot.exists ===
        "function"
    ) {
      return snapshot.exists();
    }

    return Boolean(
      snapshot &&
      snapshot.exists !== false
    );
  }

  function snapshotData(snapshot) {
    return snapshot &&
      typeof snapshot.data ===
        "function"
      ? snapshot.data() || {}
      : snapshot?.data || {};
  }

  async function getValidatedMonsterDocument(
    monsterId,
    actionLabel
  ) {
    if (
      typeof config.getDoc !==
        "function"
    ) {
      throw new Error(
        "The Monster Creator is missing Firestore validation tools."
      );
    }

    const roomCode =
      getRoomCode();
    const reference =
      config.doc(
        config.db,
        "rooms",
        roomCode,
        "monsters",
        monsterId
      );
    const snapshot =
      await config.getDoc(
        reference
      );

    if (!snapshotExists(snapshot)) {
      throw new Error(
        `Cannot ${actionLabel} this monster because the saved document no longer exists. Reload the monster library.`
      );
    }

    const data =
      snapshotData(snapshot);

    if (
      normalizeText(data.roomCode) !==
        roomCode
    ) {
      throw new Error(
        `Cannot ${actionLabel} this monster because it belongs to a different room.`
      );
    }

    if (
      normalizeText(data.id) &&
      normalizeText(data.id) !==
        monsterId
    ) {
      throw new Error(
        `Cannot ${actionLabel} this monster because its saved ID does not match the selected record.`
      );
    }

    assertMonsterMutationAccess({
      ...getMutationIdentity(),
      ownerUid:
        data.ownerUid || ""
    });

    return {
      data,
      ref: reference
    };
  }

  function setStatus(message) {
    setElementText(elements.status, message);
  }

  function renderMonsterPreview() {
    const monster = readMonsterForm();
    statBlockPreview.render(monster);
    mathPanel?.render(monster);
  }

  function monsterActionKey(field, name) {
    return `${field}:${normalizeText(name, "action")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")}`;
  }

  function reconcileActionIdentities(field, entries) {
    const previous = Array.isArray(actionIdentities[field]) ? actionIdentities[field] : [];
    const used = new Set();
    const next = entries.map((entry, index) => {
      let matchIndex = previous.findIndex((candidate, candidateIndex) => (
        !used.has(candidateIndex) && candidate.name === entry.name
      ));
      if (matchIndex < 0 && previous[index] && !used.has(index)) matchIndex = index;
      if (matchIndex >= 0) used.add(matchIndex);
      return {
        ...entry,
        id: entry.id || previous[matchIndex]?.id || stableMonsterActionId(field, entry.name, index)
      };
    });
    actionIdentities[field] = next.map((entry) => ({ ...entry }));
    return next;
  }

  function getMonsterActionChoices() {
    return NAMED_ENTRY_FIELDS.flatMap((field) => {
      const entries = reconcileActionIdentities(
        field,
        entryEditor?.read(field) || parseMonsterNamedEntries(elements[field]?.value || "")
      );
      return entries.map((entry) => {
        const legacyKey = monsterActionKey(field, entry.name);
        if (!actionAnimations[entry.id] && actionAnimations[legacyKey]) {
          actionAnimations[entry.id] = JSON.parse(JSON.stringify(actionAnimations[legacyKey]));
        }
        const saved = actionAnimations[entry.id] || actionAnimations[legacyKey] || null;
        return {
          ...entry,
          field,
          key: entry.id,
          legacyKey,
          kind: field === "actions" ? "monster-action" : `monster-${field}`,
          animation: saved?.animation || saved || null,
          sequence: normalizeMultiattackSequence(saved?.sequence || entry.sequence || [])
        };
      });
    });
  }

  function inferMultiattackSequence(action, choices) {
    if (!action.name.toLowerCase().includes("multiattack")) return [];
    const description = action.description.toLowerCase();
    const counts = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
    return choices.flatMap((candidate) => {
      if (candidate.key === action.key) return [];
      const escaped = candidate.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const counted = description.match(new RegExp(`(?:\\b(\\d+|one|two|three|four|five|six|seven|eight)\\s+(?:attacks?\\s+)?(?:with\\s+(?:its\\s+)?)?)${escaped}s?\\b`));
      if (counted) {
        const count = counts[counted[1]] || Number(counted[1]) || 1;
        return [{ actionId: candidate.id, count: Math.max(1, Math.min(8, count)) }];
      }
      return description.includes(candidate.name.toLowerCase())
        ? [{ actionId: candidate.id, count: 1 }]
        : [];
    }).slice(0, 16);
  }

  function renderMonsterActionAnimations() {
    const select = elements.animationActionSelect;
    if (!select) return;
    const previous = select.value;
    const choices = getMonsterActionChoices();
    select.replaceChildren(...choices.map((choice) => {
      const option = document.createElement("option");
      option.value = choice.key;
      option.textContent = `${choice.name} · ${choice.field.replace(/([A-Z])/g, " $1")}`;
      return option;
    }));
    if (choices.some((choice) => choice.key === previous)) select.value = previous;
    const selected = choices.find((choice) => choice.key === select.value);
    const hasAnimation = Boolean(selected?.animation);
    if (elements.configureActionAnimationButton) {
      elements.configureActionAnimationButton.textContent = hasAnimation
        ? "Edit Animation"
        : "Add Animation";
      elements.configureActionAnimationButton.disabled = !canEdit() || isBusy || !selected;
    }
    if (elements.useActionOnMapButton) {
      elements.useActionOnMapButton.disabled = isBusy || !selected || !selectedMonsterId;
    }
    setElementText(
      elements.actionAnimationSummary,
      selected
        ? hasAnimation
          ? `${selected.name} has a saved ${selected.animation.family || "combat"} animation${selected.sequence.length ? ` and ${selected.sequence.length} linked multiattack step(s)` : ""}.`
          : `${selected.name} uses safe no-animation fallback until an animation is assigned.`
        : "Add an action above to configure its presentation."
    );
  }

  async function configureMonsterActionAnimation() {
    const action = getMonsterActionChoices().find((entry) => (
      entry.key === elements.animationActionSelect?.value
    ));
    if (!action) {
      setStatus("Add and choose a monster action first.");
      return false;
    }
    const content = {
      name: action.name,
      description: action.description,
      kind: action.kind,
      animation: action.animation
    };
    const changed = await openCombatAnimationPanel({
      content,
      family: inferCombatAnimationFamily(content),
      document,
      contentLabel: "Monster Action",
      getSummonCatalog: config.getSummonCatalog
    });
    if (!changed) return false;
    actionAnimations[action.key] = {
      ...(actionAnimations[action.key] || {}),
      animation: content.animation,
      ...(action.name.toLowerCase().includes("multiattack")
        ? {
            sequence: action.sequence.length
              ? action.sequence
              : inferMultiattackSequence(action, getMonsterActionChoices())
          }
        : {})
    };
    entryEditor?.refresh(action.field);
    renderMonsterActionAnimations();
    setStatus(`${action.name} animation attached. Save the monster to publish it.`);
    return content.animation;
  }

  function useMonsterActionOnMap() {
    const action = getMonsterActionChoices().find((entry) => (
      entry.key === elements.animationActionSelect?.value
    ));
    if (!action || !selectedMonsterId) {
      setStatus("Save the monster and choose an action first.");
      return false;
    }
    if (typeof config.targetCombatActionOnMap !== "function") {
      setStatus("Battle-map monster action targeting is unavailable.");
      return false;
    }
    return config.targetCombatActionOnMap({
      action,
      monster: {
        ...buildMonsterDocument(getSelectedMonster()),
        id: selectedMonsterId
      },
      monsterId: selectedMonsterId
    });
  }

  function addDomListener(element, eventName, handler) {
    if (!element) return;
    element.addEventListener(eventName, handler);
    removeDomListeners.push(function () {
      element.removeEventListener(eventName, handler);
    });
  }

  function getEditableControls() {
    return [
      elements.name,
      elements.size,
      elements.type,
      elements.alignment,
      elements.imageUrl,
      elements.ac,
      elements.hp,
      elements.speed,
      elements.cr,
      elements.str,
      elements.dex,
      elements.con,
      elements.int,
      elements.wis,
      elements.cha,
      elements.traits,
      elements.actions,
      elements.bonusActions,
      elements.reactions,
      elements.legendaryActions,
      elements.lairActions,
      elements.senses,
      elements.savingThrows,
      elements.skills,
      elements.damageImmunities,
      elements.damageResistances,
      elements.damageVulnerabilities,
      elements.conditionImmunities,
      elements.notes,
      elements.configureActionAnimationButton
    ].filter(Boolean);
  }

  function syncPermissionState() {
    const editable = canEdit();

    getEditableControls().forEach(function (control) {
      control.disabled = !editable || isBusy;
    });
    entryEditor?.setDisabled(!editable || isBusy);
    spellcastingEditor?.setDisabled(!editable || isBusy);
    bossTools?.setDisabled(!editable || isBusy);

    if (elements.newButton) {
      elements.newButton.disabled = !editable || isBusy;
    }

    if (elements.saveButton) {
      elements.saveButton.disabled = !editable || isBusy;
    }

    if (elements.duplicateButton) {
      elements.duplicateButton.disabled =
        !editable ||
        isBusy ||
        !selectedMonsterId;
    }

    if (elements.deleteButton) {
      elements.deleteButton.disabled =
        !editable ||
        isBusy ||
        !selectedMonsterId;
    }

    if (elements.tokenButton) {
      elements.tokenButton.disabled =
        !editable ||
        isBusy ||
        !selectedMonsterId;
    }

    if (elements.publishButton) {
      elements.publishButton.disabled =
        !editable || isBusy || !selectedMonsterId;
    }

    if (elements.browseWorkshopButton) {
      elements.browseWorkshopButton.disabled = isBusy;
    }

    if (elements.importInput) {
      elements.importInput.disabled =
        !editable ||
        isBusy;
    }
    renderMonsterActionAnimations();
  }

  function setBusy(busy) {
    isBusy = busy;
    syncPermissionState();
  }

  function readMonsterForm() {
    const actionChoices = getMonsterActionChoices();
    const raw = {
      name: elements.name && elements.name.value,
      size: elements.size && elements.size.value,
      type: elements.type && elements.type.value,
      alignment: elements.alignment && elements.alignment.value,
      imageUrl: elements.imageUrl && elements.imageUrl.value,
      ac: elements.ac && elements.ac.value,
      hp: elements.hp && elements.hp.value,
      speed: elements.speed && elements.speed.value,
      cr: elements.cr && elements.cr.value,
      abilities: {
        str: elements.str && elements.str.value,
        dex: elements.dex && elements.dex.value,
        con: elements.con && elements.con.value,
        int: elements.int && elements.int.value,
        wis: elements.wis && elements.wis.value,
        cha: elements.cha && elements.cha.value
      },
      traits: actionChoices.filter((entry) => entry.field === "traits"),
      actions: actionChoices.filter((entry) => entry.field === "actions"),
      bonusActions: actionChoices.filter((entry) => entry.field === "bonusActions"),
      reactions: actionChoices.filter((entry) => entry.field === "reactions"),
      legendaryActions: actionChoices.filter((entry) => entry.field === "legendaryActions"),
      lairActions: actionChoices.filter((entry) => entry.field === "lairActions"),
      senses: elements.senses && elements.senses.value,
      savingThrows:
        elements.savingThrows &&
        elements.savingThrows.value,
      skills: elements.skills && elements.skills.value,
      damageImmunities:
        elements.damageImmunities &&
        elements.damageImmunities.value,
      damageResistances:
        elements.damageResistances &&
        elements.damageResistances.value,
      damageVulnerabilities:
        elements.damageVulnerabilities &&
        elements.damageVulnerabilities.value,
      conditionImmunities:
        elements.conditionImmunities &&
        elements.conditionImmunities.value,
      notes: elements.notes && elements.notes.value,
      spellcasting: spellcastingEditor?.read() || normalizeMonsterSpellcasting(),
      boss: bossTools?.read() || normalizeMonsterBossTools(),
      actionAnimations: JSON.parse(JSON.stringify(actionAnimations))
    };

    return normalizeMonsterRecord(raw);
  }

  function writeValue(element, value) {
    if (element) {
      element.value =
        value == null
          ? ""
          : String(value);
    }
  }

  function loadMonsterIntoForm(monster, selectDocument = true) {
    const source =
      normalizeMonsterRecord(
        monster || DEFAULT_MONSTER
      );

    if (selectDocument) {
      selectedMonsterId =
        normalizeText(source.id) ||
        null;
    }
    loadedMonsterRevision = selectedMonsterId
      ? Math.max(0, Math.trunc(Number(source.revision) || 0))
      : 0;
    loadedMonsterUpdatedAtMillis = selectedMonsterId
      ? getRecordRevisionMillis(source)
      : 0;
    remoteMonsterChanged = false;

    writeValue(elements.name, source.name);
    writeValue(elements.size, source.size);
    writeValue(elements.type, source.type);
    writeValue(elements.alignment, source.alignment);
    writeValue(elements.imageUrl, source.imageUrl);
    writeValue(elements.ac, source.ac);
    writeValue(elements.hp, source.hp);
    writeValue(elements.speed, source.speed);
    writeValue(elements.cr, source.cr);
    writeValue(elements.str, source.abilities.str);
    writeValue(elements.dex, source.abilities.dex);
    writeValue(elements.con, source.abilities.con);
    writeValue(elements.int, source.abilities.int);
    writeValue(elements.wis, source.abilities.wis);
    writeValue(elements.cha, source.abilities.cha);

    LIST_FIELDS.forEach(function (field) {
      writeValue(
        elements[field],
        formatStringList(source[field])
      );
    });

    writeValue(elements.notes, source.notes);
    actionIdentities = Object.fromEntries(
      NAMED_ENTRY_FIELDS.map((field) => [
        field,
        (source[field] || []).map((entry) => ({ ...entry }))
      ])
    );
    if (entryEditor) {
      entryEditor.writeAll(source, { silent: true });
    } else {
      NAMED_ENTRY_FIELDS.forEach(function (field) {
        writeValue(elements[field], formatMonsterNamedEntries(source[field]));
      });
    }

    actionAnimations = JSON.parse(JSON.stringify(source.actionAnimations || {}));
    spellcastingEditor?.write(source.spellcasting, { silent: true });
    bossTools?.write(source.boss, { silent: true });
    renderMonsterActionAnimations();
    statBlockPreview.render(source);
    mathPanel?.render(source);

    syncPermissionState();
    renderMonsterList();
    return source;
  }

  async function newMonster() {
    if (!canEdit()) {
      setStatus(
        "Players can view and export saved monsters, but only the room DM can edit."
      );
      return null;
    }

    if (!await draftLifecycle.confirmReplacement("start a new monster")) {
      return null;
    }

    selectedMonsterId = null;
    loadedMonsterRevision = 0;
    loadedMonsterUpdatedAtMillis = 0;
    remoteMonsterChanged = false;
    const monster =
      loadMonsterIntoForm(
        DEFAULT_MONSTER,
        false
      );
    setStatus("New monster ready.");
    draftLifecycle.markClean();
    return monster;
  }

  function getSelectedMonster() {
    return monsters.find(function (monster) {
      return monster.id === selectedMonsterId;
    }) || null;
  }

  function buildMonsterDocument(existingMonster) {
    const roomCode = getRoomCode();
    const roomData = getRoomData();
    const formMonster = readMonsterForm();

    return {
      roomCode,
      ownerUid:
        existingMonster?.ownerUid ||
        roomData.dmUid ||
        "",
      ownerName:
        existingMonster?.ownerName ||
        roomData.dmName ||
        "Unnamed DM",
      ...formMonster
    };
  }

  async function syncMonsterLibraryIndex(monsterId, monsterData) {
    if (typeof config.syncLibraryIndex !== "function") return false;
    try {
      await config.syncLibraryIndex({
        assetType: "monster",
        sourceRecordId: monsterId,
        record: { ...monsterData, id: monsterId }
      });
      return true;
    } catch (error) {
      console.warn("Could not update the account library index:", error);
      return false;
    }
  }

  async function createMonsterDocument(monsterData) {
    const roomCode = getRoomCode();

    if (!roomCode) {
      throw new Error(
        "Open a room before saving a monster."
      );
    }

    const mutationIdentity =
      getMutationIdentity();

    assertMonsterMutationAccess({
      ...mutationIdentity,
      ownerUid:
        monsterData.ownerUid || ""
    });

    const updatedAtMillis =
      Date.now();
    const createdRef =
      await config.addDoc(
        config.collection(
          config.db,
          "rooms",
          roomCode,
          "monsters"
        ),
        {
          ...monsterData,
          id: null,
          ownerUid:
            mutationIdentity.roomDmUid,
          revision: 1,
          updatedAtMillis,
          createdAt:
            config.serverTimestamp(),
          updatedAt:
            config.serverTimestamp()
        }
      );

    await config.updateDoc(
      createdRef,
      {
        id: createdRef.id,
        revision: 2,
        updatedAtMillis,
        updatedAt:
          config.serverTimestamp()
      }
    );

    selectedMonsterId = createdRef.id;
    loadedMonsterRevision = 2;
    loadedMonsterUpdatedAtMillis = updatedAtMillis;
    remoteMonsterChanged = false;
    await syncMonsterLibraryIndex(createdRef.id, {
      ...monsterData,
      ownerUid: mutationIdentity.roomDmUid,
      revision: 2,
      updatedAtMillis
    });
    return createdRef.id;
  }

  async function saveMonster() {
    if (!canEdit()) {
      setStatus(
        "Only the room DM can save monsters."
      );
      return null;
    }

    const formMonster = readMonsterForm();

    if (!formMonster.name) {
      setStatus(
        "Enter a monster name before saving."
      );
      if (elements.name) {
        elements.name.focus();
      }
      return null;
    }

    try {
      assertPersistentAnimationReferences(formMonster, {
        library: config.getAnimationLibrary?.(),
        allowRoom: true
      });
    } catch (error) {
      setStatus(error.message);
      return null;
    }

    setBusy(true);

    try {
      const existingMonster =
        getSelectedMonster();
      const monsterData =
        buildMonsterDocument(
          existingMonster
        );
      let saveStatus = "Monster saved.";

      if (selectedMonsterId) {
        if (typeof config.runTransaction !== "function") {
          throw new Error("Atomic monster saving is unavailable. Reload the page and try again.");
        }
        const updatedAtMillis = Date.now();
        const roomCode = getRoomCode();
        const monsterId = selectedMonsterId;
        const reference = config.doc(
          config.db,
          "rooms",
          roomCode,
          "monsters",
          monsterId
        );
        const committed = await config.runTransaction(
          config.db,
          async (transaction) => {
            const snapshot = await transaction.get(reference);
            if (!snapshotExists(snapshot)) {
              throw new Error("Cannot update this monster because the saved document no longer exists. Reload the monster library.");
            }
            const remote = snapshotData(snapshot);
            if (normalizeText(remote.roomCode) !== roomCode) {
              throw new Error("Cannot update this monster because it belongs to a different room.");
            }
            assertMonsterMutationAccess({
              ...getMutationIdentity(),
              ownerUid: remote.ownerUid || ""
            });
            const remoteRevision = Math.max(0, Math.trunc(Number(remote.revision) || 0));
            const revisionMatches = remoteRevision > 0 || loadedMonsterRevision > 0
              ? remoteRevision === loadedMonsterRevision
              : getRecordRevisionMillis(remote) === loadedMonsterUpdatedAtMillis;
            if (!revisionMatches) {
              throw new Error("This monster changed in another tab. Your unsaved version is still in the editor; reload the saved monster before trying again.");
            }
            const next = {
            ...monsterData,
            id: monsterId,
            ownerUid:
              remote.ownerUid ||
              getMutationIdentity()
                .roomDmUid,
            revision: remoteRevision + 1,
            updatedAtMillis,
            updatedAt:
              config.serverTimestamp()
            };
            transaction.update(reference, next);
            return next;
          }
        );
        loadedMonsterRevision = committed.revision;
        loadedMonsterUpdatedAtMillis = committed.updatedAtMillis;
        remoteMonsterChanged = false;
        await syncMonsterLibraryIndex(selectedMonsterId, {
          ...monsterData,
          ownerUid: committed.ownerUid,
          revision: committed.revision,
          updatedAtMillis
        });
        saveStatus = "Monster updated.";
      } else {
        await createMonsterDocument(
          monsterData
        );
      }

      if (
        typeof config.syncLinkedMonsterTokens ===
        "function"
      ) {
        try {
          const synced=await config.syncLinkedMonsterTokens({
            ...monsterData,
            id: selectedMonsterId,
            docId: selectedMonsterId,
            firestoreDocumentId:
              selectedMonsterId,
            ownerUid:
              existingMonster?.ownerUid ||
              monsterData.ownerUid ||
              getMutationIdentity().roomDmUid
          });
          if(synced?.preservedInstanceHp&&synced.updatedCount>0)saveStatus+=" Existing tokens kept their current and maximum HP.";
        } catch (tokenSyncError) {
          console.warn(
            "Could not refresh monster-linked tokens:",
            tokenSyncError
          );
          saveStatus +=
            " Linked token refresh failed; the monster itself was still saved.";
        }
      }

      draftLifecycle.markClean();
      setStatus(saveStatus);

      return selectedMonsterId;
    } catch (error) {
      console.error(
        "Could not save monster:",
        error
      );
      setStatus(
        error.message ||
        friendlyServiceError(
          error,
          {
            service: "Firebase",
            action: "save this monster"
          }
        )
      );
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function duplicateMonster() {
    if (!canEdit()) {
      setStatus(
        "Only the room DM can duplicate monsters."
      );
      return null;
    }

    if (!selectedMonsterId) {
      setStatus(
        "Select a saved monster to duplicate."
      );
      return null;
    }

    setBusy(true);

    try {
      const monsterData =
        buildMonsterDocument(
          getSelectedMonster()
        );
      monsterData.name =
        normalizeText(
          monsterData.name,
          "Monster"
        ) + " Copy";

      const duplicatedId =
        await createMonsterDocument(
          monsterData
        );
      loadMonsterIntoForm({
        ...monsterData,
        id: duplicatedId,
        revision: loadedMonsterRevision,
        updatedAtMillis: loadedMonsterUpdatedAtMillis
      });
      draftLifecycle.markClean();
      setStatus("Monster duplicated.");
      return duplicatedId;
    } catch (error) {
      console.error(
        "Could not duplicate monster:",
        error
      );
      setStatus(
        "Monster could not be duplicated: " +
        error.message
      );
      return null;
    } finally {
      setBusy(false);
    }
  }

  function publishMonsterToWorkshop() {
    if (!selectedMonsterId) {
      setStatus("Save the monster before publishing it to the Workshop.");
      return null;
    }
    const content = getExportData();
    const request = {
      assetType: "monster",
      sourceRecordId: selectedMonsterId,
      sourceScope: `room:${getRoomCode()}`,
      name: content.name,
      description: content.notes || "",
      thumbnailUrl: content.imageUrl || "",
      tags: [content.type, content.size, content.cr ? `cr-${content.cr}` : ""].filter(Boolean),
      content
    };
    config.onPublishToWorkshop?.(request);
    return request;
  }

  function browseWorkshopMonsters() {
    config.onBrowseWorkshop?.({ assetType: "monster", tab: "browse" });
  }

  async function deleteMonster(skipConfirmation = false) {
    if (!canEdit()) {
      setStatus(
        "Only the room DM can delete monsters."
      );
      return false;
    }

    const monster = getSelectedMonster();

    if (!monster || !selectedMonsterId) {
      setStatus(
        "Select a saved monster to delete."
      );
      return false;
    }

    const confirmDelete =
      typeof config.confirmDelete === "function"
        ? config.confirmDelete
        : requestAppConfirmation;

    if (
      !skipConfirmation &&
      !await confirmDelete(
        "Delete " +
        (monster.name || "this monster") +
        "?",
        { title: "Delete monster", confirmLabel: "Delete" }
      )
    ) {
      return false;
    }

    setBusy(true);

    try {
      const validatedDocument =
        await getValidatedMonsterDocument(
          selectedMonsterId,
          "delete"
        );

      const remoteRevision = Math.max(
        0,
        Math.trunc(Number(validatedDocument.data.revision) || 0)
      );
      const revisionMatches = remoteRevision > 0 || loadedMonsterRevision > 0
        ? remoteRevision === loadedMonsterRevision
        : getRecordRevisionMillis(validatedDocument.data) === loadedMonsterUpdatedAtMillis;
      if (!revisionMatches) {
        throw new Error("This monster changed in another tab. Reload it before deleting; your current edits are still here.");
      }

      await config.deleteDoc(
        validatedDocument.ref
      );
      if (typeof config.removeLibraryIndex === "function") {
        try {
          await config.removeLibraryIndex("monster", selectedMonsterId);
        } catch (error) {
          console.warn("Could not remove the stale account library entry:", error);
        }
      }
      selectedMonsterId = null;
      loadMonsterIntoForm(
        DEFAULT_MONSTER,
        false
      );
      draftLifecycle.markClean();
      setStatus("Monster deleted.");
      return true;
    } catch (error) {
      console.error(
        "Could not delete monster:",
        error
      );
      setStatus(
        error.message ||
        friendlyServiceError(
          error,
          {
            service: "Firebase",
            action: "delete this monster"
          }
        )
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  function getExportData() {
    const selected =
      getSelectedMonster();
    const form =
      readMonsterForm();
    const roomData =
      getRoomData();

    return {
      id:
        selected
          ? selected.id
          : null,
      roomCode: getRoomCode(),
      ownerUid:
        selected?.ownerUid ||
        roomData.dmUid ||
        null,
      ownerName:
        selected?.ownerName ||
        roomData.dmName ||
        null,
      ...form,
      createdAt:
        selected
          ? timestampToJson(
              selected.createdAt
            )
          : null,
      updatedAt:
        selected
          ? timestampToJson(
              selected.updatedAt
            )
          : null
    };
  }

  async function copyMonsterJson() {
    const json =
      JSON.stringify(
        getExportData(),
        null,
        2
      );

    try {
      if (
        typeof config.writeClipboard ===
        "function"
      ) {
        await config.writeClipboard(json);
      } else {
        await navigator.clipboard.writeText(
          json
        );
      }

      setStatus("Monster JSON copied.");
      return json;
    } catch (error) {
      console.error(
        "Could not copy monster JSON:",
        error
      );
      setStatus(
        "Monster JSON could not be copied."
      );
      return null;
    }
  }

  function exportMonsterJson() {
    const exportData = getExportData();
    const json =
      JSON.stringify(
        exportData,
        null,
        2
      );
    const fileName =
      makeJsonFileName(exportData.name);

    if (
      typeof config.downloadJson ===
      "function"
    ) {
      config.downloadJson(
        fileName,
        json
      );
    } else {
      const blob =
        new Blob(
          [json],
          {
            type: "application/json"
          }
        );
      const objectUrl =
        URL.createObjectURL(blob);
      const link =
        document.createElement("a");
      link.href = objectUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    }

    setStatus("Monster JSON exported.");

    return {
      fileName,
      json
    };
  }

  function importMonsterData(rawData) {
    if (!canEdit()) {
      setStatus(
        "Only the room DM can import monsters."
      );
      return null;
    }

    const imported =
      rawData &&
      rawData.monster
        ? rawData.monster
        : rawData;

    if (
      !imported ||
      typeof imported !== "object" ||
      Array.isArray(imported)
    ) {
      throw new Error(
        "The JSON file does not contain a monster object."
      );
    }

    selectedMonsterId = null;
    const normalized =
      loadMonsterIntoForm(
        {
          ...imported,
          id: null
        },
        false
      );
    setStatus(
      "Monster JSON imported. Save to create a new monster."
    );
    return normalized;
  }

  async function importMonsterJson(event) {
    const file =
      event.target.files &&
      event.target.files[0];

    if (!file) return null;

    if (!await draftLifecycle.confirmReplacement("import this monster JSON")) {
      event.target.value = "";
      return null;
    }

    try {
      const parsed =
        JSON.parse(
          await file.text()
        );
      return importMonsterData(parsed);
    } catch (error) {
      console.error(
        "Could not import monster JSON:",
        error
      );
      setStatus(
        "Monster JSON could not be imported: " +
        error.message
      );
      return null;
    } finally {
      event.target.value = "";
    }
  }

  async function createMonsterToken() {
    if (!canEdit()) {
      setStatus(
        "Only the room DM can create monster tokens."
      );
      return null;
    }

    if (!selectedMonsterId) {
      setStatus(
        "Save the monster before creating its token."
      );
      return null;
    }

    if (
      typeof config.createMonsterLinkedToken !==
      "function"
    ) {
      setStatus(
        "The monster token system is not connected."
      );
      return null;
    }

    setBusy(true);

    try {
      const monster = {
        ...buildMonsterDocument(
          getSelectedMonster()
        ),
        id: selectedMonsterId
      };
      const token =
        await config.createMonsterLinkedToken(
          monster
        );
      setStatus(
        monster.name +
        " token created on the active map."
      );
      return token;
    } catch (error) {
      console.error(
        "Could not create monster token:",
        error
      );
      setStatus(
        "Monster token could not be created: " +
        error.message
      );
      return null;
    } finally {
      setBusy(false);
    }
  }

  function renderMonsterList() {
    if (!elements.library) {
      return;
    }

    elements.library.innerHTML = "";

    if (monsters.length === 0) {
      elements.library.textContent =
        "No saved monsters yet.";
      return;
    }

    monsters.forEach(function (monster) {
      const button =
        document.createElement("button");
      button.type = "button";
      button.className =
        "monster-library-item";
      button.classList.toggle(
        "is-selected",
        monster.id === selectedMonsterId
      );
      button.setAttribute(
        "aria-pressed",
        monster.id === selectedMonsterId
          ? "true"
          : "false"
      );

      const name =
        document.createElement("span");
      name.className =
        "monster-library-name";
      name.textContent =
        monster.name ||
        "Unnamed Monster";

      const meta =
        document.createElement("span");
      meta.className =
        "monster-library-meta";
      meta.textContent =
        (monster.size || "Medium") +
        " " +
        (monster.type || "Monster") +
        " / CR " +
        (monster.cr || "0");

      button.appendChild(name);
      button.appendChild(meta);
      button.addEventListener(
        "click",
        async function () {
          if (!await draftLifecycle.confirmReplacement("open the selected monster")) {
            return;
          }
          loadMonsterIntoForm(
            monster,
            true
          );
          draftLifecycle.markClean();
          setStatus(
            canEdit()
              ? "Loaded " +
                (monster.name || "monster") +
                "."
              : "Viewing " +
                (monster.name || "monster") +
                "."
          );
        }
      );
      elements.library.appendChild(button);
    });
  }

  function subscribeToRoomMonsters() {
    const roomCode = getRoomCode();

    if (
      roomCode &&
      realtimeListeners.has(
        "monsters",
        roomCode
      )
    ) {
      listeningRoomCode = roomCode;
      return false;
    }

    realtimeListeners.stop("monsters");

    listeningRoomCode = roomCode;
    monsters = [];
    renderMonsterList();

    if (!roomCode) {
      setStatus(
        "Open a room before using Monster Creator."
      );
      syncPermissionState();
      return;
    }

    setStatus("Loading saved monsters...");
    realtimeListeners.connect(
      "monsters",
      roomCode,
      ({ fail, isCurrent }) => {
        return config.onSnapshot(
          config.collection(
            config.db,
            "rooms",
            roomCode,
            "monsters"
          ),
        function (snapshot) {
          if (
            !isCurrent() ||
            getRoomCode() !== roomCode
          ) {
            return;
          }

          monsters =
            snapshot.docs.map(function (
              monsterDoc
            ) {
              return normalizeMonsterRecord({
                ...monsterDoc.data(),
                id: monsterDoc.id
              });
            });

          monsters.sort(function (
            left,
            right
          ) {
            const nameCompare =
              normalizeText(
                left.name
              ).localeCompare(
                normalizeText(
                  right.name
                )
              );

            if (nameCompare !== 0) {
              return nameCompare;
            }

            return (
              timestampToMillis(
                right.updatedAt
              ) -
              timestampToMillis(
                left.updatedAt
              )
            );
          });

          if (
            selectedMonsterId &&
            !monsters.some(function (
              monster
            ) {
              return (
                monster.id ===
                selectedMonsterId
              );
            })
          ) {
            selectedMonsterId = null;
            loadedMonsterRevision = 0;
            loadedMonsterUpdatedAtMillis = 0;
            remoteMonsterChanged = false;
          }

          const currentRemote = monsters.find((monster) => monster.id === selectedMonsterId);
          if (currentRemote && (
            (Number(currentRemote.revision) || 0) !== loadedMonsterRevision ||
            (
              loadedMonsterRevision === 0 &&
              getRecordRevisionMillis(currentRemote) !== loadedMonsterUpdatedAtMillis
            )
          )) {
            remoteMonsterChanged = true;
          }

          renderMonsterList();
          syncPermissionState();
          setStatus(
            remoteMonsterChanged
              ? "This monster changed in another tab. Reload it from the library before saving; your current edits are still here."
              : canEdit()
              ? "Monster Creator ready."
              : "Viewing saved monsters. Only the room DM can edit."
          );
        },
        function (error) {
          if (!isCurrent()) {
            return;
          }

          fail(error);

          console.error(
            "Could not load saved monsters:",
            error
          );
          setStatus(
            "Saved monsters could not be loaded: " +
            error.message
          );
        }
        );
      }
    );

    return true;
  }

  function cleanupListeners() {
    realtimeListeners.stop("monsters");
    listeningRoomCode = null;
  }

  async function backToBattleMap() {
    if (!await draftLifecycle.confirmReplacement("return to the battle map", { restoreBaseline: true })) {
      return;
    }
    if (
      typeof config.onBack ===
      "function"
    ) {
      config.onBack();
      return;
    }

    const battleUrl =
      new URL(window.location.href);
    battleUrl.searchParams.set(
      "view",
      "battle"
    );
    window.location.assign(
      battleUrl.toString()
    );
  }

  const draftLifecycle = createCreatorDraftLifecycle({
    root: elements.screen,
    creatorId: "monster",
    getUserId: () => config.getCurrentUserUid?.() || "",
    getDraft: () => ({
      ...readMonsterForm(),
      id: selectedMonsterId,
      revision: loadedMonsterRevision,
      updatedAtMillis: loadedMonsterUpdatedAtMillis
    }),
    applyDraft: (draft) => loadMonsterIntoForm(draft, Boolean(draft?.id)),
    requestConfirmation: requestAppConfirmation,
    onStatus: setStatus
  });

  addDomListener(
    elements.newButton,
    "click",
    newMonster
  );
  addDomListener(
    elements.saveButton,
    "click",
    saveMonster
  );
  addDomListener(
    elements.duplicateButton,
    "click",
    duplicateMonster
  );
  addDomListener(
    elements.deleteButton,
    "click",
    deleteMonster
  );
  addDomListener(
    elements.tokenButton,
    "click",
    createMonsterToken
  );
  addDomListener(
    elements.copyButton,
    "click",
    copyMonsterJson
  );
  addDomListener(
    elements.exportButton,
    "click",
    exportMonsterJson
  );
  addDomListener(
    elements.importInput,
    "change",
    importMonsterJson
  );
  addDomListener(
    elements.backButton,
    "click",
    backToBattleMap
  );
  addDomListener(
    elements.publishButton,
    "click",
    publishMonsterToWorkshop
  );
  addDomListener(
    elements.browseWorkshopButton,
    "click",
    browseWorkshopMonsters
  );
  [
    elements.name, elements.size, elements.type, elements.alignment,
    elements.imageUrl, elements.ac, elements.hp, elements.speed, elements.cr,
    elements.str, elements.dex, elements.con, elements.int, elements.wis, elements.cha,
    elements.senses, elements.savingThrows, elements.skills,
    elements.damageImmunities, elements.damageResistances,
    elements.damageVulnerabilities, elements.conditionImmunities, elements.notes
  ].filter(Boolean).forEach((control) => {
    addDomListener(control, "input", renderMonsterPreview);
    addDomListener(control, "change", renderMonsterPreview);
  });
  NAMED_ENTRY_FIELDS.forEach((field) => {
    addDomListener(elements[field], "input", () => {
      renderMonsterActionAnimations();
      renderMonsterPreview();
    });
  });
  addDomListener(
    elements.animationActionSelect,
    "change",
    renderMonsterActionAnimations
  );
  addDomListener(
    elements.configureActionAnimationButton,
    "click",
    configureMonsterActionAnimation
  );
  addDomListener(
    elements.useActionOnMapButton,
    "click",
    useMonsterActionOnMap
  );

  if (canEdit()) {
    selectedMonsterId = null;
    loadMonsterIntoForm(
      DEFAULT_MONSTER,
      false
    );
    setStatus("New monster ready.");
  } else {
    loadMonsterIntoForm(
      DEFAULT_MONSTER,
      false
    );
  }

  draftLifecycle.markClean();
  draftLifecycle.recover();

  subscribeToRoomMonsters();

  return {
    destroy: function () {
      cleanupListeners();
      draftLifecycle.destroy();
      entryEditor?.destroy();
      spellcastingEditor?.destroy();
      bossTools?.destroy();
      removeDomListeners.forEach(
        function (removeListener) {
          removeListener();
        }
      );
    },
    refresh: function () {
      if (
        listeningRoomCode !==
          getRoomCode() ||
        !realtimeListeners.has(
          "monsters",
          getRoomCode()
        )
      ) {
        subscribeToRoomMonsters();
      } else {
        syncPermissionState();
        renderMonsterList();
      }
    },
    newMonster,
    saveMonster,
    duplicateMonster,
    publishMonsterToWorkshop,
    browseWorkshopMonsters,
    deleteMonster,
    confirmNavigation: function () {
      return draftLifecycle.confirmReplacement("navigate away", { restoreBaseline: true });
    },
    createMonsterToken,
    configureMonsterActionAnimation,
    useMonsterActionOnMap,
    copyMonsterJson,
    exportMonsterJson,
    importMonsterData,
    cleanupListeners,
    getListenerSnapshot: function () {
      return realtimeListeners.getSnapshot();
    },
    getExportData,
    loadMonsterIntoForm,
    readMonsterForm,
    getState: function () {
      return {
        selectedMonsterId,
        monsters:
          monsters.map(function (monster) {
            return {
              ...monster
            };
          }),
        canEdit: canEdit(),
        isBusy
      };
    }
  };
}
