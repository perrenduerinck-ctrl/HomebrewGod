import { previewSpellSourceRepair, previewSpellSourceRestore, applySpellRepairPreview } from "../spellRecovery.js";
import { getSpellbookProgress, chooseSpellbookAcquisition, normalizeSpellbookAcquisitions } from "../spellbookProgression.js";
import { renderClassSpellChoices, getSpellChoiceActions } from "../spellSelectionSummary.js";
import {
  createCreatorSpellPickerState,
  setCreatorSpellLevelOpen,
  CREATOR_SPELL_BATCH_SIZE,
  CREATOR_SPELL_SEARCH_DEBOUNCE_MS
} from "../spellPicker.js";
import {
  evaluateSpellChoices
} from "../spellChoices.js?v=spell-system-20261120";
import {
  SPELL_SOURCE_MODEL_VERSION
} from "../spellSources.js?v=spell-system-20261120";
import {
  CREATOR_CATALOG_BATCH_SIZE
} from "../catalogPagination.js";
import { replaceAnimationReferences, normalizeSpellAnimationReference, normalizeSpellAnimations, assertPersistentAnimationReferences } from "../../vfx/animationReferences.js";
import { renderSpellAnimationSection } from "../../vfx/spellAnimationSection.js";

const FEAT_CATALOG_SEARCH_DEBOUNCE_MS = 250;

const SPELLS_STEP_ACTIONS = Object.freeze([
  "preview-spell-source-repair", "preview-restore-spell-source", "confirm-spell-source-repair", "cancel-spell-source-repair", "acknowledge-spell-source-notices", "confirm-spellbook-history",
  "edit-spell-animations",
  "edit-builtin-spell-animations",
  "preview-spell-animations",
  "spell-animation-stage",
  "edit-custom-spell",
  "cancel-custom-spell-edit",
  "calculate-spellcasting-values",
  "add-custom-spell",
  "toggle-spell-known",
  "toggle-spell-prepared",
  "toggle-spell-arcanum",
  "remove-custom-spell",
  "toggle-spell-level",
  "show-more-default-spells",
  "toggle-default-spell-details",
  "add-custom-feature",
  "toggle-default-feat",
  "show-more-default-feats",
  "remove-custom-feature"
]);

