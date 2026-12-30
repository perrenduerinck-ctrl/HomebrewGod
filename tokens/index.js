import {synchronizeLinkedCharacterToken} from './linkedCharacterSync.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {prepareTokenHpChange,assertTokenHpEditContext,validateTokenHpEditContext} from './tokenHp.js';
import {expireCharacterMaximumHp} from '../spells/spellMaximumHpCharacter.js';
// =====================================================
// TOKENS SECTION 1 — TOKEN SYSTEM EXPORT / DEPENDENCIES
// Firestore subcollection version.
// Shared tokens live at rooms/{roomCode}/tokens/{tokenId}.
// DM-only tokens live at rooms/{roomCode}/dmTokens/{tokenId}.
// =====================================================

import { applyMonsterConcentrationEvent } from "../combat/monsterSpellcasting.js";

import { requestAppConfirmation } from "../ui/visualPolish.js";

import {
  createRealtimeListenerRegistry
} from "../shared/realtimeListeners.js";
import {
  formatElevation,
  getTokenElevation,
  normalizeElevation,
  elevationToVisualPixels
} from "../battleMap/elevation.js?v=2d5-vfx-polish-20260902";
import { getTokenDepthSortValue } from "../vfx/effectLayers.js";
import { calculateAbilityModifier } from "../shared/abilityMath.js";
import {
  canControlToken,
  measureMovementDistance,
  normalizeBaseMovementSpeed,
  readTokenBaseSpeed
} from "../combat/movementSystem.js?v=movement-robustness-20260906";
import { tokenMatchesFloor } from "../battleMap/sceneModel.js?v=multi-floor-20261014";
import {
  inferCharacterDarkvision,
  normalizeTokenVision
} from "../battleMap/visionModel.js?v=fog-phase2-20261020";
import {
  normalizeTokenPrivacy,
  normalizeTokenVisibility,
  tokenCollectionForRecord,
  tokenCollectionForVisibility,
  tokenIsDmOnly
} from "./tokenPrivacy.js?v=secure-token-privacy-20261021";

export function getTokenCharacterLink(token={}) {
  if(token.spellForm||token.linkedMonsterId||token.linkedMonster?.id)return null;
  return token.linkedCharacterId||token.linkedCharacter?.id||token.sheetId||null;
}

export function isMatchingAutomationSummon(token, effectId) {
  return token?.automation?.kind === "summon" &&
    String(token.automation.effectId || "") === String(effectId || "") &&
    Boolean(effectId);
}

export function buildTransformationRestorePatch(current = {}, effectId, deleteValue = null) {
  const state = current.automationTransformation;
  if (!state || state.effectId !== String(effectId || "")) return null;
  const patch = {};
  for (const [key, originalValue] of Object.entries(state.original || {})) {
    const appliedValue = state.applied?.[key];
    if (JSON.stringify(current[key] ?? null) !== JSON.stringify(appliedValue ?? null)) continue;
    patch[key] = originalValue === null ? deleteValue : originalValue;
  }
  patch.automationTransformation = deleteValue;
  return patch;
}

export function createTokenSystem(options) {
  const deps = {
    db: options.db,
    doc: options.doc,
    collection: options.collection,
    addDoc: options.addDoc,
    getDoc: options.getDoc,
    updateDoc: options.updateDoc,
    deleteDoc: options.deleteDoc,
    getDocs: options.getDocs,
    query: options.query,
    where: options.where,
    onSnapshot: options.onSnapshot,
    runTransaction: options.runTransaction,
    deleteField: options.deleteField,
    serverTimestamp: options.serverTimestamp,

    uploadImage: options.uploadImage,

    getCurrentRoomCode: options.getCurrentRoomCode,
    getCurrentRoomData: options.getCurrentRoomData,
    setCurrentRoomData: options.setCurrentRoomData,
    getCurrentIsDM: options.getCurrentIsDM,
    getCurrentUserUid: options.getCurrentUserUid,
    getGameplayEffectsForToken:
      options.getGameplayEffectsForToken,
    getEffectiveTokenStats:
      options.getEffectiveTokenStats,
    getTokenMovementMode: options.getTokenMovementMode,
    previewTokenMovement: options.previewTokenMovement,
    getPendingMovement: options.getPendingMovement,
    confirmFreeTokenPosition: options.confirmFreeTokenPosition,
    getMovementMeasurementOptions:
      options.getMovementMeasurementOptions,
    canStartTokenDrag: options.canStartTokenDrag,
    onTokensChanged: options.onTokensChanged,

    getPuzzleTiles: options.getPuzzleTiles,
    getActivePuzzleTile: options.getActivePuzzleTile,
    getPuzzleViewMode: options.getPuzzleViewMode,
    buildMapFromRoomFields: options.buildMapFromRoomFields,
    getActiveFloorContext: options.getActiveFloorContext,
    removeTokenFromInitiative:
      options.removeTokenFromInitiative
  };

  const realtimeListeners =
    createRealtimeListenerRegistry({
      onStopError: (error) => {
        console.warn(
          "Could not stop token listener:",
          error
        );
      }
    });

  const SIZE_MULTIPLIERS = {
    tiny: 0.5,
    small: 1,
    medium: 1,
    large: 2,
    huge: 3,
    gargantuan: 4
  };

  let activeTokenDrag = null;
  let lastRenderedRoom = null;
  let scalePreviewHideTimer = null;

  let tokenRoomCode = null;
  let tokenListenerIsDm = false;
  let tokenCache = [];
  let publicTokenCache = [];
  let privateTokenCache = [];
  let tokenTestMode = false;
  let selectedTokenId = null;
  const selectionSubscribers = new Set();
  const renderedTokenElements = new Map();
  const tokenRenderMetrics = {
    passes: 0,
    created: 0,
    replaced: 0,
    reused: 0,
    removed: 0
  };
  let scheduledTokenRender = null;
  let scheduledTokenRenderRoomCode = "";


// =====================================================
// TOKENS SECTION 2 — DOM ELEMENTS / REFRESH
// =====================================================

  const $ = (id) => document.getElementById(id);

  const T = {
    tokenBuilderControls: null,

    tokenMediumSizeInput: null,
    tokenMediumSizeValue: null,
    saveTokenScaleButton: null,

    tokenNameInput: null,
    tokenTypeSelect: null,
    tokenSizeSelect: null,
    tokenElevationInput: null,
    tokenMovementSpeedInput: null,
    tokenDmOnlyInput: null,
    tokenImageUploadInput: null,
    addTokenButton: null,
    tokenBuilderStatus: null,

    tokenLayer: null,
    battleMapSurface: null,
    battleMapViewer: null,
    puzzleMapBoard: null
  };

  function refreshElements() {
    T.tokenBuilderControls = $("tokenBuilderControls");

    T.tokenMediumSizeInput = $("tokenMediumSizeInput");
    T.tokenMediumSizeValue = $("tokenMediumSizeValue");
    T.saveTokenScaleButton = $("saveTokenScaleButton");

    T.tokenNameInput = $("tokenNameInput");
    T.tokenTypeSelect = $("tokenTypeSelect");
    T.tokenSizeSelect = $("tokenSizeSelect");
    T.tokenElevationInput = $("tokenElevationInput");
    T.tokenMovementSpeedInput = $("tokenMovementSpeedInput");
    T.tokenDmOnlyInput = $("tokenDmOnlyInput");
    T.tokenImageUploadInput = $("tokenImageUploadInput");
    T.addTokenButton = $("addTokenButton");
    T.tokenBuilderStatus = $("tokenBuilderStatus");

    T.tokenLayer = $("tokenLayer");
    T.battleMapSurface = $("battleMapSurface");
    T.battleMapViewer = $("battleMapViewer");
    T.puzzleMapBoard = $("puzzleMapBoard");
  }


// =====================================================
// TOKENS SECTION 3 — STATUS / BASIC HELPERS
// =====================================================

  function setStatus(message) {
    if (typeof document === "undefined") {
      return;
    }

    refreshElements();

    if (T.tokenBuilderStatus) {
      T.tokenBuilderStatus.textContent = message || "";
    }
  }

  function clampPercent(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return 50;
    }

    return Math.max(0, Math.min(100, number));
  }

  function clampMediumSize(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return 64;
    }

    return Math.max(24, Math.min(240, Math.round(number)));
  }

  function normalizeSizeCategory(sizeCategory) {
    const clean = String(sizeCategory || "").toLowerCase();

    if (SIZE_MULTIPLIERS[clean]) {
      return clean;
    }

    return "medium";
  }

  function sizeCategoryLabel(sizeCategory) {
    const clean = normalizeSizeCategory(sizeCategory);

    if (clean === "tiny") return "Tiny";
    if (clean === "small") return "Small";
    if (clean === "medium") return "Medium";
    if (clean === "large") return "Large";
    if (clean === "huge") return "Huge";
    if (clean === "gargantuan") return "Gargantuan";

    return "Medium";
  }

  function safeTokenType(type) {
    const clean = String(type || "");

    if (["player", "enemy", "npc", "object"].includes(clean)) {
      return clean;
    }

    return "object";
  }

  function safeNumber(value, fallback) {
    const number = Number(value);

    return Number.isFinite(number)
      ? number
      : fallback;
  }

  function getMovementSpeeds(source = {}, fallback = 30) {
    const movement = source?.combat?.baseSpeed || source?.combat?.speed || source?.speed || {};
    const result = {};
    ["walk", "fly", "swim", "climb", "burrow"].forEach((mode) => {
      const direct = mode === "walk"
        ? source?.walkingSpeed ?? source?.movementSpeed ?? movement?.walk ?? (typeof movement === "number" ? movement : null)
        : movement?.[mode] ?? source?.[`${mode}Speed`];
      const parsed = Number(direct);
      if (Number.isFinite(parsed) && parsed > 0) result[mode] = normalizeBaseMovementSpeed(parsed);
    });
    if (!result.walk) result.walk = normalizeBaseMovementSpeed(fallback);
    if (typeof source?.speed === "string") {
      const expression = /(?:(walk|fly|swim|climb|burrow)\s*)?(\d+)\s*ft/gi;
      let match;
      while ((match = expression.exec(source.speed))) {
        const mode = String(match[1] || "walk").toLowerCase();
        result[mode] = normalizeBaseMovementSpeed(match[2]);
      }
    }
    return result;
  }

  function getLinkedCharacterId(character) {
    return String(
      character?.firestoreDocumentId ||
      character?.docId ||
      character?.id ||
      ""
    ).trim();
  }

  function getCharacterPortrait(character) {
    const image =
      character?.identity?.image ||
      character?.image ||
      {};

    return {
      url: String(
        image.url ||
        character?.imageUrl ||
        character?.portraitUrl ||
        ""
      ).trim(),
      publicId: String(
        image.publicId ||
        character?.imagePublicId ||
        character?.portraitPublicId ||
        ""
      ).trim()
    };
  }

  function getCharacterLinkedTokenFields(character, roomData) {
    const characterId =
      getLinkedCharacterId(character);

    const portrait =
      getCharacterPortrait(character);

    const name = String(
      character?.identity?.name ||
      character?.name ||
      "Unnamed Character"
    ).trim() || "Unnamed Character";

    const sizeCategory =
      normalizeSizeCategory(
        character?.identity?.size ||
        character?.size ||
        "medium"
      );

    const maximumHp = Math.max(
      1,
      Math.round(
        safeNumber(
          character?.combat?.maxHp ??
          character?.maxHp,
          1
        )
      )
    );

    const currentHp = Math.max(
      0,
      Math.min(
        maximumHp,
        Math.round(
          safeNumber(
            character?.combat?.currentHp ??
            character?.currentHp,
            maximumHp
          )
        )
      )
    );

    const armorClass = Math.max(
      0,
      Math.round(
        safeNumber(
          character?.combat?.armorClass ??
          character?.armorClass,
          10
        )
      )
    );

    const dexterity = Math.max(
      0,
      Math.round(
        safeNumber(
          character?.abilities?.scores?.dex ??
          character?.abilities?.dexterity ??
          character?.abilities?.dex,
          10
        )
      )
    );

    const calculatedInitiative =
      character?.combat?.initiative ??
      character?.calculated?.initiative ??
      character?.initiative;
    const initiativeBonus = Math.round(
      Number.isFinite(Number(calculatedInitiative))
        ? Number(calculatedInitiative)
        : calculateAbilityModifier(dexterity)
    );

    const ownerUid = String(
      character?.ownerUid ??
      character?.owner?.uid ??
      character?.userUid ??
      ""
    ).trim() || null;
    const movementSpeed = normalizeBaseMovementSpeed(
      character?.combat?.baseSpeed?.walk ??
      character?.combat?.speed?.walk ??
      character?.walkingSpeed ??
      character?.speed?.walk ??
      character?.speed
    );
    const movementSpeeds = getMovementSpeeds(character, movementSpeed);
    const darkvision = inferCharacterDarkvision(character);

    const mediumSize =
      getMediumSize(roomData || {});

    return {
      characterId,
      name,
      portrait,
      sizeCategory,
      pixelSize:
        Math.round(
          mediumSize *
          (SIZE_MULTIPLIERS[sizeCategory] || 1)
        ),
      currentHp,
      maximumHp,
      armorClass,
      dexterity,
      initiativeBonus,
      movementSpeed,
      movementSpeeds,
      darkvision,
      ownerUid
    };
  }

  function buildCharacterLinkedTokenPatch(
    character,
    roomData
  ) {
    const fields =
      getCharacterLinkedTokenFields(
        character,
        roomData
      );

    return {
      name: fields.name,
      imageUrl: fields.portrait.url,
      publicId:
        fields.portrait.publicId || null,
      sizeCategory: fields.sizeCategory,
      creatureSize: fields.sizeCategory,
      size: fields.pixelSize,
      armorClass: fields.armorClass,
      ac: fields.armorClass,
      dexterity: fields.dexterity,
      initiativeBonus:
        fields.initiativeBonus,
      movementSpeed: fields.movementSpeed,
      baseSpeed: fields.movementSpeed,
      movementSpeeds: fields.movementSpeeds,
      ownerUid: fields.ownerUid,
      currentHp: fields.currentHp,
      maxHp: fields.maximumHp,
      hp: {
        current: fields.currentHp,
        maximum: fields.maximumHp
      },
      hpAuthority: "character",
      linkedCharacterId:
        fields.characterId,
      sheetId: fields.characterId,
      sourceType: "character",
      linkedCharacterRevision: Math.max(
        0,
        Math.floor(Number(character?.revision) || 0)
      ),
      linkedCharacter: {
        id: fields.characterId,
        hpAuthority: "character",
        dexterity: fields.dexterity,
        initiativeBonus:
          fields.initiativeBonus,
        movementSpeed: fields.movementSpeed,
        walkingSpeed: fields.movementSpeed,
        movementSpeeds: fields.movementSpeeds,
        darkvision: fields.darkvision,
        ownerUid: fields.ownerUid
      }
    };
  }

  function getLinkedMonsterId(monster) {
    return String(
      monster?.firestoreDocumentId ||
      monster?.docId ||
      monster?.id ||
      ""
    ).trim();
  }

  function buildMonsterLinkedTokenPatch(
    monster,
    roomData
  ) {
    const monsterId =
      getLinkedMonsterId(monster);

    const name = String(
      monster?.name ||
      "Unnamed Monster"
    ).trim() || "Unnamed Monster";

    const sizeCategory =
      normalizeSizeCategory(
        monster?.size ||
        "medium"
      );

    const maximumHp = Math.max(
      1,
      Math.round(
        safeNumber(
          monster?.hp,
          1
        )
      )
    );

    const armorClass = Math.max(
      0,
      Math.round(
        safeNumber(
          monster?.ac,
          10
        )
      )
    );

    const dexterity = Math.max(
      0,
      Math.round(
        safeNumber(
          monster?.abilities?.dex ??
          monster?.abilities?.dexterity ??
          monster?.dexterity ??
          monster?.stats?.dex,
          10
        )
      )
    );
    const explicitInitiative =
      monster?.initiativeBonus ??
      monster?.initiative?.bonus ??
      monster?.combat?.initiativeBonus ??
      monster?.combat?.initiative;
    const initiativeBonus = Math.round(
      Number.isFinite(Number(explicitInitiative))
        ? Number(explicitInitiative)
        : calculateAbilityModifier(dexterity)
    );
    const ownerUid = String(
      monster?.ownerUid ??
      monster?.owner?.uid ??
      ""
    ).trim() || null;
    const movementSpeed = normalizeBaseMovementSpeed(
      monster?.movementSpeed ??
      monster?.walkingSpeed ??
      monster?.speed?.walk ??
      monster?.speed
    );
    const movementSpeeds = getMovementSpeeds(monster, movementSpeed);

    const mediumSize =
      getMediumSize(roomData || {});

    return {
      name,
      imageUrl: String(
        monster?.imageUrl ||
        monster?.image?.url ||
        ""
      ).trim(),
      publicId: String(
        monster?.imagePublicId ||
        monster?.image?.publicId ||
        ""
      ).trim() || null,
      sizeCategory,
      creatureSize: sizeCategory,
      size:
        Math.round(
          mediumSize *
          (SIZE_MULTIPLIERS[sizeCategory] || 1)
        ),
      armorClass,
      ac: armorClass,
      dexterity,
      initiativeBonus,
      movementSpeed,
      baseSpeed: movementSpeed,
      movementSpeeds,
      ownerUid,
      currentHp: maximumHp,
      maxHp: maximumHp,
      hp: {
        current: maximumHp,
        maximum: maximumHp
      },
      hpAuthority: "token",
      linkedMonsterId: monsterId,
      sheetId: monsterId,
      sourceType: "monster",
      linkedMonster: {
        id: monsterId,
        hpAuthority: "token",
        dexterity,
        initiativeBonus,
        movementSpeed,
        walkingSpeed: movementSpeed,
        movementSpeeds,
        ownerUid
      }
    };
  }


// =====================================================
// TOKENS SECTION 4 — TOKEN STYLES
// Compact token UI + creator menu shell polish
// =====================================================

  function ensureStyles() {
    if (document.getElementById("homebrewGodTokenStyles")) {
      return;
    }

    const style = document.createElement("style");
    style.id = "homebrewGodTokenStyles";

    style.textContent = `
      /* =====================================================
         COMPACT BATTLE MANAGER PANELS
      ===================================================== */

      .compactEditorInner {
        padding: 10px !important;
      }

      .toolPanelMini {
        padding: 10px;
        margin: 8px 0;
        border-radius: 14px;
        background:
          radial-gradient(circle at top left, rgba(88, 166, 255, 0.08), transparent 42%),
          linear-gradient(180deg, rgba(12, 17, 35, 0.92), rgba(7, 10, 22, 0.94));
        border: 1px solid rgba(116, 138, 255, 0.20);
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.025),
          0 8px 20px rgba(0, 0, 0, 0.22);
      }

      .toolPanelMini h3 {
        margin: 0 0 8px 0 !important;
        font-size: 15px !important;
        letter-spacing: 0.02em;
        color: #e7ecff;
      }

      .toolPanelMini .small,
      .tokenScaleHint {
        margin: 5px 0 !important;
        color: #aeb8df !important;
        font-size: 12px !important;
        line-height: 1.35 !important;
      }

      .toolPanelMini hr,
      .compactEditorInner hr {
        width: 100%;
        border: 0;
        border-top: 1px solid rgba(116, 138, 255, 0.16);
        margin: 8px 0;
      }

      /* =====================================================
         TOKEN BUILDER COMPACT ROWS
      ===================================================== */

      .tokenScaleCompactRow,
      .tokenAddCompactRow {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }

      #tokenMediumSizeInput {
        width: min(320px, 100%) !important;
        display: inline-block !important;
        margin: 4px 6px !important;
        accent-color: #9d6bff;
        vertical-align: middle;
      }

      #saveTokenScaleButton,
      #addTokenButton {
        width: auto !important;
        min-width: 110px !important;
        padding: 8px 12px !important;
        margin: 4px !important;
        font-size: 14px !important;
      }

      #tokenNameInput {
        width: 180px !important;
        max-width: 100% !important;
      }

      .tokenElevationInputLabel {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin: 4px;
        color: #dfe6ff;
        font-size: 13px;
        font-weight: 700;
      }

      .tokenDmOnlyInputLabel {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin: 4px;
        padding: 8px 10px;
        border: 1px solid rgba(255, 199, 94, 0.38);
        border-radius: 10px;
        color: #ffe0a1;
        font-size: 13px;
        font-weight: 800;
      }

      #tokenDmOnlyInput {
        width: auto !important;
        margin: 0 !important;
        accent-color: #d69b32;
      }

      #tokenElevationInput {
        width: 82px !important;
        max-width: 100% !important;
        margin: 0 !important;
        text-align: center;
      }

      #tokenMovementSpeedInput {
        width: 82px !important;
        max-width: 100% !important;
        margin: 0 !important;
        text-align: center;
      }

      #tokenImageUploadInput {
        width: 220px !important;
        max-width: 100% !important;
      }

      #tokenTypeSelect,
      #tokenSizeSelect {
        display: inline-block !important;
        width: 150px !important;
        max-width: 100% !important;
        min-height: auto !important;
        height: auto !important;
        padding: 9px 10px !important;
        margin: 4px !important;
        font-size: 14px !important;
        color: #f5f7ff !important;
        background: linear-gradient(180deg, rgba(19, 26, 49, 0.95), rgba(12, 17, 33, 0.96)) !important;
        border: 1px solid rgba(116, 138, 255, 0.24) !important;
        border-radius: 12px !important;
        outline: none !important;
        vertical-align: middle !important;
      }

      #tokenTypeSelect option,
      #tokenSizeSelect option {
        color: #ffffff;
        background: #101528;
      }

      #tokenScalePreview {
        display: none !important;
      }

      #tokenBuilderStatus,
      #monsterCreatorStatus,
      #characterCreatorStatus {
        margin: 7px 0 0 0 !important;
        font-size: 12px !important;
      }

      /* =====================================================
         MONSTER / CHARACTER CREATOR SHELLS
      ===================================================== */

      .creatorMenuGrid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
        gap: 10px;
        align-items: start;
      }

      #monsterCreatorControls input,
      #monsterCreatorControls select,
      #monsterCreatorControls textarea,
      #characterCreatorControls input,
      #characterCreatorControls select,
      #characterCreatorControls textarea {
        width: 100% !important;
        box-sizing: border-box !important;
        margin: 4px 0 !important;
      }

      #monsterCreatorControls textarea,
      #characterCreatorControls textarea {
        min-height: 105px;
        resize: vertical;
      }

      .statMiniGrid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 6px;
      }

      .statMiniGrid input {
        text-align: center;
      }

      .creatorButtonRow {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 8px;
      }

      .creatorButtonRow button {
        width: auto !important;
        flex: 1 1 150px;
        padding: 8px 10px !important;
        margin: 0 !important;
        font-size: 13px !important;
      }

      /* =====================================================
         TOKEN LAYER / MAP SCALE PREVIEW
      ===================================================== */

      #tokenLayer {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 300;
      }

      .hg-map-scale-preview {
        position: absolute;
        left: 50%;
        top: 50%;
        border-radius: 999px;
        border: 3px solid rgba(255, 255, 255, 0.96);
        background: rgba(255, 255, 255, 0.10);
        box-shadow:
          0 0 0 2px rgba(0, 0, 0, 0.72),
          0 0 26px rgba(255, 255, 255, 0.70),
          inset 0 0 20px rgba(255, 255, 255, 0.16);
        pointer-events: none;
        z-index: 9998;
        transform: translate(-50%, -50%);
      }

      .hg-map-scale-label {
        position: absolute;
        left: 50%;
        top: calc(50% + var(--preview-radius, 32px) + 8px);
        transform: translateX(-50%);
        padding: 4px 9px;
        border-radius: 999px;
        background: rgba(0, 0, 0, 0.78);
        color: white;
        border: 1px solid rgba(255, 255, 255, 0.62);
        font-size: 12px;
        font-weight: bold;
        white-space: nowrap;
        pointer-events: none;
        z-index: 9999;
        box-shadow: 0 0 14px rgba(255, 255, 255, 0.24);
      }

      /* =====================================================
         TOKEN PIECES
      ===================================================== */

      .hg-token {
        position: absolute;
        border-radius: 999px;
        overflow: visible;
        pointer-events: auto;
        cursor: grab;
        user-select: none;
        transform: translateZ(0);
        --hg-token-visual-z: 0px;
      }

      .hg-token > * {
        translate: 0 calc(-1 * var(--hg-token-visual-z));
      }

      .hg-token img,
      .hg-token-fallback {
        width: 100%;
        height: 100%;
        border-radius: 999px;
        display: flex;
        align-items: center;
        justify-content: center;
        object-fit: cover;
        background: #101528;
        color: white;
        font-weight: bold;
        border: 2px solid rgba(120, 160, 255, 0.9);
        box-shadow:
          0 0 0 2px rgba(0, 0, 0, 0.65),
          0 0 18px rgba(110, 130, 255, 0.45);
        pointer-events: none;
      }

      .hg-token-player img,
      .hg-token-player .hg-token-fallback {
        border-color: rgba(88, 166, 255, 0.95);
        box-shadow:
          0 0 0 2px rgba(0, 0, 0, 0.65),
          0 0 20px rgba(88, 166, 255, 0.52);
      }

      .hg-token-enemy img,
      .hg-token-enemy .hg-token-fallback {
        border-color: rgba(255, 90, 122, 0.95);
        box-shadow:
          0 0 0 2px rgba(0, 0, 0, 0.65),
          0 0 20px rgba(255, 90, 122, 0.52);
      }

      .hg-token-npc img,
      .hg-token-npc .hg-token-fallback {
        border-color: rgba(180, 140, 255, 0.95);
        box-shadow:
          0 0 0 2px rgba(0, 0, 0, 0.65),
          0 0 20px rgba(180, 140, 255, 0.48);
      }

      .hg-token-object img,
      .hg-token-object .hg-token-fallback {
        border-color: rgba(170, 190, 220, 0.95);
        box-shadow:
          0 0 0 2px rgba(0, 0, 0, 0.65),
          0 0 16px rgba(170, 190, 220, 0.35);
      }

      .hg-token-label {
        position: absolute;
        left: 50%;
        top: 100%;
        transform: translateX(-50%);
        margin-top: 4px;
        padding: 2px 6px;
        max-width: 130px;
        border-radius: 999px;
        background: rgba(5, 7, 15, 0.82);
        color: #ffffff;
        border: 1px solid rgba(130, 150, 255, 0.35);
        font-size: 11px;
        line-height: 1.2;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        pointer-events: none;
      }

      .hg-token-stats {
        position: absolute;
        left: 50%;
        top: 100%;
        transform: translateX(-50%);
        margin-top: 23px;
        padding: 2px 6px;
        border-radius: 999px;
        background: rgba(5, 7, 15, 0.88);
        color: #dfe6ff;
        border: 1px solid rgba(130, 150, 255, 0.28);
        font-size: 10px;
        line-height: 1.2;
        white-space: nowrap;
        pointer-events: none;
      }

      .hg-token-size-badge {
        position: absolute;
        left: 50%;
        bottom: 100%;
        transform: translateX(-50%);
        margin-bottom: 4px;
        padding: 2px 6px;
        border-radius: 999px;
        background: rgba(9, 12, 28, 0.82);
        color: #dfe6ff;
        border: 1px solid rgba(150, 170, 255, 0.28);
        font-size: 10px;
        line-height: 1.1;
        white-space: nowrap;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.15s ease;
      }

      .hg-token.is-dm-only {
        outline: 2px dashed rgba(255, 196, 92, 0.9);
        outline-offset: 3px;
      }

      .hg-token-privacy-badge {
        position: absolute;
        right: -7px;
        top: -7px;
        z-index: 15;
        padding: 2px 4px;
        border: 1px solid rgba(255, 219, 145, 0.8);
        border-radius: 999px;
        background: rgba(58, 34, 4, 0.96);
        color: #ffe2a3;
        font: 800 9px/1 sans-serif;
        pointer-events: none;
      }

      .hg-token:hover .hg-token-size-badge {
        opacity: 1;
      }

      .hg-token-effects {
        position: absolute;
        right: -8px;
        top: -8px;
        display: flex;
        gap: 2px;
        max-width: calc(100% + 16px);
        pointer-events: none;
        z-index: 5;
      }

      .hg-token-effect-badge {
        display: grid;
        place-items: center;
        width: 18px;
        height: 18px;
        border-radius: 999px;
        border: 1px solid rgba(220, 226, 255, .65);
        background: rgba(15, 18, 38, .94);
        color: #fff;
        box-shadow: 0 2px 8px rgba(0, 0, 0, .45);
        font-size: 10px;
        line-height: 1;
      }

      .hg-token-elevation-badge {
        position: absolute;
        left: 50%;
        bottom: 100%;
        transform: translateX(-50%);
        margin-bottom: 22px;
        padding: 3px 7px;
        border-radius: 999px;
        background: rgba(11, 33, 57, 0.94);
        color: #bcecff;
        border: 1px solid rgba(105, 214, 255, 0.78);
        box-shadow: 0 0 13px rgba(66, 190, 255, 0.38);
        font-size: 10px;
        font-weight: 800;
        line-height: 1.1;
        white-space: nowrap;
        pointer-events: none;
        z-index: 4;
      }

      .hg-token.is-below-ground .hg-token-elevation-badge {
        color: #ffd3a6;
        background: rgba(54, 27, 16, 0.94);
        border-color: rgba(255, 166, 91, 0.78);
        box-shadow: 0 0 13px rgba(255, 135, 62, 0.32);
      }

      .hg-token.is-elevated::after {
        content: "";
        position: absolute;
        left: 12%;
        right: 12%;
        top: 70%;
        height: 35%;
        border-radius: 50%;
        background: rgba(0, 0, 0, 0.62);
        filter: blur(7px);
        transform: translateY(
          var(--hg-token-elevation-shadow-offset, 12px)
        );
        opacity: 0.72;
        pointer-events: none;
        z-index: -1;
      }

      .hg-token.is-elevated img,
      .hg-token.is-elevated .hg-token-fallback {
        box-shadow:
          0 0 0 2px rgba(0, 0, 0, 0.65),
          0 0 23px rgba(91, 201, 255, 0.72),
          0 12px 18px rgba(0, 0, 0, 0.5);
      }

      .hg-token-elevation-controls {
        position: absolute;
        right: 100%;
        top: 50%;
        display: flex;
        gap: 3px;
        margin-right: 5px;
        transform: translateY(-50%);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.15s ease;
        z-index: 5;
      }

      .hg-token:hover .hg-token-elevation-controls,
      .hg-token:focus-within .hg-token-elevation-controls {
        opacity: 1;
        pointer-events: auto;
      }

      .hg-token-elevation-controls button {
        width: 28px !important;
        min-width: 28px !important;
        height: 28px !important;
        padding: 0 !important;
        margin: 0 !important;
        border-radius: 999px !important;
        font-size: 13px !important;
        line-height: 1 !important;
      }

      .hg-token-delete {
        position: absolute;
        right: -8px;
        top: -8px;
        width: 22px !important;
        height: 22px !important;
        min-width: 22px !important;
        padding: 0 !important;
        margin: 0 !important;
        border-radius: 999px !important;
        font-size: 12px !important;
        line-height: 1 !important;
        background: rgba(255, 70, 100, 0.95) !important;
        border-color: rgba(255, 170, 190, 0.8) !important;
        z-index: 3;
      }

      .hg-token-dragging {
        cursor: grabbing !important;
        z-index: 9999 !important;
        filter: brightness(1.15);
      }

      .hg-token.hg-token-template-affected {
        z-index: 120 !important;
      }

      .hg-token.hg-token-template-affected::before {
        content: "";
        position: absolute;
        inset: -7px;
        border: 3px solid #9dffbd;
        border-radius: 18px;
        background: rgba(72, 255, 142, 0.12);
        box-shadow:
          0 0 0 2px rgba(3, 18, 9, 0.82),
          0 0 24px rgba(83, 255, 151, 0.92),
          inset 0 0 18px rgba(83, 255, 151, 0.22);
        pointer-events: none;
        animation: hg-token-template-pulse 1.15s ease-in-out infinite alternate;
      }

      .hg-token.hg-token-template-affected img,
      .hg-token.hg-token-template-affected .hg-token-fallback {
        filter: brightness(1.18) saturate(1.2);
      }

      @keyframes hg-token-template-pulse {
        from {
          opacity: 0.72;
        }
        to {
          opacity: 1;
        }
      }

      /* =====================================================
         SMALL SCREENS
      ===================================================== */

      @media (max-width: 900px) {
        .tokenScaleCompactRow,
        .tokenAddCompactRow {
          display: block;
        }

        #tokenMediumSizeInput,
        #tokenTypeSelect,
        #tokenSizeSelect,
        #tokenNameInput,
        #tokenElevationInput,
        #tokenMovementSpeedInput,
        #tokenImageUploadInput {
          display: block !important;
          width: 100% !important;
          margin: 6px 0 !important;
        }

        .creatorMenuGrid {
          grid-template-columns: 1fr;
        }

        .statMiniGrid {
          grid-template-columns: repeat(2, 1fr);
        }
      }
    `;

    document.head.appendChild(style);
  }