export function createSpellsStep(
  dependencies = {}
) {
  const {
    beginnerNote,
    cleanString,
    escapeHtml,
    getCreatorState,
    renderCreatorView,
    safeDisplayString,
    safeNumber,
    setStatus,
    wizardField,
    wizardSelect
  } = dependencies.sharedServices || dependencies;
  const {
    ABILITY_DEFINITIONS,
    C,
    addSection16CustomFeature,
    addSection16CustomSpell,
    markDraftChanged,
    getAnimationLibrary,
    calculateSection16SpellcastingValues,
    formatSection16ProgressionLabel,
    getSection13AbilityName,
    getSection16CustomFeatures,
    getSection16FeatPickerPage,
    getSection16SelectedFeats,
    getCanonicalSpellSources,
    getPerClassSpellSelectionSummary,
    getSection16SpellById,
    getSelectedClassTemplate,
    getSpellSelectionLimits,
    getSpellcastingClassOptions,
    getSpellcastingSummary,
    isCharacterNonSpellcaster,
    migrateSection16LegacySpellSelections,
    refreshSection16SpellPicker:
      refreshSpellPickerView,
    removeSection16CustomFeature,
    removeSection16CustomSpell,
    renderSection16BeginnerGuide,
    renderSection16CustomSpells,
    renderSection16DefaultSpellViewer,
    renderSection16FeatureCards,
    renderSection16InnateSpells,
    renderSection16MagicalSecrets,
    renderSection16SpellSlots,
    renderSection17SpellcastingSummary,
    syncSection16ClassSourceMetadata,
    toggleSection16Feat,
    toggleSection16MysticArcanum,
    toggleSection16SpellKnown,
    toggleSection16SpellPrepared,
  } = dependencies;

  const section16SelectedSpellSourceIds =
    new Map();
  let repairPreview = null;
  const openWorkspaceSections = new Set();
  const openClassSummarySections = new Set();
  let draftAnimations = {}, animationDraftOwner = null, editingSpellId = null, spellFormDraft = null;
  let animationLibrary = getAnimationLibrary?.() || null;
  const formFields = { ccNewSpellKnown: "startKnown", ccNewSpellPrepared: "startPrepared", ccNewSpellName: "name", ccNewSpellLevel: "level", ccNewSpellClassId: "spellcastingSourceId", ccNewSpellSchool: "school", ccNewSpellCastingTime: "castingTime", ccNewSpellRange: "range", ccNewSpellDuration: "duration", ccNewSpellComponents: "components", ccNewSpellDescription: "description", ccNewSpellRitual: "ritual", ccNewSpellConcentration: "concentration", ccNewSpellManualOverride: "manualOverride" };
  function captureSpellForm(target) {
    if (!target?.id || !formFields[target.id]) return false;
    spellFormDraft ||= {};
    spellFormDraft[formFields[target.id]] = target.type === "checkbox" ? target.checked : target.value;
    return true;
  }
  function refreshDraftAnimationSection() {
    const section = document.querySelector('[data-cc-animation-section=""]');
    if (section) section.outerHTML = renderSpellAnimationSection({ animations: draftAnimations, library: animationLibrary });
  }
  function trackAnimationDependencies() {
    if (!animationLibrary) return;
    const owner = getCreatorState().draft;
    for (const spell of owner.magic?.customSpells || []) animationLibrary.trackReferences(`custom-spell:${spell.id}`, {
      name: spell.name, get: () => getCreatorState().draft === owner ? owner.magic.customSpells.find(s => s.id === spell.id) : null,
      replace(oldId, newId) {
        const current = owner.magic.customSpells.find(s => s.id === spell.id); if (!current) return;
        replaceAnimationReferences(current, oldId, newId);
        markDraftChanged?.();
      }
    });
  }
  const section16SpellPickerState =
    createCreatorSpellPickerState();
  const section16FeatPickerState = {
    query: "",
    visibleLimit: CREATOR_CATALOG_BATCH_SIZE,
    pinnedFeatId: "",
    searchTimerId: null
  };

  function normalizeStepData(character) {
    migrateSection16LegacySpellSelections();
    syncSection16ClassSourceMetadata();
    return character;
  }

  function customSpellActions(sourceId, level) {
    const entries = getSpellcastingClassOptions(getCreatorState().draft);
    const entry = entries.find((entry) => (entry.classEntryId || entry.classId) === sourceId) || (entries.length === 1 ? entries[0] : null);
    return getSpellChoiceActions(entry?.spellPreparation || "known", level, entry?.cantripsKnown);
  }
  function refreshCustomSpellActions() {
    const known = document.getElementById("ccNewSpellKnown");
    const prepared = document.getElementById("ccNewSpellPrepared");
    if (!known || !prepared) return;
    const rules = customSpellActions(document.getElementById("ccNewSpellClassId")?.value, document.getElementById("ccNewSpellLevel")?.value);
    known.disabled = Boolean(editingSpellId) || !rules.canLearn;
    prepared.disabled = Boolean(editingSpellId) || !rules.canPrepare;
    if (!rules.canLearn) known.checked = false;
    if (!rules.canPrepare) prepared.checked = false;
    known.parentElement.querySelector("span").textContent = rules.canLearn ? rules.learnLabel : rules.noLearningLabel;
    prepared.parentElement.querySelector("span").textContent = rules.canPrepare ? "Prepare after adding" : "No separate preparation step";
    spellFormDraft ||= {};
    spellFormDraft.startKnown = known.checked;
    spellFormDraft.startPrepared = prepared.checked;
  }

  function renderSpellSourceRecovery() {
    const draft = getCreatorState().draft;
    const notices = [...new Set([...(draft.builder?.validation?.classChangeReviewWarnings || []),...(draft.builder?.validation?.unresolvedSpellSourceWarnings || [])])];
    const archive = draft.builder?.archivedClassSpellSources || [];
    if (!notices.length && !archive.length && !repairPreview) return "";
    const entries = getSpellcastingClassOptions(draft);
    return `<details data-cc-spell-source-recovery ${repairPreview ? "open" : ""}><summary>Spell-source review and recovery (${archive.length} archived sources)</summary>
      <p>Archived sources are kept separately from active spells. Preview a repair or restoration before applying it. Saving a draft remains available.</p>
      <ul>${notices.map((notice)=>`<li>${escapeHtml(notice)}</li>`).join("")}</ul>
      ${draft.builder?.validation?.unresolvedSpellSourceWarnings?.length ? '<button type="button" data-cc-action="preview-spell-source-repair">Preview archiving unresolved sources</button>' : ""}
      ${notices.length ? '<button type="button" data-cc-action="acknowledge-spell-source-notices">Acknowledge class-change notices</button>' : ""}
      ${archive.map((source,index)=>`<section data-cc-archive-row><h4>${escapeHtml(source.sourceName || source.className || source.classId || "Unassigned spell source")}</h4><p>Reason: ${escapeHtml(source.archivedReason || "class changed")}.</p><p>Spells: ${[...new Set([...(source.selectedSpellIds||[]),...(source.fixedSpellIds||[]),...(source.knownSpellIds||[]),...(source.spellbookSpellIds||[]),...(source.preparedSpellIds||[])])].map((id)=>escapeHtml(getSection16SpellById(id)?.name || id)).join(", ") || "No spell selections recorded"}</p><label>Restore to current class<select data-cc-restore-target><option value="">Choose a class to review</option>${entries.map((entry)=>`<option value="${escapeHtml(entry.classEntryId || entry.classId)}">${escapeHtml(entry.className || entry.classId)}${entry.subclassName ? " — "+escapeHtml(entry.subclassName):""}</option>`).join("")}</select></label><button type="button" data-cc-action="preview-restore-spell-source" data-archive-index="${index}">Preview restoration</button></section>`).join("")}
      ${repairPreview ? `<section data-cc-spell-repair-preview><h4>${escapeHtml(repairPreview.description)}</h4><p>This preview has not changed the character.</p><p>Selections deactivated: ${repairPreview.removedSpellIds.map((id)=>escapeHtml(getSection16SpellById(id)?.name || id)).join(", ") || "None"}.</p><ul>${repairPreview.errors.map((error)=>`<li>${escapeHtml(error)}</li>`).join("")}</ul><button type="button" data-cc-action="confirm-spell-source-repair" ${repairPreview.allowed ? "" : "disabled"}>Apply reviewed spell-source changes</button><button type="button" data-cc-action="cancel-spell-source-repair">Cancel preview</button></section>` : ""}
    </details>`;
  }

  function handleSpellSourceRecovery(action, button) {
    if (!["preview-spell-source-repair","preview-restore-spell-source","confirm-spell-source-repair","cancel-spell-source-repair","acknowledge-spell-source-notices","confirm-spellbook-history"].includes(action)) return false;
    const draft = getCreatorState().draft;
    try {
      if (action === "confirm-spellbook-history") {
        const source = draft.magic.classSources?.[button.dataset.classEntryId];
        const entry = getSpellcastingClassOptions(draft).find((entry)=>(entry.classEntryId || entry.classId)===button.dataset.classEntryId);
        if (!source || !entry) throw new Error("That Wizard source is no longer active.");
        const progress = getSpellbookProgress({...source,classId:entry.classId,classLevel:entry.level},(id)=>getSection16SpellById(id));
        source.spellbookAcquisitions={...normalizeSpellbookAcquisitions(source.spellbookAcquisitions),...progress.proposals};
        markDraftChanged(); setStatus("Proposed spellbook acquisition history applied. Review remaining free choices above.");
      } else if (action === "acknowledge-spell-source-notices") {
        draft.builder.validation.classChangeReviewWarnings=[]; markDraftChanged();
      } else if (action === "cancel-spell-source-repair") repairPreview=null;
      else if (action === "confirm-spell-source-repair") {
        Object.assign(draft,applySpellRepairPreview(draft,repairPreview)); repairPreview=null; markDraftChanged(); setStatus("Reviewed spell-source changes applied to this draft. Save the character to keep them.");
      } else {
        repairPreview = action === "preview-spell-source-repair" ? previewSpellSourceRepair(draft) : previewSpellSourceRestore(draft, Number(button.dataset.archiveIndex), button.closest("[data-cc-archive-row]")?.querySelector("[data-cc-restore-target]")?.value);
        const beforeErrors=validateStep(draft).blockingErrors;
        const newErrors=validateStep(repairPreview.after).blockingErrors.filter((error)=>!beforeErrors.includes(error));
        repairPreview.errors.push(...newErrors); repairPreview.allowed &&= newErrors.length===0;
      }
    } catch(error) { setStatus(error.message); }
    renderCreatorView(); return true;
  }

  function renderStep() {
    const creatorState = getCreatorState();
    if (animationDraftOwner === creatorState.draft && typeof document !== "undefined") {
      document.querySelectorAll("[data-cc-class-spell-choices] [data-cc-spell-summary-section]").forEach(section => {
        const key = section.closest("[data-cc-class-spell-choices]").dataset.ccClassSpellChoices + ":" + section.dataset.ccSpellSummarySection;
        if(section.open) openClassSummarySections.add(key); else openClassSummarySections.delete(key);
      });
      document.querySelectorAll(".hg-spell-workspace-section[id]").forEach(section => {
        if (section.open) openWorkspaceSections.add(section.id); else openWorkspaceSections.delete(section.id);
      });
    }
    if (animationDraftOwner !== creatorState.draft) { openWorkspaceSections.clear(); openClassSummarySections.clear(); repairPreview = null; draftAnimations = {}; editingSpellId = null; spellFormDraft = null; animationDraftOwner = creatorState.draft; }
    animationLibrary ||= getAnimationLibrary?.() || null;
    trackAnimationDependencies();
    const formValue = (property, fallback = "") => spellFormDraft?.[property] ?? fallback;
    const customActions = customSpellActions(formValue("spellcastingSourceId", ""), formValue("level", 0));
    const magic =
      creatorState.draft.magic;

    migrateSection16LegacySpellSelections();
    syncSection16ClassSourceMetadata();

    const selectedClass =
      getSelectedClassTemplate();

    const classSpellcastingAbility =
      selectedClass?.source !== "custom"
        ? cleanString(
            selectedClass?.spellcastingAbility
          )
        : "";

    const spellcastingAbilityLocked =
      Boolean(classSpellcastingAbility);

    const abilityChoices = [
      {
        value: "",
        label: "No Spellcasting Ability"
      },

      ...ABILITY_DEFINITIONS.map(
        (ability) => {
          return {
            value: ability.id,
            label: ability.name
          };
        }
      )
    ];

    const levelChoices = [
      {
        value: 0,
        label: "Cantrip"
      },

      ...Array.from(
        { length: 9 },
        (_, index) => {
          return {
            value: index + 1,
            label:
              `Level ${index + 1}`
          };
        }
      )
    ];

    const schoolChoices = [
      "Abjuration",
      "Conjuration",
      "Divination",
      "Enchantment",
      "Evocation",
      "Illusion",
      "Necromancy",
      "Transmutation",
      "Other"
    ].map((school) => {
      return {
        value: school,
        label: school
      };
    });

    const spellClassChoices = [
      {
        value: "",
        label: "Choose class source"
      },

      ...getSpellcastingClassOptions(
        creatorState.draft
      ).map((entry) => {
        return {
          value:
            entry.classEntryId ||
            entry.classId,
          label:
            `${
              entry.className ||
              entry.classId ||
              "Class"
            } ${entry.level || ""}`.trim()
        };
      })
    ];

    const spellLimits =
      getSpellSelectionLimits(
        creatorState.draft
      );

    const preparedCount =
      spellLimits.preparedCount;

    const nonSpellcaster =
      isCharacterNonSpellcaster(
        creatorState.draft
      );

    const spellcastingSummary =
      getSpellcastingSummary(
        creatorState.draft
      );

    const primarySpellcaster =
      spellcastingSummary.classes.find(
        (entry) => {
          return (
            entry.progressionType !== "none" ||
            Boolean(entry.spellcastingAbility)
          );
        }
      );

    const multiclassSpellcasting =
      spellcastingSummary.classes.length > 1;

    const displayedSpellcastingAbility =
      primarySpellcaster
        ?.spellcastingAbility ||
      classSpellcastingAbility ||
      magic.spellcastingAbility;

    const displayedSpellSaveDc =
      primarySpellcaster?.spellSaveDc ??
      magic.spellSaveDc;

    const displayedSpellAttackBonus =
      primarySpellcaster
        ?.spellAttackBonus ??
      magic.spellAttackBonus;

    const displayedPactMagic =
      primarySpellcaster?.pactMagic ||
      magic.pactMagic;
    const featPage =
      getSection16FeatPickerPage({
        query: section16FeatPickerState.query,
        visibleLimit:
          section16FeatPickerState.visibleLimit,
        pinnedIds:
          section16FeatPickerState.pinnedFeatId
            ? [
                section16FeatPickerState
                  .pinnedFeatId
              ]
            : []
      });

    const spellValidation = validateStep(creatorState.draft);
    const needsFeatureChoices = spellValidation.remainingChoices.some(choice => ["feat", "custom-feature"].includes(choice.sourceType));

    return `
      <p class="small">Choose spells for each class below. Custom spells, feats, and other features have their own sections.</p>

      <details class="hg-spell-workspace-section" id="ccSpellHelp" ${openWorkspaceSections.has("ccSpellHelp") ? "open" : ""}><summary>How spell choices work</summary>${renderSection16BeginnerGuide()}</details>
      <p data-cc-spell-readiness role="status" aria-live="polite">${spellValidation.isReady ? "Ready to play: spell choices are complete." : spellValidation.validDraft ? "Valid draft · spell choices remaining." : "Draft needs spell-rule corrections. Saving a draft is still available."}</p>
      <section aria-label="Spell choices by class" data-cc-class-spell-choice-summary>
        ${renderClassSpellChoices(getPerClassSpellSelectionSummary(creatorState.draft), (id) => getSection16SpellById(id), escapeHtml, openClassSummarySections)}
      </section>
      ${renderSpellSourceRecovery()}

      ${spellcastingSummary.castingBlocked
        ? `
          <div class="hg-character-warning">
            <b>Spellcasting unavailable:</b>
            ${escapeHtml(
              spellcastingSummary.castingBlockReasons.join(", ") ||
              "A class-feature restriction is active"
            )}.
            End the active state before casting or concentrating on a spell.
          </div>
        `
        : ""}

      ${renderSection16MagicalSecrets()}

      <h3>Choose spells</h3>

      <p class="small">
        Learn class spells, prepare them, or add Wizard spells to a
        spellbook. Choices are saved to the class that owns them and
        are limited by that class's current spell level.
      </p>

      ${renderSection16DefaultSpellViewer(
        section16SpellPickerState,
        section16SelectedSpellSourceIds
      )}


      <details class="hg-spell-workspace-section" id="ccSpellSettings" ${openWorkspaceSections.has("ccSpellSettings") ? "open" : ""}><summary>Spellcasting numbers and settings</summary>
      <div class="hg-character-current-choice">
        <b>Spellcasting Ability:</b>

        ${escapeHtml(
          displayedSpellcastingAbility
            ? getSection13AbilityName(
                displayedSpellcastingAbility
              )
            : "None"
        )}

        <br>

        <b>Known Spells:</b>

        ${spellLimits.knownLeveledCount}

        ${
          spellLimits.spellsKnownLimit === null
            ? ""
            : ` / ${spellLimits.spellsKnownLimit} leveled`
        }

        ${
          spellLimits.mysticArcanumCount
            ? `
              <br>
              <b>Mystic Arcanum:</b>
              ${spellLimits.mysticArcanumCount}
              (separate from spells known)
            `
            : ""
        }

        <br>

        <b>Known Cantrips:</b>

        ${spellLimits.knownCantripCount}

        ${
          spellLimits.cantripsKnownLimit === null
            ? ""
            : ` / ${spellLimits.cantripsKnownLimit}`
        }

        <br>

        <b>Prepared Spells:</b>

        ${preparedCount}

        ${
          spellLimits.preparedLimit === null
            ? ""
            : ` / ${spellLimits.preparedLimit}`
        }

        ${
          spellLimits.alwaysPreparedCount
            ? `
              <br>
              <b>Always Prepared:</b>
              ${spellLimits.alwaysPreparedCount}
              (does not count against the prepared limit)
            `
            : ""
        }

        <br>

        <b>Maximum Spell Level:</b>

        ${
          spellLimits.maxSpellLevel === null
            ? "None"
            : spellLimits.maxSpellLevel
        }

        <br>

        <b>Spell Save DC:</b>

        ${
          displayedSpellSaveDc === null ||
          displayedSpellSaveDc === undefined
            ? "Not calculated"
            : safeNumber(
                displayedSpellSaveDc,
                0
              )
        }

        <br>

        <b>Spell Attack Bonus:</b>

        ${
          displayedSpellAttackBonus === null ||
          displayedSpellAttackBonus === undefined
            ? "Not calculated"
            : `${
                safeNumber(
                  displayedSpellAttackBonus,
                  0
                ) >= 0
                  ? "+"
                  : ""
              }${safeNumber(
                displayedSpellAttackBonus,
                0
              )}`
        }

        <br>

        <b>Progression:</b>

        ${escapeHtml(
          formatSection16ProgressionLabel(
            primarySpellcaster
              ?.progressionType ||
            magic.spellcastingProgression
          )
        )}

        ${
          displayedPactMagic?.slots
            ? `
              <br>

              <b>Pact Magic:</b>

              ${safeNumber(
                displayedPactMagic.slots,
                0
              )} slot(s), level ${safeNumber(
                displayedPactMagic.slotLevel,
                0
              )}
            `
            : ""
        }
      </div>

      <div class="hg-character-choice-grid" data-cc-spell-source-summary="true">
        ${renderSection17SpellcastingSummary()}
      </div>

      ${
        nonSpellcaster
          ? `
            <div class="hg-character-placeholder">
              This character is not a spellcaster. No spell selections are required.
            </div>
          `
          : ""
      }

      <h3>
        ${
          multiclassSpellcasting
            ? "Casting settings"
            : "Spellcasting"
        }
      </h3>

      ${
        multiclassSpellcasting
          ? `
            <p class="small">
              Each class uses its own casting ability and preparation allowance.
              The class summaries show the choices for each class.
            </p>
          `
          : ""
      }

      <div class="hg-character-field-grid three">
        ${wizardSelect(
          "Spellcasting Ability",
          "ccSpellcastingAbility",

          classSpellcastingAbility ||
          magic.spellcastingAbility ||
          "",

          abilityChoices,

          {
            path:
              "magic.spellcastingAbility",

            extra:
              spellcastingAbilityLocked ||
              multiclassSpellcasting
                ? "disabled"
                : ""
          }
        )}

        ${wizardField(
          "Spell Save DC",
          "ccSpellSaveDc",

          magic.spellSaveDc === null ||
          magic.spellSaveDc === undefined
            ? ""
            : magic.spellSaveDc,

          {
            type: "number",
            path: "magic.spellSaveDc",
            valueType: "number",

            extra:
              `min="0" step="1"${
                multiclassSpellcasting
                  ? " disabled"
                  : ""
              }`
          }
        )}

        ${wizardField(
          "Spell Attack Bonus",
          "ccSpellAttackBonus",

          magic.spellAttackBonus === null ||
          magic.spellAttackBonus === undefined
            ? ""
            : magic.spellAttackBonus,

          {
            type: "number",
            path:
              "magic.spellAttackBonus",

            valueType: "number",

            extra:
              `step="1"${
                multiclassSpellcasting
                  ? " disabled"
                  : ""
              }`
          }
        )}
      </div>

      <div class="hg-character-inline-actions">
        <button
          type="button"
          data-cc-action="calculate-spellcasting-values"
        >
          Calculate Spell Values
        </button>
      </div>

      <h3>Spell Slots</h3>

      <div class="hg-character-field-grid three">
        ${renderSection16SpellSlots()}
      </div>

      </details>
      ${Array.isArray(magic.innateSpells) && magic.innateSpells.length ? `<details class="hg-spell-workspace-section" id="ccSpeciesSpellsSection"><summary>Species spells (${magic.innateSpells.length})</summary><div class="hg-character-choice-grid">${renderSection16InnateSpells()}</div></details>` : ""}

      <details class="hg-spell-workspace-section" id="ccCustomSpellsSection" ${editingSpellId || openWorkspaceSections.has("ccCustomSpellsSection") ? "open" : ""}><summary>Custom spells (${Array.isArray(magic.customSpells) ? magic.customSpells.length : 0})</summary>
      <h3>Custom Spells</h3>

      <div class="hg-character-choice-grid">
        ${renderSection16CustomSpells()}
      </div>

      <div
        class="hg-character-field-grid three"
        style="margin-top: 12px;"
      >
        <h4 class="hg-character-wide-field">${editingSpellId ? "Edit Custom Spell" : "Create Custom Spell"}</h4>
        ${wizardField(
          "Spell Name",
          "ccNewSpellName",
          formValue("name"),
          {
            placeholder:
              "Crimson Fireball"
          }
        )}

        ${wizardSelect(
          "Spell Level",
          "ccNewSpellLevel",
          formValue("level", 0),
          levelChoices
        )}

        ${wizardSelect(
          "Class Source",
          "ccNewSpellClassId",
          formValue("spellcastingSourceId", spellClassChoices.length === 2
            ? spellClassChoices[1].value
            : ""),
          spellClassChoices,
          { extra: editingSpellId ? "disabled" : "" }
        )}

        ${wizardSelect(
          "School",
          "ccNewSpellSchool",
          formValue("school", "Evocation"),
          schoolChoices
        )}

        ${wizardField(
          "Casting Time",
          "ccNewSpellCastingTime",
          formValue("castingTime", "1 action"),
          {
            placeholder:
              "1 action"
          }
        )}

        ${wizardField(
          "Range",
          "ccNewSpellRange",
          formValue("range", "Self"),
          {
            placeholder:
              "60 feet"
          }
        )}

        ${wizardField(
          "Duration",
          "ccNewSpellDuration",
          formValue("duration", "Instantaneous"),
          {
            placeholder:
              "1 minute"
          }
        )}

        ${wizardField(
          "Components",
          "ccNewSpellComponents",
          formValue("components"),
          {
            placeholder:
              "V, S, M"
          }
        )}

        ${wizardField(
          "Spell Description",
          "ccNewSpellDescription",
          formValue("description"),
          {
            type: "textarea",

            placeholder:
              "Describe the spell's effect, damage, saves, and scaling...",

            wide: true
          }
        )}
      </div>

      ${renderSpellAnimationSection({ animations: draftAnimations, library: animationLibrary })}

      <div class="hg-character-inline-actions">
        <label>
          <input
            id="ccNewSpellRitual"
            type="checkbox"
            ${formValue("ritual", false) ? "checked" : ""}
          >

          Ritual
        </label>

        <label>
          <input
            id="ccNewSpellConcentration"
            type="checkbox"
            ${formValue("concentration", false) ? "checked" : ""}
          >

          Concentration
        </label>

        <label>
          <input
            id="ccNewSpellKnown"
            type="checkbox"
            ${customActions.canLearn && formValue("startKnown", true) ? "checked" : ""}
            ${editingSpellId || !customActions.canLearn ? "disabled" : ""}
          >

          <span>${customActions.canLearn ? customActions.learnLabel : customActions.noLearningLabel}</span>
        </label>

        <label>
          <input
            id="ccNewSpellPrepared"
            type="checkbox"
            ${customActions.canPrepare && formValue("startPrepared", false) ? "checked" : ""}
            ${editingSpellId || !customActions.canPrepare ? "disabled" : ""}
          >

          <span>${customActions.canPrepare ? "Prepare after adding" : "No separate preparation step"}</span>
        </label>

        <label>
          <input
            id="ccNewSpellManualOverride"
            type="checkbox"
            ${formValue("manualOverride", false) ? "checked" : ""}
          >

          Manual spell-level override
        </label>

        <button
          type="button"
          data-cc-action="add-custom-spell"
        >
          Save Spell
        </button>
        ${editingSpellId ? '<button type="button" data-cc-action="cancel-custom-spell-edit">Cancel Spell Edit</button>' : ""}
        <p class="small">Save Spell updates this character draft. Then save the character to persist it to the room.</p>
      </div>

      </details>
      <details class="hg-spell-workspace-section" id="ccFeatureSection" ${openWorkspaceSections.has("ccFeatureSection") || needsFeatureChoices ? "open" : ""}><summary>Feats and character features</summary>
      <h3>Feats</h3>

      <div class="hg-character-current-choice">
        <b>Selected feats:</b>
        ${getSection16SelectedFeats().length
          ? escapeHtml(
              getSection16SelectedFeats()
                .map((feat) => feat.name)
                .join(", ")
            )
          : "None"}
      </div>

      <div class="hg-character-field">
        <label for="ccDefaultFeatSearch">
          Search Feats
        </label>
        <input
          id="ccDefaultFeatSearch"
          type="search"
          value="${escapeHtml(
            section16FeatPickerState.query
          )}"
          placeholder="Search feat name, description, or tag..."
          data-cc-action-input="filter-default-feats"
          autocomplete="off"
        >
      </div>

      <p
        class="small"
        data-cc-default-feat-status="true"
      >
        Showing ${featPage.visibleCount} of
        ${featPage.total} matching feats.
      </p>

      <div
        class="hg-character-choice-grid"
        data-cc-default-feat-results="true"
      >
        ${featPage.html}
      </div>

      <div class="hg-character-inline-actions">
        <button
          type="button"
          data-cc-action="show-more-default-feats"
          ${featPage.hasMore ? "" : "hidden"}
        >
          Load More Feats
        </button>
      </div>

      <h3>Class Features</h3>

      <div class="hg-character-choice-grid">
        ${renderSection16FeatureCards(
          creatorState.draft
            .features
            .classFeatures,

          "No class features are currently recorded."
        )}
      </div>

      <h3>Species Traits</h3>

      <div class="hg-character-choice-grid">
        ${renderSection16FeatureCards(
          creatorState.draft
            .features
            .speciesTraits,

          "No species traits are currently recorded."
        )}
      </div>

      <h3>Background Features</h3>

      <div class="hg-character-choice-grid">
        ${renderSection16FeatureCards(
          creatorState.draft
            .features
            .backgroundFeatures,

          "No background features are currently recorded."
        )}
      </div>

      <h3>Custom Features</h3>

      <div class="hg-character-choice-grid">
        ${renderSection16FeatureCards(
          getSection16CustomFeatures(),

          "No custom features have been added yet.",

          true
        )}
      </div>

      <div
        class="hg-character-field-grid three"
        style="margin-top: 12px;"
      >
        ${wizardField(
          "Feature Name",
          "ccNewFeatureName",
          "",
          {
            placeholder:
              "Blood Frenzy"
          }
        )}

        ${wizardField(
          "Feature Source",
          "ccNewFeatureSource",
          "custom",
          {
            placeholder:
              "Class, feat, item, blessing..."
          }
        )}

        ${wizardField(
          "Uses",
          "ccNewFeatureUses",
          "",
          {
            placeholder:
              "3 per long rest"
          }
        )}

        ${wizardField(
          "Recharge",
          "ccNewFeatureRecharge",
          "",
          {
            placeholder:
              "Short rest"
          }
        )}

        ${wizardField(
          "Feature Description",
          "ccNewFeatureSummary",
          "",
          {
            type: "textarea",

            placeholder:
              "Describe what the feature does...",

            wide: true
          }
        )}
      </div>

      <div class="hg-character-inline-actions">
        <button
          type="button"
          data-cc-action="add-custom-feature"
        >
          Add Custom Feature
        </button>
      </div>

      <h3>Magic and Feature Notes</h3>

      <div class="hg-character-field-grid">
        ${wizardField(
          "Spellcasting Notes",
          "ccMagicNotes",

          safeDisplayString(
            magic.notes
          ),

          {
            type: "textarea",
            path: "magic.notes",

            placeholder:
              "Spellbook details, prepared spell rules, special casting limits...",

            wide: true
          }
        )}

        ${wizardField(
          "Feature Notes",
          "ccFeatureNotes",

          safeDisplayString(
            creatorState.draft
              .features
              .notes
          ),

          {
            type: "textarea",
            path: "features.notes",

            placeholder:
              "Extra details about features, traits, feats, or transformations...",

            wide: true
          }
        )}
      </div>
      </details>
    `;
  }


  function refreshSection16SpellPicker() {
    // Every immediate refresh already uses the latest query. A queued search
    // refresh would redraw this same choice again and detach keyboard focus.
    clearTimeout(section16SpellPickerState.searchTimerId);
    section16SpellPickerState.searchTimerId = null;
    return refreshSpellPickerView(
      section16SpellPickerState,
      section16SelectedSpellSourceIds
    );
  }

  function findSection16ActionElement(
    ...values
  ) {
    for (const value of values) {
      const candidates = [
        value,
        value?.target,
        value?.currentTarget,
        value?.element,
        value?.button,
        value?.control,
        value?.actionElement
      ];

      for (const candidate of candidates) {
        if (
          typeof Element !==
            "undefined" &&
          candidate instanceof Element
        ) {
          return (
            candidate.closest(
              "[data-cc-action]"
            ) ||
            candidate
          );
        }
      }
    }

    return null;
  }

  function handleSection16CalculateSpellcasting() {
    if (
      calculateSection16SpellcastingValues()
    ) {
      setStatus(
        "Spellcasting values calculated."
      );
    } else {
      setStatus(
        "Choose a spellcasting ability first."
      );
    }

    renderCreatorView();
  }

  function handleSection16AddSpell() {
    try { assertPersistentAnimationReferences({ animations: draftAnimations }, { library: getAnimationLibrary?.() || animationLibrary, allowRoom: true }); }
    catch (error) { setStatus(error.message, true); return; }
    if (
      addSection16CustomSpell(draftAnimations, editingSpellId)
    ) {
      setStatus(
        editingSpellId ? "Custom spell updated. Animation stages and mechanics preserved." : "Custom spell added."
      );
      draftAnimations = {};
      editingSpellId = null; spellFormDraft = null;
      trackAnimationDependencies();

      renderCreatorView();
    }
  }

  function handleSection16SpellAction(
    action,
    ...values
  ) {
    const button =
      findSection16ActionElement(
        ...values
      );

    const spellId =
      button?.dataset
        ?.spellId ||
      "";

    const sourceSelect =
      button?.closest("article")
        ?.querySelector(
          "[data-cc-spell-source-select]"
        );

    const sourceId = cleanString(
      sourceSelect?.value ||
      button?.dataset?.spellSourceId
    );

    let changed = false;

    if (
      action === "known"
    ) {
      changed =
        toggleSection16SpellKnown(
          spellId,
          sourceId,
          button?.closest("article")?.querySelector("[data-cc-spellbook-acquisition]")?.value || null
        );
    }

    if (
      action === "prepared"
    ) {
      changed =
        toggleSection16SpellPrepared(
          spellId,
          sourceId
        );
    }

    if (
      action === "arcanum"
    ) {
      changed =
        toggleSection16MysticArcanum(
          spellId,
          sourceId
        );
    }

    if (changed) {
      setStatus("Spell status updated.");
      refreshSection16SpellPicker();
    }
  }

  function handleSection16DefaultSpellSearch(
    { target, event }
  ) {
    const isSearch = target?.dataset?.ccActionInput === "filter-default-spells";
    const isSelectedOnly = target?.matches?.("[data-hg-selected-spells-only]");
    if (target?.matches?.("[data-cc-show-unavailable]")) {
      if (event?.type === "change") { section16SpellPickerState.closedLevels.clear(); section16SpellPickerState.availableOnly = !target.checked; refreshSection16SpellPicker(); }
      return true;
    }
    if (!isSearch && !isSelectedOnly) return false;
    if (isSelectedOnly && event?.type !== "change") return false;
    if (isSelectedOnly) {
      section16SpellPickerState.closedLevels.clear();
      section16SpellPickerState.selectedOnly = target.checked;
      refreshSection16SpellPicker();
      return true;
    }
    const query = cleanString(target.value).toLowerCase();
    if (query !== section16SpellPickerState.query) section16SpellPickerState.closedLevels.clear();
    section16SpellPickerState.query = query;
    clearTimeout(section16SpellPickerState.searchTimerId);
    section16SpellPickerState.searchTimerId = setTimeout(
      refreshSection16SpellPicker,
      CREATOR_SPELL_SEARCH_DEBOUNCE_MS
    );
    return true;
  }

  function refreshSection16FeatPicker() {
    if (typeof document === "undefined") {
      return;
    }

    const page = getSection16FeatPickerPage({
      query: section16FeatPickerState.query,
      visibleLimit:
        section16FeatPickerState.visibleLimit,
      pinnedIds:
        section16FeatPickerState.pinnedFeatId
          ? [
              section16FeatPickerState
                .pinnedFeatId
            ]
          : []
    });
    const results = document.querySelector(
      "[data-cc-default-feat-results]"
    );
    const status = document.querySelector(
      "[data-cc-default-feat-status]"
    );
    const loadMore = document.querySelector(
      '[data-cc-action="show-more-default-feats"]'
    );

    if (results) {
      results.innerHTML = page.html;
    }

    if (status) {
      status.textContent =
        `Showing ${page.visibleCount} of ${page.total} matching feats.`;
    }

    if (loadMore) {
      loadMore.hidden = !page.hasMore;
    }
  }

  function handleSection16DefaultFeatSearch(
    { target }
  ) {
    if (
      target?.dataset?.ccActionInput !==
      "filter-default-feats"
    ) {
      return false;
    }

    section16FeatPickerState.query =
      cleanString(target.value);
    section16FeatPickerState.visibleLimit =
      CREATOR_CATALOG_BATCH_SIZE;

    if (
      section16FeatPickerState.searchTimerId &&
      typeof clearTimeout === "function"
    ) {
      clearTimeout(
        section16FeatPickerState.searchTimerId
      );
    }

    if (typeof setTimeout !== "function") {
      refreshSection16FeatPicker();
      return true;
    }

    section16FeatPickerState.searchTimerId =
      setTimeout(() => {
        section16FeatPickerState.searchTimerId =
          null;
        refreshSection16FeatPicker();
      }, FEAT_CATALOG_SEARCH_DEBOUNCE_MS);

    return true;
  }

  function handleSection16SpellPickerAction(...values) {
    const control = findSection16ActionElement(...values);
    const action = control?.dataset?.ccAction;
    const level = Math.max(0, Math.min(9, safeNumber(control?.dataset?.spellLevel, 0)));
    const event = values.map(value => value?.event || value).find(value => typeof value?.preventDefault === "function");
    if (action === "toggle-spell-level") {
      event?.preventDefault();
      setCreatorSpellLevelOpen(section16SpellPickerState, level, !control.closest("details")?.open);
      refreshSection16SpellPicker();
      return;
    }
    if (action === "show-more-default-spells") {
      const visible = section16SpellPickerState.visibleByLevel.get(level) || CREATOR_SPELL_BATCH_SIZE;
      section16SpellPickerState.visibleByLevel.set(level, visible + CREATOR_SPELL_BATCH_SIZE);
    } else if (action === "toggle-default-spell-details") {
      const spellId = cleanString(control?.dataset?.spellId);
      if (section16SpellPickerState.expandedSpellIds.has(spellId)) section16SpellPickerState.expandedSpellIds.delete(spellId);
      else section16SpellPickerState.expandedSpellIds.add(spellId);
    }
    refreshSection16SpellPicker();
  }

  function handleSection16SpellSourceChange(
    { target }
  ) {
    const spellId = cleanString(
      target?.dataset
        ?.ccSpellSourceSelect
    );

    if (!spellId) {
      return false;
    }

    section16SelectedSpellSourceIds.set(
      spellId,
      cleanString(target.value)
    );

    refreshSection16SpellPicker();

    return true;
  }

  function handleSection16AddFeature() {
    if (
      addSection16CustomFeature()
    ) {
      setStatus(
        "Custom feature added."
      );

      renderCreatorView();
    }
  }

  function handleSection16ToggleFeat(
    ...values
  ) {
    const button = findSection16ActionElement(...values);
    const featId = button?.dataset?.featId || "";

    if (
      toggleSection16Feat(
        featId
      )
    ) {
      section16FeatPickerState.pinnedFeatId =
        featId;
      setStatus("Feat selection updated.");
      renderCreatorView();
    }
  }

  function handleSection16RemoveFeature(
    ...values
  ) {
    const button =
      findSection16ActionElement(
        ...values
      );

    const index =
      Math.round(
        safeNumber(
          button?.dataset?.index,
          -1
        )
      );

    if (
      removeSection16CustomFeature(
        index
      )
    ) {
      setStatus(
        "Custom feature removed."
      );

      renderCreatorView();
    }
  }


  function handleSection16RemoveSpell(
    ...values
  ) {
    const button =
      findSection16ActionElement(
        ...values
      );

    if (
      removeSection16CustomSpell(
        button?.dataset?.spellId || ""
      )
    ) {
      setStatus(
        "Custom spell removed."
      );
      renderCreatorView();
    }
  }

  async function handleStepClick(context) {
    if (handleSpellSourceRecovery(cleanString(context?.action), findSection16ActionElement(context))) return true;
    const action =
      cleanString(context?.action);

    switch (action) {
      case "edit-builtin-spell-animations": {
        try {
          const id = findSection16ActionElement(context)?.dataset?.spellId;
          const { getDefaultSpellById } = await import("../../data/defaultSpells.js?v=stage8-20260826");
          const spell = getDefaultSpellById(id);
          if (!spell) return true;
          const { getAnimationSession } = await import("../../vfx/animationWorkspace.js");
          const session = getAnimationSession(document);
          if (!session.presentation) throw Error("Sign in to save an account spell appearance.");
          await session.persistence?.load();
          const ready = await session.presentation.load(); if (!ready.ok) throw Error(ready.message);
          const uid = session.library.getContext().ownerId;
          const { openSpellAnimationPanel } = await import("../../vfx/spellAnimationPanel.js");
          const result = await openSpellAnimationPanel({ name: spell.name + " · account presentation", animations: session.presentation.get(id)?.animations || {}, saveLabel: "Save Animation Setup",
            onSave: async stages => { if (session.library.getContext().ownerId !== uid) throw Error("Account changed. Reopen this spell setup."); await session.presentation.save(id, stages); } });
          if (result) { setStatus("Spell appearance saved for your account. Canonical spell mechanics are unchanged."); renderCreatorView(); }
        } catch (error) { setStatus(error.message); }
        return true;
      }
      case "edit-custom-spell": {
        const id = findSection16ActionElement(context)?.dataset?.spellId;
        const spell = getCreatorState().draft.magic?.customSpells?.find(spell => spell.id === id);
        if (!spell) return true;
        editingSpellId = id; spellFormDraft = structuredClone(spell); spellFormDraft.spellcastingSourceId ||= spell.classEntryId || spell.classId || ""; draftAnimations = normalizeSpellAnimations(spell.animations);
        renderCreatorView();
        document.getElementById("ccNewSpellName")?.focus();
        return true;
      }
      case "cancel-custom-spell-edit":
        editingSpellId = null; spellFormDraft = null; draftAnimations = {}; renderCreatorView(); return true;
      case "spell-animation-stage": {
        const node = findSection16ActionElement(context), slot = node?.dataset?.animationSlot, operation = node?.dataset?.animationAction;
        const owner = getCreatorState().draft;
        const { getAnimationSession } = await import("../../vfx/animationWorkspace.js");
        const session = getAnimationSession(document); animationLibrary = session.library;
        if (operation === "preview") {
          const { openSpellAnimationPanel } = await import("../../vfx/spellAnimationPanel.js");
          await openSpellAnimationPanel({ name: document.getElementById("ccNewSpellName")?.value || "New spell", animations: { [slot]: draftAnimations[slot] }, previewOnly: true, slots: [slot] });
          return true;
        }
        if (operation === "clear") delete draftAnimations[slot];
        else {
          const id = await session.editor.openForSlot({ slot, mode: operation, family: "magic", animationId: normalizeSpellAnimationReference(draftAnimations[slot])?.animationId });
          if (!id || getCreatorState().draft !== owner) return true;
          draftAnimations[slot] = normalizeSpellAnimationReference({ animationId: id });
        }
        refreshDraftAnimationSection(); return true;
      }
      case "preview-spell-animations":
      case "edit-spell-animations": {
        const node = findSection16ActionElement(context, "edit-spell-animations");
        const spellId = node?.dataset?.spellId;
        const spell = spellId ? getSection16SpellById(spellId) : null;
        const { openSpellAnimationPanel } = await import("../../vfx/spellAnimationPanel.js");
        const { getAnimationSession } = await import("../../vfx/animationWorkspace.js");
        animationLibrary = getAnimationSession(document).library; trackAnimationDependencies();
        const owner = getCreatorState().draft;
        const animations = await openSpellAnimationPanel({ animations: spell?.animations || draftAnimations, name: spell?.name || document.getElementById("ccNewSpellName")?.value || "New spell", previewOnly: action === "preview-spell-animations" });
        if (animations && getCreatorState().draft === owner) {
          if (spell) { spell.animations = animations; if (editingSpellId === spell.id) draftAnimations = normalizeSpellAnimations(animations); markDraftChanged?.(); trackAnimationDependencies(); renderCreatorView(); }
          else { draftAnimations = animations; refreshDraftAnimationSection(); }
        }
        return true;
      }
      case "calculate-spellcasting-values":
        handleSection16CalculateSpellcasting();
        return true;
      case "add-custom-spell":
        handleSection16AddSpell();
        return true;
      case "toggle-spell-known":
        handleSection16SpellAction(
          "known",
          context
        );
        return true;
      case "toggle-spell-prepared":
        handleSection16SpellAction(
          "prepared",
          context
        );
        return true;
      case "toggle-spell-arcanum":
        handleSection16SpellAction(
          "arcanum",
          context
        );
        return true;
      case "remove-custom-spell":
        handleSection16RemoveSpell(
          context
        );
        return true;
      case "toggle-spell-level":
      case "show-more-default-spells":
      case "toggle-default-spell-details":
        handleSection16SpellPickerAction(
          context
        );
        return true;
      case "add-custom-feature":
        handleSection16AddFeature();
        return true;
      case "toggle-default-feat":
        handleSection16ToggleFeat(
          context
        );
        return true;
      case "show-more-default-feats":
        section16FeatPickerState.visibleLimit +=
          CREATOR_CATALOG_BATCH_SIZE;
        refreshSection16FeatPicker();
        return true;
      case "remove-custom-feature":
        handleSection16RemoveFeature(
          context
        );
        return true;
      default:
        return false;
    }
  }

  function handleStepInput(context) {
    if (captureSpellForm(context?.target)) return true;
    return (
      handleSection16DefaultSpellSearch(
        context
      ) ||
      handleSection16DefaultFeatSearch(
        context
      )
    );
  }

  function handleStepChange(context) {
    if (context?.target?.dataset?.ccSpellbookHistory) {
      const target=context.target, draft=getCreatorState().draft;
      const source=draft.magic.classSources?.[target.dataset.classEntryId];
      const entry=getSpellcastingClassOptions(draft).find((entry)=>(entry.classEntryId || entry.classId)===target.dataset.classEntryId);
      try {
        if(!source || !entry) throw new Error("That spellbook source is no longer active.");
        const id=target.dataset.ccSpellbookHistory;
        const choice=chooseSpellbookAcquisition({...source,classId:entry.classId,classLevel:entry.level,spellbookSpellIds:source.spellbookSpellIds.filter((spellId)=>spellId!==id)},getSection16SpellById(id),target.value,(spellId)=>getSection16SpellById(spellId));
        source.spellbookAcquisitions={...normalizeSpellbookAcquisitions(source.spellbookAcquisitions),[id]:choice}; markDraftChanged();
      }catch(error){setStatus(error.message);}
      const focusId = target.id;
      renderCreatorView();
      if (focusId && typeof document !== "undefined") document.getElementById(focusId)?.focus({preventScroll:true});
      return true;
    }

    if (captureSpellForm(context?.target)) {
      if (["ccNewSpellLevel", "ccNewSpellClassId"].includes(context?.target?.id)) refreshCustomSpellActions();
      return true;
    }
    if (
      handleSection16DefaultSpellSearch(
        context
      )
    ) {
      return true;
    }

    return handleSection16SpellSourceChange(
      context
    );
  }

  function validateStep(character) {
    const result = evaluateSpellChoices({
      classSelections:
        getPerClassSpellSelectionSummary(
          character
        ),
      spellSources:
        getCanonicalSpellSources(
          character
        ),
      rawSpellSources:
        safeNumber(
          character?.magic
            ?.spellSourceModelVersion,
          0
        ) >= SPELL_SOURCE_MODEL_VERSION
          ? character?.magic
              ?.spellSources ?? {}
          : null,
      resolveSpell: (spellId) => {
        return getSection16SpellById(
          spellId,
          character
        );
      }
    });
    result.readinessIssues = [...new Set([...result.readinessIssues, ...(character?.builder?.validation?.unresolvedSpellSourceWarnings || [])])];
    result.isReady = result.blockingErrors.length === 0 && result.readinessIssues.length === 0;
    return result;
  }

  function getStepWarnings(character) {
    const validation =
      validateStep(character);

    return [
      ...validation.blockingErrors,
      ...validation.reminders
    ];
  }

  function isStepComplete(character) {
    return validateStep(character).isReady;
  }

  return Object.freeze({
    id: "spells",
    actions: SPELLS_STEP_ACTIONS,
    selectedSpellSourceIds:
      section16SelectedSpellSourceIds,
    spellPickerState:
      section16SpellPickerState,
    renderStep,
    handleStepClick,
    handleStepInput,
    handleStepChange,
    validateStep,
    normalizeStepData,
    getStepWarnings,
    isStepComplete,
    findActionElement:
      findSection16ActionElement,
    compatibility: Object.freeze({
      renderSpellsStep: renderStep,
      findSection16ActionElement,
      handleSection16CalculateSpellcasting,
      handleSection16AddSpell,
      handleSection16SpellAction,
      handleSection16DefaultSpellSearch,
      handleSection16SpellPickerAction,
      handleSection16SpellSourceChange,
      handleSection16AddFeature,
      handleSection16ToggleFeat,
      handleSection16RemoveFeature
    })
  });
}