// =====================================================
// TOKENS SECTION 5 — CONTROL CONNECTIONS
// =====================================================

  function ensureListeners() {
    if (!window.homebrewGodTokenListenersReady) {
      window.homebrewGodTokenListenersReady = true;

      document.addEventListener("pointermove", handleTokenPointerMove);
      document.addEventListener("pointerup", handleTokenPointerUp);
      document.addEventListener("pointercancel", cancelTokenDrag);
    }
  }

  function connectControls() {
    refreshElements();

    if (T.addTokenButton && T.addTokenButton.dataset.homebrewGodTokensConnected !== "yes") {
      T.addTokenButton.dataset.homebrewGodTokensConnected = "yes";
      T.addTokenButton.addEventListener("click", addToken);
    }

    if (T.saveTokenScaleButton && T.saveTokenScaleButton.dataset.homebrewGodScaleConnected !== "yes") {
      T.saveTokenScaleButton.dataset.homebrewGodScaleConnected = "yes";
      T.saveTokenScaleButton.addEventListener("click", saveTokenScale);
    }

    if (T.tokenMediumSizeInput && T.tokenMediumSizeInput.dataset.homebrewGodPreviewConnected !== "yes") {
      T.tokenMediumSizeInput.dataset.homebrewGodPreviewConnected = "yes";

      T.tokenMediumSizeInput.addEventListener("input", function () {
        const mediumSize = clampMediumSize(T.tokenMediumSizeInput.value);
        updateScaleNumber(mediumSize);
        showMapScalePreview(mediumSize, "Medium");
      });

      T.tokenMediumSizeInput.addEventListener("change", function () {
        const mediumSize = clampMediumSize(T.tokenMediumSizeInput.value);
        showMapScalePreview(mediumSize, "Medium");
      });
    }

    if (
      T.tokenElevationInput &&
      T.tokenElevationInput.dataset
        .homebrewGodElevationConnected !== "yes"
    ) {
      T.tokenElevationInput.dataset
        .homebrewGodElevationConnected = "yes";
      T.tokenElevationInput.addEventListener(
        "change",
        function () {
          T.tokenElevationInput.value =
            String(normalizeElevation(
              T.tokenElevationInput.value
            ));
        }
      );
    }

    if (
      T.tokenMovementSpeedInput &&
      T.tokenMovementSpeedInput.dataset
        .homebrewGodMovementSpeedConnected !== "yes"
    ) {
      T.tokenMovementSpeedInput.dataset
        .homebrewGodMovementSpeedConnected = "yes";
      T.tokenMovementSpeedInput.addEventListener("change", function () {
        T.tokenMovementSpeedInput.value = String(
          normalizeBaseMovementSpeed(T.tokenMovementSpeedInput.value)
        );
      });
    }
  }


// =====================================================
// TOKENS SECTION 6 — SIZE / SCALE LOGIC
// =====================================================

  function getMediumSize(room) {
    const direct = room && Number(room.tokenMediumSize);
    const nested = room && room.tokenScale && Number(room.tokenScale.mediumSize);

    if (Number.isFinite(direct)) {
      return clampMediumSize(direct);
    }

    if (Number.isFinite(nested)) {
      return clampMediumSize(nested);
    }

    return 64;
  }

  function getTokenPixelSize(token, room) {
    const mediumSize = getMediumSize(room || {});
    const sizeCategory = normalizeSizeCategory(token.sizeCategory || token.creatureSize || "medium");
    const multiplier = SIZE_MULTIPLIERS[sizeCategory] || 1;

    return Math.round(mediumSize * multiplier);
  }

  function updateScaleControlsFromRoom(room) {
    refreshElements();

    const mediumSize = getMediumSize(room || {});

    if (T.tokenMediumSizeInput) {
      T.tokenMediumSizeInput.value = String(mediumSize);
    }

    updateScaleNumber(mediumSize);
  }

  function updateScaleNumber(mediumSizeValue) {
    refreshElements();

    const mediumSize = clampMediumSize(mediumSizeValue);

    if (T.tokenMediumSizeValue) {
      T.tokenMediumSizeValue.textContent = String(mediumSize);
    }
  }


// =====================================================
// TOKENS SECTION 7 — MAP SCALE PREVIEW
// =====================================================

  function removeMapScalePreview() {
    refreshElements();

    if (scalePreviewHideTimer) {
      clearTimeout(scalePreviewHideTimer);
      scalePreviewHideTimer = null;
    }

    if (!T.tokenLayer) {
      return;
    }

    const oldCircle = T.tokenLayer.querySelector(".hg-map-scale-preview");
    const oldLabel = T.tokenLayer.querySelector(".hg-map-scale-label");

    if (oldCircle) oldCircle.remove();
    if (oldLabel) oldLabel.remove();
  }

  function showMapScalePreview(mediumSize, labelName = "Medium") {
    refreshElements();

    const layer = prepareTokenLayer();

    if (!layer) {
      return;
    }

    if (scalePreviewHideTimer) {
      clearTimeout(scalePreviewHideTimer);
      scalePreviewHideTimer = null;
    }

    const cleanSize = clampMediumSize(mediumSize);

    let circle = layer.querySelector(".hg-map-scale-preview");
    let label = layer.querySelector(".hg-map-scale-label");

    if (!circle) {
      circle = document.createElement("div");
      circle.className = "hg-map-scale-preview";
      layer.appendChild(circle);
    }

    if (!label) {
      label = document.createElement("div");
      label.className = "hg-map-scale-label";
      layer.appendChild(label);
    }

    circle.style.width = cleanSize + "px";
    circle.style.height = cleanSize + "px";

    label.style.setProperty("--preview-radius", (cleanSize / 2) + "px");
    label.textContent = labelName + " " + cleanSize + "px";

    setStatus("Scale preview: " + labelName + " " + cleanSize + "px. Save when it fits one square.");
  }

  function hideMapScalePreviewSoon() {
    if (scalePreviewHideTimer) {
      clearTimeout(scalePreviewHideTimer);
    }

    scalePreviewHideTimer = setTimeout(function () {
      removeMapScalePreview();
    }, 900);
  }


// =====================================================
// TOKENS SECTION 8 — TOKEN SUBCOLLECTION DATA / LISTENER
// =====================================================

  function normalizeToken(rawToken) {
    const token = normalizeTokenPrivacy(rawToken || {});
    const cleanSizeCategory = normalizeSizeCategory(token.sizeCategory || token.creatureSize || "medium");
    const maximumHp = Math.max(
      0,
      Math.round(
        safeNumber(
          token.maxHp ?? token.hp?.maximum,
          0
        )
      )
    );
    const currentHp = Math.max(
      0,
      Math.min(
        maximumHp || Number.MAX_SAFE_INTEGER,
        Math.round(
          safeNumber(
            token.currentHp ?? token.hp?.current,
            maximumHp
          )
        )
      )
    );
    const armorClass = Math.max(
      0,
      Math.round(
        safeNumber(
          token.armorClass ?? token.ac,
          0
        )
      )
    );
    const elevation =
      getTokenElevation(token);

    return {
      ...token,
      id: token.id,
      name: token.name || "Token",
      type: safeTokenType(token.type),
      x: clampPercent(token.x),
      y: clampPercent(token.y),
      sizeCategory: cleanSizeCategory,
      creatureSize: cleanSizeCategory,
      currentHp,
      maxHp: maximumHp,
      hp: {
        current: currentHp,
        maximum: maximumHp
      },
      armorClass,
      ac: armorClass,
      dexterity: Math.max(
        0,
        Math.round(
          safeNumber(
            token.dexterity ??
            token.linkedCharacter?.dexterity ??
            token.linkedMonster?.dexterity,
            10
          )
        )
      ),
      initiativeBonus: Math.round(
        safeNumber(
          token.initiativeBonus ??
          token.linkedCharacter?.initiativeBonus ??
          token.linkedMonster?.initiativeBonus,
          0
        )
      ),
      movementSpeed: readTokenBaseSpeed(token),
      baseSpeed: readTokenBaseSpeed(token),
      movementSpeeds: {
        walk: readTokenBaseSpeed(token),
        ...(token.movementSpeeds && typeof token.movementSpeeds === "object"
          ? token.movementSpeeds
          : {})
      },
      // Copied actor metadata is not canonical token write authority.
      ownerUid: token.ownerUid ?? null,
      elevation,
      elevationFeet: elevation,
      linkedCharacterId: getTokenCharacterLink(token),
      mapMode: token.mapMode || "single",
      tileKey: token.tileKey || null,
      sceneId: String(token.sceneId || "").trim() || null,
      floorId: String(token.floorId || "").trim() || null,
      heightAboveFloor: Number.isFinite(Number(token.heightAboveFloor))
        ? normalizeElevation(token.heightAboveFloor)
        : null,
      visibility: normalizeTokenVisibility(token.visibility),
      vision: normalizeTokenVision(token)
    };
  }

  function tokenDocumentReference(roomCode, tokenOrId) {
    const token = typeof tokenOrId === "object"
      ? tokenOrId
      : tokenCache.find((entry) => String(entry.id) === String(tokenOrId));
    return deps.doc(
      deps.db,
      "rooms",
      roomCode,
      tokenCollectionForRecord(token || {}),
      String(token?.id || tokenOrId)
    );
  }

  function rebuildTokenCache() {
    const byId = new Map();
    publicTokenCache.forEach((token) => byId.set(String(token.id), token));
    privateTokenCache.forEach((token) => byId.set(String(token.id), token));
    tokenCache = [...byId.values()];
  }

  function renderTokenSnapshot(roomCode) {
    if (
      tokenRoomCode !== roomCode ||
      (deps.getCurrentRoomCode && deps.getCurrentRoomCode() !== roomCode)
    ) {
      return;
    }
    rebuildTokenCache();
    if (selectedTokenId && !tokenCache.some((token) => token.id === selectedTokenId)) {
      clearSelection("token-removed");
    } else if (selectedTokenId) {
      notifySelection("token-updated");
    }
    scheduledTokenRenderRoomCode = roomCode;
    if (scheduledTokenRender) return;
    const requestFrame = globalThis.requestAnimationFrame || ((callback) => globalThis.setTimeout(callback, 0));
    scheduledTokenRender = requestFrame(() => {
      const requestedRoomCode = scheduledTokenRenderRoomCode;
      scheduledTokenRender = null;
      scheduledTokenRenderRoomCode = "";
      if (
        tokenRoomCode !== requestedRoomCode ||
        (deps.getCurrentRoomCode && deps.getCurrentRoomCode() !== requestedRoomCode)
      ) return;
      render(
        deps.getCurrentRoomData
          ? deps.getCurrentRoomData()
          : lastRenderedRoom || {}
      );
    });
  }

  function getRoomTokens() {
    return tokenCache.map(function (token) {
      return normalizeToken(token);
    });
  }

  function getSelectedToken() {
    if (!selectedTokenId) return null;
    return getRoomTokens().find((token) => token.id === selectedTokenId) || null;
  }

  function notifySelection(reason = "selection") {
    const selected = getSelectedToken();
    selectionSubscribers.forEach((subscriber) => subscriber(selected, reason));
  }

  function setSelectedToken(tokenOrId, reason = "selection") {
    const nextId = typeof tokenOrId === "string"
      ? String(tokenOrId).trim()
      : String(tokenOrId?.id || tokenOrId?.tokenId || "").trim();
    if (nextId === selectedTokenId) {
      notifySelection(reason === "selection" ? "refresh" : reason);
      return getSelectedToken();
    }
    selectedTokenId = nextId || null;
    if (T.tokenLayer) {
      T.tokenLayer.querySelectorAll(".hg-token[data-token-id]").forEach((element) => {
        const selected = element.dataset.tokenId === selectedTokenId;
        element.classList.toggle("is-selected", selected);
        element.setAttribute("aria-pressed", String(selected));
      });
    }
    notifySelection(reason);
    return getSelectedToken();
  }

  function clearSelection(reason = "cleared") {
    if (!selectedTokenId) return false;
    selectedTokenId = null;
    if (T.tokenLayer) {
      T.tokenLayer.querySelectorAll(".hg-token.is-selected").forEach((element) => {
        element.classList.remove("is-selected");
        element.setAttribute("aria-pressed", "false");
      });
    }
    notifySelection(reason);
    return true;
  }

  function subscribeSelection(subscriber) {
    if (typeof subscriber !== "function") return () => {};
    selectionSubscribers.add(subscriber);
    subscriber(getSelectedToken(), "subscribe");
    return () => selectionSubscribers.delete(subscriber);
  }

  function getCharacterLinkedToken(
    characterOrId,
    { currentViewOnly = true, requireControl = false } = {}
  ) {
    const characterId = typeof characterOrId === "string"
      ? String(characterOrId).trim()
      : getLinkedCharacterId(characterOrId);
    const room = deps.getCurrentRoomData
      ? deps.getCurrentRoomData()
      : lastRenderedRoom || {};

    if (!characterId) {
      return null;
    }

    const candidates=getRoomTokens().filter((token) => (
      String(token.linkedCharacterId || "").trim() ===
        characterId &&
      (!requireControl||canControlToken(token,{isDm:deps.getCurrentIsDM?.()===true,userUid:deps.getCurrentUserUid?.()})) &&
      (
        currentViewOnly !== true ||
        tokenMatchesCurrentView(token, room)
      )
    ));
    return (requireControl?candidates.find(token=>token.id===selectedTokenId):null)||candidates[0]||null;
  }

  async function loadCharacterLinkedToken(
    characterOrId,
    { currentViewOnly = true, requireControl = false } = {}
  ) {
    const cached = getCharacterLinkedToken(
      characterOrId,
      { currentViewOnly, requireControl }
    );

    if (cached) return cached;

    const roomCode = deps.getCurrentRoomCode
      ? deps.getCurrentRoomCode()
      : "";

    if (
      !roomCode ||
      !deps.getDocs ||
      !deps.collection
    ) {
      return null;
    }

    const lookupUser=deps.getCurrentUserUid?.(),lookupIsDm=deps.getCurrentIsDM?.()===true;
    const collectionNames = lookupIsDm
      ? ["tokens", "dmTokens"]
      : ["tokens"];
    const snapshots = await Promise.all(collectionNames.map((collectionName) => (
      deps.getDocs(deps.collection(deps.db, "rooms", roomCode, collectionName))
    )));
    if(deps.getCurrentRoomCode?.()!==roomCode||deps.getCurrentUserUid?.()!==lookupUser||(deps.getCurrentIsDM?.()===true)!==lookupIsDm)throw new Error('The room or account changed while finding the caster.');
    tokenCache = snapshots.flatMap((snapshot, index) => snapshot.docs.map(
      (tokenDoc) => normalizeToken(normalizeTokenPrivacy({
        ...tokenDoc.data(),
        id: tokenDoc.id
      }, collectionNames[index]))
    ));

    const current=getCharacterLinkedToken(characterOrId,{currentViewOnly,requireControl});
    if(!current&&requireControl&&getCharacterLinkedToken(characterOrId,{currentViewOnly}))throw new Error('This character’s mapped tokens are controlled by another account. Ask the DM to grant token control or place a token you own.');
    return current;
  }

  function stopTokenListener() {
    realtimeListeners.stop("tokens");
    realtimeListeners.stop("dmTokens");
    tokenRoomCode = null;
    tokenListenerIsDm = false;
    tokenCache = [];
    publicTokenCache = [];
    privateTokenCache = [];
    renderedTokenElements.forEach((element) => element.remove());
    renderedTokenElements.clear();
  }

  function startTokenListenerForRoom(roomCode) {
    if (!roomCode) {
      if (tokenTestMode) return;
      stopTokenListener();
      return;
    }

    tokenTestMode = false;
    const shouldReadPrivateTokens = deps.getCurrentIsDM?.() === true;

    if (
      realtimeListeners.has(
        "tokens",
        roomCode
      ) &&
      tokenListenerIsDm === shouldReadPrivateTokens
    ) {
      return;
    }

    if (tokenRoomCode && tokenRoomCode !== roomCode) {
      clearSelection("room-change");
    }
    stopTokenListener();

    tokenRoomCode = roomCode;
    tokenListenerIsDm = shouldReadPrivateTokens;

    realtimeListeners.connect(
      "tokens",
      roomCode,
      ({ fail, isCurrent }) => {
        return deps.onSnapshot(
          deps.collection(deps.db, "rooms", roomCode, "tokens"),
          function (snapshot) {
            if (
              !isCurrent() ||
              tokenRoomCode !== roomCode ||
              (
                deps.getCurrentRoomCode &&
                deps.getCurrentRoomCode() !== roomCode
              )
            ) {
              return;
            }

            publicTokenCache = snapshot.docs.map(function (tokenDoc) {
              return normalizeToken(normalizeTokenPrivacy({
                ...tokenDoc.data(),
                id: tokenDoc.id
              }, "tokens"));
            });
            renderTokenSnapshot(roomCode);
          },
          function (error) {
            if (!isCurrent()) {
              return;
            }

            fail(error);

            console.error(
              "Could not load room tokens:",
              error
            );
          }
        );
      }
    );

    if (shouldReadPrivateTokens) {
      realtimeListeners.connect(
        "dmTokens",
        roomCode,
        ({ fail, isCurrent }) => deps.onSnapshot(
          deps.collection(deps.db, "rooms", roomCode, "dmTokens"),
          function (snapshot) {
            if (!isCurrent() || tokenRoomCode !== roomCode) return;
            privateTokenCache = snapshot.docs.map((tokenDoc) => normalizeToken(
              normalizeTokenPrivacy({
                ...tokenDoc.data(),
                id: tokenDoc.id
              }, "dmTokens")
            ));
            renderTokenSnapshot(roomCode);
          },
          function (error) {
            if (!isCurrent()) return;
            fail(error);
            console.error("Could not load DM-only room tokens:", error);
          }
        )
      );
    }
  }

  function getCurrentTokenTarget(room) {
    const safeRoom = room || {};
    const activeFloor = deps.getActiveFloorContext?.();
    if (activeFloor?.sceneId && activeFloor?.floorId) {
      return {
        mapMode: "single",
        tileKey: null,
        sceneId: activeFloor.sceneId,
        floorId: activeFloor.floorId,
        baseElevation: normalizeElevation(activeFloor.baseElevation)
      };
    }
    const tiles = deps.getPuzzleTiles ? deps.getPuzzleTiles(safeRoom) : [];
    const viewMode = deps.getPuzzleViewMode ? deps.getPuzzleViewMode(safeRoom) : "board";
    const activeTile = deps.getActivePuzzleTile ? deps.getActivePuzzleTile(safeRoom) : null;

    if (tiles.length > 0 && viewMode !== "single") {
      if (viewMode === "focus" && activeTile) {
        return {
          mapMode: "puzzle",
          tileKey: activeTile.key
        };
      }

      return {
        mapMode: "puzzle",
        tileKey: null
      };
    }

    const currentMap = deps.buildMapFromRoomFields
      ? deps.buildMapFromRoomFields(safeRoom)
      : null;

    if (currentMap && currentMap.url) {
      return {
        mapMode: "single",
        tileKey: null
      };
    }

    return {
      mapMode: null,
      tileKey: null
    };
  }

  function tokenMatchesCurrentView(token, room) {
    const target = getCurrentTokenTarget(room);

    if (!target.mapMode) {
      return false;
    }

    if (target.sceneId && target.floorId) {
      return tokenMatchesFloor(token, target);
    }

    if (token.sceneId || token.floorId) {
      return false;
    }

    if ((token.mapMode || "single") !== target.mapMode) {
      return false;
    }

    if (target.mapMode === "puzzle") {
      if (target.tileKey) {
        return token.tileKey === target.tileKey;
      }

      return !token.tileKey;
    }

    return target.mapMode === "single";
  }


// =====================================================
// TOKENS SECTION 9 — TOKEN LAYER / MAP CONTAINER
// =====================================================

  function getTokenContainerForCurrentView() {
    refreshElements();

    if (T.puzzleMapBoard && !T.puzzleMapBoard.classList.contains("hidden")) {
      return T.puzzleMapBoard;
    }

    if (T.battleMapViewer && !T.battleMapViewer.classList.contains("hidden")) {
      return T.battleMapViewer;
    }

    return T.battleMapSurface || T.battleMapViewer || T.puzzleMapBoard || null;
  }

  function prepareTokenLayer() {
    refreshElements();

    if (!T.tokenLayer) {
      console.warn("Homebrew God tokens: tokenLayer was not found.");
      return null;
    }

    const container = getTokenContainerForCurrentView();

    if (!container) {
      console.warn("Homebrew God tokens: no map container found.");
      return null;
    }

    const computedPosition = window.getComputedStyle(container).position;

    if (computedPosition === "static") {
      container.style.position = "relative";
    }

    if (T.tokenLayer.parentNode !== container) {
      container.appendChild(T.tokenLayer);
    }

    T.tokenLayer.style.position = "absolute";
    T.tokenLayer.style.left = "0";
    T.tokenLayer.style.top = "0";
    T.tokenLayer.style.width = "100%";
    T.tokenLayer.style.height = "100%";
    T.tokenLayer.style.pointerEvents = "none";
    T.tokenLayer.style.zIndex = "300";

    return T.tokenLayer;
  }


// =====================================================
// TOKENS SECTION 10 — TOKEN RENDERING
// =====================================================

  function positionTokenElement(tokenEl, token, room) {
    const size = getTokenPixelSize(token, room || {});
    const x = clampPercent(token.x);
    const y = clampPercent(token.y);

    tokenEl.style.width = size + "px";
    tokenEl.style.height = size + "px";
    tokenEl.style.left = "calc(" + x + "% - " + (size / 2) + "px)";
    tokenEl.style.top = "calc(" + y + "% - " + (size / 2) + "px)";
    const visualZ = elevationToVisualPixels(token.elevation);
    tokenEl.dataset.visualZ = String(visualZ);
    tokenEl.style.setProperty("--hg-token-visual-z", `${visualZ}px`);
    tokenEl.style.zIndex = String(getTokenDepthSortValue({
      y: y * 10,
      elevation: token.elevation
    }));
  }

  function render(room) {
    refreshElements();
    ensureStyles();
    connectControls();

    const safeRoom = room || (deps.getCurrentRoomData ? deps.getCurrentRoomData() : {}) || {};
    const roomCode = deps.getCurrentRoomCode ? deps.getCurrentRoomCode() : null;

    lastRenderedRoom = safeRoom;

    startTokenListenerForRoom(roomCode);
    updateScaleControlsFromRoom(safeRoom);

    if (activeTokenDrag) {
      return;
    }

    const layer = prepareTokenLayer();

    if (!layer) {
      return;
    }

    const isDM = deps.getCurrentIsDM ? deps.getCurrentIsDM() : false;
    const pendingMovement = deps.getPendingMovement
      ? deps.getPendingMovement()
      : null;

    const visibleTokens = getRoomTokens().filter(function (token) {
      return token.activationState !== "pending" && tokenMatchesCurrentView(token, safeRoom);
    });
    const visibleTokenIds = new Set(visibleTokens.map((token) => String(token.id)));

    tokenRenderMetrics.passes += 1;
    renderedTokenElements.forEach((element, tokenId) => {
      if (visibleTokenIds.has(tokenId) && element.parentElement === layer) return;
      element.remove();
      renderedTokenElements.delete(tokenId);
      tokenRenderMetrics.removed += 1;
    });

    if (selectedTokenId && !visibleTokens.some((token) => token.id === selectedTokenId)) {
      clearSelection("floor-hidden");
    }

    visibleTokens.forEach(function (token) {
      const renderedToken =
        pendingMovement?.tokenId === token.id &&
        pendingMovement?.endPosition
          ? {
              ...token,
              x: pendingMovement.endPosition.x,
              y: pendingMovement.endPosition.y
            }
          : token;
      const gameplayEffects = deps.getGameplayEffectsForToken
        ? deps.getGameplayEffectsForToken(token.id) || []
        : [];
      const effectiveStats = deps.getEffectiveTokenStats
        ? deps.getEffectiveTokenStats(token) || {}
        : {};
      const movementMode = deps.getTokenMovementMode
        ? deps.getTokenMovementMode(token)
        : (isDM ? "free" : "blocked");
      const renderKey = JSON.stringify({
        token,
        renderedPosition: {
          x: renderedToken.x,
          y: renderedToken.y
        },
        mediumSize: getMediumSize(safeRoom),
        gameplayEffects: gameplayEffects.map((entry) => ({
          id: entry.id || "",
          name: entry.name || "",
          icon: entry.icon || ""
        })),
        effectiveArmorClass: effectiveStats.armorClass ?? null,
        movementMode,
        isDM
      });
      const existingTokenElement = renderedTokenElements.get(String(token.id));

      if (existingTokenElement?.__homebrewGodRenderKey === renderKey) {
        existingTokenElement.classList.toggle("is-selected", selectedTokenId === token.id);
        existingTokenElement.setAttribute("aria-pressed", String(selectedTokenId === token.id));
        tokenRenderMetrics.reused += 1;
        return;
      }

      if (existingTokenElement) {
        existingTokenElement.remove();
        renderedTokenElements.delete(String(token.id));
        tokenRenderMetrics.replaced += 1;
      }

      const tokenEl = document.createElement("div");
      tokenEl.className = "hg-token hg-token-" + token.type;
      tokenEl.dataset.tokenId = token.id;
      tokenEl.dataset.tokenName = token.name || "Token";
      tokenEl.dataset.tokenType = token.type;
      tokenEl.dataset.tokenVisibility = token.visibility;
      tokenEl.dataset.tokenSizeCategory = token.sizeCategory;
      tokenEl.dataset.tokenElevation =
        String(token.elevation);
      tokenEl.dataset.sceneId = token.sceneId || "";
      tokenEl.dataset.floorId = token.floorId || "";
      tokenEl.dataset.linkedCharacterId =
        token.linkedCharacterId || "";
      tokenEl.__homebrewGodRenderKey = renderKey;
      tokenEl.title = `${token.name || "Token"} · ${
        formatElevation(token.elevation)
      }${tokenIsDmOnly(token) ? " · DM-only" : ""}`;
      tokenEl.tabIndex = 0;
      tokenEl.setAttribute("role", "button");
      tokenEl.setAttribute("aria-label", `Select ${token.name || "token"}`);
      tokenEl.setAttribute("aria-pressed", String(selectedTokenId === token.id));
      tokenEl.classList.toggle("is-selected", selectedTokenId === token.id);
      tokenEl.classList.toggle("is-dm-only", tokenIsDmOnly(token));
      tokenEl.classList.toggle(
        "is-elevated",
        token.elevation > 0
      );
      tokenEl.classList.toggle(
        "is-below-ground",
        token.elevation < 0
      );
      tokenEl.style.setProperty(
        "--hg-token-elevation-shadow-offset",
        `${Math.min(
          28,
          8 + Math.abs(token.elevation) / 5
        )}px`
      );

      positionTokenElement(tokenEl, renderedToken, safeRoom);

      if (token.imageUrl) {
        const img = document.createElement("img");
        img.src = token.imageUrl;
        img.alt = token.name || "Token";
        tokenEl.appendChild(img);
      } else {
        const fallback = document.createElement("div");
        fallback.className = "hg-token-fallback";
        fallback.textContent = String(token.name || "?").trim().charAt(0).toUpperCase() || "?";
        tokenEl.appendChild(fallback);
      }

      const sizeBadge = document.createElement("div");
      sizeBadge.className = "hg-token-size-badge";
      sizeBadge.textContent = sizeCategoryLabel(token.sizeCategory);
      tokenEl.appendChild(sizeBadge);

      if (tokenIsDmOnly(token)) {
        const privacyBadge = document.createElement("div");
        privacyBadge.className = "hg-token-privacy-badge";
        privacyBadge.textContent = "DM";
        privacyBadge.title = "Secure DM-only token";
        tokenEl.appendChild(privacyBadge);
      }

      if (token.elevation !== 0) {
        const elevationBadge =
          document.createElement("div");
        elevationBadge.className =
          "hg-token-elevation-badge";
        elevationBadge.textContent =
          token.elevation > 0
            ? `↑ ${token.elevation} ft`
            : `↓ ${Math.abs(token.elevation)} ft`;
        tokenEl.appendChild(elevationBadge);
      }

      if (gameplayEffects.length > 0) {
        const effects = document.createElement("div");
        effects.className = "hg-token-effects";
        effects.setAttribute(
          "aria-label",
          `Active effects: ${gameplayEffects.map((entry) => entry.name).join(", ")}`
        );
        gameplayEffects.slice(0, 3).forEach((entry) => {
          const badge = document.createElement("span");
          badge.className = "hg-token-effect-badge";
          badge.textContent = entry.icon || "◆";
          badge.title = entry.name || "Effect";
          effects.appendChild(badge);
        });
        if (gameplayEffects.length > 3) {
          const more = document.createElement("span");
          more.className = "hg-token-effect-badge";
          more.textContent = `+${gameplayEffects.length - 3}`;
          more.title = `${gameplayEffects.length - 3} more active effects`;
          effects.appendChild(more);
        }
        tokenEl.appendChild(effects);
      }

      const label = document.createElement("div");
      label.className = "hg-token-label";
      label.textContent = token.name || "Token";
      tokenEl.appendChild(label);

      const tokenStats = [];
      const effectiveArmorClass = Number.isFinite(Number(effectiveStats.armorClass))
        ? Number(effectiveStats.armorClass)
        : token.armorClass;

      if (
        token.display?.hpText === true &&
        token.maxHp > 0
      ) {
        tokenStats.push(
          "HP " +
          token.currentHp +
          "/" +
          token.maxHp
        );
      }

      if (
        token.display?.ac === true &&
        effectiveArmorClass > 0
      ) {
        tokenStats.push(
          "AC " + effectiveArmorClass
        );
      }

      if (tokenStats.length > 0) {
        const stats =
          document.createElement("div");

        stats.className =
          "hg-token-stats";

        stats.textContent =
          tokenStats.join(" · ");

        tokenEl.appendChild(stats);
      }

      tokenEl.dataset.movementMode = movementMode;
      tokenEl.classList.toggle(
        "hg-token-movable",
        movementMode !== "blocked"
      );

      tokenEl.addEventListener("pointerdown", function (event) {
        if (event.target.closest(".hg-token-delete, .hg-token-elevation-controls")) return;
        if (typeof deps.canStartTokenDrag !== "function" || deps.canStartTokenDrag(token)) {
          setSelectedToken(token.id, "pointer");
        }
        if (movementMode !== "blocked") startTokenDrag(event, token, tokenEl);
      });

      tokenEl.addEventListener("click", function (event) {
        if (event.target.closest(".hg-token-delete, .hg-token-elevation-controls")) return;
        setSelectedToken(token.id);
      });
      tokenEl.addEventListener("keydown", function (event) {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        setSelectedToken(token.id, "keyboard");
      });

      if (isDM) {
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "hg-token-delete";
        deleteButton.textContent = "×";
        deleteButton.title = "Delete token";

        deleteButton.addEventListener("click", function (event) {
          event.stopPropagation();
          deleteToken(token.id);
        });

        tokenEl.appendChild(deleteButton);

        const elevationControls =
          document.createElement("div");
        elevationControls.className =
          "hg-token-elevation-controls";
        elevationControls.setAttribute(
          "aria-label",
          `Change ${token.name || "token"} elevation`
        );

        [-5, 5].forEach((change) => {
          const button =
            document.createElement("button");
          button.type = "button";
          button.textContent =
            change > 0 ? "+" : "−";
          button.title = `${
            change > 0 ? "Raise" : "Lower"
          } token 5 ft`;
          button.setAttribute(
            "aria-label",
            button.title
          );
          button.addEventListener(
            "click",
            function (event) {
              event.stopPropagation();
              updateTokenElevation(
                token.id,
                token.elevation + change
              );
            }
          );
          elevationControls.appendChild(button);
        });

        tokenEl.appendChild(elevationControls);
      }

      renderedTokenElements.set(String(token.id), tokenEl);
      tokenRenderMetrics.created += 1;
      layer.appendChild(tokenEl);
    });

    document.dispatchEvent(
      new CustomEvent(
        "homebrewgod:tokens-rendered",
        {
          detail: {
            count: visibleTokens.length
          }
        }
      )
    );
    deps.onTokensChanged?.(getRoomTokens());
  }


// =====================================================
// TOKENS SECTION 11 — SCALE SAVE
// Scale still lives on the room doc.
// This rarely changes, so it is okay if the room updates here.
// =====================================================

  async function saveTokenScale() {
    try {
      refreshElements();

      const roomCode = deps.getCurrentRoomCode ? deps.getCurrentRoomCode() : null;
      const roomData = deps.getCurrentRoomData ? deps.getCurrentRoomData() : null;
      const isDM = deps.getCurrentIsDM ? deps.getCurrentIsDM() : false;

      if (!roomCode) {
        alert("Open a room first.");
        return;
      }

      if (!isDM) {
        alert("Only the DM can change token scale.");
        return;
      }

      const mediumSize = clampMediumSize(T.tokenMediumSizeInput ? T.tokenMediumSizeInput.value : 64);

      const newRoomData = {
        ...(roomData || {}),
        tokenMediumSize: mediumSize,
        tokenScale: {
          ...((roomData && roomData.tokenScale) || {}),
          mediumSize: mediumSize,
          updatedAtMillis: Date.now()
        }
      };

      if (deps.setCurrentRoomData) {
        deps.setCurrentRoomData(newRoomData);
      }

      await deps.updateDoc(deps.doc(deps.db, "rooms", roomCode), {
        tokenMediumSize: mediumSize,
        tokenScale: {
          mediumSize: mediumSize,
          updatedAtMillis: Date.now()
        },
        updatedAt: deps.serverTimestamp()
      });

      render(newRoomData);
      showMapScalePreview(mediumSize, "Saved Medium");
      hideMapScalePreviewSoon();
      setStatus("Medium token size saved at " + mediumSize + "px.");
    } catch (error) {
      console.error(error);
      alert(error.message);
    }
  }


// =====================================================
// TOKENS SECTION 12 — ADD / DELETE TOKEN
// Uses rooms/{roomCode}/tokens/{tokenId}
// =====================================================

  async function addToken() {
    try {
      refreshElements();

      const roomCode = deps.getCurrentRoomCode ? deps.getCurrentRoomCode() : null;
      const roomData = deps.getCurrentRoomData ? deps.getCurrentRoomData() : null;
      const isDM = deps.getCurrentIsDM ? deps.getCurrentIsDM() : false;

      if (!roomCode) {
        alert("Open a room first.");
        return;
      }

      if (!isDM) {
        alert("Only the DM can add tokens.");
        return;
      }

      const target = getCurrentTokenTarget(roomData || {});

      if (!target.mapMode) {
        alert("Load a battle map or puzzle map first.");
        return;
      }

      const file = T.tokenImageUploadInput ? T.tokenImageUploadInput.files[0] : null;

      if (!file) {
        alert("Choose a token image first.");
        return;
      }

      const name = T.tokenNameInput && T.tokenNameInput.value.trim()
        ? T.tokenNameInput.value.trim()
        : "Unnamed Token";

      const type = T.tokenTypeSelect && T.tokenTypeSelect.value
        ? safeTokenType(T.tokenTypeSelect.value)
        : "object";

      const sizeCategory = T.tokenSizeSelect && T.tokenSizeSelect.value
        ? normalizeSizeCategory(T.tokenSizeSelect.value)
        : "medium";
      const elevation = normalizeElevation(
        T.tokenElevationInput?.value
      );
      const movementSpeed = normalizeBaseMovementSpeed(
        T.tokenMovementSpeedInput?.value
      );
      const visibility = T.tokenDmOnlyInput?.checked === true ? "dm" : "shared";

      if (T.tokenElevationInput) {
        T.tokenElevationInput.value =
          String(elevation);
      }

      if (!deps.uploadImage) {
        alert("Token uploader is not connected.");
        return;
      }

      removeMapScalePreview();
      setStatus("Uploading token...");

      if (T.addTokenButton) {
        T.addTokenButton.disabled = true;
      }

      const cloudinaryResult = await deps.uploadImage(file);
      const mediumSize = getMediumSize(roomData || {});

      const newToken = {
        name,
        type,
        visibility,
        imageUrl: cloudinaryResult.secure_url,
        publicId: cloudinaryResult.public_id,
        x: 50,
        y: 50,
        mapMode: target.mapMode,
        tileKey: target.tileKey,
        sizeCategory,
        creatureSize: sizeCategory,
        elevation,
        elevationFeet: elevation,
        ...(target.sceneId ? {
          sceneId: target.sceneId,
          floorId: target.floorId,
          heightAboveFloor: elevation - target.baseElevation
        } : {}),
        movementSpeed,
        baseSpeed: movementSpeed,
        size: Math.round(mediumSize * (SIZE_MULTIPLIERS[sizeCategory] || 1)),
        sheetId: null,
        display: {
          name: true,
          hpBar: false,
          hpText: false,
          ac: false,
          conditions: true,
          initiative: false
        },
        createdAtMillis: Date.now(),
        updatedAtMillis: Date.now(),
        createdAt: deps.serverTimestamp(),
        updatedAt: deps.serverTimestamp()
      };

      await deps.addDoc(
        deps.collection(
          deps.db,
          "rooms",
          roomCode,
          tokenCollectionForVisibility(visibility)
        ),
        newToken
      );

      if (T.tokenNameInput) {
        T.tokenNameInput.value = "";
      }

      if (T.tokenImageUploadInput) {
        T.tokenImageUploadInput.value = "";
      }

      if (T.tokenElevationInput) {
        T.tokenElevationInput.value = "0";
      }

      if (T.tokenMovementSpeedInput) {
        T.tokenMovementSpeedInput.value = "30";
      }

      if (T.tokenDmOnlyInput) {
        T.tokenDmOnlyInput.checked = false;
      }

      setStatus(sizeCategoryLabel(sizeCategory) + " token added.");
    } catch (error) {
      console.error(error);
      setStatus("Token upload failed.");
      alert(error.message);
    } finally {
      refreshElements();

      if (T.addTokenButton) {
        T.addTokenButton.disabled = false;
      }
    }
  }

  async function createCharacterLinkedToken(
    character,
    {allowPlaceholder=false} = {}
  ) {
    const roomCode =
      deps.getCurrentRoomCode
        ? deps.getCurrentRoomCode()
        : null;

    const roomData =
      deps.getCurrentRoomData
        ? deps.getCurrentRoomData()
        : null;

    const isDM =
      deps.getCurrentIsDM
        ? deps.getCurrentIsDM()
        : false;

    if (!roomCode) {
      throw new Error(
        "Open a room before creating a linked token."
      );
    }

    if (!isDM) {
      throw new Error(
        "Only the DM can create character-linked tokens."
      );
    }

    const fields =
      getCharacterLinkedTokenFields(
        character,
        roomData || {}
      );

    if (!fields.characterId) {
      throw new Error(
        "Save the character before creating its linked token."
      );
    }

    if (!fields.portrait.url && !allowPlaceholder) {
      throw new Error(
        "Add and save a character portrait before creating its linked token."
      );
    }

    const target =
      getCurrentTokenTarget(
        roomData || {}
      );

    if (!target.mapMode) {
      throw new Error(
        "Load a battle map or puzzle map before creating the linked token."
      );
    }

    const timestampMillis = Date.now();

    const newToken = {
      ...buildCharacterLinkedTokenPatch(
        character,
        roomData || {}
      ),
      type: "player",
      visibility: "shared",
      x: 50,
      y: 50,
      elevation: 0,
      elevationFeet: target.sceneId ? target.baseElevation : 0,
      ...(target.sceneId ? {
        sceneId: target.sceneId,
        floorId: target.floorId,
        elevation: target.baseElevation,
        heightAboveFloor: 0
      } : {}),
      mapMode: target.mapMode,
      tileKey: target.tileKey,
      display: {
        name: true,
        hpBar: true,
        hpText: true,
        ac: true,
        conditions: true,
        initiative: false
      },
      createdAtMillis: timestampMillis,
      updatedAtMillis: timestampMillis,
      createdAt: deps.serverTimestamp(),
      updatedAt: deps.serverTimestamp()
    };

    const createdDocument =
      await deps.addDoc(
        deps.collection(
          deps.db,
          "rooms",
          roomCode,
          "tokens"
        ),
        newToken
      );

    setStatus(
      fields.name +
      " linked token created. Character HP is authoritative."
    );

    return normalizeToken({
      ...newToken,
      id: createdDocument?.id || null
    });
  }

  async function createMonsterLinkedToken(
    monster
  ) {
    const roomCode =
      deps.getCurrentRoomCode
        ? deps.getCurrentRoomCode()
        : null;

    const roomData =
      deps.getCurrentRoomData
        ? deps.getCurrentRoomData()
        : null;

    const isDM =
      deps.getCurrentIsDM
        ? deps.getCurrentIsDM()
        : false;

    if (!roomCode) {
      throw new Error(
        "Open a room before creating a monster token."
      );
    }

    if (!isDM) {
      throw new Error(
        "Only the DM can create monster tokens."
      );
    }

    const patch =
      buildMonsterLinkedTokenPatch(
        monster,
        roomData || {}
      );

    if (!patch.linkedMonsterId) {
      throw new Error(
        "Save the monster before creating its token."
      );
    }

    const target =
      getCurrentTokenTarget(
        roomData || {}
      );

    if (!target.mapMode) {
      throw new Error(
        "Load a battle map or puzzle map before creating the monster token."
      );
    }

    const timestampMillis = Date.now();

    const newToken = {
      ...patch,
      type: "enemy",
      visibility: "shared",
      x: 50,
      y: 50,
      elevation: 0,
      elevationFeet: target.sceneId ? target.baseElevation : 0,
      ...(target.sceneId ? {
        sceneId: target.sceneId,
        floorId: target.floorId,
        elevation: target.baseElevation,
        heightAboveFloor: 0
      } : {}),
      mapMode: target.mapMode,
      tileKey: target.tileKey,
      display: {
        name: true,
        hpBar: true,
        hpText: true,
        ac: true,
        conditions: true,
        initiative: false
      },
      createdAtMillis: timestampMillis,
      updatedAtMillis: timestampMillis,
      createdAt: deps.serverTimestamp(),
      updatedAt: deps.serverTimestamp()
    };

    const createdDocument =
      await deps.addDoc(
        deps.collection(
          deps.db,
          "rooms",
          roomCode,
          "tokens"
        ),
        newToken
      );

    setStatus(
      patch.name +
      " monster token created."
    );

    return normalizeToken({
      ...newToken,
      id: createdDocument?.id || null
    });
  }

  async function createAutomationToken(spec = {}) {
    const roomCode = deps.getCurrentRoomCode?.();
    const roomData = deps.getCurrentRoomData?.() || {};
    if (!roomCode || deps.getCurrentIsDM?.() !== true) {
      throw new Error("Only the room DM can create an automated summon token.");
    }
    const expectedRoomCode = String(spec.expectedRoomCode || roomCode).trim().toUpperCase();
    const expectedUserUid = String(spec.expectedUserUid || deps.getCurrentUserUid?.() || "").trim();
    if (
      String(roomCode).toUpperCase() !== expectedRoomCode ||
      (expectedUserUid && String(deps.getCurrentUserUid?.() || "") !== expectedUserUid)
    ) {
      throw new Error("The active room or account changed before the token could be staged.");
    }
    const target = spec.mapMode
      ? {
          mapMode: String(spec.mapMode),
          tileKey: spec.tileKey ?? null,
          sceneId: spec.sceneId || null,
          floorId: spec.floorId || null,
          baseElevation: normalizeElevation(spec.baseElevation)
        }
      : getCurrentTokenTarget(roomData);
    if (!target.mapMode) throw new Error("Load a map before creating a summon token.");
    let sourcePatch = {};
    if (["monster", "character"].includes(spec.sourceType) && spec.sourceId) {
      const sourceReference = deps.doc(
        deps.db,
        "rooms",
        roomCode,
        spec.sourceType === "monster" ? "monsters" : "characters",
        String(spec.sourceId)
      );
      const sourceSnapshot = await deps.getDoc(sourceReference);
      if (!sourceSnapshot?.exists?.()) throw new Error("The selected summon source no longer exists.");
      const source = { id: String(spec.sourceId), ...(sourceSnapshot.data?.() || {}) };
      sourcePatch = spec.sourceType === "monster"
        ? buildMonsterLinkedTokenPatch(source, roomData)
        : buildCharacterLinkedTokenPatch(source, roomData);
    } else if (["npc", "custom"].includes(spec.sourceType)) {
      const maxHp = Number.isFinite(Number(spec.maxHp)) && Number(spec.maxHp) > 0
        ? Math.round(Number(spec.maxHp))
        : null;
      const ac = Number.isFinite(Number(spec.ac)) && Number(spec.ac) >= 0
        ? Math.round(Number(spec.ac))
        : null;
      sourcePatch = {
        sourceType: spec.sourceType,
        sourceId: String(spec.sourceId || "").trim() || null,
        linkedNpcId: spec.sourceType === "npc" ? String(spec.sourceId || "").trim() || null : null,
        maxHp,
        currentHp: maxHp == null ? null : Math.max(0, Math.min(maxHp, Math.round(Number(spec.currentHp) || maxHp))),
        ac,
        speed: String(spec.speed || "").trim().slice(0, 160),
        combatEnabled: spec.combatEnabled === true
      };
    }
    const sizeCategory = normalizeSizeCategory(sourcePatch.sizeCategory || spec.sizeCategory);
    const ownershipMode = String(spec.ownership?.mode || spec.ownership || "dm");
    const ownerUid = ownershipMode === "caster"
      ? String(spec.casterOwnerUid || spec.createdByUid || "").trim() || null
      : ownershipMode === "player"
        ? String(spec.ownership?.playerUid || spec.playerUid || "").trim() || null
        : String(roomData.dmUid || spec.createdByUid || "").trim() || null;
    const now = Date.now();
    const elevation = normalizeElevation(
      spec.elevation !== undefined
        ? spec.elevation
        : (target.sceneId ? target.baseElevation : 0)
    );
    const newToken = {
      ...sourcePatch,
      name: sourcePatch.name || String(spec.name || "Summon").trim().slice(0, 120) || "Summon",
      type: safeTokenType(sourcePatch.sourceType === "monster" ? "enemy" : sourcePatch.sourceType === "character" ? "player" : spec.tokenType || "npc"),
      visibility: "shared",
      imageUrl: sourcePatch.imageUrl || (/^https:\/\//i.test(String(spec.imageUrl || "")) ? String(spec.imageUrl) : ""),
      publicId: sourcePatch.publicId || null,
      x: clampPercent(spec.x),
      y: clampPercent(spec.y),
      mapMode: spec.mapMode || target.mapMode,
      tileKey: spec.tileKey ?? target.tileKey,
      sizeCategory,
      creatureSize: sizeCategory,
      size: Math.round(getMediumSize(roomData) * (SIZE_MULTIPLIERS[sizeCategory] || 1)),
      ownerUid,
      elevation,
      elevationFeet: elevation,
      ...(target.sceneId ? {
        sceneId: target.sceneId,
        floorId: target.floorId,
        heightAboveFloor: elevation - target.baseElevation
      } : {}),
      automation: {
        kind: String(spec.automationKind || "summon").trim().slice(0, 40) || "summon",
        effectId: String(spec.effectId || "").trim() || null,
        sourceTokenId: String(spec.sourceTokenId || "").trim() || null,
        createdByUid: String(spec.createdByUid || deps.getCurrentUserUid?.() || "").trim() || null,
        sourceType: String(spec.sourceType || "custom"),
        sourceId: String(spec.sourceId || "").trim() || null,
        ownership: spec.ownership || { mode: "dm" },
        initiative: String(spec.initiative || "none"),
        duration: spec.duration || { mode: "permanent", value: 1 },
        onEnd: spec.onEnd || { mode: "leave", dismissAnimationId: "" }
      },
      display: sourcePatch.display || {
        name: true,
        hpBar: Boolean(sourcePatch.maxHp),
        hpText: Boolean(sourcePatch.maxHp),
        ac: Boolean(sourcePatch.ac),
        conditions: true,
        initiative: false
      },
      createdAtMillis: now,
      updatedAtMillis: now,
      createdAt: deps.serverTimestamp(),
      updatedAt: deps.serverTimestamp()
    };
    if (spec.activationState === "pending") {
      newToken.activationState = "pending";
      newToken.encounterOperationId = String(spec.encounterOperationId || "").trim() || null;
    }
    if (
      String(deps.getCurrentRoomCode?.() || "").toUpperCase() !== expectedRoomCode ||
      (expectedUserUid && String(deps.getCurrentUserUid?.() || "") !== expectedUserUid)
    ) {
      throw new Error("The active room or account changed while the token was being staged.");
    }
    const created = await deps.addDoc(
      deps.collection(
        deps.db,
        "rooms",
        expectedRoomCode,
        tokenCollectionForVisibility(newToken.visibility)
      ),
      newToken
    );
    return normalizeToken({ ...newToken, id: created?.id || null });
  }

  async function transformAutomationToken(tokenId, spec = {}) {
    const roomCode = deps.getCurrentRoomCode?.();
    if (!roomCode || deps.getCurrentIsDM?.() !== true) {
      throw new Error("Only the room DM can apply an automated token transformation.");
    }
    const cleanTokenId = String(tokenId || "").trim();
    const effectId = String(spec.effectId || "").trim();
    if (!cleanTokenId || !effectId) throw new Error("Temporary transformations require an effect ID.");
    const reference = tokenDocumentReference(roomCode, cleanTokenId);
    if (typeof deps.runTransaction !== "function") {
      throw new Error("Safe transformation transactions are unavailable.");
    }
    return deps.runTransaction(deps.db, async (transaction) => {
      const snapshot = await transaction.get(reference);
      if (!snapshot.exists()) throw new Error("The transformation target no longer exists.");
      const current = snapshot.data() || {};
      const active = current.automationTransformation;
      if (active?.effectId && active.effectId !== effectId) {
        throw new Error("That token already has another temporary transformation.");
      }
      const patch = { updatedAtMillis: Date.now(), updatedAt: deps.serverTimestamp() };
      if (spec.name) patch.name = String(spec.name).trim().slice(0, 120);
      if (/^https:\/\//i.test(String(spec.imageUrl || ""))) patch.imageUrl = String(spec.imageUrl);
      if (spec.sizeCategory) {
        patch.sizeCategory = normalizeSizeCategory(spec.sizeCategory);
        patch.creatureSize = patch.sizeCategory;
      }
      const original = active?.original || {
        name: current.name ?? null,
        imageUrl: current.imageUrl ?? null,
        publicId: current.publicId ?? null,
        size: current.size ?? null,
        sizeCategory: current.sizeCategory ?? null,
        creatureSize: current.creatureSize ?? null,
        display: current.display ?? null,
        tokenStyle: current.tokenStyle ?? null,
        tint: current.tint ?? null,
        borderColor: current.borderColor ?? null,
        opacity: current.opacity ?? null
      };
      const applied = Object.fromEntries(
        Object.keys(patch)
          .filter((key) => !["updatedAt", "updatedAtMillis"].includes(key))
          .map((key) => [key, patch[key]])
      );
      const automationTransformation = {
        effectId,
        createdByUid: String(spec.createdByUid || deps.getCurrentUserUid?.() || "").trim() || null,
        original,
        applied,
        appliedAtMillis: Date.now()
      };
      transaction.update(reference, { ...patch, automationTransformation });
      return { tokenId: cleanTokenId, effectId, original, applied };
    });
  }

  async function deleteAutomationSummon(tokenId, effectId) {
    const roomCode = deps.getCurrentRoomCode?.();
    if (!roomCode || deps.getCurrentIsDM?.() !== true) return false;
    const reference = tokenDocumentReference(roomCode, tokenId);
    return deps.runTransaction(deps.db, async (transaction) => {
      const snapshot = await transaction.get(reference);
      if (!snapshot.exists()) return false;
      if (!isMatchingAutomationSummon(snapshot.data(), effectId)) return false;
      transaction.delete(reference);
      return true;
    });
  }

  async function restoreAutomationTransform(tokenId, effectId) {
    const roomCode = deps.getCurrentRoomCode?.();
    if (!roomCode || deps.getCurrentIsDM?.() !== true) return false;
    const reference = tokenDocumentReference(roomCode, tokenId);
    return deps.runTransaction(deps.db, async (transaction) => {
      const snapshot = await transaction.get(reference);
      if (!snapshot.exists()) return false;
      const current = snapshot.data() || {};
      const deleteValue = typeof deps.deleteField === "function" ? deps.deleteField() : null;
      const patch = buildTransformationRestorePatch(current, effectId, deleteValue);
      if (!patch) return false;
      patch.updatedAtMillis = Date.now();
      patch.updatedAt = deps.serverTimestamp();
      transaction.update(reference, patch);
      return true;
    });
  }

  async function syncLinkedCharacterTokens(
    character
  ) {
    const roomCode =
      deps.getCurrentRoomCode
        ? deps.getCurrentRoomCode()
        : null;

    const roomData =
      deps.getCurrentRoomData
        ? deps.getCurrentRoomData()
        : null;

    const characterId =
      getLinkedCharacterId(character);

    if (!roomCode || !characterId) {
      return {
        characterId,
        updatedCount: 0
      };
    }

    if (
      typeof deps.getDocs !== "function" ||
      typeof deps.query !== "function" ||
      typeof deps.where !== "function"
    ) {
      throw new Error(
        "Linked-token synchronization is missing its Firestore query tools."
      );
    }

    const characterTokenCollections = deps.getCurrentIsDM?.() === true
      ? ["tokens", "dmTokens"]
      : ["tokens"];
    const linkedTokenSnapshots = await Promise.all(
      characterTokenCollections.map((collectionName) => deps.getDocs(
        deps.query(
          deps.collection(deps.db, "rooms", roomCode, collectionName),
          deps.where("linkedCharacterId", "==", characterId)
        )
      ))
    );
    const linkedTokenDocuments = linkedTokenSnapshots.flatMap(
      (snapshot, index) => (Array.isArray(snapshot?.docs) ? snapshot.docs : []).map(
        (tokenDocument) => ({
          tokenDocument,
          collectionName: characterTokenCollections[index]
        })
      )
    );

    if (!linkedTokenDocuments.length) {
      return {
        characterId,
        updatedCount: 0,
        skippedCount: 0
      };
    }

    const actorUid = String(
      deps.getCurrentUserUid
        ? deps.getCurrentUserUid()
        : ""
    ).trim();
    const synchronized=await Promise.all(linkedTokenDocuments.map(({tokenDocument,collectionName})=>
      synchronizeLinkedCharacterToken({db:deps.db,doc:deps.doc,runTransaction:deps.runTransaction,serverTimestamp:deps.serverTimestamp,
        roomCode,userUid:actorUid,characterId,tokenId:tokenDocument.id,collectionName,
        getCurrentScope:()=>({roomCode:deps.getCurrentRoomCode?.(),userUid:deps.getCurrentUserUid?.()}),buildPatch:buildCharacterLinkedTokenPatch})));
    const changed=synchronized.filter(row=>row.updated);
    if(deps.getCurrentRoomCode?.()===roomCode&&deps.getCurrentUserUid?.()===actorUid)tokenCache=tokenCache.map(token=>{
      const row=changed.find(row=>row.token.id===token.id&&(token.collection||'tokens')===row.collectionName);
      return row?normalizeToken({...row.token,...row.patch}):token;
    });
    return {characterId,updatedCount:changed.length,skippedCount:linkedTokenDocuments.length-changed.length};
  }

  async function syncLinkedMonsterTokens(monster) {
    const roomCode = deps.getCurrentRoomCode
      ? deps.getCurrentRoomCode()
      : null;
    const roomData = deps.getCurrentRoomData
      ? deps.getCurrentRoomData()
      : null;
    const monsterId = getLinkedMonsterId(monster);

    if (!roomCode || !monsterId) {
      return {
        monsterId,
        updatedCount: 0
      };
    }

    if (
      typeof deps.getDocs !== "function" ||
      typeof deps.query !== "function" ||
      typeof deps.where !== "function"
    ) {
      throw new Error(
        "Linked-token synchronization is missing its Firestore query tools."
      );
    }

    const monsterTokenCollections = deps.getCurrentIsDM?.() === true
      ? ["tokens", "dmTokens"]
      : ["tokens"];
    const linkedMonsterSnapshots = await Promise.all(
      monsterTokenCollections.map((collectionName) => deps.getDocs(
        deps.query(
          deps.collection(deps.db, "rooms", roomCode, collectionName),
          deps.where("linkedMonsterId", "==", monsterId)
        )
      ))
    );
    const linkedTokenDocuments = linkedMonsterSnapshots.flatMap(
      (snapshot, index) => (Array.isArray(snapshot?.docs) ? snapshot.docs : []).map(
        (tokenDocument) => ({
          tokenDocument,
          collectionName: monsterTokenCollections[index]
        })
      )
    );

    if (!linkedTokenDocuments.length) {
      return {
        monsterId,
        updatedCount: 0
      };
    }

    const template=buildMonsterLinkedTokenPatch(monster,roomData||{});
    // Existing tokens are physical instances. Refresh template statistics without
    // resetting their wounds, rolled maxima or saved spell adjustments.
    const fields=Object.fromEntries(Object.entries(template).filter(([key])=>!["currentHp","maxHp","hp","temporaryHp","temporaryHpGrant","spellMaximumHp","spellMaximumHpDisplay"].includes(key)));
    const updatePatch = {
      ...fields,
      updatedAtMillis: Date.now(),
      updatedAt: deps.serverTimestamp()
    };

    await Promise.all(
      linkedTokenDocuments.map(({ tokenDocument, collectionName }) => (
        deps.updateDoc(
          tokenDocument.ref ||
          deps.doc(
            deps.db,
            "rooms",
            roomCode,
            collectionName,
            tokenDocument.id
          ),
          updatePatch
        )
      ))
    );

    tokenCache = tokenCache.map((token) => {
      if (
        String(
          token?.linkedMonsterId ||
          token?.linkedMonster?.id ||
          ""
        ).trim() !== monsterId
      ) {
        return token;
      }
      return normalizeToken({
        ...token,
        ...updatePatch
      });
    });

    return {
      monsterId,
      updatedCount: linkedTokenDocuments.length,
      preservedInstanceHp: true
    };
  }

  async function updateToken(tokenId, patch = {}) {
    const roomCode = deps.getCurrentRoomCode?.();
    const actorUid = String(deps.getCurrentUserUid?.() || "").trim();
    const current = tokenCache.find((entry) => String(entry.id) === String(tokenId));
    if (!roomCode || !current || deps.getCurrentIsDM?.() !== true) {
      throw new Error("Only the room DM can edit that token.");
    }
    const hpEditContext=validateTokenHpEditContext(patch.hpEditContext)||undefined;
    const cleanPatch = Object.fromEntries(
      Object.entries(patch || {}).filter(([key, value]) => key !== "id" && key !== "hpEditContext" && value !== undefined)
    );
    const currentVisibility = normalizeTokenVisibility(current.visibility);
    const nextVisibility = Object.hasOwn(cleanPatch, "visibility")
      ? normalizeTokenVisibility(cleanPatch.visibility)
      : currentVisibility;
    cleanPatch.visibility = nextVisibility;
    cleanPatch.updatedAtMillis = Date.now();
    cleanPatch.updatedAt = deps.serverTimestamp();

    const requestedHp = cleanPatch.currentHp ?? cleanPatch.hp?.current;
    const requestedMaximum = cleanPatch.maxHp ?? cleanPatch.hp?.maximum;
    const assertHpScope=()=>{if(deps.getCurrentRoomCode?.()!==roomCode||String(deps.getCurrentUserUid?.()||'')!==actorUid)throw Error('The active room or account changed. The token was not updated.');};
    let linkedHpChange = null;
    async function prepareLinkedHpChange(transaction, latest, room) {
      linkedHpChange = null;
      const characterId = String(latest.linkedCharacterId || "").trim();
      assertTokenHpEditContext(latest,hpEditContext);
      const editsCharacterHp = requestedHp!==undefined||requestedMaximum!==undefined;
      if (!editsCharacterHp) return;
      if (characterId) {
        const reference = deps.doc(deps.db, "rooms", roomCode, "characters", characterId);
        const snapshot = await transaction.get(reference);
        if (!snapshot.exists()) throw new Error("The linked character no longer exists. Repair its link before changing HP.");
        const remote = snapshot.data();
        const character = cloneFirestoreData(remote);
        if(hpEditContext?.editMaximum===true)throw Error('Edit the linked character’s base HP in the character creator.');
        const expired=expireCharacterMaximumHp(character,{characterId,worldTime:room.worldTime});if(expired.needsReview)throw Error(expired.reason);
        const desiredHp=hpEditContext?.editCurrent===false||requestedHp===undefined?character.combat?.currentHp??character.currentHp:requestedHp;
        const { applyGameplayAction } = await import("../characterSheet/gameplayState.js");
        const result = applyGameplayAction(character, { type: "set-current-hp", amount: desiredHp, context: {worldTime: room.worldTime, characterId} });
        const hp = character.combat.currentHp;
        cleanPatch.currentHp = hp;
        cleanPatch.maxHp = character.combat.maxHp;
        cleanPatch.hp = { current: hp, maximum: character.combat.maxHp };
        cleanPatch.linkedCharacterRevision = Math.max(0, Number(remote.revision) || 0) + (result.changed||expired.changed ? 1 : 0);
        cleanPatch.hpAuthority = "character";
        if (!result.changed&&!expired.changed) return;
        character.currentHp = hp;
        character.revision = Math.max(0, Number(remote.revision) || 0) + 1;
        linkedHpChange = { reference, characterId, character };
        return { combat: character.combat, currentHp: hp, maxHp: character.combat.maxHp, revision: character.revision, updatedAtMillis: Date.now(), updatedAt: deps.serverTimestamp() };
      }
      const prepared=prepareTokenHpChange(latest,{tokenId:String(tokenId),worldTime:room.worldTime,currentHp:requestedHp,maxHp:requestedMaximum,hpEditContext:hpEditContext||undefined});
      Object.assign(cleanPatch,prepared.patch);
      const previousHp=prepared.previousHp,nextHp=prepared.nextHp;
      const monsterId = String(latest.linkedMonsterId || latest.linkedMonster?.id || "").trim();
      if (!monsterId || !Number.isFinite(previousHp) || !Number.isFinite(nextHp) || nextHp === previousHp) return;
      const reference = deps.doc(deps.db, "rooms", roomCode, "monsters", monsterId);
      const snapshot = await transaction.get(reference);
      if (!snapshot.exists()) throw new Error("The linked monster no longer exists. Repair its link before changing HP.");
      const remote = snapshot.data();
      if (!remote.spellcasting?.concentration&&remote.spellcasting?.stable!==true) return;
      const monster = applyMonsterConcentrationEvent(remote, { type: nextHp < previousHp ? "damage" : "hp", amount: Math.max(0,previousHp - nextHp), currentHp: nextHp });
      linkedHpChange = { reference, monsterId, monster };
      return { spellcasting: monster.spellcasting, revision: Math.max(0, Number(remote.revision) || 0) + 1, updatedAtMillis: Date.now(), updatedAt: deps.serverTimestamp() };
    }
    async function notifyLinkedHpChange() {
      if (!linkedHpChange) return;
      try { await deps.onLinkedActorHpChanged?.({ roomCode, monsterId: linkedHpChange.monsterId, monster: linkedHpChange.monster, characterId: linkedHpChange.characterId, character: linkedHpChange.character }); }
      catch (error) { console.error("Could not refresh linked actor HP presentation.", error); }
    }
    const editsHp = requestedHp!==undefined||requestedMaximum!==undefined;
    if (currentVisibility === nextVisibility && !editsHp) {
      await deps.updateDoc(tokenDocumentReference(roomCode, current), cleanPatch);
      return normalizeToken({ ...current, ...cleanPatch });
    }

    if (typeof deps.runTransaction !== "function") {
      throw new Error("Safe token HP and visibility changes are unavailable.");
    }
    const roomReference = deps.doc(deps.db, "rooms", roomCode);
    const sourceReference = tokenDocumentReference(roomCode, current);
    const destinationReference = deps.doc(
      deps.db,
      "rooms",
      roomCode,
      tokenCollectionForVisibility(nextVisibility),
      String(tokenId)
    );
    if (currentVisibility === nextVisibility) {
      const updated = await deps.runTransaction(deps.db, async (transaction) => {
        const [roomSnapshot, sourceSnapshot] = await Promise.all([transaction.get(roomReference), transaction.get(sourceReference)]);
        if (!roomSnapshot.exists() || roomSnapshot.data()?.dmUid !== actorUid) throw new Error("Only the current room DM can edit tokens.");
        if (!sourceSnapshot.exists()) throw new Error("That token no longer exists.");
        const actorPatch = await prepareLinkedHpChange(transaction, sourceSnapshot.data(), roomSnapshot.data());
        assertHpScope();
        transaction.update(sourceReference, cleanPatch);
        if (actorPatch) transaction.update(linkedHpChange.reference, actorPatch);
        return normalizeToken({ ...sourceSnapshot.data(), ...cleanPatch, id: String(tokenId) });
      });
      await notifyLinkedHpChange();
      return updated;
    }
    const migrated = await deps.runTransaction(deps.db, async (transaction) => {
      const [roomSnapshot, sourceSnapshot, destinationSnapshot] = await Promise.all([
        transaction.get(roomReference),
        transaction.get(sourceReference),
        transaction.get(destinationReference)
      ]);
      if (!roomSnapshot.exists()) throw new Error("The room no longer exists.");
      if (roomSnapshot.data()?.dmUid !== actorUid) {
        throw new Error("Only the current room DM can change token privacy.");
      }
      if (!sourceSnapshot.exists()) throw new Error("That token no longer exists.");
      if (destinationSnapshot.exists()) {
        throw new Error("A token with that ID already exists in the destination visibility layer.");
      }
      const initiativeOrder = roomSnapshot.data()?.initiativeState?.initiativeOrder || [];
      if (
        nextVisibility === "dm" &&
        initiativeOrder.some((combatant) => String(combatant?.tokenId) === String(tokenId))
      ) {
        throw new Error("Remove this token from initiative before hiding it from players.");
      }
      const actorPatch = await prepareLinkedHpChange(transaction, sourceSnapshot.data(), roomSnapshot.data());
      const nextRecord = {
        ...(sourceSnapshot.data() || {}),
        ...cleanPatch,
        visibility: nextVisibility
      };
      assertHpScope();
      transaction.set(destinationReference, nextRecord);
      if (actorPatch) transaction.update(linkedHpChange.reference, actorPatch);
      transaction.delete(sourceReference);
      return normalizeToken({ ...nextRecord, id: String(tokenId) });
    });
    await notifyLinkedHpChange();
    publicTokenCache = publicTokenCache.filter((token) => String(token.id) !== String(tokenId));
    privateTokenCache = privateTokenCache.filter((token) => String(token.id) !== String(tokenId));
    if (nextVisibility === "dm") privateTokenCache.push(migrated);
    else publicTokenCache.push(migrated);
    renderTokenSnapshot(roomCode);
    setStatus(nextVisibility === "dm"
      ? "Token moved to the secure DM-only layer."
      : "Token revealed to players.");
    return migrated;
  }

  async function updateTokenElevation(
    tokenId,
    nextElevation
  ) {
    try {
      const roomCode = deps.getCurrentRoomCode
        ? deps.getCurrentRoomCode()
        : null;
      const isDM = deps.getCurrentIsDM
        ? deps.getCurrentIsDM()
        : false;
      const elevation = normalizeElevation(
        nextElevation
      );

      if (!roomCode || !isDM) {
        throw new Error(
          "Only the DM can change token elevation."
        );
      }

      await deps.updateDoc(
        tokenDocumentReference(roomCode, tokenId),
        {
          elevation,
          elevationFeet: elevation,
          updatedAtMillis: Date.now(),
          updatedAt: deps.serverTimestamp()
        }
      );

      tokenCache = tokenCache.map((token) => (
        token.id === tokenId
          ? normalizeToken({
              ...token,
              elevation,
              elevationFeet: elevation
            })
          : token
      ));
      render(
        deps.getCurrentRoomData
          ? deps.getCurrentRoomData() || {}
          : lastRenderedRoom || {}
      );
      setStatus(
        `Token elevation set to ${formatElevation(elevation)}.`
      );
      return elevation;
    } catch (error) {
      console.error(error);
      setStatus("Could not change token elevation.");
      alert(error.message);
      return null;
    }
  }

  async function deleteToken(tokenId, { confirm = true } = {}) {
    try {
      const roomCode = deps.getCurrentRoomCode ? deps.getCurrentRoomCode() : null;
      const isDM = deps.getCurrentIsDM ? deps.getCurrentIsDM() : false;

      if (!roomCode || !isDM) {
        alert("Only the DM can delete tokens.");
        return false;
      }

      if (confirm && !await requestAppConfirmation("Delete this token? This does not delete the image from Cloudinary.", { title: "Delete token", confirmLabel: "Delete" })) {
        return false;
      }

      if (
        typeof deps.removeTokenFromInitiative ===
        "function"
      ) {
        await deps.removeTokenFromInitiative(tokenId);
      }

      await deps.deleteDoc(
        tokenDocumentReference(roomCode, tokenId)
      );

      if (selectedTokenId === tokenId) clearSelection("token-deleted");

      setStatus("Token deleted.");
      return true;
    } catch (error) {
      console.error(error);
      alert(error.message);
      return false;
    }
  }


// =====================================================
// TOKENS SECTION 13 — TOKEN DRAGGING
// No room document updates.
// Saves only rooms/{roomCode}/tokens/{tokenId}
// =====================================================

  async function saveTokenPosition(tokenId, x, y) {
    const roomCode = deps.getCurrentRoomCode ? deps.getCurrentRoomCode() : null;
    const token = tokenCache.find((entry) => entry.id === tokenId);
    const movementMode = deps.getTokenMovementMode
      ? deps.getTokenMovementMode(token)
      : ((deps.getCurrentIsDM?.() === true) ? "free" : "blocked");

    if (!roomCode || movementMode !== "free" || !tokenId) {
      return;
    }

    if (typeof deps.confirmFreeTokenPosition === "function") {
      await deps.confirmFreeTokenPosition({
        token,
        tokenId,
        x: clampPercent(x),
        y: clampPercent(y)
      });
      return;
    }

    await deps.updateDoc(
      tokenDocumentReference(roomCode, token || tokenId),
      {
        x: clampPercent(x),
        y: clampPercent(y),
        movedAtMillis: Date.now(),
        updatedAtMillis: Date.now(),
        updatedAt: deps.serverTimestamp()
      }
    );
  }

  function startTokenDrag(event, token, tokenEl) {
    if (typeof deps.canStartTokenDrag === "function" && !deps.canStartTokenDrag(token)) {
      return;
    }
    const movementMode = deps.getTokenMovementMode
      ? deps.getTokenMovementMode(token)
      : ((deps.getCurrentIsDM?.() === true) ? "free" : "blocked");

    if (movementMode === "blocked") {
      return;
    }

    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    if (event.target.closest(
      ".hg-token-delete, .hg-token-elevation-controls"
    )) {
      return;
    }

    const container = getTokenContainerForCurrentView();

    if (!container) {
      return;
    }

    const rect = container.getBoundingClientRect();

    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    event.preventDefault();

    try {
      tokenEl.setPointerCapture(event.pointerId);
    } catch (error) {
      // Safe to ignore.
    }

    const roomData = deps.getCurrentRoomData ? deps.getCurrentRoomData() : {};
    const tokenPixelSize = getTokenPixelSize(token, roomData || {});

    activeTokenDrag = {
      tokenId: token.id,
      tokenEl,
      pointerId: event.pointerId,
      size: tokenPixelSize,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: clampPercent(token.x),
      startY: clampPercent(token.y),
      currentX: clampPercent(token.x),
      currentY: clampPercent(token.y),
      rectWidth: Math.max(1, rect.width),
      rectHeight: Math.max(1, rect.height),
      mode: movementMode,
      elevation: getTokenElevation(token)
    };

    tokenEl.classList.add("hg-token-dragging");
    setStatus("Dragging token...");
  }

  function handleTokenPointerMove(event) {
    if (!activeTokenDrag || event.pointerId !== activeTokenDrag.pointerId) {
      return;
    }

    event.preventDefault();

    const drag = activeTokenDrag;

    const dxPercent = ((event.clientX - drag.startClientX) / drag.rectWidth) * 100;
    const dyPercent = ((event.clientY - drag.startClientY) / drag.rectHeight) * 100;

    drag.currentX = clampPercent(drag.startX + dxPercent);
    drag.currentY = clampPercent(drag.startY + dyPercent);

    const fakeTokenForPosition = {
      x: drag.currentX,
      y: drag.currentY,
      sizeCategory: "medium"
    };

    const fakeRoomForPosition = {
      tokenMediumSize: drag.size
    };

    positionTokenElement(drag.tokenEl, fakeTokenForPosition, fakeRoomForPosition);

    if (
      drag.mode === "tracked" &&
      typeof deps.previewTokenMovement === "function"
    ) {
      const startPoint = {
        x: drag.rectWidth * drag.startX / 100,
        y: drag.rectHeight * drag.startY / 100,
        elevation: drag.elevation
      };
      const endPoint = {
        x: drag.rectWidth * drag.currentX / 100,
        y: drag.rectHeight * drag.currentY / 100,
        elevation: drag.elevation
      };
      const measurement = measureMovementDistance(
        startPoint,
        endPoint,
        deps.getMovementMeasurementOptions
          ? deps.getMovementMeasurementOptions(drag.tokenId)
          : {}
      );
      try {
      deps.previewTokenMovement({
        tokenId: drag.tokenId,
        startPosition: {
          x: drag.startX,
          y: drag.startY,
          elevation: drag.elevation
        },
        endPosition: {
          x: drag.currentX,
          y: drag.currentY,
          elevation: drag.elevation
        },
        distanceFeet: measurement.feet,
        measurement: {
          viewportWidth: drag.rectWidth,
          viewportHeight: drag.rectHeight,
          ...(deps.getMovementMeasurementOptions
            ? deps.getMovementMeasurementOptions(drag.tokenId)
            : {})
        }
      });
        drag.previewError = "";
      } catch (error) {
        drag.previewError = error?.message || "This movement preview is blocked.";
        setStatus(drag.previewError);
      }
    }
  }

  async function handleTokenPointerUp(event) {
    if (!activeTokenDrag || event.pointerId !== activeTokenDrag.pointerId) {
      return;
    }

    handleTokenPointerMove(event);

    const drag = activeTokenDrag;
    activeTokenDrag = null;

    drag.tokenEl.classList.remove("hg-token-dragging");

    try {
      if (drag.pointerId !== undefined && drag.pointerId !== null) {
        try {
          drag.tokenEl.releasePointerCapture(drag.pointerId);
        } catch (error) {
          // Safe to ignore.
        }
      }

      if (drag.mode === "tracked" && drag.previewError) {
        render(deps.getCurrentRoomData ? deps.getCurrentRoomData() : lastRenderedRoom || {});
        setStatus(drag.previewError);
        return;
      }
      if (drag.mode === "tracked") {
        setStatus("Movement preview ready. Confirm or cancel the move.");
        return;
      }

      await saveTokenPosition(drag.tokenId, drag.currentX, drag.currentY);

      const cachedToken = tokenCache.find(function (token) {
        return token.id === drag.tokenId;
      });

      if (cachedToken) {
        cachedToken.x = drag.currentX;
        cachedToken.y = drag.currentY;
      }

      render(deps.getCurrentRoomData ? deps.getCurrentRoomData() : lastRenderedRoom || {});
      setStatus("Token position saved.");
    } catch (error) {
      console.error(error);
      alert(error.message);
      render(deps.getCurrentRoomData ? deps.getCurrentRoomData() : lastRenderedRoom || {});
    }
  }

  function cancelTokenDrag(event = null) {
    if (
      !activeTokenDrag ||
      (event?.pointerId != null && event.pointerId !== activeTokenDrag.pointerId)
    ) {
      return;
    }

    try {
      activeTokenDrag.tokenEl.releasePointerCapture(activeTokenDrag.pointerId);
    } catch {}
    activeTokenDrag.tokenEl.classList.remove("hg-token-dragging");
    activeTokenDrag = null;

    render(deps.getCurrentRoomData ? deps.getCurrentRoomData() : lastRenderedRoom || {});
  }

  function cancelPendingMovement() {
    cancelTokenDrag();
    render(
      deps.getCurrentRoomData
        ? deps.getCurrentRoomData()
        : lastRenderedRoom || {}
    );
  }

  function applyConfirmedPosition(tokenId, position) {
    const cachedToken = tokenCache.find((token) => token.id === tokenId);
    if (cachedToken && position) {
      cachedToken.x = clampPercent(position.x);
      cachedToken.y = clampPercent(position.y);
      if (position.elevation !== undefined) {
        cachedToken.elevation = normalizeElevation(position.elevation);
        cachedToken.elevationFeet = cachedToken.elevation;
      }
    }
    render(
      deps.getCurrentRoomData
        ? deps.getCurrentRoomData()
        : lastRenderedRoom || {}
    );
  }

  function setRoomTokensForTest(tokens) {
    tokenTestMode = true;
    tokenCache = (Array.isArray(tokens) ? tokens : []).map((token) => (
      normalizeToken(token)
    ));
    if (selectedTokenId && !tokenCache.some((token) => token.id === selectedTokenId)) {
      clearSelection("token-removed");
    } else if (selectedTokenId) {
      notifySelection("token-updated");
    }
    render(
      deps.getCurrentRoomData
        ? deps.getCurrentRoomData()
        : lastRenderedRoom || {}
    );
    return getRoomTokens();
  }


// =====================================================
// TOKENS SECTION 14 — INIT / PUBLIC API
// =====================================================

  function init() {
    refreshElements();
    ensureStyles();
    ensureListeners();
    connectControls();

    window.HomebrewGodTokens = api;

    const roomData = deps.getCurrentRoomData ? deps.getCurrentRoomData() : {};
    const roomCode = deps.getCurrentRoomCode ? deps.getCurrentRoomCode() : null;

    startTokenListenerForRoom(roomCode);
    updateScaleControlsFromRoom(roomData || {});
    render(roomData || {});

    setStatus("Token system connected.");
  }

  const api = {
    init,
    render,
    addToken,
    buildCharacterLinkedTokenPatch,
    buildMonsterLinkedTokenPatch,
    createCharacterLinkedToken,
    createMonsterLinkedToken,
    createAutomationToken,
    transformAutomationToken,
    deleteAutomationSummon,
    restoreAutomationTransform,
    getCharacterLinkedToken,
    getCurrentTokenTarget: () => ({...getCurrentTokenTarget(deps.getCurrentRoomData?.() || lastRenderedRoom || {})}),
    loadCharacterLinkedToken,
    getRoomTokens,
    getSelectedToken,
    getSelectedTokenId: () => selectedTokenId,
    setSelectedToken,
    clearSelection,
    subscribeSelection,
    syncLinkedCharacterTokens,
    syncLinkedMonsterTokens,
    updateToken,
    updateTokenElevation,
    deleteToken,
    saveTokenScale,
    saveTokenPosition,
    cancelPendingMovement,
    applyConfirmedPosition,
    getTokenContainerForCurrentView,
    setRoomTokensForTest,
    startTokenListenerForRoom,
    stopTokenListener,
    getListenerSnapshot: function () {
      return realtimeListeners.getSnapshot();
    },
    getRenderMetrics: () => ({
      ...tokenRenderMetrics,
      mounted: renderedTokenElements.size
    })
  };

  if (options.autoInit !== false) {
    init();
  }

  return api;
}
