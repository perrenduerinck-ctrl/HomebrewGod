import {addCharacterToCurrentMap} from './tokens/characterMapPlacement.js';
import {createJumpMapControls} from './combat/jumpMapControls.js';
import {previewCombatArmorClass} from './effects/armorClass.js';
import {wakeSleepingCreature} from './effects/conditionWakePersistence.js';
import {captureConditionWakeReview} from './effects/conditionWake.js';
import {roomMapViewFields} from './battleMap/mapViewIntent.js';
import {prepareSpellMovementJournal} from './combat/spellMovementJournal.js';
import {getWeaponCantripProfile,createWeaponCantripRequest,prepareWeaponCantripCastingGuard} from './spells/weaponCantrips.js';
import {openWeaponCantripCastChoice} from './spells/weaponCantripDialog.js';
import {withOptionalRollChoice} from './combat/optionalRollDialog.js';
import {openOptionalCheckDialog} from './combat/optionalCheckDialog.js';
import {spellTargetIsCaster} from './spells/spellCasterExclusion.js';
import {prepareSpellRiderTurnCastingGuard} from './combat/spellRiderTurnCasting.js';
import {prepareDelayedDamageCastingGuard} from './spells/spellDelayedDamageCapture.js';
import {prepareTokenHpChange,tokenHpOwner} from './tokens/tokenHp.js';
import {cloneFirestoreData} from './shared/firestoreData.js';
import {mutateActorDocument} from './combat/actorDocumentMutation.js';
import {prepareSpellRecoveryCastingGuard} from './spells/spellRecoveryCapture.js';
import {settleSpellcastingMaximumHp} from './spells/spellCastingMaximumHp.js';
import {prepareMaximumHpDamageCastingGuard} from './spells/spellMaximumHpDamageCapture.js';
import {renderSpellWeaponMarkers} from './battleMap/spellWeaponMarkers.js';
import {repeatAttackPlacementPoint,repeatAttackPlacementCandidates} from './spells/spellRepeatAttackTargeting.js';
import {prepareRepeatAttackCastingGuard} from './spells/spellRepeatAttackCapture.js';
import {refreshTargetFollowUpAnchor} from './spells/spellFollowUps.js';
import {preparePeriodicHealingCastingGuard} from './spells/periodicHealingCapture.js';
import {getTerrainMovementRules,prepareSpellTerrainCastingGuard,readSpellTerrainContext} from './spells/spellTerrain.js';
import {prepareLinkedTargetCastingGuard} from './spells/spellLinkedTargets.js';
import {previewConditionMovement,prepareConditionMovementGuard} from './combat/conditionMovementGuard.js';
import {prepareConditionActionGuard} from './combat/conditionActionGuard.js';
import {conditionActorKey,findConditionTargetToken,conditionEffectMatchesToken} from './effects/conditionSourceRules.js';
import {openSpellGuidedAlternativeChoice,openGuidedSpellDeclaration} from './spells/guidedSpellDeclaration.js';
import {buildMappedGuidedDeclaration,createMappedGuidedDeclarationControls} from './spells/mappedGuidedDeclaration.js';
import {getPresetSpellDuration} from './spells/spellBehaviorPresets.js';
import {isPublicGuidedSpellContext,canDeclareGuidedSpell,createGuidedSpellCast} from './spells/guidedSpellCasts.js';
import {recoverRoomPresence} from './shared/roomPresenceRecovery.js';
import {getCounterspellProfile} from './combat/counterspellOptions.js';
import {captureForcedMovementScale} from './spells/spellForcedMovement.js';
import {getReactionDefenseProfile} from './combat/reactionDefenses.js';
import {runActorTransaction} from './combat/actorTransaction.js';
import {submitStandingRequest,cancelStandingRequest,resolveStandingRequest} from './combat/standingPersistence.js';
import {createStandingController} from './combat/standingController.js';
import {getStandingActorKey} from './combat/standingRequests.js';
import {getMovementCostRules} from './combat/movementCostRules.js';
import {getChargedProjectileProfile} from './spells/chargedProjectiles.js';
import {openChargedProjectileCastChoice} from './spells/chargedProjectileDialog.js';
import {getHeldWeaponProfile} from './spells/heldWeaponEnchantments.js';
import {openHeldWeaponCastChoice} from './spells/heldWeaponDialog.js';
import {createWeaponAttackRequest} from './combat/weaponAttackRequests.js';
import {queueSpellOutcome} from './spells/spellOutcomes.js';
import {prepareSpellTurnTransition,captureSpellTurnAnchor} from './combat/spellTurnClock.js';
import {activeCombatEffects,getCombatActionBlockReason} from './effects/combatRules.js';
import {projectCommandEffects} from './spells/spellCommandCombat.js';
import {createCommandCastingControls} from './spells/spellCommandCastingControls.js';
import {getSpellAreaProfile} from './spells/spellAreas.js';
import {createSpellOutcomeRequest,getSpellOutcomeSupport} from "./spells/spellOutcomes.js";
import {createSpellOutcomePanel} from "./spells/spellOutcomePanel.js";
import { assertSpellDefinitionRevision } from "./combat/monsterSpellDefinition.js";
import { getSpellcasterBlockReason } from "./spells/spellCastingRules.js";
import {spellAuraEffects} from './spells/spellAreas.js';
import {applySpellFormDamage} from './spells/spellEntities.js';
import { applyLongCastingCommand, getLongCastingStatus, getTimedCastingSeconds, supportsTrackedLongCasting } from "./combat/longCasting.js";
// =====================================================
// APP SECTION 1 — FIREBASE IMPORTS
// =====================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";

import {
  connectAuthEmulator,
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
  connectFirestoreEmulator,
  getFirestore,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  addDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  onSnapshot,
  runTransaction,
  writeBatch,
  deleteField,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

import { createTokenSystem } from "./tokens/index.js?v=stage7-performance-20261023";
import { tokenCollectionForRecord } from "./tokens/tokenPrivacy.js?v=secure-token-privacy-20261021";
import {
  createMapRuler,
  formatMapDistance,
  formatMapSquares,
  normalizeFeetPerSquare
} from "./battleMap/measurement.js?v=stage8-20260826";
import {
  formatElevation,
  measureSpatialDistance,
  normalizeElevation
} from "./battleMap/elevation.js?v=2d5-vfx-polish-20260902";
import {
  getDefaultTemplateOptions,
  normalizeTemplateDistance,
  normalizeTemplateHeight,
  normalizeTemplateShape
} from "./battleMap/templateGeometry.js?v=unified-preview-20260829";
import {
  createMapTemplateEngine
} from "./battleMap/templateRenderer.js?v=unified-preview-20260829";
import {
  findAffectedTokens,
  findSingleTargetAtPoint
} from "./battleMap/tokenCollision.js?v=stage8-20260826";
import {
  createSpellTemplateInstruction,
  prepareSpellTemplateGeometry,
  formatSpellTemplateInstruction,
  getCreatureSelectionRangeFeet
} from "./battleMap/spellTemplates.js?v=status-sprites-20260831";
import {
  createSpellCastingSession
} from "./battleMap/castingSession.js?v=map-single-target-20260829";
import {
  getCharacterLevel,
  getSpellActionKind,
  getSpellReactionTrigger,
  getSpellCastEligibility,
  resolveCharacterSpellcastingStats
} from "./spells/spellCastingRules.js";
import {
  buildSpellAnimationPreviewContext,
  createSpellPreviewSession,
  formatSpellPreviewStatus
} from "./battleMap/spellPreview.js?v=animation-runtime-20260911";
import {
  createBattleMapEffectEngine,
  normalizeEffectsMode
} from "./vfx/effectEngine.js?v=complete-spell-vfx-20260903";
import {
  createSpellVfxEvent,
  inferSpellVfxDeliveryType,
  dispatchConfirmedSpellVfxEvent
} from "./vfx/castEvent.js?v=unified-preview-20260829";
import {
  createCastingSequenceSystem
} from "./vfx/castingSequence.js?v=complete-spell-vfx-20260903";
import { preloadCantripSprites } from "./vfx/cantripEffects.js?v=complete-spell-vfx-20260903";
import { createCombatSpriteTestControls } from "./vfx/combatSpriteTest.js";
import { configureAnimationSession, createAnimationWorkspace } from "./vfx/animationWorkspace.js";
import {
  createRoomAnimationPersistence,
  extendAnimationPersistenceWithRoom
} from "./vfx/roomAnimationPersistence.js";
import {
  createCombatPresentationSystem,
  getAutomationEffectDuration,
  normalizeCombatAnimationAttachment,
  normalizeEffectDuration
} from "./vfx/combatPresentationSystem.js?v=foundation-milestone-20260915";
import {
  createCombatEffectLifecycle,
  getCombatEffectEndReason
} from "./vfx/combatEffectLifecycle.js?v=foundation-milestone-20260915";
import { createCombatEffectPersistence } from "./vfx/combatEffectPersistence.js?v=foundation-milestone-20260915";
import { createEffectRegistry } from "./effects/effectRegistry.js";
import { createEffectRuntime } from "./effects/effectRuntime.js?v=stage7-performance-20261023";
import { createEffectPersistence } from "./effects/effectPersistence.js";
import { createEffectPanel } from "./effects/effectPanel.js";
import {synchronizeEffectMovement} from './effects/movementEffectPersistence.js';
import {readCombatEffects} from './effects/combatEffects.js';
import {readMovementModeSpeed,createMovementTurnKey} from './combat/movementSystem.js';
import {
  calculateEffectModifiers,
  hasEffectRestriction
} from "./effects/effectModifiers.js";
import { createTokenAutomation } from "./vfx/tokenAutomation.js?v=foundation-milestone-20260915";
import { findNearestFreeSummonPoint } from "./vfx/summonAutomation.js";
import { getSpellVfxProfile } from "./vfx/spellVfxProfiles.js?v=complete-spell-vfx-20260903";
import {
  createRealtimeListenerRegistry
} from "./shared/realtimeListeners.js";
import {
  isBackForwardCacheEvent,
  shouldTearDownPage
} from "./shared/pageLifecycle.js";
import {
  ROOM_CLIENT_CLEANUP_COLLECTIONS,
  createRoomDeletionProgress
} from "./rooms/roomDeletionPolicy.js";
import {
  DAY,
  HOUR,
  LONG_REST_SECONDS,
  MINUTE,
  SHORT_REST_SECONDS,
  TIME_EVENTS,
  TIME_MODES,
  applyTimeCommand,
  createTimeSystem,
  getTimeComponents,
  normalizeTimeState,
  timeStatesEqual,
  toRoomTimeFields
} from "./timeSystem.js?v=movement-robustness-20260906";
import {
  combatantFromToken,
  createInitiativeSystem,
  normalizeInitiativeState,
  toRoomInitiativeFields
} from "./combat/initiativeSystem.js?v=movement-robustness-20260906";
import {
  buildInitiativeRoomTransition
} from "./combat/initiativeTimeIntegration.js?v=movement-robustness-20260906";
import {
  createInitiativePanel
} from "./combat/initiativePanel.js?v=movement-robustness-20260906";
import {
  applyMovementDash,
  applyMovementMode,
  canControlToken,
  confirmPendingMovement,
  createMovementSystem,
  createPendingMovement,
  deriveMovementDistance,
  getTokenMovementMode,
  readTokenBaseSpeed,
  synchronizeMovementState,
  toRoomMovementFields
} from "./combat/movementSystem.js?v=movement-robustness-20260906";
import {
  createMovementPanel
} from "./combat/movementPanel.js?v=movement-robustness-20260906";
import {
  buildCombatPresentationSteps,
  resolveMonsterMultiattackSequence,
  selectCombatTargets
} from "./combat/combatActionPlan.js?v=foundation-milestone-20260915";
import {
  createMapLighting
} from "./battleMap/mapLighting.js?v=initiative-reliability-20260905";
import {
  MAX_SECURE_IMAGE_BYTES,
  createPersistenceMonitor,
  friendlyServiceError,
  reportPersistenceFailure,
  validateSecureImageDescriptor
} from "./shared/securityPersistence.js";
import { createSidebarNavigation } from "./ui/navigation/sidebar.js?v=foundation-milestone-20260915";
import { createToolDrawer } from "./ui/navigation/toolDrawer.js?v=foundation-milestone-20260915";
import {
  installVisualPolish,
  requestAppConfirmation
} from "./ui/visualPolish.js?v=ui-polish-20261004";
import { createWorkshop } from "./workshop/index.js";
import { createWorkshopPersistence } from "./workshop/workshopPersistence.js";
import { prepareWorkshopCopy } from "./workshop/workshopImport.js";
import { createLibraryAggregator } from "./library/libraryAggregator.js";
import { createAnimationLibraryAdapter } from "./library/adapters/animationLibraryAdapter.js";
import { createAccountLibraryAdapter } from "./library/adapters/accountLibraryAdapter.js";
import { createMagicItemLibraryAdapter } from "./library/adapters/magicItemLibraryAdapter.js";
import { createSpellLibraryAdapter } from "./library/adapters/spellLibraryAdapter.js";
import { createNpcLibraryAdapter } from "./library/adapters/npcLibraryAdapter.js";
import { createEncounterLibraryAdapter } from "./library/adapters/encounterLibraryAdapter.js";
import { createSummonLibraryAdapter } from "./library/adapters/summonLibraryAdapter.js";
import { createAccountLibraryIndex } from "./library/accountLibraryIndex.js";
import { copyLibraryRecordToRoom } from "./library/copyToRoom.js";
import { createMagicItemPersistence } from "./items/magicItemPersistence.js";
import { createSpellPersistence } from "./spells/spellPersistence.js";
import {
  applyConfirmedMonsterSpellCast,
  restoreMonsterSpellResources,
  applyMonsterConcentrationEvent,
  getMonsterSpellAvailability,
  resolveMonsterSpellcastingStats
} from "./combat/monsterSpellcasting.js";
import { createNpcPersistence } from "./npcs/npcPersistence.js";
import { createNpcRelationshipPersistence } from "./npcs/relationshipPersistence.js";
import { createEncounterPersistence } from "./encounters/encounterPersistence.js";
import { loadEncounter } from "./encounters/encounterLoader.js";
import {
  assertEncounterOperationCurrent,
  buildEncounterBattleResetFields,
  createEncounterOperationContext,
  preflightEncounterReplacement,
  runRecoverableEncounterStaging
} from "./encounters/battleReplacement.js";
import { createSummonPersistence } from "./summons/summonPersistence.js";
import { summonPresetAutomation } from "./summons/summonPresetModel.js";
import { createJournalSystem } from "./journal/journal.js?v=journal-polish-20261008";
import { createMapDrawingSystem } from "./battleMap/drawingTools.js?v=journal-drawing-20261008";
import { createRoomMemberAccessManager } from "./rooms/memberAccessManager.js?v=membership-access-20261031";
import { createFogOfWarSystem } from "./battleMap/fogOfWar.js?v=stage7-performance-20261023";
import { createVisionSystem } from "./battleMap/visionSystem.js?v=fog-phase2-20261020";
import { createMapInteractionController } from "./battleMap/interactionController.js";
import { createMapObjectStore } from "./battleMap/objectPersistence.js?v=interactive-objects-20261022";
import { createMapObjectSystem } from "./battleMap/objectSystem.js?v=stage7-performance-20261023";
import { createPuzzleStore } from "./battleMap/puzzlePersistence.js?v=puzzle-environment-20261022";
import { createPuzzleEngine } from "./battleMap/puzzleEngine.js?v=puzzle-environment-20261022";
import { createPuzzleSystem } from "./battleMap/puzzleSystem.js?v=puzzle-environment-20261022";
import { createScenePersistence } from "./battleMap/scenePersistence.js?v=multi-floor-20261014";
import { createFloorSystem } from "./battleMap/floorSystem.js?v=battle-game-feel-20261016";
import {
  createFloorConnectionMarkers,
  measureConnectionDistanceFeet,
  validateFloorConnectionUse
} from "./battleMap/floorConnectionMarkers.js?v=battle-game-feel-20261016";
import {
  createTokenContextMenu,
  formatVisibleTokenStats,
  getTokenStatVisibility
} from "./tokens/tokenContextMenu.js?v=secure-token-privacy-20261021";
import { createTokenEditor } from "./tokens/tokenEditor.js?v=secure-token-privacy-20261021";
import {
  getLinkedTokenRecordId,
  requireLinkedTokenRecord
} from "./tokens/linkedRecord.js?v=battle-reliability-20261019";
import { createCombatFeedback } from "./combat/combatFeedback.js?v=battle-game-feel-20261016";
import {
  buildFloorTransitionPatch,
  resolveConnectionDestination
} from "./battleMap/sceneModel.js?v=multi-floor-20261014";
import { subscribeToActionBarDocument } from "./combat/actionBarPersistence.js";
import {
  getEconomyResourceForSection,
  applyActionEconomyCommand,
  createFreshActionEconomy,
  normalizeActionEconomy,
  synchronizeActionEconomy,
  synchronizeReactionEconomy,
  toActorSpellTurnState,
  hydrateActorSpellTurnState,
  toCombatTurnDocument
} from "./combat/actionEconomy.js";
import {
  applyCharacterActionResource,
  applyConfirmedSpellCast,
  consumeCharacterInventoryItem,
  getCharacterSpellSlotOptions,
  getCharacterSpellcastingSourceOptions,
  setCombatActionBarFavorite
} from "./combat/characterCombatCommands.js";

const visualPolish = installVisualPolish({ document, window });

console.log("Homebrew God app.js loaded");

// =====================================================
// APP SECTION 2 — FIREBASE / CLOUDINARY CONFIG
// =====================================================

const firebaseConfig = {
  apiKey: "AIzaSyCT1IqS08HyXsP-o6pXJfYtz8p6BtM9Cb4",
  authDomain: "homebrewgd.firebaseapp.com",
  projectId: "homebrewgd",
  storageBucket: "homebrewgd.firebasestorage.app",
  messagingSenderId: "1067340395343",
  appId: "1:1067340395343:web:03ad344ced2aaa16c48b3a",
  measurementId: "G-HWJRCXHN8P"
};

const cloudName = "dkezxpnl6";
const uploadPreset = "homebrewgod_maps";
const cloudinaryUploadEndpoint =
  "https://api.cloudinary.com/v1_1/" + cloudName + "/image/upload";
const cloudinaryDeleteEndpoint =
  "https://us-central1-homebrewgd.cloudfunctions.net/deleteCloudinaryAsset";
const CLOUDINARY_DELETE_TOKEN_MAX_AGE_MS = 9 * 60 * 1000;
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const firebaseEmulatorTestMode =
  ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname) &&
  new URLSearchParams(window.location.search).get("firebaseEmulator") === "1";

if (firebaseEmulatorTestMode) {
  connectAuthEmulator(
    auth,
    "http://127.0.0.1:9099",
    { disableWarnings: true }
  );
  connectFirestoreEmulator(
    db,
    "127.0.0.1",
    8080
  );
}

console.log("Firebase initialized");

if (window.__HOMEBREW_GOD_SMOKE__) {
  window.__HOMEBREW_GOD_SMOKE__.moduleLoaded = true;
  window.__HOMEBREW_GOD_SMOKE__.render();
}

// =====================================================
// APP SECTION 3 — PAGE ELEMENTS / STATE
// =====================================================

const $ = (id) => document.getElementById(id);

const E = {
  // Main screens
  authScreen: $("authScreen"),
  lobbyScreen: $("lobbyScreen"),
  roomDashboardScreen: $("roomDashboardScreen"),
  battleMapScreen: $("battleMapScreen"),
  monsterCreatorScreen: $("monsterCreatorScreen"),
  characterCreatorScreen: $("characterCreatorScreen"),
  magicItemCreatorScreen: $("magicItemCreatorScreen"),
  spellCreatorScreen: $("spellCreatorScreen"),
  npcCreatorScreen: $("npcCreatorScreen"),
  encounterCreatorScreen: $("encounterCreatorScreen"),
  summonCreatorScreen: $("summonCreatorScreen"),
  workshopScreen: $("workshopScreen"),
  persistenceConnectionStatus: $("persistenceConnectionStatus"),

  // Auth
  guestNameInput: $("guestNameInput"),
  guestButton: $("guestButton"),
  signupNameInput: $("signupNameInput"),
  signupEmailInput: $("signupEmailInput"),
  signupPasswordInput: $("signupPasswordInput"),
  signupButton: $("signupButton"),
  loginEmailInput: $("loginEmailInput"),
  loginPasswordInput: $("loginPasswordInput"),
  loginButton: $("loginButton"),
  logoutButton: $("logoutButton"),

  userNameText: $("userNameText"),
  userTypeText: $("userTypeText"),
  userIdText: $("userIdText"),
  myRoomsList: $("myRoomsList"),

  // Lobby / room
  roomNameInput: $("roomNameInput"),
  createRoomButton: $("createRoomButton"),
  joinRoomCodeInput: $("joinRoomCodeInput"),
  joinRoomButton: $("joinRoomButton"),
  roomStatusText: $("roomStatusText"),

  backToLobbyButton: $("backToLobbyButton"),
  openBattleMapButton: $("openBattleMapButton"),
  openBattleMapSeparateButton: $("openBattleMapSeparateButton"),
  currentRoomNameText: $("currentRoomNameText"),
  roomCodeText: $("roomCodeText"),
  copyRoomCodeButton: $("copyRoomCodeButton"),
  saveThisRoomButton: $("saveThisRoomButton"),
  deleteRoomButton: $("deleteRoomButton"),
  yourRoleText: $("yourRoleText"),
  playersList: $("playersList"),
  roomMemberAccessPanel: $("roomMemberAccessPanel"),

  // Room map controls
  dmMapControls: $("dmMapControls"),
  roomMapUploadInput: $("roomMapUploadInput"),
  uploadRoomMapButton: $("uploadRoomMapButton"),
  removeRoomMapButton: $("removeRoomMapButton"),
  saveCurrentMapButton: $("saveCurrentMapButton"),
  mapUploadStatus: $("mapUploadStatus"),
  roomMapsList: $("roomMapsList"),
  currentMapNameText: $("currentMapNameText"),
  roomMapPreviewImage: $("roomMapPreviewImage"),
  noRoomMapPreviewText: $("noRoomMapPreviewText"),

  // Battle map top bar
  backToRoomButton: $("backToRoomButton"),
  zoomOutButton: $("zoomOutButton"),
  zoomResetButton: $("zoomResetButton"),
  zoomInButton: $("zoomInButton"),
  battleRoomNameText: $("battleRoomNameText"),
  battleRoomCodeText: $("battleRoomCodeText"),
  battleMapNameText: $("battleMapNameText"),
  battleZoomText: $("battleZoomText"),
  battleMapImage: $("battleMapImage"),
  noBattleMapText: $("noBattleMapText"),
  battleMapViewer: $("battleMapViewer"),
  rulerToggleButton: $("rulerToggleButton"),
  mapFeetPerSquareInput:
    $("mapFeetPerSquareInput"),
  rulerStartElevationInput:
    $("rulerStartElevationInput"),
  rulerEndElevationInput:
    $("rulerEndElevationInput"),
  rulerStatus: $("rulerStatus"),
  templateShapeSelect:
    $("templateShapeSelect"),
  templateSizeInput:
    $("templateSizeInput"),
  templateSizeLabelText:
    $("templateSizeLabelText"),
  templateWidthControl:
    $("templateWidthControl"),
  templateWidthInput:
    $("templateWidthInput"),
  templateHeightControl:
    $("templateHeightControl"),
  templateHeightInput:
    $("templateHeightInput"),
  templateToggleButton:
    $("templateToggleButton"),
  templateClearButton:
    $("templateClearButton"),
  templateStatus:
    $("templateStatus"),
  battleVfxModeSelect:
    $("battleVfxModeSelect"),
  battleVfxSoundToggle: $("battleVfxSoundToggle"),
  animationLibraryButton: $("animationLibraryButton"),
  animationCreatorButton: $("animationCreatorButton"),
  battleVfxDebugPanel: $("battleVfxDebugPanel"),
  battleVfxDebugEnabledToggle: $("battleVfxDebugEnabledToggle"),
  battleVfxDebugShadowToggle: $("battleVfxDebugShadowToggle"),
  battleVfxDebugZToggle: $("battleVfxDebugZToggle"),
  battleVfxDebugScaleToggle: $("battleVfxDebugScaleToggle"),
  battleVfxDebugSpriteToggle: $("battleVfxDebugSpriteToggle"),
  battleVfxDebugParticleToggle: $("battleVfxDebugParticleToggle"),
  battleVfxDebugTrailToggle: $("battleVfxDebugTrailToggle"),
  battleVfxDebugGlowToggle: $("battleVfxDebugGlowToggle"),
  battleVfxDebugLayerToggle: $("battleVfxDebugLayerToggle"),
  battleVfxDebugLabelToggle: $("battleVfxDebugLabelToggle"),
  battleVfxTestFireballButton: $("battleVfxTestFireballButton"),
  battleVfxDebugReadout: $("battleVfxDebugReadout"),
  spellTemplateSelect:
    $("spellTemplateSelect"),
  loadSpellTemplateButton:
    $("loadSpellTemplateButton"),
  spellPreviewControl:
    $("spellPreviewControl"),
  resetSpellPreviewButton:
    $("resetSpellPreviewButton"),
  playSpellPreviewVfxButton:
    $("playSpellPreviewVfxButton"),
  stopSpellPreviewVfxButton:
    $("stopSpellPreviewVfxButton"),
  lightningVfxTestControl: $("lightningVfxTestControl"),
  lightningVfxTestSelect: $("lightningVfxTestSelect"),
  spellCastingPanel:
    $("spellCastingPanel"),
  spellCastingTitle:
    $("spellCastingTitle"),
  spellCastingCaster:
    $("spellCastingCaster"),
  spellCastingInstructions:
    $("spellCastingInstructions"),
  spellCastingSlotSelect:
    $("spellCastingSlotSelect"),
  spellCastingAimToggle: $("spellCastingAimToggle"),
  spellCastingIntentLabel: $("spellCastingIntentLabel"),
  spellCastingIntentInput: $("spellCastingIntentInput"),
  spellCastingAffected:
    $("spellCastingAffected"),
  confirmSpellCastButton:
    $("confirmSpellCastButton"),
  cancelSpellCastButton:
    $("cancelSpellCastButton"),
  spellCastingResolution:
    $("spellCastingResolution"),

  // Old quick battle map controls, kept safe if missing
  battleDmMapControls: $("battleDmMapControls"),
  battleMapUploadInput: $("battleMapUploadInput"),
  updateBattleMapButton: $("updateBattleMapButton"),
  battleMapUpdateStatus: $("battleMapUpdateStatus"),

  // Battle manager
  battleManagerBar: $("battleManagerBar"),
  battleManagerInner: $("battleManagerInner"),
  battleMapSurface: $("battleMapSurface"),
  floorSelectorPanel: $("floorSelectorPanel"),
  battleQuickActions: $("battleQuickActions"),
  battleInitiativePanel: $("battleInitiativePanel"),
  battleCampaignTimePanel: $("battleCampaignTimePanel"),
  battleToolsMenu: $("battleToolsMenu"),

  // Puzzle map
  puzzleMapControls: $("puzzleMapControls"),
  puzzleTileUploadInput: $("puzzleTileUploadInput"),
  addTileNorthButton: $("addTileNorthButton"),
  addTileSouthButton: $("addTileSouthButton"),
  addTileEastButton: $("addTileEastButton"),
  addTileWestButton: $("addTileWestButton"),
  centerPuzzleBoardButton: $("centerPuzzleBoardButton"),
  puzzleBoardReturnButton: $("puzzleBoardReturnButton"),
  puzzleTileFocusSelect: $("puzzleTileFocusSelect"),
  puzzleMapStatus: $("puzzleMapStatus"),
  puzzleMapBoard: $("puzzleMapBoard"),
  puzzleMapEmptyText: $("puzzleMapEmptyText"),

  // Tokens
  tokenBuilderControls: $("tokenBuilderControls"),
  tokenLayer: $("tokenLayer"),

  // Creator launchers
  creatorLauncherControls: $("creatorLauncherControls"),
  openMonsterCreatorButton: $("openMonsterCreatorButton"),
  openCharacterCreatorButton: $("openCharacterCreatorButton"),

  // Character creator navigation
  backFromCharacterCreatorButton: $("backFromCharacterCreatorButton")
};

let currentUser = null;
let currentRoomCode = null;
let currentRoomData = null;
let currentIsDM = false;
let currentRoomMembershipState = "unknown";
let currentMapId = null;
let displayedSharedMapUrl = null;

let latestMapsSnapshot = null;
let latestActivePlayersSnapshot = null;
let latestPuzzleTiles = null;
let savedRoomDocs = [];
let savedRoomsLastDoc = null;
let savedRoomsHasMore = false;
let savedRoomsLoadingMore = false;
let roomMapsLastDoc = null;
let roomMapsHasMore = false;
let roomMapsLoadingMore = false;
let roomMapsPaginationRoomCode = null;
let isMigratingLegacyPuzzleTiles = false;
let legacyPuzzleTileMigrationPromise = null;
let hasMigratedLegacyPuzzleTiles = false;

let battleZoom = 1;
const journalSystem = createJournalSystem({
  document,
  db,
  collection,
  doc,
  query,
  where,
  onSnapshot,
  setDoc,
  deleteDoc,
  runTransaction,
  writeBatch,
  serverTimestamp,
  requestConfirmation: requestAppConfirmation
});
const roomMemberAccessManager = createRoomMemberAccessManager({
  root: E.roomMemberAccessPanel,
  document,
  db,
  collection,
  doc,
  getDocs,
  query,
  where,
  writeBatch,
  serverTimestamp,
  requestConfirmation: requestAppConfirmation,
  notify: (message) => alert(message)
});
const mapDrawingSystem = createMapDrawingSystem({
  document,
  surface: E.battleMapSurface,
  quickActions: E.battleQuickActions,
  mapViewer: E.battleMapViewer,
  mapImage: E.battleMapImage,
  puzzleBoard: E.puzzleMapBoard,
  db,
  collection,
  doc,
  query,
  where,
  onSnapshot,
  setDoc,
  deleteDoc,
  updateDoc,
  writeBatch,
  serverTimestamp,
  requestConfirmation: requestAppConfirmation,
  getMapContext: getCurrentDrawingMapContext
});
let fogOfWarSystem = null;
let visionSystem = null;
let mapObjectSystem = null;
let mapObjectStore = null;
let puzzleSystem = null;
const mapInteractionController = createMapInteractionController({
  onOwnerChange: (owner) => {
    if (owner) {
      mapDrawingSystem.setActive?.(false);
      if (owner.id !== "fog-of-war") fogOfWarSystem?.setActive?.(false);
      if (owner.id !== "vision-walls") visionSystem?.setActive?.(false);
    }
  }
});
fogOfWarSystem = createFogOfWarSystem({
  document,
  surface: E.battleMapSurface,
  quickActions: E.battleQuickActions,
  mapViewer: E.battleMapViewer,
  mapImage: E.battleMapImage,
  puzzleBoard: E.puzzleMapBoard,
  db,
  collection,
  doc,
  query,
  where,
  onSnapshot,
  setDoc,
  getDocs,
  writeBatch,
  runTransaction,
  serverTimestamp,
  requestConfirmation: requestAppConfirmation,
  getMapContext: getCurrentDrawingMapContext,
  acquireInteraction: (cancel) => mapInteractionController.acquire({
    id: "fog-of-war",
    label: "Fog of War editing",
    cancel
  }),
  onSettingsChanged: () => visionSystem?.syncContext()
});
visionSystem = createVisionSystem({
  document,
  surface: E.battleMapSurface,
  quickActions: E.battleQuickActions,
  mapViewer: E.battleMapViewer,
  mapImage: E.battleMapImage,
  puzzleBoard: E.puzzleMapBoard,
  db,
  collection,
  doc,
  query,
  where,
  onSnapshot,
  setDoc,
  getDocs,
  writeBatch,
  serverTimestamp,
  requestConfirmation: requestAppConfirmation,
  getMapContext: getCurrentDrawingMapContext,
  getFogEnabled: () => fogOfWarSystem?.getState?.().enabled === true,
  setFogVisionState: (vision) => fogOfWarSystem?.setVisionState?.(vision),
  getAdditionalWalls: () => mapObjectSystem?.getVisionWalls?.() || [],
  acquireInteraction: (cancel) => mapInteractionController.acquire({
    id: "vision-walls",
    label: "Vision wall editing",
    cancel
  })
});
document.getElementById("drawingToggleButton")?.addEventListener("click", () => {
  mapInteractionController.cancel("drawing-start");
}, true);
let battleMapRuler = null;
let battleMapTemplates = null;
let battleMapVfx = null;
let battleMapVfxSequences = null;
let battleMapCombatVfx = null;
let battleMapAnimations = null;
let battleMapCombatPresentation = null;
let floorSystem = null;
let activeCombatTargetingCleanup = null;
let tokenAutomation = null;
let combatEffectPersistence = null;
let latestCombatEffectRecords = [];
const combatEffectLifecycle = createCombatEffectLifecycle({
  onChange: handleCombatEffectLifecycleChange,
  onEnd: handleCombatEffectEnded
});
combatEffectPersistence = createCombatEffectPersistence({
  db,
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  getRoomId: () => currentRoomCode || "",
  getUserId: () => currentUser?.uid || "",
  getIsDm: () => currentIsDM === true,
  onWarning: (message) => console.warn(message)
});
let spellOutcomePanelSystem = null;
let standingController = null;
let activeSpellOutcomeRequestId = "";
let gameplayEffectPersistence = null;
let latestGameplayEffectRecords = [];
let latestSpellTurnHistory = [];
let gameplayEffectPanelSystem = null;
const gameplayEffectVisualHandles = new Map();
const gameplayEffectExpirationRetries = new Map();
const gameplayEffectRegistry = createEffectRegistry();
const gameplayEffectRuntime = createEffectRuntime({
  registry: gameplayEffectRegistry,
  onChange: handleGameplayEffectRuntimeChange,
  onVisual: playGameplayEffectVisual
});
gameplayEffectPersistence = createEffectPersistence({
  db,
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  getRoomId: () => currentRoomCode || "",
  getUserId: () => currentUser?.uid || "",
  getIsDm: () => currentIsDM === true,
  runTransaction,
  prepareTargetMutation: async (transaction, record, remove, captureActorRevision, options = {}) => {
    const { prepareConditionMutation } = await import("./effects/conditionPersistence.js");
    return prepareConditionMutation(transaction, { db, doc, roomCode: record.roomCode, userUid: currentUser?.uid, record, remove, serverTimestamp, captureActorRevision, ...options, tokenCollection: tokenCollectionForRecord(tokenSystem?.getRoomTokens?.().find((token) => token.id === record.targetTokenId) || {}) });
  },
  onTargetCommitted: (target, roomCode) => { if (currentRoomCode === roomCode && target) reconcileCombatPresentationEffects(target); },
  onHistory: (records) => { latestSpellTurnHistory=records;gameplayEffectPanelSystem?.renderActive?.(); },
  onWarning: (message) => console.warn(message)
});
async function uploadAnimationSprite(file) {
  const uploaded = await uploadMapToCloudinary(file);
  return {
    url: uploaded.secure_url,
    publicId: uploaded.public_id || null,
    resourceType: uploaded.resource_type || "image"
  };
}
const animationDocumentSession = configureAnimationSession(document, {
  presentation: { db, doc, getDoc, setDoc, serverTimestamp, getUserId: () => currentUser?.uid || null },
  persistence: {
    db,
    getUserId: () => currentUser?.uid || null,
    getRoomId: () => currentRoomCode,
    collection,
    doc,
    getDocs,
    setDoc,
    deleteDoc,
    serverTimestamp,
    uploadSprite: uploadAnimationSprite
  }
});
const roomAnimationPersistence = createRoomAnimationPersistence({
  library: animationDocumentSession.library,
  db,
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  serverTimestamp,
  getUserId: () => currentUser?.uid || null,
  getRoomId: () => currentRoomCode,
  getIsDm: () => currentIsDM === true,
  uploadSprite: uploadAnimationSprite
});
extendAnimationPersistenceWithRoom(
  animationDocumentSession.persistence,
  roomAnimationPersistence
);
const BATTLE_VFX_MODE_STORAGE_KEY =
  "homebrewGodBattleVfxMode";
let activeSpellTemplateInstruction = null;
let activeSpellPreviewSpell = null;
let activeSpellPreviewSession = null;
let spellPreviewLoading = false;
let customSpellPreviewRoomCode = "";
let customSpellPreviewCharacters = [];
let spellPreviewGeneration = 0;
let spellPreviewCasterMarker = null;
let spellPreviewTargetMarker = null;
let spellPreviewRangeLine = null;
let lastSpellPreviewVfxEvent = null;
let lastSpellPreviewVfxResult = null;
let activeGuidedSpellDeclaration = null;
let activeMappedGuidedDeclarationControls = null;
let activeCommandCastingControls = null;
let activeSpellCastingSession = null;
let activeSpellCastingCasterPoint = null;
let activeSpellCastingCasterElevationFeet = 0;
let activeSpellCastingConfirm = null;
let activeSpellInteractionRelease = null;
let activeSpellActionLifecycle = null;

const appRealtimeListeners =
  createRealtimeListenerRegistry({
    onStopError: (error, context) => {
      console.warn(
        `Could not stop ${context.name} listener:`,
        error
      );
    }
  });
let activeMainScreenName = "";
let navigationController = null;
let navigationToolDrawer = null;
let activeEffectsPanel = null;

let tokenSystem = null;
let initiativeSystem = null;
let initiativePanelSystem = null;
let movementSystem = null;
let movementPanelSystem = null;
let combatActionBarSystem = null;
let tokenContextMenuSystem = null;
let tokenEditorSystem = null;
let floorConnectionMarkerSystem = null;
let combatFeedbackSystem = null;
let battleMapLighting = null;
let characterCreatorSystem = null;
let monsterCreatorSystem = null;
let magicItemCreatorSystem = null;
let magicItemPersistence = null;
let spellCreatorSystem = null;
let spellPersistence = null;
let npcCreatorSystem = null;
let npcPersistence = null;
let npcRelationshipPersistence = null;
let encounterCreatorSystem = null;
let encounterPersistence = null;
let summonCreatorSystem = null;
let summonPersistence = null;
let workshopSystem = null;
let workshopPersistence = null;
let libraryAggregator = null;
let accountLibraryIndex = null;
let characterCreatorModulePromise = null;
let monsterCreatorModulePromise = null;
let magicItemCreatorModulePromise = null;
let spellCreatorModulePromise = null;
let npcCreatorModulePromise = null;
let encounterCreatorModulePromise = null;
let summonCreatorModulePromise = null;
let combatActionBarModulePromise = null;
let lastHandledTurnAdvanceRequestId = "";

let activeSessionId = makeActiveSessionId();
let activeSessionRoomCode = null;
let activeSessionRole = null;
let activePlayerHeartbeatTimer = null;
let activePlayerPresenceAttempt = null;
const staleActivePlayerCleanupAttempts = new Map();

const ACTIVE_PLAYER_HEARTBEAT_MS = 25000;
const ACTIVE_PLAYER_STALE_MS = 120000;
const ACTIVE_PLAYER_CLEANUP_RETRY_MS = 60000;
const COLLECTION_PAGE_SIZE = 20;
const PUZZLE_COORDINATE_LIMIT = 50;
const PUZZLE_MAX_GRID_SPAN = 12;
const ROOM_DELETE_BATCH_SIZE = 400;
const MAX_IMAGE_UPLOAD_BYTES =
  MAX_SECURE_IMAGE_BYTES;

function makeActiveSessionId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return String(Date.now()) + "-" + Math.random().toString(36).slice(2);
}

const startupParams = new URLSearchParams(window.location.search);
const startupRoomCode = String(startupParams.get("room") || "").trim().toUpperCase();
const battleGameFeelTestMode = startupParams.has("battleGameFeelTest");
let battleGameFeelTestRoomCode = "";
const startupView = startupParams.get("view");
const startupCharacterStep = startupParams.get("step");
let alreadyUsedStartupLink = false;

// =====================================================
// APP SECTION 4 — HELPERS
// =====================================================

let battleToolbarInitialized = false;

function closeBattleMapMenus(restoreFocus = false) {
  for (const menu of document.querySelectorAll("#battleTopBar > .battleToolbarMenu[open]")) {
    menu.open = false;
    if (restoreFocus) menu.querySelector("summary")?.focus();
  }
}

function initializeBattleMapToolbar() {
  if (battleToolbarInitialized) return;
  battleToolbarInitialized = true;
  const menus = [...document.querySelectorAll("#battleTopBar > .battleToolbarMenu")];
  for (const menu of menus) {
    const panel=menu.querySelector(':scope > .battleToolbarPanel');
    if(panel&&!panel.querySelector('[data-battle-menu-close]')){const close=document.createElement('button');close.type='button';close.dataset.battleMenuClose='';close.textContent='Close';close.setAttribute('aria-label','Close '+(menu.querySelector('summary span')?.textContent?.trim()||'map')+' menu');close.addEventListener('click',()=>{menu.open=false;menu.querySelector('summary')?.focus({preventScroll:true});});panel.prepend(close);}
    menu.addEventListener("toggle", () => {
      if (menu.open) for (const other of menus) if (other !== menu) other.open = false;
    });
  }
  document.addEventListener("pointerdown", event => {
    // The animation dialog is outside the toolbar so its collapsible sections
    // do not become toolbar menus. Keep the launching menu while editing.
    if (document.getElementById("animationLibraryDialog")?.open) return;
    for (const menu of menus) if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  window.addEventListener("keydown", event => {
    if (document.getElementById("animationLibraryDialog")?.open) return;
    if (event.key === "Escape" && menus.some(menu => menu.open)) {
      event.preventDefault();
      // Dismiss the menu, not the map's current targeting session.
      event.stopImmediatePropagation();
      closeBattleMapMenus(true);
    }
  }, true);
  // Wrapped controls and cast confirmation can resize the map without a
  // window resize. Keep all presentation layers on the same map bounds.
  if (typeof ResizeObserver !== "undefined" && E.battleMapSurface) {
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (E.battleMapScreen.classList.contains("hidden")) return;
        battleMapRuler?.refresh();
        battleMapTemplates?.refresh();
        renderActiveSpellPreviewPlacement();
        battleMapVfx?.refresh();
        battleMapLighting?.refresh();
        mapObjectSystem?.refresh();
      });
    });
    observer.observe(E.battleMapSurface);
    window.addEventListener("pagehide", (event) => {
      if (!shouldTearDownPage(event)) return;
      observer.disconnect();
      cancelAnimationFrame(frame);
    }, { once: true });
  }
}

function syncMainScreenRoute(screenName) {
  if (!currentRoomCode || !window.history?.replaceState) return;
  const routeUrl = new URL(window.location.href);
  routeUrl.searchParams.set("room", currentRoomCode);
  if (["battle", "characterCreator", "monsterCreator", "magicItemCreator", "spellCreator", "npcCreator", "encounterCreator", "summonCreator", "workshop"].includes(screenName)) {
    routeUrl.searchParams.set("view", screenName);
  } else {
    routeUrl.searchParams.delete("view");
  }
  if (screenName !== "characterCreator") routeUrl.searchParams.delete("step");
  window.history.replaceState(window.history.state, "", routeUrl);
}

function navigateMainScreen(screenName) {
  // Once a loaded room accepts a newer navigation, a delayed startup callback
  // must not restore the older URL view over that choice.
  if (!alreadyUsedStartupLink && startupRoomCode === currentRoomCode && currentRoomData) alreadyUsedStartupLink = true;
  syncMainScreenRoute(screenName);
  if (screenName !== "battle") {
    navigationToolDrawer?.close({ focus: false });
    spellOutcomePanelSystem?.collapse();
  }
  initializeBattleMapToolbar();
  closeBattleMapMenus();
  E.authScreen.classList.add("hidden");
  E.lobbyScreen.classList.add("hidden");
  E.roomDashboardScreen.classList.add("hidden");
  E.battleMapScreen.classList.add("hidden");
  E.monsterCreatorScreen.classList.add("hidden");
  E.characterCreatorScreen.classList.add("hidden");
  E.magicItemCreatorScreen.classList.add("hidden");
  E.spellCreatorScreen.classList.add("hidden");
  E.npcCreatorScreen.classList.add("hidden");
  E.encounterCreatorScreen.classList.add("hidden");
  E.summonCreatorScreen.classList.add("hidden");
  E.workshopScreen.classList.add("hidden");

  if (screenName === "auth") E.authScreen.classList.remove("hidden");
  if (screenName === "lobby") E.lobbyScreen.classList.remove("hidden");
  if (screenName === "room") E.roomDashboardScreen.classList.remove("hidden");
  if (screenName === "battle") E.battleMapScreen.classList.remove("hidden");
  if (screenName === "monsterCreator") E.monsterCreatorScreen.classList.remove("hidden");
  if (screenName === "characterCreator") E.characterCreatorScreen.classList.remove("hidden");
  if (screenName === "magicItemCreator") E.magicItemCreatorScreen.classList.remove("hidden");
  if (screenName === "spellCreator") E.spellCreatorScreen.classList.remove("hidden");
  if (screenName === "npcCreator") E.npcCreatorScreen.classList.remove("hidden");
  if (screenName === "encounterCreator") E.encounterCreatorScreen.classList.remove("hidden");
  if (screenName === "summonCreator") E.summonCreatorScreen.classList.remove("hidden");
  if (screenName === "workshop") E.workshopScreen.classList.remove("hidden");

  if (currentRoomCode && screenName === "characterCreator") {
    void initCharacterCreatorSystem();
  }
  if (currentRoomCode && screenName === "monsterCreator") {
    void initMonsterCreatorSystem();
  }
  if (currentRoomCode && screenName === "magicItemCreator") {
    void initMagicItemCreatorSystem();
  }
  if (currentRoomCode && screenName === "spellCreator") {
    void initSpellCreatorSystem();
  }
  if (currentRoomCode && screenName === "npcCreator") {
    void initNpcCreatorSystem();
  }
  if (currentRoomCode && screenName === "encounterCreator") {
    void initEncounterCreatorSystem();
  }
  if (currentRoomCode && screenName === "summonCreator") {
    void initSummonCreatorSystem();
  }
  if (currentRoomCode && screenName === "workshop") {
    void initWorkshopSystem();
  }

  if (screenName === "battle") {
    battleMapRuler?.refresh();
    battleMapTemplates?.refresh();
    battleMapVfx?.refresh();
    battleMapLighting?.refresh();
  }

  if (
    currentRoomCode &&
    currentRoomData &&
    (screenName === "room" || screenName === "battle")
  ) {
    showSharedMap(
      buildMapForCurrentFloorOrRoom(
        currentRoomData
      )
    );
    if (
      screenName === "room" &&
      latestMapsSnapshot
    ) {
      renderRoomMaps(
        latestMapsSnapshot
      );
    }
  }

  syncRealtimeListenersForScreen(screenName);
  combatActionBarSystem?.setScreen?.(screenName);
  tokenContextMenuSystem?.setScreen?.(screenName);
  floorConnectionMarkerSystem?.setScreen?.(screenName);
  combatFeedbackSystem?.setScreen?.(screenName);
  if (screenName === "battle") void ensureCombatActionBar();
  navigationController?.setContext({
    screen: screenName,
    role: currentIsDM ? "dm" : "player",
    roomOpen: Boolean(currentRoomCode)
  });
}

function getActiveDraftCreator() {
  const creators = {
    monsterCreator: monsterCreatorSystem,
    magicItemCreator: magicItemCreatorSystem,
    spellCreator: spellCreatorSystem,
    npcCreator: npcCreatorSystem,
    encounterCreator: encounterCreatorSystem,
    summonCreator: summonCreatorSystem
  };
  return creators[activeMainScreenName] || null;
}

async function confirmActiveCreatorNavigation(nextScreenName) {
  if (nextScreenName === activeMainScreenName) return true;
  const creator = getActiveDraftCreator();
  if (typeof creator?.confirmNavigation !== "function") return true;
  return creator.confirmNavigation();
}

async function requestMainScreenNavigation(screenName) {
  if (!await confirmActiveCreatorNavigation(screenName)) return false;
  navigateMainScreen(screenName);
  return true;
}

function text(el, value) {
  if (el) el.textContent = value;
}

const persistenceMonitor =
  createPersistenceMonitor({
    onChange: function (state) {
      if (
        !E.persistenceConnectionStatus
      ) {
        return;
      }

      E.persistenceConnectionStatus
        .dataset.connectionState =
          state.id;
      E.persistenceConnectionStatus
        .classList.toggle(
          "hidden",
          state.id === "connected"
        );
      text(
        E.persistenceConnectionStatus,
        state.label
      );
    }
  });

function addOptionalEventListener(element, eventName, handler) {
  if (element) {
    element.addEventListener(eventName, handler);
  }
}

// =====================================================
// APP SECTION 4A — CENTRAL CAMPAIGN / WORLD TIME
// Firestore stores one authoritative room clock. The module owns all math.
// =====================================================

const campaignTimeSystem = createTimeSystem({
  canMutate: function () {
    return currentIsDM === true;
  },
  commit: commitCampaignTimeCommand
});

if (E.battleMapSurface) {
  battleMapLighting = createMapLighting({
    surface: E.battleMapSurface,
    mapImage: E.battleMapImage
  });
}

initiativeSystem = createInitiativeSystem({
  canMutate: function () {
    return currentIsDM === true;
  },
  commit: commitInitiativeCommand,
  onCombatStart: function () {
    return campaignTimeSystem.startCombatTime();
  },
  onRoundComplete: function () {
    return campaignTimeSystem.advanceCombatRound();
  },
  onRoundRevert: function () {
    return campaignTimeSystem.rewindCombatRound();
  },
  onCombatEnd: function () {
    return campaignTimeSystem.endCombatTime();
  }
});

movementSystem = createMovementSystem({
  getInitiativeState: function () {
    return initiativeSystem?.getState?.() || {};
  },
  getTokens: function () {
    return tokenSystem?.getRoomTokens?.() || [];
  },
  getMovementCost: function(token,mode,command){return getTerrainMovementRules({room:{...(currentRoomData||{}),terrainConcentrationByActor:spellOutcomePanelSystem?.getTerrainConcentration?.()||{}},token,command,mode,baseRules:getMovementCostRules({effects:getGameplayEffectsForToken(token?.id||token?.tokenId),mode})});},
  validateMovement: (token,command) => previewConditionMovement({actor:spellOutcomePanelSystem?.getActorForToken(token)||{},token,effects:getGameplayEffectsForToken(token.id),tokens:tokenSystem?.getRoomTokens?.()||[],command}),
  getEffectiveBaseSpeed: function (token, baseSpeed) {
    return calculateEffectModifiers({
      base: { speed: baseSpeed },
      effects: getGameplayEffectsForToken(token?.id || token?.tokenId)
    }).speed;
  },
  getUserUid: function () {
    return currentUser?.uid || "";
  },
  getIsDm: function () {
    return currentIsDM === true;
  },
  commit: commitMovementCommand
});

function formatCampaignDuration(seconds) {
  const total = Math.max(
    0,
    Math.floor(Number(seconds) || 0)
  );

  if (total === 1) {
    return "1 second";
  }

  return `${total} seconds`;
}

function setCampaignTimeStatus(message) {
  document.querySelectorAll(
    "[data-time-status]"
  ).forEach((element) => {
    text(element, message || "");
  });
}

function setCampaignTimeControlsBusy(isBusy) {
  document.querySelectorAll(
    "[data-time-dm-controls] button, " +
      "[data-time-dm-controls] input"
  ).forEach((element) => {
    element.disabled = isBusy === true;
  });
}

function renderCampaignTime(state) {
  const safeState = normalizeTimeState(
    state
  );
  const current = getTimeComponents(
    safeState
  );
  const isCombat =
    safeState.timeMode ===
      TIME_MODES.COMBAT;
  const initiativeCombatActive =
    initiativeSystem?.getState()
      .combatActive === true;
  const modeLabel = isCombat
    ? "Combat"
    : "Exploration";
  const dateLabel =
    `Week ${current.week} · ` +
    `Day ${current.day} — ` +
    current.weekday;
  const clockLabel = [
    current.hour,
    current.minute,
    current.second
  ].map((part) => {
    return String(part).padStart(2, "0");
  }).join(":");
  const combatRound =
    safeState.combatRoundsCompleted + 1;
  const combatElapsed =
    safeState.combatRoundsCompleted * 6;

  document.querySelectorAll(
    "[data-time-mode-label]"
  ).forEach((element) => {
    text(element, modeLabel);
  });
  document.querySelectorAll(
    "[data-time-date]"
  ).forEach((element) => {
    text(element, dateLabel);
  });
  document.querySelectorAll(
    "[data-time-clock]"
  ).forEach((element) => {
    text(element, clockLabel);
    element.setAttribute(
      "datetime",
      clockLabel
    );
  });
  document.querySelectorAll(
    "[data-time-summary]"
  ).forEach((element) => {
    text(
      element,
      `Day ${current.day} · ${clockLabel}`
    );
  });
  document.querySelectorAll(
    "[data-time-paused]"
  ).forEach((element) => {
    element.classList.toggle(
      "hidden",
      !safeState.timePaused
    );
  });
  document.querySelectorAll(
    "[data-time-combat]"
  ).forEach((element) => {
    element.classList.toggle(
      "hidden",
      !isCombat
    );
  });
  document.querySelectorAll(
    "[data-time-round]"
  ).forEach((element) => {
    text(element, String(combatRound));
  });
  document.querySelectorAll(
    "[data-time-combat-elapsed]"
  ).forEach((element) => {
    text(
      element,
      formatCampaignDuration(
        combatElapsed
      )
    );
  });
  document.querySelectorAll(
    "[data-time-dm-controls]"
  ).forEach((element) => {
    element.classList.toggle(
      "hidden",
      currentIsDM !== true
    );
  });
  document.querySelectorAll(
    "[data-time-start-combat]"
  ).forEach((element) => {
    element.classList.toggle(
      "hidden",
      isCombat
    );
  });
  document.querySelectorAll(
    "[data-time-complete-round]"
  ).forEach((element) => {
    element.classList.toggle(
      "hidden",
      !isCombat || initiativeCombatActive
    );
    element.disabled = initiativeCombatActive;
  });
  document.querySelectorAll(
    "[data-time-end-combat]"
  ).forEach((element) => {
    element.classList.toggle(
      "hidden",
      !isCombat || initiativeCombatActive
    );
  });
  document.querySelectorAll(
    "[data-time-toggle-pause]"
  ).forEach((element) => {
    text(
      element,
      safeState.timePaused
        ? "Resume"
        : "Pause"
    );
  });
}

async function commitCampaignTimeCommand(
  command,
  context
) {
  if (
    !currentRoomCode &&
    window.__HOMEBREW_GOD_SMOKE__
  ) {
    return applyTimeCommand(
      context.previousState,
      command
    );
  }

  if (
    !currentRoomCode ||
    !currentUser ||
    currentIsDM !== true
  ) {
    throw new Error(
      "Only the room DM can change campaign time."
    );
  }

  const roomCode = currentRoomCode;
  const userUid = currentUser.uid;
  const roomRef = doc(
    db,
    "rooms",
    roomCode
  );
  let committedState = null;

  await runTransaction(
    db,
    async function (transaction) {
      const roomSnapshot =
        await transaction.get(roomRef);

      if (!roomSnapshot.exists()) {
        throw new Error("Room not found.");
      }

      const latestRoom =
        roomSnapshot.data() || {};

      if (latestRoom.dmUid !== userUid) {
        throw new Error(
          "Only the room DM can change campaign time."
        );
      }

      const previousState =
        normalizeTimeState(latestRoom);
      const nextState = applyTimeCommand(
        previousState,
        command
      );
      committedState = nextState;

      if (
        timeStatesEqual(
          previousState,
          nextState
        )
      ) {
        return;
      }

      transaction.update(roomRef, {
        ...toRoomTimeFields(nextState),
        updatedAt: serverTimestamp()
      });
    }
  );

  if (
    currentRoomCode === roomCode &&
    currentRoomData
  ) {
    currentRoomData = {
      ...currentRoomData,
      ...toRoomTimeFields(
        committedState
      )
    };
  }

  return committedState;
}

function getEffectiveMovementSpeedForCombatant(combatant) {
  const token = tokenSystem?.getRoomTokens?.().find(
    (entry) => entry.id === combatant?.tokenId
  );
  if (!token) return combatant?.baseSpeed;
  return calculateEffectModifiers({
    base: { speed: readTokenBaseSpeed(token) },
    effects: getGameplayEffectsForToken(token.id)
  }).speed;
}

async function commitInitiativeCommand(
  command,
  context
) {
  if (
    !currentRoomCode &&
    window.__HOMEBREW_GOD_SMOKE__
  ) {
    return {
      state: context.previewState,
      effects: context.previewEffects
    };
  }

  if (
    !currentRoomCode ||
    !currentUser ||
    currentIsDM !== true
  ) {
    throw new Error(
      "Only the room DM can change initiative."
    );
  }

  const roomCode = currentRoomCode;
  const userUid = currentUser.uid;
  const roomRef = doc(db, "rooms", roomCode);
  let committedTransition = null;

  await runTransaction(
    db,
    async function (transaction) {
      const roomSnapshot =
        await transaction.get(roomRef);

      if (!roomSnapshot.exists()) {
        throw new Error("Room not found.");
      }

      const latestRoom = roomSnapshot.data() || {};
      if (latestRoom.dmUid !== userUid) {
        throw new Error(
          "Only the room DM can change initiative."
        );
      }

      committedTransition =
        buildInitiativeRoomTransition(
        latestRoom,
          command,
          {
            getEffectiveBaseSpeed:
              getEffectiveMovementSpeedForCombatant
          }
      );

      const previousInitiative =
        normalizeInitiativeState(latestRoom);
      const nextInitiative =
        committedTransition.state;
      const activeTokenId = String(
        nextInitiative.currentCombatantId || ""
      ).trim();
      const turnStarted =
        nextInitiative.combatActive === true &&
        Boolean(activeTokenId) &&
        (
          previousInitiative.combatActive !== true ||
          previousInitiative.currentCombatantId !== activeTokenId ||
          previousInitiative.turnCounter !== nextInitiative.turnCounter ||
          previousInitiative.roundNumber !== nextInitiative.roundNumber
        );
      let turnStartWrite = null;

      if (turnStarted) {
        const turnRef = doc(
          db,
          "rooms",
          roomCode,
          "combatTurns",
          activeTokenId
        );
        const turnSnapshot =
          await transaction.get(turnRef);
        const previousTurn = normalizeActionEconomy(
          turnSnapshot.exists()
            ? turnSnapshot.data()
            : {}
        );
        const freshTurn = {
          ...createFreshActionEconomy(
            nextInitiative,
            activeTokenId
          ),
          revision: previousTurn.revision,
          updatedAtMillis:
            previousTurn.updatedAtMillis
        };
        turnStartWrite = {
          ref: turnRef,
          state: applyActionEconomyCommand(
            freshTurn,
            {
              type: "turn-start",
              resource: "free",
              actorUid: userUid,
              updatedAtMillis: Date.now()
            }
          )
        };
      }

      if (
        !committedTransition.initiativeChanged &&
        !committedTransition.timeChanged &&
        !committedTransition.movementChanged
      ) {
        return;
      }

      committedTransition.roomFields.spellTurns=await prepareSpellTurnTransition(transaction,{db,doc,roomCode,clock:latestRoom.spellTurns,previous:previousInitiative,next:nextInitiative});
      transaction.update(roomRef, {
        ...committedTransition.roomFields,
        ...(latestRoom.turnAdvanceRequest
          ? { turnAdvanceRequest: deleteField() }
          : {}),
        updatedAt: serverTimestamp()
      });
      if (turnStartWrite) {
        transaction.set(turnStartWrite.ref, {
          ...toCombatTurnDocument(
            turnStartWrite.state
          ),
          updatedAt: serverTimestamp()
        });
      }
    }
  );

  if (
    currentRoomCode === roomCode &&
    currentRoomData &&
    committedTransition
  ) {
    currentRoomData = {
      ...currentRoomData,
      ...committedTransition.roomFields
    };
    campaignTimeSystem.applyRoomSnapshot(
      committedTransition.timeState
    );
  }

  return committedTransition
    ? {
        state: committedTransition.state,
        effects: []
      }
    : null;
}

async function commitMovementCommand(command, context) {
  if (!currentRoomCode && window.__HOMEBREW_GOD_SMOKE__) {
    currentRoomData = {
      ...(currentRoomData || {}),
      ...toRoomMovementFields(context.previewState)
    };
    tokenSystem?.applyConfirmedPosition?.(
      command.tokenId,
      context.previewState?.lastConfirmedPosition || command.endPosition
    );
    return { state: context.previewState };
  }

  if (!currentRoomCode || !currentUser) {
    throw new Error("Open a room before confirming movement.");
  }

  const roomCode = currentRoomCode;
  const userUid = currentUser.uid;
  const roomRef = doc(db, "rooms", roomCode);
  const tokenRef = doc(db, "rooms", roomCode, "tokens", command.tokenId);
  let committedState = null;

  await runActorTransaction({db,doc,runTransaction,roomCode,userUid,sourceKind:'characters',sourceActorId:command.tokenId,allowOwnedCharacterRetry:true,getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid||''})}, async function (transaction,capture) {
    const [roomSnapshot, tokenSnapshot] = await Promise.all([
      transaction.get(roomRef),
      transaction.get(tokenRef)
    ]);
    if (!roomSnapshot.exists()) throw new Error("Room not found.");
    if (!tokenSnapshot.exists()) throw new Error("The active token no longer exists.");

    const latestRoom = roomSnapshot.data() || {};
    const token = {
      ...tokenSnapshot.data(),
      id: tokenSnapshot.id
    };
    const isDm = latestRoom.dmUid === userUid;
    if (!canControlToken(token, { isDm, userUid })) {
      throw new Error("You do not control that token.");
    }
    if (command.force === true && !isDm) {
      throw new Error("Only the DM can force movement.");
    }

    const initiative = normalizeInitiativeState(latestRoom);
    if (
      initiative.combatActive !== true ||
      initiative.currentCombatantId !== command.tokenId
    ) {
      throw new Error("Only the current combatant can use turn movement.");
    }
    const activeEffects=await readCombatEffects(transaction,{db,doc,roomCode,token,context:{initiative,worldTime:latestRoom.worldTime||0,spellTurns:latestRoom.spellTurns},areaSources:(spellOutcomePanelSystem?.getAreas()||[]).map(e=>({kind:e.source.kind,id:e.source.id}))});
    const previousMovement=latestRoom.movementState||{};
    const movementMode=previousMovement.movementTurnKey===createMovementTurnKey(initiative)?previousMovement.movementMode||'walk':'walk';
    const effectiveSpeed=calculateEffectModifiers({base:{speed:readMovementModeSpeed(token,movementMode)},effects:activeEffects}).speed;
    const latestMovement = synchronizeMovementState(
      latestRoom,
      initiative,
      {
        activeToken: token,
        baseSpeed: effectiveSpeed,
        recalculateSpeed: true,
        tokenExists: true
      }
    );
    if (latestMovement.movementTurnKey !== command.turnKey) {
      throw new Error("That movement preview belongs to an expired turn.");
    }
    if (command.type === "select-movement-mode") {
      const mode = String(command.mode || "").toLowerCase();
      const rawSpeed=readMovementModeSpeed(token,mode);
      const allowedSpeed=calculateEffectModifiers({base:{speed:rawSpeed},effects:activeEffects}).speed;
      if (!Number.isFinite(allowedSpeed) || allowedSpeed <= 0 || ![rawSpeed,allowedSpeed].includes(Number(command.speed))) {
        throw new Error("That movement mode is not available to this token.");
      }
      committedState = applyMovementMode(latestMovement, { mode, speed: allowedSpeed });
      transaction.update(roomRef, {
        ...toRoomMovementFields(committedState),
        updatedAt: serverTimestamp()
      });
      return;
    }
    if (command.type !== "confirm-movement") {
      throw new Error("That movement command is not supported.");
    }
    const positionChanged =
      Math.abs(Number(token.x) - Number(command.startPosition?.x)) > 0.001 ||
      Math.abs(Number(token.y) - Number(command.startPosition?.y)) > 0.001 ||
      !Number.isFinite(Number(token.elevation ?? token.elevationFeet ?? 0)) ||
      !Number.isFinite(Number(command.startPosition?.elevation ?? command.startPosition?.elevationFeet ?? 0)) ||
      Math.abs(Number(token.elevation ?? token.elevationFeet ?? 0) - Number(command.startPosition?.elevation ?? command.startPosition?.elevationFeet ?? 0)) > 0.001;
    if (positionChanged) {
      throw new Error("The token moved on another client. Preview the move again.");
    }

    if (!command.measurement) {
      throw new Error("That movement preview is missing map measurement data. Preview the move again.");
    }
    if (['sceneId','floorId'].some(key=>Object.hasOwn(command,key)&&String(command[key])!==String(token[key]||''))) throw new Error('The token changed map or floor. Preview its movement again.');
    await prepareConditionMovementGuard(transaction,{db,doc,roomCode,token,command,context:{initiative,worldTime:latestRoom.worldTime||0,spellTurns:latestRoom.spellTurns},sourceTokenIds:(tokenSystem?.getRoomTokens?.()||[]).filter(t=>t.visibility!=='dm').map(t=>t.id)});
    const terrainRoom=await readSpellTerrainContext(transaction,{db,doc,roomCode,room:latestRoom});
    const costRules=getTerrainMovementRules({room:terrainRoom,token,command,mode:movementMode,baseRules:getMovementCostRules({effects:activeEffects,mode:movementMode})});
    if(costRules.requiresFlightDecision)throw new Error('Prone flight needs the DM to resolve hovering, magical support or falling before this move.');
    if(Math.abs((Number(command.costMultiplier)||1)-costRules.costMultiplier)>.000001)throw new Error('Movement conditions changed. Preview this move again.');
    const verifiedDistanceFeet = deriveMovementDistance(command);
    const withPending = createPendingMovement(latestMovement, {
      ...command,
      distanceFeet: verifiedDistanceFeet,
      ...costRules
    });
    committedState = confirmPendingMovement(withPending, {
      force: command.force === true
    });
    const confirmedPosition = committedState.lastConfirmedPosition;
    const movementTime=Date.now();
    const movementJournal=await prepareSpellMovementJournal(transaction,{db,doc,roomCode,userUid,room:latestRoom,token,from:{x:Number(token.x),y:Number(token.y),elevation:Number(token.elevation??token.elevationFeet??0)},to:{x:confirmedPosition.x,y:confirmedPosition.y,elevation:Number(token.elevation??token.elevationFeet??0)},measurement:command.measurement,kind:command.force===true||Number(confirmedPosition.elevation??0)!==Number(token.elevation??token.elevationFeet??0)?'review':'willing',commandId:command.movementCommandId||crypto.randomUUID(),movementStamp:movementTime,capture});
    const now = movementTime;
    if(movementJournal)transaction.update(movementJournal.ref,{[movementJournal.stateKey]:movementJournal.state,revision:movementJournal.revision,updatedAtMillis:now,updatedAt:serverTimestamp()});
    transaction.update(tokenRef, {
      x: confirmedPosition.x,
      y: confirmedPosition.y,
      movedAtMillis: now,
      updatedAtMillis: now,
      updatedAt: serverTimestamp()
    });
    transaction.update(roomRef, {
      ...toRoomMovementFields(committedState),
      updatedAt: serverTimestamp()
    });
  });

  if (currentRoomCode === roomCode && committedState) {
    const fields = toRoomMovementFields(committedState);
    currentRoomData = {
      ...(currentRoomData || {}),
      ...fields
    };
    tokenSystem?.applyConfirmedPosition?.(
      command.tokenId,
      committedState.lastConfirmedPosition
    );
  }
  return { state: committedState };
}

function canOperateCombatToken(token) {
  return canControlToken(token || {}, {
    isDm: currentIsDM === true,
    userUid: currentUser?.uid || ""
  });
}

async function resolveMonsterSpellDefinition(reference = {}, presentation = {}) {
  const { resolveMonsterSpellDefinition: resolveDefinition } = await import("./combat/monsterSpellDefinition.js");
  const { getDefaultSpellById } = await import("./data/defaultSpells.js?v=stage8-20260826");
  return resolveDefinition(reference, presentation, {
    loadSpell: async (id) => {
      const ownerUid = currentUser?.uid;
      const definition = await getSpellPersistenceSystem().load(id);
      return { ...definition, castingDefinition: { ownerUid, id, revision: definition.revision || 0 } };
    },
    getCatalogSpell: getDefaultSpellById
  });
}

function watchCombatActionActor(token, onChange) {
  const roomCode = currentRoomCode;
  const characterId = String(token?.linkedCharacterId || "").trim();
  const monsterId = String(token?.linkedMonsterId || token?.linkedMonster?.id || "").trim();
  const userUid = currentUser?.uid || "";
  if (battleGameFeelTestMode && !roomCode) {
    onChange({
      actor: null,
      kind: "generic",
      private: false
    });
    return () => {};
  }
  if (characterId) {
    if (!currentIsDM && String(token?.ownerUid || "") !== userUid) {
      onChange({ actor: null, kind: "generic", private: true });
      return () => {};
    }
    const listenerName = "combat-action-actor";
    const scopeKey = `${roomCode}:character:${characterId}`;
    appRealtimeListeners.connect(listenerName, scopeKey, ({ fail, isCurrent }) => subscribeToActionBarDocument({
      onSnapshot,
      reference: doc(db, "rooms", roomCode, "characters", characterId),
      onNext: (snapshot) => {
        if (!isCurrent() || currentRoomCode !== roomCode) return;
        onChange(snapshot.exists()
          ? { actor: { ...snapshot.data(), firestoreDocumentId: snapshot.id }, kind: "character", private: false }
          : { actor: null, kind: "generic", private: false });
      },
      onError: (error) => {
        if (fail(error).handled) onChange({ actor: null, kind: "generic", private: true });
      }
    }));
    return () => {
      if (appRealtimeListeners.has(listenerName, scopeKey)) appRealtimeListeners.stop(listenerName);
    };
  }
  if (monsterId && currentIsDM) {
    const listenerName = "combat-action-actor";
    const scopeKey = `${roomCode}:monster:${monsterId}`;
    appRealtimeListeners.connect(listenerName, scopeKey, ({ fail, isCurrent }) => subscribeToActionBarDocument({
      onSnapshot,
      reference: doc(db, "rooms", roomCode, "monsters", monsterId),
      onNext: (snapshot) => {
        if (!isCurrent() || currentRoomCode !== roomCode) return;
        if (snapshot.exists()) reconcileCombatPresentationEffects({ monster: snapshot.data(), monsterId });
        onChange(snapshot.exists()
          ? { actor: { ...snapshot.data(), firestoreDocumentId: snapshot.id }, kind: "monster", private: false }
          : { actor: null, kind: "generic", private: false });
      },
      onError: (error) => {
        if (fail(error).handled) onChange({ actor: null, kind: "generic", private: true });
      }
    }));
    return () => {
      if (appRealtimeListeners.has(listenerName, scopeKey)) appRealtimeListeners.stop(listenerName);
    };
  }
  onChange({ actor: null, kind: "generic", private: Boolean(monsterId) });
  return () => {};
}

function watchCombatTurnEconomy(token, onChange) {
  const roomCode = currentRoomCode;
  const tokenId = String(token?.id || "").trim();
  if (!roomCode || !tokenId) {
    onChange(synchronizeReactionEconomy({}, initiativeSystem?.getState?.(), tokenId));
    return () => {};
  }
  const listenerName = "combat-action-economy";
  const scopeKey = `${roomCode}:${tokenId}`;
  appRealtimeListeners.connect(listenerName, scopeKey, ({ fail, isCurrent }) => subscribeToActionBarDocument({
    onSnapshot,
    reference: doc(db, "rooms", roomCode, "combatTurns", tokenId),
    onNext: (snapshot) => {
      if (!isCurrent() || currentRoomCode !== roomCode) return;
      onChange(synchronizeReactionEconomy(
        snapshot.exists() ? snapshot.data() : {},
        initiativeSystem?.getState?.() || {},
        tokenId
      ));
    },
    onError: (error) => {
      if (fail(error).handled) {
        onChange(synchronizeReactionEconomy({}, initiativeSystem?.getState?.(), tokenId));
      }
    }
  }));
  return () => {
    if (appRealtimeListeners.has(listenerName, scopeKey)) appRealtimeListeners.stop(listenerName);
  };
}

async function ensureCombatActionBar() {
  if (combatActionBarSystem || !E.battleMapScreen || !tokenSystem) {
    return combatActionBarSystem;
  }
  if (!combatActionBarModulePromise) {
    combatActionBarModulePromise = import("./combat/actionBar.js?v=battle-game-feel-20261016");
  }
  let actionBarModule;
  try {
    actionBarModule = await combatActionBarModulePromise;
  } catch (error) {
    combatActionBarModulePromise = null;
    console.error("Could not load the Combat Action Bar:", error);
    return null;
  }
  if (combatActionBarSystem || !tokenSystem) return combatActionBarSystem;
  combatActionBarSystem = actionBarModule.createCombatActionBar({
    root: E.battleMapScreen,
    tokenSystem,
    initiativeSystem,
    movementSystem,
    watchActor: watchCombatActionActor,
    watchEconomy: watchCombatTurnEconomy,
    getEffects: getGameplayEffectsForToken,
    getStandingRequest: pendingStandingForToken,
    getCastingContext: () => ({ room: currentRoomData, roomCode: currentRoomCode }),
    canControl: canOperateCombatToken,
    onExecute: executeCombatActionBarEntry,
    onLongCastingCommand: executeLongCastingControl,
    onToggleFavorite: async (action, pinned, { token }) => {
      await commitCombatActionBarMutation({
        token,
        characterMutator: (remote) => setCombatActionBarFavorite(remote, action, pinned)
      });
    },
    onEndTurn: ({ token }) => requestCombatTurnAdvance(token),
    onMovementMode: (mode,{token}) => {
      const speed=calculateEffectModifiers({base:{speed:mode.speed},effects:getGameplayEffectsForToken(token.id)}).speed;
      if(!currentIsDM&&speed!==mode.speed)throw new Error('Ask the DM to switch this movement mode while a speed effect is active.');
      return movementSystem.changeMode({...mode,speed});
    }
  });
  combatActionBarSystem.setScreen(activeMainScreenName);
  return combatActionBarSystem;
}

async function commitCombatActionBarMutation({
  token,
  economyCommand = null,
  characterMutator = null,
  monsterMutator = null,
  movementMutator = null,
  allowOffTurn = false,
  spellDefinitionGuard = null
} = {}) {
  if (!currentRoomCode || !currentUser || !token?.id) {
    throw new Error("Open a room and select a token first.");
  }
  const roomCode = currentRoomCode;
  const userUid = currentUser.uid;
  const tokenId = String(token.id);
  const roomRef = doc(db, "rooms", roomCode);
  const tokenRef = doc(
    db,
    "rooms",
    roomCode,
    tokenCollectionForRecord(token),
    tokenId
  );
  const economyRef = doc(db, "rooms", roomCode, "combatTurns", tokenId);
  const characterId = String(token.linkedCharacterId || "").trim();
  const trackSpellTurn = economyCommand?.type === "spell";
  const characterRef = (characterMutator || trackSpellTurn) && characterId
    ? doc(db, "rooms", roomCode, "characters", characterId)
    : null;
  const monsterId = String(token.linkedMonsterId || token.linkedMonster?.id || "").trim();
  const monsterRef = (monsterMutator || trackSpellTurn) && monsterId
    ? doc(db, "rooms", roomCode, "monsters", monsterId)
    : null;
  let committedEconomy = null;
  let committedMovement = null;
  let committedCharacter = null;
  let committedMonster = null;
  let committedToken = null;

  const transact = characterRef || monsterRef
    ? operation => runActorTransaction({db,doc,runTransaction,roomCode,userUid,sourceKind:characterRef?'characters':'monsters',sourceActorId:characterRef?characterId:monsterId,getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid})},operation)
    : operation => runTransaction(db,tx=>operation(tx,()=>{}));
  await transact(async (transaction,captureActorRevision) => {
    if(currentRoomCode!==roomCode||currentUser?.uid!==userUid)throw new Error('The room or account changed.');
    const roomSnapshot = await transaction.get(roomRef);
    if (!roomSnapshot.exists()) throw new Error("Room not found.");
    const latestRoom = roomSnapshot.data() || {};
    const tokenSnapshot = await transaction.get(tokenRef);
    if (!tokenSnapshot.exists()) throw new Error("The selected token no longer exists.");
    const latestToken = { ...tokenSnapshot.data(), id: tokenSnapshot.id };
    committedToken = latestToken;
    if (characterRef && String(latestToken.linkedCharacterId || "") !== characterId) throw new Error("The token is linked to a different character now. Select it again.");
    if (monsterRef && String(latestToken.linkedMonsterId || latestToken.linkedMonster?.id || "") !== monsterId) throw new Error("The token is linked to a different monster now. Select it again.");
    if (["spell", "long-cast-complete"].includes(economyCommand?.type) && (String(latestToken.sceneId || "") !== String(token.sceneId || "") || String(latestToken.floorId || "") !== String(token.floorId || ""))) throw new Error("The caster changed map or floor. Choose its targets again.");
    const isDm = latestRoom.dmUid === userUid;
    if (!canControlToken(latestToken, { isDm, userUid })) {
      throw new Error("You do not control that token.");
    }
    const initiative = normalizeInitiativeState(latestRoom);
    const activeCombatTurn = initiative.combatActive === true;
    const offTurnReaction =
      activeCombatTurn &&
      initiative.currentCombatantId !== tokenId &&
      economyCommand?.resource === "reaction";
    if (
      activeCombatTurn &&
      initiative.currentCombatantId !== tokenId &&
      !offTurnReaction && !allowOffTurn
    ) {
      throw new Error("It is not that token's turn.");
    }

    let economySnapshot = null;
    if (activeCombatTurn && economyCommand) economySnapshot = await transaction.get(economyRef);
    let characterSnapshot = null;
    if (characterRef) characterSnapshot = await transaction.get(characterRef);
    let monsterSnapshot = null;
    if (monsterRef) monsterSnapshot = await transaction.get(monsterRef);
    if(characterSnapshot||monsterSnapshot)captureActorRevision(characterSnapshot||monsterSnapshot);

    const activeEffects=economyCommand?await readCombatEffects(transaction,{db,doc,roomCode,token:latestToken,context:{initiative,worldTime:latestRoom.worldTime||0,spellTurns:latestRoom.spellTurns},areaSources:(spellOutcomePanelSystem?.getAreas()||[]).map(e=>({kind:e.source.kind,id:e.source.id}))}):[];
    const actionBlocked=getCombatActionBlockReason({effects:activeEffects,token:latestToken,resource:economyCommand?.resource});
    if(actionBlocked)throw new Error(actionBlocked);
    if (spellDefinitionGuard) {
      if (spellDefinitionGuard.ownerUid !== userUid) throw new Error("Select this spell again with the current account.");
      const definitionSnapshot = await transaction.get(doc(db, "users", userUid, "spells", spellDefinitionGuard.id));
      assertSpellDefinitionRevision(spellDefinitionGuard, definitionSnapshot.exists() ? definitionSnapshot.data() : null);
    }

    if (["spell", "long-cast-complete"].includes(economyCommand?.type)) {
      const blocked = getSpellcasterBlockReason(characterSnapshot?.data() || monsterSnapshot?.data() || {}, { token: latestToken, actorKind: characterRef ? "character" : "monster" });
      if (blocked) throw new Error(blocked);
    }

    // Prepare actor mutations and every condition read before any write.
    let nextCharacter = null, nextMonster = null, castingHpTokenPatch = null;
    if (characterMutator || (trackSpellTurn && characterRef)) {
      if (!characterSnapshot?.exists()) throw new Error("The linked character no longer exists.");
      const remote = characterSnapshot.data() || {};
      if (!isDm && String(remote.ownerUid || "") !== userUid) throw new Error("You cannot change another player's character.");
      nextCharacter = mutateActorDocument(remote, { actorId: characterId, mutate: characterMutator || (value=>value), context: { initiative, token: latestToken, room: latestRoom, roomCode } });
      if(['spell','long-cast-complete'].includes(economyCommand?.type))settleSpellcastingMaximumHp(nextCharacter,latestToken,{actorKind:'characters',actorId:characterId,worldTime:latestRoom.worldTime});
      await prepareRepeatAttackCastingGuard(transaction,{db,doc,roomCode,before:remote,after:nextCharacter,sourceActorId:characterId,token:latestToken,room:latestRoom});
      await preparePeriodicHealingCastingGuard(transaction,{db,doc,roomCode,before:remote,after:nextCharacter,sourceActorId:characterId,token:latestToken,room:latestRoom});
      await prepareMaximumHpDamageCastingGuard(transaction,{db,doc,roomCode,before:remote,after:nextCharacter,actorKind:'characters',sourceActorId:characterId,token:latestToken,room:latestRoom});
      await prepareSpellRecoveryCastingGuard(transaction,{db,doc,roomCode,before:remote,after:nextCharacter,actorKind:'characters',sourceActorId:characterId,token:latestToken,room:latestRoom});
      await prepareDelayedDamageCastingGuard(transaction,{db,doc,roomCode,before:remote,after:nextCharacter,actorKind:'characters',sourceActorId:characterId,token:latestToken,room:latestRoom});
      await prepareWeaponCantripCastingGuard(transaction,{db,doc,roomCode,before:remote,after:nextCharacter,sourceActorId:characterId,token:latestToken,room:latestRoom});
      refreshTargetFollowUpAnchor(remote,nextCharacter,{worldTime:latestRoom.worldTime});
      prepareSpellTerrainCastingGuard(remote,nextCharacter,{sourceActorId:characterId,token:latestToken,room:latestRoom});
      await prepareLinkedTargetCastingGuard(transaction,{db,doc,roomCode,before:remote,after:nextCharacter,sourceActorId:characterId,sourceTokenId:latestToken.id,room:latestRoom});
      await prepareSpellRiderTurnCastingGuard(transaction,{db,doc,roomCode,before:remote,after:nextCharacter,actorKind:'characters',sourceActorId:characterId,token:latestToken,room:latestRoom});
      await prepareConditionActionGuard(transaction,{db,doc,roomCode,token:latestToken,before:remote,after:nextCharacter,context:{initiative,worldTime:latestRoom.worldTime||0,spellTurns:latestRoom.spellTurns}});
    }
    if (monsterMutator || (trackSpellTurn && monsterRef)) {
      if (!isDm) throw new Error("Only the room DM can change monster spell resources.");
      if (!monsterSnapshot?.exists()) throw new Error("The linked monster no longer exists.");
      const remote = monsterSnapshot.data() || {};
      nextMonster = mutateActorDocument(remote, { actorId: monsterId, mutate: monsterMutator || (value=>value), context: { initiative, token: latestToken, room: latestRoom, roomCode } });
      if(['spell','long-cast-complete'].includes(economyCommand?.type))castingHpTokenPatch=settleSpellcastingMaximumHp(nextMonster,latestToken,{actorKind:'monsters',actorId:monsterId,worldTime:latestRoom.worldTime}).tokenPatch;
      await prepareRepeatAttackCastingGuard(transaction,{db,doc,roomCode,before:remote,after:nextMonster,actorKind:'monsters',sourceActorId:monsterId,token:latestToken,room:latestRoom});
      await preparePeriodicHealingCastingGuard(transaction,{db,doc,roomCode,before:remote,after:nextMonster,actorKind:'monsters',sourceActorId:monsterId,token:latestToken,room:latestRoom});
      await prepareMaximumHpDamageCastingGuard(transaction,{db,doc,roomCode,before:remote,after:nextMonster,actorKind:'monsters',sourceActorId:monsterId,token:latestToken,room:latestRoom});
      await prepareSpellRecoveryCastingGuard(transaction,{db,doc,roomCode,before:remote,after:nextMonster,actorKind:'monsters',sourceActorId:monsterId,token:latestToken,room:latestRoom});
      await prepareDelayedDamageCastingGuard(transaction,{db,doc,roomCode,before:remote,after:nextMonster,actorKind:'monsters',sourceActorId:monsterId,token:latestToken,room:latestRoom});
      refreshTargetFollowUpAnchor(remote,nextMonster,{actorKind:'monsters',worldTime:latestRoom.worldTime});
      prepareSpellTerrainCastingGuard(remote,nextMonster,{actorKind:'monsters',sourceActorId:monsterId,token:latestToken,room:latestRoom});
      await prepareLinkedTargetCastingGuard(transaction,{db,doc,roomCode,before:remote,after:nextMonster,actorKind:'monsters',sourceActorId:monsterId,sourceTokenId:latestToken.id,room:latestRoom});
      await prepareSpellRiderTurnCastingGuard(transaction,{db,doc,roomCode,before:remote,after:nextMonster,actorKind:'monsters',sourceActorId:monsterId,token:latestToken,room:latestRoom});
      await prepareConditionActionGuard(transaction,{db,doc,roomCode,token:latestToken,before:remote,after:nextMonster,actorKind:'monsters',context:{initiative,worldTime:latestRoom.worldTime||0,spellTurns:latestRoom.spellTurns}});
    }

    if(currentRoomCode!==roomCode||currentUser?.uid!==userUid)throw new Error('The room or account changed.');
    if(castingHpTokenPatch)transaction.update(tokenRef,{...castingHpTokenPatch,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
    if (activeCombatTurn && economyCommand) {
      let latestEconomy = offTurnReaction
        ? synchronizeReactionEconomy(
            economySnapshot?.exists() ? economySnapshot.data() : {},
            initiative,
            tokenId
          )
        : synchronizeActionEconomy(
            economySnapshot?.exists() ? economySnapshot.data() : {},
            initiative,
            tokenId
          );
      const actorSpellTurn = characterSnapshot?.data()?.combat?.spellTurnState || monsterSnapshot?.data()?.spellcasting?.spellTurnState;
      latestEconomy = hydrateActorSpellTurnState(latestEconomy, actorSpellTurn, `${initiative.roundNumber}:${initiative.turnCounter}:${initiative.currentCombatantId}`);
      committedEconomy = applyActionEconomyCommand(latestEconomy, {
        ...economyCommand,
        actorUid: userUid,
        updatedAtMillis: Date.now()
      });
      transaction.set(economyRef, {
        ...toCombatTurnDocument(committedEconomy),
        updatedAt: serverTimestamp()
      });
    }

    if (movementMutator) {
      const latestMovement = synchronizeMovementState(latestRoom, initiative, {
        activeToken: latestToken,
        baseSpeed: calculateEffectModifiers({base:{speed:readMovementModeSpeed(latestToken,latestRoom.movementState?.movementMode||'walk')},effects:activeEffects}).speed,
        recalculateSpeed: true,
        tokenExists: true
      });
      committedMovement = movementMutator(latestMovement, latestToken);
      transaction.update(roomRef, {
        ...toRoomMovementFields(committedMovement),
        updatedAt: serverTimestamp()
      });
    }

    if (characterMutator || (trackSpellTurn && characterRef)) {
      if (!characterSnapshot?.exists()) throw new Error("The linked character no longer exists.");
      const remote = characterSnapshot.data() || {};
      if (!isDm && String(remote.ownerUid || "") !== userUid) {
        throw new Error("You cannot change another player's character.");
      }
      const next = nextCharacter;
      {const state=next.combat||next.spellcasting,oldState=remote.combat||remote.spellcasting,oldIds=new Set((Array.isArray(oldState?.spellOutcomes)?oldState.spellOutcomes:[]).map(r=>r?.id));if(Array.isArray(state?.spellOutcomes))state.spellOutcomes=state.spellOutcomes.map(r=>oldIds.has(r?.id)?r:captureSpellTurnAnchor(r,latestRoom,characterRef?'characters:'+characterId:'monsters:'+monsterId));}
      if (committedEconomy && trackSpellTurn) {
        next.combat ||= {};
        next.combat.spellTurnState = toActorSpellTurnState(committedEconomy, `${initiative.roundNumber}:${initiative.turnCounter}:${initiative.currentCombatantId}`);
      }
      const now = Date.now();
      committedCharacter = {
        ...next,
        ownerUid: remote.ownerUid,
        roomCode: remote.roomCode || roomCode,
        revision: Math.max(0, Math.floor(Number(remote.revision) || 0)) + 1,
        updatedAtMillis: now,
        updatedAt: serverTimestamp()
      };
      transaction.update(characterRef, committedCharacter);
    }

    if (monsterMutator || (trackSpellTurn && monsterRef)) {
      if (!isDm) throw new Error("Only the room DM can change monster spell resources.");
      if (!monsterSnapshot?.exists()) throw new Error("The linked monster no longer exists.");
      const remote = monsterSnapshot.data() || {};
      const next = nextMonster;
      {const oldIds=new Set((Array.isArray(remote.spellcasting?.spellOutcomes)?remote.spellcasting.spellOutcomes:[]).map(r=>r?.id));if(Array.isArray(next.spellcasting?.spellOutcomes))next.spellcasting.spellOutcomes=next.spellcasting.spellOutcomes.map(r=>oldIds.has(r.id)?r:captureSpellTurnAnchor(r,latestRoom,'monsters:'+monsterId));}
      if (committedEconomy && trackSpellTurn) {
        next.spellcasting ||= {};
        next.spellcasting.spellTurnState = toActorSpellTurnState(committedEconomy, `${initiative.roundNumber}:${initiative.turnCounter}:${initiative.currentCombatantId}`);
      }
      const now = Date.now();
      committedMonster = {
        ...next,
        ownerUid: remote.ownerUid,
        roomCode: remote.roomCode || roomCode,
        revision: Math.max(0, Math.floor(Number(remote.revision) || 0)) + 1,
        updatedAtMillis: now,
        updatedAt: serverTimestamp()
      };
      transaction.update(monsterRef, committedMonster);
    }
  });

  let mirrorSyncPending=false;
  if(currentRoomCode===roomCode&&currentUser?.uid===userUid&&committedCharacter?.combat?.spellMaximumHp&&['spell','long-cast-complete'].includes(economyCommand?.type)){
    try{await tokenSystem?.syncLinkedCharacterTokens?.({...committedCharacter,id:characterId});const refreshed=tokenSystem?.getRoomTokens?.().find(row=>row.id===tokenId&&(row.collection||'tokens')===(tokenCollectionForRecord(token)));if(currentRoomCode===roomCode&&currentUser?.uid===userUid&&refreshed)committedToken=refreshed;}
    catch(error){mirrorSyncPending=true;console.warn('The cast was paid, but linked HP displays need synchronization:',error);if(currentRoomCode===roomCode&&currentUser?.uid===userUid)text(E.templateStatus,'Cast confirmed. Some HP displays still need synchronization; ask the DM to refresh them.');}
  }
  if (currentRoomCode === roomCode && committedMovement) {
    currentRoomData = {
      ...(currentRoomData || {}),
      ...toRoomMovementFields(committedMovement)
    };
    movementSystem?.applyRoomSnapshot?.(currentRoomData);
  }
  return {
    economy: committedEconomy,
    movement: committedMovement,
    character: committedCharacter,
    mirrorSyncPending,
    monster: committedMonster,
    token: committedToken
  };
}

async function requestCombatTurnAdvance(token) {
  const initiative = initiativeSystem?.getState?.() || {};
  if (initiative.combatActive !== true || initiative.currentCombatantId !== token?.id) {
    throw new Error("Only the active combatant can end its turn.");
  }
  if (currentIsDM) {
    await initiativeSystem.nextTurn();
    return;
  }
  if (!canOperateCombatToken(token)) throw new Error("You do not control that token.");
  const requestId = `${initiative.turnCounter}:${token.id}:${currentUser.uid}`;
  await updateDoc(doc(db, "rooms", currentRoomCode), {
    turnAdvanceRequest: {
      requestId,
      tokenId: token.id,
      requestedByUid: currentUser.uid,
      turnCounter: initiative.turnCounter,
      requestedAtMillis: Date.now()
    },
    updatedAt: serverTimestamp()
  });
}

function maybeHandleRequestedTurnAdvance(room) {
  const request = room?.turnAdvanceRequest;
  const requestId = String(request?.requestId || "").trim();
  const initiative = normalizeInitiativeState(room || {});
  if (
    currentIsDM !== true ||
    !requestId ||
    requestId === lastHandledTurnAdvanceRequestId ||
    initiative.combatActive !== true ||
    request.tokenId !== initiative.currentCombatantId ||
    Number(request.turnCounter) !== Number(initiative.turnCounter)
  ) {
    return;
  }
  lastHandledTurnAdvanceRequestId = requestId;
  queueMicrotask(async () => {
    try {
      await initiativeSystem.nextTurn();
      combatActionBarSystem?.setStatus?.("Player turn ended.", "success");
    } catch (error) {
      lastHandledTurnAdvanceRequestId = "";
      combatActionBarSystem?.setStatus?.(error?.message || "The requested turn advance failed.", "error");
    }
  });
}

let jumpMapControls=null;
function ensureJumpMapControls(){
 if(jumpMapControls)return jumpMapControls;
 jumpMapControls=createJumpMapControls({document,getRoomCode:()=>currentRoomCode,getUserUid:()=>currentUser?.uid||'',getRoomData:()=>currentRoomData||{},getContainer:()=>tokenSystem?.getTokenContainerForCurrentView?.(),getTokens:()=>tokenSystem?.getRoomTokens?.()||[],getEffects:getGameplayEffectsForToken,getMovement:()=>movementSystem?.getState?.(),getMeasurement:container=>({viewportWidth:container.clientWidth,viewportHeight:container.clientHeight,pixelsPerSquare:getBattleMapGridPixelSize(),feetPerSquare:getRulerFeetPerSquare()}),getDependencies:()=>({db,doc,runTransaction,serverTimestamp,roomCode:currentRoomCode,userUid:currentUser?.uid||'',getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid||''}),areaSources:(spellOutcomePanelSystem?.getAreas()||[]).map(entry=>({kind:entry.source.kind,id:entry.source.id}))}),acquireInteraction:options=>mapInteractionController.acquire(options),dispatchLifecycle:dispatchCombatActionLifecycle,onSubmitted:submission=>ensureSpellOutcomePanel()?.revealJumpRequest(submission),onNotice:(message,tone='')=>combatActionBarSystem?.setStatus?.(message,tone)});
 return jumpMapControls;
}
async function beginJumpTargeting(options={}){return ensureJumpMapControls().begin(options);}

function longCastingMutator(actorKind, command) {
  const mutate = (remote, context) => applyLongCastingCommand(remote, { ...command, actorKind }, context);
  return actorKind === "monster" ? { monsterMutator: mutate } : { characterMutator: mutate };
}

async function startTrackedLongCasting({ actorKind, token, spell, selection, reference = {} }) {
  const operationRoom = currentRoomCode;
  const operationUser = currentUser?.uid;
  const elapsed = initiativeSystem?.getState?.().combatActive !== true;
  if (!selection || (elapsed ? getTimedCastingSeconds(spell, selection) === null : !supportsTrackedLongCasting(spell))) throw new Error("This spell requires manual casting-time resolution.");
  if (!await requestAppConfirmation(
    `Begin casting ${spell.name}? ${elapsed ? "The DM advances the campaign clock; maintain concentration until the full casting time has elapsed." : "Spend your Action each turn and maintain concentration."} The selected spell resource is spent only when casting completes. Confirm with the DM that you can supply the spell's components.`,
    { title: "Begin longer casting", confirmLabel: "Begin Casting" }
  )) return { state: "cancelled", message: "Casting cancelled; nothing was spent." };
  if (currentRoomCode !== operationRoom || currentUser?.uid !== operationUser) throw new Error("The room or account changed. Start casting again.");
  const attemptId = crypto.randomUUID();
  await commitCombatActionBarMutation({ token,
    spellDefinitionGuard: spell.castingDefinition || null,
    economyCommand: elapsed ? null : { type: "spell", resource: "action", spellLevel: Number(spell.level) || 0, castingKind: "long-cast-progress" },
    ...longCastingMutator(actorKind, { type: "start", attemptId, spell, selection, reference, mode: elapsed ? "elapsed" : "rounds" })
  });
  return { state: "committed", message: `Casting ${spell.name} started. ${elapsed ? "Advance the campaign clock, then finish casting" : "Continue with an Action on each turn"}; no spell resource has been spent.` };
}

async function executeLongCastingControl(command, { token, actor, actorKind, attempt, initiative }) {
  if (!canOperateCombatToken(token)) throw new Error("You do not control that token.");
  if (command === "cancel") {
    const result = await commitCombatActionBarMutation({ token, allowOffTurn: true,
      ...longCastingMutator(actorKind, { type: "cancel", attemptId: attempt.id }) });
    reconcileCombatPresentationEffects(actorKind === "monster" ? { monster: result.monster, monsterId: token.linkedMonsterId } : { character: result.character, characterId: token.linkedCharacterId });
    return { message: "Casting stopped. No spell resource was spent." };
  }
  let current = getLongCastingStatus(actor, actorKind, { room: currentRoomData, roomCode: currentRoomCode, token, initiative });
  if (current.mode !== "elapsed" && current.lastRound < Number(initiative.roundNumber)) {
    const result = await commitCombatActionBarMutation({ token,
      spellDefinitionGuard: current.spell.castingDefinition || null,
      economyCommand: { type: "spell", resource: "action", spellLevel: Number(current.spell.level) || 0, castingKind: "long-cast-progress" },
      ...longCastingMutator(actorKind, { type: "advance", attemptId: current.id }) });
    actor = actorKind === "monster" ? result.monster : result.character;
    current = getLongCastingStatus(actor, actorKind, { initiative });
  }
  if (current.status !== "ready") return { message: `Casting ${current.spell.name}: ${current.completedRounds}/${current.requiredRounds} rounds.` };
  const spell = current.spell;
  await beginCharacterSpellTargeting({ spell, character: actor,
    characterId: actorKind === "character" ? token.linkedCharacterId : "", casterToken: token, casterTokenId: token.id,
    casterName: actor.identity?.name || actor.name || token.name,
    skipCastEligibility: actorKind === "monster", allowTrackedLongCasting: true,
    spellcastingStats: actorKind === "monster" ? resolveMonsterSpellcastingStats(actor) : null,
    slotOptions: [{ ...current.selection, ...(actorKind==='character'?getCharacterSpellSlotOptions(actor,spell).find(o=>o.kind===current.selection.kind&&o.level===current.selection.level&&o.castingSourceId===current.selection.castingSourceId&&o.sourceId===current.selection.sourceId):{}),remaining: 1, label: "Complete casting with the resource chosen at the start" }],
    onConfirmCast: (selection) => commitCombatActionBarMutation({ token,
      spellDefinitionGuard: current.spell.castingDefinition || null,
      economyCommand: { type: "long-cast-complete", resource: "free" },
      ...longCastingMutator(actorKind, { type: "complete", attemptId: current.id, outcomeRequest:selection.outcomeRequest }) })
  });
  return { message: `${spell.name} is ready. Confirm its targets to finish casting and spend the spell resource.` };
}

async function executeCombatActionBarEntry(action, context) {
  const { token, actor, actorKind, model, initiative, actionAttemptId } = context;
  if (!canOperateCombatToken(token)) throw new Error("You do not control that token.");
  const inCombat = initiative.combatActive === true;
  const economyCommand = { type: action.id || action.kind, resource: action.resource };

  if(action.kind==='universal'&&['stand','cancel-standing'].includes(action.id)){
    if(!currentRoomCode||!currentUser)throw new Error('Open a room before standing.');
    if(action.id==='cancel-standing'){const pending=pendingStandingForToken(token),key=getStandingActorKey(token);if(!pending||!key.startsWith('characters:'))throw new Error('No standing request is pending.');const result=await cancelStandingRequest({...standingDependencies(),sourceActorId:key.slice('characters:'.length),requestId:pending.id});return {message:result.cancelled?'Standing request cancelled.':'This standing request was already resolved.'};}
    const submitted=await submitStandingRequest({...standingDependencies(),tokenId:token.id});
    if(submitted.direct){const result=await resolveStandingRequest({...standingDependencies(),sourceKind:submitted.sourceKind,sourceActorId:submitted.sourceActorId,directRequest:submitted.request,aliasTokenIds:submitted.request.sourceActorKey?(tokenSystem.getRoomTokens()||[]).filter(t=>t.visibility!=='dm'&&getStandingActorKey(t)===submitted.request.sourceActorKey).map(t=>t.id):[]});return {message:result.request.message||result.request.reason||'Standing request resolved.'};}
    void ensureStandingController().retry();const receipt=(Array.isArray(currentRoomData?.standingReceipts)?currentRoomData.standingReceipts:[]).find(r=>r.id===submitted.request.id),latest=standingRowsForToken(token).find(r=>r.id===submitted.request.id);return {message:receipt?.message||latest?.reason||(latest?.status==='cancelled'?'Standing request cancelled.':'Standing requested. Waiting for the DM; you can cancel while it is pending.')};
  }

  if (action.kind === "universal") {
    if (action.id === "move") {
      return { state: "awaiting", message: "Move ready. Drag the token; the existing movement preview will measure and confirm it." };
    }
    if (action.id === "jump") return beginJumpTargeting({
      token,
      model,
      actionKey: action.key,
      actionAttemptId,
      actionName: action.name
    });
    if (action.id === "throw") {
      combatActionBarSystem?.openTab?.("items");
      return { state: "awaiting", message: "Choose a throwable item. It will not be consumed until a target is confirmed." };
    }
    if (["shove", "help"].includes(action.id)) {
      await beginCombatActionTargeting({
        action: { ...action, name: action.name },
        character: actorKind === "character" ? actor : null,
        characterId: actorKind === "character" ? token.linkedCharacterId : "",
        monster: actorKind === "monster" ? actor : null,
        monsterId: actorKind === "monster" ? token.linkedMonsterId : "",
        sourceTokenId: token.id,
        actionKey: action.key,
        actionAttemptId,
        manualOnly: true,
        manualMessage: action.id === "shove"
          ? "Target selected. Resolve the 2014 Athletics contest, then move the target manually only on success."
          : "Help target selected. Apply the appropriate advantage manually.",
        onConfirmAction: () => commitCombatActionBarMutation({ token, economyCommand })
      });
      return { state: "targeting", message: `${action.name}: choose a target token; Escape cancels without spending the Action.` };
    }
    if (action.id === "dash") {
      if (!inCombat) return { message: "Free exploration does not restrict movement or consume Dash." };
      await commitCombatActionBarMutation({
        token,
        economyCommand,
        movementMutator: (state) => applyMovementDash(state)
      });
      return { message: "Dash confirmed. This turn's movement budget increased without changing base speed." };
    }
    if (inCombat) await commitCombatActionBarMutation({ token, economyCommand });
    return { message: `${action.name} tracked${inCombat ? " for this turn" : " as a manual exploration action"}.` };
  }

  if (action.kind === "monster-spell") {
    const reference = action.raw?.resourceReference || action.raw || {};
    const availability = getMonsterSpellAvailability(actor, reference);
    if (!availability.available) throw new Error(availability.reason);
    const spell = await resolveMonsterSpellDefinition(reference, action.raw);
    if(getCounterspellProfile(spell))return beginCounterspellReaction(spell,{casterToken:token});
    if(getReactionDefenseProfile(spell))return beginDefensiveSpellReaction(spell,{casterToken:token});
    const castingKind = getSpellActionKind(spell);
    if ((inCombat && castingKind === "long-cast") || (!inCombat && (castingKind === "long-cast" || context.longCastingSelection?.kind === "ritual"))) {
      return startTrackedLongCasting({ actorKind, token, spell, selection: context.longCastingSelection, reference });
    }
    if (castingKind === "long-cast") {
      throw new Error(
        `${spell.name || action.name} has a long casting time and cannot be resolved as a single combat action.`
      );
    }
    const castResource = getSpellActionKind(spell) === "bonus-action"
      ? "bonus"
      : getSpellActionKind(spell) === "reaction"
        ? "reaction"
        : "action";
    const sourceId = String(reference.id || reference.sourceId || "monster-spell");
    await beginCharacterSpellTargeting({
      spell,
      character: actor,
      characterId: "",
      casterToken: token,
      casterTokenId: token.id,
      casterName: actor?.name || token.name || "Monster",
      casterLevel: actor?.spellcasting?.casterLevel || 1,
      spellcastingStats: resolveMonsterSpellcastingStats(actor),
      skipCastEligibility: true,
      slotOptions: availability.kind === "slot" ? availability.options.map((option) => ({ ...option, sourceId })) : [{
        kind: "special",
        level: Number(spell.level) || 0,
        sourceId,
        label: availability.kind === "atWill"
          ? `${spell.name} — at will`
          : `${spell.name} — ${availability.remaining} remaining`,
        remaining: availability.remaining
      }],
      actionKey: action.key,
      actionAttemptId,
      onConfirmCast: (selection) => commitCombatActionBarMutation({
        token,
        economyCommand: {
          type: "spell",
          resource: castResource,
          spellLevel: Number(spell.level) || 0,
          castingKind
        },
        spellDefinitionGuard: spell.castingDefinition || null,
        monsterMutator: (remote) => applyConfirmedMonsterSpellCast(remote, reference, spell, selection)
      })
    });
    return {
      state: "targeting",
      message: `${spell.name}: choose a valid spell target. The monster resource is spent only after confirmation.`
    };
  }

  if (action.kind === "weapon" || action.kind.startsWith("monster-") || ["natural-weapon","attack","magic-attack"].includes(action.raw?.contentKind)) {
    await beginCombatActionTargeting({
      action: action.raw || action,
      character: actorKind === "character" ? actor : null,
      characterId: actorKind === "character" ? token.linkedCharacterId : "",
      monster: actorKind === "monster" ? actor : null,
      monsterId: actorKind === "monster" ? token.linkedMonsterId : "",
      sourceTokenId: token.id,
      actionKey: action.key,
      actionAttemptId,
      onConfirmAction: async ({targetTokenIds}) => {
        const request=['character','monster'].includes(actorKind)?createWeaponAttackRequest({id:crypto.randomUUID(),action,casterToken:token,targetIds:targetTokenIds,tokens:tokenSystem.getRoomTokens(),castingContext:gameplayEffectContext(),mapId:currentMapId||''}):null;
        const result=await commitCombatActionBarMutation({token,economyCommand:{type:action.kind==='weapon'?'weapon-attack':action.kind,resource:action.resource,numberOfAttacks:action.numberOfAttacks||1},...(request?actorKind==='character'?{characterMutator:remote=>queueSpellOutcome(remote,request)}:{monsterMutator:remote=>queueSpellOutcome(remote,request,'monsters')}:{} )});
        if(request)spellOutcomePanelSystem?.revealRequest(request.id);return result;
      }
    });
    return { state: "targeting", message: `${action.name}: choose a target. Economy is spent only when the target is confirmed.` };
  }

  if (action.kind === "spell") {
    const castEligibility = getSpellCastEligibility(action.raw);
    if (!castEligibility.eligible) throw new Error(castEligibility.reason);
    if(getCounterspellProfile(action.raw))return beginCounterspellReaction(action.raw,{characterId:token.linkedCharacterId,casterToken:token});
    if(getReactionDefenseProfile(action.raw))return beginDefensiveSpellReaction(action.raw,{characterId:token.linkedCharacterId,casterToken:token});
    const castingKind = getSpellActionKind(action.raw);
    if ((inCombat && castingKind === "long-cast") || (!inCombat && (castingKind === "long-cast" || context.longCastingSelection?.kind === "ritual"))) {
      return startTrackedLongCasting({ actorKind, token, spell: action.raw, selection: context.longCastingSelection });
    }
    if (castingKind === "long-cast") {
      throw new Error(
        `${action.name} has a long casting time and cannot be resolved as a single combat action.`
      );
    }
    const slotOptions = getCharacterSpellSlotOptions(actor, action.raw)
      .filter((option) => option.kind !== "ritual");
    if (Number(action.raw?.level) > 0 && !slotOptions.some((option) => option.remaining > 0)) {
      throw new Error("No eligible spell slot remains.");
    }
    const castingResult=await beginCharacterSpellTargeting({
      spell: action.raw,
      character: actor,
      characterId: token.linkedCharacterId,
      slotOptions,
      actionKey: action.key,
      actionAttemptId,
      onConfirmCast: (selection) => commitCombatActionBarMutation({
        token,
        economyCommand: {
          type: "spell",
          resource: action.resource,
          spellLevel: Number(action.raw?.level) || 0,
          castingKind: action.raw?.actionKind || ""
        },
        characterMutator: (remote,{room,token:latestToken}) => applyConfirmedSpellCast(remote, action.raw, selection,{worldTime:room.worldTime,privateCasting:latestToken.visibility==='dm'||remote.visibility==='dm'})
      })
    });
    if(getHeldWeaponProfile(action.raw)||getChargedProjectileProfile(action.raw)||getWeaponCantripProfile(action.raw))return {state:castingResult?.state==='cancelled'?'cancelled':'committed',message:castingResult?.state==='cancelled'?'Spell cancelled; nothing spent.':getWeaponCantripProfile(action.raw)?action.name+' cast; review its resolution in Spell results.':getChargedProjectileProfile(action.raw)?action.name+' cast; pebbles are ready in Spell results.':action.name+' cast on the selected weapon.'};
    return { state: "targeting", message: `${action.name}: use the existing spell template/target workflow. Cancel spends nothing.` };
  }

  if (action.kind === "ability") {
    const isActionSurge = /action\s*surge/i.test(action.name);
    const useAbility = () => commitCombatActionBarMutation({
      token,
      economyCommand: {
        type: isActionSurge ? "action-surge" : "ability",
        resource: isActionSurge ? "free" : action.resource
      },
      characterMutator: action.raw?.resource
        ? (remote) => applyCharacterActionResource(remote, action.raw)
        : null
    });
    if (action.raw?.attackBonus != null || action.raw?.damage || action.raw?.target) {
      await beginCombatActionTargeting({
        action: action.raw,
        character: actor,
        characterId: token.linkedCharacterId,
        sourceTokenId: token.id,
        actionKey: action.key,
        actionAttemptId,
        onConfirmAction: useAbility
      });
      return { state: "targeting", message: `${action.name}: choose a target; cancel spends nothing.` };
    }
    if (!await requestAppConfirmation(`Use ${action.name}?`, { title: action.name, confirmLabel: "Use" })) {
      return { state: "cancelled", message: `${action.name} cancelled; nothing was spent.` };
    }
    await useAbility();
    return { message: `${action.name} confirmed and its tracked resource was updated.` };
  }

  if (action.kind === "item") {
    const isThrowable = action.rawItem?.throwable === true || action.raw?.isWeapon === true || /throw|bomb|flask/i.test(action.name);
    const confirmItem = () => commitCombatActionBarMutation({
      token,
      economyCommand: { type: isThrowable ? "throw" : "item", resource: action.resource },
      characterMutator: (remote) => consumeCharacterInventoryItem(remote, action.raw)
    });
    if (isThrowable) {
      await beginCombatActionTargeting({
        action: { ...action.rawItem, name: action.name },
        character: actor,
        characterId: token.linkedCharacterId,
        sourceTokenId: token.id,
        actionKey: action.key,
        actionAttemptId,
        manualOnly: true,
        manualMessage: `${action.name} target selected. Resolve the throw manually.`,
        onConfirmAction: confirmItem
      });
      return { state: "targeting", message: `${action.name}: choose a target; previewing does not consume it.` };
    }
    if (!await requestAppConfirmation(`Use one ${action.name}?`, { title: "Use item", confirmLabel: "Use" })) {
      return { state: "cancelled", message: `${action.name} cancelled; quantity was not changed.` };
    }
    await confirmItem();
    return { message: `${action.name} used; inventory quantity saved.` };
  }

  throw new Error("That action type is not available from the Combat Action Bar yet.");
}

function readTimeInput(
  panel,
  selector,
  {
    fallback = 0,
    minimum = 0,
    maximum = Number.MAX_SAFE_INTEGER
  } = {}
) {
  const value = Number(
    panel?.querySelector(selector)?.value
  );

  if (!Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(
    maximum,
    Math.max(
      minimum,
      Math.floor(value)
    )
  );
}

async function restoreRoomMonsterSpellResources(restType) {
  if (!currentIsDM || !currentRoomCode || restType !== "long") return;
  const roomCode = currentRoomCode;
  const monsters = await getDocs(collection(db, "rooms", roomCode, "monsters"));
  for (const monster of monsters.docs) {
    await runTransaction(db, async (transaction) => {
      const room = await transaction.get(doc(db, "rooms", roomCode));
      const latest = await transaction.get(monster.ref);
      if (room.data()?.dmUid !== currentUser?.uid) throw new Error("Only the room DM can restore monster resources.");
      if (!latest.exists() || !latest.data().spellcasting) return;
      const restored = restoreMonsterSpellResources(latest.data(), restType);
      transaction.update(monster.ref, { spellcasting: restored.spellcasting, revision: Math.max(0, Number(latest.data().revision) || 0) + 1, updatedAtMillis: Date.now(), updatedAt: serverTimestamp() });
    });
  }
}

async function runCampaignTimeMutation(
  action,
  successMessage
) {
  setCampaignTimeControlsBusy(true);
  setCampaignTimeStatus("Saving campaign time…");

  try {
    await action();
    setCampaignTimeStatus(
      successMessage ||
        "Campaign time saved."
    );
  } catch (error) {
    setCampaignTimeStatus(
      error?.message ||
        "Campaign time could not be changed."
    );
  } finally {
    setCampaignTimeControlsBusy(false);
  }
}

function initializeCampaignTimeControls() {
  document.querySelectorAll(
    "[data-time-advance-seconds]"
  ).forEach((button) => {
    button.addEventListener(
      "click",
      function () {
        const seconds = Number(
          button.dataset
            .timeAdvanceSeconds
        ) || 0;
        runCampaignTimeMutation(
          () => campaignTimeSystem
            .advanceSeconds(seconds),
          "Campaign time advanced."
        );
      }
    );
  });

  document.querySelectorAll(
    "[data-time-rest]"
  ).forEach((button) => {
    button.addEventListener(
      "click",
      function () {
        const isLongRest =
          button.dataset.timeRest ===
            "long";
        runCampaignTimeMutation(
          async () => {
            await campaignTimeSystem.advanceSeconds(isLongRest ? LONG_REST_SECONDS : SHORT_REST_SECONDS);
            await restoreRoomMonsterSpellResources(isLongRest ? "long" : "short");
          },
          isLongRest
            ? "Long rest completed: +8 hours."
            : "Short rest completed: +1 hour."
        );
      }
    );
  });

  document.querySelectorAll(
    "[data-time-toggle-pause]"
  ).forEach((button) => {
    button.addEventListener(
      "click",
      function () {
        runCampaignTimeMutation(
          () => campaignTimeSystem
            .togglePaused(),
          "Campaign clock pause state saved."
        );
      }
    );
  });

  document.querySelectorAll(
    "[data-time-custom-advance]"
  ).forEach((button) => {
    button.addEventListener(
      "click",
      function () {
        const panel = button.closest(
          "[data-time-panel]"
        );
        const seconds =
          (readTimeInput(
            panel,
            "[data-time-custom-days]"
          ) * DAY) +
          (readTimeInput(
            panel,
            "[data-time-custom-hours]"
          ) * HOUR) +
          (readTimeInput(
            panel,
            "[data-time-custom-minutes]"
          ) * MINUTE);

        if (seconds <= 0) {
          setCampaignTimeStatus(
            "Enter at least one minute to advance."
          );
          return;
        }

        runCampaignTimeMutation(
          () => campaignTimeSystem
            .advanceSeconds(seconds),
          "Custom campaign time advanced."
        );
      }
    );
  });

  document.querySelectorAll(
    "[data-time-set-exact]"
  ).forEach((button) => {
    button.addEventListener(
      "click",
      function () {
        const panel = button.closest(
          "[data-time-panel]"
        );
        const exactTime = {
          week: readTimeInput(
            panel,
            "[data-time-exact-week]",
            { fallback: 1, minimum: 1 }
          ),
          dayOfWeek: readTimeInput(
            panel,
            "[data-time-exact-day]",
            {
              fallback: 1,
              minimum: 1,
              maximum: 7
            }
          ),
          hour: readTimeInput(
            panel,
            "[data-time-exact-hour]",
            { maximum: 23 }
          ),
          minute: readTimeInput(
            panel,
            "[data-time-exact-minute]",
            { maximum: 59 }
          )
        };

        runCampaignTimeMutation(
          () => campaignTimeSystem
            .setExactDateTime(exactTime),
          "Exact campaign time saved."
        );
      }
    );
  });

  document.querySelectorAll(
    "[data-time-start-combat]"
  ).forEach((button) => {
    button.addEventListener(
      "click",
      function () {
        runCampaignTimeMutation(
          () => campaignTimeSystem
            .startCombatTime(),
          "Combat time started."
        );
      }
    );
  });

  document.querySelectorAll(
    "[data-time-complete-round]"
  ).forEach((button) => {
    button.addEventListener(
      "click",
      function () {
        runCampaignTimeMutation(
          () => campaignTimeSystem
            .advanceCombatRound(),
          "Full round completed: +6 seconds."
        );
      }
    );
  });

  document.querySelectorAll(
    "[data-time-end-combat]"
  ).forEach((button) => {
    button.addEventListener(
      "click",
      function () {
        runCampaignTimeMutation(
          () => campaignTimeSystem
            .endCombatTime(),
          "Combat ended without extra time."
        );
      }
    );
  });
}

function connectCampaignTimeCombatEvents() {
  const runIfDm = (
    action,
    successMessage
  ) => {
    if (currentIsDM !== true) {
      return;
    }
    runCampaignTimeMutation(
      action,
      successMessage
    );
  };

  document.addEventListener(
    TIME_EVENTS.COMBAT_START,
    function () {
      runIfDm(
        () => campaignTimeSystem
          .startCombatTime(),
        "Combat time started."
      );
    }
  );
  document.addEventListener(
    TIME_EVENTS.COMBAT_ROUND_COMPLETE,
    function () {
      runIfDm(
        () => campaignTimeSystem
          .advanceCombatRound(),
        "Full round completed: +6 seconds."
      );
    }
  );
  document.addEventListener(
    TIME_EVENTS.COMBAT_END,
    function () {
      runIfDm(
        () => campaignTimeSystem
          .endCombatTime(),
        "Combat ended without extra time."
      );
    }
  );
}

campaignTimeSystem.subscribe(
  function (state) {
    renderCampaignTime(state);
    combatActionBarSystem?.refresh?.();
    battleMapLighting?.applyWorldTime(
      state.worldTime
    );
    combatEffectLifecycle.reconcile({
      worldTime: state.worldTime,
      initiative: initiativeSystem?.getState?.(),
      tokenIds: tokenSystem?.getRoomTokens?.().map((token) => token.id)
    });
    reconcileGameplayEffects();
  }
);
initiativeSystem.subscribe(
  function () {
    renderCampaignTime(
      campaignTimeSystem.getState()
    );
    combatEffectLifecycle.reconcile({
      worldTime: campaignTimeSystem.getState().worldTime,
      initiative: initiativeSystem.getState(),
      tokenIds: tokenSystem?.getRoomTokens?.().map((token) => token.id)
    });
    reconcileGameplayEffects();
  }
);
initializeCampaignTimeControls();
connectCampaignTimeCombatEvents();

function normalizeRoomCode(code) {
  return String(code || "").trim().toUpperCase();
}

function makeRoomCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const numbers = "23456789";
  let a = "";
  let b = "";

  for (let i = 0; i < 3; i++) a += letters[Math.floor(Math.random() * letters.length)];
  for (let i = 0; i < 3; i++) b += numbers[Math.floor(Math.random() * numbers.length)];

  return a + "-" + b;
}

function clearRoomListeners() {
  journalSystem.disconnect();
  roomMemberAccessManager.disconnect();
  mapDrawingSystem.disconnect();
  fogOfWarSystem?.disconnect();
  visionSystem?.disconnect();
  mapObjectSystem?.disconnect();
  puzzleSystem?.disconnect();
  appRealtimeListeners.stop("room");
  combatEffectPersistence?.stop();
  gameplayEffectPersistence?.stop();
  stopRoomViewListeners();
  tokenSystem?.clearSelection?.("room-left");
  mapInteractionController.cancel("room-left");

  if (
    characterCreatorSystem &&
    typeof characterCreatorSystem.cleanupListeners ===
      "function"
  ) {
    characterCreatorSystem.cleanupListeners();
  }

  if (
    characterCreatorSystem &&
    typeof characterCreatorSystem.resetContext ===
      "function"
  ) {
    characterCreatorSystem.resetContext();
  }

  if (
    monsterCreatorSystem &&
    typeof monsterCreatorSystem.cleanupListeners ===
      "function"
  ) {
    monsterCreatorSystem.cleanupListeners();
  }

  latestActivePlayersSnapshot = null;
  latestPuzzleTiles = null;
  roomMapsLastDoc = null;
  roomMapsHasMore = false;
  roomMapsLoadingMore = false;
  roomMapsPaginationRoomCode = null;
  hasMigratedLegacyPuzzleTiles = false;
  staleActivePlayerCleanupAttempts.clear();
}

function stopSavedRoomsListener() {
  appRealtimeListeners.stop("my-rooms");
}

function stopRoomViewListeners({ preserveTokenTestState = false } = {}) {
  appRealtimeListeners.stop("players");
  appRealtimeListeners.stop("maps");
  appRealtimeListeners.stop("puzzle-tiles");

  if (
    !preserveTokenTestState &&
    tokenSystem &&
    typeof tokenSystem.stopTokenListener ===
      "function"
  ) {
    tokenSystem.stopTokenListener();
  }

}

function syncRealtimeListenersForScreen(
  screenName
) {
  if (activeMainScreenName === "battle" && screenName !== "battle") {
    combatEffectLifecycle.releaseControllers();
    battleMapVfxSequences?.clear("screen-change");
    battleMapCombatVfx?.clear();
    battleMapAnimations?.clear();
  }
  activeMainScreenName = screenName;

  if (screenName === "lobby") {
    listenToMyRooms();
  } else {
    stopSavedRoomsListener();
  }

  const usesRoomViewListeners =
    screenName === "room" ||
    screenName === "battle";

  if (
    usesRoomViewListeners &&
    currentRoomCode
  ) {
    listenToPlayers(currentRoomCode);
    listenToRoomMaps(currentRoomCode);
    listenToPuzzleTiles(currentRoomCode);
  } else {
    stopRoomViewListeners({
      preserveTokenTestState:
        battleGameFeelTestMode && screenName === "battle"
    });
  }

  if (
    screenName === "battle" &&
    tokenSystem &&
    typeof tokenSystem.startTokenListenerForRoom ===
      "function"
  ) {
    tokenSystem.startTokenListenerForRoom(
      currentRoomCode
    );
  } else if (
    tokenSystem &&
    typeof tokenSystem.stopTokenListener === "function" &&
    !(battleGameFeelTestMode && screenName === "battle")
  ) {
    tokenSystem.stopTokenListener();
  }

  if (screenName === "battle" && latestCombatEffectRecords.length) {
    queueMicrotask(() => synchronizePersistedCombatEffects());
  }

  if (
    screenName !== "characterCreator" &&
    characterCreatorSystem &&
    typeof characterCreatorSystem.cleanupListeners ===
      "function"
  ) {
    characterCreatorSystem.cleanupListeners();
  }

  if (
    screenName !== "monsterCreator" &&
    monsterCreatorSystem &&
    typeof monsterCreatorSystem.cleanupListeners ===
      "function"
  ) {
    monsterCreatorSystem.cleanupListeners();
  }

  if (screenName === "battle") {
    queueMicrotask(() => {
      mapDrawingSystem.syncContext();
      fogOfWarSystem?.syncContext();
      visionSystem?.syncContext();
      mapObjectSystem?.setScreen("battle");
      puzzleSystem?.setScreen("battle");
    });
  } else {
    mapDrawingSystem.disconnect();
    fogOfWarSystem?.disconnect();
    visionSystem?.disconnect();
    mapObjectSystem?.setScreen(screenName);
    puzzleSystem?.setScreen(screenName);
  }
}

function getVisionUnitsPerFoot() {
  const mapWidth = Math.max(
    1,
    Number(E.battleMapImage?.offsetWidth) ||
    Number(E.battleMapImage?.naturalWidth) ||
    1000
  );
  const pixelsPerSquare = Math.max(1, Number(getBattleMapGridPixelSize()) || 64);
  const feetPerSquare = Math.max(1, Number(getRulerFeetPerSquare()) || 5);
  return (1000 * pixelsPerSquare) / (mapWidth * feetPerSquare);
}

function getCurrentDrawingMapContext() {
  if (!currentRoomCode || activeMainScreenName !== "battle") return {};

  const floorState = floorSystem?.getState?.();
  if (floorState?.active && floorState.mapScopeId && E.battleMapViewer) {
    return {
      mapId: floorState.mapScopeId,
      target: E.battleMapViewer,
      mode: "single",
      zoom: battleZoom,
      sceneId: floorState.sceneId,
      floorId: floorState.floorId,
      unitsPerFoot: getVisionUnitsPerFoot()
    };
  }

  if (E.puzzleMapBoard && !E.puzzleMapBoard.classList.contains("hidden")) {
    const puzzleTiles = getPuzzleTiles(currentRoomData || {});
    const puzzleBounds = getPuzzleBounds(puzzleTiles);
    const puzzleWorldSpan = PUZZLE_COORDINATE_LIMIT * 2 + 1;
    return {
      mapId: "puzzle-board",
      target: E.puzzleMapBoard,
      mode: "puzzle",
      zoom: battleZoom,
      tileKey: getActivePuzzleTile(currentRoomData || {})?.key || "",
      unitsPerFoot: 10,
      space: {
        x: ((puzzleBounds.minX + PUZZLE_COORDINATE_LIMIT) / puzzleWorldSpan) * 1000,
        y: ((puzzleBounds.minY + PUZZLE_COORDINATE_LIMIT) / puzzleWorldSpan) * 1000,
        width: ((puzzleBounds.maxX - puzzleBounds.minX + 1) / puzzleWorldSpan) * 1000,
        height: ((puzzleBounds.maxY - puzzleBounds.minY + 1) / puzzleWorldSpan) * 1000
      }
    };
  }

  const currentMap = buildMapFromRoomFields(currentRoomData || {});
  const mapIdentity =
    currentMapId ||
    currentMap?.publicId ||
    currentMap?.url ||
    displayedSharedMapUrl;

  if (!mapIdentity || !E.battleMapViewer) return {};

  return {
    mapId: mapIdentity,
    target: E.battleMapViewer,
    mode: "single",
    zoom: battleZoom,
    unitsPerFoot: getVisionUnitsPerFoot()
  };
}

function getSafeMapName(fileName) {
  return fileName || "Current Battle Map";
}

function setDmControlsVisible(isVisible) {
  if (!isVisible && activeSpellPreviewSession) {
    resetSpellPreviewVfxState({ clearSpell: true });
    activeSpellTemplateInstruction = null;
    battleMapTemplates?.setEnabled(false);
  }
  const controls = [E.dmMapControls, E.battleDmMapControls, E.puzzleMapControls];

  controls.forEach((el) => {
    if (!el) return;
    if (isVisible) el.classList.remove("hidden");
    else el.classList.add("hidden");
  });

  if (E.deleteRoomButton) {
    const canDeleteRoom =
      !!isVisible &&
      !!currentUser &&
      !!currentRoomCode &&
      !!currentRoomData &&
      currentRoomData.dmUid === currentUser.uid;

    E.deleteRoomButton.classList.toggle("hidden", !canDeleteRoom);
  }

  updateSpellPreviewVfxControls();
  mapObjectSystem?.syncContext();
  puzzleSystem?.syncContext();
  renderCampaignTime(
    campaignTimeSystem.getState()
  );
  initiativePanelSystem?.render(
    initiativeSystem.getState()
  );
  navigationController?.setContext({
    screen: activeMainScreenName,
    role: isVisible ? "dm" : "player",
    roomOpen: Boolean(currentRoomCode)
  });
}

function normalizeCurrentMapData(mapData) {
  if (!mapData || !mapData.url) {
    return null;
  }

  const normalizedMap = {
    id: mapData.id || null,
    name: mapData.name || "Current Battle Map",
    url: mapData.url,
    publicId: mapData.publicId || null,
    deleteToken: mapData.deleteToken || null,
    deleteTokenCreatedAtMillis: mapData.deleteTokenCreatedAtMillis || null,
    savedToLibrary: mapData.savedToLibrary === true
  };

  if (mapData.puzzleTileKey) {
    normalizedMap.puzzleTileKey = mapData.puzzleTileKey;
  }

  const timeVariants =
    mapData.timeVariants ||
    mapData.timeOfDayVariants ||
    null;
  if (timeVariants && typeof timeVariants === "object") {
    normalizedMap.timeVariants = {
      ...timeVariants
    };
  }

  ["dawn", "day", "dusk", "night"].forEach((phase) => {
    const field = `${phase}Url`;
    if (mapData[field]) {
      normalizedMap[field] = mapData[field];
    }
  });

  return normalizedMap;
}

function withoutLegacyCurrentMapFields(room, mapData) {
  const nextRoom = {
    ...(room || {}),
    currentMap: normalizeCurrentMapData(mapData)
  };

  delete nextRoom.currentMapUrl;
  delete nextRoom.currentMapName;
  delete nextRoom.currentMapId;
  delete nextRoom.currentMapPublicId;
  delete nextRoom.currentMapDeleteToken;
  delete nextRoom.currentMapDeleteTokenCreatedAtMillis;
  delete nextRoom.currentMapSavedToLibrary;

  return nextRoom;
}

function legacyCurrentMapFieldDeletions() {
  return {
    currentMapUrl: deleteField(),
    currentMapName: deleteField(),
    currentMapId: deleteField(),
    currentMapPublicId: deleteField(),
    currentMapDeleteToken: deleteField(),
    currentMapDeleteTokenCreatedAtMillis: deleteField(),
    currentMapSavedToLibrary: deleteField()
  };
}

function buildMapFromRoomFields(room) {
  if (!room) return null;

  if (Object.prototype.hasOwnProperty.call(room, "currentMap")) {
    return normalizeCurrentMapData(room.currentMap);
  }

  return normalizeCurrentMapData({
    id: room.currentMapId || null,
    name: room.currentMapName || "Current Battle Map",
    url: room.currentMapUrl || null,
    publicId: room.currentMapPublicId || null,
    deleteToken: room.currentMapDeleteToken || null,
    deleteTokenCreatedAtMillis: room.currentMapDeleteTokenCreatedAtMillis || null,
    savedToLibrary: room.currentMapSavedToLibrary === true
  });
}

function buildMapForCurrentFloorOrRoom(room = currentRoomData) {
  const floorState = floorSystem?.getState?.();
  if (floorState?.active) {
    const map = floorState.floor?.map;
    return map?.url
      ? {
          ...map,
          name: `${floorState.scene?.name || "Location"} · ${floorState.floor?.name || "Floor"}`,
          floorId: floorState.floorId,
          sceneId: floorState.sceneId
        }
      : null;
  }
  return buildMapFromRoomFields(room || {});
}

// =====================================================
// APP SECTION 5 — AUTH
// =====================================================

async function saveUserDoc(user) {
  await setDoc(doc(db, "users", user.uid), {
    uid: user.uid,
    displayName: user.displayName || "Unnamed",
    email: user.email || null,
    isAnonymous: user.isAnonymous,
    updatedAt: serverTimestamp()
  }, { merge: true });
}

async function showLoggedOut() {
  navigateMainScreen("auth");

  stopSavedRoomsListener();

  await removeActivePlayerSession();
  clearRoomListeners();
  combatEffectLifecycle.clear("room-left", {
    emit: false,
    cleanup: false,
    playEnd: false
  });
  latestCombatEffectRecords = [];
  clearGameplayEffectsForRoomExit();

  currentUser = null;
  currentRoomCode = null;
  currentRoomData = null;
  currentIsDM = false;
  currentRoomMembershipState = "unknown";
  currentMapId = null;
  floorSystem?.disconnect?.();
  combatFeedbackSystem?.setContext?.({ roomCode: "", screen: "auth" });
  tokenContextMenuSystem?.close?.();
  latestMapsSnapshot = null;
  latestActivePlayersSnapshot = null;
  campaignTimeSystem.applySnapshot({});
  initiativeSystem.applySnapshot({});
}

function showLoggedIn(user) {
  text(E.userNameText, user.displayName || "Unnamed");
  text(E.userTypeText, user.isAnonymous ? "Guest" : "Account");
  text(E.userIdText, user.uid);
  navigateMainScreen("lobby");
}

addOptionalEventListener(E.guestButton, "click", async function () {
  try {
    const name = E.guestNameInput.value.trim() || "Guest";
    const result = await signInAnonymously(auth);
    await updateProfile(result.user, { displayName: name });
    await saveUserDoc(result.user);
  } catch (error) {
    alert(error.message);
  }
});

addOptionalEventListener(E.signupButton, "click", async function () {
  try {
    const name = E.signupNameInput.value.trim();
    const email = E.signupEmailInput.value.trim();
    const password = E.signupPasswordInput.value;

    if (!name || !email || !password) {
      alert("Fill out display name, email, and password.");
      return;
    }

    const result = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(result.user, { displayName: name });
    await saveUserDoc(result.user);
  } catch (error) {
    alert(error.message);
  }
});

addOptionalEventListener(E.loginButton, "click", async function () {
  try {
    const email = E.loginEmailInput.value.trim();
    const password = E.loginPasswordInput.value;

    if (!email || !password) {
      alert("Enter email and password.");
      return;
    }

    const result = await signInWithEmailAndPassword(auth, email, password);
    await saveUserDoc(result.user);
  } catch (error) {
    alert(error.message);
  }
});

addOptionalEventListener(E.logoutButton, "click", async function () {
  try {
    await removeActivePlayerSession();
    await signOut(auth);
  } catch (error) {
    alert(error.message);
  }
});

// =====================================================
// APP SECTION 6 — MY SAVED ROOMS
// =====================================================

async function saveRoomToMyRooms(roomCode, roomName, role) {
  if (!currentUser) return;

  const cleanCode = normalizeRoomCode(roomCode);

  await setDoc(doc(db, "users", currentUser.uid, "rooms", cleanCode), {
    roomCode: cleanCode,
    roomName: roomName || "Unnamed Room",
    role: role || "player",
    updatedAt: serverTimestamp()
  }, { merge: true });
}

async function openSavedRoom(
  roomCode,
  role = "player"
) {
  const cleanCode =
    normalizeRoomCode(roomCode);

  try {
    await joinRoom(
      cleanCode,
      role,
      "room",
      {
        createMembership: false
      }
    );
    return true;
  } catch (error) {
    const options = {
      service: "Firebase",
      feature: "Saved Rooms",
      operation: "join",
      action: "open that campaign",
      path:
        `rooms/${cleanCode || "{room}"}`,
      authenticated:
        Boolean(currentUser?.uid),
      membershipState:
        error?.membershipState ||
        "unknown",
      expectedRole: "room member",
      ownershipState: "unknown",
      revisionState: "unknown"
    };

    reportPersistenceFailure(
      error,
      options
    );

    const message =
      friendlyServiceError(
        error,
        options
      );

    text(E.roomStatusText, message);

    if (typeof alert === "function") {
      alert(message);
    }

    return false;
  }
}

function listenToMyRooms() {
  if (!currentUser) return false;

  const userId = currentUser.uid;

  if (
    appRealtimeListeners.has(
      "my-rooms",
      userId
    )
  ) {
    return false;
  }

  savedRoomDocs = [];
  savedRoomsLastDoc = null;
  savedRoomsHasMore = false;
  savedRoomsLoadingMore = false;

  const roomsQuery = query(
    collection(db, "users", userId, "rooms"),
    orderBy("updatedAt", "desc"),
    limit(COLLECTION_PAGE_SIZE)
  );

  return appRealtimeListeners.connect(
    "my-rooms",
    userId,
    ({ fail, isCurrent }) => onSnapshot(roomsQuery, {
      includeMetadataChanges: true
    }, function (snap) {
    if (
      !isCurrent() ||
      currentUser?.uid !== userId ||
      activeMainScreenName !== "lobby"
    ) {
      return;
    }

    persistenceMonitor.noteSnapshot(
      snap.metadata
    );

    if (snap.metadata.hasPendingWrites) {
      return;
    }

    savedRoomDocs = snap.docs;
    savedRoomsLastDoc = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
    savedRoomsHasMore = snap.docs.length === COLLECTION_PAGE_SIZE;

    if (!E.myRoomsList) {
      return;
    }

    E.myRoomsList.innerHTML = "";

    if (snap.empty) {
      E.myRoomsList.textContent = "No saved rooms yet. Create or join a room and it will appear here.";
      return;
    }

    snap.forEach(function (roomDoc) {
      const room = roomDoc.data();
      const roomCode = roomDoc.id;

      const div = document.createElement("div");
      div.className = "row";

      const title = document.createElement("div");
      title.className = "row-title";
      title.textContent = (room.roomName || "Unnamed Room") + " — " + roomCode;

      const role = document.createElement("div");
      role.className = "small";
      role.textContent = "Role: " + (room.role || "player");

      const openButton = document.createElement("button");
      openButton.textContent = "Open Room";
      openButton.addEventListener("click", () => {
        void openSavedRoom(
          roomCode,
          room.role || "player"
        );
      });

      const removeButton = document.createElement("button");
      removeButton.textContent = "Remove From My List";
      removeButton.addEventListener("click", async function () {
        if (!await requestAppConfirmation("Remove this room from your saved list? The room itself will still exist.", { title: "Remove saved room", confirmLabel: "Remove" })) return;
        await deleteDoc(doc(db, "users", currentUser.uid, "rooms", roomCode));
      });

      div.appendChild(title);
      div.appendChild(role);
      div.appendChild(openButton);
      div.appendChild(removeButton);

      E.myRoomsList.appendChild(div);
    });

    appendSavedRoomsPaginationButton();
  }, function (error) {
    if (!isCurrent()) {
      return;
    }

    fail(error);
    text(E.myRoomsList, "Could not load saved rooms: " + error.message);
    })
  );
}

function appendSavedRoomsPaginationButton() {
  if (!E.myRoomsList) {
    return;
  }

  const existingButton = document.getElementById("savedRoomsLoadMoreButton");

  if (existingButton) {
    existingButton.remove();
  }

  if (!savedRoomsHasMore) {
    return;
  }

  const loadMoreButton = document.createElement("button");
  loadMoreButton.id = "savedRoomsLoadMoreButton";
  loadMoreButton.type = "button";
  loadMoreButton.textContent = savedRoomsLoadingMore ? "Loading..." : "Load More Rooms";
  loadMoreButton.disabled = savedRoomsLoadingMore;
  loadMoreButton.addEventListener("click", loadMoreMyRooms);
  E.myRoomsList.appendChild(loadMoreButton);
}

function appendSavedRoomRow(roomDoc) {
  if (!E.myRoomsList) {
    return;
  }

  const room = roomDoc.data();
  const roomCode = roomDoc.id;
  const div = document.createElement("div");
  div.className = "row";

  const title = document.createElement("div");
  title.className = "row-title";
  title.textContent = (room.roomName || "Unnamed Room") + " - " + roomCode;

  const role = document.createElement("div");
  role.className = "small";
  role.textContent = "Role: " + (room.role || "player");

  const openButton = document.createElement("button");
  openButton.textContent = "Open Room";
  openButton.addEventListener("click", function () {
    void openSavedRoom(
      roomCode,
      room.role || "player"
    );
  });

  const removeButton = document.createElement("button");
  removeButton.textContent = "Remove From My List";
  removeButton.addEventListener("click", async function () {
    if (!await requestAppConfirmation("Remove this room from your saved list? The room itself will still exist.", { title: "Remove saved room", confirmLabel: "Remove" })) return;
    if (!currentUser) return;

    try {
      await deleteDoc(doc(db, "users", currentUser.uid, "rooms", roomCode));
      savedRoomDocs = savedRoomDocs.filter(function (savedRoomDoc) {
        return savedRoomDoc.id !== roomCode;
      });
      div.remove();
    } catch (error) {
      alert(error.message);
    }
  });

  div.appendChild(title);
  div.appendChild(role);
  div.appendChild(openButton);
  div.appendChild(removeButton);
  E.myRoomsList.appendChild(div);
}

async function loadMoreMyRooms() {
  if (
    !currentUser ||
    !savedRoomsLastDoc ||
    !savedRoomsHasMore ||
    savedRoomsLoadingMore
  ) {
    return;
  }

  const userId = currentUser.uid;
  const cursor = savedRoomsLastDoc;
  savedRoomsLoadingMore = true;
  appendSavedRoomsPaginationButton();

  try {
    const nextPage = await getDocs(query(
      collection(db, "users", userId, "rooms"),
      orderBy("updatedAt", "desc"),
      startAfter(cursor),
      limit(COLLECTION_PAGE_SIZE)
    ));

    if (!currentUser || currentUser.uid !== userId) {
      return;
    }

    const existingButton = document.getElementById("savedRoomsLoadMoreButton");
    if (existingButton) existingButton.remove();

    const knownRoomIds = new Set(savedRoomDocs.map(function (roomDoc) {
      return roomDoc.id;
    }));
    const newRoomDocs = nextPage.docs.filter(function (roomDoc) {
      return !knownRoomIds.has(roomDoc.id);
    });

    newRoomDocs.forEach(appendSavedRoomRow);
    savedRoomDocs = savedRoomDocs.concat(newRoomDocs);

    if (nextPage.docs.length > 0) {
      savedRoomsLastDoc = nextPage.docs[nextPage.docs.length - 1];
    }

    savedRoomsHasMore = nextPage.docs.length === COLLECTION_PAGE_SIZE;
  } catch (error) {
    text(E.roomStatusText, "Could not load more saved rooms: " + error.message);
  } finally {
    savedRoomsLoadingMore = false;

    if (currentUser && currentUser.uid === userId) {
      appendSavedRoomsPaginationButton();
    }
  }
}

// =====================================================
// APP SECTION 7 — ROOM CREATE / JOIN / OPEN
// =====================================================

async function createRoom() {
  const roomName = E.roomNameInput.value.trim() || "Unnamed Room";
  let roomCode = null;
  let lastCreateError = null;
  const knownRoomCodes = new Set(
    savedRoomDocs.map(function (roomDoc) {
      return normalizeRoomCode(roomDoc.id);
    })
  );

  for (let attempt = 0; attempt < 10; attempt++) {
    const candidateCode = makeRoomCode();
    if (knownRoomCodes.has(candidateCode)) {
      continue;
    }

    const roomRef = doc(db, "rooms", candidateCode);

    try {
      await setDoc(roomRef, {
        roomCode: candidateCode,
        roomName,
        dmUid: currentUser.uid,
        dmName: currentUser.displayName || "Unnamed",
        currentMap: null,
        puzzleTiles: [],
        activePuzzleTileKey: null,
        drawingSettings: {
          playersEnabled: false
        },
        ...toRoomTimeFields(
          normalizeTimeState({})
        ),
        ...toRoomInitiativeFields(
          normalizeInitiativeState({})
        ),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      roomCode = candidateCode;
      break;
    } catch (error) {
      lastCreateError = error;
      if (error?.code !== "permission-denied") {
        throw error;
      }
    }
  }

  if (!roomCode) {
    if (lastCreateError) {
      throw lastCreateError;
    }
    throw new Error("Could not generate a unique room code. Please try again.");
  }

  await savePlayerHistory(roomCode, "dm");
  await saveRoomToMyRooms(roomCode, roomName, "dm");

  currentRoomMembershipState = "member";
  openRoom(roomCode, "room");
  text(E.roomStatusText, "Room created and saved to My Saved Rooms.");
}

async function joinRoom(
  roomCode,
  wantedRole = "player",
  screenToShow = "room",
  { createMembership = true } = {}
) {
  const cleanCode = normalizeRoomCode(roomCode);

  if (!cleanCode) {
    alert("Enter a room code.");
    return;
  }

  const roomRef = doc(db, "rooms", cleanCode);
  let membershipCreated = false;
  currentRoomMembershipState = "unknown";

  if (createMembership) {
    try {
      await savePlayerHistory(
        cleanCode,
        "player"
      );
      membershipCreated = true;
    } catch (error) {
      const joinError = new Error(
        friendlyServiceError(
          error,
          {
            service: "Firebase",
            action: "join that room",
            authenticated:
              Boolean(currentUser?.uid),
            membershipState: "unknown",
            expectedRole: "room member",
            ownershipState: "unknown"
          }
        )
      );
      joinError.code = error?.code || "";
      joinError.membershipState = "unknown";
      throw joinError;
    }
  }

  let roomSnap;

  try {
    roomSnap = await getDoc(roomRef);
  } catch (error) {
    const joinError = new Error(
      friendlyServiceError(
        error,
        {
          service: "Firebase",
          action: createMembership
            ? "join that room"
            : "open that campaign",
          authenticated:
            Boolean(currentUser?.uid),
          membershipState: "unknown",
          expectedRole: "room member",
          ownershipState: "unknown"
        }
      )
    );
    joinError.code = error?.code || "";
    joinError.membershipState = "unknown";
    throw joinError;
  }

  if (!roomSnap.exists()) {
    if (membershipCreated) {
      try {
        await deleteDoc(
          doc(
            db,
            "rooms",
            cleanCode,
            "players",
            currentUser.uid
          )
        );
      } catch (cleanupError) {
        console.warn(
          "Could not clean up a rejected room membership:",
          cleanupError
        );
      }
    }

    alert("Room not found.");
    currentRoomMembershipState = "missing";
    return;
  }

  const roomData = roomSnap.data();

  if (roomData.deletingAt) {
    if (
      membershipCreated &&
      roomData.dmUid !==
        currentUser.uid
    ) {
      try {
        await deleteDoc(
          doc(
            db,
            "rooms",
            cleanCode,
            "players",
            currentUser.uid
          )
        );
      } catch (cleanupError) {
        console.warn(
          "Could not remove membership from a deleting room:",
          cleanupError
        );
      }
    }

    alert("This room is being permanently deleted.");
    currentRoomMembershipState = "unknown";
    return;
  }

  const finalRole = roomData.dmUid === currentUser.uid ? "dm" : "player";

  if (createMembership || finalRole === "dm") {
    await savePlayerHistory(cleanCode, finalRole);
  }
  await saveRoomToMyRooms(cleanCode, roomData.roomName || "Unnamed Room", finalRole);

  currentRoomMembershipState = "member";
  openRoom(cleanCode, screenToShow);
}

function openRoom(roomCode, screenToShow = "room") {
  const cleanCode = normalizeRoomCode(roomCode);

  clearRoomListeners();
  combatEffectLifecycle.clear("room-left", {
    emit: false,
    cleanup: false,
    playEnd: false
  });
  latestCombatEffectRecords = [];
  clearGameplayEffectsForRoomExit();
  currentRoomData = null;
  currentIsDM = false;
  currentRoomCode = cleanCode;
  lastHandledTurnAdvanceRequestId = "";
  latestMapsSnapshot = null;
  latestActivePlayersSnapshot = null;
  latestPuzzleTiles = null;
  hasMigratedLegacyPuzzleTiles = false;

  combatEffectPersistence?.listen(cleanCode, synchronizePersistedCombatEffects);
  gameplayEffectPersistence?.listen(cleanCode, synchronizePersistedGameplayEffects);

  appRealtimeListeners.connect(
    "room",
    cleanCode,
    ({ fail, isCurrent }) => onSnapshot(doc(db, "rooms", cleanCode), {
      includeMetadataChanges: true
    }, async function (roomSnap) {
    if (
      !isCurrent() ||
      currentRoomCode !== cleanCode
    ) {
      return;
    }

    persistenceMonitor.noteSnapshot(
      roomSnap.metadata
    );

    if (roomSnap.metadata.hasPendingWrites) {
      return;
    }

    if (!roomSnap.exists()) {
      currentRoomMembershipState = "missing";
      alert("This room was deleted or does not exist.");
      await leaveCurrentRoomView();
      return;
    }

    const room = mergeRoomWithPuzzleTileDocs(roomSnap.data());

    if (room.deletingAt && room.dmUid !== currentUser.uid) {
      alert("This room is being permanently deleted by the DM.");
      await leaveCurrentRoomView();
      return;
    }

    const previousSpellTurns=currentRoomData?.spellTurns;
    const previousSpellTerrains=currentRoomData?.spellTerrains;
    const optionalRollHistoryChanged=currentRoomData?.optionalRollEvents!==room.optionalRollEvents;
    currentRoomData = room;
    if(optionalRollHistoryChanged)queueMicrotask(()=>gameplayEffectPanelSystem?.renderActive?.());
    currentIsDM = room.dmUid === currentUser.uid;
    ensureSpellOutcomePanel()?.connect();
    currentRoomMembershipState = "member";
    const realtimeUserName =
      currentUser.displayName ||
      room.dmName ||
      "Player";
    journalSystem.setContext({
      roomCode: cleanCode,
      userId: currentUser.uid,
      userName: realtimeUserName,
      isDm: currentIsDM
    });
    roomMemberAccessManager.setContext({
      roomCode: cleanCode,
      roomName: room.roomName || "Unnamed Room",
      isDm: currentIsDM,
      userId: currentUser.uid,
      userName: realtimeUserName
    });
    mapDrawingSystem.setContext({
      roomCode: cleanCode,
      userId: currentUser.uid,
      userName: realtimeUserName,
      isDm: currentIsDM,
      playersEnabled: room.drawingSettings?.playersEnabled === true
    });
    fogOfWarSystem?.setContext({
      roomCode: cleanCode,
      userId: currentUser.uid,
      isDm: currentIsDM
    });
    visionSystem?.setContext({
      roomCode: cleanCode,
      userId: currentUser.uid,
      isDm: currentIsDM
    });
    campaignTimeSystem.applyRoomSnapshot(
      room
    );
    initiativeSystem.applyRoomSnapshot(
      room
    );
    movementSystem?.applyRoomSnapshot(
      room
    );
    if(['schemaVersion','combatSerial','revision'].some(key=>previousSpellTurns?.[key]!==room.spellTurns?.[key]))reconcileGameplayEffects();
    maybeHandleRequestedTurnAdvance(room);
    void ensureStandingController().reconcile();
    spellOutcomePanelSystem?.refresh();
    renderSavedSpellWeapons();
    if(JSON.stringify(previousSpellTerrains)!==JSON.stringify(room.spellTerrains))renderSavedSpellAreas();

    text(E.currentRoomNameText, room.roomName || "Unnamed Room");
    text(E.roomCodeText, cleanCode);
    text(E.battleRoomNameText, room.roomName || "Unnamed Room");
    text(E.battleRoomCodeText, cleanCode);
    text(E.yourRoleText, currentIsDM ? "DM" : "Player");

    setDmControlsVisible(currentIsDM);
    floorSystem?.setContext?.({
      roomCode: cleanCode,
      userId: currentUser.uid,
      isDm: currentIsDM,
      room
    });
    ensureBattleGameFeelSystems();
    combatFeedbackSystem?.setContext?.({ roomCode: cleanCode, screen: activeMainScreenName });

    if (room.deletingAt && currentIsDM) {
      text(E.roomStatusText, "Room deletion is incomplete. Use Delete Room Permanently to retry.");
    }

    const nextActiveSessionRole = currentIsDM ? "dm" : "player";

    if (activeSessionRoomCode !== cleanCode) {
      await setActivePlayerSession(cleanCode, nextActiveSessionRole, { isCurrent });
    } else if (activeSessionRole !== nextActiveSessionRole) {
      activeSessionRole = nextActiveSessionRole;
      await touchActivePlayerSession();
    }

    if (!isCurrent() || currentRoomCode !== cleanCode) return;

    const roomViewIsVisible =
      activeMainScreenName === "room" ||
      activeMainScreenName === "battle";

    if (roomViewIsVisible) {
      showSharedMap(buildMapForCurrentFloorOrRoom(currentRoomData));
      if (floorSystem?.getState?.().active) {
        showSingleBattleMapView();
      } else {
        renderPuzzleBoard(currentRoomData);
      }
      maybeMigrateLegacyPuzzleTilesToSubcollection();

      if (latestMapsSnapshot) renderRoomMaps(latestMapsSnapshot);
      if (latestActivePlayersSnapshot) renderPlayers(latestActivePlayersSnapshot);
    }

    await openStartupViewIfNeeded();
  }, async function (error) {
    if (!isCurrent()) {
      return;
    }

    fail(error);
    if (error?.code === "permission-denied") {
      currentRoomMembershipState = "missing";
      alert("You no longer have access to this campaign.");
      await leaveCurrentRoomView();
      return;
    }

    currentRoomMembershipState = "unknown";
    alert(friendlyServiceError(error, {
      service: "Firebase",
      action: "keep that campaign open",
      authenticated: Boolean(currentUser?.uid),
      membershipState: "unknown",
      expectedRole: "room member",
      ownershipState: "unknown"
    }));
    })
  );

  if (screenToShow === "battle") {
    navigateMainScreen("battle");
    applyBattleZoom();
  } else {
    navigateMainScreen("room");
  }
}

async function leaveCurrentRoomView() {
  await removeActivePlayerSession();

  clearRoomListeners();
  combatEffectLifecycle.clear("room-left", {
    emit: false,
    cleanup: false,
    playEnd: false
  });
  latestCombatEffectRecords = [];
  clearGameplayEffectsForRoomExit();

  currentRoomCode = null;
  currentRoomData = null;
  currentIsDM = false;
  currentRoomMembershipState = "unknown";
  currentMapId = null;
  floorSystem?.disconnect?.();
  combatFeedbackSystem?.setContext?.({ roomCode: "", screen: "lobby" });
  tokenContextMenuSystem?.close?.();
  latestMapsSnapshot = null;
  latestActivePlayersSnapshot = null;
  campaignTimeSystem.applySnapshot({});
  initiativeSystem.applySnapshot({});

  setDmControlsVisible(false);

  text(E.mapUploadStatus, "");
  text(E.battleMapUpdateStatus, "");
  text(E.puzzleMapStatus, "");

  navigateMainScreen("lobby");
}

function ensureRoomDeletionControl() {
  if (!E.deleteRoomButton) {
    const parent = E.saveThisRoomButton && E.saveThisRoomButton.parentElement;

    if (!parent) {
      return;
    }

    E.deleteRoomButton = document.createElement("button");
    E.deleteRoomButton.id = "deleteRoomButton";
    E.deleteRoomButton.type = "button";
    E.deleteRoomButton.textContent = "Delete Room Permanently";
    E.deleteRoomButton.className = E.saveThisRoomButton.className;
    parent.appendChild(E.deleteRoomButton);
  }

  E.deleteRoomButton.classList.add("hidden");

  if (E.deleteRoomButton.dataset.listenerReady !== "true") {
    E.deleteRoomButton.dataset.listenerReady = "true";
    E.deleteRoomButton.addEventListener("click", deleteCurrentRoomPermanently);
  }
}

function rememberRoomCloudinaryAsset(assetMap, asset) {
  const identity = getAssetIdentity(asset);

  if (!identity.publicId && !identity.url) {
    return;
  }

  const assetKey = identity.publicId || identity.url;

  if (!assetMap.has(assetKey)) {
    assetMap.set(assetKey, {
      ...asset,
      publicId: identity.publicId || null,
      url: identity.url || null
    });
  }
}

async function deleteNestedSubcollectionInBatches(parentReference, subcollectionName, onDocument) {
  const subcollectionRef = collection(parentReference, subcollectionName);
  while (true) {
    const page = await getDocs(query(subcollectionRef, limit(ROOM_DELETE_BATCH_SIZE)));
    if (page.empty) return;
    const batch = writeBatch(db);
    page.docs.forEach((entry) => {
      onDocument?.(entry);
      batch.delete(entry.ref);
    });
    await batch.commit();
  }
}

async function deleteRoomSubcollectionInBatches(
  roomCode,
  subcollectionName,
  onDocument,
  nestedCollections = []
) {
  const subcollectionRef = collection(db, "rooms", roomCode, subcollectionName);

  while (true) {
    const page = await getDocs(query(
      subcollectionRef,
      limit(ROOM_DELETE_BATCH_SIZE)
    ));

    if (page.empty) {
      return;
    }

    for (const documentSnapshot of page.docs) {
      for (const nestedCollection of nestedCollections) {
        await deleteNestedSubcollectionInBatches(documentSnapshot.ref, nestedCollection, onDocument);
      }
    }

    const batch = writeBatch(db);

    page.docs.forEach(function (documentSnapshot) {
      if (onDocument) {
        onDocument(documentSnapshot);
      }

      batch.delete(documentSnapshot.ref);
    });

    await batch.commit();
  }
}

function resetDeletedRoomState() {
  currentRoomCode = null;
  currentRoomData = null;
  currentIsDM = false;
  currentRoomMembershipState = "unknown";
  currentMapId = null;
  displayedSharedMapUrl = null;
  latestMapsSnapshot = null;
  latestActivePlayersSnapshot = null;
  latestPuzzleTiles = null;
  setDmControlsVisible(false);
  navigateMainScreen("lobby");
}

async function deleteCurrentRoomPermanently() {
  if (
    !currentUser ||
    !currentRoomCode ||
    !currentRoomData ||
    !currentIsDM ||
    currentRoomData.dmUid !== currentUser.uid
  ) {
    alert("Only the room DM can permanently delete this room.");
    return;
  }

  const roomCode = currentRoomCode;
  const userId = currentUser.uid;
  const typedCode = prompt(
    "Type the room code " + roomCode + " to permanently delete this room and its history."
  );

  if (normalizeRoomCode(typedCode) !== roomCode) {
    alert("Room deletion cancelled. The room code did not match.");
    return;
  }

  const roomRef = doc(db, "rooms", roomCode);
  const roomAssets = new Map();
  const completedCollections = [];
  let activeDeletionCollection = "";
  rememberRoomCloudinaryAsset(
    roomAssets,
    buildMapFromRoomFields(currentRoomData)
  );

  if (E.deleteRoomButton) {
    E.deleteRoomButton.disabled = true;
  }

  text(E.roomStatusText, "Deleting room data and player history...");

  try {
    await removeActivePlayerSession();
    clearRoomListeners();
    combatEffectLifecycle.clear("room-left", {
      emit: false,
      cleanup: false,
      playEnd: false
    });
    latestCombatEffectRecords = [];
    clearGameplayEffectsForRoomExit();

    const deletionStartPatch = {
      deletionState: createRoomDeletionProgress([], {
        status: "in-progress"
      }),
      deletionUpdatedAt: serverTimestamp()
    };
    if (!currentRoomData.deletingAt) {
      deletionStartPatch.deletingAt = serverTimestamp();
    }
    await updateDoc(roomRef, deletionStartPatch);

    for (const collectionPolicy of ROOM_CLIENT_CLEANUP_COLLECTIONS) {
      const subcollectionName = collectionPolicy.name;
      activeDeletionCollection = subcollectionName;

      await deleteRoomSubcollectionInBatches(
        roomCode,
        subcollectionName,
        collectionPolicy.collectsAssets
          ? function (documentSnapshot) {
              const data = documentSnapshot.data();
              rememberRoomCloudinaryAsset(roomAssets, data?.map || data);
            }
          : null,
        collectionPolicy.nestedCollections || []
      );
      completedCollections.push(subcollectionName);
      await updateDoc(roomRef, {
        deletionState: createRoomDeletionProgress(completedCollections, {
          status: "in-progress"
        }),
        deletionUpdatedAt: serverTimestamp()
      });
    }

    await deleteDoc(roomRef);

    try {
      await deleteDoc(doc(db, "users", userId, "rooms", roomCode));
    } catch (error) {
      console.warn("Room deleted, but its saved-room shortcut could not be removed:", error);
    }

    currentRoomData = withoutLegacyCurrentMapFields(currentRoomData, null);
    currentRoomData.puzzleTiles = [];
    latestMapsSnapshot = [];

    for (const asset of roomAssets.values()) {
      try {
        await deleteCloudinaryAssetIfUnreferenced(asset, {
          ignoreCurrentMap: true,
          reason: "delete-room"
        });
      } catch (error) {
        console.warn("Room data was deleted, but an uploaded asset could not be cleaned up:", error);
      }
    }

    resetDeletedRoomState();
    text(E.roomStatusText, "Room permanently deleted.");
  } catch (error) {
    try {
      await updateDoc(roomRef, {
        deletionState: createRoomDeletionProgress(completedCollections, {
          status: "incomplete",
          failedCollection: activeDeletionCollection,
          errorMessage: error.message
        }),
        deletionUpdatedAt: serverTimestamp()
      });
    } catch (recoveryError) {
      console.warn("Could not record incomplete room-deletion progress:", recoveryError);
    }

    resetDeletedRoomState();
    text(E.roomStatusText, "Room deletion paused safely. Reopen it as DM to retry cleanup.");
    alert(
      "Room deletion did not finish and the campaign remains locked. "
      + "Reopen it as the DM and choose Delete Room Permanently again to retry.\n\n"
      + error.message
    );
  } finally {
    if (E.deleteRoomButton) {
      E.deleteRoomButton.disabled = false;
    }
  }
}

ensureRoomDeletionControl();

addOptionalEventListener(E.createRoomButton, "click", async () => {
  try {
    await createRoom();
  } catch (error) {
    alert(error.message);
  }
});

addOptionalEventListener(E.joinRoomButton, "click", async () => {
  try {
    if (!E.joinRoomCodeInput.value.trim()) {
      alert("Enter a room code.");
      return;
    }

    await joinRoom(E.joinRoomCodeInput.value, "player", "room");
    text(E.roomStatusText, "Room joined and saved to My Saved Rooms.");
  } catch (error) {
    alert(error.message);
  }
});

addOptionalEventListener(E.backToLobbyButton, "click", leaveCurrentRoomView);

addOptionalEventListener(E.copyRoomCodeButton, "click", async () => {
  if (!currentRoomCode) return;

  await navigator.clipboard.writeText(currentRoomCode);
  alert("Room code copied.");
});

addOptionalEventListener(E.saveThisRoomButton, "click", async () => {
  try {
    if (!currentRoomCode || !currentRoomData) {
      alert("Open a room first.");
      return;
    }

    await saveRoomToMyRooms(
      currentRoomCode,
      currentRoomData.roomName || "Unnamed Room",
      currentIsDM ? "dm" : "player"
    );

    alert("Room saved to My Saved Rooms.");
  } catch (error) {
    alert(error.message);
  }
});


// =====================================================
// APP SECTION 8 — ACTIVE ROOM PLAYERS
// =====================================================

async function savePlayerHistory(roomCode, role) {
  if (!currentUser) return;

  await setDoc(doc(db, "rooms", roomCode, "players", currentUser.uid), {
    uid: currentUser.uid,
    displayName: currentUser.displayName || "Unnamed",
    role: role || "player",
    joinedAt: serverTimestamp()
  }, { merge: true });
}

function getActivePlayerTimestampMillis(value) {
  if (!value) return 0;
  if (typeof value.toMillis === "function") return value.toMillis();
  if (value instanceof Date) return value.getTime();
  if (typeof value.seconds === "number") {
    return (value.seconds * 1000) + Math.floor((value.nanoseconds || 0) / 1000000);
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function isActivePlayerStale(player, sessionId) {
  if (sessionId === activeSessionId && activeSessionRoomCode) {
    return false;
  }

  const lastSeenMillis = getActivePlayerTimestampMillis(
    player.lastSeenAt || player.joinedAt
  );

  if (!lastSeenMillis) {
    return false;
  }

  return Date.now() - lastSeenMillis > ACTIVE_PLAYER_STALE_MS;
}

async function touchActivePlayerSession() {
  if (!currentUser || !activeSessionRoomCode) return;

  try {
    await setDoc(doc(db, "rooms", activeSessionRoomCode, "activePlayers", activeSessionId), {
      sessionId: activeSessionId,
      uid: currentUser.uid,
      displayName: currentUser.displayName || "Unnamed",
      role: activeSessionRole || (currentIsDM ? "dm" : "player"),
      lastSeenAt: serverTimestamp()
    }, { merge: true });
  } catch (error) {
    console.warn("Could not update active player heartbeat:", error);
  }
}

function startActivePlayerHeartbeat() {
  if (activePlayerHeartbeatTimer) {
    return;
  }

  activePlayerHeartbeatTimer = window.setInterval(
    touchActivePlayerSession,
    ACTIVE_PLAYER_HEARTBEAT_MS
  );
}

function stopActivePlayerHeartbeat() {
  if (!activePlayerHeartbeatTimer) {
    return;
  }

  window.clearInterval(activePlayerHeartbeatTimer);
  activePlayerHeartbeatTimer = null;
}

function cleanupStaleActivePlayerSession(roomCode, sessionId) {
  const cleanCode = normalizeRoomCode(roomCode);

  if (!cleanCode || !sessionId) {
    return;
  }

  const cleanupKey = cleanCode + "/" + sessionId;
  const now = Date.now();
  const lastAttempt = staleActivePlayerCleanupAttempts.get(cleanupKey) || 0;

  if (now - lastAttempt < ACTIVE_PLAYER_CLEANUP_RETRY_MS) {
    return;
  }

  staleActivePlayerCleanupAttempts.set(cleanupKey, now);

  deleteDoc(doc(db, "rooms", cleanCode, "activePlayers", sessionId))
    .then(function () {
      staleActivePlayerCleanupAttempts.delete(cleanupKey);
    })
    .catch(function (error) {
      console.warn("Could not remove stale active player session:", error);
    });
}

async function setActivePlayerSession(roomCode, role, { isCurrent = () => true } = {}) {
  if (!currentUser || !roomCode) return false;
  const cleanCode = normalizeRoomCode(roomCode), user = currentUser, sessionId = activeSessionId;
  const currentScope = () => isCurrent() && currentUser?.uid === user.uid && auth.currentUser?.uid === user.uid && currentRoomCode === cleanCode;
  if (!currentScope()) return false;
  const previous = activePlayerPresenceAttempt;
  if (previous?.roomCode === cleanCode && previous.uid === user.uid && previous.sessionId === sessionId && previous.isCurrent === isCurrent) return previous.promise;
  const pending = { roomCode: cleanCode, uid: user.uid, sessionId, isCurrent, promise: null };
  pending.promise = (async () => {
    if (activeSessionRoomCode && activeSessionRoomCode !== cleanCode) await removeActivePlayerSession();
    if (!currentScope()) return false;
    const sessionRef = doc(db, "rooms", cleanCode, "activePlayers", sessionId);
    let savedRole = role || "player";
    const assertCurrent = () => { if (!currentScope()) throw Object.assign(new Error('The room presence scope changed.'), { code: 'presence-context-changed' }); };
    const result = await recoverRoomPresence({
      isCurrent: currentScope,
      write: () => runTransaction(db, async function (transaction) {
        assertCurrent();
        const sessionSnap = await transaction.get(sessionRef);
        assertCurrent();
        savedRole = currentRoomData?.dmUid === user.uid ? "dm" : "player";
        const sessionData = { sessionId, uid: user.uid, displayName: user.displayName || "Unnamed", role: savedRole, lastSeenAt: serverTimestamp() };
        if (!sessionSnap.exists()) sessionData.joinedAt = serverTimestamp();
        transaction.set(sessionRef, sessionData, { merge: true });
      }),
      // A transaction reads from the server rather than reusing an active
      // room listener snapshot while a membership change is propagating.
      verify: () => runTransaction(db, async transaction => {
        if (!currentScope()) return false;
        const roomSnap = await transaction.get(doc(db, "rooms", cleanCode));
        if (!currentScope() || !roomSnap.exists() || roomSnap.data().deletingAt != null) return false;
        const sessionSnap = await transaction.get(sessionRef);
        return currentScope() && (!sessionSnap.exists() || sessionSnap.data().uid === user.uid);
      })
    });
    if (result.status === 'stale') {
      if (result.committed && currentUser?.uid === user.uid && currentRoomCode !== cleanCode) {
        try { await deleteDoc(sessionRef); } catch (error) { console.warn('Could not remove the departed room presence:', error); }
      }
      return false;
    }
    const notice = 'Online status is unavailable. Rejoin the room to retry.';
    if (result.status !== 'saved') {
      console.warn('Could not register active player session:', result.error);
      if (currentScope()) text(E.roomStatusText, notice);
      return false;
    }
    if (!currentScope()) return false;
    activeSessionRoomCode = cleanCode;
    activeSessionRole = savedRole;
    if (E.roomStatusText?.textContent === notice) text(E.roomStatusText, '');
    startActivePlayerHeartbeat();
    return true;
  })();
  activePlayerPresenceAttempt = pending;
  try { return await pending.promise; }
  finally { if (activePlayerPresenceAttempt === pending) activePlayerPresenceAttempt = null; }
}

async function removeActivePlayerSession() {
  const roomCodeToRemove = activeSessionRoomCode;

  stopActivePlayerHeartbeat();
  activeSessionRoomCode = null;
  activeSessionRole = null;

  if (!roomCodeToRemove) return;

  try {
    await deleteDoc(doc(db, "rooms", roomCodeToRemove, "activePlayers", activeSessionId));
  } catch (error) {
    console.warn("Could not remove active player session:", error);
  }
}

function listenToPlayers(roomCode) {
  if (
    appRealtimeListeners.has(
      "players",
      roomCode
    )
  ) {
    return false;
  }

  return appRealtimeListeners.connect(
    "players",
    roomCode,
    ({ fail, isCurrent }) => onSnapshot(
      collection(db, "rooms", roomCode, "activePlayers"),
      function (playersSnap) {
      if (
        !isCurrent() ||
        currentRoomCode !== roomCode ||
        (
          activeMainScreenName !== "room" &&
          activeMainScreenName !== "battle"
        )
      ) {
        return;
      }

      latestActivePlayersSnapshot = playersSnap;
      renderPlayers(playersSnap);
    },
    function (error) {
      if (!isCurrent()) {
        return;
      }

      fail(error);
      E.playersList.textContent = "Could not load players: " + error.message;
      }
    )
  );
}

function renderPlayers(playersSnap) {
  E.playersList.innerHTML = "";

  if (playersSnap.empty) {
    E.playersList.textContent = "No players in the room right now.";
    return;
  }

  const playersByUid = new Map();

  playersSnap.forEach(function (playerDoc) {
    const player = playerDoc.data();

    if (isActivePlayerStale(player, playerDoc.id)) {
      cleanupStaleActivePlayerSession(currentRoomCode, playerDoc.id);
      return;
    }

    if (!player.uid) return;

    const existingPlayer = playersByUid.get(player.uid);

    if (!existingPlayer || player.role === "dm") {
      playersByUid.set(player.uid, player);
    }
  });

  const players = Array.from(playersByUid.values());

  if (players.length === 0) {
    E.playersList.textContent = "No players in the room right now.";
    return;
  }

  players.sort(function (a, b) {
    if (a.role === "dm" && b.role !== "dm") return -1;
    if (a.role !== "dm" && b.role === "dm") return 1;
    return String(a.displayName || "").localeCompare(String(b.displayName || ""));
  });

  players.forEach(function (player) {
    const div = document.createElement("div");
    div.className = "row";

    const title = document.createElement("div");
    title.className = "row-title";

    let label = (player.displayName || "Unnamed") + " — " + (player.role || "player").toUpperCase();

    if (currentUser && player.uid === currentUser.uid) {
      label += " — YOU";
    }

    title.textContent = label;
    div.appendChild(title);
    E.playersList.appendChild(div);
  });
}


// =====================================================
// APP SECTION 9 — CLOUDINARY UPLOAD
// =====================================================

function getCloudinaryAssetMetadata(cloudinaryResult) {
  const deleteToken = cloudinaryResult.delete_token || null;

  return {
    publicId: cloudinaryResult.public_id || null,
    deleteToken,
    deleteTokenCreatedAtMillis: deleteToken ? Date.now() : null
  };
}

function validateImageUploadFile(file) {
  return validateSecureImageDescriptor(
    file,
    {
      maximumBytes:
        MAX_IMAGE_UPLOAD_BYTES
    }
  );
}

async function postUnsignedCloudinaryUpload(file) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);

  const response = await fetch(
    cloudinaryUploadEndpoint,
    {
      method: "POST",
      body: formData
    }
  );
  const payload = await response
    .json()
    .catch(function () {
      return {};
    });

  if (!response.ok) {
    const error = new Error(
      payload?.error?.message ||
      "Cloudinary rejected the image upload."
    );
    error.code = response.status === 413
      ? "resource-exhausted"
      : "cloudinary/upload-rejected";
    throw error;
  }

  if (!payload.secure_url) {
    const error = new Error(
      "Cloudinary did not return an image URL."
    );
    error.code = "cloudinary/invalid-response";
    throw error;
  }

  return payload;
}

async function uploadMapToCloudinary(file) {
  validateImageUploadFile(file);

  try {
    return await postUnsignedCloudinaryUpload(file);
  } catch (error) {
    throw new Error(
      friendlyServiceError(
        error,
        {
          service:
            "Cloudinary",
          action:
            "upload that image"
        }
      )
    );
  }
}

function getAssetIdentity(asset) {
  if (!asset) {
    return {
      publicId: "",
      url: ""
    };
  }

  return {
    publicId: String(asset.publicId || asset.public_id || asset.imagePublicId || "").trim(),
    url: String(asset.url || asset.secure_url || asset.imageUrl || "").trim()
  };
}

function assetsMatch(left, right) {
  const leftIdentity = getAssetIdentity(left);
  const rightIdentity = getAssetIdentity(right);

  if (leftIdentity.publicId && rightIdentity.publicId) {
    return leftIdentity.publicId === rightIdentity.publicId;
  }

  return Boolean(leftIdentity.url && rightIdentity.url && leftIdentity.url === rightIdentity.url);
}

function hasFreshCloudinaryDeleteToken(asset) {
  if (!asset || !asset.deleteToken || !asset.deleteTokenCreatedAtMillis) {
    return false;
  }

  return Date.now() - asset.deleteTokenCreatedAtMillis < CLOUDINARY_DELETE_TOKEN_MAX_AGE_MS;
}

async function findSceneFloorMapReferences(asset) {
  if (!currentRoomCode || !asset || (!asset.id && !asset.publicId && !asset.url)) {
    return [];
  }
  const sceneSnapshot = await getDocs(collection(db, "rooms", currentRoomCode, "scenes"));
  const references = [];
  for (const sceneDocument of sceneSnapshot.docs) {
    const floorSnapshot = await getDocs(collection(
      db,
      "rooms",
      currentRoomCode,
      "scenes",
      sceneDocument.id,
      "floors"
    ));
    floorSnapshot.docs.forEach((floorDocument) => {
      const floor = floorDocument.data() || {};
      const map = floor.map || {};
      if (
        (asset.id && map.id === asset.id) ||
        assetsMatch(asset, map)
      ) {
        references.push({
          sceneId: sceneDocument.id,
          floorId: floorDocument.id,
          floorName: floor.name || "Floor"
        });
      }
    });
  }
  return references;
}

async function isCloudinaryAssetStillReferenced(asset, options = {}) {
  if (!asset || (!asset.publicId && !asset.url)) {
    return false;
  }

  const currentMap = buildMapFromRoomFields(currentRoomData || {});

  if (!options.ignoreCurrentMap && assetsMatch(asset, currentMap)) {
    return true;
  }

  const puzzleTiles = getPuzzleTiles(currentRoomData || {});

  if (
    puzzleTiles.some(function (tile) {
      return tile.key !== options.ignorePuzzleTileKey && assetsMatch(asset, tile);
    })
  ) {
    return true;
  }

  if (latestMapsSnapshot) {
    let isReferenced = false;

    latestMapsSnapshot.forEach(function (mapDoc) {
      if (mapDoc.id === options.ignoreSavedMapId) {
        return;
      }

      if (assetsMatch(asset, mapDoc.data())) {
        isReferenced = true;
      }
    });

    if (isReferenced) {
      return true;
    }
  }

  if (!currentRoomCode) {
    return asset.savedToLibrary === true;
  }

  if ((await findSceneFloorMapReferences(asset)).length > 0) {
    return true;
  }

  const mapsRef = collection(db, "rooms", currentRoomCode, "maps");
  const identityFields = [];

  if (asset.publicId) {
    identityFields.push(["publicId", asset.publicId]);
  }

  if (asset.url) {
    identityFields.push(["url", asset.url]);
  }

  for (const identityField of identityFields) {
    const matchingMaps = await getDocs(query(
      mapsRef,
      where(identityField[0], "==", identityField[1]),
      limit(2)
    ));

    const hasMatchingMap = matchingMaps.docs.some(function (mapDoc) {
      return (
        mapDoc.id !== options.ignoreSavedMapId &&
        assetsMatch(asset, mapDoc.data())
      );
    });

    if (hasMatchingMap) {
      return true;
    }
  }

  if (!latestMapsSnapshot && asset.savedToLibrary === true) {
    return true;
  }

  return false;
}

async function deleteCloudinaryAssetWithToken(deleteToken) {
  const formData = new FormData();
  formData.append("token", deleteToken);

  const response = await fetch(
    "https://api.cloudinary.com/v1_1/" + cloudName + "/delete_by_token",
    {
      method: "POST",
      body: formData
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error("Cloudinary delete failed: " + errorText);
  }

  return await response.json();
}

async function deleteCloudinaryAssetWithEndpoint(asset, reason) {
  if (!cloudinaryDeleteEndpoint) {
    return false;
  }

  if (
    !currentUser ||
    !currentRoomCode
  ) {
    throw new Error(
      "Open a room and sign in before deleting a hosted image."
    );
  }

  const idToken =
    await currentUser.getIdToken();
  const response = await fetch(cloudinaryDeleteEndpoint, {
    method: "POST",
    headers: {
      "Authorization":
        "Bearer " + idToken,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      cloudName,
      publicId: asset.publicId || null,
      url: asset.url || null,
      roomCode: currentRoomCode || null,
      reason: reason || "delete",
      assetKind:
        reason &&
        String(reason).includes(
          "portrait"
        )
          ? "portrait"
          : "map",
      characterId:
        asset.characterId || null
    })
  });

  if (!response.ok) {
    const payload =
      await response
        .json()
        .catch(function () {
          return {};
        });
    const error =
      new Error(
        payload?.error?.message ||
        "The secure deletion service rejected the request."
      );
    error.code =
      payload?.error?.code ||
      "cloudinary/delete-rejected";
    throw error;
  }

  return true;
}

async function deleteCloudinaryAssetIfUnreferenced(asset, options = {}) {
  if (!asset || (!asset.publicId && !asset.url)) {
    return "No Cloudinary asset metadata found.";
  }

  try {
    if (await isCloudinaryAssetStillReferenced(asset, options)) {
      return "Cloudinary image kept because another room reference still uses it.";
    }

    try {
      if (
        await deleteCloudinaryAssetWithEndpoint(
          asset,
          options.reason
        )
      ) {
        return "Cloudinary image deleted.";
      }
    } catch (endpointError) {
      console.warn(
        "Secure Cloudinary deletion was unavailable; checking the short-lived recovery token.",
        endpointError
      );
    }

    if (hasFreshCloudinaryDeleteToken(asset)) {
      await deleteCloudinaryAssetWithToken(asset.deleteToken);
      return "Cloudinary image deleted.";
    }

    console.warn(
      "Cloudinary image was not deleted. Deploy the secure deletion function or use a fresh delete token.",
      asset.publicId || asset.url
    );
    return "Cloudinary image was not deleted; the secure cleanup service was unavailable.";
  } catch (error) {
    console.warn("Could not delete Cloudinary image:", error);
    return "Cloudinary image deletion failed.";
  }
}


// =====================================================
// APP SECTION 10 — SAVED MAP LIBRARY
// =====================================================

function listenToRoomMaps(roomCode) {
  if (
    appRealtimeListeners.has(
      "maps",
      roomCode
    )
  ) {
    return false;
  }

  latestMapsSnapshot = [];
  roomMapsLastDoc = null;
  roomMapsHasMore = false;
  roomMapsLoadingMore = false;
  roomMapsPaginationRoomCode = roomCode;

  const mapsQuery = query(
    collection(db, "rooms", roomCode, "maps"),
    orderBy("createdAt", "desc"),
    limit(COLLECTION_PAGE_SIZE)
  );

  return appRealtimeListeners.connect(
    "maps",
    roomCode,
    ({ fail, isCurrent }) => onSnapshot(
      mapsQuery,
      { includeMetadataChanges: true },
      function (mapsSnap) {
      if (
        !isCurrent() ||
        (
          activeMainScreenName !== "room" &&
          activeMainScreenName !== "battle"
        )
      ) {
        return;
      }

      persistenceMonitor.noteSnapshot(
        mapsSnap.metadata
      );

      if (
        mapsSnap.metadata.hasPendingWrites ||
        currentRoomCode !== roomCode
      ) {
        return;
      }

      latestMapsSnapshot = mapsSnap.docs;
      roomMapsLastDoc = mapsSnap.docs.length > 0
        ? mapsSnap.docs[mapsSnap.docs.length - 1]
        : null;
      roomMapsHasMore = mapsSnap.docs.length === COLLECTION_PAGE_SIZE;
      renderRoomMaps(latestMapsSnapshot);
    },
    function (error) {
      if (!isCurrent()) {
        return;
      }

      fail(error);
      text(E.roomMapsList, "Could not load saved maps: " + error.message);
      }
    )
  );
}

function renderRoomMaps(mapDocs) {
  if (!E.roomMapsList) {
    return;
  }

  const docs = Array.isArray(mapDocs) ? mapDocs : [];
  E.roomMapsList.innerHTML = "";

  if (docs.length === 0) {
    E.roomMapsList.textContent = "No saved maps in this room yet. Upload a new map as DM.";
    return;
  }

  docs.forEach(function (mapDoc) {
    const map = mapDoc.data();
    const mapId = mapDoc.id;

    const div = document.createElement("div");
    div.className = "row";

    const title = document.createElement("div");
    title.className = "row-title";
    title.textContent = map.name || "Unnamed Map";

    const url = document.createElement("div");
    url.className = "small";
    url.textContent = map.url || "";

    const openImageButton = document.createElement("button");
    openImageButton.textContent = "Open Image";
    openImageButton.addEventListener("click", function () {
      window.open(map.url, "_blank");
    });

    div.appendChild(title);
    div.appendChild(url);
    div.appendChild(openImageButton);

    if (currentIsDM) {
      const useButton = document.createElement("button");
      useButton.textContent = "Use Map";
      useButton.addEventListener("click", function () {
        useSavedMap(mapId);
      });

      const forgetButton = document.createElement("button");
      forgetButton.textContent = "Forget From List";
      forgetButton.addEventListener("click", function () {
        forgetSavedMap(mapId);
      });

      div.appendChild(useButton);
      div.appendChild(forgetButton);
    }

    E.roomMapsList.appendChild(div);
  });

  if (roomMapsHasMore) {
    const loadMoreButton = document.createElement("button");
    loadMoreButton.type = "button";
    loadMoreButton.textContent = roomMapsLoadingMore ? "Loading..." : "Load More Maps";
    loadMoreButton.disabled = roomMapsLoadingMore;
    loadMoreButton.addEventListener("click", loadMoreRoomMaps);
    E.roomMapsList.appendChild(loadMoreButton);
  }
}

async function loadMoreRoomMaps() {
  if (
    !currentRoomCode ||
    !roomMapsLastDoc ||
    !roomMapsHasMore ||
    roomMapsLoadingMore
  ) {
    return;
  }

  const roomCode = currentRoomCode;
  const cursor = roomMapsLastDoc;
  roomMapsLoadingMore = true;
  renderRoomMaps(latestMapsSnapshot || []);

  try {
    const nextPage = await getDocs(query(
      collection(db, "rooms", roomCode, "maps"),
      orderBy("createdAt", "desc"),
      startAfter(cursor),
      limit(COLLECTION_PAGE_SIZE)
    ));

    if (
      currentRoomCode !== roomCode ||
      roomMapsPaginationRoomCode !== roomCode
    ) {
      return;
    }

    const loadedMaps = latestMapsSnapshot || [];
    const knownMapIds = new Set(loadedMaps.map(function (mapDoc) {
      return mapDoc.id;
    }));
    const newMapDocs = nextPage.docs.filter(function (mapDoc) {
      return !knownMapIds.has(mapDoc.id);
    });

    latestMapsSnapshot = loadedMaps.concat(newMapDocs);

    if (nextPage.docs.length > 0) {
      roomMapsLastDoc = nextPage.docs[nextPage.docs.length - 1];
    }

    roomMapsHasMore = nextPage.docs.length === COLLECTION_PAGE_SIZE;
  } catch (error) {
    text(E.mapUploadStatus, "Could not load more saved maps: " + error.message);
  } finally {
    roomMapsLoadingMore = false;

    if (
      currentRoomCode === roomCode &&
      roomMapsPaginationRoomCode === roomCode
    ) {
      renderRoomMaps(latestMapsSnapshot || []);
    }
  }
}

async function saveMapToRoomLibrary(mapData) {
  if (!currentRoomCode || !currentIsDM) {
    alert("Only the DM can save maps.");
    return null;
  }

  const updatedAtMillis = Date.now();
  const mapRecord = {
    name: mapData.name || "Unnamed Map",
    url: mapData.url,
    publicId: mapData.publicId || null,
    deleteToken: mapData.deleteToken || null,
    deleteTokenCreatedAtMillis: mapData.deleteTokenCreatedAtMillis || null,
    ownerUid: currentRoomData?.dmUid || currentUser?.uid || "",
    ownerName: currentRoomData?.dmName || currentUser?.displayName || "Unnamed DM",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedAtMillis
  };
  const mapDocRef = await addDoc(collection(db, "rooms", currentRoomCode, "maps"), mapRecord);
  try {
    await syncAccountLibraryRecord({ assetType: "map", sourceRecordId: mapDocRef.id, record: mapRecord });
  } catch (error) {
    console.warn("Could not update the account library index:", error);
  }

  return mapDocRef.id;
}

async function setCurrentRoomMap(mapData) {
  if (!currentRoomCode || !currentIsDM) {
    alert("Only the DM can change maps.");
    return;
  }

  const roomRef = doc(db, "rooms", currentRoomCode);
  const currentMap = normalizeCurrentMapData(mapData);
  const viewFields = roomMapViewFields("single");

  await updateDoc(roomRef, {
    currentMap,
    ...viewFields,
    ...legacyCurrentMapFieldDeletions(),
    updatedAt: serverTimestamp()
  });
  currentRoomData = {...withoutLegacyCurrentMapFields(currentRoomData || {}, currentMap), ...viewFields};
  floorSystem?.showRoomMap();
  renderPuzzleBoard(currentRoomData);
  resetBattleMapView();
}

async function useSavedMap(mapId) {
  try {
    if (!currentRoomCode || !currentIsDM) {
      alert("Only the DM can change maps.");
      return;
    }

    const mapSnap = await getDoc(doc(db, "rooms", currentRoomCode, "maps", mapId));

    if (!mapSnap.exists()) {
      alert("Map not found.");
      return;
    }

    const map = mapSnap.data();

    const selectedMap = {
      id: mapId,
      name: map.name || "Unnamed Map",
      url: map.url,
      publicId: map.publicId || null,
      deleteToken: map.deleteToken || null,
      deleteTokenCreatedAtMillis: map.deleteTokenCreatedAtMillis || null,
      savedToLibrary: true
    };

    await setCurrentRoomMap(selectedMap);
    showSharedMap(selectedMap);

    text(E.mapUploadStatus, "Map switched.");
  } catch (error) {
    alert(error.message);
  }
}

async function forgetSavedMap(mapId) {
  try {
    if (!currentRoomCode || !currentIsDM) {
      alert("Only the DM can forget maps.");
      return;
    }

    const mapSnap = await getDoc(doc(db, "rooms", currentRoomCode, "maps", mapId));

    if (!mapSnap.exists()) {
      alert("Map not found.");
      return;
    }

    const mapData = mapSnap.data();
    const mapToForget = {
      id: mapId,
      name: mapData.name || "Unnamed Map",
      url: mapData.url,
      publicId: mapData.publicId || null,
      deleteToken: mapData.deleteToken || null,
      deleteTokenCreatedAtMillis: mapData.deleteTokenCreatedAtMillis || null,
      savedToLibrary: true
    };

    const floorReferences = await findSceneFloorMapReferences(mapToForget);
    const referenceWarning = floorReferences.length
      ? ` ${floorReferences.length} floor${floorReferences.length === 1 ? "" : "s"} still reference this image; those floors will keep working and the Cloudinary image will not be deleted.`
      : " The Cloudinary image will be deleted if no other room reference uses it.";
    if (!await requestAppConfirmation(`Forget this map from the room list?${referenceWarning}`, { title: "Forget saved map", confirmLabel: "Forget" })) {
      return;
    }

    await deleteDoc(doc(db, "rooms", currentRoomCode, "maps", mapId));
    try {
      await removeAccountLibraryRecord("map", mapId);
    } catch (error) {
      console.warn("Could not remove the stale account library entry:", error);
    }

    if (Array.isArray(latestMapsSnapshot)) {
      latestMapsSnapshot = latestMapsSnapshot.filter(function (mapDoc) {
        return mapDoc.id !== mapId;
      });
      renderRoomMaps(latestMapsSnapshot);
    }

    if (currentMapId === mapId) {
      await setCurrentRoomMap(null);

      currentRoomData = withoutLegacyCurrentMapFields(currentRoomData, null);

      showSharedMap(null);
    }

    const cleanupMessage = await deleteCloudinaryAssetIfUnreferenced(mapToForget, {
      ignoreSavedMapId: mapId,
      reason: "forget-saved-map"
    });

    text(E.mapUploadStatus, "Map forgotten. " + cleanupMessage);
  } catch (error) {
    alert(error.message);
  }
}


// =====================================================
// APP SECTION 11 — CURRENT MAP DISPLAY / QUICK UPDATE
// =====================================================

function showSharedMap(currentMap) {
  const map = currentMap && currentMap.url ? currentMap : null;

  if (!map) {
    currentMapId = null;
    displayedSharedMapUrl = null;

    text(E.currentMapNameText, "None");
    text(E.battleMapNameText, "None");

    if (E.roomMapPreviewImage) {
      E.roomMapPreviewImage.onload = null;
      E.roomMapPreviewImage.onerror = null;
      E.roomMapPreviewImage.removeAttribute("src");
      E.roomMapPreviewImage.style.display = "none";
    }

    text(
      E.noRoomMapPreviewText,
      currentIsDM
        ? "No shared map yet. Open Maps / Images to upload or choose one."
        : "The DM has not shared a map yet."
    );

    if (E.noRoomMapPreviewText) {
      E.noRoomMapPreviewText.style.display = "block";
    }

    E.battleMapImage.onload = null;
    E.battleMapImage.onerror = null;
    E.battleMapImage.removeAttribute("src");
    E.battleMapImage.style.display = "none";

    text(
      E.noBattleMapText,
      currentIsDM
        ? "No battle map loaded. Choose a map from Maps / Images to begin."
        : "The DM has not loaded a battle map yet."
    );
    E.noBattleMapText.style.display = "block";
    battleMapLighting?.setMap(null);
    mapDrawingSystem.syncContext();
    fogOfWarSystem?.syncContext();
    visionSystem?.syncContext();
    mapObjectSystem?.syncContext();

    return;
  }

  currentMapId = map.id || null;

  let mapLabel = map.name || "Current Battle Map";

  if (map.savedToLibrary !== true) {
    mapLabel += " (Current Only)";
  }

  text(E.currentMapNameText, mapLabel);
  text(E.battleMapNameText, mapLabel);

  if (
    displayedSharedMapUrl === map.url &&
    (!E.roomMapPreviewImage || E.roomMapPreviewImage.getAttribute("src")) &&
    E.battleMapImage.getAttribute("src")
  ) {
    battleMapLighting?.setMap(map);
    mapDrawingSystem.syncContext();
    fogOfWarSystem?.syncContext();
    visionSystem?.syncContext();
    mapObjectSystem?.syncContext();
    return;
  }

  displayedSharedMapUrl = map.url;

  const imageUrl = map.url;

  if (E.roomMapPreviewImage) {
    text(E.noRoomMapPreviewText, "Loading map preview...");

    if (E.noRoomMapPreviewText) {
      E.noRoomMapPreviewText.style.display = "block";
    }

    E.roomMapPreviewImage.style.display = "none";

    E.roomMapPreviewImage.onload = function () {
      if (E.noRoomMapPreviewText) {
        E.noRoomMapPreviewText.style.display = "none";
      }

      E.roomMapPreviewImage.style.display = "block";
    };

    E.roomMapPreviewImage.onerror = function () {
      E.roomMapPreviewImage.style.display = "none";
      text(E.noRoomMapPreviewText, "Map preview failed to load.");

      if (E.noRoomMapPreviewText) {
        E.noRoomMapPreviewText.style.display = "block";
      }
    };

    E.roomMapPreviewImage.src = imageUrl;
  }

  text(E.noBattleMapText, "Loading battle map...");
  E.noBattleMapText.style.display = "block";
  E.battleMapImage.style.display = "none";

  E.battleMapImage.onload = function () {
    E.noBattleMapText.style.display = "none";
    E.battleMapImage.style.display = "block";
    applyBattleZoom();
    mapDrawingSystem.syncContext();
    fogOfWarSystem?.syncContext();
    visionSystem?.syncContext();
    mapObjectSystem?.syncContext();
  };

  E.battleMapImage.onerror = function () {
    E.battleMapImage.style.display = "none";
    text(E.noBattleMapText, "Battle map failed to load.");
    E.noBattleMapText.style.display = "block";
  };

  E.battleMapImage.src = imageUrl;
  battleMapLighting?.setMap(map);
  mapDrawingSystem.syncContext();
  fogOfWarSystem?.syncContext();
  visionSystem?.syncContext();
  mapObjectSystem?.syncContext();
}

addOptionalEventListener(E.uploadRoomMapButton, "click", async function () {
  try {
    if (!currentRoomCode) {
      alert("Create or join a room first.");
      return;
    }

    if (!currentIsDM) {
      alert("Only the DM can upload the room map.");
      return;
    }

    const file = E.roomMapUploadInput.files[0];

    if (!file) {
      alert("Choose a map image first.");
      return;
    }

    text(E.mapUploadStatus, "Uploading map and saving it...");
    E.uploadRoomMapButton.disabled = true;

    const cloudinaryResult = await uploadMapToCloudinary(file);
    const cloudinaryAsset = getCloudinaryAssetMetadata(cloudinaryResult);

    const newMap = {
      name: getSafeMapName(file.name),
      url: cloudinaryResult.secure_url,
      publicId: cloudinaryAsset.publicId,
      deleteToken: cloudinaryAsset.deleteToken,
      deleteTokenCreatedAtMillis: cloudinaryAsset.deleteTokenCreatedAtMillis
    };

    const mapId = await saveMapToRoomLibrary(newMap);

    const savedMap = {
      id: mapId,
      name: newMap.name,
      url: newMap.url,
      publicId: newMap.publicId,
      deleteToken: newMap.deleteToken,
      deleteTokenCreatedAtMillis: newMap.deleteTokenCreatedAtMillis,
      savedToLibrary: true
    };

    await setCurrentRoomMap(savedMap);

    currentRoomData = withoutLegacyCurrentMapFields(currentRoomData, savedMap);

    showSharedMap(savedMap);

    text(E.mapUploadStatus, "Map uploaded, saved to this room, and shared.");
    E.roomMapUploadInput.value = "";
  } catch (error) {
    text(E.mapUploadStatus, "Upload failed.");
    alert(error.message);
  } finally {
    E.uploadRoomMapButton.disabled = false;
  }
});

addOptionalEventListener(E.removeRoomMapButton, "click", async function () {
  try {
    if (!currentRoomCode) return;

    if (!currentIsDM) {
      alert("Only the DM can remove the room map.");
      return;
    }

    const mapToRemove = buildMapFromRoomFields(currentRoomData || {});

    if (!mapToRemove || !mapToRemove.url) {
      alert("There is no current shared map to remove.");
      return;
    }

    if (!await requestAppConfirmation("Remove the current shared map? It will stay in Saved Maps if it was saved there.", { title: "Remove shared map", confirmLabel: "Remove" })) {
      return;
    }

    await setCurrentRoomMap(null);

    currentRoomData = withoutLegacyCurrentMapFields(currentRoomData, null);

    showSharedMap(null);

    const cleanupMessage = await deleteCloudinaryAssetIfUnreferenced(mapToRemove, {
      ignoreCurrentMap: true,
      reason: "remove-current-map"
    });

    text(E.mapUploadStatus, "Current map removed. " + cleanupMessage);
  } catch (error) {
    alert(error.message);
  }
});

addOptionalEventListener(E.saveCurrentMapButton, "click", async function () {
  try {
    if (!currentRoomCode || !currentIsDM) {
      alert("Only the DM can save the current map.");
      return;
    }

    const currentMap = buildMapFromRoomFields(currentRoomData || {});

    if (!currentMap || !currentMap.url) {
      alert("There is no current map to save.");
      return;
    }

    if (currentMap.id && currentMap.savedToLibrary === true) {
      alert("This current map is already saved in the room library.");
      return;
    }

    const mapId = await saveMapToRoomLibrary({
      name: currentMap.name || "Recovered Current Map",
      url: currentMap.url,
      publicId: currentMap.publicId || null,
      deleteToken: currentMap.deleteToken || null,
      deleteTokenCreatedAtMillis: currentMap.deleteTokenCreatedAtMillis || null
    });

    const savedMap = {
      id: mapId,
      name: currentMap.name || "Recovered Current Map",
      url: currentMap.url,
      publicId: currentMap.publicId || null,
      deleteToken: currentMap.deleteToken || null,
      deleteTokenCreatedAtMillis: currentMap.deleteTokenCreatedAtMillis || null,
      savedToLibrary: true
    };

    await setCurrentRoomMap(savedMap);

    currentRoomData = withoutLegacyCurrentMapFields(currentRoomData, savedMap);

    showSharedMap(savedMap);
    text(E.mapUploadStatus, "Current map saved to room library.");
  } catch (error) {
    alert(error.message);
  }
});

if (E.updateBattleMapButton) {
  E.updateBattleMapButton.addEventListener("click", async function () {
    let uploadedCurrentOnlyMap = null;

    try {
      if (!currentRoomCode) {
        alert("Create or join a room first.");
        return;
      }

      if (!currentIsDM) {
        alert("Only the DM can update the battle map.");
        return;
      }

      const file = E.battleMapUploadInput.files[0];

      if (!file) {
        alert("Choose the new battle map image first.");
        return;
      }

      text(E.battleMapUpdateStatus, "Uploading current-only battle map...");
      E.updateBattleMapButton.disabled = true;

      const previousMap = buildMapFromRoomFields(currentRoomData || {});

      const cloudinaryResult = await uploadMapToCloudinary(file);
      const cloudinaryAsset = getCloudinaryAssetMetadata(cloudinaryResult);

      const currentOnlyMap = {
        id: null,
        name: getSafeMapName(file.name),
        url: cloudinaryResult.secure_url,
        publicId: cloudinaryAsset.publicId,
        deleteToken: cloudinaryAsset.deleteToken,
        deleteTokenCreatedAtMillis: cloudinaryAsset.deleteTokenCreatedAtMillis,
        savedToLibrary: false
      };

      uploadedCurrentOnlyMap = currentOnlyMap;

      await setCurrentRoomMap(currentOnlyMap);

      currentRoomData = withoutLegacyCurrentMapFields(
        currentRoomData,
        currentOnlyMap
      );

      showSharedMap(currentOnlyMap);
      uploadedCurrentOnlyMap = null;

      let cleanupMessage = "";

      if (previousMap && !assetsMatch(previousMap, currentOnlyMap)) {
        cleanupMessage = await deleteCloudinaryAssetIfUnreferenced(previousMap, {
          reason: "replace-current-only-map"
        });
      }

      text(
        E.battleMapUpdateStatus,
        "Battle map updated for everyone. Not saved to Saved Maps." +
          (cleanupMessage ? " Previous image: " + cleanupMessage : "")
      );
      E.battleMapUploadInput.value = "";
    } catch (error) {
      if (uploadedCurrentOnlyMap) {
        await deleteCloudinaryAssetIfUnreferenced(uploadedCurrentOnlyMap, {
          reason: "failed-current-only-map-update"
        });
      }

      text(E.battleMapUpdateStatus, "Battle map update failed.");
      alert(error.message);
    } finally {
      E.updateBattleMapButton.disabled = false;
    }
  });
}

// =====================================================
// APP SECTION 12 — PUZZLE MAP / BATTLE MANAGER SYSTEM
// Split into 12A–12J for easier future edits
// =====================================================


// =====================================================
// APP SECTION 12A — BATTLE MANAGER DOM / SETUP
// =====================================================

E.battleManagerBar = $("battleManagerBar");
E.battleManagerInner = $("battleManagerInner");

E.puzzleMapControls = $("puzzleMapControls");
E.puzzleTileUploadInput = $("puzzleTileUploadInput");
E.addTileNorthButton = $("addTileNorthButton");
E.addTileSouthButton = $("addTileSouthButton");
E.addTileEastButton = $("addTileEastButton");
E.addTileWestButton = $("addTileWestButton");
E.centerPuzzleBoardButton = $("centerPuzzleBoardButton");
E.puzzleMapStatus = $("puzzleMapStatus");

E.tokenBuilderControls = $("tokenBuilderControls");
E.tokenLayer = $("tokenLayer");

E.battleMapSurface = $("battleMapSurface");
E.puzzleMapBoard = $("puzzleMapBoard");
E.puzzleMapEmptyText = $("puzzleMapEmptyText");

let activePuzzleDrag = null;

ensureBattleManagerPolishStyles();
syncBattleManagerVisibility();
ensurePuzzleDragListeners();
initializeBattleMapRuler();
initializeBattleMapTemplates();
initializeBattleMapVfx();


// =====================================================
// APP SECTION 12A.1 — GENERAL-PURPOSE MAP RULER
// Independent from spells, attacks, and persisted room data.
// =====================================================

function getBattleMapGridPixelSize() {
  const floorPixels = Number(
    floorSystem?.getState?.().floor?.grid?.pixelsPerSquare
  );
  const scaleInput = $("tokenMediumSizeInput");
  const inputValue = Number(
    scaleInput?.value
  );
  const directValue = Number(
    currentRoomData?.tokenMediumSize
  );
  const nestedValue = Number(
    currentRoomData?.tokenScale
      ?.mediumSize
  );
  const basePixels = [
    floorPixels,
    inputValue,
    directValue,
    nestedValue,
    64
  ].find((value) => (
    Number.isFinite(value) &&
    value > 0
  ));

  return basePixels * battleZoom;
}

function getActiveRulerTarget() {
  if (
    E.puzzleMapBoard &&
    !E.puzzleMapBoard.classList
      .contains("hidden")
  ) {
    return E.puzzleMapBoard;
  }

  if (
    E.battleMapImage &&
    E.battleMapImage.style.display !==
      "none" &&
    E.battleMapImage.getAttribute("src")
  ) {
    return E.battleMapImage;
  }

  return E.battleMapViewer ||
    E.battleMapSurface;
}

function getRulerFeetPerSquare() {
  return normalizeFeetPerSquare(
    floorSystem?.getState?.().floor?.grid?.feetPerSquare ??
      E.mapFeetPerSquareInput?.value
  );
}

function getRulerElevations() {
  return {
    startElevationFeet: normalizeElevation(
      E.rulerStartElevationInput?.value
    ),
    endElevationFeet: normalizeElevation(
      E.rulerEndElevationInput?.value
    )
  };
}

function refreshElevationMeasurements() {
  battleMapRuler?.refresh();
  if (battleMapTemplates) {
    battleMapTemplates.setOptions(
      getBattleMapTemplateOptions()
    );
  }
}

function updateBattleMapRulerUi(state) {
  updateBattleMapCompactHint();
  if (E.rulerToggleButton) {
    E.rulerToggleButton.textContent =
      state.enabled
        ? "Ruler: On"
        : "Ruler: Off";
    E.rulerToggleButton.setAttribute(
      "aria-pressed",
      String(state.enabled)
    );
  }

  if (!E.rulerStatus) return;

  if (!state.enabled) {
    text(
      E.rulerStatus,
      "Turn on the ruler, then drag across the map."
    );
    return;
  }

  if (!state.measurement) {
    text(
      E.rulerStatus,
      "Ruler ready — drag from one map location to another."
    );
    return;
  }

  text(
    E.rulerStatus,
    state.measurement.verticalFeet > 0
      ? `${state.label} true · ${
          formatMapDistance(
            state.measurement.horizontalFeet
          )
        } horizontal · ${
          formatMapDistance(
            state.measurement.verticalFeet
          )
        } vertical · ${
          formatMapSquares(
            state.measurement.squares
          )
        }`
      : `${state.label} · ${
          formatMapSquares(
            state.measurement.squares
          )
        }`
  );
}

function initializeBattleMapRuler() {
  if (
    battleMapRuler ||
    !E.battleMapSurface
  ) {
    return battleMapRuler;
  }

  battleMapRuler = createMapRuler({
    surface: E.battleMapSurface,
    getTargetElement:
      getActiveRulerTarget,
    getPixelsPerSquare:
      getBattleMapGridPixelSize,
    getFeetPerSquare:
      getRulerFeetPerSquare,
    getElevations:
      getRulerElevations,
    onStateChange:
      updateBattleMapRulerUi
  });
  battleMapRuler.connect();

  E.rulerToggleButton?.addEventListener(
    "click",
    function () {
      if (!battleMapRuler.getState().enabled) {
        battleMapTemplates?.setEnabled(false);
      }
      battleMapRuler.toggle();
    }
  );

  E.mapFeetPerSquareInput
    ?.addEventListener(
      "input",
      function () {
        battleMapRuler.refresh();
        battleMapTemplates?.refresh();
      }
    );

  E.mapFeetPerSquareInput
    ?.addEventListener(
      "change",
      function () {
        const feetPerSquare =
          getRulerFeetPerSquare();
        E.mapFeetPerSquareInput.value =
          String(feetPerSquare);
        battleMapRuler.refresh();
        battleMapTemplates?.refresh();
      }
    );

  [
    E.rulerStartElevationInput,
    E.rulerEndElevationInput
  ].forEach((input) => {
    input?.addEventListener(
      "input",
      refreshElevationMeasurements
    );
    input?.addEventListener(
      "change",
      function () {
        input.value = String(
          normalizeElevation(input.value)
        );
        refreshElevationMeasurements();
      }
    );
  });

  return battleMapRuler;
}


// =====================================================
// APP SECTION 12A.2 — REUSABLE AREA TEMPLATE PREVIEWS
// Generic 2D and 2.5D area placement.
// Spheres, cylinders, and cubes test token elevation.
// =====================================================

function getSelectedTemplateShape() {
  return normalizeTemplateShape(
    E.templateShapeSelect?.value
  );
}

function getBattleMapTemplateOptions() {
  const shape = getSelectedTemplateShape();
  const defaults = getDefaultTemplateOptions(shape);
  return {
    sizeFeet: normalizeTemplateDistance(
      E.templateSizeInput?.value,
      defaults.sizeFeet
    ),
    widthFeet: normalizeTemplateDistance(
      E.templateWidthInput?.value,
      defaults.widthFeet
    ),
    heightFeet: normalizeTemplateHeight(
      E.templateHeightInput?.value,
      defaults.heightFeet
    ),
    elevationFeet:
      activeSpellPreviewSession
        ? activeSpellPreviewSession.getState().previewTargetElevation
        : activeSpellTemplateInstruction &&
      activeSpellTemplateInstruction.targetType !== "point"
        ? activeSpellCastingCasterElevationFeet
        : getRulerElevations().endElevationFeet,
    directionalCube:activeSpellTemplateInstruction?.directionalCube===true,
    angleDegrees: defaults.angleDegrees
  };
}

function syncBattleMapTemplateControls(
  shape = getSelectedTemplateShape(),
  { resetValues = false } = {}
) {
  const normalizedShape = normalizeTemplateShape(shape);
  const defaults = getDefaultTemplateOptions(
    normalizedShape
  );
  const sizeLabels = {
    circle: "Radius",
    sphere: "Radius",
    cylinder: "Radius",
    cone: "Length",
    line: "Length",
    square: "Side",
    cube: "Side"
  };

  if (E.templateShapeSelect) {
    E.templateShapeSelect.value = normalizedShape;
  }
  text(
    E.templateSizeLabelText,
    sizeLabels[normalizedShape]
  );
  E.templateWidthControl?.classList.toggle(
    "hidden",
    normalizedShape !== "line"
  );
  E.templateHeightControl?.classList.toggle(
    "hidden",
    normalizedShape !== "cylinder"
  );

  if (resetValues) {
    if (E.templateSizeInput) {
      E.templateSizeInput.value = String(
        defaults.sizeFeet
      );
    }
    if (E.templateWidthInput) {
      E.templateWidthInput.value = String(
        defaults.widthFeet
      );
    }
    if (E.templateHeightInput) {
      E.templateHeightInput.value = String(
        defaults.heightFeet
      );
    }
  }
}

function collectBattleMapTokenFootprints() {
  const overlay =
    battleMapTemplates?.getOverlayElement();
  const overlayRect =
    overlay?.getBoundingClientRect();
  const objectOnly = activeSpellTemplateInstruction?.sourceTargetType === "object";
  const tokenElements = objectOnly ? Array.from(E.battleMapSurface?.querySelectorAll(".hg-map-object[data-object-id]") || []) : Array.from(
    E.tokenLayer?.querySelectorAll(
      ".hg-token[data-token-id]"
    ) || []
  );

  if (
    !overlayRect ||
    overlayRect.width <= 0 ||
    overlayRect.height <= 0
  ) {
    return [];
  }

  return tokenElements.map((element) => {
    const rect = element.getBoundingClientRect();
    const object = objectOnly ? mapObjectSystem?.getObjects?.().find((record) => record.id === element.dataset.objectId) : null;
    return {
      element,
      footprint: {
        id: objectOnly ? `object:${element.dataset.objectId}` : element.dataset.tokenId,
        name:
          object?.name || element.dataset.tokenName ||
          element.title ||
          "Token",
        type:
          (objectOnly ? "object" : element.dataset.tokenType) ||
          "token",
        elevation: normalizeElevation(
          objectOnly ? floorSystem?.getState?.().floor?.baseElevation || 0 : element.dataset.tokenElevation
        ),
        left: rect.left - overlayRect.left,
        top: rect.top - overlayRect.top,
        width: rect.width,
        height: rect.height
      }
    };
  });
}

function updateAffectedTokenHighlights(geometry) {
  geometry = prepareSpellTemplateGeometry(geometry, activeSpellTemplateInstruction);
  const tokenEntries =
    collectBattleMapTokenFootprints();
  let affectedTokens = geometry && !activeSpellTemplateInstruction?.placementOnly && !activeSpellTemplateInstruction?.repeatAttackPlacement
    ? findAffectedTokens(
        geometry,
        tokenEntries.map((entry) => (
          entry.footprint
        ))
      )
    : [];
  if(geometry && activeSpellTemplateInstruction?.singleTarget && ["creature","object"].includes(activeSpellTemplateInstruction.sourceTargetType)) affectedTokens=findSingleTargetAtPoint(geometry.anchor,tokenEntries.map(e=>e.footprint));
  const castingState = activeSpellCastingSession?.getState();
  if (castingState?.spell?.excludeCaster||getSpellOutcomeSupport(castingState?.spell||{}).selfOnly) {
    const roomTokens=tokenSystem?.getRoomTokens?.()||[];
    const source=roomTokens.find(token=>token.id===castingState.casterToken?.id)||castingState.casterToken;
    affectedTokens=affectedTokens.filter(token=>getSpellOutcomeSupport(castingState.spell).selfOnly?spellTargetIsCaster(roomTokens.find(row=>row.id===token.id)||token,source):!spellTargetIsCaster(roomTokens.find(row=>row.id===token.id)||token,source));
  }
  const affectedIds = new Set(
    affectedTokens.map((token) => token.id)
  );

  Array.from(E.battleMapSurface?.querySelectorAll(".hg-token[data-token-id], .hg-map-object[data-object-id]") || []).forEach((element) => {
    const id = element.dataset.tokenId || `object:${element.dataset.objectId}`;
    const affected = affectedIds.has(id);
    element.classList.toggle(
      "hg-token-template-affected",
      affected
    );
    if (affected) {
      element.dataset.templateAffected = "true";
    } else {
      delete element.dataset.templateAffected;
    }
  });

  return affectedTokens;
}

function formatAffectedTokenStatus(affectedTokens) {
  if (!affectedTokens.length) {
    return "Affected tokens: none.";
  }

  const visibleNames = affectedTokens
    .slice(0, 4)
    .map((token) => token.name);
  const remaining =
    affectedTokens.length - visibleNames.length;
  return `Affected tokens (${affectedTokens.length}): ${
    visibleNames.join(", ")
  }${
    remaining > 0
      ? `, +${remaining} more`
      : ""
  }.`;
}

function findRenderedCharacterToken(
  characterId
) {
  const id = String(characterId || "").trim();

  if (!id) return null;

  return Array.from(
    E.tokenLayer?.querySelectorAll(
      ".hg-token[data-token-id]"
    ) || []
  ).find((element) => (
    String(
      element.dataset.linkedCharacterId || ""
    ).trim() === id
  )) || null;
}

function getCastingCasterPoint(
  tokenElement
) {
  const overlay =
    battleMapTemplates?.getOverlayElement();
  const overlayRect =
    overlay?.getBoundingClientRect();
  const tokenRect =
    tokenElement?.getBoundingClientRect();

  if (
    !overlayRect ||
    !tokenRect ||
    overlayRect.width <= 0 ||
    overlayRect.height <= 0
  ) {
    return null;
  }

  const x = Math.max(
    0,
    Math.min(
      overlayRect.width,
      tokenRect.left -
        overlayRect.left +
        tokenRect.width / 2
    )
  );
  const y = Math.max(
    0,
    Math.min(
      overlayRect.height,
      tokenRect.top -
        overlayRect.top +
        tokenRect.height / 2
    )
  );

  return {
    x,
    y,
    xRatio: x / overlayRect.width,
    yRatio: y / overlayRect.height
  };
}

function encodeSpellSlotOption(option) {
  return [
    String(option.kind || "normal"),
    String(Number(option.level) || 0),
    encodeURIComponent(
      String(option.sourceId || "")
    ),
    encodeURIComponent(
      String(option.castingSourceId || "")
    )
  ].join("|");
}

function decodeSpellSlotOption(value) {
  const [kind, level, sourceId, castingSourceId] =
    String(value || "").split("|");
  return {
    kind: kind || "normal",
    level: Number(level) || 0,
    sourceId: decodeURIComponent(
      sourceId || ""
    ),
    castingSourceId: decodeURIComponent(
      castingSourceId || ""
    )
  };
}

function formatCastResolution(resolution, { preview = false } = {}) {
  if (!resolution) return "";

  const parts = [];

  if (resolution.save) {
    parts.push(
      `${String(
        resolution.save.ability || ""
      ).toUpperCase()} save${
        resolution.save.dc !== null
          ? ` DC ${resolution.save.dc}`
          : ""
      }${
        resolution.save.success
          ? `; ${resolution.save.success} on success`
          : ""
      }`
    );
  }

  if (resolution.attack) {
    parts.push(
      `${resolution.attack.type || "Spell"} attack${
        resolution.attack.bonus !== null
          ? ` ${
              resolution.attack.bonus >= 0
                ? "+"
                : ""
            }${resolution.attack.bonus}`
          : ""
      }`
    );
  }

  if(resolution.hitPointPool)parts.push('Hit-point pool: '+resolution.hitPointPool.formula+'; applies '+resolution.hitPointPool.conditionId+' to eligible creatures in HP order, not damage.');
  if (resolution.damage.length) {
    parts.push(
      `Damage: ${resolution.damage.join(" + ")}`
    );
  }

  if(resolution.damageTypeChoices)for(const row of resolution.damageTypeChoices.components)parts.push(row.label+': '+(resolution.declaredDamageChoices?.[row.index]||'choose '+row.types.join(' or ')+' before casting'));
  if(resolution.extraDamageChoice)parts.push("Extra slot damage: "+resolution.extraDamageChoice.formula+"; choose "+resolution.extraDamageChoice.choices.join(" or ")+" in Spell results");
  if (resolution.projectileProfile) {
    parts.push(resolution.projectiles.map((entry) => `${entry.label} ${entry.index + 1} → ${entry.targetName}: ${entry.damage}`).join("; ") || `${resolution.projectileProfile.count} projectiles, ${resolution.projectileProfile.damage} each`);
    if (resolution.projectileProfile.separateAttacks) parts.push("Roll a separate attack for each projectile");
  }

  if (resolution.healing?.length) {
    parts.push(
      resolution.healingPool?`Healing pool: ${resolution.healing.join(" + ")} total; distribute in Spell results`:`Healing: ${resolution.healing.join(" + ")}`
    );
  }

  if (resolution.concentration) {
    parts.push(
      resolution.concentrationReplaced
        ? `Concentration on ${resolution.concentrationReplaced} ended; new concentration started`
        : "Concentration started"
    );
  }

  if (resolution.followupSave) parts.push(`${resolution.followupSave.ability.toUpperCase()} save${resolution.followupSave.dc === null ? "" : ` DC ${resolution.followupSave.dc}`} ${resolution.followupSave.timing}`);
  if (resolution.temporaryHp) parts.push(`Temporary HP: ${resolution.temporaryHp} (does not stack)`);
  if (resolution.temporaryHpRetaliation) parts.push(`On a melee hit while this pool remains: ${resolution.temporaryHpRetaliation.amount} ${resolution.temporaryHpRetaliation.damageType} retaliation; no immediate damage from casting.`);
  if(resolution.mobility?.kind==='jump-distance')parts.push(`Jump distances ×${resolution.mobility.multiplier} for one minute; ordinary speed and movement still apply.`);
  if (resolution.resolutionNotes) parts.push(resolution.resolutionNotes);
  if (resolution.castingSourceName) parts.push(`Source: ${resolution.castingSourceName}`);
  if (resolution.slotLevel > 0) parts.push(`Cast level ${resolution.slotLevel}`);
  parts.push("Manual: resolve rolls, saves, damage/healing, defenses, and continuing spell text with the DM.");
  if (resolution.ritual) parts.push("Ritual cast; no spell slot spent");

  return parts.length
    ? parts.join(" · ")
    : preview
      ? "Ready to cast; no automatic roll or damage is configured."
      : "Cast confirmed. Resolve any remaining spell text at the table.";
}

function getSpellMapMetrics(){const r=battleMapTemplates?.getOverlayElement()?.getBoundingClientRect();return r?{width:r.width,height:r.height,pixelsPerSquare:getBattleMapGridPixelSize(),feetPerSquare:getRulerFeetPerSquare(),tokenPixels:Number(currentRoomData?.tokenMediumSize || currentRoomData?.tokenScale?.mediumSize)||64}:null;}

function collectSpellProjectileCandidates(sessionState,repeatPlacement={}) {
  const caster = E.tokenLayer?.querySelector(`.hg-token[data-token-id="${CSS.escape(String(sessionState.casterToken?.id || ""))}"]`);
  const origin = getCastingCasterPoint(caster);
  const selectionRange=getCreatureSelectionRangeFeet(sessionState.instruction),linked=getSpellOutcomeSupport(sessionState.spell).linkedTargets;
  if (!origin||selectionRange===null) return [];
  const repeat=getSpellOutcomeSupport(sessionState.spell).repeatAttack;
  if(repeat){const all=tokenSystem?.getRoomTokens?.()||[],source=all.find(token=>token.id===sessionState.casterToken?.id)||sessionState.casterToken,visible=new Set(collectBattleMapTokenFootprints().filter(({element,footprint})=>{const style=getComputedStyle(element);return style.display!=='none'&&style.visibility!=='hidden'&&Number(style.opacity)!==0&&element.getClientRects().length&&footprint.width>0&&footprint.height>0;}).map(({footprint})=>footprint.id));return repeatAttackPlacementCandidates(repeat,{placement:repeatPlacement.point||sessionState.target?.repeatAttackPoint,metrics:repeatPlacement.metrics||getSpellMapMetrics(),tokens:all.filter(token=>visible.has(token.id)).map(token=>({...token,elevation:Number(token.elevation??0)})),sceneId:String(source?.sceneId||''),floorId:String(source?.floorId||'')});}
  return collectBattleMapTokenFootprints().filter(({element, footprint}) => {
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0 || !element.getClientRects().length || footprint.width <= 0 || footprint.height <= 0) return false;
    const horizontal = Math.hypot(footprint.left + footprint.width / 2 - origin.x, footprint.top + footprint.height / 2 - origin.y) / getBattleMapGridPixelSize() * getRulerFeetPerSquare();
    if(linked&&(element.dataset.tokenVisibility==='dm'||element.dataset.tokenType==='object'))return false;
    return Math.hypot(horizontal, footprint.elevation - normalizeElevation(caster.dataset.tokenElevation)) <= selectionRange+(linked?.secondaryRangeFeet||0)+0.001;
  }).map(({footprint}) => {const center={x:footprint.left+footprint.width/2,y:footprint.top+footprint.height/2},factor=getRulerFeetPerSquare()/getBattleMapGridPixelSize(),token=tokenSystem?.getRoomTokens?.().find(row=>row.id===footprint.id)||{};return {...footprint,center,...(linked?{linkedActorKey:conditionActorKey(token)||'token:'+footprint.id,linkedPointFeet:{x:center.x*factor,y:center.y*factor,elevation:footprint.elevation},distanceFromCasterFeet:Math.hypot((center.x-origin.x)*factor,(center.y-origin.y)*factor,footprint.elevation-normalizeElevation(caster.dataset.tokenElevation))}:{})};});
}

function renderSpellProjectileTargets(sessionState, preview) {
  const container = document.getElementById("spellProjectileTargets");
  if (!container) return;
  container.classList.toggle("hidden", !(preview?.projectileProfile||preview?.targetSelection||preview?.damageTypeChoices||sessionState.outlineProfile));
  if (!preview?.projectileProfile&&!preview?.targetSelection&&!preview?.damageTypeChoices&&!sessionState.outlineProfile) { container.replaceChildren(); delete container.dataset.signature; return; }
  const candidates = sessionState.target?.availableTokens || [];
  const signature = JSON.stringify([preview.projectiles,preview.targetSelection,preview.damageTypeChoices,preview.declaredDamageChoices,sessionState.outlineColor,sessionState.outlineProfile,candidates, sessionState.phase]);
  if (container.dataset.signature === signature) return;
  container.dataset.signature = signature;
  container.replaceChildren();
  if(sessionState.outlineProfile){
    const label=document.createElement('label'),select=document.createElement('select');label.append(document.createTextNode('Outline color '));select.dataset.spellOutlineColor='';select.add(new Option('Choose outline color',''));for(const color of sessionState.outlineProfile.colors)select.add(new Option(color,color));select.value=sessionState.outlineColor||'';select.disabled=['confirming','confirmed'].includes(sessionState.phase);select.addEventListener('change',()=>{const focused=document.activeElement===select;activeSpellCastingSession?.setOutlineColor(select.value);renderSpellCastingPanel();if(focused)container.querySelector('[data-spell-outline-color]')?.focus({preventScroll:true});});label.append(select);container.append(label);const note=document.createElement('p');note.textContent='Place the original twenty-foot cube. Creatures present make one Dexterity save; objects do not save. The DM records all original objects and ten-foot dim-light sources, then restores this cast’s lighting when its minute or concentration ends. Later entrants are not added.';container.append(note);
  }
  for(const row of preview.damageTypeChoices?.components||[]){
    const label=document.createElement('label'),select=document.createElement('select');label.append(document.createTextNode(row.label+' '));select.dataset.spellDamageChoice=String(row.index);select.add(new Option('Choose damage type',''));for(const type of row.types)select.add(new Option(type,type));select.value=preview.declaredDamageChoices?.[row.index]||'';select.disabled=['confirming','confirmed'].includes(sessionState.phase);select.addEventListener('change',()=>{activeSpellCastingSession?.setDamageChoice(row.index,select.value);renderSpellCastingPanel();});label.append(select);container.append(label);
  }
  if(preview.targetSelection?.mode==='repeat-attack'){
    const selection=preview.targetSelection,chosen=selection.ids[0]||'',label=document.createElement('label'),select=document.createElement('select');label.style.gridColumn='1 / -1';label.append(document.createTextNode('First attack '));select.dataset.spellRepeatInitialTarget='';select.add(new Option('No initial attack — place the weapon only',''));if(chosen&&!candidates.some(token=>token.id===chosen))select.add(new Option('Target moved out of reach — choose again',chosen));for(const token of candidates)select.add(new Option(token.name+(token.repeatAttackElevationReview?' · DM checks vertical reach':''),token.id));select.value=chosen;select.disabled=['confirming','confirmed'].includes(sessionState.phase);select.addEventListener('change',()=>{const focused=document.activeElement===select;activeSpellCastingSession?.setCreatureTargets(select.value?[select.value]:[]);battleMapTemplates?.refresh();renderSpellCastingPanel();if(focused)container.querySelector('[data-spell-repeat-initial-target]')?.focus({preventScroll:true});});label.append(select);const note=document.createElement('p');note.textContent=selection.reason||'The weapon can attack one creature within '+selection.reachFeet+' feet. Leaving this empty still creates the weapon.';container.append(label,note);return;
  }
  if(preview.targetSelection?.mode==='linked'){
    const selection=preview.targetSelection,locked=['confirming','confirmed'].includes(sessionState.phase),label=document.createElement('label'),select=document.createElement('select');label.append(document.createTextNode('Primary target '));select.dataset.spellLinkedPrimary='';select.add(new Option('Choose the first creature',''));
    for(const token of candidates){const row=selection.options.find(row=>row.id===token.id),option=new Option(token.name,token.id);option.disabled=!row?.primaryEligible;select.add(option);}select.value=selection.primaryTokenId;select.disabled=locked;select.addEventListener('change',()=>{activeSpellCastingSession?.setLinkedPrimaryTarget(select.value);battleMapTemplates?.refresh();renderSpellCastingPanel();});label.append(select);container.append(label);
    const note=document.createElement('p');note.textContent=(selection.allPairsWithinRange?'Choose up to '+selection.max+' creatures. Every creature must be within '+selection.primaryRangeFeet+' feet of the caster and '+selection.secondaryRangeFeet+' feet of every other chosen creature. ':'Primary: within '+selection.primaryRangeFeet+' feet. Choose up to '+(selection.max-1)+' other creatures within '+selection.secondaryRangeFeet+' feet of it. '+(selection.allTargetsWithinRange?'Every target must also be within '+selection.primaryRangeFeet+' feet of the caster. ':''))+(selection.reason||selection.ids.length+' selected.');container.append(note);
    for(const token of candidates){const row=selection.options.find(row=>row.id===token.id),label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.dataset.spellCreatureTarget=token.id;input.checked=selection.ids.includes(token.id);const duplicate=row?.duplicate===true;if(duplicate)input.title='Another token for this character is already selected.';input.disabled=locked||token.id===selection.primaryTokenId||(!row?.secondaryEligible||duplicate)&&!input.checked;input.addEventListener('change',()=>{activeSpellCastingSession?.setCreatureTargets([...container.querySelectorAll('[data-spell-creature-target]:checked')].map(input=>input.dataset.spellCreatureTarget));battleMapTemplates?.refresh();renderSpellCastingPanel();});label.append(input,document.createTextNode(' '+token.name+(token.id===selection.primaryTokenId?' (primary)':row?.distanceFeet!=null?' · '+Number(row.distanceFeet.toFixed(1))+' ft from primary':'')));container.append(label);}return;
  }
  if(preview.targetSelection){const note=document.createElement('p');note.textContent='Choose up to '+preview.targetSelection.max+' creatures in range ('+preview.targetSelection.ids.length+' selected).';container.append(note);for(const token of candidates){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.dataset.spellCreatureTarget=token.id;input.checked=preview.targetSelection.ids.includes(token.id);input.disabled=['confirming','confirmed'].includes(sessionState.phase);input.addEventListener('change',()=>{activeSpellCastingSession?.setCreatureTargets([...container.querySelectorAll('input:checked')].map(e=>e.dataset.spellCreatureTarget));battleMapTemplates?.refresh();renderSpellCastingPanel();});label.append(input,document.createTextNode(' '+token.name));container.append(label);}return;}
  if(!preview.projectileProfile)return;
  const note = document.createElement("p");
  note.textContent = `Assign ${preview.projectileProfile.count} ${preview.projectileProfile.label.toLowerCase()}${preview.projectileProfile.count === 1 ? "" : "s"}. Multiple projectiles may hit the same creature.`;
  container.append(note);
  for (const projectile of preview.projectiles) {
    const label = document.createElement("label");
    label.textContent = `${projectile.label} ${projectile.index + 1} · ${projectile.damage} `;
    const select = document.createElement("select");
    select.dataset.projectileIndex = String(projectile.index);
    select.disabled = ["confirming", "confirmed"].includes(sessionState.phase);
    if (!candidates.some((token) => token.id === projectile.targetId)) select.add(new Option(projectile.targetId ? "Target unavailable — choose again" : "Lock a creature on the map first", projectile.targetId));
    for (const token of candidates) select.add(new Option(token.name, token.id));
    select.value = projectile.targetId;
    select.addEventListener("change", () => {
      activeSpellCastingSession?.setProjectileTargets(Array.from(container.querySelectorAll("select"), (input) => input.value));
      battleMapTemplates?.refresh();
      renderSpellCastingPanel();
    });
    label.append(select); container.append(label);
  }
}

function renderSpellCastingPanel() {
  if (!E.spellCastingPanel) return;

  const sessionState =
    activeSpellCastingSession?.getState();
  const visible = Boolean(
    sessionState &&
    sessionState.phase !== "idle" &&
    sessionState.phase !== "cancelled"
  );

  E.spellCastingPanel.classList.toggle(
    "hidden",
    !visible
  );

  if (!visible) return;
  if(E.spellCastingAimToggle){const aiming=E.spellCastingPanel.classList.contains('is-aiming');E.spellCastingAimToggle.textContent=aiming?'Show casting controls':'Choose targets on map';E.spellCastingAimToggle.setAttribute('aria-expanded',String(!aiming));}
  const behavior=getSpellOutcomeSupport(sessionState.spell),guided=behavior.errors.length===0&&!behavior.supported&&behavior.presets.length===1&&behavior.presets[0]==='manual';
  const guidedReady=(!guided||activeMappedGuidedDeclarationControls?.ready()!==false)&&(!behavior.command||activeCommandCastingControls?.ready()===true);
  activeMappedGuidedDeclarationControls?.setDisabled(['confirming','confirmed'].includes(sessionState.phase));
  activeCommandCastingControls?.setDisabled(['confirming','confirmed'].includes(sessionState.phase));
  if(E.spellCastingIntentLabel){E.spellCastingIntentLabel.hidden=!guided;const publicIntent=isPublicGuidedSpellContext({sourceToken:sessionState.casterToken,targets:(sessionState.target?.affectedTokens||[]).map(token=>(tokenSystem?.getRoomTokens?.()||[]).find(row=>row.id===token.id)).filter(Boolean)});text(E.spellCastingIntentLabel.querySelector('span'),publicIntent?'Intended effect, shared with the room (optional)':'DM note for this private cast (not recorded)');}
  if(E.spellCastingIntentInput)E.spellCastingIntentInput.disabled=['confirming','confirmed'].includes(sessionState.phase);

  text(
    E.spellCastingTitle,
    sessionState.spell?.name ||
      "Spell targeting"
  );
  text(
    E.spellCastingCaster,
    `${sessionState.characterName} · ${
      sessionState.casterToken?.name ||
      "linked token"
    } · ${formatElevation(
      sessionState.casterToken?.elevation
    )}`
  );

  if (E.spellCastingSlotSelect) {
    const slotSignature =
      sessionState.slotOptions
        .map((option) => (
          `${encodeSpellSlotOption(option)}:${option.remaining}:${option.label}`
        ))
        .join(";") + JSON.stringify(sessionState.sourceFeedback || []);

    if (
      E.spellCastingSlotSelect
        .dataset.slotSignature !==
      slotSignature
    ) {
      const previousValue =
        E.spellCastingSlotSelect.value;
      E.spellCastingSlotSelect.replaceChildren(
        ...sessionState.slotOptions.map(
          (option) => {
            const element =
              document.createElement(
                "option"
              );
            element.value =
              encodeSpellSlotOption(
                option
              );
            element.textContent =
              option.label;
            return element;
          }
        )
      );
      for (const source of sessionState.sourceFeedback || []) {
        const option = document.createElement("option");
        option.disabled = true;
        option.textContent = `${source.sourceName}: ${source.reason}`;
        E.spellCastingSlotSelect.append(option);
      }
      E.spellCastingSlotSelect
        .dataset.slotSignature =
          slotSignature;

      if (
        Array.from(
          E.spellCastingSlotSelect.options
        ).some((option) => (
          option.value === previousValue
        ))
      ) {
        E.spellCastingSlotSelect.value =
          previousValue;
      }
    }
  }

  const durationLine=document.getElementById('spellCastingDuration');
  activeMappedGuidedDeclarationControls?.setSlotLevel?.(decodeSpellSlotOption(E.spellCastingSlotSelect?.value)?.level??sessionState.spell.level);
  const environmentBounds=activeMappedGuidedDeclarationControls?.environmentBounds?.();
  if(!['confirming','confirmed'].includes(sessionState.phase)&&environmentBounds?.shape==='sphere'&&activeSpellTemplateInstruction?.templateShape==='sphere'&&battleMapTemplates&&battleMapTemplates.getState().options.sizeFeet!==environmentBounds.sizeFeet){
    if(E.templateSizeInput)E.templateSizeInput.value=String(environmentBounds.sizeFeet);
    if(E.templateWidthInput)E.templateWidthInput.value=String(environmentBounds.sizeFeet*2);
    battleMapTemplates.setOptions({sizeFeet:environmentBounds.sizeFeet,widthFeet:environmentBounds.sizeFeet*2});
    return renderSpellCastingPanel();
  }
  if(durationLine){try{const duration=activeMappedGuidedDeclarationControls?.duration()||getPresetSpellDuration(sessionState.spell,decodeSpellSlotOption(E.spellCastingSlotSelect?.value)?.level??sessionState.spell.level);durationLine.textContent=duration.label+(duration.concentration?' · Concentration required':' · No concentration required');}catch(error){durationLine.textContent=error.message;}}
  const castPreview = sessionState.resolution || activeSpellCastingSession?.preview?.(decodeSpellSlotOption(E.spellCastingSlotSelect?.value));
  renderSpellProjectileTargets(sessionState, castPreview);
  const affectedTokens =
    (castPreview?.projectileProfile||castPreview?.targetSelection) ? castPreview.affectedTokens : sessionState.target?.affectedTokens || [];
  text(
    E.spellCastingAffected,
    formatAffectedTokenStatus(
      affectedTokens
    )
  );

  if (sessionState.phase === "confirmed") {
    text(
      E.spellCastingInstructions,
      "Cast confirmed. The selected resource has been saved."
    );
  } else if (
    sessionState.phase === "confirming"
  ) {
    text(
      E.spellCastingInstructions,
      "Saving the confirmed cast…"
    );
  } else if (castPreview?.targetSelection?.mode==='linked'&&castPreview.targetSelection.reason) {
    text(E.spellCastingInstructions,castPreview.targetSelection.reason);
  } else if (sessionState.target?.validTarget === false) {
    text(E.spellCastingInstructions, sessionState.target.invalidReason);
  } else if (
    sessionState.phase === "target-selected"
  ) {
    text(
      E.spellCastingInstructions,
      castPreview?.projectileProfile ? "Targets allocated. Review each projectile and slot, then confirm the cast." : `${sessionState.instruction.manualResolution || ""} Target locked${
        Number.isFinite(
          sessionState.target?.distanceFeet
        )
          ? ` at ${formatMapDistance(
              sessionState.target.distanceFeet
            )} true distance`
          : ""
      }. Review the affected tokens and slot, then confirm the cast.`
    );
  } else if (
    sessionState.target &&
    sessionState.target.validRange === false
  ) {
    text(
      E.spellCastingInstructions,
      `Target is out of range (${formatMapDistance(
        sessionState.target.distanceFeet || 0
      )} true / ${sessionState.instruction.rangeFeet} ft). Clear the template or change the target elevation and choose a closer point.`
    );
  } else {
    text(
      E.spellCastingInstructions,
      sessionState.instruction.targetType === "point"
        ? `Choose a point within ${sessionState.instruction.rangeFeet} ft of the caster, then click to lock it.`
        : "Aim from the linked character token, then click to lock the direction."
    );
  }

  if (E.confirmSpellCastButton) {
    if(!guidedReady&&!['confirming','confirmed'].includes(sessionState.phase))text(E.spellCastingInstructions,behavior.command?activeCommandCastingControls?.reason():activeMappedGuidedDeclarationControls.reason());
    E.confirmSpellCastButton.disabled =
      !sessionState.canConfirm || !guidedReady || castPreview?.targetSelection?.valid===false || castPreview?.projectiles?.some((entry) => !entry.valid) ||
      sessionState.phase === "confirming";
    E.confirmSpellCastButton.textContent =
      sessionState.phase === "confirmed"
        ? "Cast Confirmed"
        : sessionState.phase === "confirming"
          ? "Confirming…"
          : "Confirm Cast";
  }

  if (E.cancelSpellCastButton) {
    E.cancelSpellCastButton.textContent =
      sessionState.phase === "confirmed"
        ? "Close Cast Panel"
        : "Cancel Targeting";
  }

  text(
    E.spellCastingResolution,
    sessionState.confirmationError ||
      (sessionState.resolution
        ? formatCastResolution(sessionState.resolution)
        : (() => {
            const preview = activeSpellCastingSession?.preview?.(
              decodeSpellSlotOption(E.spellCastingSlotSelect?.value)
            );
            const summary = formatCastResolution(preview, { preview: true });
            return summary ? `Preview: ${summary}` : "";
          })())
  );
  if(sessionState.phase==="confirmed" && currentRoomCode && E.spellCastingResolution) {
    const needsResults=(activeSpellOutcomeRequestId || sessionState.resolution?.damage?.length || sessionState.resolution?.healing?.length || getSpellOutcomeSupport(sessionState.spell).supported);
    if(needsResults) E.spellCastingResolution.textContent += activeSpellOutcomeRequestId ? " Results are queued below for the DM." : " Apply this spell's results using the existing game controls.";
  }
}

function syncActiveSpellCastingTarget(
  templateState,
  affectedTokens
) {
  const sessionState =
    activeSpellCastingSession?.getState();

  if (
    !sessionState ||
    [
      "idle",
      "cancelled",
      "confirmed",
      "confirming"
    ].includes(sessionState.phase)
  ) {
    renderSpellCastingPanel();
    return;
  }

  const geometry = templateState.enabled ? prepareSpellTemplateGeometry(templateState.geometry, sessionState.instruction) : null;
  const repeatProfile=getSpellOutcomeSupport(sessionState.spell).repeatAttack;
  const casterElement = E.tokenLayer?.querySelector(`.hg-token[data-token-id="${CSS.escape(String(sessionState.casterToken?.id || ""))}"]`);
  const currentCasterPoint = getCastingCasterPoint(casterElement);
  if (currentCasterPoint) activeSpellCastingCasterPoint = currentCasterPoint;
  if (casterElement) activeSpellCastingCasterElevationFeet = normalizeElevation(casterElement.dataset.tokenElevation);
  let distanceFeet = null;
  let horizontalFeet = null;
  let verticalFeet = null;
  let validRange = Boolean(currentCasterPoint);
  const placementOccupied = sessionState.instruction.placementOnly && geometry && collectBattleMapTokenFootprints().some(({footprint: f}) =>
    f.width > 0 && f.height > 0 && geometry.anchor.x >= f.left && geometry.anchor.x < f.left + f.width && geometry.anchor.y >= f.top && geometry.anchor.y < f.top + f.height);
  const validTarget = placementOccupied ? false : sessionState.instruction.singleTarget && ["creature", "object"].includes(sessionState.instruction.sourceTargetType) ? affectedTokens.length === 1 : true;
  const targetElevationFeet = sessionState.instruction.singleTarget && affectedTokens.length === 1
    ? normalizeElevation(affectedTokens[0].elevation ?? affectedTokens[0].elevationFeet)
    : sessionState.instruction.targetType ===
      "point"
      ? getRulerElevations()
          .endElevationFeet
      : activeSpellCastingCasterElevationFeet;

  if (
    geometry &&
    activeSpellCastingCasterPoint &&
    Number.isFinite(
      sessionState.instruction.rangeFeet
    )
  ) {
    const pixels = Math.hypot(
      (sessionState.instruction.singleTarget && affectedTokens.length === 1 ? affectedTokens[0].center?.x ?? geometry.anchor.x : geometry.anchor.x) - activeSpellCastingCasterPoint.x,
      (sessionState.instruction.singleTarget && affectedTokens.length === 1 ? affectedTokens[0].center?.y ?? geometry.anchor.y : geometry.anchor.y) - activeSpellCastingCasterPoint.y
    );
    horizontalFeet =
      pixels /
      getBattleMapGridPixelSize() *
      getRulerFeetPerSquare();
    const spatialDistance =
      measureSpatialDistance({
        horizontalFeet,
        startElevationFeet:
          activeSpellCastingCasterElevationFeet,
        endElevationFeet:
          targetElevationFeet
      });
    distanceFeet =
      spatialDistance.distanceFeet;
    verticalFeet =
      spatialDistance.verticalFeet;
    validRange = Boolean(currentCasterPoint) && distanceFeet <= sessionState.instruction.rangeFeet + 0.001;
    if (sessionState.instruction.sourceShape === "wall") {
      const endHorizontal = Math.hypot(geometry.directionPoint.x - activeSpellCastingCasterPoint.x, geometry.directionPoint.y - activeSpellCastingCasterPoint.y) / getBattleMapGridPixelSize() * getRulerFeetPerSquare();
      validRange = validRange && Math.hypot(endHorizontal, targetElevationFeet - activeSpellCastingCasterElevationFeet) <= sessionState.instruction.rangeFeet + 0.001;
    }
  }

  battleMapTemplates
    ?.getOverlayElement()
    ?.classList.toggle(
      "is-invalid-target",
      !validRange
    );

  if(templateState.phase==='confirmed'&&validRange)E.spellCastingPanel?.classList.remove('is-aiming');
  const repeatMetrics=repeatProfile?getSpellMapMetrics():null,repeatPoint=repeatProfile?repeatAttackPlacementPoint(geometry,repeatMetrics,targetElevationFeet):null;
  activeSpellCastingSession.updateTarget({
    ...(repeatProfile?{repeatAttackPoint:repeatPoint}:{}),
    locked:
      templateState.phase ===
        "confirmed" &&
      validRange,
    validRange,
    validTarget,
    invalidReason: placementOccupied ? "Choose an unoccupied space for this spell." : validTarget ? "" : `Choose exactly one ${sessionState.instruction.sourceTargetType === "object" ? "object" : "creature"} target. The selected target may have moved; lock its current position again.`,
    distanceFeet,
    horizontalFeet,
    verticalFeet,
    startElevationFeet:
      activeSpellCastingCasterElevationFeet,
    endElevationFeet:
      targetElevationFeet,
    affectedTokens,
    availableTokens: collectSpellProjectileCandidates(sessionState,{point:repeatPoint,metrics:repeatMetrics}),
    selectedPoint: geometry?.pointer || null,
    geometry
  });
  // Projectile choices own their targets after allocation; the initial map point may no longer contain a selected creature.
  const projectilePreview = activeSpellCastingSession.preview(decodeSpellSlotOption(E.spellCastingSlotSelect?.value));
  if ((projectilePreview?.projectileProfile||projectilePreview?.targetSelection) && geometry && templateState.phase === "confirmed") {
    const validProjectiles = Boolean(currentCasterPoint) && (!repeatProfile||validRange) && (projectilePreview.targetSelection?projectilePreview.targetSelection.valid:projectilePreview.projectiles.every((entry) => entry.valid));
    activeSpellCastingSession.updateTarget({
      ...activeSpellCastingSession.getState().target,
      locked: validProjectiles,
      validRange: validProjectiles,
      validTarget: validProjectiles,
      invalidReason: validProjectiles ? "" : repeatProfile ? (validRange?projectilePreview.targetSelection?.reason:"Place the weapon within its casting range.") : "Choose an available creature in range for every projectile."
    });
  }
  renderSpellCastingPanel();
}

function cancelActiveSpellCasting({
  clearTemplate = true,
  releaseInteraction = true,
  lifecycleMessage = "Spell targeting cancelled."
} = {}) {
  activeGuidedSpellDeclaration?.cancel();activeGuidedSpellDeclaration=null;
  activeMappedGuidedDeclarationControls?.dispose();activeMappedGuidedDeclarationControls=null;
  activeCommandCastingControls?.dispose();activeCommandCastingControls=null;
  const sessionState =
    activeSpellCastingSession?.getState();

  if (
    sessionState &&
    sessionState.phase !== "confirmed"
  ) {
    activeSpellCastingSession.cancel();
    dispatchCombatActionLifecycle(activeSpellActionLifecycle, "cancelled", lifecycleMessage);
  }

  spellOutcomePanelSystem?.collapse();
  activeSpellCastingSession = null;
  activeSpellCastingCasterPoint = null;
  activeSpellCastingCasterElevationFeet = 0;
  activeSpellCastingConfirm = null;
  activeSpellActionLifecycle = null;
  if (releaseInteraction) {
    activeSpellInteractionRelease?.();
    activeSpellInteractionRelease = null;
  }

  if (clearTemplate) {
    activeSpellTemplateInstruction = null;
    resetSpellPreviewVfxState({
      clearSpell: true
    });
    battleMapTemplates?.setEnabled(false);
  }

  renderSpellCastingPanel();
}

async function confirmActiveSpellCast() {
  if (!activeSpellCastingSession) return;

  const spell = activeSpellCastingSession.getState().spell;
  const reviewedHit=Boolean(getSpellOutcomeSupport(spell).weaponHitSpell&&activeMappedGuidedDeclarationControls?.hasReviewedWeaponHit());
  if (!reviewedHit && (getSpellActionKind(spell) === "reaction" || spell.castingTrigger)) {
    const confirmed = await requestAppConfirmation(
      `Trigger: ${spell.castingTrigger || getSpellReactionTrigger(spell)}. Confirm that this occurred before spending the spell resource.`,
      { title: spell.castingTrigger ? "Confirm spell trigger" : "Confirm reaction trigger", confirmLabel: "DM confirmed trigger" }
    );
    if (!confirmed) return;
  }
  const selection = decodeSpellSlotOption(
    E.spellCastingSlotSelect?.value
  );
  const current = activeSpellCastingSession.getState();
  const casterElement = E.tokenLayer?.querySelector(`.hg-token[data-token-id="${CSS.escape(String(current.casterToken?.id || ""))}"]`);
  const casterPoint = getCastingCasterPoint(casterElement);
  if (casterPoint && current.instruction.targetType !== "point") {
    const template = battleMapTemplates.getState();
    battleMapTemplates.setAnchorPoint(casterPoint, { locked: true, confirm: template.phase === "confirmed" });
  }
  battleMapTemplates?.refresh();
  const pending =
    activeSpellCastingSession.confirm(
      selection
    );
  renderSpellCastingPanel();
  const result = await pending;
  renderSpellCastingPanel();

  if (result.ok) {
    dispatchCombatActionLifecycle(
      activeSpellActionLifecycle,
      "committed",
      `${result.resolution.spellName} cast confirmed.`
    );
    activeSpellInteractionRelease?.();
    activeSpellInteractionRelease = null;
    spellOutcomePanelSystem?.revealRequest(activeSpellOutcomeRequestId);
    text(
      E.templateStatus,
      `${result.resolution.spellName} cast confirmed. ${formatCastResolution(result.resolution)}`
    );
  } else {
    dispatchCombatActionLifecycle(
      activeSpellActionLifecycle,
      "save-failed",
      result.error?.message || result.message || "The spell cast could not be confirmed."
    );
  }
}

function handleConfirmedSpellVfx({
  spell,
  slot,
  target,
  casterToken
} = {}) {
  try {
    const castingState = activeSpellCastingSession?.getState?.() || {};
    const instruction = castingState.instruction;
    const castingCharacterId = castingState.characterId || tokenSystem?.getRoomTokens?.().find((token) => token.id === casterToken?.id)?.linkedMonsterId || "";
    const directional = ["cone", "line"].includes(instruction?.templateShape);
    const selectedTarget = instruction?.singleTarget ? target?.affectedTokens?.[0] : null;
    const castEvent = createSpellVfxEvent({
      spell,
      slot,
      casterToken,
      casterPoint:
        activeSpellCastingCasterPoint,
      casterElevation:
        activeSpellCastingCasterElevationFeet,
      targetTokenId: instruction?.targetType === "self" && !directional
        ? casterToken?.id
        : selectedTarget?.id || null,
      // Directional geometry is anchored at the caster, not the aiming target.
      targetPoint:
        selectedTarget?.center ||
        target?.selectedPoint ||
        target?.geometry?.pointer ||
        null,
      deliveryType: instruction?.singleTarget ? inferSpellVfxDeliveryType({ spell }) : "",
      targetElevation:
        target?.endElevationFeet,
      geometry: target?.geometry,
      affectedTokens:
        target?.affectedTokens
    });

    dispatchConfirmedSpellVfxEvent(
      castEvent
    );
    const vfxEngine = (
      battleMapVfx ||
      initializeBattleMapVfx()
    );
    if (vfxEngine && !battleMapVfxSequences) {
      battleMapVfxSequences =
        createBattleMapCastingSequences(vfxEngine);
    }
    const customTargets = (castEvent.affectedTokens || [])
      .map((entry) => {
        const tokenId = entry.tokenId || entry.id;
        return tokenId
          ? E.tokenLayer?.querySelector(`.hg-token[data-token-id="${CSS.escape(String(tokenId))}"]`)
          : null;
      })
      .filter(Boolean);
    if (castEvent.animations && customTargets.length > 1) {
      const duration = normalizeEffectDuration(
        spell?.targeting?.duration || spell?.duration
      );
      const effectId = duration ? createCombatEffectId() : "";
      const sourceElement = casterToken?.id
        ? E.tokenLayer?.querySelector(`.hg-token[data-token-id="${CSS.escape(String(casterToken.id))}"]`)
        : null;
      const combatPresentation = ensureCombatPresentationSystem();
      if (!combatPresentation) {
        battleMapVfxSequences?.play(castEvent, {
          onWarning: message => text(E.templateStatus, message)
        });
        return castEvent;
      }
      void combatPresentation.play({
        content: spell,
        animation: {
          family: "magic",
          stages: castEvent.animations,
          targetMode: "all",
          ...(duration ? { duration } : {})
        },
        source: sourceElement || castEvent.casterPoint,
        target: customTargets[0],
        targets: customTargets,
        manageDurationExternally: true,
        effectId,
        effectDuration: duration,
        commit: () => true
      }).then(async (result) => {
        if (result?.skipped) {
          battleMapVfxSequences?.play(castEvent, {
            onWarning: message => text(E.templateStatus, message)
          });
          return;
        }
        await result.committed;
        const automationState = automationLifecycleState(await result.automationReady);
        if (duration && (
          result?.attachment?.stages?.sustain ||
          result?.attachment?.stages?.end ||
          automationState
        )) {
          combatEffectLifecycle.startEffect({
            id: effectId,
            controller: result,
            contentId: castEvent.spellId,
            contentName: castEvent.spellName,
            sourceTokenId: casterToken?.id,
            targetTokenIds: customTargets.map((element) => element.dataset.tokenId),
            duration,
            worldTime: campaignTimeSystem.getState().worldTime,
            initiative: initiativeSystem?.getState?.(),
            concentrationKey: duration.concentration
              ? `${castingCharacterId}:${castEvent.spellId}`
              : "",
            requiredStatus: duration.status,
            createdByUid: currentUser?.uid || "",
            roomCode: currentRoomCode,
            animation: persistedEffectAnimation(result.attachment),
            automationState
          });
        }
      }).catch(() => {
        battleMapVfxSequences?.play(castEvent, {
          onWarning: message => text(E.templateStatus, message)
        });
      });
    } else {
      const duration = normalizeEffectDuration(
        spell?.targeting?.duration || spell?.duration
      );
      const playback = battleMapVfxSequences?.play(castEvent, {
        onWarning: message => text(E.templateStatus, message),
        ...(duration
          ? { duration: { ...duration, unit: "manual", value: 1 } }
          : {})
      });
      if (duration && castEvent.animations?.sustain && playback?.ready) {
        void playback.ready.then((controller) => {
          if (!controller?.ok) return;
          combatEffectLifecycle.startEffect({
            id: createCombatEffectId(),
            controller,
            contentId: castEvent.spellId,
            contentName: castEvent.spellName,
            sourceTokenId: casterToken?.id,
            targetTokenIds: customTargets.map((element) => element.dataset.tokenId),
            duration,
            worldTime: campaignTimeSystem.getState().worldTime,
            initiative: initiativeSystem?.getState?.(),
            concentrationKey: duration.concentration
              ? `${castingCharacterId}:${castEvent.spellId}`
              : "",
            requiredStatus: duration.status,
            createdByUid: currentUser?.uid || "",
            roomCode: currentRoomCode,
            animation: persistedEffectAnimation(normalizeCombatAnimationAttachment({
              family: "magic",
              stages: castEvent.animations,
              targetMode: instruction?.targetType === "self" ? "self" : "single",
              duration
            }))
          });
        });
      }
    }
    return castEvent;
  } catch {
    // VFX is presentation-only and cannot change cast resolution.
    return null;
  }
}

function clearSpellPreviewMarkers() {
  spellPreviewCasterMarker?.remove();
  spellPreviewTargetMarker?.remove();
  spellPreviewRangeLine?.remove();
  spellPreviewCasterMarker = null;
  spellPreviewTargetMarker = null;
  spellPreviewRangeLine = null;
}

function resetSpellPreviewVfxState({ clearSpell = false } = {}) {
  // Stop every outstanding preview, without cancelling any confirmed casts.
  battleMapVfxSequences?.clearPreviews();
  activeSpellPreviewSession?.reset();
  lastSpellPreviewVfxEvent = null;
  lastSpellPreviewVfxResult = null;
  if (clearSpell) {
    spellPreviewGeneration += 1;
    activeSpellPreviewSession = null;
    activeSpellPreviewSpell = null;
  }
  clearSpellPreviewMarkers();
  battleMapTemplates?.getOverlayElement()?.classList.remove("is-invalid-target");
  updateSpellPreviewVfxControls();
}

function getSpellPreviewMetrics() {
  const overlay = battleMapTemplates?.getOverlayElement();
  return {
    width: overlay?.clientWidth || 0,
    height: overlay?.clientHeight || 0,
    pixelsPerSquare: getBattleMapGridPixelSize(),
    feetPerSquare: getRulerFeetPerSquare(),
    ...getRulerElevations()
  };
}

function renderSpellPreviewMarkers(state) {
  const overlay = battleMapTemplates?.getOverlayElement();
  if (!overlay || !state?.previewCasterPoint) {
    clearSpellPreviewMarkers();
    return;
  }
  function marker(element, className, label, point) {
    if (!point) {
      element?.remove();
      return null;
    }
    if (!element) {
      element = document.createElement("div");
      element.className = className;
      element.textContent = label;
      element.setAttribute("aria-hidden", "true");
      overlay.appendChild(element);
    }
    element.style.left = `${point.x}px`;
    element.style.top = `${point.y}px`;
    return element;
  }
  spellPreviewCasterMarker = marker(
    spellPreviewCasterMarker, "hg-spell-preview-caster",
    "Caster", state.previewCasterPoint
  );
  spellPreviewTargetMarker = marker(
    spellPreviewTargetMarker, "hg-spell-preview-target",
    "Target", state.previewTargetPoint
  );
  if (!state.previewTargetPoint) {
    spellPreviewRangeLine?.remove();
    spellPreviewRangeLine = null;
    return;
  }
  if (!spellPreviewRangeLine) {
    const namespace = "http://www.w3.org/2000/svg";
    spellPreviewRangeLine = document.createElementNS(namespace, "svg");
    spellPreviewRangeLine.setAttribute("class", "hg-spell-preview-range");
    spellPreviewRangeLine.setAttribute("aria-hidden", "true");
    spellPreviewRangeLine.appendChild(document.createElementNS(namespace, "line"));
    overlay.appendChild(spellPreviewRangeLine);
  }
  spellPreviewRangeLine.setAttribute(
    "viewBox", `0 0 ${Math.max(1, overlay.clientWidth)} ${Math.max(1, overlay.clientHeight)}`
  );
  const line = spellPreviewRangeLine.firstElementChild;
  line.setAttribute("x1", state.previewCasterPoint.x);
  line.setAttribute("y1", state.previewCasterPoint.y);
  line.setAttribute("x2", state.previewTargetPoint.x);
  line.setAttribute("y2", state.previewTargetPoint.y);
}

function updateSpellPreviewVfxControls(
  templateState = battleMapTemplates?.getState?.() || null
) {
  const isDm = currentIsDM === true;
  const state = activeSpellPreviewSession?.getState();
  const lightningTestVisible = isDm && E.spellTemplateSelect?.value === "lightning-bolt";
  E.lightningVfxTestControl?.classList.toggle("hidden", !lightningTestVisible);
  if (E.lightningVfxTestSelect) E.lightningVfxTestSelect.disabled = !lightningTestVisible || spellPreviewLoading;
  for (const control of [
    E.spellPreviewControl, E.loadSpellTemplateButton
  ]) {
    control?.classList.toggle("hidden", !isDm);
  }
  for (const control of [E.playSpellPreviewVfxButton, E.stopSpellPreviewVfxButton, E.resetSpellPreviewButton]) {
    control?.classList.toggle("hidden", !isDm || !state);
  }
  if (E.spellTemplateSelect) E.spellTemplateSelect.disabled = !isDm;
  if (E.loadSpellTemplateButton) {
    E.loadSpellTemplateButton.disabled = !isDm ||
      !E.spellTemplateSelect?.value || spellPreviewLoading;
  }
  if (E.playSpellPreviewVfxButton) {
    E.playSpellPreviewVfxButton.disabled =
      !isDm || spellPreviewLoading || !templateState?.enabled || !state?.canPlay;
  }
  if (E.resetSpellPreviewButton) {
    E.resetSpellPreviewButton.disabled = !isDm || !state;
  }
  if (E.stopSpellPreviewVfxButton) {
    E.stopSpellPreviewVfxButton.disabled = !isDm || !state || !lastSpellPreviewVfxResult;
  }
  updateBattleMapCompactHint();
  for (const control of [
    E.templateSizeInput, E.templateWidthInput, E.templateHeightInput
  ]) {
    if (control) control.disabled = Boolean(state);
  }
  const overlay = battleMapTemplates?.getOverlayElement();
  if (overlay) {
    if (state && isDm) overlay.dataset.previewPhase = state.phase;
    else delete overlay.dataset.previewPhase;
    // Real casting owns this class when no preview is active.
    if (state) {
      overlay.classList.toggle("is-invalid-target",
        Boolean(state.previewTargetPoint && !state.inRange));
    }
  }
  renderSpellPreviewMarkers(isDm && templateState?.enabled ? state : null);
}

function renderActiveSpellPreviewPlacement() {
  const state = activeSpellPreviewSession?.getState();
  if (!state || !battleMapTemplates) return;
  battleMapTemplates.setPlacement({
    origin: state.previewCasterPoint,
    target: state.hasDirection ? state.previewTargetPoint : null,
    locked: state.previewLocked
  });
}

function resetSelectedSpellPreview() {
  if (currentIsDM !== true || !activeSpellPreviewSession) return;
  resetSpellPreviewVfxState();
  battleMapRuler?.setEnabled(false);
  battleMapTemplates.setEnabled(true);
  renderActiveSpellPreviewPlacement();
}

function stopSelectedSpellPreviewVfx() {
  battleMapVfxSequences?.clearPreviews();
  lastSpellPreviewVfxResult = null;
  text(E.templateStatus, "Preview VFX stopped. Source and Target remain selected.");
  updateSpellPreviewVfxControls();
}

function getSpellPreviewTokenPoint(clientX, clientY) {
  const surface = E.battleMapSurface;
  const engine = battleMapVfx || initializeBattleMapVfx();
  if (!surface || !engine?.getAnimationPoint) return null;
  const candidates = [...surface.querySelectorAll(".hg-token[data-token-id]")].reverse();
  const token = candidates.find(element => {
    const body = element.querySelector(":scope > img, :scope > .hg-token-fallback") || element;
    const rect = body.getBoundingClientRect();
    return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
  });
  if (!token) return null;
  const normalized = engine.getAnimationPoint(token);
  const metrics = getSpellPreviewMetrics();
  if (!normalized || !metrics.width || !metrics.height) return null;
  const x = normalized.centerX;
  const y = normalized.centerY;
  return {
    x,
    y,
    xRatio: x / metrics.width,
    yRatio: y / metrics.height,
    tokenId: token.dataset.tokenId || null
  };
}

function handleSpellPreviewPointer(event) {
  if (!activeSpellPreviewSession || currentIsDM !== true ||
      !battleMapTemplates?.getState().enabled ||
      event.isPrimary === false ||
      (event.type === "pointerdown" && event.button !== 0)) return;
  // Capture only the presentation-only preview. Generic templates and real
  // casting keep their existing pointer handlers and confirmation workflow.
  event.preventDefault();
  event.stopImmediatePropagation();
  if (activeSpellPreviewSession.getState().previewLocked) return;
  const rect = battleMapTemplates.getOverlayElement().getBoundingClientRect();
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);
  const x = Math.min(width, Math.max(0, event.clientX - rect.left));
  const y = Math.min(height, Math.max(0, event.clientY - rect.top));
  const point = getSpellPreviewTokenPoint(event.clientX, event.clientY) ||
    { x, y, xRatio: x / width, yRatio: y / height, tokenId: null };
  if (event.type === "pointerdown") activeSpellPreviewSession.pickPoint(point);
  else activeSpellPreviewSession.aimAt(point);
  renderActiveSpellPreviewPlacement();
}

function playSelectedSpellPreviewVfx() {
  if (currentIsDM !== true) return null;
  const state = activeSpellPreviewSession?.getState();
  if (!activeSpellPreviewSpell || !state?.canPlay ||
      !battleMapTemplates?.getState().enabled) {
    updateSpellPreviewVfxControls();
    return null;
  }
  try {
    battleMapVfxSequences?.clearPreviews();
    const metrics = getSpellPreviewMetrics();
    const previewContext = buildSpellAnimationPreviewContext({
      spell: activeSpellPreviewSpell,
      state,
      grid: {
        pixelsPerSquare: metrics.pixelsPerSquare,
        feetPerSquare: metrics.feetPerSquare,
        pixelsPerFoot: metrics.pixelsPerSquare / metrics.feetPerSquare,
        coordinateSpace: "layer"
      }
    });
    const previewEvent = createSpellVfxEvent({
      ...previewContext,
      // A single-target selection circle is a marker, not a spell area.
      deliveryType: state.previewInstruction.singleTarget
        ? inferSpellVfxDeliveryType({ spell: activeSpellPreviewSpell }) : "",
      preview: true
    });
    const vfxEngine = battleMapVfx || initializeBattleMapVfx();
    if (vfxEngine && !battleMapVfxSequences) {
      battleMapVfxSequences = createBattleMapCastingSequences(vfxEngine);
    }
    const baseline = previewEvent.spellId === "lightning-bolt" && E.lightningVfxTestSelect?.value === "4x4";
    const playOptions = {
      grid: previewContext.grid,
      debugPoints: E.battleVfxDebugEnabledToggle?.checked === true,
      ...(baseline ? { sequenceId: "profile-lightning-bolt" } : {})
    };
    const result = battleMapVfxSequences?.play(previewEvent, playOptions) || {
      ok: false, skipped: true, reason: "engine-unavailable"
    };
    lastSpellPreviewVfxEvent = previewEvent;
    lastSpellPreviewVfxResult = result;
    text(E.templateStatus,
      result.warning ? result.warning : result.reason === "effects-off"
        ? "Preview VFX was not played because Effects is Off."
        : result.ok
          ? `${previewEvent.spellName} preview VFX playing. No cast, roll, damage, HP, slot, or character resource was changed.`
          : "Preview VFX could not be played. Gameplay state was not changed."
    );
    result.ready?.then(finalResult => {
      if (lastSpellPreviewVfxResult !== result) return;
      if (finalResult?.warning) text(E.templateStatus, finalResult.warning);
      else if (finalResult?.ok === false && !["cancelled", "effects-off"].includes(finalResult.reason)) {
        text(E.templateStatus, "The custom animation could not play, so the safe legacy preview was used when available.");
      }
    }).catch(() => {
      if (lastSpellPreviewVfxResult === result) text(E.templateStatus, "Preview VFX ended safely. Gameplay state was not changed.");
    });
    updateSpellPreviewVfxControls();
    return { event: previewEvent, result };
  } catch {
    lastSpellPreviewVfxEvent = null;
    lastSpellPreviewVfxResult = {
      ok: false, skipped: true, reason: "preview-failed"
    };
    text(E.templateStatus,
      "Preview VFX could not be played. Gameplay state was not changed.");
    return null;
  }
}

function findRenderedMonsterToken(monsterId) {
  const id = String(monsterId || "").trim();
  if (!id) return null;
  const token = tokenSystem?.getRoomTokens?.().find((entry) => (
    String(entry.linkedMonsterId || entry.linkedMonster?.id || "").trim() === id
  ));
  return token?.id
    ? E.tokenLayer?.querySelector(`.hg-token[data-token-id="${CSS.escape(token.id)}"]`) || null
    : null;
}

function clearCombatActionTargeting(message = "") {
  activeCombatTargetingCleanup?.({ lifecycle: "cancelled", message: message || "Combat action targeting cancelled." });
  activeCombatTargetingCleanup = null;
  if (message) text(E.templateStatus, message);
}

function dispatchCombatActionLifecycle(context = {}, state, message = "") {
  if (!context?.actionAttemptId && !context?.actionKey) return;
  document.dispatchEvent(new CustomEvent("homebrewgod:combat-action-lifecycle", {
    detail: {
      id: context.actionAttemptId || `${context.sourceTokenId || "token"}:${context.actionKey}:${Date.now()}`,
      roomCode: currentRoomCode || "",
      tokenId: context.sourceTokenId || "",
      actorName: context.actorName || context.tokenName || "Token",
      actionKey: context.actionKey || "",
      actionName: context.actionName || "Action",
      state,
      message,
      round: initiativeSystem?.getState?.().roundNumber || 0,
      timestamp: Date.now()
    }
  }));
}

function createCombatEffectId() {
  return `combat-effect-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
}

function persistedEffectAnimation(attachment) {
  if (!attachment) return null;
  const keepStages = (stages = {}) => Object.fromEntries(
    Object.entries(stages).filter(([slot]) => ["sustain", "end"].includes(slot))
  );
  const stages = keepStages(attachment.stages);
  const layers = (attachment.layers || [])
    .map((layer) => ({ ...layer, stages: keepStages(layer.stages) }))
    .filter((layer) => Object.keys(layer.stages).length);
  if (!Object.keys(stages).length && !layers.length) return null;
  return {
    version: attachment.version || 1,
    family: attachment.family,
    targetMode: attachment.targetMode,
    duration: attachment.duration,
    stages,
    layers,
    motion: attachment.motion
  };
}

function automationLifecycleState(results = []) {
  const state = { summonTokenIds: [], summons: [], transformations: [] };
  for (const result of Array.isArray(results) ? results : []) {
    if (!result?.ok) continue;
    if (result.command?.type === "summon-token" && result.value?.id) {
      state.summonTokenIds.push(result.value.id);
      state.summons.push({
        tokenId: result.value.id,
        onEnd: result.command.onEnd?.mode || "remove",
        dismissAnimationId: result.command.onEnd?.dismissAnimationId || ""
      });
    }
    if (result.command?.type === "transform-token" && result.value?.tokenId) {
      state.transformations.push({
        tokenId: result.value.tokenId,
        effectId: result.value.effectId
      });
    }
  }
  return state.summonTokenIds.length || state.transformations.length ? state : null;
}

function combatEffectContext() {
  return {
    worldTime: campaignTimeSystem.getState().worldTime,
    initiative: initiativeSystem?.getState?.(),
    tokenIds: tokenSystem?.getRoomTokens?.().map((token) => token.id) || []
  };
}

function restoreCombatEffectController(record) {
  if (activeMainScreenName !== "battle" || !record?.animation) return null;
  const system = ensureCombatPresentationSystem();
  if (!system) return null;
  const findToken = (tokenId) => tokenId
    ? E.tokenLayer?.querySelector(`.hg-token[data-token-id="${CSS.escape(String(tokenId))}"]`)
    : null;
  const source = findToken(record.sourceTokenId) || record.sourcePoint;
  const targets = record.targetTokenIds.map(findToken).filter(Boolean);
  if (!source || record.targetTokenIds.length && targets.length !== record.targetTokenIds.length) return null;
  const destinations = targets.length ? targets : record.targetPoints;
  const target = destinations[0] || source;
  let controller = null;
  let requestedEnd = false;
  let requestedCancel = false;
  const ready = system.play({
    animation: record.animation,
    content: { id: record.contentId, name: record.contentName, animation: record.animation },
    source,
    target,
    targets: destinations.length ? destinations : [target],
    targetMode: record.animation.targetMode,
    manageDurationExternally: true,
    presentationOnly: true
  }).then((result) => {
    controller = result;
    if (requestedCancel) result.cancel?.();
    else if (requestedEnd) result.end?.();
    return result;
  }).catch((error) => {
    console.warn("Could not restore a persistent combat effect:", error);
    return null;
  });
  return {
    end() { requestedEnd = true; controller?.end?.(); },
    cancel() { requestedCancel = true; controller?.cancel?.(); },
    pause() { controller?.pause?.(); },
    resume() { controller?.resume?.(); },
    finished: ready.then((result) => result?.finished)
  };
}

function renderSavedSpellWeapons(){renderSpellWeaponMarkers({layer:E.tokenLayer,room:currentRoomData||{},mapId:currentMapId||'',sceneId:floorSystem?.getState?.().sceneId||'',floorId:floorSystem?.getState?.().floorId||'',worldTime:currentRoomData?.worldTime,onError:error=>{if(currentIsDM)text(E.templateStatus,error.message);}});}

function renderSavedSpellAreas() {
  renderSavedSpellWeapons();
  if(!E.tokenLayer)return;
  E.tokenLayer.querySelectorAll('[data-saved-spell-area]').forEach(el=>el.remove());
  const floor=floorSystem?.getState?.()||{};
  for(const zone of [...(spellOutcomePanelSystem?.getAreas()||[]).map(row=>row.zone),...(spellOutcomePanelSystem?.getTerrains()||[])]) {
    if(zone.mapId!==currentMapId||zone.sceneId!==String(floor.sceneId||'')||zone.floorId!==String(floor.floorId||''))continue;
    const node=document.createElement('div');node.dataset.savedSpellArea=zone.id;node.className='hg-saved-spell-area';
    node.dataset.spellId=zone.spellId;node.title=zone.spellName+(zone.profile?.kind==='difficult-ground'?' · difficult ground at '+zone.groundElevation+' ft':'');node.setAttribute('aria-label',zone.spellName+' active area');
    Object.assign(node.style,{position:'absolute',pointerEvents:'none',boxSizing:'border-box',border:'2px solid '+(zone.spellId==='moonbeam'?'#b9e5ff':'#bc8cf5'),borderRadius:zone.area.shape==='box'?'3px':'50%',background:zone.spellId==='moonbeam'?'rgba(160,210,255,.15)':'rgba(60,20,100,.28)',left:(zone.area.x-zone.area.radiusX)+'%',top:(zone.area.y-zone.area.radiusY)+'%',width:zone.area.radiusX*2+'%',height:zone.area.radiusY*2+'%'});
    const label=document.createElement('span');label.textContent=zone.spellName+(zone.profile?.kind==='difficult-ground'?' · difficult ground':'');Object.assign(label.style,{fontSize:'12px',color:'#fff',background:'#151426',padding:'2px 5px',borderRadius:'4px'});node.append(label);E.tokenLayer.prepend(node);
  }
}
function getVisibleSpellWeaponTargets(){const visible=new Set([...E.tokenLayer?.querySelectorAll('.hg-token[data-token-id]')||[]].filter(element=>{const rect=element.getBoundingClientRect(),style=getComputedStyle(element);return rect.width>0&&rect.height>0&&style.display!=='none'&&style.visibility!=='hidden'&&Number(style.opacity)!==0&&element.getClientRects().length;}).map(element=>element.dataset.tokenId));return (tokenSystem?.getRoomTokens?.()||[]).filter(token=>token.visibility!=='dm'&&visible.has(token.id)).map(token=>({...token,elevation:Number(token.elevation??0)}));}
function chooseSpellWeaponPoint(weapon){
 const view=floorSystem?.getState?.();if(activeMainScreenName!=='battle'||!E.tokenLayer||weapon.mapId!==currentMapId||weapon.sceneId!==String(view?.sceneId||'')||weapon.floorId!==String(view?.floorId||''))throw Error('Open the weapon’s map and floor before choosing its position.');
 const layer=E.tokenLayer,panel=document.getElementById('spellOutcomesPanel'),wasOpen=panel?.open,scope=JSON.stringify([currentRoomCode,currentUser?.uid,currentMapId,floorSystem?.getState?.().sceneId,floorSystem?.getState?.().floorId]);if(panel)panel.open=false;
 text(E.templateStatus,'Click the spell weapon’s new position, up to '+weapon.profile.moveFeet+' feet. Escape cancels. Nothing is spent until approval.');
 return new Promise(resolve=>{let release=()=>{},done=false;const finish=value=>{if(done)return;done=true;document.removeEventListener('click',click,true);document.removeEventListener('keydown',key,true);release();if(panel&&scope===JSON.stringify([currentRoomCode,currentUser?.uid,currentMapId,floorSystem?.getState?.().sceneId,floorSystem?.getState?.().floorId]))panel.open=wasOpen;resolve(value);},key=event=>{if(event.key==='Escape')finish(null);},click=event=>{if(event.target.closest?.('button,input,select,textarea,a,label,#spellOutcomesPanel,#spellCastingPanel'))return;if(!event.target.closest?.('#battleMapViewport,#battleMapViewer,#tokenLayer'))return;const rect=layer.getBoundingClientRect();if(!rect.width||!rect.height)return;const point={x:(event.clientX-rect.left)/rect.width*100,y:(event.clientY-rect.top)/rect.height*100};if(point.x<0||point.x>100||point.y<0||point.y>100)return;event.preventDefault();event.stopImmediatePropagation();finish(point);};release=mapInteractionController.acquire({id:'spell-weapon-position',label:'Place '+weapon.spellName,cancel:()=>finish(null)});document.addEventListener('click',click,true);document.addEventListener('keydown',key,true);});
}
function chooseSpellAreaMovePoint(zone) {
  const profile=getSpellAreaProfile(zone);
  if(activeMainScreenName!=='battle')throw new Error('Open the battle map before moving the beam.');
  const layer=E.tokenLayer;if(!layer)throw new Error('Open a map before moving the beam.');
  text(E.templateStatus,'Click the new area center (up to '+profile.moveFeet+' feet). Escape cancels. This move uses '+(profile.moveAction||'an action')+' and deals no immediate damage.');
  return new Promise(resolve=>{
    let release=()=>{};const finish=value=>{document.removeEventListener('click',click,true);document.removeEventListener('keydown',key,true);release();resolve(value);};
    const key=event=>{if(event.key==='Escape')finish(null);};
    const click=event=>{if(!event.target.closest?.('#battleMapViewport, #battleMapViewer, #tokenLayer'))return;const r=layer.getBoundingClientRect();if(!r.width||!r.height)return;const x=(event.clientX-r.left)/r.width*100,y=(event.clientY-r.top)/r.height*100;if(x<0||x>100||y<0||y>100)return;event.preventDefault();event.stopImmediatePropagation();finish({x,y});};
    release=mapInteractionController.acquire({id:'spell-area-move',label:'Move '+(zone?.spellName||'spell area'),cancel:()=>finish(null)});
    document.addEventListener('click',click,true);document.addEventListener('keydown',key,true);
  });
}
function standingDependencies(){return {db,doc,runTransaction,serverTimestamp,areaSources:(spellOutcomePanelSystem?.getAreas()||[]).map(e=>({kind:e.source.kind,id:e.source.id})),roomCode:currentRoomCode,userUid:currentUser?.uid,getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid})};}
function standingRowsForToken(token){const actor=spellOutcomePanelSystem?.getActorForToken(token)||{},state=actor.combat||actor.spellcasting||{};return Array.isArray(state.standRequests)?state.standRequests:[];}
function pendingStandingForToken(token){return standingRowsForToken(token).find(r=>r?.status==='pending'&&r.sourceTokenId===token?.id)||null;}
function announceStanding(result){const request=result.request;if(!request||tokenSystem?.getSelectedTokenId?.()!==request.sourceTokenId)return;const message=request.message||request.reason||(request.status==='cancelled'?'Standing request cancelled.':'Standing request resolved.');combatActionBarSystem?.setStatus?.(message);text(E.templateStatus,message);}
function ensureStandingController(){
 if(!standingController)standingController=createStandingController({getRoomCode:()=>currentRoomCode,getUserUid:()=>currentUser?.uid,getIsDm:()=>currentIsDM,getActors:()=>spellOutcomePanelSystem?.getActors()||[],getTokens:()=>tokenSystem?.getRoomTokens()||[],getReceipts:()=>Array.isArray(currentRoomData?.standingReceipts)?currentRoomData.standingReceipts:[],resolve:args=>resolveStandingRequest({...standingDependencies(),...args}),onResolved:result=>{announceStanding(result);movementSystem?.sync?.(currentRoomData||{});combatActionBarSystem?.refresh?.();},onError:error=>{if(currentIsDM)text(E.templateStatus,error.message);}});
 return standingController;
}

function previewSpellForcedMovement(plan){
 if(plan&&activeSpellCastingSession?.getState()?.phase==="confirmed")cancelActiveSpellCasting();
 const overlay=E.tokenLayer;overlay?.querySelector('[data-spell-force-preview]')?.remove();document.querySelector('[data-spell-force-review]')?.remove();if(!overlay||!plan)return;
 const possibilities=Array.isArray(plan.possibilities)?plan.possibilities:null,plans=possibilities||[plan];
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.dataset.spellForcePreview='';svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','hg-spell-force-preview');
 for(const route of plans){
  const destination=route.attemptedTo||route.to,color=possibilities?(route.status==='blocked'?'#f87171':'#6ee7b7'):'#fbbf24',group=document.createElementNS('http://www.w3.org/2000/svg','g');if(possibilities){group.dataset.spellForceDirection=route.direction;group.dataset.routeStatus=route.status;}
  for(const [tag,attributes]of [['line',{x1:route.from.x,y1:route.from.y,x2:destination.x,y2:destination.y,stroke:color,'stroke-width':3,'stroke-dasharray':'7 4','vector-effect':'non-scaling-stroke'}],['circle',{cx:destination.x,cy:destination.y,r:1,fill:color,stroke:'#fff','stroke-width':1,'vector-effect':'non-scaling-stroke'}]]){const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [key,value]of Object.entries(attributes))node.setAttribute(key,String(value));group.appendChild(node);}svg.appendChild(group);
 }
 overlay.appendChild(svg);const results=document.getElementById('spellOutcomesPanel');if(results)results.open=false;const review=document.createElement('div');review.dataset.spellForceReview='';review.className='hg-spell-force-review';const label=document.createElement('span');label.textContent=possibilities?'Possible routes; the d4 is rolled when results are applied. '+plans.map(route=>route.direction+': '+(route.status==='blocked'?'blocked; stay in place':route.distanceFeet+' feet')).join(' · '):plan.distanceFeet+' feet proposed'+(plan.reason?' · '+plan.reason:'');const back=document.createElement('button');back.type='button';back.textContent='Return to spell results';back.addEventListener('click',()=>{if(results){results.open=true;results.scrollIntoView({block:'nearest'});}review.remove();});review.append(label,back);document.body.appendChild(review);
}

function ensureSpellOutcomePanel() {
  if (spellOutcomePanelSystem) return spellOutcomePanelSystem;
  const root=document.getElementById("spellOutcomesPanel");if(!root)return null;
  spellOutcomePanelSystem=createSpellOutcomePanel({root,db,collection,doc,onSnapshot,runTransaction,serverTimestamp,
    getRoomCode:()=>currentRoomCode,getUserUid:()=>currentUser?.uid,getIsDm:()=>currentIsDM,
    onJumpPreview:request=>ensureJumpMapControls().preview(request),onHideJumpPreview:()=>jumpMapControls?.hide(),onJumpResolved:receipt=>ensureJumpMapControls().resolved(receipt),
    getReactionWindows:()=>Array.isArray(currentRoomData?.reactionWindows)?currentRoomData.reactionWindows:[],
    getCastInterruptions:()=>Array.isArray(currentRoomData?.castInterruptions)?currentRoomData.castInterruptions:[],
    onInterruptionReveal:()=>{if(activeSpellCastingSession?.getState()?.phase==='confirmed')cancelActiveSpellCasting();},
    getInterruptionScale:()=>{const rect=battleMapTemplates?.getOverlayElement()?.getBoundingClientRect();return rect?captureForcedMovementScale({width:rect.width,height:rect.height,pixelsPerSquare:getBattleMapGridPixelSize(),feetPerSquare:getRulerFeetPerSquare()}):null;},
    getContext:gameplayEffectContext,getRoomData:()=>currentRoomData||{},getTokens:()=>tokenSystem?.getRoomTokens?.()||[],onOpenConditionSaves:targetId=>{openNavigationTool("effects");gameplayEffectPanelSystem?.focusToken?.(targetId,{edit:false});},
    getAreaScope:()=>({mapId:currentMapId,sceneId:floorSystem?.getState?.().sceneId||'',floorId:floorSystem?.getState?.().floorId||''}),
    getMovementObjects:()=>mapObjectSystem?.getObjects?.()||[],onMovementPreview:previewSpellForcedMovement,
    getEffects:getGameplayEffectsForToken,getBodyEffects:token=>gameplayEffectRuntime.getForActor(token.linkedCharacterId?'characters:'+token.linkedCharacterId:(token.linkedMonsterId||token.linkedMonster?.id)?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'').filter(effect=>conditionEffectMatchesToken(effect,{...token,spellForm:null})),getAllEffects:()=>gameplayEffectRuntime.getSnapshot(),getAreaMovePoint:chooseSpellAreaMovePoint,getWeaponMapPoint:chooseSpellWeaponPoint,getWeaponTargets:getVisibleSpellWeaponTargets,onActorsChanged:()=>{void ensureStandingController().reconcile();reconcileGameplayEffects();movementSystem?.sync?.(currentRoomData||{});combatActionBarSystem?.refresh?.();},
    onCommitted:async(result,roomCode)=>{
      if(currentRoomCode!==roomCode)return;
      const userUid=currentUser?.uid;
      for(const actor of result.actors||[]) {
        if(currentRoomCode!==roomCode || currentUser?.uid!==userUid)return;
        if(actor.kind==="characters") {await tokenSystem?.syncLinkedCharacterTokens?.({...actor.value,id:actor.id});reconcileCombatPresentationEffects({character:actor.value,characterId:actor.id});}
        else reconcileCombatPresentationEffects({monster:actor.value,monsterId:actor.id});
      }
    }
  });return spellOutcomePanelSystem;
}

function gameplayEffectContext() {
  return {
    ...spellOutcomePanelSystem?.getConcentrationState(),
    worldTime: campaignTimeSystem?.getState?.().worldTime || 0,
    spellTurns: currentRoomData?.spellTurns,
    initiative: initiativeSystem?.getState?.() || {}
  };
}

function stopGameplayEffectVisual(effectId) {
  const handles = gameplayEffectVisualHandles.get(String(effectId || "")) || [];
  gameplayEffectVisualHandles.delete(String(effectId || ""));
  for (const handle of handles) {
    try { handle?.cancel?.(); } catch {}
  }
}

async function playGameplayEffectVisual(record, phase) {
  const key = {
    start: "startAnimationId",
    sustain: "sustainAnimationId",
    end: "endAnimationId"
  }[phase];
  const animationId = String(record?.animation?.[key] || "").trim();
  if (phase === "end") stopGameplayEffectVisual(record?.id);
  if (!animationId || activeMainScreenName !== "battle") return null;
  try {
    const engine = battleMapVfx || initializeBattleMapVfx();
    const target = E.tokenLayer?.querySelector(
      `.hg-token[data-token-id="${CSS.escape(String(record.targetTokenId || ""))}"]`
    );
    if (!engine || !target) return null;
    if (animationId.startsWith("status-")) {
      const handle = engine.play({
        type: animationId,
        attachment: {
          tokenId: record.targetTokenId,
          position: "overhead"
        },
        duration: phase === "sustain" ? 60000 : 1000,
        persistent: phase === "sustain",
        persistentLifetime: 60000
      });
      if (phase === "sustain" && handle?.ok) {
        gameplayEffectVisualHandles.set(record.id, [handle]);
      }
      return handle;
    }
    const source = E.tokenLayer?.querySelector(
      `.hg-token[data-token-id="${CSS.escape(String(record.sourceId || ""))}"]`
    ) || target;
    const result = await battleMapAnimations?.player?.playAnimation?.(
      animationId,
      {
        source,
        target,
        sourceTokenId: record.sourceId || record.targetTokenId,
        targetTokenId: record.targetTokenId,
        placement: {
          mode: "TARGET",
          followTarget: true
        },
        playback: phase === "sustain" ? "hold" : "once"
      }
    );
    if (phase === "sustain" && result?.ok !== false) {
      gameplayEffectVisualHandles.set(record.id, [result]);
    }
    return result;
  } catch (error) {
    console.warn("Gameplay effect VFX was skipped:", error);
    return null;
  }
}

function clearGameplayEffectsForRoomExit() {
  standingController?.stop();
  spellOutcomePanelSystem?.stop();
  E.tokenLayer?.querySelectorAll('[data-saved-spell-area]').forEach(el=>el.remove());
  for (const retry of gameplayEffectExpirationRetries.values()) {
    if (retry.timer) clearTimeout(retry.timer);
  }
  gameplayEffectExpirationRetries.clear();
  for (const id of [...gameplayEffectVisualHandles.keys()]) {
    stopGameplayEffectVisual(id);
  }
  gameplayEffectRuntime.clear("room-left", {
    visualPhase: false,
    emitChange: false
  });
  latestGameplayEffectRecords = [];
  latestSpellTurnHistory = [];
  gameplayEffectPanelSystem?.refresh?.();
}

function getGameplayEffectsForToken(tokenId, token = null) {
  const target=token || tokenSystem?.getRoomTokens?.().find(t=>t.id===tokenId);
  const actorKey=conditionActorKey(target);
  const actor=spellOutcomePanelSystem?.getActorForToken(target)||{},effects=[...new Map([...gameplayEffectRuntime.getForToken(tokenId).filter(effect=>conditionEffectMatchesToken(effect,target)),...gameplayEffectRuntime.getForActor(actorKey).filter(effect=>conditionEffectMatchesToken(effect,target)),...spellAuraEffects((spellOutcomePanelSystem?.getAreas()||[]).map(e=>e.zone),target)].map(e=>[e.id,e])).values()];
  let projected;
  try{projected=projectCommandEffects(effects,currentRoomData||{});}
  catch(error){combatActionBarSystem?.setStatus?.(error.message,'warning');projected=projectCommandEffects(effects.filter(effect=>effect.spell?.commandDeclaration===undefined&&!effect.spell?.commandNeedsReview),currentRoomData||{});}
  try{return activeCombatEffects({actor,token:target||{},effects:projected});}
  catch(error){
    combatActionBarSystem?.setStatus?.(error.message,'warning');
    // A malformed saved immunity requires review; it cannot silently suppress
    // fear or crash unrelated map controls. Authoritative commands still reject it.
    return activeCombatEffects({actor,token:target||{},effects:projected.filter(effect=>effect.spell?.turnBuff===undefined&&!effect.spell?.turnBuffNeedsReview)});
  }
}

function getEffectiveTokenStats(token = {}) {
  const calculated = calculateEffectModifiers({
    base: {
      ac: Number(token.armorClass) || 0,
      speed: readTokenBaseSpeed(token)
    },
    effects: getGameplayEffectsForToken(token.id || token.tokenId, token)
  });
  return {
    ...calculated,
    ...(()=>{const armor=previewCombatArmorClass({actor:spellOutcomePanelSystem?.getActorForToken(token)||{},token,effects:getGameplayEffectsForToken(token.id||token.tokenId,token),normalBaseAc:Number(token.armorClass)||0,context:gameplayEffectContext()});return {ac:armor.armorClass,armorClass:armor.armorClass,armorClassNeedsReview:armor.needsReview};})(),
    movementSpeed: calculated.speed
  };
}

async function applyGameplayEffect(input, context = gameplayEffectContext()) {
  if (currentIsDM !== true) throw new Error("Only the room DM can apply gameplay effects.");
  const record = gameplayEffectRuntime.applyEffect(input, context);
  try {
    const saved=await gameplayEffectPersistence.save({...record,...(input.wardSourceReview?{wardSourceReview:input.wardSourceReview}:{})});
    gameplayEffectRuntime.hydrate([saved],{replace:false});
    return saved;
  } catch (error) {
    gameplayEffectRuntime.removeEffect(record.id, "save-failed", { visualPhase: true, emitChange: true });
    throw error;
  }
}

async function resolveSleepWakeAction(record,choice){
  if(currentIsDM!==true||!currentRoomCode||!currentUser?.uid)throw Error('Only the current room DM can record this wake action.');
  const roomCode=currentRoomCode,userUid=currentUser.uid;return wakeSleepingCreature({db,doc,runTransaction,serverTimestamp,roomCode,userUid,effectId:record.id,commandId:crypto.randomUUID(),review:captureConditionWakeReview(record,currentRoomData||{}),...choice,getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid})});
}
async function resolveBurningSpellTurn(record,choice){
 if(currentIsDM!==true||record.roomCode!==currentRoomCode||!currentUser?.uid)throw Error('Only the current room DM can resolve this burning turn.');
 const roomCode=currentRoomCode,userUid=currentUser.uid,{resolveHitSpellTurn}=await import('./spells/spellHitTurnPersistence.js');if(currentRoomCode!==roomCode||currentUser?.uid!==userUid)throw Error('The room or account changed.');
 const commandId=crypto.randomUUID(),result=await withOptionalRollChoice(optionalChoice=>resolveHitSpellTurn({db,doc,runTransaction,serverTimestamp,roomCode,userUid,effectId:record.id,commandId,...choice,optionalChoice,aliasTokenIds:(tokenSystem?.getRoomTokens?.()||[]).filter(token=>token.linkedCharacterId&&'characters:'+token.linkedCharacterId===record.spell.targetActorKey&&token.visibility!=='dm').map(token=>token.id),getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid||''})}),{document});
 if(result?.receipt.passed&&currentRoomCode===roomCode&&currentUser?.uid===userUid)gameplayEffectRuntime.removeEffect(record.id,'burning-save');return result;
}
async function resolveTurnBuffAction(record,choice){
 if(currentIsDM!==true||record.roomCode!==currentRoomCode||!currentUser?.uid)throw Error('Only the current room DM can resolve this recipient turn.');
 const roomCode=currentRoomCode,userUid=currentUser.uid,{resolveTurnBuffTurn}=await import('./spells/spellTurnBuffPersistence.js');if(currentRoomCode!==roomCode||currentUser?.uid!==userUid)throw Error('The room or account changed.');
 return resolveTurnBuffTurn({db,doc,runTransaction,serverTimestamp,roomCode,userUid,effectId:record.id,commandId:crypto.randomUUID(),...choice,aliasTokenIds:(tokenSystem?.getRoomTokens?.()||[]).filter(token=>token.linkedCharacterId&&'characters:'+token.linkedCharacterId===record.spell.targetActorKey&&token.visibility!=='dm').map(token=>token.id),getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid||''})});
}
async function resolveCommandSaveAction(record,choice){
 if(currentIsDM!==true||record.roomCode!==currentRoomCode||!currentUser?.uid)throw Error('Only the current room DM can resolve this original Command.');
 const roomCode=currentRoomCode,userUid=currentUser.uid,{resolveCommandSave}=await import('./spells/spellCommandSavePersistence.js'),decisionId=crypto.randomUUID();if(currentRoomCode!==roomCode||currentUser?.uid!==userUid)throw Error('The room or account changed.');
 const result=await withOptionalRollChoice(optionalChoice=>resolveCommandSave({db,doc,runTransaction,serverTimestamp,roomCode,userUid,effectId:record.id,decisionId,...choice,optionalChoice,aliasTokenIds:(tokenSystem?.getRoomTokens?.()||[]).filter(token=>token.linkedCharacterId&&'characters:'+token.linkedCharacterId===record.spell.targetActorKey&&token.visibility!=='dm').map(token=>token.id),getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid||''})}),{document});
 if(result?.receipt.ended&&currentRoomCode===roomCode&&currentUser?.uid===userUid)gameplayEffectRuntime.removeEffect(record.id,'command-save');return result;
}
async function resolveCommandTurnAction(record,choice){
 if(currentIsDM!==true||record.roomCode!==currentRoomCode||!currentUser?.uid)throw Error('Only the current room DM can resolve this original commanded turn.');
 const roomCode=currentRoomCode,userUid=currentUser.uid,{resolveCommandTurn}=await import('./spells/spellCommandTurnPersistence.js');if(currentRoomCode!==roomCode||currentUser?.uid!==userUid)throw Error('The room or account changed.');
 const result=await resolveCommandTurn({db,doc,runTransaction,serverTimestamp,roomCode,userUid,effectId:record.id,decisionId:crypto.randomUUID(),...choice,aliasTokenIds:(tokenSystem?.getRoomTokens?.()||[]).filter(token=>token.linkedCharacterId&&'characters:'+token.linkedCharacterId===record.spell.targetActorKey&&token.visibility!=='dm').map(token=>token.id),getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid||''})});
 if(result?.receipt.ended&&currentRoomCode===roomCode&&currentUser?.uid===userUid)gameplayEffectRuntime.removeEffect(record.id,'command-turn');return result;
}
async function resolveNextHitSpellAction(record,choice){
 if(currentIsDM!==true||record.roomCode!==currentRoomCode||!currentUser?.uid)throw Error('Only the current room DM can record this next-hit result.');
 const roomCode=currentRoomCode,userUid=currentUser.uid,{resolveNextHitSpell}=await import('./spells/spellNextHitResolution.js');if(currentRoomCode!==roomCode||currentUser?.uid!==userUid)throw Error('The room or account changed.');
 const commandId=crypto.randomUUID(),result=await withOptionalRollChoice(initialSaveOptionalChoice=>resolveNextHitSpell({db,doc,runTransaction,serverTimestamp,roomCode,userUid,effectId:record.id,commandId,...choice,initialSaveOptionalChoice,getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid||''})}),{document});if(result&&currentRoomCode===roomCode&&currentUser?.uid===userUid)gameplayEffectRuntime.removeEffect(record.id,'next-hit-recorded');return result;
}
async function resolveEnsnaringEscapeAction(record,choice){
 if(currentIsDM!==true||record.roomCode!==currentRoomCode||!currentUser?.uid)throw Error('Only the current room DM can resolve this Athletics escape Action.');
 const roomCode=currentRoomCode,userUid=currentUser.uid,{resolveEnsnaringEscape}=await import('./spells/spellEnsnaringEscapePersistence.js');if(currentRoomCode!==roomCode||currentUser?.uid!==userUid)throw Error('The room or account changed.');
 const result=await resolveEnsnaringEscape({db,doc,runTransaction,serverTimestamp,roomCode,userUid,effectId:record.id,commandId:crypto.randomUUID(),...choice,aliasTokenIds:(tokenSystem?.getRoomTokens?.()||[]).filter(token=>token.linkedCharacterId&&'characters:'+token.linkedCharacterId===record.spell.targetActorKey&&token.visibility!=='dm').map(token=>token.id),getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid||''})});if(result.passed&&currentRoomCode===roomCode&&currentUser?.uid===userUid)gameplayEffectRuntime.removeEffect(record.id,'ensnaring-escape');return result;
}
async function resolveSpellDamageSave(record,event){
 if(currentIsDM!==true||record.roomCode!==currentRoomCode)throw Error('Only the current room DM can resolve this save.');
 const roomCode=currentRoomCode,userUid=currentUser?.uid||'';const {resolveConditionDamageSave}=await import('./effects/conditionSavingThrowPersistence.js');if(currentRoomCode!==roomCode||currentUser?.uid!==userUid)throw Error('The room or account changed.');const targetActorKey=record.spell.targetActorKey,token=findConditionTargetToken(record,tokenSystem?.getRoomTokens()||[]),deps={db,doc,runTransaction,serverTimestamp,roomCode,userUid,targetActorKey,effectId:record.id,damageEventId:event.id,targetTokenId:token?.id,getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid||''})};
 const {resolveReviewedConditionSave}=await import('./effects/conditionSaveReview.js');const result=await resolveReviewedConditionSave({resolve:resolveConditionDamageSave,deps,withOptionalRollChoice});
 if(result===null)return null;
 if(currentRoomCode===roomCode&&currentUser?.uid===userUid&&result.passed)gameplayEffectRuntime.removeEffect(record.id,'saving-throw');return result;
}

async function useGameplayOptionalBonus(record){
 if(currentIsDM!==true||record.roomCode!==currentRoomCode)throw Error('Only the current room DM can record this check.');const roomCode=currentRoomCode,userUid=currentUser?.uid||'';
 const dialog=openOptionalCheckDialog({effect:record,getDependencies:()=>({db,doc,runTransaction,serverTimestamp,roomCode,userUid,getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid||''})})});
 const result=await dialog.result;if(result&&currentRoomCode===roomCode&&currentUser?.uid===userUid)for(const id of result.roll.consumedEffectIds||[])gameplayEffectRuntime.removeEffect(id,'optional-roll-used');return result;
}

async function resolveSpellConditionSave(record) {
 if(currentIsDM!==true||record.roomCode!==currentRoomCode)throw Error('Only the current room DM can resolve this save.');
 if(record.spell.escapeCheck){
  const roomCode=currentRoomCode,userUid=currentUser?.uid||'',[{captureConditionEscapeReview},{resolveConditionEscape}]=await Promise.all([import('./effects/conditionEscape.js'),import('./effects/conditionEscapePersistence.js')]);
  if(currentRoomCode!==roomCode||currentUser?.uid!==userUid)throw Error('The room or account changed.');
  const review=captureConditionEscapeReview(record,gameplayEffectContext()),attemptId=globalThis.crypto.randomUUID(),answer=globalThis.prompt('Use an action to escape. Enter the actual '+record.spell.escapeCheck.toUpperCase()+' ability-check total, including all modifiers (DC '+record.spell.saveDc+'). Both success and failure will be recorded.');
  if(answer===null)return null;if(String(answer).trim()===''||!Number.isInteger(Number(answer))||Math.abs(Number(answer))>100)throw Error('Enter a whole-number ability-check total from -100 to 100.');
  if(!globalThis.confirm(review.combatActive?'Spend the affected creature’s Action this turn and record this escape check?':'Confirm the creature used an action to attempt this escape outside tracked combat.'))return null;
  const result=await resolveConditionEscape({db,doc,runTransaction,serverTimestamp,roomCode,userUid,effectId:record.id,targetActorKey:record.spell.targetActorKey,attemptId,review,total:Number(answer),confirmed:true,getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid||''})});
  if(currentRoomCode===roomCode&&currentUser?.uid===userUid&&result.passed)gameplayEffectRuntime.removeEffect(record.id,'escape-check');return result.passed;
 }
 const roomCode=currentRoomCode,userUid=currentUser?.uid||'',[{conditionRepeatOpportunity,describeConditionRepeatReview},{resolveConditionRepeatSave}]=await Promise.all([import('./effects/conditionRepeatSaves.js'),import('./effects/conditionRepeatSavePersistence.js')]);if(currentRoomCode!==roomCode||currentUser?.uid!==userUid)throw Error('The room or account changed.');
 const opportunity=conditionRepeatOpportunity(record,gameplayEffectContext());if(!opportunity)throw Error('Wait until the affected creature has ended its turn.');
 if(opportunity.needsReview&&!globalThis.confirm(describeConditionRepeatReview(opportunity)+' Grant one eligible repeat save now using current statistics and effects?'))return null;
 if(opportunity.outOfSightRequired&&!globalThis.confirm('Confirm that the target ended its turn out of the caster line of sight.'))return null;
 const targetActorKey=record.spell.targetActorKey,token=findConditionTargetToken(record,tokenSystem?.getRoomTokens()||[]),deps={db,doc,runTransaction,serverTimestamp,roomCode,userUid,effectId:record.id,targetActorKey,opportunityId:opportunity.id,targetTokenId:token?.id,reviewedOpportunity:opportunity.needsReview,outOfCasterSight:opportunity.outOfSightRequired,getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid||''})};
 const {resolveReviewedConditionSave}=await import('./effects/conditionSaveReview.js');const result=await resolveReviewedConditionSave({resolve:resolveConditionRepeatSave,deps,withOptionalRollChoice});
 if(result===null)return null;
 if(currentRoomCode===roomCode&&currentUser?.uid===userUid&&result.passed)gameplayEffectRuntime.removeEffect(record.id,'saving-throw');return result.passed;
}

async function resolveGameplaySpellTurnReview(record,choice){
 if(currentIsDM!==true||record.roomCode!==currentRoomCode)throw Error('Only the current room DM can record this timing decision.');
 const roomCode=currentRoomCode,userUid=currentUser?.uid||'',{resolveSpellTurnReview}=await import('./effects/spellTurnReviewPersistence.js');
 if(currentRoomCode!==roomCode||currentUser?.uid!==userUid)throw Error('The room or account changed.');
 const result=await resolveSpellTurnReview({db,doc,runTransaction,serverTimestamp,roomCode,userUid,effectId:record.id,...choice,getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid||''})});
 if(currentRoomCode===roomCode&&currentUser?.uid===userUid){if(result.action==='end')gameplayEffectRuntime.removeEffect(record.id,'dm-timing-decision');else if(result.record)gameplayEffectRuntime.hydrate([result.record],{replace:false});}
 return result;
}

async function removeGameplayEffect(record) {
  if (currentIsDM !== true) throw new Error("Only the room DM can remove gameplay effects.");
  await gameplayEffectPersistence.remove(record);
  gameplayEffectRuntime.removeEffect(record.id, "manual");
  return true;
}

function synchronizePersistedGameplayEffects(records = latestGameplayEffectRecords) {
  latestGameplayEffectRecords = Array.isArray(records) ? records : [];
  gameplayEffectRuntime.hydrate(latestGameplayEffectRecords);
  reconcileGameplayEffects();
  for (const pending of gameplayEffectRuntime.getPendingExpirations()) {
    queueGameplayEffectExpiration(pending.record, pending.reason);
  }
  gameplayEffectPanelSystem?.refresh?.();
}

function reconcileGameplayEffects() {
  gameplayEffectPanelSystem?.refreshRepeatSaves?.();
  scheduleMovementEffectSync();
  spellOutcomePanelSystem?.reconcileAreas();
  void spellOutcomePanelSystem?.reconcileEntities();
  renderSavedSpellAreas();
  return gameplayEffectRuntime.reconcile(gameplayEffectContext(), {
    canExpire: currentIsDM === true
  });
}

function queueGameplayEffectExpiration(record, reason) {
  if (!record?.id || currentIsDM !== true) return;
  const previous = gameplayEffectExpirationRetries.get(record.id);
  if (previous?.inFlight || previous?.timer) return;
  const attempts = (previous?.attempts || 0) + 1;
  const retry = { record, reason, attempts, inFlight: true, timer: null };
  gameplayEffectExpirationRetries.set(record.id, retry);
  const roomCode=currentRoomCode,userUid=currentUser?.uid||"",sameScope=()=>currentRoomCode===roomCode&&currentUser?.uid===userUid;
  void gameplayEffectPersistence.remove(record,{automaticReason:reason}).then((removed) => {
    if(!sameScope())return;
    if (!removed) throw new Error("The expired effect could not be removed with the current permissions.");
    gameplayEffectExpirationRetries.delete(record.id);
    latestGameplayEffectRecords = latestGameplayEffectRecords.filter((entry) => entry.id !== record.id);
    gameplayEffectRuntime.confirmExpiration(record.id, reason);
    gameplayEffectPanelSystem?.setStatus?.(`${record.name} expired and was removed.`);
  }).catch((error) => {
    if(!sameScope())return;
    if(error.code==='effect-expiry-changed'){
      gameplayEffectExpirationRetries.delete(record.id);
      gameplayEffectRuntime.cancelExpiration(record.id,error.record);
      gameplayEffectPanelSystem?.setStatus?.(error.message);
      return;
    }
    const delay = Math.min(30000, 1000 * (2 ** Math.min(attempts - 1, 5)));
    console.warn("Could not remove an expired gameplay effect; retrying:", error);
    gameplayEffectPanelSystem?.setStatus?.(
      `${record.name} expired. Server cleanup failed and will retry automatically.`
    );
    retry.inFlight = false;
    retry.timer = setTimeout(() => {
      retry.timer = null;
      queueGameplayEffectExpiration(record, reason);
    }, delay);
  });
}

let movementEffectSyncBusy=false,movementEffectSyncAgain=false;
function scheduleMovementEffectSync(){
 if(!currentIsDM||!currentRoomCode)return;
 if(movementEffectSyncBusy){movementEffectSyncAgain=true;return;}
 movementEffectSyncBusy=true;
 void synchronizeEffectMovement({db,doc,runTransaction,serverTimestamp,roomCode:currentRoomCode,userUid:currentUser?.uid||'',areaSources:(spellOutcomePanelSystem?.getAreas()||[]).map(e=>({kind:e.source.kind,id:e.source.id})),getCurrentScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid||''})}).catch(error=>console.warn('Movement effects could not synchronize:',error)).finally(()=>{movementEffectSyncBusy=false;if(movementEffectSyncAgain){movementEffectSyncAgain=false;scheduleMovementEffectSync();}});
}

function handleGameplayEffectRuntimeChange(_snapshot, reason, record) {
  characterCreatorSystem?.refreshCombatArmor?.();
  renderActiveEffectsPanel();
  combatActionBarSystem?.refresh?.();
  spellOutcomePanelSystem?.refresh?.();
  scheduleMovementEffectSync();
  if (activeMainScreenName === "battle" && tokenSystem) {
    tokenSystem.render?.(currentRoomData || {});
  }
  movementSystem?.sync?.(currentRoomData || movementSystem.getState(), "gameplay-effects");
  if (record?.id && currentIsDM === true && reason === "expiration-pending") {
    queueGameplayEffectExpiration(record, record.expirationReason || "duration-expired");
  }
}

function synchronizePersistedCombatEffects(records = latestCombatEffectRecords) {
  latestCombatEffectRecords = Array.isArray(records) ? records : [];
  const context = combatEffectContext();
  combatEffectLifecycle.hydrate(latestCombatEffectRecords, {
    restoreController: (record) => getCombatEffectEndReason(record, context)
      ? null
      : restoreCombatEffectController(record)
  });
  combatEffectLifecycle.reconcile(context);
}

function handleCombatEffectLifecycleChange(_snapshot, reason, record) {
  renderActiveEffectsPanel();
  if (!record || !combatEffectPersistence) return;
  if (reason === "started") {
    void combatEffectPersistence.save(record).catch((error) => {
      console.warn("Could not persist active combat effect:", error);
    });
  } else if (!["hydrated", "remote-ended", "room-left"].includes(reason)) {
    void combatEffectPersistence.remove(record).catch((error) => {
      console.warn("Could not remove active combat effect:", error);
    });
  }
}

function renderActiveEffectsPanel() {
  if (!activeEffectsPanel) return;
  gameplayEffectPanelSystem?.refresh?.();
  gameplayEffectPanelSystem?.setVisualEffects?.(
    combatEffectLifecycle.getSnapshot()
  );
  const list = activeEffectsPanel.querySelector("[data-active-effects-list]");
  if (!list) return;
  const records = combatEffectLifecycle.getSnapshot();
  if (!records.length) {
    list.innerHTML = '<p class="small">No active persistent effects.</p>';
    return;
  }
  list.replaceChildren(...records.map((record) => {
    const item = document.createElement("article");
    item.className = "hg-active-effect";
    const heading = document.createElement("strong");
    heading.textContent = record.contentName || "Effect";
    const detail = document.createElement("p");
    detail.className = "small";
    detail.textContent = `${record.duration.value || ""} ${record.duration.unit}${record.duration.concentration ? " · concentration" : ""}`.trim();
    const end = document.createElement("button");
    end.type = "button";
    end.textContent = "End effect";
    end.disabled = currentIsDM !== true && record.createdByUid !== currentUser?.uid;
    end.addEventListener("click", () => combatEffectLifecycle.endEffect(record.id, "manual"));
    item.append(heading, detail, end);
    return item;
  }));
}

function handleCombatEffectEnded(record, reason) {
  if (!record?.automationState || reason === "remote-ended" || currentIsDM !== true) return;
  const savedSummons = Array.isArray(record.automationState.summons)
    ? record.automationState.summons
    : (record.automationState.summonTokenIds || []).map((tokenId) => ({ tokenId, onEnd: "remove" }));
  for (const summon of savedSummons) {
    if (summon.onEnd === "leave") continue;
    void (async () => {
      if (summon.onEnd === "dismiss" && summon.dismissAnimationId) {
        const target = E.tokenLayer?.querySelector(
          `.hg-token[data-token-id="${CSS.escape(String(summon.tokenId))}"]`
        );
        if (target) {
          const playback = await battleMapAnimations?.player?.playAnimation?.(
            summon.dismissAnimationId,
            { target, duration: 5000 }
          );
          await playback?.finished;
        }
      }
      await tokenSystem?.deleteAutomationSummon?.(summon.tokenId, record.id);
    })();
  }
  for (const transformation of record.automationState.transformations || []) {
    void tokenSystem?.restoreAutomationTransform?.(
      transformation.tokenId,
      transformation.effectId || record.id
    );
  }
}

function reconcileCombatPresentationEffects({ character = null, characterId = "", monster = null, monsterId = "" } = {}) {
  const time = campaignTimeSystem.getState();
  const initiative = initiativeSystem?.getState?.() || {};
  const tokenIds = tokenSystem?.getRoomTokens?.().map((token) => token.id) || [];
  let concentrationByActor = null;
  let statusesByTokenId = null;
  if (character) {
    const concentration = character?.combat?.concentration;
    concentrationByActor = {
      [characterId]: concentration?.spellId
        ? `${characterId}:${concentration.spellId}`
        : ""
    };
    const linkedToken = tokenSystem?.getCharacterLinkedToken?.(characterId);
    if (linkedToken?.id) {
      statusesByTokenId = {
        [linkedToken.id]: character?.combat?.conditions || character?.conditions || []
      };
    }
  }
  if (monster && monsterId) {
    concentrationByActor = { [monsterId]: monster.spellcasting?.concentration?.spellId ? `${monsterId}:${monster.spellcasting.concentration.spellId}` : "" };
  }
  return combatEffectLifecycle.reconcile({
    worldTime: time.worldTime,
    initiative,
    tokenIds,
    concentrationByActor,
    statusesByTokenId
  });
}

async function playBattleMapCombatAction({
  content,
  sourceElement,
  targetElements,
  actor = null,
  actorId = "",
  sequence = []
} = {}) {
  const system = ensureCombatPresentationSystem();
  if (!system || !sourceElement) {
    throw new Error("The battle-map animation player is unavailable.");
  }
  const targets = (Array.isArray(targetElements) ? targetElements : [])
    .filter(Boolean);
  const presentations = buildCombatPresentationSteps(content, sequence);
  const repeat = sequence.length
    ? 1
    : Math.max(1, Math.min(8, Math.round(Number(content?.numberOfAttacks) || 1)));
  const results = [];

  for (let repetition = 0; repetition < repeat; repetition += 1) {
    for (const step of presentations) {
      const presentation = step.content;
      const configuredTargetMode = normalizeCombatAnimationAttachment(
        presentation
      )?.targetMode || "single";
      const gameplayTargets = selectCombatTargets(
        configuredTargetMode,
        sourceElement,
        targets
      );
      const attachmentBeforePlay = normalizeCombatAnimationAttachment(presentation);
      const lifecycleDurationBeforePlay = attachmentBeforePlay?.duration ||
        getAutomationEffectDuration(attachmentBeforePlay?.automation);
      const effectId = attachmentBeforePlay?.duration || attachmentBeforePlay?.automation
        ? createCombatEffectId()
        : "";
      const result = await system.play({
        content: presentation,
        animation: presentation.animation,
        source: sourceElement,
        target: gameplayTargets[0],
        targets: gameplayTargets,
        targetMode: configuredTargetMode,
        manageDurationExternally: true,
        presentationOnly: step.presentationOnly,
        effectId,
        effectDuration: lifecycleDurationBeforePlay || null,
        commit: ({ reason }) => {
          document.dispatchEvent(new CustomEvent("homebrewgod:combat-impact", {
            detail: {
              contentId: presentation.id || presentation.key || "",
              contentName: presentation.name || "Action",
              actorId,
              sourceTokenId: sourceElement.dataset.tokenId || "",
              targetTokenIds: gameplayTargets.map((element) => element.dataset.tokenId).filter(Boolean),
              damage: presentation.damage || "",
              damageType: presentation.damageType || "",
              timingReason: reason
            }
          }));
          return true;
        }
      });
      results.push(result);
      await result.committed;
      const automationResults = await result.automationReady;
      const attachment = result.attachment || normalizeCombatAnimationAttachment(presentation);
      const automationState = automationLifecycleState(automationResults);
      const lifecycleDuration = attachment?.duration ||
        getAutomationEffectDuration(attachment?.automation);
      if (!step.presentationOnly && lifecycleDuration && (
        attachment.stages?.sustain || attachment.stages?.end || automationState
      )) {
        combatEffectLifecycle.startEffect({
          id: effectId,
          controller: result,
          contentId: presentation.id || presentation.key,
          contentName: presentation.name,
          sourceTokenId: sourceElement.dataset.tokenId,
          targetTokenIds: gameplayTargets.map((element) => element.dataset.tokenId).filter(Boolean),
          duration: lifecycleDuration,
          worldTime: campaignTimeSystem.getState().worldTime,
          initiative: initiativeSystem?.getState?.(),
          concentrationKey: lifecycleDuration.concentration
            ? `${actorId}:${presentation.id || presentation.key || ""}`
            : "",
          requiredStatus: lifecycleDuration.status,
          createdByUid: currentUser?.uid || "",
          roomCode: currentRoomCode,
          animation: persistedEffectAnimation(attachment),
          automationState
        });
      }
    }
  }

  text(
    E.templateStatus,
    `${content?.name || "Action"} presentation played for ${Math.max(1, targets.length)} target${targets.length === 1 ? "" : "s"}. Gameplay hooks fired at visual impact.`
  );
  return results;
}

async function beginCombatActionTargeting({
  action,
  character = null,
  characterId = "",
  monster = null,
  monsterId = "",
  sourceTokenId = "",
  actionKey = "",
  actionAttemptId = "",
  manualOnly = false,
  manualMessage = "",
  onConfirmAction = null
} = {}) {
  if (!currentRoomCode) {
    throw new Error("Open a room before using an action on its battle map.");
  }
  navigateMainScreen("battle");
  if(!sourceTokenId&&characterId)await tokenSystem?.loadCharacterLinkedToken?.(characterId);
  tokenSystem?.render?.(currentRoomData || {});
  initializeBattleMapVfx();
  const sourceElement = sourceTokenId
    ? E.tokenLayer?.querySelector(`.hg-token[data-token-id="${CSS.escape(String(sourceTokenId))}"]`) || null
    : characterId
      ? findRenderedCharacterToken(characterId)
      : findRenderedMonsterToken(monsterId);
  if (!sourceElement) {
    if (!sourceTokenId) navigateMainScreen(characterId ? "characterCreator" : "monsterCreator");
    throw new Error(
      sourceTokenId
        ? "The selected token is no longer on this map."
        : `Create or synchronize this ${characterId ? "character" : "monster"}'s linked token before using its actions.`
    );
  }
  if (hasEffectRestriction(
    "action-restriction",
    getGameplayEffectsForToken(sourceElement.dataset.tokenId)
  )) {
    throw new Error("That token cannot take actions while its active effect remains.");
  }

  clearCombatActionTargeting();
  // Keep saved spell results available without covering the next map target.
  spellOutcomePanelSystem?.collapse();
  const lifecycle = {
    actionKey,
    actionAttemptId,
    sourceTokenId: sourceElement.dataset.tokenId || sourceTokenId,
    actorName: character?.identity?.name || character?.name || monster?.name || sourceElement.dataset.tokenName || "Token",
    actionName: action?.name || "Action"
  };
  dispatchCombatActionLifecycle(lifecycle, "targeting", `${lifecycle.actionName} targeting started.`);
  const selectedTargets = [];
  sourceElement.classList.add("hg-token-combat-source");
  let cancelled = false;
  let releaseInteraction = () => false;
  const cleanup = ({ release = true, lifecycle: lifecycleState = "", message = "" } = {}) => {
    if (cancelled) return;
    cancelled = true;
    E.battleMapSurface?.removeEventListener("click", onClick, true);
    document.removeEventListener("keydown", onKeyDown, true);
    sourceElement.classList.remove("hg-token-combat-source");
    selectedTargets.forEach((element) => element.classList.remove("hg-token-combat-target"));
    if (activeCombatTargetingCleanup === cleanup) activeCombatTargetingCleanup = null;
    if (release) releaseInteraction();
    if (lifecycleState) dispatchCombatActionLifecycle(lifecycle, lifecycleState, message);
  };
  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      cleanup({ lifecycle: "cancelled", message: `${lifecycle.actionName} targeting cancelled.` });
      text(E.templateStatus, "Combat action targeting cancelled.");
      return;
    }
    const token = event.target.closest?.(".hg-token[data-token-id]");
    if (!["Enter", " "].includes(event.key) || !token || !E.battleMapSurface?.contains(token) ||
        event.target.closest?.(".hg-token-delete, .hg-token-elevation-controls")) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) void onClick(event);
  };
  const onClick = async (event) => {
    const targetElement = event.target.closest?.(".hg-token[data-token-id]");
    if (!targetElement || !E.battleMapSurface?.contains(targetElement)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!selectedTargets.includes(targetElement)) {
      selectedTargets.push(targetElement);
      targetElement.classList.add("hg-token-combat-target");
    }
    if (event.shiftKey) {
      text(E.templateStatus, `${selectedTargets.length} targets selected. Shift-click more, then click one target without Shift to play.`);
      return;
    }
    const targets = [...selectedTargets];
    dispatchCombatActionLifecycle(lifecycle, "awaiting", `${lifecycle.actionName} target selected; awaiting confirmation.`);
    if (typeof onConfirmAction === "function") {
      try {
        await onConfirmAction({
          sourceElement,
          targetElements: targets,
          targetTokenIds: targets.map((element) => element.dataset.tokenId).filter(Boolean)
        });
      } catch (error) {
        dispatchCombatActionLifecycle(lifecycle, "save-failed", error?.message || `${lifecycle.actionName} could not be saved.`);
        selectedTargets.forEach((element) => element.classList.remove("hg-token-combat-target"));
        selectedTargets.length = 0;
        text(E.templateStatus, error?.message || "The action could not be saved. Choose a target again or press Escape.");
        return;
      }
    }
    // Sheet attacks have no hotbar callback; save the same attack event and
    // economy change here so this entry point cannot bypass one-use effects.
    if (typeof onConfirmAction !== "function" && !manualOnly) {
      try {
        const token=tokenSystem.getRoomTokens().find(t=>t.id===sourceElement.dataset.tokenId);
        if(token?.linkedCharacterId||token?.linkedMonsterId){
          const request=createWeaponAttackRequest({id:crypto.randomUUID(),action:{...action,raw:action},casterToken:token,targetIds:targets.map(e=>e.dataset.tokenId),tokens:tokenSystem.getRoomTokens(),castingContext:gameplayEffectContext(),mapId:currentMapId||''});
          if(request){await commitCombatActionBarMutation({token,economyCommand:{type:token.linkedMonsterId?'monster-action':request.attackCategory==='weapon'?'weapon-attack':'attack',resource:getEconomyResourceForSection(action.section||'action'),numberOfAttacks:action.numberOfAttacks||1},...(token.linkedCharacterId?{characterMutator:remote=>queueSpellOutcome(remote,request)}:{monsterMutator:remote=>queueSpellOutcome(remote,request,'monsters')})});spellOutcomePanelSystem?.revealRequest(request.id);}
        }
      } catch(error){dispatchCombatActionLifecycle(lifecycle,'save-failed',error.message);selectedTargets.forEach(e=>e.classList.remove('hg-token-combat-target'));selectedTargets.length=0;text(E.templateStatus,error.message);return;}
    }
    const committedMessage = manualOnly
      ? manualMessage || `${lifecycle.actionName} was confirmed for manual resolution.`
      : `${lifecycle.actionName} was confirmed; resolve gameplay effects using the existing rules workflow.`;
    dispatchCombatActionLifecycle(lifecycle, "committed", committedMessage);
    cleanup();
    if (manualOnly) {
      text(E.templateStatus, manualMessage || `${action?.name || "Action"} target selected. Resolve it manually.`);
      combatActionBarSystem?.setStatus?.(
        manualMessage || `${action?.name || "Action"} target selected. Resolve it manually.`,
        "success"
      );
      return;
    }
    const sequence = resolveMonsterMultiattackSequence(action, monster);
    try {
      await playBattleMapCombatAction({
        content: action,
        sourceElement,
        targetElements: targets,
        actor: character || monster,
        actorId: characterId || monsterId,
        sequence
      });
    } catch (error) {
      console.error("Confirmed combat action presentation failed:", error);
      const warning = `${lifecycle.actionName} was confirmed, but its animation could not play.`;
      text(E.templateStatus, warning);
      combatActionBarSystem?.setStatus?.(warning, "error");
    }
  };
  releaseInteraction = mapInteractionController.acquire({
    id: "combat-action-targeting",
    label: `${action?.name || "Action"} targeting`,
    cancel: () => cleanup({ release: false, lifecycle: "cancelled", message: `${lifecycle.actionName} targeting cancelled.` })
  });
  activeCombatTargetingCleanup = cleanup;
  E.battleMapSurface?.addEventListener("click", onClick, true);
  document.addEventListener("keydown", onKeyDown, true);
  text(
    E.templateStatus,
    `${action?.name || "Action"}: click a target token, or focus it and press Enter or Space. Shift selects multiple targets; Escape cancels.`
  );
  return true;
}

// Sheet casting uses the same current-state command as the combat bar. Saving
// an entire creator draft here could collide with effect cleanup or overwrite
// a combat change that arrived after targeting began.
function beginCounterspellReaction(spell,{characterId,casterToken}={}){
  if(!currentRoomCode||!currentUser?.uid)throw new Error('Open a room before resolving Counterspell.');
  if(currentRoomData?.initiativeState?.combatActive!==true)throw new Error('Tracked Counterspell reactions currently need initiative. Resolve exploration casting with the DM. No spell use has been spent.');
  const actorKey=characterId?'characters:'+characterId:casterToken?.linkedCharacterId?'characters:'+casterToken.linkedCharacterId:casterToken?.linkedMonsterId||casterToken?.linkedMonster?.id?'monsters:'+(casterToken.linkedMonsterId||casterToken.linkedMonster.id):'';
  if(!actorKey)throw new Error('Choose the linked reacting creature.');
  if(activeMainScreenName!=='battle')navigateMainScreen('battle');else closeBattleMapMenus();
  const panel=ensureSpellOutcomePanel();panel.connect();panel.refresh();
  if(!panel.revealCounterspell({actorKey,spell}))throw new Error('Counterspell needs an incoming spell casting window. The DM reviews spell reactions before the incoming spell resolves. No spell use has been spent.');
  return {state:'reaction',message:'Counterspell: choose a spell use in the casting window, then request or approve the reaction.'};
}
function beginDefensiveSpellReaction(spell,{characterId,casterToken}={}){
  if(!currentRoomCode||!currentUser?.uid)throw new Error('Open a room before resolving a defensive reaction.');
  const actorKey=characterId?'characters:'+characterId:casterToken?.linkedMonsterId||casterToken?.linkedMonster?.id?'monsters:'+(casterToken.linkedMonsterId||casterToken.linkedMonster.id):casterToken?.linkedCharacterId?'characters:'+casterToken.linkedCharacterId:'';
  if(!actorKey)throw new Error('Choose the linked reacting creature.');
  if(activeMainScreenName!=='battle')navigateMainScreen('battle');else closeBattleMapMenus();
  const panel=ensureSpellOutcomePanel();panel.connect();panel.refresh();
  if(!panel.revealDefense({actorKey,spell}))throw new Error((spell.name||'This defense')+' needs an incoming recorded hit or wardable projectile. During initiative, the DM records the incoming event in Spell results to open the reaction. No spell use has been spent.');
  return {state:'reaction',message:(spell.name||'Defensive spell')+': choose its resource in Spell results, then request or approve the reaction.'};
}
async function beginSheetSpellTargeting(request = {}) {
  const roomCode=currentRoomCode,userUid=currentUser?.uid;
  if(!roomCode||!userUid)throw new Error('Open a room before targeting a spell.');
  return beginCharacterSpellTargeting({...request,onConfirmCast:async (selection,{casterToken:token}={})=>{
    if(!token?.id||token.linkedCharacterId!==request.characterId)throw new Error('The linked caster changed. Select this spell again.');
    if(currentRoomCode!==roomCode||currentUser?.uid!==userUid)throw new Error('The room or account changed.');
    const castingKind=getSpellActionKind(request.spell),resource=castingKind==='bonus-action'?'bonus':castingKind==='reaction'?'reaction':'action';
    const result=await commitCombatActionBarMutation({token,economyCommand:{type:'spell',resource,spellLevel:Number(request.spell?.level)||0,castingKind},characterMutator:(remote,{room,token:latestToken})=>applyConfirmedSpellCast(remote,request.spell,selection,{worldTime:room.worldTime,privateCasting:latestToken.visibility==='dm'||remote.visibility==='dm'})});
    try{Promise.resolve(reconcileCombatPresentationEffects({character:result.character,characterId:request.characterId})).catch(error=>console.warn('Spell presentation refresh failed:',error));}catch(error){console.warn('Spell presentation refresh failed:',error);}
    return result.character;
  }});
}

async function beginCharacterSpellTargeting({
  spell,
  character,
  characterId,
  casterToken = null,
  casterTokenId = "",
  casterName = "",
  casterLevel = null,
  spellcastingStats: providedSpellcastingStats = null,
  skipCastEligibility = false,
  allowTrackedLongCasting = false,
  slotOptions = [],
  actionKey = "",
  actionAttemptId = "",
  onConfirmCast,
  allowWithoutRoom = false
} = {}) {
  if (!currentRoomCode && allowWithoutRoom !== true) {
    throw new Error(
      "Open a room before targeting a spell on its battle map."
    );
  }

  if(allowWithoutRoom!==true&&getCounterspellProfile(spell))return beginCounterspellReaction(spell,{characterId,casterToken});
  if(allowWithoutRoom!==true&&getReactionDefenseProfile(spell))return beginDefensiveSpellReaction(spell,{characterId,casterToken});
  const instruction =
    createSpellTemplateInstruction(spell);
  const castEligibility = getSpellCastEligibility(spell);
  const combatActive = initiativeSystem?.getState?.().combatActive === true;

  if (!castEligibility.eligible && skipCastEligibility !== true && allowWithoutRoom !== true) {
    throw new Error(castEligibility.reason);
  }
  if (
    getSpellActionKind(spell) === "long-cast" &&
    allowTrackedLongCasting !== true &&
    allowWithoutRoom !== true
  ) {
    throw new Error(
      `${spell?.name || "This spell"} has a long casting time and cannot be resolved as a single combat action.`
    );
  }
  const baseAvailableSlotOptions = (Array.isArray(slotOptions) ? slotOptions : [])
    .filter((option) => option.kind !== "ritual" || (!combatActive && allowTrackedLongCasting));
  const defaultSpellcastingStats = providedSpellcastingStats ||
    resolveCharacterSpellcastingStats(character, spell);
  const availableSlotOptions = baseAvailableSlotOptions.map((option) => {
    const sourceStats = providedSpellcastingStats ||
      resolveCharacterSpellcastingStats(character, spell, {
        sourceId: option?.castingSourceId || ""
      });
    return {
      ...option,
      spellcastingModifier: sourceStats.spellcastingModifier,
      spellSaveDc: sourceStats.spellSaveDc,
      spellAttackBonus: sourceStats.spellAttackBonus
    };
  });
  if (
    Number(spell?.level) > 0 &&
    !availableSlotOptions.some((option) => Number(option?.remaining) > 0) &&
    allowWithoutRoom !== true
  ) {
    throw new Error(
      combatActive && (Array.isArray(slotOptions) ? slotOptions : [])
        .some((option) => option.kind === "ritual")
        ? "Ritual casting is unavailable during active initiative."
        : "No eligible spell resource remains."
    );
  }

  if (!instruction.supported && !canDeclareGuidedSpell(spell)) {
    throw new Error(instruction.reason);
  }

  mapInteractionController.cancel("spell-start");
  cancelActiveSpellCasting({clearTemplate:true,lifecycleMessage:"Spell targeting replaced by another spell."});
  activeSpellInteractionRelease = mapInteractionController.acquire({
    id: "spell-targeting",
    label: `${spell?.name || "Spell"} targeting`,
    cancel: () => cancelActiveSpellCasting({
      clearTemplate: true,
      releaseInteraction: false
    })
  });

  resetSpellPreviewVfxState({
    clearSpell: true
  });

  if (activeMainScreenName !== "battle") {
    navigateMainScreen("battle");
  } else {
    closeBattleMapMenus();
  }
  let linkedToken = null;

  try {
    linkedToken = casterToken || (
      casterTokenId
        ? (tokenSystem?.getRoomTokens?.() || []).find((token) => token.id === casterTokenId) || null
        : allowWithoutRoom === true
        ? tokenSystem
            ?.getCharacterLinkedToken?.(
              characterId
            ) || null
        : await tokenSystem
            ?.loadCharacterLinkedToken?.(
              characterId, {requireControl:true}
            )
    );

    if (allowWithoutRoom !== true) {
      tokenSystem?.render?.(
        currentRoomData || {}
      );
    }
  } catch (error) {
    activeSpellInteractionRelease?.();
    activeSpellInteractionRelease = null;
    if (allowWithoutRoom !== true && !casterTokenId) {
      navigateMainScreen(
        "characterCreator"
      );
    }
    throw error;
  }
  battleMapTemplates?.refresh();

  let tokenElement =
    (
      (casterTokenId || linkedToken?.id)
        ? Array.from(
            E.tokenLayer?.querySelectorAll(
              ".hg-token[data-token-id]"
            ) || []
          ).find((element) => (
            element.dataset.tokenId ===
              (casterTokenId || linkedToken.id)
          ))
        : null
    ) ||
    (characterId ? findRenderedCharacterToken(characterId) : null);

  if (!tokenElement) {
    activeSpellInteractionRelease?.();
    activeSpellInteractionRelease = null;
    if (allowWithoutRoom !== true && !casterTokenId) {
      navigateMainScreen(
        "characterCreator"
      );
    }
    throw new Error(
      casterTokenId
        ? "The monster's linked token is no longer on this map."
        : "Create or synchronize this character's linked token on the current map before targeting a spell."
    );
  }

  if(allowWithoutRoom!==true&&characterId&&character?.visibility!=='dm'&&linkedToken?.visibility!=='dm'&&getWeaponCantripProfile(spell)){
    const roomCode=currentRoomCode,userUid=currentUser?.uid,dialog=openWeaponCantripCastChoice({spell,character,slotOptions:availableSlotOptions,tokens:tokenSystem.getRoomTokens(),casterToken:linkedToken});activeGuidedSpellDeclaration=dialog;
    const chosen=await dialog.result;if(activeGuidedSpellDeclaration===dialog)activeGuidedSpellDeclaration=null;
    if(!chosen){cancelActiveSpellCasting({clearTemplate:true});return {state:'cancelled'};}
    if(!chosen.manual){
      try{
        if(currentRoomCode!==roomCode||currentUser?.uid!==userUid)throw Error('The room or account changed.');
        const request=createWeaponCantripRequest({id:crypto.randomUUID(),spell,character:{...character,id:characterId},slot:chosen.slot,casterToken:linkedToken,targetToken:chosen.targetToken,choice:chosen.choice,context:gameplayEffectContext(),mapId:currentMapId||''});
        const paid=await onConfirmCast({...chosen.slot,outcomeRequest:request},{casterToken:linkedToken});const panel=ensureSpellOutcomePanel();panel.connect();panel.refresh();panel.revealRequest(request.id);return paid;
      }finally{cancelActiveSpellCasting({clearTemplate:true});}
    }
  }
  if(allowWithoutRoom!==true&&characterId&&character?.visibility!=='dm'&&linkedToken?.visibility!=='dm'&&(getHeldWeaponProfile(spell)||getChargedProjectileProfile(spell))){
    try{
      if(!characterId||linkedToken?.linkedCharacterId!==characterId||linkedToken?.visibility==='dm')throw Error('This object-enchantment workflow currently requires a public linked character. Resolve other casters with the DM.');
      const roomCode=currentRoomCode,userUid=currentUser?.uid,dialog=getChargedProjectileProfile(spell)?openChargedProjectileCastChoice({spell,slotOptions:availableSlotOptions}):openHeldWeaponCastChoice({spell,character,slotOptions:availableSlotOptions,worldTime:currentRoomData?.worldTime});activeGuidedSpellDeclaration=dialog;
      const selection=await dialog.result;if(activeGuidedSpellDeclaration===dialog)activeGuidedSpellDeclaration=null;if(!selection)return {state:'cancelled',message:'Weapon spell cancelled; nothing spent.'};
      if(currentRoomCode!==roomCode||currentUser?.uid!==userUid)throw Error('The room or account changed.');
      const result=await onConfirmCast(selection,{casterToken:linkedToken});if(getChargedProjectileProfile(spell)){const panel=ensureSpellOutcomePanel();panel.connect();panel.refresh();panel.revealProjectiles();}return result;
    }finally{cancelActiveSpellCasting({clearTemplate:true});}
  }
  let guidedAlternativeId='';
  const alternativeBehavior=getSpellOutcomeSupport(spell);
  if(allowWithoutRoom!==true&&alternativeBehavior.supported&&alternativeBehavior.guidedAlternatives&&isPublicGuidedSpellContext({source:character,sourceToken:linkedToken})){
    const casterIdentity=token=>JSON.stringify([token?.id,token?.linkedCharacterId,token?.linkedMonsterId||token?.linkedMonster?.id,token?.sceneId,token?.floorId,token?.visibility,token?.x,token?.y,token?.elevation]),originalCaster=casterIdentity(linkedToken);
    const choiceScope=JSON.stringify([currentRoomCode,currentUser?.uid,currentMapId,floorSystem?.getState?.().sceneId,floorSystem?.getState?.().floorId]),choiceDialog=openSpellGuidedAlternativeChoice({spell});activeGuidedSpellDeclaration=choiceDialog;
    const choice=await choiceDialog.result;if(activeGuidedSpellDeclaration===choiceDialog)activeGuidedSpellDeclaration=null;
    if(!choice){activeSpellInteractionRelease?.();activeSpellInteractionRelease=null;return {state:'cancelled',message:'Spell selection cancelled; no resource was spent.'};}
    const currentCaster=(tokenSystem?.getRoomTokens?.()||[]).find(row=>row.id===linkedToken?.id),currentElement=Array.from(E.tokenLayer?.querySelectorAll('.hg-token[data-token-id]')||[]).find(row=>row.dataset.tokenId===linkedToken?.id);
    if(choiceScope!==JSON.stringify([currentRoomCode,currentUser?.uid,currentMapId,floorSystem?.getState?.().sceneId,floorSystem?.getState?.().floorId])||!currentCaster||originalCaster!==casterIdentity(currentCaster)||!currentElement){activeSpellInteractionRelease?.();activeSpellInteractionRelease=null;throw Error('The caster, account, map or location changed. Choose this spell again.');}
    linkedToken=currentCaster;tokenElement=currentElement;
    guidedAlternativeId=choice.alternativeId;
  }

  activeSpellActionLifecycle = {
    actionKey,
    actionAttemptId,
    sourceTokenId: tokenElement.dataset.tokenId || linkedToken?.id || "",
    actorName: casterName || character?.identity?.name || character?.name || tokenElement.dataset.tokenName || "Token",
    actionName: spell?.name || "Spell"
  };
  dispatchCombatActionLifecycle(
    activeSpellActionLifecycle,
    "targeting",
    `${spell?.name || "Spell"} targeting started.`
  );

  if(guidedAlternativeId||!instruction.supported&&canDeclareGuidedSpell(spell)||(!characterId||linkedToken?.visibility==='dm'||character?.visibility==='dm')&&(getHeldWeaponProfile(spell)||getChargedProjectileProfile(spell))){
    const capturedRoom=currentRoomCode,capturedUser=currentUser?.uid,capturedMap=currentMapId,capturedToken=linkedToken;
    const source=capturedToken?.linkedCharacterId?{kind:'characters',id:capturedToken.linkedCharacterId}:{kind:'monsters',id:capturedToken?.linkedMonsterId||capturedToken?.linkedMonster?.id};
    const lifecycle=activeSpellActionLifecycle,declarationId=globalThis.crypto.randomUUID(),sharedDeclaration=isPublicGuidedSpellContext({source:character,sourceToken:capturedToken});
    const declarationDialog=openGuidedSpellDeclaration({spell,alternativeId:guidedAlternativeId,shared:sharedDeclaration,slotOptions:availableSlotOptions,tokens:tokenSystem?.getRoomTokens?.()||[],onConfirm:async({slot,declaration,tokens})=>{
      if(currentRoomCode!==capturedRoom||currentUser?.uid!==capturedUser||currentMapId!==capturedMap)throw Error('The room, account or map changed. Close this declaration and select the spell again.');
      const actualCaster=(tokenSystem?.getRoomTokens?.()||[]).find(row=>row.id===capturedToken?.id),actorKey=actualCaster?.linkedCharacterId?'characters:'+actualCaster.linkedCharacterId:actualCaster?.linkedMonsterId||actualCaster?.linkedMonster?.id?'monsters:'+(actualCaster.linkedMonsterId||actualCaster.linkedMonster.id):'';
      if(actorKey!==source.kind+':'+source.id||isPublicGuidedSpellContext({source:character,sourceToken:actualCaster})!==sharedDeclaration||String(actualCaster.sceneId||'')!==String(capturedToken.sceneId||'')||String(actualCaster.floorId||'')!==String(capturedToken.floorId||''))throw Error('The casting creature or its location changed. Select the spell again.');
      const actualTargets=tokens.map(token=>{const current=(tokenSystem?.getRoomTokens?.()||[]).find(row=>row.id===token.id);if(!current||current.visibility==='dm')throw Error('A declared public target changed. Review the declaration.');return current;});
      if(!sharedDeclaration){if(currentRoomData?.dmUid!==currentUser?.uid)throw Error('Only the DM can confirm a private spell.');return onConfirmCast({...slot},{casterToken:actualCaster});}
      const outcomeRequest=createGuidedSpellCast({id:declarationId,spell,alternativeId:guidedAlternativeId,source,sourceToken:{...actualCaster,...(source.kind==='monsters'?{linkedMonsterId:source.id}:{})},targets:actualTargets,resourceSelection:slot,requesterUid:capturedUser,castingStats:{ability:slot.spellcastingAbility||(source.kind==='monsters'?String(character?.spellcasting?.ability||'int').toLowerCase():''),modifier:slot.spellcastingModifier??null,saveDc:slot.spellSaveDc??null,attackBonus:slot.spellAttackBonus??null},declaration,context:{roomCode:capturedRoom,mapId:capturedMap,sceneId:actualCaster.sceneId||'',floorId:actualCaster.floorId||''},castingContext:gameplayEffectContext()});
      return onConfirmCast({...slot,outcomeRequest},{casterToken:actualCaster});
    }});
    activeGuidedSpellDeclaration=declarationDialog;
    void declarationDialog.result.then(result=>{
      if(activeGuidedSpellDeclaration===declarationDialog){activeGuidedSpellDeclaration=null;activeSpellInteractionRelease?.();activeSpellInteractionRelease=null;}
      dispatchCombatActionLifecycle(lifecycle,result.state==='confirmed'?'confirmed':'cancelled',result.state==='confirmed'?(sharedDeclaration?spell.name+' cast; waiting for the DM.':'Private spell cast; resolve the outcome manually. No shared result was recorded.'):'Spell declaration cancelled; no resource was spent.');
      if(result.state==='confirmed'&&sharedDeclaration){const panel=ensureSpellOutcomePanel();panel.connect();panel.refresh();}
    }).catch(error=>{console.error('Spell declaration presentation failed:',error);combatActionBarSystem?.setStatus?.('The cast was saved, but its results panel could not refresh. Reopen Spell results.','error');});
    return {state:'targeting',message:spell.name+': declare its target and intended effect, then confirm.'};
  }

  activeSpellCastingCasterElevationFeet =
    normalizeElevation(
      linkedToken?.elevation ??
      tokenElement.dataset.tokenElevation
    );
  if (E.rulerStartElevationInput) {
    E.rulerStartElevationInput.value =
      String(
        activeSpellCastingCasterElevationFeet
      );
  }

  const castingScope = JSON.stringify([currentRoomCode, currentMapId, floorSystem?.getState?.().sceneId, floorSystem?.getState?.().floorId]);
  activeSpellCastingConfirm =
    typeof onConfirmCast === "function"
      ? onConfirmCast
      : () => true;
  const effectiveCastingLevel = casterLevel !== null && casterLevel !== undefined && String(casterLevel).trim() !== "" && Number.isFinite(Number(casterLevel))
    ? Math.max(1,Math.round(Number(casterLevel))) : getCharacterLevel(character);
  const outcomeRequestId = globalThis.crypto.randomUUID();
  activeSpellOutcomeRequestId = "";
  E.spellCastingPanel?.classList.remove("is-aiming");
  if(E.spellCastingIntentInput)E.spellCastingIntentInput.value="";
  const commandProfile=getSpellOutcomeSupport(spell).command;if(commandProfile)activeCommandCastingControls=createCommandCastingControls({document,root:E.spellCastingPanel,profile:commandProfile,onChange:renderSpellCastingPanel});
  if(isPublicGuidedSpellContext({source:character,sourceToken:linkedToken}))activeMappedGuidedDeclarationControls=createMappedGuidedDeclarationControls({root:E.spellCastingPanel,intentInput:E.spellCastingIntentInput,spell,getTokens:()=>tokenSystem?.getRoomTokens?.()||[],getWeaponHitContext:()=>{const sourceToken=(tokenSystem?.getRoomTokens?.()||[]).find(row=>row.id===linkedToken?.id),latest=(characterCreatorSystem?.getState?.().characterCache||[]).find(row=>row.id===characterId)||character;return{room:currentRoomData,sourceToken,requests:(sourceToken?.linkedCharacterId?latest?.combat:latest?.spellcasting)?.spellOutcomes||[]};},onChange:renderSpellCastingPanel});
  spellOutcomePanelSystem?.collapse();
  activeSpellCastingSession =
    createSpellCastingSession({
      onConfirm: ({ slot, target, casterToken }) => {
        const latestScope = JSON.stringify([currentRoomCode, currentMapId, floorSystem?.getState?.().sceneId, floorSystem?.getState?.().floorId]);
        if (latestScope !== castingScope) throw new Error("The map or floor changed while targeting. Cancel and choose targets again.");
        let outcomeRequest = currentRoomCode && currentUser?.uid ? createSpellOutcomeRequest({
          id: outcomeRequestId, spell, slot, target,
          casterToken: tokenSystem?.getRoomTokens?.().find(t=>t.id===casterToken?.id) || casterToken,
          tokens: tokenSystem?.getRoomTokens?.() || [],
          characterLevel: effectiveCastingLevel,
          ...defaultSpellcastingStats, castingContext: gameplayEffectContext(), mapId: currentMapId,
          areaMetrics: getSpellMapMetrics(),commandChoice:activeCommandCastingControls?.value()??null
        }) : null;
        const behavior=getSpellOutcomeSupport(spell);
        if(currentRoomCode&&currentUser?.uid&&!behavior.supported&&behavior.errors.length===0&&behavior.presets.length===1&&behavior.presets[0]==='manual'){
          const actualCaster=tokenSystem?.getRoomTokens?.().find(token=>token.id===casterToken?.id)||casterToken,allTokens=tokenSystem?.getRoomTokens?.()||[];
          const selectedTokens=(target.affectedTokens||[]).map(captured=>{const token=allTokens.find(row=>row.id===captured.id);if(!token)throw new Error('A declared spell target no longer exists.');return token;});
          const source=actualCaster?.linkedCharacterId?{kind:'characters',id:actualCaster.linkedCharacterId}:{kind:'monsters',id:actualCaster?.linkedMonsterId||actualCaster?.linkedMonster?.id};
          const bounds=battleMapTemplates?.getOverlayElement()?.getBoundingClientRect(),anchor=target.geometry?.anchor,point=anchor&&bounds?.width&&bounds?.height?{x:anchor.x/bounds.width*100,y:anchor.y/bounds.height*100,elevation:activeSpellCastingCasterElevationFeet}:null;
          const shared=isPublicGuidedSpellContext({source:character,sourceToken:actualCaster,targets:selectedTokens});
          const options={spell,sourceToken:actualCaster,selectedTokens,tokens:allTokens,point,intent:E.spellCastingIntentInput?.value?.trim()||''};
          const prepared=shared?(activeMappedGuidedDeclarationControls?.build(options)||buildMappedGuidedDeclaration(options)):null;
          outcomeRequest=shared?createGuidedSpellCast({id:outcomeRequestId,spell,source,sourceToken:{...actualCaster,...(source.kind==='monsters'?{linkedMonsterId:source.id}:{})},targets:prepared.targets,resourceSelection:slot,requesterUid:currentUser.uid,
            castingStats:{ability:slot.spellcastingAbility||(source.kind==='monsters'?String(character?.spellcasting?.ability||'int').toLowerCase():''),modifier:slot.spellcastingModifier??null,saveDc:slot.spellSaveDc??null,attackBonus:slot.spellAttackBonus??null},
            declaration:prepared.declaration,...(prepared.turnBuffReview?{turnBuffReview:prepared.turnBuffReview}:{}),...(prepared.weaponHitSpellTrigger?{weaponHitSpellTrigger:prepared.weaponHitSpellTrigger}:{}),
            context:{roomCode:currentRoomCode,mapId:currentMapId,sceneId:actualCaster?.sceneId||'',floorId:actualCaster?.floorId||''},castingContext:gameplayEffectContext()}):null;
        }
        activeSpellOutcomeRequestId = outcomeRequest?.id || "";
        return activeSpellCastingConfirm({
          ...(outcomeRequest ? {outcomeRequest} : {}),
          kind: slot.kind,
          level: slot.level,
          sourceId: slot.sourceId,
          castingSourceId: slot.castingSourceId
        },{casterToken});
      },
      onConfirmed: handleConfirmedSpellVfx
    });
  activeSpellCastingSession.begin({
    spell,
    instruction,
    character,
    characterId,
    characterName:
      casterName || character?.identity?.name ||
      character?.name,
    casterToken:
      linkedToken || {
        id: tokenElement.dataset.tokenId,
        name:
          tokenElement.dataset.tokenName ||
          "Linked token",
        elevation: normalizeElevation(
          tokenElement.dataset.tokenElevation
        )
      },
    slotOptions: availableSlotOptions,
    sourceFeedback: skipCastEligibility ? [] : getCharacterSpellcastingSourceOptions(character, spell, { includeUnavailable: true }).filter((source) => !source.normal),
    characterLevel: effectiveCastingLevel,
    spellcastingModifier: defaultSpellcastingStats.spellcastingModifier,
    spellSaveDc: defaultSpellcastingStats.spellSaveDc,
    spellAttackBonus: defaultSpellcastingStats.spellAttackBonus
  });

  activeSpellTemplateInstruction =
    instruction;
  if (E.spellTemplateSelect) {
    E.spellTemplateSelect.value =
      instruction.spellId;
  }
  syncBattleMapTemplateControls(
    instruction.templateShape
  );
  if (E.templateSizeInput) {
    E.templateSizeInput.value =
      String(instruction.sizeFeet);
  }
  if (E.templateWidthInput) {
    E.templateWidthInput.value =
      String(instruction.widthFeet);
  }
  if (E.templateHeightInput) {
    E.templateHeightInput.value =
      String(instruction.heightFeet);
  }

  battleMapRuler?.setEnabled(false);
  battleMapTemplates.setShape(
    instruction.templateShape
  );
  battleMapTemplates.setOptions({
    sizeFeet: instruction.sizeFeet,
    directionalCube:instruction.directionalCube===true,
    widthFeet: instruction.widthFeet,
    heightFeet: instruction.heightFeet,
    elevationFeet:
      instruction.targetType === "point"
        ? getRulerElevations()
            .endElevationFeet
        : activeSpellCastingCasterElevationFeet
  });
  battleMapTemplates.setEnabled(true);
  battleMapTemplates.refresh();
  activeSpellCastingCasterPoint =
    getCastingCasterPoint(
      tokenElement
    );

  if (
    activeSpellCastingCasterPoint &&
    instruction.targetType !== "point"
  ) {
    battleMapTemplates.setAnchorPoint(
      activeSpellCastingCasterPoint,
      {
        locked: true,
        confirm:
          instruction.targetType ===
            "self" &&
          instruction.templateShape !==
            "cone" &&
          instruction.templateShape !==
            "line"
      }
    );
  }

  renderSpellCastingPanel();
  return true;
}

function getActiveSpellTemplateStatus() {
  if (!activeSpellTemplateInstruction) {
    return "";
  }
  return `${
    formatSpellTemplateInstruction(
      activeSpellTemplateInstruction
    )
  }. Preview only — no spell slot is spent. `;
}

function updateBattleMapCompactHint() {
  const hint = $("battleMapHint");
  if (!hint) return;
  const ruler = battleMapRuler?.getState();
  const template = battleMapTemplates?.getState();
  const preview = activeSpellPreviewSession?.getState();
  let message = "";
  if (ruler?.enabled) {
    message = ruler.measurement ? `${ruler.label} · ${formatMapSquares(ruler.measurement.squares)}`
      : "Ruler · Drag to measure";
  } else if (template?.enabled && preview) {
    message = `${activeSpellPreviewSpell?.name || "Spell preview"} · ${formatSpellPreviewStatus(preview)}`;
  } else if (template?.enabled) {
    message = template.phase === "confirmed" ? `${template.label} locked`
      : template.phase === "aiming" ? "Template · Aim, then click to lock"
      : "Template · Click to place";
  }
  if (hint.textContent !== message) text(hint, message);
  hint.classList.toggle("hidden", !message);
}

function updateBattleMapTemplateUi(state) {
  const preview = activeSpellPreviewSession?.getState();
  const affectedTokens =
    updateAffectedTokenHighlights(
      state.enabled && !preview
        ? state.geometry
        : null
    );
  const affectedStatus =
    formatAffectedTokenStatus(
      affectedTokens
    );
  const spellStatus =
    getActiveSpellTemplateStatus();

  if (!preview) syncActiveSpellCastingTarget(state, affectedTokens);
  updateSpellPreviewVfxControls(state);

  if (E.templateToggleButton) {
    E.templateToggleButton.textContent =
      state.enabled
        ? "Template: On"
        : "Template: Off";
    E.templateToggleButton.setAttribute(
      "aria-pressed",
      String(state.enabled)
    );
  }

  if (E.templateClearButton) {
    E.templateClearButton.disabled =
      !state.enabled || (!state.geometry && !preview?.previewCasterPoint);
  }

  if (!E.templateStatus) return;

  if (preview && state.enabled) {
    text(E.templateStatus, `${spellStatus}${formatSpellPreviewStatus(preview)}`);
    return;
  }

  if (!state.enabled) {
    text(
      E.templateStatus,
      `${spellStatus}Turn on templates to preview a 2D shape or a sphere, cylinder, or cube with elevation.`
    );
    return;
  }

  if (!state.geometry) {
    text(
      E.templateStatus,
      state.shape === "cone" || state.shape === "line"
        ? `${spellStatus}Move over the map and click the effect's starting point.`
        : `${spellStatus}Move over the map to preview the shape, then click to lock it.`
    );
    return;
  }

  if (state.phase === "aiming") {
    text(
      E.templateStatus,
      `${spellStatus}${state.label} — move to aim, then click again to lock it. ${affectedStatus}`
    );
    return;
  }

  if (state.phase === "confirmed") {
    text(
      E.templateStatus,
      `${spellStatus}${state.label} locked. Use Clear Template to place another. ${affectedStatus}`
    );
    return;
  }

  text(
    E.templateStatus,
    `${spellStatus}${state.label} — click to lock it. ${affectedStatus}`
  );
}

function getCustomSpellPreviewOptions() {
  const characters = characterCreatorSystem?.getState?.().characterCache || [];
  const draft = characterCreatorSystem?.getDraft?.();
  const roomCharacters = customSpellPreviewRoomCode === currentRoomCode
    ? customSpellPreviewCharacters
    : [];
  return [...new Map([...roomCharacters, ...characters, draft].flatMap(character => character?.magic?.customSpells || [])
    .filter(spell => spell?.id && spell?.name).map(spell => [spell.id, spell])).values()];
}

async function loadRoomCustomSpellPreviewOptions() {
  const roomCode = currentRoomCode;
  if (!roomCode) {
    customSpellPreviewRoomCode = "";
    customSpellPreviewCharacters = [];
    return getCustomSpellPreviewOptions();
  }
  try {
    const snapshot = await getDocs(collection(db, "rooms", roomCode, "characters"));
    if (currentRoomCode !== roomCode) return getCustomSpellPreviewOptions();
    customSpellPreviewRoomCode = roomCode;
    customSpellPreviewCharacters = snapshot.docs.map(character => character.data());
  } catch (error) {
    if (customSpellPreviewRoomCode !== roomCode) {
      customSpellPreviewRoomCode = "";
      customSpellPreviewCharacters = [];
    }
    console.warn("Could not refresh custom spells for the battle-map picker.", error);
  }
  return getCustomSpellPreviewOptions();
}

function syncCustomSpellPreviewOptions(spells = getCustomSpellPreviewOptions()) {
  if (!E.spellTemplateSelect) return;
  const old = E.spellTemplateSelect.querySelector('optgroup[data-custom-spells]');
  const signature = JSON.stringify(spells.map(spell => [spell.id, spell.name]));
  if (old?.dataset.signature === signature) return;
  const selection = E.spellTemplateSelect.value;
  old?.remove();
  if (spells.length) {
    const group = document.createElement("optgroup"); group.label = "Custom spells";
    group.dataset.customSpells = "true"; group.dataset.signature = signature;
    for (const spell of spells) group.append(new Option(spell.name, spell.id));
    E.spellTemplateSelect.append(group);
  }
  E.spellTemplateSelect.value = selection;
}

async function loadSelectedSpellTemplate() {
  if (currentIsDM !== true || spellPreviewLoading) return;
  cancelActiveSpellCasting({
    clearTemplate: false
  });
  resetSpellPreviewVfxState({
    clearSpell: true
  });
  const spellId = String(
    E.spellTemplateSelect?.value || ""
  ).trim();

  if (!spellId) {
    activeSpellTemplateInstruction = null;
    updateBattleMapTemplateUi(
      battleMapTemplates.getState()
    );
    return;
  }

  spellPreviewLoading = true;
  const generation = spellPreviewGeneration;
  if (E.loadSpellTemplateButton) {
    E.loadSpellTemplateButton.disabled = true;
    E.loadSpellTemplateButton.textContent =
      "Loading Spell…";
  }

  try {
    const { getDefaultSpellById } = await import(
      "./data/defaultSpells.js?v=stage8-20260826"
    );
    const spell = getCustomSpellPreviewOptions().find(spell => spell.id === spellId) || getDefaultSpellById(spellId);
    if (currentIsDM !== true || E.spellTemplateSelect?.value !== spellId ||
        generation !== spellPreviewGeneration) return;
    const instruction =
      createSpellTemplateInstruction(spell, {
        allowTouchPreview: true, vfxPreview: getSpellVfxProfile(spellId)?.preview
      });

    if (!instruction.supported) {
      activeSpellTemplateInstruction = null;
      text(
        E.templateStatus,
        instruction.reason
      );
      return;
    }

    if (battleMapVfx?.getState().mode !== "off") {
      await preloadCantripSprites(spellId, { lightningVariant: E.lightningVfxTestSelect?.value });
    }
    if (currentIsDM !== true || E.spellTemplateSelect?.value !== spellId ||
        generation !== spellPreviewGeneration) return;
    activeSpellTemplateInstruction = instruction;
    activeSpellPreviewSpell = spell;
    activeSpellPreviewSession = createSpellPreviewSession({
      spell, instruction, getMetrics: getSpellPreviewMetrics
    });
    if (E.templateShapeSelect) {
      E.templateShapeSelect.value =
        instruction.templateShape;
    }
    syncBattleMapTemplateControls(
      instruction.templateShape
    );
    if (E.templateSizeInput) {
      E.templateSizeInput.value = String(
        instruction.sizeFeet
      );
    }
    if (E.templateWidthInput) {
      E.templateWidthInput.value = String(
        instruction.widthFeet
      );
    }
    if (E.templateHeightInput) {
      E.templateHeightInput.value = String(
        instruction.heightFeet
      );
    }

    battleMapRuler?.setEnabled(false);
    battleMapTemplates.setShape(
      instruction.templateShape
    );
    battleMapTemplates.setOptions({
      sizeFeet: instruction.sizeFeet,
      directionalCube:instruction.directionalCube===true,
      widthFeet: instruction.widthFeet,
      heightFeet: instruction.heightFeet,
      elevationFeet:
        activeSpellPreviewSession.getState().previewTargetElevation
    });
    battleMapTemplates.setEnabled(true);
    closeBattleMapMenus();
  } catch (error) {
    console.error(error);
    activeSpellTemplateInstruction = null;
    activeSpellPreviewSpell = null;
    activeSpellPreviewSession = null;
    text(
      E.templateStatus,
      "Spell preview could not be loaded."
    );
  } finally {
    spellPreviewLoading = false;
    if (E.loadSpellTemplateButton) {
      E.loadSpellTemplateButton.disabled = false;
      E.loadSpellTemplateButton.textContent =
        "Target Spell on Map";
    }
    updateSpellPreviewVfxControls();
  }
}

function initializeBattleMapTemplates() {
  if (
    battleMapTemplates ||
    !E.battleMapSurface
  ) {
    return battleMapTemplates;
  }

  syncBattleMapTemplateControls(
    getSelectedTemplateShape()
  );
  battleMapTemplates = createMapTemplateEngine({
    surface: E.battleMapSurface,
    // Saved token percentages belong to the viewer/board, which can extend
    // beyond a letterboxed image. Spell hit areas must use that same frame.
    getTargetElement: () => {
      const target=E.tokenLayer?.parentElement;
      return target===E.battleMapViewer||target===E.puzzleMapBoard?target:getActiveRulerTarget();
    },
    getPixelsPerSquare:
      getBattleMapGridPixelSize,
    getFeetPerSquare:
      getRulerFeetPerSquare,
    onStateChange:
      updateBattleMapTemplateUi
  });
  battleMapTemplates.connect();
  battleMapTemplates
    .getOverlayElement()
    ?.addEventListener(
      "pointerdown",
      handleSpellPreviewPointer,
      true
    );
  battleMapTemplates.getOverlayElement()?.addEventListener(
    "pointermove", handleSpellPreviewPointer, true
  );
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && activeSpellPreviewSession &&
        !event.target?.closest?.("input, textarea, select, [contenteditable]")) {
      event.stopImmediatePropagation();
      resetSelectedSpellPreview();
    }
  }, true);
  battleMapTemplates.setOptions(
    getBattleMapTemplateOptions()
  );
  document.addEventListener(
    "homebrewgod:tokens-rendered",
    function () {
      updateBattleMapTemplateUi(
        battleMapTemplates.getState()
      );
    }
  );

  E.templateToggleButton?.addEventListener(
    "click",
    function () {
      if (!battleMapTemplates.getState().enabled) {
        battleMapRuler?.setEnabled(false);
      }
      if (activeSpellPreviewSession) resetSpellPreviewVfxState();
      battleMapTemplates.toggle();
    }
  );

  E.templateClearButton?.addEventListener(
    "click",
    function () {
      if (activeSpellPreviewSession) {
        resetSelectedSpellPreview();
        return;
      }
      battleMapTemplates.clear();
    }
  );

  E.loadSpellTemplateButton?.addEventListener(
    "click",
    loadSelectedSpellTemplate
  );
  const presentationButton = $("editSpellPresentationButton");
  const presentationStatus = $("spellPresentationStatus");
  const syncPresentationButton = () => {
    const id = E.spellTemplateSelect?.value;
    const custom = getCustomSpellPreviewOptions().some(spell => spell.id === id);
    if (presentationButton) presentationButton.disabled = !currentUser || !id || custom;
    if (presentationStatus) presentationStatus.textContent = custom ? "Edit and save custom spell stages in Character Creator." : animationDocumentSession.presentation?.get(id)?.pendingSave ? "References changed. Open Spell Animations and Save Animation Setup to persist them." : id ? "Account-owned spell appearance; canonical spell rules are unchanged." : "";
  };
  E.spellTemplateSelect?.addEventListener("change", syncPresentationButton);
  animationDocumentSession.presentation?.subscribe(syncPresentationButton);
  presentationButton?.addEventListener("click", async () => {
    const id = E.spellTemplateSelect?.value, uid = currentUser?.uid;
    try {
      const { getDefaultSpellById } = await import("./data/defaultSpells.js?v=stage8-20260826");
      const spell = getDefaultSpellById(id);
      if (!uid || !spell || getCustomSpellPreviewOptions().some(custom => custom.id === id)) return;
      await animationDocumentSession.persistence?.load();
      const ready = await animationDocumentSession.presentation.load();
      if (!ready.ok) throw new Error(ready.message);
      const { openSpellAnimationPanel } = await import("./vfx/spellAnimationPanel.js");
      const saved = await openSpellAnimationPanel({ name: spell.name + " · account presentation", animations: animationDocumentSession.presentation.get(id)?.animations || {}, saveLabel: "Save Animation Setup", onSave: async stages => {
        if (currentUser?.uid !== uid) throw new Error("Your account changed. Reopen this spell setup.");
        await animationDocumentSession.presentation.save(id, stages);
      } });
      if (saved && presentationStatus) presentationStatus.textContent = "Saved spell animation setup for this account. It survives reload; canonical spell mechanics are unchanged.";
    } catch (error) { if (presentationStatus) presentationStatus.textContent = error.message; }
  });
  // The map picker previously contained only SRD spells, hiding saved custom
  // stage assignments. Reuse the character library/draft, not a second store.
  $("battleToolsMenu")?.addEventListener("toggle", async event => {
    if (!event.target.open || currentIsDM !== true) return;
    try { syncCustomSpellPreviewOptions(await loadRoomCustomSpellPreviewOptions()); }
    catch { /* Default spells remain available if character loading fails. */ }
  });

  E.spellTemplateSelect?.addEventListener(
    "change",
    function () {
      const hadPreview = Boolean(activeSpellPreviewSession);
      resetSpellPreviewVfxState({
        clearSpell: true
      });
      if (hadPreview) {
        activeSpellTemplateInstruction = null;
        battleMapTemplates.setEnabled(false);
      }
    }
  );

  E.resetSpellPreviewButton
    ?.addEventListener(
      "click",
      resetSelectedSpellPreview
    );

  E.playSpellPreviewVfxButton
    ?.addEventListener(
      "click",
      playSelectedSpellPreviewVfx
    );

  E.stopSpellPreviewVfxButton
    ?.addEventListener(
      "click",
      stopSelectedSpellPreviewVfx
    );

  E.lightningVfxTestSelect?.addEventListener("change", async () => {
    if (currentIsDM !== true || E.spellTemplateSelect?.value !== "lightning-bolt") return;
    battleMapVfxSequences?.clearPreviews();
    spellPreviewLoading = true;
    updateSpellPreviewVfxControls();
    try {
      await preloadCantripSprites("lightning-bolt", { lightningVariant: E.lightningVfxTestSelect.value });
    } finally {
      spellPreviewLoading = false;
      updateSpellPreviewVfxControls();
    }
  });

  E.spellCastingAimToggle?.addEventListener('click',()=>{E.spellCastingPanel?.classList.toggle('is-aiming');renderSpellCastingPanel();});
  E.confirmSpellCastButton
    ?.addEventListener(
      "click",
      confirmActiveSpellCast
    );

  E.spellCastingSlotSelect
    ?.addEventListener(
      "change",
      renderSpellCastingPanel
    );

  E.cancelSpellCastButton
    ?.addEventListener(
      "click",
      function () {
        cancelActiveSpellCasting();
      }
    );

  E.templateShapeSelect?.addEventListener(
    "change",
    function () {
      cancelActiveSpellCasting({
        clearTemplate: false
      });
      activeSpellTemplateInstruction = null;
      resetSpellPreviewVfxState({
        clearSpell: true
      });
      if (E.spellTemplateSelect) {
        E.spellTemplateSelect.value = "";
      }
      const shape = getSelectedTemplateShape();
      syncBattleMapTemplateControls(
        shape,
        { resetValues: true }
      );
      battleMapTemplates.setShape(shape);
      battleMapTemplates.setOptions(
        getBattleMapTemplateOptions()
      );
    }
  );

  const handleTemplateSizeInput = function () {
    battleMapTemplates.setOptions(
      getBattleMapTemplateOptions()
    );
  };
  const normalizeTemplateInputs = function () {
    const options = getBattleMapTemplateOptions();
    if (E.templateSizeInput) {
      E.templateSizeInput.value = String(
        options.sizeFeet
      );
    }
    if (E.templateWidthInput) {
      E.templateWidthInput.value = String(
        options.widthFeet
      );
    }
    if (E.templateHeightInput) {
      E.templateHeightInput.value = String(
        options.heightFeet
      );
    }
    battleMapTemplates.setOptions(options);
  };

  E.templateSizeInput?.addEventListener(
    "input",
    handleTemplateSizeInput
  );
  E.templateWidthInput?.addEventListener(
    "input",
    handleTemplateSizeInput
  );
  E.templateHeightInput?.addEventListener(
    "input",
    handleTemplateSizeInput
  );
  E.templateSizeInput?.addEventListener(
    "change",
    normalizeTemplateInputs
  );
  E.templateWidthInput?.addEventListener(
    "change",
    normalizeTemplateInputs
  );
  E.templateHeightInput?.addEventListener(
    "change",
    normalizeTemplateInputs
  );

  return battleMapTemplates;
}


// =====================================================
// APP SECTION 12A.3 — BATTLE-MAP VISUAL EFFECTS
// Presentation only: no spell resolution or game state lives here.
// =====================================================

function getInitialBattleMapVfxMode() {
  try {
    const stored = localStorage.getItem(
      BATTLE_VFX_MODE_STORAGE_KEY
    );
    const normalized = normalizeEffectsMode(
      stored
    );
    if (
      stored &&
      normalized === stored.trim().toLowerCase()
    ) {
      return normalized;
    }
  } catch {
    // Storage may be unavailable in privacy-restricted browsers.
  }

  return window.matchMedia?.(
    "(prefers-reduced-motion: reduce)"
  ).matches
    ? "reduced"
    : "full";
}

function setStoredBattleMapVfxMode(mode) {
  try {
    localStorage.setItem(
      BATTLE_VFX_MODE_STORAGE_KEY,
      mode
    );
  } catch {
    // The setting still applies for this page when storage is blocked.
  }
}

function createBattleMapCastingSequences(effectEngine) {
  battleMapAnimations ||= createAnimationWorkspace({ engine: effectEngine });
  battleMapAnimations.setContext();
  let legacyCount = 0, assignedCount = 0;
  const showState = () => E.battleMapSurface?.classList.toggle("is-playing-spell-vfx", legacyCount + assignedCount > 0);
  const sequences = createCastingSequenceSystem({
    effectEngine,
    onStateChange(state) {
      // Opacity hides the shape, labels, range line and caster/target markers.
      // Keep the hit layer and locked geometry intact throughout playback.
      legacyCount = state.activeCount; showState();
    }
  });
  sequences.setSoundEnabled(E.battleVfxSoundToggle?.checked !== false);
  return battleMapAnimations.wrapSequences(sequences, count => { assignedCount = count; showState(); });
}

function applyCombatCameraEffect(effect = {}) {
  const surface = E.battleMapSurface;
  if (!surface?.animate) return;
  const shake = Math.max(0, Math.min(1, Number(effect.shake) || 0));
  const zoom = Math.max(0.5, Math.min(2, Number(effect.zoom) || 1));
  const distance = Math.round(10 * shake);
  surface.animate(
    [
      { transform: "translate(0, 0) scale(1)" },
      { transform: `translate(${distance}px, ${-distance}px) scale(${zoom})` },
      { transform: `translate(${-distance}px, ${Math.round(distance / 2)}px) scale(${zoom})` },
      { transform: "translate(0, 0) scale(1)" }
    ],
    {
      duration: Math.max(0, Math.min(3000, Number(effect.durationMs) || 240)),
      easing: "ease-out"
    }
  );
}

function requestSummonPlacements(summon, context = {}) {
  const surface = E.battleMapSurface;
  if (!surface) return Promise.resolve([]);
  const placements = [];
  return new Promise((resolve) => {
    const cleanup = () => {
      surface.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKeyDown, true);
    };
    const finish = (value) => { cleanup(); resolve(value); };
    const onKeyDown = (event) => {
      if (event.key === "Escape") finish([]);
    };
    const onClick = (event) => {
      const rect = surface.getBoundingClientRect();
      const requested = {
        x: ((event.clientX - rect.left) / Math.max(1, rect.width)) * 100,
        y: ((event.clientY - rect.top) / Math.max(1, rect.height)) * 100
      };
      const surfaceRecord = context.target || context.source || {};
      const grid = context.grid || {};
      const free = findNearestFreeSummonPoint(requested, {
        tokens: [...(context.tokens || []), ...placements], grid, surface: surfaceRecord
      });
      const occupied = !free || Math.abs(free.x - requested.x) > 0.01 || Math.abs(free.y - requested.y) > 0.01;
      const override = summon.placement.allowDmOverride && event.shiftKey;
      if (summon.placement.preventOverlap && occupied && !summon.placement.nearestFree && !override) {
        text(E.templateStatus, "That area is occupied. Choose a free square or Shift-click for the allowed DM override.");
        return;
      }
      if (summon.placement.preventOverlap && !free && !override) return;
      const selected = summon.placement.preventOverlap && summon.placement.nearestFree && free && !override
        ? free
        : requested;
      placements.push({
        ...selected,
        mapMode: surfaceRecord.mapMode || null,
        tileKey: surfaceRecord.tileKey ?? null
      });
      if (placements.length >= summon.count) finish(placements);
      else text(E.templateStatus, `Place summon ${placements.length + 1} of ${summon.count}; Escape cancels.`);
    };
    surface.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKeyDown, true);
    text(E.templateStatus, `Place summon 1 of ${summon.count}; Escape cancels.`);
  });
}

async function applySummonInitiative(created, summon, context = {}) {
  if (!initiativeSystem || summon.initiative === "none") return;
  const tokens = created.map((entry) => entry.value).filter((entry) => entry?.id);
  for (const token of tokens) await initiativeSystem.addToken(token);
  const ids = tokens.map((token) => token.id);
  if (!ids.length) return;
  if (summon.initiative === "roll") {
    await initiativeSystem.rollInitiative(ids);
    return;
  }
  if (summon.initiative === "shared") {
    await initiativeSystem.rollInitiative([ids[0]]);
    const total = initiativeSystem.getState().initiativeOrder.find((entry) => entry.tokenId === ids[0])?.totalInitiative;
    for (const id of ids.slice(1)) await initiativeSystem.setInitiative(id, total);
    return;
  }
  const casterId = context.source?.id || context.source?.tokenId;
  const caster = initiativeSystem.getState().initiativeOrder.find((entry) => entry.tokenId === casterId);
  if (!caster) {
    await initiativeSystem.rollInitiative(ids);
    return;
  }
  for (const id of ids) await initiativeSystem.setInitiative(id, caster.totalInitiative);
  for (const [offset, id] of ids.entries()) {
    let state = initiativeSystem.getState();
    let index = state.initiativeOrder.findIndex((entry) => entry.tokenId === id);
    const casterIndex = state.initiativeOrder.findIndex((entry) => entry.tokenId === casterId);
    while (index > casterIndex + 1 + offset) {
      await initiativeSystem.moveTie(id, "up");
      state = initiativeSystem.getState();
      index = state.initiativeOrder.findIndex((entry) => entry.tokenId === id);
    }
  }
}

function ensureCombatPresentationSystem() {
  const engine = battleMapVfx || initializeBattleMapVfx();
  if (!engine) return null;
  battleMapAnimations ||= createAnimationWorkspace({ engine });
  if (!tokenAutomation) {
    tokenAutomation = createTokenAutomation({
      canMutate: () => currentIsDM === true,
      createToken: (command) => tokenSystem?.createAutomationToken?.(command),
      updateToken: (tokenId, command) => tokenSystem?.transformAutomationToken?.(tokenId, command),
      requestPlacements: requestSummonPlacements,
      afterSummon: applySummonInitiative,
      onRequest(command) {
        document.dispatchEvent(new CustomEvent("homebrewgod:token-automation-request", {
          detail: command
        }));
      }
    });
  }
  if (!battleMapCombatPresentation) {
    battleMapCombatPresentation = createCombatPresentationSystem({
      player: battleMapAnimations.player,
      library: battleMapAnimations.library,
      onCamera: applyCombatCameraEffect,
      onAutomation: ({ automation, request, targets }) => {
        const tokenRecord = (value) => {
          const tokenId = value?.dataset?.tokenId || value?.id || value?.tokenId;
          return tokenSystem?.getRoomTokens?.().find((token) => token.id === tokenId) || value;
        };
        const targetRecords = targets.map(tokenRecord);
        return tokenAutomation.execute(automation, {
          source: tokenRecord(request.source),
          target: targetRecords[0],
          targets: targetRecords,
          effectId: request.effectId,
          duration: request.effectDuration,
          createdByUid: currentUser?.uid || "",
          tokens: tokenSystem?.getRoomTokens?.() || [],
          grid: (() => {
            const rect = E.battleMapSurface?.getBoundingClientRect?.();
            const pixels = getBattleMapGridPixelSize();
            return {
              xPercent: rect?.width ? pixels / rect.width * 100 : 5,
              yPercent: rect?.height ? pixels / rect.height * 100 : 5
            };
          })()
        });
      },
      onWarning: (message) => text(E.templateStatus, message)
    });
  }
  return battleMapCombatPresentation;
}

function initializeBattleMapVfx() {
  if (
    battleMapVfx ||
    !E.battleMapSurface
  ) {
    return battleMapVfx;
  }

  const mode = getInitialBattleMapVfxMode();
  battleMapVfx = createBattleMapEffectEngine({
    surface: E.battleMapSurface,
    getTargetElement: getActiveRulerTarget,
    getScale: () => battleZoom,
    getTokenElement: (tokenId) => E.battleMapSurface.querySelector(
      `.hg-token[data-token-id="${CSS.escape(String(tokenId || ""))}"]`
    ),
    mode
  });
  battleMapVfxSequences =
    createBattleMapCastingSequences(battleMapVfx);
  battleMapVfx.connect();
  battleMapCombatVfx = createCombatSpriteTestControls({
    container: document.getElementById("combatVfxTestControl"),
    surface: E.battleMapSurface, engine: battleMapVfx,
    library: battleMapAnimations.library, bindings: battleMapAnimations.bindings,
    isSoundEnabled: () => E.battleVfxSoundToggle?.checked !== false
  });

  E.battleVfxSoundToggle?.addEventListener("change", () => {
    battleMapVfxSequences?.setSoundEnabled(E.battleVfxSoundToggle.checked);
  });

  let vfxDebugFrame = null;
  const debugInputs = [
    E.battleVfxDebugEnabledToggle,
    E.battleVfxDebugShadowToggle,
    E.battleVfxDebugZToggle,
    E.battleVfxDebugScaleToggle,
    E.battleVfxDebugSpriteToggle,
    E.battleVfxDebugParticleToggle,
    E.battleVfxDebugTrailToggle,
    E.battleVfxDebugGlowToggle,
    E.battleVfxDebugLayerToggle,
    E.battleVfxDebugLabelToggle
  ].filter(Boolean);
  function getVfxDebugOptions() {
    return {
      enabled: E.battleVfxDebugEnabledToggle?.checked === true,
      shadows: E.battleVfxDebugShadowToggle?.checked !== false,
      zAxis: E.battleVfxDebugZToggle?.checked !== false,
      scaling: E.battleVfxDebugScaleToggle?.checked !== false,
      sprites: E.battleVfxDebugSpriteToggle?.checked !== false,
      particles: E.battleVfxDebugParticleToggle?.checked !== false,
      trails: E.battleVfxDebugTrailToggle?.checked !== false,
      glows: E.battleVfxDebugGlowToggle?.checked !== false,
      layers: E.battleVfxDebugLayerToggle?.checked === true,
      labels: E.battleVfxDebugLabelToggle?.checked === true
    };
  }
  function renderVfxDebugReadout() {
    vfxDebugFrame = null;
    if (E.battleVfxDebugEnabledToggle?.checked !== true) return;
    const state = battleMapVfx?.getDebugState();
    const effects = state?.effects || [];
    if (E.battleVfxDebugReadout) {
      E.battleVfxDebugReadout.textContent = effects.length
        ? effects.map((effect) => [
            effect.id,
            `X ${effect.x.toFixed(1)} · Y ${effect.y.toFixed(1)} · Z ${effect.z.toFixed(1)}`,
            `${Math.round(effect.progress * 100)}% · frame ${effect.frame ?? "-"} · ${effect.layer}`
          ].join("\n")).join("\n\n")
        : "No active effects.";
    }
    vfxDebugFrame = requestAnimationFrame(renderVfxDebugReadout);
  }
  function syncVfxDebug() {
    battleMapVfx?.setDebugOptions(getVfxDebugOptions());
    if (E.battleVfxDebugEnabledToggle?.checked === true && vfxDebugFrame === null) {
      vfxDebugFrame = requestAnimationFrame(renderVfxDebugReadout);
    } else if (E.battleVfxDebugEnabledToggle?.checked !== true && vfxDebugFrame !== null) {
      cancelAnimationFrame(vfxDebugFrame);
      vfxDebugFrame = null;
    }
  }
  debugInputs.forEach((input) => input.addEventListener("change", syncVfxDebug));
  syncVfxDebug();

  if (E.battleVfxTestFireballButton) {
    const isDevelopment = ["localhost", "127.0.0.1", "::1"]
      .includes(location.hostname) || new URLSearchParams(location.search).has("smokeTest");
    E.battleVfxTestFireballButton.hidden = !isDevelopment;
    E.battleVfxTestFireballButton.addEventListener("click", () => {
      if (!isDevelopment) return;
      const target = getActiveRulerTarget();
      const rect = target?.getBoundingClientRect?.();
      const width = Math.max(240, rect?.width || 720);
      const height = Math.max(180, rect?.height || 480);
      battleMapVfxSequences?.play({
        spellId: "fireball",
        spellLevel: 3,
        intensity: 3,
        damageTypes: ["fire"],
        deliveryType: "burst",
        casterPoint: { x: width * .24, y: height * .56 },
        targetPoint: { x: width * .72, y: height * .56 },
        geometry: { shape: "sphere", bounds: { width: 160, height: 160 } },
        affectedTokens: []
      });
    });
  }

  if (E.battleVfxModeSelect) {
    E.battleVfxModeSelect.value = mode;
    E.battleVfxModeSelect.addEventListener(
      "change",
      function () {
        const selectedMode =
          battleMapVfx.setMode(
            E.battleVfxModeSelect.value
          );
        E.battleVfxModeSelect.value =
          selectedMode;
        setStoredBattleMapVfxMode(
          selectedMode
        );
        if (selectedMode === "off") {
          battleMapCombatVfx?.clear();
          battleMapAnimations?.clear();
          battleMapVfxSequences?.clear(
            "effects-off"
          );
        }
      }
    );
  }

  return battleMapVfx;
}


// =====================================================
// APP SECTION 12B — BATTLE MANAGER POLISH STYLES
// Keeps Battle Manager UI above map tokens
// =====================================================

function ensureBattleManagerPolishStyles() {
  if (document.getElementById("battleManagerPolishStyles")) {
    return;
  }

  const style = document.createElement("style");
  style.id = "battleManagerPolishStyles";

  style.textContent = `
    #battleTopBar {
      z-index: 8000;
    }

    #battleManagerBar {
      position: relative;
      z-index: 2100;
      max-width: none !important;
    }

    #battleManagerInner {
      position: relative;
      z-index: 2110;
      display: grid;
      gap: 10px;
    }

    #puzzleMapControls,
    #tokenBuilderControls,
    #creatorLauncherControls {
      position: relative;
      z-index: 2120;
      max-width: none !important;
    }

    #battleMapSurface {
      position: relative;
      z-index: 1;
      isolation: isolate;
    }

    #battleMapViewer,
    #puzzleMapBoard {
      position: relative;
      z-index: 2;
      isolation: isolate;
    }

    #puzzleMapBoard {
      --puzzle-tile-size: 320px;
      justify-content: safe center;
    }

    #puzzleMapControls .battleEditorInner,
    #tokenBuilderControls .battleEditorInner,
    #creatorLauncherControls .battleEditorInner {
      padding: 10px 12px 12px 12px !important;
    }

    #puzzleMapControls input[type="file"] {
      width: 260px !important;
      max-width: 100% !important;
      margin-right: 8px !important;
    }

    #puzzleMapControls button {
      width: auto !important;
      margin: 4px 4px 4px 0 !important;
      padding: 8px 11px !important;
      font-size: 14px !important;
    }

    #puzzleMapStatus {
      display: inline-block !important;
      margin: 6px 0 0 4px !important;
      vertical-align: middle !important;
    }

    #puzzleMapBoard.hidden {
      display: none !important;
    }

    #tokenLayer {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 300;
    }

    .hg-token.hg-token-combat-source {
      outline: 3px solid #60a5fa;
      outline-offset: 3px;
      filter: drop-shadow(0 0 9px rgba(96, 165, 250, 0.95));
    }

    .hg-token.hg-token-combat-target {
      outline: 3px solid #f97316;
      outline-offset: 3px;
      filter: drop-shadow(0 0 9px rgba(249, 115, 22, 0.95));
    }

    .map-tile {
      width: 320px;
      height: 320px;
      position: relative;
      overflow: hidden;
      background: #03040a;
      border: 1px solid rgba(120, 145, 255, 0.18);
      user-select: none;
      touch-action: none;
    }

    .map-tile img {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
      pointer-events: none;
      user-select: none;
    }

    .map-tile.is-active {
      outline: 3px solid rgba(88, 166, 255, 0.95);
      outline-offset: -3px;
      z-index: 3;
      box-shadow:
        inset 0 0 0 2px rgba(255, 255, 255, 0.22),
        0 0 24px rgba(88, 166, 255, 0.42);
    }

    .map-tile.puzzle-dragging {
      opacity: 0.72;
      z-index: 20;
      box-shadow:
        0 0 0 3px rgba(255, 255, 255, 0.20),
        0 0 30px rgba(157, 107, 255, 0.48);
    }

    .puzzle-tile-actions {
      position: absolute;
      left: 8px;
      right: 8px;
      bottom: 38px;
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      opacity: 1;
      pointer-events: auto;
      z-index: 6;
    }

    .puzzle-tile-actions button {
      width: auto !important;
      padding: 5px 8px !important;
      font-size: 12px !important;
      border-radius: 10px !important;
      margin: 0 !important;
      background: rgba(6, 9, 18, 0.88) !important;
      border-color: rgba(130, 160, 255, 0.38) !important;
    }

    .puzzle-tile-label {
      position: absolute;
      left: 8px;
      bottom: 8px;
      max-width: calc(100% - 16px);
      padding: 4px 8px;
      border-radius: 999px;
      color: white;
      background: rgba(0, 0, 0, 0.72);
      border: 1px solid rgba(255, 255, 255, 0.18);
      font-size: 12px;
      line-height: 1.2;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      pointer-events: none;
      z-index: 5;
    }

    .puzzle-grid-empty-cell {
      width: 320px;
      height: 320px;
      border: 1px dashed rgba(120, 145, 255, 0.10);
      background:
        linear-gradient(135deg, rgba(90, 120, 255, 0.035), rgba(157, 107, 255, 0.025));
    }

    @media (max-width: 900px) {
      #puzzleMapBoard {
        --puzzle-tile-size: 240px;
      }

      .map-tile,
      .puzzle-grid-empty-cell {
        width: 240px;
        height: 240px;
      }

      #puzzleMapControls input[type="file"],
      #puzzleMapControls button,
      #puzzleMapStatus {
        display: block !important;
        width: 100% !important;
        margin: 6px 0 !important;
      }
    }
  `;

  document.head.appendChild(style);
}

function syncBattleManagerVisibility() {
  const showDmTools = !!currentIsDM;
  const showCharacterCreatorLauncher = !!currentUser && !!currentRoomCode;
  const showBattleManager = showDmTools || showCharacterCreatorLauncher;

  if (E.battleManagerBar) {
    E.battleManagerBar.classList.toggle("hidden", !showBattleManager);
  }

  if (E.puzzleMapControls) {
    E.puzzleMapControls.classList.toggle("hidden", !showDmTools);
  }

  if (E.tokenBuilderControls) {
    E.tokenBuilderControls.classList.toggle("hidden", !showDmTools);
  }

  if (E.creatorLauncherControls) {
    E.creatorLauncherControls.classList.toggle(
      "hidden",
      !showCharacterCreatorLauncher
    );
  }

  if (E.openCharacterCreatorButton) {
    E.openCharacterCreatorButton.classList.toggle(
      "hidden",
      !showCharacterCreatorLauncher
    );
  }

  if (E.openMonsterCreatorButton) {
    E.openMonsterCreatorButton.classList.toggle("hidden", !showDmTools);
  }
}

function disablePuzzleButtons(disabled) {
  [
    E.addTileNorthButton,
    E.addTileSouthButton,
    E.addTileEastButton,
    E.addTileWestButton,
    E.centerPuzzleBoardButton
  ].forEach(function (button) {
    if (button) {
      button.disabled = !!disabled;
    }
  });
}


// =====================================================
// APP SECTION 12C — PUZZLE MAP DATA HELPERS
// =====================================================

function makeTileKey(x, y) {
  return String(x) + "," + String(y);
}

function parseTileKey(key) {
  const parts = String(key || "0,0").split(",");

  return {
    x: Number(parts[0]) || 0,
    y: Number(parts[1]) || 0
  };
}

function getPuzzleTiles(room) {
  if (!room || !Array.isArray(room.puzzleTiles)) {
    return [];
  }

  return room.puzzleTiles
    .filter(function (tile) {
      return tile && tile.url && tile.key;
    })
    .map(function (tile) {
      const parsed = parseTileKey(tile.key);

      const x = Number.isFinite(Number(tile.x)) ? Number(tile.x) : parsed.x;
      const y = Number.isFinite(Number(tile.y)) ? Number(tile.y) : parsed.y;

      return {
        ...tile,
        x,
        y,
        key: makeTileKey(x, y),
        name: tile.name || "Puzzle Tile",
        locked: tile.locked !== false
      };
    });
}

function mergeRoomWithPuzzleTileDocs(room) {
  const safeRoom = room || {};
  const legacyTiles = getPuzzleTiles(safeRoom);
  const shouldUseTileDocs =
    Array.isArray(latestPuzzleTiles) &&
    (latestPuzzleTiles.length > 0 ||
      legacyTiles.length === 0 ||
      hasMigratedLegacyPuzzleTiles);

  return {
    ...safeRoom,
    puzzleTiles: shouldUseTileDocs ? latestPuzzleTiles : legacyTiles
  };
}

function getPuzzleTileCollection(roomCode) {
  return collection(db, "rooms", roomCode, "puzzleTiles");
}

function getPuzzleTileDocument(roomCode, tileKey) {
  return doc(db, "rooms", roomCode, "puzzleTiles", tileKey);
}

function listenToPuzzleTiles(roomCode) {
  if (
    appRealtimeListeners.has(
      "puzzle-tiles",
      roomCode
    )
  ) {
    return false;
  }

  return appRealtimeListeners.connect(
    "puzzle-tiles",
    roomCode,
    ({ fail, isCurrent }) => onSnapshot(
      getPuzzleTileCollection(roomCode),
      { includeMetadataChanges: true },
      function (tilesSnap) {
      if (
        !isCurrent() ||
        currentRoomCode !== roomCode ||
        (
          activeMainScreenName !== "room" &&
          activeMainScreenName !== "battle"
        )
      ) {
        return;
      }

      persistenceMonitor.noteSnapshot(
        tilesSnap.metadata
      );

      if (tilesSnap.metadata.hasPendingWrites) {
        return;
      }

      const tiles = [];

      tilesSnap.forEach(function (tileDoc) {
        tiles.push({
          ...tileDoc.data(),
          key: tileDoc.data().key || tileDoc.id
        });
      });

      latestPuzzleTiles = getPuzzleTiles({ puzzleTiles: tiles });

      if (currentRoomData) {
        currentRoomData = mergeRoomWithPuzzleTileDocs(currentRoomData);
        renderPuzzleBoard(currentRoomData);
      }

      maybeMigrateLegacyPuzzleTilesToSubcollection();
    },
    function (error) {
      if (!isCurrent()) {
        return;
      }

      fail(error);
      text(E.puzzleMapStatus, "Could not load puzzle tiles: " + error.message);
      }
    )
  );
}

async function maybeMigrateLegacyPuzzleTilesToSubcollection(throwOnFailure = false) {
  if (isMigratingLegacyPuzzleTiles) {
    if (throwOnFailure && legacyPuzzleTileMigrationPromise) {
      await legacyPuzzleTileMigrationPromise;
    }

    return;
  }

  if (
    !currentRoomCode ||
    !currentIsDM ||
    !currentRoomData
  ) {
    return;
  }

  const legacyTiles = getPuzzleTiles(currentRoomData);

  if (
    legacyTiles.length === 0 ||
    (Array.isArray(latestPuzzleTiles) && latestPuzzleTiles.length > 0)
  ) {
    return;
  }

  const migrationRoomCode = currentRoomCode;

  isMigratingLegacyPuzzleTiles = true;
  legacyPuzzleTileMigrationPromise = (async function () {
    for (const tile of legacyTiles) {
      await setDoc(
        getPuzzleTileDocument(migrationRoomCode, tile.key),
        tile,
        { merge: true }
      );
    }

    await updateDoc(doc(db, "rooms", migrationRoomCode), {
      puzzleTiles: [],
      updatedAt: serverTimestamp()
    });

    latestPuzzleTiles = legacyTiles;
    hasMigratedLegacyPuzzleTiles = true;

    if (currentRoomCode === migrationRoomCode && currentRoomData) {
      currentRoomData = {
        ...currentRoomData,
        puzzleTiles: legacyTiles
      };
    }
  })();

  try {
    await legacyPuzzleTileMigrationPromise;
  } catch (error) {
    console.warn("Could not migrate puzzle tiles to subcollection:", error);

    if (throwOnFailure) {
      throw error;
    }
  } finally {
    isMigratingLegacyPuzzleTiles = false;
    legacyPuzzleTileMigrationPromise = null;
  }
}

async function ensurePuzzleTilesStoredInSubcollection() {
  await maybeMigrateLegacyPuzzleTilesToSubcollection(true);
}

function getPuzzleViewMode(room) {
  return ["focus", "single"].includes(room?.puzzleViewMode)
    ? room.puzzleViewMode
    : "board";
}

function getActivePuzzleTile(room) {
  const tiles = getPuzzleTiles(room || {});

  if (tiles.length === 0) {
    return null;
  }

  const activeKey = room && room.activePuzzleTileKey;

  const activeTile = tiles.find(function (tile) {
    return tile.key === activeKey;
  });

  return activeTile || tiles[0];
}

function puzzleTileToCurrentMap(tile) {
  if (!tile) {
    return null;
  }

  return {
    id: tile.key,
    name: tile.name || "Puzzle Tile",
    url: tile.url,
    publicId: tile.publicId || null,
    deleteToken: tile.deleteToken || null,
    deleteTokenCreatedAtMillis: tile.deleteTokenCreatedAtMillis || null,
    savedToLibrary: false,
    puzzleTileKey: tile.key
  };
}

function getPuzzleBounds(tiles) {
  if (!tiles.length) {
    return {
      minX: 0,
      maxX: 0,
      minY: 0,
      maxY: 0
    };
  }

  let minX = tiles[0].x;
  let maxX = tiles[0].x;
  let minY = tiles[0].y;
  let maxY = tiles[0].y;

  tiles.forEach(function (tile) {
    minX = Math.min(minX, tile.x);
    maxX = Math.max(maxX, tile.x);
    minY = Math.min(minY, tile.y);
    maxY = Math.max(maxY, tile.y);
  });

  return {
    minX,
    maxX,
    minY,
    maxY
  };
}

function assertPuzzlePositionAllowed(tiles, tileKey, x, y) {
  if (!Number.isInteger(x) || !Number.isInteger(y)) {
    throw new Error("Puzzle tile coordinates must be whole numbers.");
  }

  if (
    Math.abs(x) > PUZZLE_COORDINATE_LIMIT ||
    Math.abs(y) > PUZZLE_COORDINATE_LIMIT
  ) {
    throw new Error(
      "Puzzle tile coordinates must stay between -" +
      PUZZLE_COORDINATE_LIMIT +
      " and " +
      PUZZLE_COORDINATE_LIMIT +
      "."
    );
  }

  const nextTilePositions = tiles
    .filter(function (tile) {
      return tile.key !== tileKey;
    })
    .map(function (tile) {
      return { x: tile.x, y: tile.y };
    });

  nextTilePositions.push({ x, y });

  const bounds = getPuzzleBounds(nextTilePositions);
  const columnCount = bounds.maxX - bounds.minX + 1;
  const rowCount = bounds.maxY - bounds.minY + 1;

  if (
    columnCount > PUZZLE_MAX_GRID_SPAN ||
    rowCount > PUZZLE_MAX_GRID_SPAN
  ) {
    throw new Error(
      "Puzzle tiles must stay within a " +
      PUZZLE_MAX_GRID_SPAN +
      " by " +
      PUZZLE_MAX_GRID_SPAN +
      " board area."
    );
  }
}

function tileExistsAtPosition(tiles, x, y, exceptKey) {
  const key = makeTileKey(x, y);

  return tiles.some(function (tile) {
    return tile.key === key && tile.key !== exceptKey;
  });
}

function getPuzzleTileByKey(tiles, tileKey) {
  return tiles.find(function (tile) {
    return tile.key === tileKey;
  }) || null;
}

function getTargetPositionForNewTileFromTiles(tiles, direction, baseTile) {
  if (tiles.length === 0) {
    return {
      x: 0,
      y: 0
    };
  }

  const activeTile = baseTile || tiles[0];

  let x = activeTile.x;
  let y = activeTile.y;

  if (direction === "north") y -= 1;
  if (direction === "south") y += 1;
  if (direction === "east") x += 1;
  if (direction === "west") x -= 1;

  return {
    x,
    y
  };
}

function buildPuzzleRoomStateFields(tiles, activeTile, viewMode, includeUpdatedAt) {
  const safeActiveTile = activeTile || null;
  const safeViewMode = viewMode === "focus" ? "focus" : "board";
  const activeMap = safeActiveTile ? puzzleTileToCurrentMap(safeActiveTile) : null;

  const fields = {
    ...roomMapViewFields(safeViewMode, safeActiveTile?.key),
    currentMap: normalizeCurrentMapData(activeMap)
  };

  if (includeUpdatedAt) {
    Object.assign(fields, legacyCurrentMapFieldDeletions());
    fields.updatedAt = serverTimestamp();
  }

  return fields;
}

async function updateRoomWithPuzzleTiles(mutatePuzzleState) {
  if (!currentRoomCode) {
    return null;
  }

  const roomRef = doc(db, "rooms", currentRoomCode);
  let finalResult = null;

  await runTransaction(db, async function (transaction) {
    const roomSnap = await transaction.get(roomRef);

    if (!roomSnap.exists()) {
      throw new Error("Room not found.");
    }

    const latestRoom = roomSnap.data() || {};
    const mergedRoom = mergeRoomWithPuzzleTileDocs(latestRoom);
    const latestTiles = getPuzzleTiles(mergedRoom);
    const mutation = await mutatePuzzleState({
      room: mergedRoom,
      tiles: latestTiles,
      transaction,
      roomRef
    }) || {};

    const nextTiles = getPuzzleTiles({
      puzzleTiles: mutation.tiles || latestTiles
    });

    const requestedActiveKey = mutation.activeTile ? mutation.activeTile.key : null;
    const nextActiveTile =
      requestedActiveKey
        ? getPuzzleTileByKey(nextTiles, requestedActiveKey)
        : null;

    const nextViewMode = mutation.viewMode === "focus" ? "focus" : "board";
    const updateFields = buildPuzzleRoomStateFields(
      nextTiles,
      nextActiveTile,
      nextViewMode,
      true
    );

    transaction.update(roomRef, updateFields);

    const localFields = buildPuzzleRoomStateFields(
      nextTiles,
      nextActiveTile,
      nextViewMode,
      false
    );

    finalResult = {
      ...mutation,
      tiles: nextTiles,
      activeTile: nextActiveTile,
      viewMode: nextViewMode,
      room: {
        ...withoutLegacyCurrentMapFields(mergedRoom, nextActiveTile ? puzzleTileToCurrentMap(nextActiveTile) : null),
        puzzleTiles: nextTiles,
        ...localFields
      }
    };
  });

  if (finalResult && finalResult.room) {
    latestPuzzleTiles = finalResult.tiles;
    hasMigratedLegacyPuzzleTiles = true;
    currentRoomData = finalResult.room;
    floorSystem?.showRoomMap();
  }

  return finalResult;
}


// =====================================================
// APP SECTION 12D — PUZZLE MAP VIEW MODE / TOKEN NOTIFY
// No show()/hide() helpers used here.
// Uses classList directly because app.js only has showScreen().
// =====================================================

function showPuzzleBoardView() {
  if (E.puzzleMapBoard) {
    E.puzzleMapBoard.classList.remove("hidden");
  }

  if (E.battleMapViewer) {
    E.battleMapViewer.classList.add("hidden");
  }

  battleMapRuler?.refresh();
  battleMapTemplates?.refresh();
  battleMapVfx?.refresh();
  mapDrawingSystem.syncContext();
  fogOfWarSystem?.syncContext();
  visionSystem?.syncContext();
  mapObjectSystem?.syncContext();
  floorConnectionMarkerSystem?.render?.();
}

function showSingleBattleMapView() {
  if (E.puzzleMapBoard) {
    E.puzzleMapBoard.classList.add("hidden");
  }

  if (E.battleMapViewer) {
    E.battleMapViewer.classList.remove("hidden");
  }

  battleMapRuler?.refresh();
  battleMapTemplates?.refresh();
  battleMapVfx?.refresh();
  mapDrawingSystem.syncContext();
  fogOfWarSystem?.syncContext();
  visionSystem?.syncContext();
  mapObjectSystem?.syncContext();
}

function keepTokenLayerReadyForExternalFile() {
  if (!E.tokenLayer) {
    return;
  }

  const targetContainer =
    E.puzzleMapBoard && !E.puzzleMapBoard.classList.contains("hidden")
      ? E.puzzleMapBoard
      : E.battleMapViewer || E.battleMapSurface;

  if (!targetContainer) {
    return;
  }

  const computedPosition = window.getComputedStyle(targetContainer).position;

  if (computedPosition === "static") {
    targetContainer.style.position = "relative";
  }

  if (E.tokenLayer.parentNode !== targetContainer) {
    targetContainer.appendChild(E.tokenLayer);
  }
}

function notifyExternalTokenSystem(room) {
  keepTokenLayerReadyForExternalFile();

  if (
    window.HomebrewGodTokens &&
    typeof window.HomebrewGodTokens.render === "function"
  ) {
    window.HomebrewGodTokens.render(room || currentRoomData || {}, {
      roomCode: currentRoomCode,
      roomData: currentRoomData,
      isDM: currentIsDM
    });
  }
}


// =====================================================
// APP SECTION 12E — PUZZLE BOARD RENDERING
// =====================================================

function renderPuzzleBoard(room) {
  const safeRoom = room || {};
  const tiles = getPuzzleTiles(safeRoom);
  const viewMode = getPuzzleViewMode(safeRoom);
  const activeTile = getActivePuzzleTile(safeRoom);

  renderPuzzleNavigation(safeRoom);
  syncBattleManagerVisibility();
  if (floorSystem?.getState?.().active) {
    showSingleBattleMapView();
    showSharedMap(buildMapForCurrentFloorOrRoom(safeRoom));
    notifyExternalTokenSystem(safeRoom);
    return;
  }

  if (!E.puzzleMapBoard) {
    notifyExternalTokenSystem(safeRoom);
    return;
  }

  if (tiles.length === 0) {
    E.puzzleMapBoard.innerHTML = "";
    delete E.puzzleMapBoard.dataset.renderKey;

    if (E.puzzleMapEmptyText) {
      E.puzzleMapBoard.appendChild(E.puzzleMapEmptyText);
      text(E.puzzleMapEmptyText, "No puzzle tiles yet. Open Puzzle Map Builder to add tiles.");
    }

    showSingleBattleMapView();
    notifyExternalTokenSystem(safeRoom);
    return;
  }

  if (viewMode === "single") {
    showSingleBattleMapView();
    showSharedMap(buildMapFromRoomFields(safeRoom));
    notifyExternalTokenSystem(safeRoom);
    return;
  }

  if (viewMode === "focus" && activeTile) {
    showSingleBattleMapView();
    showSharedMap(puzzleTileToCurrentMap(activeTile));
    notifyExternalTokenSystem(safeRoom);
    return;
  }

  showPuzzleBoardView();

  const renderKey = JSON.stringify([currentIsDM, activeTile?.key, tiles.map(tile => [tile.key, tile.x, tile.y, tile.url, tile.name])]);
  if (E.puzzleMapBoard.dataset.renderKey !== renderKey) {
    E.puzzleMapBoard.dataset.renderKey = renderKey;
    E.puzzleMapBoard.innerHTML = "";

    const bounds = getPuzzleBounds(tiles);
    E.puzzleMapBoard.style.gridTemplateColumns =
      "repeat(" +
      (bounds.maxX - bounds.minX + 1) +
      ", var(--puzzle-tile-size))";

    E.puzzleMapBoard.style.gridTemplateRows =
      "repeat(" +
      (bounds.maxY - bounds.minY + 1) +
      ", var(--puzzle-tile-size))";

    tiles.forEach(function (tile) {
      const tileElement = createPuzzleTileElement(tile, activeTile);
      tileElement.style.gridColumn = String(tile.x - bounds.minX + 1);
      tileElement.style.gridRow = String(tile.y - bounds.minY + 1);
      E.puzzleMapBoard.appendChild(tileElement);
    });
  }

  keepTokenLayerReadyForExternalFile();
  notifyExternalTokenSystem(safeRoom);
  mapDrawingSystem.syncContext();
  fogOfWarSystem?.syncContext();
  visionSystem?.syncContext();
  mapObjectSystem?.syncContext();
}

function renderPuzzleNavigation(room) {
  const tiles = getPuzzleTiles(room);
  const visible = currentIsDM && tiles.length > 0;
  const select = E.puzzleTileFocusSelect;
  if (E.puzzleBoardReturnButton) E.puzzleBoardReturnButton.hidden = !visible;
  if (!select) return;
  select.hidden = !visible;
  if (!visible) return;
  const signature = JSON.stringify(tiles.map(tile => [tile.key, tile.name]));
  if (select.dataset.tiles !== signature) {
    select.replaceChildren(new Option("Focus tile…", ""), ...tiles.map(tile => new Option((tile.name || "Tile") + " · " + tile.key, tile.key)));
    select.dataset.tiles = signature;
  }
  select.value = !floorSystem?.getState?.().active && getPuzzleViewMode(room) === "focus" ? getActivePuzzleTile(room)?.key || "" : "";
}

function resetBattleMapView() {
  battleZoom = 1;
  applyBattleZoom();
  if (E.battleMapViewer) E.battleMapViewer.scrollTo({left: 0, top: 0});
  requestAnimationFrame(() => {
    if (!E.puzzleMapBoard?.classList.contains("hidden")) centerPuzzleBoardNow();
  });
}

function createPuzzleTileElement(tile, activeTile) {
  const tileDiv = document.createElement("div");
  tileDiv.className = "map-tile";

  if (activeTile && activeTile.key === tile.key) {
    tileDiv.classList.add("is-active");
  }

  tileDiv.dataset.tileKey = tile.key;
  tileDiv.dataset.tileX = String(tile.x);
  tileDiv.dataset.tileY = String(tile.y);
  tileDiv.title = tile.name + " — " + tile.key;

  const img = document.createElement("img");
  img.src = tile.url;
  img.alt = tile.name || "Puzzle tile";
  tileDiv.appendChild(img);

  const actions = document.createElement("div");
  actions.className = "puzzle-tile-actions";

  const focusButton = document.createElement("button");
  focusButton.type = "button";
  focusButton.textContent = "Focus";
  focusButton.addEventListener("click", function (event) {
    event.stopPropagation();
    focusPuzzleTile(tile.key);
  });
  actions.appendChild(focusButton);

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.textContent = "Delete";
  deleteButton.addEventListener("click", function (event) {
    event.stopPropagation();
    deletePuzzleTile(tile.key);
  });
  actions.appendChild(deleteButton);

  if (currentIsDM) tileDiv.appendChild(actions);

  const label = document.createElement("div");
  label.className = "puzzle-tile-label";
  label.textContent = tile.name + " / " + tile.key;
  tileDiv.appendChild(label);

  tileDiv.addEventListener("pointerdown", function (event) {
    startPuzzleTileDrag(event, tile, tileDiv);
  });

  return tileDiv;
}

function centerPuzzleBoardNow() {
  if (!E.puzzleMapBoard) {
    return;
  }

  E.puzzleMapBoard.scrollLeft =
    Math.max(0, (E.puzzleMapBoard.scrollWidth - E.puzzleMapBoard.clientWidth) / 2);

  E.puzzleMapBoard.scrollTop =
    Math.max(0, (E.puzzleMapBoard.scrollHeight - E.puzzleMapBoard.clientHeight) / 2);
}


// =====================================================
// APP SECTION 12F — PUZZLE TILE ADDING / UPLOAD
// =====================================================

function getTargetPositionForNewTile(direction) {
  const tiles = getPuzzleTiles(currentRoomData || {});
  const activeTile = getActivePuzzleTile(currentRoomData || {}) || tiles[0];
  return getTargetPositionForNewTileFromTiles(tiles, direction, activeTile);
}

async function addPuzzleTile(direction) {
  let uploadedPuzzleTile = null;
  let puzzleFailureStage = "DM preflight check";
  let attemptedPuzzleTilePath = currentRoomCode
    ? "rooms/" + currentRoomCode + "/puzzleTiles/{tileKey}"
    : null;
  let attemptedRoomPath = currentRoomCode
    ? "rooms/" + currentRoomCode
    : null;

  try {
    const isConfirmedRoomDM = !!(
      currentUser &&
      currentRoomCode &&
      currentRoomData &&
      currentRoomData.dmUid === currentUser.uid
    );

    if (!isConfirmedRoomDM) {
      alert("Only the room DM can add puzzle tiles. Reopen the room or create a new room as this account.");
      return;
    }

    if (!E.puzzleTileUploadInput || !E.puzzleTileUploadInput.files[0]) {
      alert("Choose a puzzle tile image first.");
      return;
    }

    puzzleFailureStage = "legacy puzzle tile migration";
    await ensurePuzzleTilesStoredInSubcollection();

    const file = E.puzzleTileUploadInput.files[0];
    const roomWithTiles = mergeRoomWithPuzzleTileDocs(currentRoomData || {});
    const oldTiles = getPuzzleTiles(roomWithTiles);
    const baseTile = getActivePuzzleTile(roomWithTiles) || oldTiles[0] || null;
    const baseTileKey = baseTile ? baseTile.key : null;
    const target = getTargetPositionForNewTile(direction);
    attemptedPuzzleTilePath =
      "rooms/" +
      currentRoomCode +
      "/puzzleTiles/" +
      makeTileKey(target.x, target.y);
    attemptedRoomPath = "rooms/" + currentRoomCode;

    assertPuzzlePositionAllowed(oldTiles, null, target.x, target.y);

    if (tileExistsAtPosition(oldTiles, target.x, target.y, null)) {
      alert("That puzzle grid spot is already taken. Focus another tile or move one first.");
      return;
    }

    text(
      E.puzzleMapStatus,
      oldTiles.length === 0
        ? "Uploading first puzzle tile."
        : "Uploading puzzle tile " + direction + "."
    );

    disablePuzzleButtons(true);

    puzzleFailureStage = "Cloudinary upload";
    const cloudinaryResult = await uploadMapToCloudinary(file);
    const cloudinaryAsset = getCloudinaryAssetMetadata(cloudinaryResult);

    uploadedPuzzleTile = {
      name: getSafeMapName(file.name),
      url: cloudinaryResult.secure_url,
      publicId: cloudinaryAsset.publicId,
      deleteToken: cloudinaryAsset.deleteToken,
      deleteTokenCreatedAtMillis: cloudinaryAsset.deleteTokenCreatedAtMillis,
      savedToLibrary: false
    };

    puzzleFailureStage = "Firestore puzzle tile transaction";
    const transactionResult = await updateRoomWithPuzzleTiles(async function (state) {
      const latestTiles = state.tiles;
      const latestBaseTile =
        baseTileKey
          ? getPuzzleTileByKey(latestTiles, baseTileKey)
          : null;
      const transactionTarget = getTargetPositionForNewTileFromTiles(
        latestTiles,
        direction,
        latestBaseTile || getActivePuzzleTile(state.room) || latestTiles[0] || null
      );

      assertPuzzlePositionAllowed(
        latestTiles,
        null,
        transactionTarget.x,
        transactionTarget.y
      );

      if (
        tileExistsAtPosition(
          latestTiles,
          transactionTarget.x,
          transactionTarget.y,
          null
        )
      ) {
        throw new Error("That puzzle grid spot is already taken. Try again from the updated board.");
      }

      const key = makeTileKey(transactionTarget.x, transactionTarget.y);
      attemptedPuzzleTilePath =
        "rooms/" + currentRoomCode + "/puzzleTiles/" + key;
      const targetTileRef = getPuzzleTileDocument(currentRoomCode, key);
      const targetTileSnap = await state.transaction.get(targetTileRef);

      if (targetTileSnap.exists()) {
        throw new Error("That puzzle grid spot is already taken. Try again from the updated board.");
      }

      const newTile = {
        ...uploadedPuzzleTile,
        key,
        x: transactionTarget.x,
        y: transactionTarget.y,
        locked: true,
        createdAtMillis: Date.now()
      };

      state.transaction.set(targetTileRef, newTile);

      return {
        tiles: latestTiles.concat(newTile),
        activeTile: newTile,
        viewMode: "board",
        addedTile: newTile,
        previousTileCount: latestTiles.length
      };
    });

    uploadedPuzzleTile = null;

    renderPuzzleBoard(transactionResult.room);

    if (E.puzzleTileUploadInput) {
      E.puzzleTileUploadInput.value = "";
    }

    setTimeout(function () {
      centerPuzzleBoardNow();
    }, 80);

    text(
      E.puzzleMapStatus,
      transactionResult.previousTileCount === 0
        ? "First puzzle tile placed at center 0,0."
        : "Puzzle tile added " + direction + " at " + transactionResult.addedTile.key + "."
    );
  } catch (error) {
    const currentUserUid = currentUser ? currentUser.uid : null;
    const roomDmUid = currentRoomData ? currentRoomData.dmUid : null;
    const isCurrentUserRoomDM = !!(
      currentUserUid &&
      roomDmUid &&
      roomDmUid === currentUserUid
    );
    const errorMessage = String(
      error && error.message ? error.message : error || "Unknown error"
    );

    console.error("Puzzle tile operation failed.", {
      stage: puzzleFailureStage,
      currentRoomCode,
      "currentUser.uid": currentUserUid,
      currentIsDM,
      "currentRoomData.dmUid": roomDmUid,
      "currentRoomData.dmUid === currentUser.uid": isCurrentUserRoomDM,
      permissionChecks: {
        hasCurrentUser: !!currentUser,
        hasCurrentRoomCode: !!currentRoomCode,
        hasCurrentRoomData: !!currentRoomData,
        currentIsDM,
        roomDmUidMatchesCurrentUser: isCurrentUserRoomDM
      },
      attemptedPuzzleTilePath,
      attemptedRoomPath,
      firestoreWritesAttempted: [
        attemptedPuzzleTilePath,
        attemptedRoomPath
      ],
      firebaseErrorCode: error && error.code ? error.code : null,
      firebaseError: error
    });
    console.error("Full puzzle tile Firebase error:", error);

    if (uploadedPuzzleTile) {
      try {
        const cleanupMessage = await deleteCloudinaryAssetIfUnreferenced(
          uploadedPuzzleTile,
          { reason: "failed-puzzle-tile-add" }
        );
        console.warn("Puzzle tile upload cleanup result:", cleanupMessage);
      } catch (cleanupError) {
        console.warn(
          "Could not clean up the uploaded puzzle tile image:",
          cleanupError
        );
      }
    }

    const isPermissionError =
      (error && error.code === "permission-denied") ||
      errorMessage
        .toLowerCase()
        .includes("insufficient permissions");
    const userMessage = isPermissionError
      ? "Puzzle tile could not be saved. You may not be the room DM, or Firestore rules may not be published."
      : "Puzzle tile could not be saved: " + errorMessage;

    text(E.puzzleMapStatus, userMessage);
    alert(userMessage);
  } finally {
    disablePuzzleButtons(false);
  }
}


// =====================================================
// APP SECTION 12G — PUZZLE TILE FOCUS / DELETE
// =====================================================

async function focusPuzzleTile(tileKey) {
  try {
    if (!currentRoomCode || !currentIsDM) {
      return;
    }

    await ensurePuzzleTilesStoredInSubcollection();

    const transactionResult = await updateRoomWithPuzzleTiles(async function (state) {
      const tileRef = getPuzzleTileDocument(currentRoomCode, tileKey);
      const tileSnap = await state.transaction.get(tileRef);

      if (!tileSnap.exists()) {
        throw new Error("Puzzle tile not found.");
      }

      const tile = getPuzzleTiles({
        puzzleTiles: [{ ...tileSnap.data(), key: tileSnap.data().key || tileKey }]
      })[0];

      return {
        tiles: state.tiles,
        activeTile: tile,
        viewMode: "focus",
        focusedTile: tile
      };
    });

    const tile = transactionResult.focusedTile;
    showSingleBattleMapView();
    showSharedMap(puzzleTileToCurrentMap(tile));
    renderPuzzleBoard(transactionResult.room);

    resetBattleMapView();
    text(E.puzzleMapStatus, "Focused on tile " + tile.key + ". Use Puzzle board to return.");
  } catch (error) {
    alert(error.message);
  }
}

async function showFullPuzzleBoard() {
  try {
    if (!currentRoomCode || !currentIsDM) {
      return;
    }

    const roomRef = doc(db, "rooms", currentRoomCode);
    let transactionRoomData = null;

    await runTransaction(db, async function (transaction) {
      const roomSnap = await transaction.get(roomRef);

      if (!roomSnap.exists()) {
        throw new Error("Room not found.");
      }

      const latestRoom = mergeRoomWithPuzzleTileDocs(roomSnap.data() || {});
      const activeTile = getActivePuzzleTile(latestRoom);
      const activeTileKey = activeTile ? activeTile.key : null;

      transaction.update(roomRef, {
        ...roomMapViewFields("board", activeTileKey),
        updatedAt: serverTimestamp()
      });

      transactionRoomData = {
        ...latestRoom,
        ...roomMapViewFields("board", activeTileKey)
      };
    });

    currentRoomData = transactionRoomData;
    floorSystem?.showRoomMap();
    renderPuzzleBoard(currentRoomData);
    resetBattleMapView();

    text(E.puzzleMapStatus, "Showing full puzzle board.");
  } catch (error) {
    alert(error.message);
  }
}

async function deletePuzzleTile(tileKey) {
  try {
    if (!currentRoomCode || !currentIsDM) {
      alert("Only the DM can delete puzzle tiles.");
      return;
    }

    if (!await requestAppConfirmation("Delete this puzzle tile from the board? The Cloudinary image will be deleted if no other room reference uses it.", { title: "Delete puzzle tile", confirmLabel: "Delete" })) {
      return;
    }

    await ensurePuzzleTilesStoredInSubcollection();

    const transactionResult = await updateRoomWithPuzzleTiles(async function (state) {
      const tileRef = getPuzzleTileDocument(currentRoomCode, tileKey);
      const tileSnap = await state.transaction.get(tileRef);

      if (!tileSnap.exists()) {
        throw new Error("Puzzle tile not found.");
      }

      const tileToDelete = getPuzzleTiles({
        puzzleTiles: [{ ...tileSnap.data(), key: tileSnap.data().key || tileKey }]
      })[0];

      state.transaction.delete(tileRef);

      const newTiles = state.tiles.filter(function (tile) {
        return tile.key !== tileKey;
      });

      const previousActiveTile = getPuzzleTileByKey(
        newTiles,
        state.room.activePuzzleTileKey
      );
      const newActiveTile = previousActiveTile || (newTiles.length > 0 ? newTiles[0] : null);

      return {
        tiles: newTiles,
        activeTile: newActiveTile,
        viewMode: "board",
        deletedTile: tileToDelete
      };
    });

    if (transactionResult.activeTile) {
      showSharedMap(puzzleTileToCurrentMap(transactionResult.activeTile));
    } else {
      showSharedMap(null);
    }

    renderPuzzleBoard(transactionResult.room);

    const cleanupMessage = await deleteCloudinaryAssetIfUnreferenced(transactionResult.deletedTile, {
      ignorePuzzleTileKey: tileKey,
      reason: "delete-puzzle-tile"
    });

    text(E.puzzleMapStatus, "Puzzle tile deleted. " + cleanupMessage);
  } catch (error) {
    alert(error.message);
  }
}


// =====================================================
// APP SECTION 12H — PUZZLE TILE DRAGGING / GRID LOCK
// =====================================================

async function movePuzzleTileTo(tileKey, newX, newY) {
  try {
    if (!currentRoomCode || !currentIsDM) {
      return;
    }

    await ensurePuzzleTilesStoredInSubcollection();

    const transactionResult = await updateRoomWithPuzzleTiles(async function (state) {
      const oldTileRef = getPuzzleTileDocument(currentRoomCode, tileKey);
      const oldTileSnap = await state.transaction.get(oldTileRef);

      if (!oldTileSnap.exists()) {
        throw new Error("Tile not found.");
      }

      const oldTile = getPuzzleTiles({
        puzzleTiles: [{ ...oldTileSnap.data(), key: oldTileSnap.data().key || tileKey }]
      })[0];

      if (oldTile.x === newX && oldTile.y === newY) {
        return {
          tiles: state.tiles,
          activeTile: oldTile,
          viewMode: "board",
          movedTile: oldTile,
          didMove: false
        };
      }

      assertPuzzlePositionAllowed(state.tiles, tileKey, newX, newY);

      if (tileExistsAtPosition(state.tiles, newX, newY, tileKey)) {
        throw new Error("That grid spot is already taken. Tile snapped back.");
      }

      const newKey = makeTileKey(newX, newY);
      const newTileRef = getPuzzleTileDocument(currentRoomCode, newKey);
      const newTileSnap = await state.transaction.get(newTileRef);

      if (newTileSnap.exists()) {
        throw new Error("That grid spot is already taken. Tile snapped back.");
      }

      const movedTile = {
        ...oldTile,
        key: newKey,
        x: newX,
        y: newY,
        movedAtMillis: Date.now()
      };

      const newTiles = state.tiles.map(function (tile) {
        return tile.key === tileKey ? movedTile : tile;
      });

      state.transaction.delete(oldTileRef);
      state.transaction.set(newTileRef, movedTile);

      return {
        tiles: newTiles,
        activeTile: movedTile,
        viewMode: "board",
        movedTile,
        didMove: true
      };
    });

    renderPuzzleBoard(transactionResult.room);

    text(
      E.puzzleMapStatus,
      transactionResult.didMove
        ? "Tile moved and locked at " + transactionResult.movedTile.key + "."
        : "Tile stayed locked in place."
    );
  } catch (error) {
    text(E.puzzleMapStatus, error.message);
    renderPuzzleBoard(currentRoomData || {});
  }
}

function startPuzzleTileDrag(event, tile, tileDiv) {
  if (!currentIsDM) {
    return;
  }

  if (event.pointerType === "mouse" && event.button !== 0) {
    return;
  }

  if (event.target.closest("button")) {
    return;
  }

  event.preventDefault();

  try {
    tileDiv.setPointerCapture(event.pointerId);
  } catch (error) {
    // Safe to ignore.
  }

  activePuzzleDrag = {
    tileKey: tile.key,
    originalX: tile.x,
    originalY: tile.y,
    startClientX: event.clientX,
    startClientY: event.clientY,
    lastClientX: event.clientX,
    lastClientY: event.clientY,
    tileWidth: Math.max(1, tileDiv.offsetWidth),
    tileHeight: Math.max(1, tileDiv.offsetHeight),
    pointerId: event.pointerId,
    tileDiv,
    moved: false
  };

  tileDiv.classList.add("puzzle-dragging");
  text(E.puzzleMapStatus, "Dragging tile. Release to lock it to the grid.");
}

function handlePuzzlePointerMove(event) {
  if (!activePuzzleDrag) {
    return;
  }

  event.preventDefault();

  const drag = activePuzzleDrag;
  drag.lastClientX = event.clientX;
  drag.lastClientY = event.clientY;
  drag.moved = true;

  const dx = event.clientX - drag.startClientX;
  const dy = event.clientY - drag.startClientY;

  drag.tileDiv.style.transform = "translate(" + dx + "px, " + dy + "px)";
}

async function handlePuzzlePointerUp(event) {
  if (!activePuzzleDrag) {
    return;
  }

  const drag = activePuzzleDrag;
  activePuzzleDrag = null;

  drag.tileDiv.classList.remove("puzzle-dragging");
  drag.tileDiv.style.transform = "";

  try {
    if (drag.pointerId !== undefined && drag.pointerId !== null) {
      try {
        drag.tileDiv.releasePointerCapture(drag.pointerId);
      } catch (error) {
        // Safe to ignore.
      }
    }

    const dx = drag.lastClientX - drag.startClientX;
    const dy = drag.lastClientY - drag.startClientY;

    const gridDx = Math.round(dx / drag.tileWidth);
    const gridDy = Math.round(dy / drag.tileHeight);

    const newX = drag.originalX + gridDx;
    const newY = drag.originalY + gridDy;

    await movePuzzleTileTo(drag.tileKey, newX, newY);
  } catch (error) {
    alert(error.message);
    renderPuzzleBoard(currentRoomData || {});
  }
}

function cancelPuzzleDrag() {
  if (!activePuzzleDrag) {
    return;
  }

  activePuzzleDrag.tileDiv.classList.remove("puzzle-dragging");
  activePuzzleDrag.tileDiv.style.transform = "";
  activePuzzleDrag = null;

  renderPuzzleBoard(currentRoomData || {});
}

function ensurePuzzleDragListeners() {
  if (window.homebrewGodPuzzleDragListenersReady) {
    return;
  }

  window.homebrewGodPuzzleDragListenersReady = true;

  document.addEventListener("pointermove", handlePuzzlePointerMove);
  document.addEventListener("pointerup", handlePuzzlePointerUp);
  document.addEventListener("pointercancel", cancelPuzzleDrag);
}


// =====================================================
// APP SECTION 12I — PUZZLE BUTTON LISTENERS
// =====================================================

if (E.addTileNorthButton) {
  E.addTileNorthButton.addEventListener("click", function () {
    addPuzzleTile("north");
  });
}

if (E.addTileSouthButton) {
  E.addTileSouthButton.addEventListener("click", function () {
    addPuzzleTile("south");
  });
}

if (E.addTileEastButton) {
  E.addTileEastButton.addEventListener("click", function () {
    addPuzzleTile("east");
  });
}

if (E.addTileWestButton) {
  E.addTileWestButton.addEventListener("click", function () {
    addPuzzleTile("west");
  });
}

if (E.centerPuzzleBoardButton) {
  E.centerPuzzleBoardButton.addEventListener("click", function () {
    showFullPuzzleBoard();
  });
}


// =====================================================
// APP SECTION 12J — TOKEN SYSTEM CONNECTION
// =====================================================

if (!tokenSystem) {
  tokenSystem = createTokenSystem({
    onLinkedActorHpChanged: async ({ roomCode, monsterId, monster, characterId, character }) => {
      if (currentRoomCode !== roomCode) return;
      if (character) await tokenSystem?.syncLinkedCharacterTokens?.({ ...character, id: characterId });
      await reconcileCombatPresentationEffects({ monster, monsterId, character, characterId });
    },
    db,
    doc,
    collection,
    addDoc,
    getDoc,
    updateDoc,
    deleteDoc,
    getDocs,
    query,
    where,
    onSnapshot,
    runTransaction,
    deleteField,
    serverTimestamp,

    uploadImage: uploadMapToCloudinary,

    getCurrentRoomCode: function () {
      return currentRoomCode;
    },

    getCurrentRoomData: function () {
      return currentRoomData;
    },

    setCurrentRoomData: function (newRoomData) {
      currentRoomData = newRoomData;
    },

    getCurrentIsDM: function () {
      return currentIsDM;
    },

    getCurrentUserUid: function () {
      return currentUser?.uid || "";
    },

    getGameplayEffectsForToken,
    getEffectiveTokenStats,

    getTokenMovementMode: function (token) {
      return getTokenMovementMode(
        token,
        initiativeSystem?.getState?.() || {},
        {
          isDm: currentIsDM,
          userUid: currentUser?.uid || ""
        }
      );
    },

    previewTokenMovement: function (preview) {
      try {
        mapObjectSystem?.assertMovementAllowed?.(preview);
        return movementSystem.previewMove(preview);
      } catch (error) { movementSystem.cancelPreview("preview-blocked"); throw error; }
    },

    getPendingMovement: function () {
      return movementSystem?.getState?.().pendingMovement || null;
    },

    getMovementMeasurementOptions: function () {
      return {
        pixelsPerSquare: getBattleMapGridPixelSize(),
        feetPerSquare: getRulerFeetPerSquare()
      };
    },

    canStartTokenDrag: function () {
      return !mapInteractionController.getState();
    },

    onTokensChanged: function (tokens) {
      gameplayEffectPanelSystem?.refreshTargets?.();
      visionSystem?.updateTokens(tokens);
      spellOutcomePanelSystem?.observeMovement(tokens);
      void standingController?.reconcile();
      spellOutcomePanelSystem?.refresh();
    renderSavedSpellWeapons();
      void spellOutcomePanelSystem?.reconcileEntities();
      renderSavedSpellAreas();
    },

    removeTokenFromInitiative:
      async function (tokenId) {
        const initiativeState =
          initiativeSystem?.getState?.();
        const isInInitiative =
          initiativeState?.initiativeOrder?.some(
            (combatant) =>
              combatant.tokenId === tokenId
          );
        if (isInInitiative) {
          await initiativeSystem.removeCombatant(
            tokenId
          );
        }
      },

    getPuzzleTiles,
    getActivePuzzleTile,
    getPuzzleViewMode,
    buildMapFromRoomFields,
    getActiveFloorContext: function () {
      const state = floorSystem?.getState?.();
      return state?.active
        ? {
            sceneId: state.sceneId,
            floorId: state.floorId,
            baseElevation: state.floor.baseElevation
          }
        : null;
    }
  });
}

async function transferTokenToFloor({
  token,
  scene,
  floor,
  connection = null,
  dmOverride = false
} = {}) {
  if (!currentRoomCode || !currentUser?.uid || !token?.id || !scene?.id || !floor?.id) {
    throw new Error("The room, token, location, or destination floor is unavailable.");
  }
  const operationRoomCode = currentRoomCode;
  const operationUserUid = currentUser.uid;
  const roomRef = doc(db, "rooms", operationRoomCode);
  const tokenRef = doc(
    db,
    "rooms",
    operationRoomCode,
    tokenCollectionForRecord(token),
    token.id
  );
  let patch = null;
  await runTransaction(db, async (transaction) => {
    if (currentRoomCode !== operationRoomCode || currentUser?.uid !== operationUserUid) {
      throw new Error("The active room or account changed. The token was not moved.");
    }
    const [roomSnapshot, tokenSnapshot] = await Promise.all([
      transaction.get(roomRef),
      transaction.get(tokenRef)
    ]);
    if (!roomSnapshot.exists()) throw new Error("The room no longer exists.");
    if (!tokenSnapshot.exists()) throw new Error("That token no longer exists.");
    const latestRoom = roomSnapshot.data() || {};
    const latestToken = { ...tokenSnapshot.data(), id: tokenSnapshot.id };
    const isDm = latestRoom.dmUid === operationUserUid;
    const canControl = canControlToken(latestToken, { isDm, userUid: operationUserUid });
    const initiative = normalizeInitiativeState(latestRoom);
    if (!canControl) throw new Error("You no longer control that token.");
    if (!isDm && dmOverride) throw new Error("Only the room DM can directly transfer a token between floors.");
    if (connection) {
      const state = floorSystem?.getState?.() || {};
      const sourceFloor = state.floors?.find((entry) => entry.id === latestToken.floorId);
      const route = resolveConnectionDestination(connection, latestToken.floorId);
      const container = tokenSystem?.getTokenContainerForCurrentView?.();
      const rect = container?.getBoundingClientRect?.();
      const distanceFeet = rect?.width && rect?.height && route?.from
        ? measureConnectionDistanceFeet(latestToken, route.from, {
            viewportWidth: rect.width,
            viewportHeight: rect.height,
            pixelsPerSquare: getBattleMapGridPixelSize(),
            feetPerSquare: getRulerFeetPerSquare(),
            floorElevation: sourceFloor?.baseElevation
          })
        : Infinity;
      const validation = validateFloorConnectionUse({
        connection,
        token: latestToken,
        sceneId: scene.id,
        floorId: latestToken.floorId,
        isDm,
        canControl,
        combatActive: initiative.combatActive === true,
        distanceFeet
      });
      if (!validation.ok) throw new Error(validation.reason);
      if (validation.route?.to?.floorId !== floor.id) {
        throw new Error("That connection no longer leads to the selected destination floor.");
      }
    } else if (!isDm || !dmOverride) {
      throw new Error("A valid floor connection is required.");
    }
    patch = buildFloorTransitionPatch({
      token: {
        ...latestToken,
        heightAboveFloor: Number.isFinite(Number(latestToken.heightAboveFloor))
          ? latestToken.heightAboveFloor
          : 0
      },
      sceneId: scene.id,
      floor,
      connection,
      fromFloorId: latestToken.floorId,
      dmOverride: isDm && dmOverride,
      now: Date.now()
    });
    transaction.update(tokenRef, { ...patch, updatedAt: serverTimestamp() });
  });
  return patch;
}

if (!floorSystem && E.floorSelectorPanel) {
  const scenePersistence = createScenePersistence({
    db,
    collection,
    doc,
    getDocs,
    setDoc,
    updateDoc,
    deleteDoc,
    writeBatch,
    onSnapshot,
    serverTimestamp
  });
  floorSystem = createFloorSystem({
    root: E.floorSelectorPanel,
    persistence: scenePersistence,
    requestConfirmation: requestAppConfirmation,
    getCurrentMap: () => buildMapForCurrentFloorOrRoom(currentRoomData),
    getSavedMaps: () => latestMapsSnapshot || [],
    getGridSettings: () => ({
      feetPerSquare: getRulerFeetPerSquare(),
      pixelsPerSquare: Math.max(1, getBattleMapGridPixelSize() / Math.max(0.1, battleZoom))
    }),
    getLightingSettings: () => ({
      timeVariants: buildMapForCurrentFloorOrRoom(currentRoomData)?.timeVariants || {}
    }),
    getTokens: () => tokenSystem?.getRoomTokens?.() || [],
    getSelectedToken: () => tokenSystem?.getSelectedToken?.() || null,
    canControlToken: (token) => canOperateCombatToken(token),
    getInitiativeState: () => initiativeSystem?.getState?.() || {},
    getConnectionDistanceFeet: ({ token, route, floor }) => {
      const container = tokenSystem?.getTokenContainerForCurrentView?.();
      const rect = container?.getBoundingClientRect?.();
      if (!rect?.width || !rect?.height || !route?.from) return Infinity;
      return measureConnectionDistanceFeet(token, route.from, {
        viewportWidth: rect.width,
        viewportHeight: rect.height,
        pixelsPerSquare: getBattleMapGridPixelSize(),
        feetPerSquare: getRulerFeetPerSquare(),
        floorElevation: floor?.baseElevation
      });
    },
    getPlacementSurface: () => tokenSystem?.getTokenContainerForCurrentView?.() || null,
    onPlacementModeChange: (active) => {
      document.body.classList.toggle("hg-placing-floor-connection", active === true);
      if (active) {
        mapInteractionController.cancel("floor-connection-placement");
        battleMapRuler?.setEnabled(false);
        battleMapTemplates?.setEnabled(false);
      }
    },
    onBroadcast: async ({ sceneId, floorId }) => {
      if (!currentRoomCode || !currentIsDM) return;
      await updateDoc(doc(db, "rooms", currentRoomCode), {
        activeSceneId: sceneId || "",
        activeFloorId: floorId || "",
        updatedAt: serverTimestamp()
      });
    },
    onViewChanged: (state) => {
      if (!currentRoomCode) return;
      if (state.active) {
        showSingleBattleMapView();
        const feetPerSquare = Number(state.floor?.grid?.feetPerSquare);
        if (E.mapFeetPerSquareInput && Number.isFinite(feetPerSquare) && feetPerSquare > 0) {
          E.mapFeetPerSquareInput.value = String(feetPerSquare);
        }
        const floorElevation = normalizeElevation(state.floor?.baseElevation);
        if (E.rulerStartElevationInput) E.rulerStartElevationInput.value = String(floorElevation);
        if (E.rulerEndElevationInput) E.rulerEndElevationInput.value = String(floorElevation);
      }
      if (state.active) showSharedMap(buildMapForCurrentFloorOrRoom(currentRoomData));
      else renderPuzzleBoard(currentRoomData || {});
      renderPuzzleNavigation(currentRoomData || {});
      tokenSystem?.render?.(currentRoomData || {});
      initiativePanelSystem?.render?.(initiativeSystem?.getState?.());
      mapDrawingSystem.syncContext();
      fogOfWarSystem?.syncContext();
      visionSystem?.syncContext();
      mapObjectSystem?.syncContext();
      battleMapRuler?.refresh();
      battleMapTemplates?.refresh();
      battleMapVfx?.refresh();
    },
    onUseConnection: (context) => transferTokenToFloor(context),
    onDmTransfer: (context) => transferTokenToFloor({
      ...context,
      dmOverride: true
    }),
    onAdoptLegacyTokens: async ({ scene, floor, tokens }) => {
      if (!currentIsDM) return;
      await Promise.all(tokens.map((token) => {
        const elevation = normalizeElevation(token.elevation ?? token.elevationFeet);
        return updateDoc(doc(
          db,
          "rooms",
          currentRoomCode,
          tokenCollectionForRecord(token),
          token.id
        ), {
          sceneId: scene.id,
          floorId: floor.id,
          heightAboveFloor: elevation - floor.baseElevation,
          updatedAtMillis: Date.now(),
          updatedAt: serverTimestamp()
        });
      }));
    }
  });
}

if (!mapObjectSystem && E.battleMapSurface) {
  mapObjectStore = createMapObjectStore({
    db,
    collection,
    doc,
    onSnapshot,
    setDoc,
    deleteDoc,
    runTransaction,
    writeBatch,
    serverTimestamp
  });
  mapObjectSystem = createMapObjectSystem({
    document,
    surface: E.battleMapSurface,
    quickActions: E.battleQuickActions,
    store: mapObjectStore,
    getRoomContext: () => ({
      roomCode: currentRoomCode || "",
      userUid: currentUser?.uid || "",
      isDm: currentIsDM === true
    }),
    getMapContext: getCurrentDrawingMapContext,
    getSelectedToken: () => tokenSystem?.getSelectedToken?.() || null,
    canControlToken: (token) => canOperateCombatToken(token),
    getMeasurementOptions: () => ({
      pixelsPerSquare: getBattleMapGridPixelSize(),
      feetPerSquare: getRulerFeetPerSquare()
    }),
    acquireInteraction: (cancel) => mapInteractionController.acquire({
      id: "map-objects",
      label: "Map object editing",
      cancel
    }),
    requestConfirmation: requestAppConfirmation,
    onStatus: setBattleGameFeelStatus,
    onObjectsChanged: (objects) => {
      visionSystem?.refresh?.();
      puzzleSystem?.syncObjects(objects);
    },
    onInteraction: ({ object, token, element }) => {
      if (!object?.animationId || !element) return;
      const source = token?.id
        ? E.tokenLayer?.querySelector(`.hg-token[data-token-id="${CSS.escape(String(token.id))}"]`) || element
        : element;
      void battleMapAnimations?.player?.playAnimation?.(object.animationId, {
        source,
        target: element,
        sourceTokenId: token?.id || "",
        targetTokenId: object.id,
        placement: { mode: "TARGET", followTarget: false },
        playback: "once"
      }).catch((error) => console.warn("Map object animation was skipped:", error));
    }
  });
  const puzzleStore = createPuzzleStore({
    db,
    collection,
    doc,
    onSnapshot,
    setDoc,
    deleteDoc,
    runTransaction,
    serverTimestamp
  });
  const puzzleEngine = createPuzzleEngine({
    puzzleStore,
    objectStore: mapObjectStore,
    getRoomContext: () => ({
      roomCode: currentRoomCode || "",
      userUid: currentUser?.uid || "",
      isDm: currentIsDM === true
    }),
    onStatus: setBattleGameFeelStatus
  });
  puzzleSystem = createPuzzleSystem({
    document,
    surface: E.battleMapSurface,
    quickActions: E.battleQuickActions,
    store: puzzleStore,
    engine: puzzleEngine,
    getRoomContext: () => ({
      roomCode: currentRoomCode || "",
      userUid: currentUser?.uid || "",
      isDm: currentIsDM === true
    }),
    getObjects: () => mapObjectSystem?.getObjects?.() || [],
    requestConfirmation: requestAppConfirmation,
    onStatus: setBattleGameFeelStatus
  });
  puzzleSystem.syncObjects(mapObjectSystem.getObjects());
  mapObjectSystem.setScreen(activeMainScreenName);
  puzzleSystem.setScreen(activeMainScreenName);
}

function setBattleGameFeelStatus(message, tone = "") {
  combatActionBarSystem?.setStatus?.(message, tone);
  text(E.templateStatus, message || "");
}

async function adjustTokenHpFromContext(token) {
  const { applyGameplayAction } = await import("./characterSheet/gameplayState.js");
  if (currentIsDM !== true) throw new Error("Only the room DM can adjust token HP from this menu.");
  const operationRoomCode = currentRoomCode;
  const operationUserUid = currentUser?.uid || "";
  const operationActorName = currentUser?.displayName || "DM";
  const current = Number(token.currentHp) || 0;
  const maximum = Math.max(0, Number(token.maxHp) || current);
  const answer = globalThis.prompt(`Set ${token.name || "token"} HP (current maximum ${maximum || "unspecified"}; checked again when saved)`, String(current));
  if (answer === null) return false;
  const parsed = Number(answer);
  if (!Number.isFinite(parsed)) throw new Error("Enter a valid HP value.");
  const requested = Math.max(0, Math.round(parsed));
  if (currentRoomCode !== operationRoomCode || currentUser?.uid !== operationUserUid) {
    throw new Error("The active room or account changed. HP was not updated.");
  }
  let concentrationMonster = null;
  let previousHp = current;
  let nextHp = maximum > 0 ? Math.min(maximum, requested) : requested;
  let targetName = token.name || "Token";
  if (token.linkedCharacterId) {
    const result = await commitCombatActionBarMutation({
      token,
      allowOffTurn: true,
      characterMutator: (remote, {room, token: latestToken}) => {
        previousHp = Math.max(0, Number(remote.combat?.currentHp ?? remote.currentHp) || 0);
        const remoteMaximum = Math.max(0, Number(remote.combat?.maxHp ?? remote.maxHp) || 0);
        nextHp = remoteMaximum > 0 ? Math.min(remoteMaximum, requested) : requested;
        const next = cloneFirestoreData(remote);
        applyGameplayAction(next, { type: "set-current-hp", amount: requested, context: {worldTime: room.worldTime, characterId: latestToken.linkedCharacterId} });
        nextHp = next.combat.currentHp;
        next.currentHp = nextHp;
        next.maxHp = next.combat.maxHp;
        return next;
      }
    });
    targetName = result.token?.name || targetName;
    if (result.character) {
      await tokenSystem?.syncLinkedCharacterTokens?.(result.character);
      reconcileCombatPresentationEffects({ character: result.character, characterId: token.linkedCharacterId });
    }
  } else {
    const roomRef = doc(db, "rooms", operationRoomCode);
    const tokenRef = doc(
      db,
      "rooms",
      operationRoomCode,
      tokenCollectionForRecord(token),
      token.id
    );
    await runTransaction(db, async (transaction) => {
      const [roomSnapshot, tokenSnapshot] = await Promise.all([
        transaction.get(roomRef),
        transaction.get(tokenRef)
      ]);
      if (!roomSnapshot.exists()) throw new Error("The room no longer exists.");
      if (!tokenSnapshot.exists()) throw new Error("That token no longer exists.");
      if (roomSnapshot.data()?.dmUid !== operationUserUid) {
        throw new Error("Only the current room DM can adjust token HP.");
      }
      const latest = tokenSnapshot.data() || {};
      const monsterId = String(latest.linkedMonsterId || latest.linkedMonster?.id || "").trim();
      const monsterRef = monsterId ? doc(db, "rooms", operationRoomCode, "monsters", monsterId) : null;
      const monsterSnapshot = monsterRef ? await transaction.get(monsterRef) : null;
      const form=latest.spellForm;
      const originalRef=form?doc(db,'rooms',operationRoomCode,form.originalActorKind,form.originalActorId):null;
      const originalSnap=originalRef?await transaction.get(originalRef):null;
      const hpEditContext={version:1,ownerKey:tokenHpOwner(token),formId:token.spellForm?.id||'',editCurrent:true,editMaximum:false};
      const preparedHp=prepareTokenHpChange(latest,{tokenId:token.id,worldTime:roomSnapshot.data().worldTime,currentHp:requested,hpEditContext});
      previousHp=preparedHp.previousHp;nextHp=preparedHp.nextHp;
      if(currentRoomCode!==operationRoomCode||currentUser?.uid!==operationUserUid)throw Error('The active room or account changed. HP was not updated.');
      targetName = latest.name || targetName;
      if(form&&originalSnap?.exists()&&nextHp<previousHp){const original={kind:form.originalActorKind,value:cloneFirestoreData(originalSnap.data())};const key=original.kind==='characters'?'combat':'spellcasting';if(original.value[key]?.activeSpellForm?.id!==form.id)throw new Error('The target transformation changed.');applySpellFormDamage(original,previousHp-nextHp,0);transaction.update(originalRef,{[key]:original.value[key],revision:(Number(originalSnap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});}
      if (monsterSnapshot?.exists() && nextHp !== previousHp) {
        const updated = applyMonsterConcentrationEvent(monsterSnapshot.data(), { type: nextHp < previousHp ? "damage" : "hp", amount: Math.max(0,previousHp - nextHp), currentHp: nextHp });
        concentrationMonster = { id: monsterId, monster: updated };
        transaction.update(monsterRef, { spellcasting: updated.spellcasting, revision: Math.max(0, Number(monsterSnapshot.data().revision) || 0) + 1, updatedAtMillis: Date.now(), updatedAt: serverTimestamp() });
      }
      transaction.update(tokenRef, {
        ...preparedHp.patch,
        updatedAtMillis: Date.now(),
        updatedAt: serverTimestamp()
      });
    });
  }
  if (concentrationMonster) reconcileCombatPresentationEffects({ monster: concentrationMonster.monster, monsterId: concentrationMonster.id });
  if (token.linkedMonsterId && nextHp < previousHp) setBattleGameFeelStatus(`HP updated. If concentrating, resolve the Constitution save from the token menu (DC ${Math.max(10, Math.floor((previousHp - nextHp) / 2))}).`);
  document.dispatchEvent(new CustomEvent("homebrewgod:combat-outcome", {
    detail: {
      id: `hp-adjust:${operationRoomCode}:${token.id}:${Date.now()}`,
      verified: true,
      roomCode: operationRoomCode,
      tokenId: token.id,
      targetName,
      actorName: operationActorName,
      type: "manual-adjustment",
      amount: Math.abs(nextHp - previousHp),
      previousHp,
      nextHp,
      message: `${operationActorName} adjusted ${targetName} HP from ${previousHp} to ${nextHp}.`,
      round: initiativeSystem?.getState?.().roundNumber || 0,
      timestamp: Date.now()
    }
  }));
  return true;
}

function getTokenOperationUserUid() {
  return currentUser?.uid || (battleGameFeelTestMode ? "battle-game-feel-test-user" : "");
}

function getTokenOperationRoomCode() {
  return currentRoomCode || (battleGameFeelTestMode ? battleGameFeelTestRoomCode : "");
}

function resolveTokenContextOperation(token, context = {}) {
  const activeRoomCode = getTokenOperationRoomCode();
  const capturedRoomCode = String(context.roomCode || activeRoomCode);
  const activeUserUid = getTokenOperationUserUid();
  const capturedUserUid = String(context.userUid || activeUserUid);
  if (!token?.id || !capturedRoomCode || !capturedUserUid) {
    throw new Error("That token action no longer has a valid room or account context.");
  }
  if (capturedRoomCode !== activeRoomCode || capturedUserUid !== activeUserUid) {
    throw new Error("The active room or account changed. Reopen the token menu and try again.");
  }
  const latest = tokenSystem?.getRoomTokens?.().find((entry) => String(entry.id) === String(token.id));
  if (!latest) throw new Error("That token no longer exists.");
  return latest;
}

function ensureTokenEditor() {
  if (!tokenEditorSystem) tokenEditorSystem = createTokenEditor({ mount: document.body });
  return tokenEditorSystem;
}

async function executeTokenContextCommand(command, { token, context = {} } = {}) {
  token = resolveTokenContextOperation(token, context);
  const operationRoomCode = getTokenOperationRoomCode();
  const operationUserUid = getTokenOperationUserUid();
  if (command.startsWith("connection:")) {
    return floorSystem?.useConnection?.(command.slice("connection:".length), { token });
  }
  if (command === "open-character") {
    const characterId = getLinkedTokenRecordId(token, "character");
    const creator = await initCharacterCreatorSystem();
    const snapshot = await getDoc(doc(db, "rooms", operationRoomCode, "characters", characterId));
    if (currentRoomCode !== operationRoomCode || currentUser?.uid !== operationUserUid) {
      throw new Error("The active room or account changed. The character was not opened.");
    }
    const character = requireLinkedTokenRecord(
      snapshot.exists() ? { ...snapshot.data(), id: snapshot.id } : null,
      { kind: "character", id: characterId }
    );
    navigateMainScreen("characterCreator");
    creator.ensureStarted();
    const opened = creator.openCharacterSheetById?.(characterId, character);
    if (opened !== true) return false;
    setBattleGameFeelStatus(`Opened ${character.name || token.name || "the linked character"}. Use Battle Map in the sidebar to return.`);
    return true;
  }
  if (command === "open-monster" || command === "open-linked") {
    if (!currentIsDM) throw new Error("Only the DM can open the linked monster record.");
    const monsterId = getLinkedTokenRecordId(token, "monster");
    const snapshot = await getDoc(doc(db, "rooms", operationRoomCode, "monsters", monsterId));
    if (currentRoomCode !== operationRoomCode || currentUser?.uid !== operationUserUid) {
      throw new Error("The active room or account changed. The monster was not opened.");
    }
    const monster = requireLinkedTokenRecord(
      snapshot.exists() ? { ...snapshot.data(), id: snapshot.id } : null,
      { kind: "monster", id: monsterId }
    );
    const creator = await initMonsterCreatorSystem();
    if (creator.confirmNavigation?.() === false) return false;
    navigateMainScreen("monsterCreator");
    creator.loadMonsterIntoForm?.(monster);
    setBattleGameFeelStatus(`Opened ${monster.name || token.name || "the linked monster"}. Use Battle Map in the sidebar to return.`);
    return true;
  }
  if (command === "move") {
    if (!canOperateCombatToken(token)) throw new Error("You do not control that token.");
    tokenSystem?.setSelectedToken?.(token.id, "move-command");
    setBattleGameFeelStatus("Move ready. Drag the selected token and confirm tracked movement when required.");
    return true;
  }
  if (command === "actions" || command === "spells") {
    if (!canOperateCombatToken(token)) throw new Error("You do not control that token.");
    tokenSystem?.setSelectedToken?.(token.id, "context-action");
    const bar = await ensureCombatActionBar();
    bar?.openTab?.(command === "spells" ? "spells" : token.linkedMonsterId ? "abilities" : "weapons");
    bar?.setDisplayMode?.("expanded");
    return true;
  }
  if (command === "conditions" || command === "apply-condition") {
    if (command === "apply-condition" && currentIsDM !== true) {
      throw new Error("Only the room DM can apply or remove conditions.");
    }
    openNavigationTool("effects");
    gameplayEffectPanelSystem?.focusToken?.(token.id, { edit: command === "apply-condition" });
    return true;
  }
  if (command === "stats") {
    const summary = formatVisibleTokenStats({
      token,
      isDm: currentIsDM === true,
      canControl: canOperateCombatToken(token)
    });
    if (!summary.parts.length) {
      throw new Error("This token's combat statistics are private.");
    }
    setBattleGameFeelStatus(`${token.name || "Token"}: ${summary.text}.`);
    return true;
  }
  if (command === "measure") {
    mapInteractionController.cancel("ruler-start");
    battleMapTemplates?.setEnabled(false);
    battleMapRuler?.setEnabled(true);
    const anchored = battleMapRuler?.setOrigin?.({
      xRatio: Math.max(0, Math.min(1, Number(token.x) / 100)),
      yRatio: Math.max(0, Math.min(1, Number(token.y) / 100))
    });
    setBattleGameFeelStatus(anchored
      ? `Ruler anchored to ${token.name || "the selected token"}. Drag from the token to measure.`
      : "Ruler enabled. Drag on the map to measure.");
    return true;
  }
  if (command === "elevation") {
    setBattleGameFeelStatus(`${token.name || "Token"} elevation: ${normalizeElevation(token.elevation ?? token.elevationFeet)} ft.`);
    return true;
  }
  if (command === "focus") {
    const tokenElement = E.tokenLayer?.querySelector(`.hg-token[data-token-id="${CSS.escape(String(token.id))}"]`);
    const surface = E.battleMapSurface;
    if (!tokenElement || !surface) throw new Error("That token is not visible on the current floor.");
    const tokenRect = tokenElement.getBoundingClientRect();
    const surfaceRect = surface.getBoundingClientRect();
    surface.scrollTo?.({
      left: surface.scrollLeft + tokenRect.left + tokenRect.width / 2 - surfaceRect.left - surfaceRect.width / 2,
      top: surface.scrollTop + tokenRect.top + tokenRect.height / 2 - surfaceRect.top - surfaceRect.height / 2,
      behavior: "smooth"
    });
    tokenElement.focus?.({ preventScroll: true });
    setBattleGameFeelStatus(`${token.name || "Token"} centered in the map view.`);
    return true;
  }
  if (command === "edit-token") {
    if (!currentIsDM) throw new Error("Only the room DM can edit tokens.");
    const draft = await ensureTokenEditor().open(token);
    if (!draft) return false;
    if (currentRoomCode !== operationRoomCode || currentUser?.uid !== operationUserUid) {
      throw new Error("The active room or account changed. The token was not updated.");
    }
    await tokenSystem.updateToken(token.id, draft);
    setBattleGameFeelStatus(`${draft.name} was updated.`);
    return true;
  }
  if (command === "monster-concentration-end" || command === "monster-concentration-save") {
    if (!currentIsDM) throw new Error("Only the DM can change monster concentration.");
    if(command === "monster-concentration-save" && token.visibility !== 'dm'){
      const key=conditionActorKey(token);if(!spellOutcomePanelSystem?.revealConcentration(key))throw Error('This creature has no pending concentration check.');return true;
    }
    const answer = command === "monster-concentration-save" ? globalThis.prompt("Constitution saving throw total (roll with the DM)") : null;
    if (command === "monster-concentration-save" && answer === null) return false;
    if (answer !== null && (!answer.trim() || !Number.isFinite(Number(answer)))) throw new Error("Enter a valid save total.");
    const result = await commitCombatActionBarMutation({ token, monsterMutator: (remote) => applyMonsterConcentrationEvent(remote, { type: command === "monster-concentration-end" ? "end" : "save", total: Number(answer) }) });
    reconcileCombatPresentationEffects({ monster: result.monster, monsterId: token.linkedMonsterId });
    setBattleGameFeelStatus(result.monster?.spellcasting?.concentration ? "Concentration maintained." : "Concentration ended.");
    return true;
  }
  if (command === "adjust-hp") return adjustTokenHpFromContext(token);
  if (command === "set-elevation") {
    if (!currentIsDM) throw new Error("Only the room DM can set elevation from this menu.");
    const answer = globalThis.prompt("Token elevation in feet", String(token.elevation ?? token.elevationFeet ?? 0));
    if (answer === null) return false;
    const parsed = Number(answer);
    if (!Number.isFinite(parsed) || parsed < -1000 || parsed > 1000) {
      throw new Error("Token elevation must be a number between -1000 and 1000 feet.");
    }
    const updatedElevation = await tokenSystem.updateTokenElevation(token.id, parsed);
    if (updatedElevation === null) throw new Error("The token elevation could not be updated.");
    setBattleGameFeelStatus(`${token.name || "Token"} elevation set to ${Math.round(parsed)} ft.`);
    return true;
  }
  if (command === "move-floor") {
    if (!currentIsDM) throw new Error("Only the room DM can move tokens between floors directly.");
    tokenSystem?.setSelectedToken?.(token.id, "move-floor-command");
    E.floorSelectorPanel?.querySelector("[data-floor-manage-toggle]")?.click();
    setBattleGameFeelStatus(`Choose a destination floor for ${token.name || "the selected token"}.`);
    return true;
  }
  if (command === "remove-token") {
    if (!currentIsDM) throw new Error("Only the room DM can remove tokens.");
    if (!await requestAppConfirmation(`Remove ${token.name || "this token"} from the map?`, { title: "Remove token", confirmLabel: "Remove" })) return false;
    if (currentRoomCode !== operationRoomCode || currentUser?.uid !== operationUserUid) {
      throw new Error("The active room or account changed. The token was not removed.");
    }
    if (!tokenSystem?.getRoomTokens?.().some((entry) => String(entry.id) === String(token.id))) {
      throw new Error("That token no longer exists.");
    }
    const removed = await tokenSystem.deleteToken(token.id, { confirm: false });
    if (removed !== true) throw new Error("The token could not be removed.");
    return true;
  }
  throw new Error("That token command is unavailable.");
}

function ensureBattleGameFeelSystems() {
  if (!tokenSystem || !floorSystem || !E.battleMapSurface || !E.battleMapScreen) return;
  if (!combatFeedbackSystem) {
    combatFeedbackSystem = createCombatFeedback({
      root: E.battleMapScreen,
      tokenRoot: E.tokenLayer
    });
  }
  if (!floorConnectionMarkerSystem) {
    floorConnectionMarkerSystem = createFloorConnectionMarkers({
      floorSystem,
      tokenSystem,
      interactionController: mapInteractionController,
      getContainer: () => tokenSystem?.getTokenContainerForCurrentView?.(),
      getContext: (token) => ({
        isDm: currentIsDM === true,
        canControl: token ? canOperateCombatToken(token) : false,
        combatActive: initiativeSystem?.getState?.().combatActive === true,
        pixelsPerSquare: getBattleMapGridPixelSize(),
        feetPerSquare: getRulerFeetPerSquare()
      }),
      onUse: ({ connection, token }) => floorSystem.useConnection(connection, { token }),
      onEdit: ({ connection }) => floorSystem.editConnection(connection),
      onStatus: setBattleGameFeelStatus
    });
  }
  if (!tokenContextMenuSystem) {
    tokenContextMenuSystem = createTokenContextMenu({
      surface: E.battleMapSurface,
      tokenSystem,
      getContext: (token) => {
        const initiative = initiativeSystem?.getState?.() || {};
        return {
          isDm: currentIsDM === true,
          canControl: canOperateCombatToken(token),
          canViewStats: (() => {
            const visibility = getTokenStatVisibility({ token, isDm: currentIsDM === true, canControl: canOperateCombatToken(token) });
            return visibility.hp || visibility.ac;
          })(),
          roomCode: getTokenOperationRoomCode(),
          userUid: getTokenOperationUserUid(),
          combatActive: initiative.combatActive === true,
          isCurrentTurn: initiative.combatActive !== true || initiative.currentCombatantId === token.id
        };
      },
      getConnectionOptions: (token) => floorConnectionMarkerSystem?.getConnectionOptions?.(token) || [],
      onAction: executeTokenContextCommand
    });
  }
  tokenContextMenuSystem.setScreen(activeMainScreenName);
  floorConnectionMarkerSystem.setScreen(activeMainScreenName);
  combatFeedbackSystem.setContext({ roomCode: currentRoomCode, screen: activeMainScreenName });
}

ensureBattleGameFeelSystems();

if (activeMainScreenName === "battle") void ensureCombatActionBar();

if (!initiativePanelSystem && E.battleInitiativePanel) {
  initiativePanelSystem = createInitiativePanel({
    root: E.battleInitiativePanel,
    system: initiativeSystem,
    getTokens: function () {
      return tokenSystem?.getRoomTokens?.() || [];
    },
    getIsDm: function () {
      return currentIsDM === true;
    },
    getTokenFloorLabel: function (token) {
      return floorSystem?.getFloorLabel?.(token) || "";
    },
    onLocateToken: async function (token) {
      if (!token?.floorId || !floorSystem?.getState?.().active) return;
      await floorSystem.selectFloor(token.floorId, {
        reason: "initiative-locate",
        broadcast: currentIsDM === true
      });
    },
    tokenRoot: E.battleMapSurface || document
  });
}

if (!movementPanelSystem && E.battleInitiativePanel) {
  const movementRoot = E.battleInitiativePanel.querySelector(
    "[data-movement-panel]"
  );
  if (movementRoot) {
    movementPanelSystem = createMovementPanel({
      root: movementRoot,
      system: movementSystem,
      getIsDm: function () {
        return currentIsDM === true;
      },
      getMapElement: function () {
        return tokenSystem?.getTokenContainerForCurrentView?.() || null;
      },
      onCancel: function () {
        tokenSystem?.cancelPendingMovement?.();
      },
      onConfirmed: function (state, { pendingMovement, force } = {}) {
        if (!pendingMovement?.tokenId) return;
        const token = tokenSystem?.getRoomTokens?.().find((entry) => entry.id === pendingMovement.tokenId);
        document.dispatchEvent(new CustomEvent("homebrewgod:combat-outcome", {
          detail: {
            id: `movement:${currentRoomCode}:${pendingMovement.tokenId}:${state.movementTurnKey}:${state.movementSpent}`,
            verified: true,
            roomCode: currentRoomCode,
            type: "movement",
            tokenId: pendingMovement.tokenId,
            actorName: token?.name || state.activeTokenName || "Token",
            amount: Number(pendingMovement.distanceFeet) || 0,
            message: `${token?.name || state.activeTokenName || "Token"} moved ${Number(pendingMovement.distanceFeet) || 0} ft${force ? " with DM override" : ""}.`,
            round: initiativeSystem?.getState?.().roundNumber || 0,
            timestamp: Date.now()
          }
        }));
      }
    });
  }
}

document.addEventListener(
  "homebrewgod:tokens-rendered",
  function () {
    movementSystem?.sync(
      currentRoomData || movementSystem.getState(),
      "tokens-rendered"
    );
    if (activeMainScreenName === "battle" && latestCombatEffectRecords.length) {
      synchronizePersistedCombatEffects();
    }
  }
);

initiativeSystem.subscribe(function () {
  const hadPending = Boolean(
    movementSystem?.getState?.().pendingMovement
  );
  if (currentRoomData) {
    movementSystem?.applyRoomSnapshot(currentRoomData);
  } else {
    movementSystem?.sync();
  }
  if (hadPending && !movementSystem?.getState?.().pendingMovement) {
    tokenSystem?.cancelPendingMovement?.();
  } else if ((tokenSystem?.getRoomTokens?.() || []).length > 0) {
    tokenSystem?.render?.(currentRoomData || {});
  }
});


// =====================================================
// APP SECTION 13 — BATTLE MAP / CREATOR TAB NAVIGATION
// =====================================================

function openNavigationTool(toolName, trigger) {
  if (!getTokenOperationRoomCode()) return false;
  if (toolName === "journal") {
    return navigationToolDrawer?.open({
      label: "Campaign Journal",
      element: journalSystem.root,
      trigger
    }) || false;
  }
  if (toolName === "drawing") {
    if (activeMainScreenName !== "battle") navigateMainScreen("battle");
    mapInteractionController.cancel("drawing-start");
    mapDrawingSystem.open();
    return true;
  }
  if (toolName === "animationLibrary") {
    E.animationLibraryButton?.click();
    return true;
  }
  if (toolName === "animationCreator") {
    E.animationCreatorButton?.click();
    return true;
  }
  if (activeMainScreenName !== "battle") navigateMainScreen("battle");
  const tools = {
    combatTracker: { label: "Combat Tracker", element: E.battleInitiativePanel },
    campaignTime: { label: "Calendar / Time", element: E.battleCampaignTimePanel },
    tokenBuilder: { label: "Token Builder", element: E.tokenBuilderControls },
    mapBuilder: { label: "Map Builder", element: E.puzzleMapControls },
    displayOptions: { label: "Display / Controls / Audio", element: E.battleToolsMenu },
    effects: { label: "Active Effects", element: activeEffectsPanel }
  };
  const tool = tools[toolName];
  if (!tool?.element) return false;
  if (toolName === "effects") renderActiveEffectsPanel();
  return navigationToolDrawer?.open({ ...tool, trigger }) || false;
}

function initializeApplicationShell() {
  if (navigationController) return navigationController;
  navigationToolDrawer = createToolDrawer({ document });
  activeEffectsPanel = document.createElement("section");
  activeEffectsPanel.className = "hg-active-effects-panel";
  activeEffectsPanel.innerHTML = `
    <div data-gameplay-effect-panel></div>
    <section class="hg-effect-visual-list">
      <h4>Presentation-only effects</h4>
      <div class="hg-active-effects-list" data-active-effects-list></div>
    </section>`;
  gameplayEffectPanelSystem = createEffectPanel({
    root: activeEffectsPanel.querySelector("[data-gameplay-effect-panel]"),
    registry: gameplayEffectRegistry,
    runtime: gameplayEffectRuntime,
    getTokens: () => tokenSystem?.getRoomTokens?.() || [],
    getIsDm: () => currentIsDM === true,
    getRoomCode: () => currentRoomCode || "",
    getUserId: () => currentUser?.uid || "",
    getContext: gameplayEffectContext,
    getTimingHistory: () => latestSpellTurnHistory,
    getOptionalRollHistory: () => currentRoomData?.optionalRollEvents||[],
    getEscapeHistory: () => [...(currentRoomData?.conditionEscapeReceipts||[]),...(currentRoomData?.ensnaringEscapeEvents||[]).map(row=>({...row,id:row.commandId,createdAtMillis:row.atMillis,conditionName:'Ensnaring Strike',targetName:(tokenSystem?.getRoomTokens?.()||[]).find(t=>t.id===row.targetTokenId)?.name||row.targetTokenId}))],
    getWakeHistory: () => currentRoomData?.conditionWakeReceipts||[],
    getAnimationOptions: () => battleMapAnimations?.library?.list?.() || [],
    onApply: applyGameplayEffect,
    onRemove: removeGameplayEffect,
    onResolveSave: resolveSpellConditionSave,
    onResolveHitTurn: resolveBurningSpellTurn,
    onResolveEnsnaringEscape: resolveEnsnaringEscapeAction,
    onResolveNextHit: resolveNextHitSpellAction,
    onResolveTurnBuff: resolveTurnBuffAction,
    onResolveCommandSave: resolveCommandSaveAction,
    onResolveCommandTurn: resolveCommandTurnAction,
    getTurnBuffRecipient: record => {const token=(tokenSystem?.getRoomTokens?.()||[]).find(t=>t.id===record.targetTokenId);return {token,actor:token?spellOutcomePanelSystem?.getActorForToken(token):null};},
    getHitSpellRoom: () => currentRoomData||{},
    onResolveDamageSave: resolveSpellDamageSave,
    onWakeCondition: resolveSleepWakeAction,
    onReviewTurn: resolveGameplaySpellTurnReview,
    onUseOptionalBonus: useGameplayOptionalBonus
  });
  renderActiveEffectsPanel();
  navigationController = createSidebarNavigation({
    document,
    onNavigate: (screenName) => { void requestMainScreenNavigation(screenName); },
    onOpenTool: (toolName, trigger) => {
      void (async () => {
        if (await confirmActiveCreatorNavigation("battle")) {
          openNavigationTool(toolName, trigger);
        }
      })();
    },
    onOpenWorkshop: (request) => {
      void (async () => {
        if (await confirmActiveCreatorNavigation("workshop")) {
          await browseWorkshop(request);
        }
      })();
    }
  });
  navigationController.setContext({
    screen: activeMainScreenName || "auth",
    role: currentIsDM ? "dm" : "player",
    roomOpen: Boolean(currentRoomCode)
  });
  return navigationController;
}

initializeApplicationShell();

document.addEventListener("homebrewgod:workshop-publish", function (event) {
  void publishToWorkshop(event.detail || {});
});

document.addEventListener("homebrewgod:workshop-browse", function (event) {
  void browseWorkshop(event.detail || {});
});

function applyBattleZoom() {
  const scale = "scale(" + battleZoom + ")";

  if (E.battleMapImage) {
    E.battleMapImage.style.transform = scale;
  }

  if (E.puzzleMapBoard) {
    E.puzzleMapBoard.style.transform = scale;
    E.puzzleMapBoard.style.transformOrigin = "top left";
  }

  text(E.battleZoomText, Math.round(battleZoom * 100) + "%");
  battleMapRuler?.refresh();
  battleMapTemplates?.refresh();
  battleMapVfx?.refresh();
  mapDrawingSystem.syncContext();
  fogOfWarSystem?.syncContext();
  visionSystem?.syncContext();
  mapObjectSystem?.syncContext();
}

function openToolTab(viewName) {
  if (!currentRoomCode) {
    alert("Open a room first.");
    return;
  }

  const toolUrl = new URL(window.location.href);

  toolUrl.searchParams.set("room", currentRoomCode);
  toolUrl.searchParams.set("view", viewName);

  window.open(toolUrl.toString(), "_blank");
}

async function getCombatSummonCatalog() {
  if (!currentRoomCode) return { tokens: [], players: [] };
  const playersByUid = new Map();
  latestActivePlayersSnapshot?.forEach?.((entry) => {
    const player = entry.data?.() || {};
    if (player.uid && !playersByUid.has(player.uid)) {
      playersByUid.set(player.uid, {
        uid: player.uid,
        name: player.displayName || "Player"
      });
    }
  });
  try {
    const [monsterSnapshot, characterSnapshot, playerSnapshot, npcRecords, summonPresets] = await Promise.all([
      getDocs(collection(db, "rooms", currentRoomCode, "monsters")),
      getDocs(collection(db, "rooms", currentRoomCode, "characters")),
      getDocs(collection(db, "rooms", currentRoomCode, "players")),
      currentUser ? getNpcPersistenceSystem().list().catch(() => []) : [],
      currentUser ? getSummonPersistenceSystem().list().catch(() => []) : []
    ]);
    playerSnapshot.docs.forEach((entry) => {
      const player = entry.data() || {};
      if (player.uid && !playersByUid.has(player.uid)) {
        playersByUid.set(player.uid, {
          uid: player.uid,
          name: player.displayName || "Player"
        });
      }
    });
    return {
      tokens: [
        ...monsterSnapshot.docs.map((entry) => {
          const record = entry.data() || {};
          return {
            type: "monster", id: entry.id, name: record.name || "Unnamed Monster",
            imageUrl: record.imageUrl || record.image?.url || "",
            sizeCategory: String(record.size || "medium").toLowerCase(), tokenType: "enemy"
          };
        }),
        ...characterSnapshot.docs.map((entry) => {
          const record = entry.data() || {};
          return {
            type: "character", id: entry.id,
            name: record.identity?.name || record.name || "Unnamed Character",
            imageUrl: record.identity?.image?.url || record.imageUrl || "",
            sizeCategory: String(record.identity?.size || record.size || "medium").toLowerCase(),
            tokenType: "player"
          };
        }),
        ...npcRecords.map((record) => ({
          type: "npc", id: record.id, libraryId: `npc:${record.id}`,
          name: record.name || "Unnamed NPC", imageUrl: record.portraitUrl || record.imageUrl || "",
          sizeCategory: String(record.combat?.size || record.size || "medium").toLowerCase(),
          tokenType: "npc", ac: record.combat?.ac, maxHp: record.combat?.hp,
          speed: record.combat?.speed, combatEnabled: record.combat?.enabled === true
        }))
      ],
      players: [...playersByUid.values()],
      presets: summonPresets.map((preset) => ({
        id: preset.id,
        name: preset.name,
        automation: summonPresetAutomation(preset)
      }))
    };
  } catch (error) {
    console.warn("Could not load summon token choices:", error);
    return { tokens: [], players: [...playersByUid.values()] };
  }
}

function getAccountLibraryIndexSystem() {
  if (accountLibraryIndex) return accountLibraryIndex;
  accountLibraryIndex = createAccountLibraryIndex({
    db, collection, doc, getDoc, getDocs, setDoc, deleteDoc, writeBatch,
    getUserId: () => currentUser?.uid || "",
    getUserName: () => currentUser?.displayName || currentRoomData?.dmName || "Homebrew God Creator"
  });
  return accountLibraryIndex;
}

async function syncAccountLibraryRecord({ assetType, sourceRecordId, roomCode = currentRoomCode, roomName = currentRoomData?.roomName, record } = {}) {
  const result = await getAccountLibraryIndexSystem().syncNative({
    assetType, sourceRecordId, roomCode, roomName: roomName || roomCode || "Unnamed Campaign", record
  });
  libraryAggregator?.invalidate?.();
  return result;
}

async function removeAccountLibraryRecord(assetType, sourceRecordId) {
  const result = await getAccountLibraryIndexSystem().removeNative(assetType, sourceRecordId);
  libraryAggregator?.invalidate?.();
  return result;
}

async function importWorkshopAsset(asset, replaceRecordId = "") {
  if (!currentUser) throw new Error("Sign in before importing Workshop content.");
  const copy = prepareWorkshopCopy(asset, {
    idFactory: () => replaceRecordId || crypto.randomUUID()
  });
  const provenance = copy.provenance;

  if (copy.assetType === "monster") {
    if (!currentRoomCode || !currentIsDM) {
      throw new Error("Only the room DM can add Workshop monsters to this room library.");
    }
    const monsterId = replaceRecordId || copy.recordId;
    const reference = doc(db, "rooms", currentRoomCode, "monsters", monsterId);
    const updatedAtMillis = Date.now();
    const monsterRecord = await runTransaction(db, async (transaction) => {
      const previous = await transaction.get(reference);
      const previousData = previous.exists() ? previous.data() : {};
      const record = {
        ...copy.content,
        ...provenance,
        id: monsterId,
        roomCode: currentRoomCode,
        ownerUid: previousData.ownerUid || currentRoomData?.dmUid || currentUser.uid,
        ownerName: currentRoomData?.dmName || currentUser.displayName || "Unnamed DM",
        revision: previous.exists() ? (Number(previousData.revision) || 0) + 1 : 1,
        createdAt: previousData.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedAtMillis
      };
      transaction.set(reference, record);
      return record;
    });
    try {
      await syncAccountLibraryRecord({ assetType: "monster", sourceRecordId: monsterId, record: monsterRecord });
    } catch (error) {
      console.warn("Could not update the account library index:", error);
    }
    return { assetType: "monster", recordId: monsterId };
  }

  if (copy.assetType === "animation") {
    const animationId = replaceRecordId || copy.recordId;
    const library = animationDocumentSession.library;
    const ownership = { kind: "user", scope: "user", ownerId: currentUser.uid, roomId: null };
    const definition = { ...copy.content, id: animationId, ownership };
    let candidate;
    if (replaceRecordId) {
      const existing = library.getAnimation(animationId);
      if (!existing) {
        await animationDocumentSession.persistence?.load?.({ force: true });
      }
      if (!library.getAnimation(animationId)) throw new Error("Your imported animation copy is unavailable.");
      candidate = library.prepareAnimationSave(definition, { animationId });
      await animationDocumentSession.persistence.saveAnimation(candidate);
      library.updateAnimation(animationId, definition);
    } else {
      candidate = library.prepareAnimationSave(definition);
      await animationDocumentSession.persistence.saveAnimation(candidate);
      library.registerAnimation(candidate);
    }
    await setDoc(doc(db, "users", currentUser.uid, "animations", animationId), provenance, { merge: true });
    return { assetType: "animation", recordId: animationId };
  }

  if (["magic-item", "weapon", "armor"].includes(copy.assetType)) {
    const recordId = replaceRecordId || copy.recordId;
    const persistence = getMagicItemPersistenceSystem();
    const saved = await persistence.save({
      ...copy.content,
      ...provenance,
      id: recordId,
      itemType: copy.assetType === "weapon" || copy.assetType === "armor"
        ? copy.assetType
        : copy.content.itemType
    });
    libraryAggregator?.invalidate?.();
    return { assetType: "magic-item", recordId: saved.id };
  }

  if (copy.assetType === "spell") {
    const recordId = replaceRecordId || copy.recordId;
    const saved = await getSpellPersistenceSystem().save({
      ...copy.content,
      ...provenance,
      id: recordId
    });
    libraryAggregator?.invalidate?.();
    return { assetType: "spell", recordId: saved.id };
  }

  if (copy.assetType === "npc") {
    const recordId = replaceRecordId || copy.recordId;
    let existingScope = { roomCode: "", roomName: "" };
    if (replaceRecordId) {
      try {
        const existing = await getNpcPersistenceSystem().load(recordId);
        existingScope = { roomCode: existing.roomCode, roomName: existing.roomName };
      } catch {}
    }
    const saved = await getNpcPersistenceSystem().save({
      ...copy.content,
      ...provenance,
      id: recordId,
      ...existingScope
    });
    libraryAggregator?.invalidate?.();
    return { assetType: "npc", recordId: saved.id };
  }

  if (copy.assetType === "encounter") {
    const recordId = replaceRecordId || copy.recordId;
    const saved = await getEncounterPersistenceSystem().save({
      ...copy.content,
      ...provenance,
      id: recordId
    });
    libraryAggregator?.invalidate?.();
    return { assetType: "encounter", recordId: saved.id };
  }

  if (copy.assetType === "summon") {
    const recordId = replaceRecordId || copy.recordId;
    const saved = await getSummonPersistenceSystem().save({
      ...copy.content,
      ...provenance,
      id: recordId
    });
    libraryAggregator?.invalidate?.();
    return { assetType: "summon", recordId: saved.id };
  }

  if (copy.assetType === "map") {
    if (!currentRoomCode || !currentIsDM) {
      throw new Error("Only the room DM can add Workshop maps to this room library.");
    }
    const mapId = replaceRecordId || copy.recordId;
    const reference = doc(db, "rooms", currentRoomCode, "maps", mapId);
    const previous = replaceRecordId ? await getDoc(reference) : null;
    const previousData = previous?.exists?.() ? previous.data() : {};
    const updatedAtMillis = Date.now();
    const mapRecord = {
      ...copy.content,
      ...provenance,
      id: mapId,
      ownerUid: currentRoomData?.dmUid || currentUser.uid,
      ownerName: currentRoomData?.dmName || currentUser.displayName || "Unnamed DM",
      createdAt: previousData.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedAtMillis
    };
    await setDoc(reference, mapRecord);
    try {
      await syncAccountLibraryRecord({ assetType: "map", sourceRecordId: mapId, record: mapRecord });
    } catch (error) {
      console.warn("Could not update the account library index:", error);
    }
    return { assetType: "map", recordId: mapId };
  }

  const recordId = replaceRecordId || copy.recordId;
  await setDoc(doc(db, "users", currentUser.uid, "workshopLibrary", recordId), {
    ...copy.content,
    ...provenance,
    id: recordId,
    assetType: copy.assetType,
    updatedAt: serverTimestamp(),
    updatedAtMillis: Date.now()
  });
  return { assetType: copy.assetType, recordId };
}

async function loadImportedWorkshopAsset(asset) {
  if (!currentUser || !asset?.localRecordId) {
    throw new Error("That independent library copy is unavailable.");
  }
  if (asset.assetType === "monster") {
    if (!currentRoomCode) throw new Error("Open the room that owns this monster copy.");
    const snapshot = await getDoc(doc(db, "rooms", currentRoomCode, "monsters", asset.localRecordId));
    if (!snapshot.exists()) throw new Error("That independent monster copy is unavailable in this room.");
    return { ...asset, content: { ...snapshot.data(), id: snapshot.id } };
  }
  if (asset.assetType === "animation") {
    let definition = animationDocumentSession.library.getAnimation(asset.localRecordId);
    if (!definition) {
      await animationDocumentSession.persistence?.load?.({ force: true });
      definition = animationDocumentSession.library.getAnimation(asset.localRecordId);
    }
    if (!definition) throw new Error("That independent animation copy is unavailable.");
    return { ...asset, content: JSON.parse(JSON.stringify(definition)) };
  }
  if (["magic-item", "weapon", "armor"].includes(asset.assetType)) {
    const item = await getMagicItemPersistenceSystem().load(asset.localRecordId);
    return { ...asset, content: item };
  }
  if (asset.assetType === "spell") {
    const spell = await getSpellPersistenceSystem().load(asset.localRecordId);
    return { ...asset, content: spell };
  }
  if (asset.assetType === "npc") {
    const npc = await getNpcPersistenceSystem().load(asset.localRecordId);
    return { ...asset, content: npc };
  }
  if (asset.assetType === "encounter") {
    const encounter = await getEncounterPersistenceSystem().load(asset.localRecordId);
    return { ...asset, content: encounter };
  }
  if (asset.assetType === "summon") {
    const preset = await getSummonPersistenceSystem().load(asset.localRecordId);
    return { ...asset, content: preset };
  }
  if (asset.assetType === "map") {
    if (!currentRoomCode) throw new Error("Open the room that owns this map copy.");
    const snapshot = await getDoc(doc(db, "rooms", currentRoomCode, "maps", asset.localRecordId));
    if (!snapshot.exists()) throw new Error("That independent map copy is unavailable in this room.");
    return { ...asset, content: { ...snapshot.data(), id: snapshot.id } };
  }
  const snapshot = await getDoc(doc(db, "users", currentUser.uid, "workshopLibrary", asset.localRecordId));
  if (!snapshot.exists()) throw new Error("That independent library copy is unavailable.");
  return { ...asset, content: { ...snapshot.data(), id: snapshot.id } };
}

async function useWorkshopAsset({ actionId, asset, localRecordId }) {
  const content = { ...(asset?.content || {}), id: localRecordId || asset?.content?.id };
  if (actionId === "copy-to-current-room" && ["monster", "map"].includes(asset?.assetType)) {
    if (!currentRoomCode || !currentIsDM) throw new Error("Open the destination room as its DM before copying campaign content.");
    const copied = await copyLibraryRecordToRoom({
      db, collection, addDoc, updateDoc, serverTimestamp,
      asset, content, roomCode: currentRoomCode,
      roomData: currentRoomData || {}, user: currentUser || {}
    });
    try {
      await syncAccountLibraryRecord({ assetType: copied.assetType, sourceRecordId: copied.recordId, record: copied.record });
    } catch (error) {
      console.warn("Could not update the account library index:", error);
    }
    return { message: `${content.name || asset.name} was copied into ${currentRoomData?.roomName || currentRoomCode} with a new ID.`, recordId: copied.recordId };
  }
  if (actionId === "create-token" && asset?.assetType === "monster") {
    if (!tokenSystem?.createMonsterLinkedToken) throw new Error("The token system is not ready.");
    const token = await tokenSystem.createMonsterLinkedToken(content);
    navigateMainScreen("battle");
    return { message: `${content.name || asset.name} token created on the active map.`, token };
  }
  if (actionId === "edit-copy" && asset?.assetType === "monster") {
    navigateMainScreen("monsterCreator");
    return { message: "Independent monster copy opened in Monster Creator." };
  }
  if (["edit-copy", "assign-animation"].includes(actionId) && asset?.assetType === "animation") {
    E.animationLibraryButton?.click();
    return { message: actionId === "assign-animation" ? "Animation Library opened for assignment." : "Independent animation copy opened in the Animation Library." };
  }
  if (actionId === "edit-copy" && ["magic-item", "weapon", "armor"].includes(asset?.assetType)) {
    navigateMainScreen("magicItemCreator");
    const creator = await initMagicItemCreatorSystem();
    if (!await creator.openItem(content, { duplicate: !localRecordId && !asset.libraryRecord })) {
      return { message: "Kept the unsaved magic item draft." };
    }
    return { message: "Independent magic item copy opened in Magic Item Creator." };
  }
  if (["edit-copy", "assign-animation"].includes(actionId) && asset?.assetType === "spell") {
    navigateMainScreen("spellCreator");
    const creator = await initSpellCreatorSystem();
    if (!await creator.openSpell(content, { duplicate: !localRecordId && !asset.libraryRecord })) {
      return { message: "Kept the unsaved spell draft." };
    }
    if (actionId === "assign-animation") await creator.editAnimations(false);
    return { message: actionId === "assign-animation" ? "Spell opened for animation assignment." : "Independent spell copy opened in Spell Creator." };
  }
  if (["edit-copy", "duplicate"].includes(actionId) && asset?.assetType === "npc") {
    navigateMainScreen("npcCreator");
    const creator = await initNpcCreatorSystem();
    if (!await creator.openNpc(content, { duplicate: actionId === "duplicate" || (!localRecordId && !asset.libraryRecord) })) {
      return { message: "Kept the unsaved NPC draft." };
    }
    return { message: actionId === "duplicate" ? "Independent NPC copy opened in NPC Creator." : "NPC opened in NPC Creator." };
  }
  if (actionId === "copy-to-current-room" && asset?.assetType === "npc") {
    if (!currentRoomCode) throw new Error("Open the destination campaign before copying this NPC.");
    const saved = await getNpcPersistenceSystem().save({
      ...content,
      id: crypto.randomUUID(),
      name: `${content.name || asset.name} Copy`,
      roomCode: currentRoomCode,
      roomName: currentRoomData?.roomName || currentRoomCode,
      copiedFromNpcId: content.id || asset.sourceRecordId,
      copiedFromLibraryId: asset.libraryId || `npc:${content.id || asset.sourceRecordId}`,
      createdAtMillis: Date.now()
    });
    libraryAggregator?.invalidate?.();
    return { message: `${saved.name} was copied into ${saved.roomName} with a new ID.`, recordId: saved.id };
  }
  if (actionId === "create-token" && asset?.assetType === "npc") {
    const token = await createNpcMapToken(content);
    return { message: `${content.name || asset.name} token created on the active map.`, token };
  }
  if (["edit-copy", "duplicate"].includes(actionId) && asset?.assetType === "encounter") {
    navigateMainScreen("encounterCreator");
    const creator = await initEncounterCreatorSystem();
    if (!await creator.openEncounter(content, { duplicate: actionId === "duplicate" || (!localRecordId && !asset.libraryRecord) })) {
      return { message: "Kept the unsaved encounter draft." };
    }
    return { message: actionId === "duplicate" ? "Independent encounter copy opened in Encounter Creator." : "Encounter opened in Encounter Creator." };
  }
  if (actionId === "use-encounter" && asset?.assetType === "encounter") {
    const result = await loadEncounterIntoCurrentRoom(content);
    return { ...result, message: result.cancelled ? "Encounter load cancelled." : `${content.name || asset.name} loaded on the Battle Map.` };
  }
  if (["edit-copy", "use-summon"].includes(actionId) && asset?.assetType === "summon") {
    navigateMainScreen("summonCreator");
    const creator = await initSummonCreatorSystem();
    if (!await creator.openPreset(content, { duplicate: actionId === "edit-copy" && !localRecordId && !asset.libraryRecord })) {
      return { message: "Kept the unsaved summon draft." };
    }
    if (actionId === "use-summon") return creator.usePreset();
    return { message: "Summon preset opened in Summon Creator." };
  }
  if (actionId === "use-map" && asset?.assetType === "map") {
    if (!currentRoomCode || !currentIsDM) throw new Error("Open a room as its DM before using this map.");
    const map = {
      id: localRecordId || content.id || asset.sourceRecordId,
      name: content.name || asset.name || "Unnamed Map",
      url: content.url || content.imageUrl,
      publicId: content.publicId || null,
      deleteToken: content.deleteToken || null,
      deleteTokenCreatedAtMillis: content.deleteTokenCreatedAtMillis || null,
      savedToLibrary: true
    };
    await setCurrentRoomMap(map);
    showSharedMap(map);
    navigateMainScreen("battle");
    return { message: `${map.name} is now on the battle map.` };
  }
  if (
    actionId === "add-to-character" &&
    ["magic-item", "weapon", "armor"].includes(
      asset?.assetType
    )
  ) {
    navigateMainScreen("characterCreator");
    const creator =
      await initCharacterCreatorSystem();
    const queued =
      creator.queueMagicItem(content);

    return {
      message: queued.added
        ? `${content.name || asset.name} was added to the current character as an independent copy.`
        : `Choose a character to add ${content.name || asset.name}.`
    };
  }
  if (actionId === "add-to-character" && asset?.assetType === "spell") {
    navigateMainScreen("characterCreator");
    const creator = await initCharacterCreatorSystem();
    const queued = creator.queueSpell(content);
    return {
      message: queued.added
        ? `${content.name || asset.name} was added to the current character as an independent copy.`
        : `Choose a character to add ${content.name || asset.name}.`
    };
  }
  if (actionId === "add-to-character") {
    navigateMainScreen("characterCreator");
    document.dispatchEvent(new CustomEvent("homebrewgod:library-use", { detail: { actionId, asset, localRecordId } }));
    return { message: `${asset.name} is ready in Character Creator.` };
  }
  document.dispatchEvent(new CustomEvent("homebrewgod:library-use", { detail: { actionId, asset, localRecordId } }));
  return { message: `${asset.name} is ready to use.` };
}

function getMagicItemPersistenceSystem() {
  if (magicItemPersistence) return magicItemPersistence;
  magicItemPersistence = createMagicItemPersistence({
    db, collection, doc, getDoc, getDocs, setDoc, deleteDoc,
    query, orderBy, limit, startAfter, serverTimestamp, runTransaction,
    getUserId: () => currentUser?.uid || ""
  });
  return magicItemPersistence;
}

function getSpellPersistenceSystem() {
  if (spellPersistence) return spellPersistence;
  spellPersistence = createSpellPersistence({
    db, collection, doc, getDoc, getDocs, setDoc, deleteDoc,
    query, orderBy, limit, startAfter, serverTimestamp, runTransaction,
    getUserId: () => currentUser?.uid || ""
  });
  return spellPersistence;
}

function getNpcPersistenceSystem() {
  if (npcPersistence) return npcPersistence;
  npcPersistence = createNpcPersistence({
    db, collection, doc, getDoc, getDocs, setDoc, deleteDoc,
    query, orderBy, limit, startAfter, serverTimestamp, runTransaction,
    getUserId: () => currentUser?.uid || ""
  });
  return npcPersistence;
}
function getNpcRelationshipPersistenceSystem() {
  if (npcRelationshipPersistence) return npcRelationshipPersistence;
  npcRelationshipPersistence = createNpcRelationshipPersistence({
    db, collection, doc, getDoc, getDocs, setDoc, deleteDoc,
    query, orderBy, limit, startAfter, serverTimestamp, runTransaction,
    getUserId: () => currentUser?.uid || ""
  });
  return npcRelationshipPersistence;
}

function getEncounterPersistenceSystem() {
  if (encounterPersistence) return encounterPersistence;
  encounterPersistence = createEncounterPersistence({
    db, collection, doc, getDoc, getDocs, setDoc, deleteDoc,
    query, orderBy, limit, startAfter, serverTimestamp, runTransaction,
    getUserId: () => currentUser?.uid || ""
  });
  return encounterPersistence;
}

function getSummonPersistenceSystem() {
  if (summonPersistence) return summonPersistence;
  summonPersistence = createSummonPersistence({
    db, collection, doc, getDoc, getDocs, setDoc, deleteDoc,
    query, orderBy, limit, startAfter, serverTimestamp, runTransaction,
    getUserId: () => currentUser?.uid || ""
  });
  return summonPersistence;
}

async function createNpcMapToken(npc, placement = {}) {
  if (!tokenSystem?.createAutomationToken) throw new Error("The token system is not ready.");
  const combat = npc?.combat || {};
  const token = await tokenSystem.createAutomationToken({
    sourceType: "npc",
    sourceId: npc.id,
    name: npc.name,
    imageUrl: npc.portraitUrl || npc.imageUrl || "",
    tokenType: "npc",
    ac: combat.ac,
    maxHp: combat.hp,
    currentHp: combat.hp,
    speed: combat.speed,
    combatEnabled: combat.enabled === true,
    ownership: { mode: "dm" },
    initiative: "none",
    duration: { mode: "permanent", value: 1 },
    onEnd: { mode: "leave", dismissAnimationId: "" },
    createdByUid: currentUser?.uid || "",
    automationKind: placement.automationKind,
    x: placement.x,
    y: placement.y,
    elevation: placement.elevation
  });
  navigateMainScreen("battle");
  return token;
}

function captureCurrentEncounterDraft() {
  if (!currentRoomCode || !currentIsDM) throw new Error("Open the destination room as its DM first.");
  const currentMap = buildMapFromRoomFields(currentRoomData || {});
  const initiativeByTokenId = new Map((initiativeSystem?.getState?.().initiativeOrder || [])
    .map((entry) => [entry.tokenId, entry.totalInitiative]));
  const combatants = (tokenSystem?.getRoomTokens?.() || []).flatMap((token) => {
    const npcId = String(token.linkedNpcId || (token.sourceType === "npc" ? token.sourceId : "") || "").trim();
    const monsterId = String(token.linkedMonsterId || (token.sourceType === "monster" ? token.sourceId : "") || "").trim();
    const assetType = npcId ? "npc" : monsterId ? "monster" : "";
    const sourceRecordId = npcId || monsterId;
    if (!assetType || !sourceRecordId) return [];
    return [{
      id: crypto.randomUUID(),
      assetType,
      libraryId: `${assetType}:${sourceRecordId}`,
      sourceRecordId,
      sourceRoomCode: assetType === "monster" ? currentRoomCode : "",
      sourceRoomName: assetType === "monster" ? currentRoomData?.roomName || currentRoomCode : "",
      name: token.name || (assetType === "npc" ? "NPC" : "Monster"),
      thumbnailUrl: token.imageUrl || "",
      x: token.x,
      y: token.y,
      elevation: token.elevationFeet ?? token.elevation ?? 0,
      initiativePreset: initiativeByTokenId.has(token.id) ? initiativeByTokenId.get(token.id) : null
    }];
  });
  const mapRef = currentMap?.id ? {
    assetType: "map",
    libraryId: `map:${currentMap.id}`,
    sourceRecordId: currentMap.id,
    sourceRoomCode: currentRoomCode,
    sourceRoomName: currentRoomData?.roomName || currentRoomCode,
    name: currentMap.name,
    thumbnailUrl: currentMap.url
  } : null;
  return {
    roomCode: currentRoomCode,
    roomName: currentRoomData?.roomName || currentRoomCode,
    mapRef,
    combatants,
    lighting: {},
    environment: currentMap?.name ? `Battle setup on ${currentMap.name}` : ""
  };
}

function currentEncounterOperationIdentity() {
  return {
    roomCode: currentRoomCode || "",
    userId: currentUser?.uid || "",
    isDm: currentIsDM === true
  };
}

async function copyEncounterRoomAsset(record, content, context) {
  assertEncounterOperationCurrent(context, currentEncounterOperationIdentity());
  if (String(record.sourceRoomCode || "").toUpperCase() === context.roomCode) {
    return { assetType: record.assetType, recordId: record.sourceRecordId, record: { ...content, id: record.sourceRecordId } };
  }
  const copied = await copyLibraryRecordToRoom({
    db, collection, addDoc, updateDoc, serverTimestamp,
    asset: record,
    content,
    roomCode: context.roomCode,
    roomData: context.roomData,
    user: { uid: context.userId, displayName: context.roomData.dmName || "Unnamed DM" }
  });
  assertEncounterOperationCurrent(context, currentEncounterOperationIdentity());
  try {
    await syncAccountLibraryRecord({
      assetType: copied.assetType,
      sourceRecordId: copied.recordId,
      roomCode: context.roomCode,
      roomName: context.roomData.roomName,
      record: copied.record
    });
  } catch (error) {
    console.warn("Could not update the account library index:", error);
  }
  return copied;
}

async function replaceCurrentBattleWithEncounter(prepared) {
  if (!tokenSystem?.createAutomationToken) throw new Error("The token system is not ready.");
  const context = createEncounterOperationContext({
    roomCode: currentRoomCode,
    roomData: currentRoomData,
    userId: currentUser?.uid,
    isDm: currentIsDM
  });
  const retainedMap = buildMapFromRoomFields(context.roomData);
  preflightEncounterReplacement(prepared, { retainedMap });
  const [tokenSnapshot, dmTokenSnapshot, gameplayEffectSnapshot, combatEffectSnapshot] = await Promise.all([
    getDocs(collection(db, "rooms", context.roomCode, "tokens")),
    getDocs(collection(db, "rooms", context.roomCode, "dmTokens")),
    getDocs(collection(db, "rooms", context.roomCode, "effects")),
    getDocs(collection(db, "rooms", context.roomCode, "combatEffects"))
  ]);
  assertEncounterOperationCurrent(context, currentEncounterOperationIdentity());
  const replacementWriteCount = 1 + tokenSnapshot.docs.length + dmTokenSnapshot.docs.length
    + gameplayEffectSnapshot.docs.length + combatEffectSnapshot.docs.length
    + prepared.combatants.length;
  if (replacementWriteCount > 500) {
    throw new Error("This battle is too large to replace safely in one atomic operation. Remove some tokens or effects first.");
  }

  const stagedMap = prepared.map
    ? await copyEncounterRoomAsset(prepared.map.record, prepared.map.content, context)
    : null;
  const stagedCombatants = [];
  for (const entry of prepared.combatants) {
    if (entry.placement.assetType === "monster") {
      stagedCombatants.push({
        ...entry,
        staged: await copyEncounterRoomAsset(entry.record, entry.content, context)
      });
    } else {
      stagedCombatants.push({ ...entry, staged: { recordId: entry.record.sourceRecordId, record: entry.content } });
    }
  }
  assertEncounterOperationCurrent(context, currentEncounterOperationIdentity());
  let selectedMap = retainedMap;
  if (stagedMap) {
    const content = stagedMap.record || {};
    selectedMap = {
      id: stagedMap.recordId,
      name: content.name || prepared.map.reference.name || "Encounter Map",
      url: content.url || content.imageUrl,
      publicId: content.publicId || null,
      deleteToken: content.deleteToken || null,
      deleteTokenCreatedAtMillis: content.deleteTokenCreatedAtMillis || null,
      savedToLibrary: true,
      timeVariants: content.timeVariants || content.timeOfDayVariants || null
    };
    preflightEncounterReplacement({ ...prepared, map: { ...prepared.map, content } }, { retainedMap });
  }

  const result = await runRecoverableEncounterStaging({
    entries: stagedCombatants,
    stageToken: async (entry) => {
      assertEncounterOperationCurrent(context, currentEncounterOperationIdentity());
      const placement = entry.placement;
      const combat = entry.content.combat || {};
      return tokenSystem.createAutomationToken({
        sourceType: placement.assetType,
        sourceId: placement.assetType === "monster" ? entry.staged.recordId : entry.content.id,
        name: entry.content.name || placement.name,
        imageUrl: entry.content.portraitUrl || entry.content.imageUrl || "",
        tokenType: placement.assetType === "monster" ? "enemy" : "npc",
        ac: combat.ac,
        maxHp: combat.hp,
        currentHp: combat.hp,
        speed: combat.speed,
        combatEnabled: combat.enabled === true,
        ownership: { mode: "dm" },
        initiative: "none",
        duration: { mode: "permanent", value: 1 },
        onEnd: { mode: "leave", dismissAnimationId: "" },
        automationKind: "encounter",
        createdByUid: context.userId,
        x: placement.x,
        y: placement.y,
        elevation: placement.elevation,
        mapMode: stagedMap ? "single" : undefined,
        tileKey: stagedMap ? null : undefined,
        expectedRoomCode: context.roomCode,
        expectedUserUid: context.userId,
        activationState: "pending",
        encounterOperationId: context.operationId
      });
    },
    cleanupToken: (token) => deleteDoc(
      doc(db, "rooms", context.roomCode, "tokens", token.id)
    ),
    activate: async (createdTokens) => {
      assertEncounterOperationCurrent(context, currentEncounterOperationIdentity());
      const initiativeOrder = createdTokens.map(({ token, entry }) => ({
        ...combatantFromToken(token),
        ...(entry.placement.initiativePreset == null
          ? {}
          : { totalInitiative: entry.placement.initiativePreset })
      }));
      const resetFields = buildEncounterBattleResetFields(context.roomData, initiativeOrder);
      const batch = writeBatch(db);
      for (const tokenDoc of tokenSnapshot.docs) batch.delete(tokenDoc.ref);
      for (const tokenDoc of dmTokenSnapshot.docs) batch.delete(tokenDoc.ref);
      for (const effectDoc of gameplayEffectSnapshot.docs) batch.delete(effectDoc.ref);
      for (const effectDoc of combatEffectSnapshot.docs) batch.delete(effectDoc.ref);
      for (const { token } of createdTokens) {
        batch.update(doc(db, "rooms", context.roomCode, "tokens", token.id), {
          activationState: "active",
          encounterOperationId: deleteField(),
          updatedAtMillis: Date.now(),
          updatedAt: serverTimestamp()
        });
      }
      const roomPatch = {
        ...resetFields,
        ...(stagedMap ? {
          currentMap: normalizeCurrentMapData(selectedMap),
          activePuzzleTileKey: null,
          puzzleViewMode: "single",
          ...legacyCurrentMapFieldDeletions()
        } : {}),
        updatedAt: serverTimestamp()
      };
      batch.update(doc(db, "rooms", context.roomCode), roomPatch);
      await batch.commit();
      return { createdTokens, resetFields };
    }
  });

  const stillCurrent = currentRoomCode === context.roomCode
    && currentUser?.uid === context.userId
    && currentIsDM === true;
  if (!stillCurrent) {
    return {
      tokenIds: result.createdTokens.map(({ token }) => token.id),
      mapId: selectedMap?.id || null,
      activatedInBackground: true
    };
  }
  currentRoomData = {
    ...withoutLegacyCurrentMapFields(context.roomData, selectedMap),
    ...result.resetFields,
    ...(stagedMap ? { activePuzzleTileKey: null, puzzleViewMode: "single" } : {})
  };
  initiativeSystem?.applyRoomSnapshot?.(currentRoomData);
  movementSystem?.applyRoomSnapshot?.(currentRoomData);
  campaignTimeSystem?.applyRoomSnapshot?.(currentRoomData);
  cancelActiveSpellCasting();
  clearCombatActionTargeting();
  combatEffectLifecycle.clear("battle-replaced", {
    emit: false,
    cleanup: false,
    playEnd: false
  });
  latestCombatEffectRecords = [];
  clearGameplayEffectsForRoomExit();
  showSharedMap(selectedMap);
  renderPuzzleBoard(currentRoomData);
  navigateMainScreen("battle");
  return {
    tokenIds: result.createdTokens.map(({ token }) => token.id),
    mapId: selectedMap?.id || null
  };
}

async function loadEncounterIntoCurrentRoom(encounter) {
  if (!currentRoomCode || !currentIsDM) throw new Error("Open the destination room as its DM before loading an encounter.");
  await initWorkshopSystem();
  return loadEncounter(encounter, {
    resolveLibraryIds: (libraryIds) => libraryAggregator.resolveLibraryIds(libraryIds),
    loadLibraryRecord: (record) => libraryAggregator.load(record),
    hasExistingBattle: async () => Boolean(
      (tokenSystem?.getRoomTokens?.() || []).length
      || buildMapFromRoomFields(currentRoomData || {})
      || initiativeSystem?.getState?.().initiativeOrder?.length
    ),
    confirmReplace: async (prepared) => requestAppConfirmation(
      `Load “${prepared.encounter.name}” into ${currentRoomData?.roomName || currentRoomCode}? This replaces current tokens and initiative. The current map changes only when the encounter includes a map.`,
      { title: "Replace current battle", confirmLabel: "Load Encounter" }
    ),
    replaceBattleState: replaceCurrentBattleWithEncounter
  });
}

async function initMagicItemCreatorSystem() {
  if (magicItemCreatorSystem) {
    await magicItemCreatorSystem.refresh();
    return magicItemCreatorSystem;
  }
  if (!magicItemCreatorModulePromise) {
    magicItemCreatorModulePromise = import("./items/magicItemCreator.js");
  }
  let creatorModule;
  try {
    creatorModule = await magicItemCreatorModulePromise;
  } catch (error) {
    magicItemCreatorModulePromise = null;
    console.error("Magic Item Creator module failed to load:", error);
    throw error;
  }
  magicItemCreatorSystem = creatorModule.createMagicItemCreator({
    screen: E.magicItemCreatorScreen,
    persistence: getMagicItemPersistenceSystem(),
    onBack: () => navigateMainScreen("battle"),
    onPublishToWorkshop: publishToWorkshop,
    onBrowseWorkshop: browseWorkshop,
    getUserId: () => currentUser?.uid || "",
    uploadImage: uploadMapToCloudinary
  });
  return magicItemCreatorSystem;
}

async function initSpellCreatorSystem() {
  if (spellCreatorSystem) {
    await spellCreatorSystem.refresh();
    return spellCreatorSystem;
  }
  if (!spellCreatorModulePromise) {
    spellCreatorModulePromise = import("./spells/spellCreator.js");
  }
  let creatorModule;
  try {
    creatorModule = await spellCreatorModulePromise;
  } catch (error) {
    spellCreatorModulePromise = null;
    console.error("Spell Creator module failed to load:", error);
    throw error;
  }
  // Navigation and release checks may await the same module concurrently.
  // Only one controller may attach handlers to this screen.
  if (spellCreatorSystem) return spellCreatorSystem;
  spellCreatorSystem = creatorModule.createSpellCreator({
    screen: E.spellCreatorScreen,
    persistence: getSpellPersistenceSystem(),
    onBack: () => navigateMainScreen("battle"),
    onPublishToWorkshop: publishToWorkshop,
    onBrowseWorkshop: browseWorkshop,
    onAddToCharacter: async (spell) => {
      navigateMainScreen("characterCreator");
      const creator = await initCharacterCreatorSystem();
      const queued = creator.queueSpell(spell);
      return { message: queued.added ? `${spell.name} was added as an independent character spell.` : `Choose a character to add ${spell.name}.` };
    },
    onEditAnimations: async ({ name, animations, previewOnly }) => {
      await animationDocumentSession.persistence?.load?.();
      const [{ openSpellAnimationPanel }, { assertPersistentAnimationReferences }] = await Promise.all([
        import("./vfx/spellAnimationPanel.js"),
        import("./vfx/animationReferences.js")
      ]);
      const result = await openSpellAnimationPanel({ name, animations, previewOnly });
      if (result && !previewOnly) {
        assertPersistentAnimationReferences(
          { animations: result },
          { library: animationDocumentSession.library, allowMissing: false, allowRoom: false }
        );
      }
      return result;
    },
    getUserId: () => currentUser?.uid || ""
  });
  return spellCreatorSystem;
}

async function initNpcCreatorSystem() {
  if (npcCreatorSystem) {
    await npcCreatorSystem.refresh();
    return npcCreatorSystem;
  }
  if (!npcCreatorModulePromise) npcCreatorModulePromise = import("./npcs/npcCreator.js");
  let creatorModule;
  try { creatorModule = await npcCreatorModulePromise; }
  catch (error) {
    npcCreatorModulePromise = null;
    console.error("NPC Creator module failed to load:", error);
    throw error;
  }
  npcCreatorSystem = creatorModule.createNpcCreator({
    screen: E.npcCreatorScreen,
    persistence: getNpcPersistenceSystem(),
    relationshipPersistence: getNpcRelationshipPersistenceSystem(),
    onBack: () => navigateMainScreen("battle"),
    onPublishToWorkshop: publishToWorkshop,
    onBrowseLibrary: browseWorkshop,
    onCreateToken: async (npc) => ({ token: await createNpcMapToken(npc), message: `${npc.name} token created on the active map.` }),
    getUserId: () => currentUser?.uid || "",
    getCurrentRoomCode: () => currentRoomCode || "",
    getCurrentRoomName: () => currentRoomData?.roomName || currentRoomCode || "",
    getWorldTime: () => campaignTimeSystem?.getState?.().worldTime || 0,
    uploadImage: uploadMapToCloudinary
  });
  return npcCreatorSystem;
}

async function initEncounterCreatorSystem() {
  if (encounterCreatorSystem) {
    await encounterCreatorSystem.refresh();
    return encounterCreatorSystem;
  }
  if (!encounterCreatorModulePromise) encounterCreatorModulePromise = import("./encounters/encounterCreator.js");
  let creatorModule;
  try { creatorModule = await encounterCreatorModulePromise; }
  catch (error) {
    encounterCreatorModulePromise = null;
    console.error("Encounter Creator module failed to load:", error);
    throw error;
  }
  await initWorkshopSystem();
  encounterCreatorSystem = creatorModule.createEncounterCreator({
    screen: E.encounterCreatorScreen,
    persistence: getEncounterPersistenceSystem(),
    onBack: () => navigateMainScreen("battle"),
    onPublishToWorkshop: publishToWorkshop,
    onBrowseLibrary: browseWorkshop,
    onLoadEncounter: loadEncounterIntoCurrentRoom,
    onCaptureCurrentBattle: captureCurrentEncounterDraft,
    listLibraryRecords: () => libraryAggregator.list({ scope: "library" }),
    getUserId: () => currentUser?.uid || "",
    getCurrentRoomCode: () => currentRoomCode || "",
    getCurrentRoomName: () => currentRoomData?.roomName || currentRoomCode || ""
  });
  return encounterCreatorSystem;
}

async function prepareSummonPresetForCurrentRoom(preset) {
  if (!currentRoomCode || currentIsDM !== true) {
    throw new Error("Open the destination campaign as its DM before using a summon preset.");
  }
  await initWorkshopSystem();
  const sourceLibraryId = String(preset?.sourceLibraryId || preset?.source?.libraryId || "");
  const resolved = await libraryAggregator.resolveLibraryIds([sourceLibraryId]);
  const record = resolved.entries?.find((entry) => entry.libraryId === sourceLibraryId);
  let loaded = null;
  let preparedSource = null;
  if (record) {
    loaded = await libraryAggregator.load(record);
    preparedSource = { ...record, ...(loaded.content || {}) };
  } else if (preset?.source?.name) {
    preparedSource = {
      ...preset.source,
      assetType: "custom",
      libraryId: "",
      sourceRecordId: ""
    };
  } else {
    throw new Error("The summon source is unavailable in My Library.");
  }
  if (record?.assetType === "monster" && String(record.sourceRoomCode || "").toUpperCase() !== String(currentRoomCode).toUpperCase()) {
    const copied = await copyEncounterRoomAsset(record, loaded.content || {});
    preparedSource = {
      ...preparedSource,
      libraryId: `monster:${copied.recordId}`,
      sourceRecordId: copied.recordId,
      sourceRoomCode: currentRoomCode,
      sourceRoomName: currentRoomData?.roomName || currentRoomCode,
      ...copied.record
    };
  }
  const automation = summonPresetAutomation(preset, { source: preparedSource });
  document.__homebrewGodPendingSummonAutomation = automation;
  document.dispatchEvent(new CustomEvent("homebrewgod:summon-preset-use", {
    detail: { presetId: preset.id, automation }
  }));
  navigateMainScreen("battle");
  E.animationLibraryButton?.click();
  return {
    automation,
    message: `${preset.name} is ready. Choose it in Summoned Token settings for a spell, attack, or ability.`
  };
}

async function initSummonCreatorSystem() {
  if (summonCreatorSystem) {
    await summonCreatorSystem.refresh();
    return summonCreatorSystem;
  }
  if (!summonCreatorModulePromise) summonCreatorModulePromise = import("./summons/summonCreator.js");
  let creatorModule;
  try { creatorModule = await summonCreatorModulePromise; }
  catch (error) {
    summonCreatorModulePromise = null;
    console.error("Summon Creator module failed to load:", error);
    throw error;
  }
  await initWorkshopSystem();
  summonCreatorSystem = creatorModule.createSummonCreator({
    screen: E.summonCreatorScreen,
    persistence: getSummonPersistenceSystem(),
    onBack: () => navigateMainScreen("battle"),
    onPublishToWorkshop: publishToWorkshop,
    onBrowseLibrary: browseWorkshop,
    onUsePreset: prepareSummonPresetForCurrentRoom,
    listLibraryRecords: () => libraryAggregator.list({ scope: "library" }),
    loadLibraryRecord: (record) => libraryAggregator.load(record),
    getUserId: () => currentUser?.uid || ""
  });
  return summonCreatorSystem;
}

async function initWorkshopSystem() {
  if (workshopSystem) return workshopSystem;
  workshopPersistence = createWorkshopPersistence({
    db, collection, doc, getDoc, getDocs, setDoc, deleteDoc,
    query, where, limit, startAfter, serverTimestamp, runTransaction,
    getUserId: () => currentUser?.uid || "",
    getUserName: () => currentUser?.displayName || currentRoomData?.dmName || "Homebrew God Creator",
    getRoomCode: () => currentRoomCode || "",
    publicBrowse: true
  });
  const adapterConfig = {
    db, collection, doc, getDoc, getDocs, query, orderBy, limit, startAfter,
    getUserId: () => currentUser?.uid || "",
    getUserName: () => currentUser?.displayName || currentRoomData?.dmName || "Homebrew God Creator",
    getRoomCode: () => currentRoomCode || "",
    getIsDM: () => currentIsDM === true
  };
  libraryAggregator = createLibraryAggregator({
    adapters: [
      createAccountLibraryAdapter({
        ...adapterConfig,
        ensureIndex: () => getAccountLibraryIndexSystem().ensure()
      }),
      createAnimationLibraryAdapter(adapterConfig),
      createMagicItemLibraryAdapter(adapterConfig),
      createSpellLibraryAdapter(adapterConfig),
      createNpcLibraryAdapter(adapterConfig),
      createEncounterLibraryAdapter(adapterConfig),
      createSummonLibraryAdapter(adapterConfig)
    ],
    persistence: workshopPersistence,
    loadImportedRecord: loadImportedWorkshopAsset,
    getUserId: () => currentUser?.uid || ""
  });
  workshopSystem = createWorkshop({
    screen: E.workshopScreen,
    persistence: workshopPersistence,
    libraryAggregator,
    importAsset: (asset) => importWorkshopAsset(asset),
    updateImportedAsset: (asset, recordId) => importWorkshopAsset(asset, recordId),
    loadImportedAsset: loadImportedWorkshopAsset,
    onQuickAction: useWorkshopAsset,
    getCurrentUserId: () => currentUser?.uid || "",
    getCurrentRoomCode: () => currentRoomCode || "",
    getCurrentIsDM: () => currentIsDM === true,
    onNavigate: (screenName) => navigateMainScreen(screenName)
  });
  return workshopSystem;
}

async function publishToWorkshop(request) {
  const workshop = await initWorkshopSystem();
  navigateMainScreen("workshop");
  return workshop.publishFromCreator(request);
}

async function browseWorkshop(request = {}) {
  const workshop = await initWorkshopSystem();
  workshop.open(request);
  return workshop;
}

async function initCharacterCreatorSystem() {
  if (characterCreatorSystem) {
    characterCreatorSystem.ensureStarted();
    characterCreatorSystem.connectListeners();
    visualPolish?.refresh();
    return characterCreatorSystem;
  }

  if (!characterCreatorModulePromise) {
    characterCreatorModulePromise = import(
      "./characterCreator/index.js"
    );
  }

  let characterCreatorModule;

  try {
    characterCreatorModule =
      await characterCreatorModulePromise;
  } catch (error) {
    characterCreatorModulePromise = null;
    console.error(
      "Character Creator module failed to load:",
      error
    );
    throw error;
  }

  if (characterCreatorSystem) {
    characterCreatorSystem.ensureStarted();
    characterCreatorSystem.connectListeners();
    visualPolish?.refresh();
    return characterCreatorSystem;
  }

  characterCreatorSystem =
    characterCreatorModule.createCharacterCreator({
    getAnimationLibrary: () => animationDocumentSession.library,
    getSpellAnimationPresentation: () => animationDocumentSession.presentation,
    db,
    doc,
    collection,
    getDoc,
    addDoc,
    updateDoc,
    deleteDoc,
    onSnapshot,
    runTransaction,
    serverTimestamp,

    getMagicItemLibrary: function () {
      return getMagicItemPersistenceSystem()
        .list();
    },

    getCharacterCombatArmor: ({characterId}) => {
      if(!currentRoomCode||!characterId)return null;const actorKey='characters:'+characterId,records=gameplayEffectRuntime.getForActor(actorKey),token=tokenSystem?.getRoomTokens?.().find(token=>conditionActorKey(token)===actorKey&&token.visibility!=='dm')||{id:records[0]?.targetTokenId||'',linkedCharacterId:characterId};return {token,effects:records.filter(effect=>conditionEffectMatchesToken(effect,token)),context:gameplayEffectContext()};
    },
    getCurrentRoomCode: function () {
      return currentRoomCode;
    },

    getCurrentRoomData: function () {
      return currentRoomData;
    },

    getCurrentIsDM: function () {
      return currentIsDM;
    },

    getCurrentUserUid: function () {
      return currentUser
        ? currentUser.uid
        : "";
    },

    getCurrentMembershipState: function () {
      return currentRoomMembershipState;
    },

    uploadCharacterPortrait: function (
      file
    ) {
      return uploadMapToCloudinary(file);
    },

    deleteCharacterPortrait: function (
      publicId,
      context = {}
    ) {
      return deleteCloudinaryAssetWithEndpoint(
        {
          publicId,
          characterId:
            context.characterId ||
            null
        },
        "delete-character-portrait"
      );
    },

    getCharacterMapPlacement: function (characterId) {
      return {supported:typeof tokenSystem?.createCharacterLinkedToken==='function',roomCode:currentRoomCode,isDm:currentIsDM===true,hasMap:Boolean(tokenSystem?.getCurrentTokenTarget?.().mapMode),existingTokenId:tokenSystem?.getCharacterLinkedToken?.(characterId,{currentViewOnly:true,requireControl:true})?.id||''};
    },
    loadCharacterMapToken: characterId => tokenSystem?.loadCharacterLinkedToken?.(characterId,{currentViewOnly:true,requireControl:true}),
    addCharacterToMap: character => addCharacterToCurrentMap({
      character,getScope:()=>({roomCode:currentRoomCode,userUid:currentUser?.uid||'',viewKey:JSON.stringify([currentRoomData?.currentMap?.id||currentRoomData?.currentMapId||'',tokenSystem?.getCurrentTokenTarget?.()])}),
      findToken:value=>tokenSystem.loadCharacterLinkedToken(value,{currentViewOnly:true,requireControl:true}),
      createToken:value=>tokenSystem.createCharacterLinkedToken(value,{allowPlaceholder:true}),
      showMap:()=>{navigateMainScreen('battle');closeBattleMapMenus();tokenSystem.render(currentRoomData||{});},
      selectToken:token=>{tokenSystem.render(currentRoomData||{});tokenSystem.setSelectedToken(token,'character-sheet-map');}
    }),
    createCharacterLinkedToken: function (character) {
      if (
        !tokenSystem ||
        typeof tokenSystem.createCharacterLinkedToken !== "function"
      ) {
        throw new Error(
          "The token system is not ready."
        );
      }

      return tokenSystem.createCharacterLinkedToken(
        character
      );
    },

    syncLinkedCharacterTokens: function (character) {
      if (
        !tokenSystem ||
        typeof tokenSystem.syncLinkedCharacterTokens !== "function"
      ) {
        return {
          characterId:
            character?.id || null,
          updatedCount: 0
        };
      }

      return tokenSystem.syncLinkedCharacterTokens(
        character
      );
    },

    targetSpellOnMap: function (request) {
      return beginSheetSpellTargeting(
        request
      );
    },

    targetCombatActionOnMap: function (request) {
      return beginCombatActionTargeting(request);
    },

    onGameplayStateChanged: function (request) {
      return reconcileCombatPresentationEffects(request);
    },
    getSummonCatalog: getCombatSummonCatalog
    });

  visualPolish?.refresh();

  return characterCreatorSystem;
}

async function initMonsterCreatorSystem() {
  if (monsterCreatorSystem) {
    monsterCreatorSystem.refresh();
    visualPolish?.refresh();
    return monsterCreatorSystem;
  }

  if (!monsterCreatorModulePromise) {
    monsterCreatorModulePromise = import(
      "./monsters/creator.js"
    );
  }

  let monsterCreatorModule;

  try {
    monsterCreatorModule =
      await monsterCreatorModulePromise;
  } catch (error) {
    monsterCreatorModulePromise = null;
    console.error(
      "Monster Creator module failed to load:",
      error
    );
    throw error;
  }

  if (monsterCreatorSystem) {
    monsterCreatorSystem.refresh();
    visualPolish?.refresh();
    return monsterCreatorSystem;
  }

  monsterCreatorSystem =
    monsterCreatorModule.createMonsterCreator({
    db,
    doc,
    collection,
    getDoc,
    addDoc,
    updateDoc,
    deleteDoc,
    onSnapshot,
    runTransaction,
    serverTimestamp,

    getCurrentRoomCode: function () {
      return currentRoomCode;
    },

    getCurrentRoomData: function () {
      return currentRoomData;
    },

    getCurrentIsDM: function () {
      return currentIsDM;
    },

    getCurrentUserUid: function () {
      return currentUser
        ? currentUser.uid
        : "";
    },

    getAnimationLibrary: function () {
      return animationDocumentSession.library;
    },
    getSummonCatalog: getCombatSummonCatalog,
    listSpellReferences: async function () {
      await initWorkshopSystem();
      const adapter = libraryAggregator?.registry?.get("spell");
      if (!adapter) return [];
      const page = typeof adapter.listPage === "function"
        ? await adapter.listPage({ pageSize: 100 })
        : { entries: await adapter.listSummaries() };
      return page.entries || [];
    },
    onPublishToWorkshop: publishToWorkshop,
    onBrowseWorkshop: browseWorkshop,
    syncLibraryIndex: function ({ assetType, sourceRecordId, record }) {
      return syncAccountLibraryRecord({ assetType, sourceRecordId, record });
    },
    removeLibraryIndex: removeAccountLibraryRecord,

    createMonsterLinkedToken: function (monster) {
      if (
        !tokenSystem ||
        typeof tokenSystem.createMonsterLinkedToken !== "function"
      ) {
        throw new Error(
          "The token system is not ready."
        );
      }

      return tokenSystem.createMonsterLinkedToken(
        monster
      );
    },

    syncLinkedMonsterTokens: function (monster) {
      if (
        !tokenSystem ||
        typeof tokenSystem.syncLinkedMonsterTokens !==
          "function"
      ) {
        return {
          monsterId: monster?.id || null,
          updatedCount: 0
        };
      }

      return tokenSystem.syncLinkedMonsterTokens(
        monster
      );
    },

    targetCombatActionOnMap: function (request) {
      return beginCombatActionTargeting(request);
    },

    onBack: function () {
      navigateMainScreen("battle");
      applyBattleZoom();

      if (
        tokenSystem &&
        typeof tokenSystem.render === "function"
      ) {
        tokenSystem.render(currentRoomData || {});
      }
    }
    });

  visualPolish?.refresh();

  return monsterCreatorSystem;
}


// =====================================================
// APP SECTION 13A — BATTLE MAP BUTTONS
// =====================================================

if (E.openBattleMapButton) {
  E.openBattleMapButton.addEventListener("click", function () {
    void requestMainScreenNavigation("battle");
  });
}

if (E.openBattleMapSeparateButton) {
  E.openBattleMapSeparateButton.addEventListener("click", function () {
    openToolTab("battle");
  });
}

if (E.backToRoomButton) {
  E.backToRoomButton.addEventListener("click", function () {
    navigateMainScreen("room");
  });
}

if (E.puzzleBoardReturnButton) {
  E.puzzleBoardReturnButton.addEventListener("click", () => { void showFullPuzzleBoard(); });
}
if (E.puzzleTileFocusSelect) {
  E.puzzleTileFocusSelect.addEventListener("change", () => {
    const key = E.puzzleTileFocusSelect.value;
    if (key) void focusPuzzleTile(key);
  });
}

if (E.zoomOutButton) {
  E.zoomOutButton.addEventListener("click", function () {
    battleZoom -= 0.25;

    if (battleZoom < 0.25) {
      battleZoom = 0.25;
    }

    applyBattleZoom();
  });
}

if (E.zoomResetButton) {
  E.zoomResetButton.addEventListener("click", function () {
    resetBattleMapView();
  });
}

if (E.zoomInButton) {
  E.zoomInButton.addEventListener("click", function () {
    battleZoom += 0.25;

    if (battleZoom > 4) {
      battleZoom = 4;
    }

    applyBattleZoom();
  });
}


// =====================================================
// APP SECTION 13B — CREATOR TOOL LAUNCHERS
// Creator tools open in their own browser tabs.
// =====================================================

if (E.openCharacterCreatorButton) {
  E.openCharacterCreatorButton.addEventListener("click", function () {
    openToolTab("characterCreator");
  });
}

if (E.openMonsterCreatorButton) {
  E.openMonsterCreatorButton.addEventListener("click", function () {
    openToolTab("monsterCreator");
  });
}


// =====================================================
// APP SECTION 13C — CREATOR BACK BUTTONS
// In tool tabs, this returns to the battle view in the same tab.
// =====================================================

if (E.backFromCharacterCreatorButton) {
  E.backFromCharacterCreatorButton.addEventListener("click", function () {
    navigateMainScreen("battle");
    applyBattleZoom();

    if (
      window.HomebrewGodTokens &&
      typeof window.HomebrewGodTokens.render === "function"
    ) {
      window.HomebrewGodTokens.render(currentRoomData || {});
    }
  });
}


// =====================================================
// APP SECTION 13D — STARTUP VIEW ROUTING HELPERS
// Section 14 will call this after the room loads.
// =====================================================

async function openStartupViewIfNeeded() {
  if (alreadyUsedStartupLink) {
    return;
  }

  if (!startupRoomCode || !startupView) {
    return;
  }

  if (!currentRoomCode || currentRoomCode !== startupRoomCode) {
    return;
  }

  if (!currentRoomData) {
    return;
  }

  alreadyUsedStartupLink = true;

  if (startupView === "battle") {
    navigateMainScreen("battle");
    applyBattleZoom();
    return;
  }

  if (startupView === "characterCreator") {
    // Room startup may clear the route before the creator is initialized.
    if(startupCharacterStep){const route=new URL(window.location.href);route.searchParams.set("step",startupCharacterStep);window.history.replaceState(window.history.state,"",route);}
    navigateMainScreen("characterCreator");
    await initCharacterCreatorSystem();
    return;
  }

  if (startupView === "monsterCreator") {
    navigateMainScreen("monsterCreator");
    await initMonsterCreatorSystem();
    return;
  }

  if (startupView === "magicItemCreator") {
    navigateMainScreen("magicItemCreator");
    await initMagicItemCreatorSystem();
    return;
  }

  if (startupView === "spellCreator") {
    navigateMainScreen("spellCreator");
    await initSpellCreatorSystem();
    return;
  }

  if (startupView === "npcCreator") {
    navigateMainScreen("npcCreator");
    await initNpcCreatorSystem();
    return;
  }

  if (startupView === "encounterCreator") {
    navigateMainScreen("encounterCreator");
    await initEncounterCreatorSystem();
    return;
  }

  if (startupView === "summonCreator") {
    navigateMainScreen("summonCreator");
    await initSummonCreatorSystem();
    return;
  }

  if (startupView === "workshop") {
    navigateMainScreen("workshop");
    await initWorkshopSystem();
    return;
  }
}


// =====================================================
// APP SECTION 13E — PAGE LEAVE CLEANUP
// =====================================================

document.addEventListener("visibilitychange", function () {
  if (!document.hidden) {
    touchActivePlayerSession();
  }
});

window.addEventListener("focus", function () {
  touchActivePlayerSession();
});

window.addEventListener("pageshow", function (event) {
  touchActivePlayerSession();

  if (!isBackForwardCacheEvent(event)) {
    return;
  }

  syncRealtimeListenersForScreen(
    activeMainScreenName
  );
  battleMapRuler?.refresh();
  battleMapTemplates?.refresh();
  battleMapVfx?.refresh();
  battleMapLighting?.refresh();
  mapDrawingSystem?.syncContext?.();
});

window.addEventListener("pagehide", function (event) {
  if (!shouldTearDownPage(event)) {
    return;
  }

  appRealtimeListeners.stopAll();
  floorSystem?.disconnect?.();
  characterCreatorSystem?.cleanupListeners?.();
  monsterCreatorSystem?.cleanupListeners?.();
  magicItemCreatorSystem?.destroy?.();
  spellCreatorSystem?.destroy?.();
  npcCreatorSystem?.destroy?.();
  encounterCreatorSystem?.destroy?.();
  summonCreatorSystem?.destroy?.();
  tokenSystem?.stopTokenListener?.();
  battleMapVfxSequences?.destroy();
  battleMapVfxSequences = null;
  if (E.battleVfxDebugEnabledToggle) {
    E.battleVfxDebugEnabledToggle.checked = false;
    E.battleVfxDebugEnabledToggle.dispatchEvent(new Event("change"));
  }
  battleMapVfx?.destroy();
  battleMapCombatVfx?.destroy();
  battleMapAnimations?.destroy();
  tokenContextMenuSystem?.destroy?.();
  tokenEditorSystem?.destroy?.();
  floorConnectionMarkerSystem?.destroy?.();
  combatFeedbackSystem?.destroy?.();
  removeActivePlayerSession();
});

// =====================================================
// APP SECTION 13F — RELEASE-READINESS TEST API
// Available only in the explicit smoke-test build.
// =====================================================

if (window.__HOMEBREW_GOD_SMOKE__) {
  const releaseTestScreens =
    Object.freeze([
      "auth",
      "lobby",
      "room",
      "battle",
      "monsterCreator",
      "characterCreator",
      "magicItemCreator",
      "spellCreator",
      "npcCreator",
      "encounterCreator",
      "summonCreator",
      "workshop"
    ]);
  const releaseScreenElements = {
    auth:
      E.authScreen,
    lobby:
      E.lobbyScreen,
    room:
      E.roomDashboardScreen,
    battle:
      E.battleMapScreen,
    monsterCreator:
      E.monsterCreatorScreen,
    characterCreator:
      E.characterCreatorScreen,
    magicItemCreator:
      E.magicItemCreatorScreen,
    spellCreator:
      E.spellCreatorScreen,
    npcCreator:
      E.npcCreatorScreen,
    encounterCreator:
      E.encounterCreatorScreen,
    summonCreator:
      E.summonCreatorScreen,
    workshop:
      E.workshopScreen
  };
  const releaseTestUploadSelectors =
    Object.freeze({
      roomMap: "#roomMapUploadInput",
      puzzleTile: "#puzzleTileUploadInput",
      token: "#tokenImageUploadInput",
      characterPortrait:
        '[data-cc-portrait-upload="true"], #characterImageUploadInput'
    });
  const releaseTestPngBytes =
    Object.freeze([
      137, 80, 78, 71, 13, 10, 26, 10,
      0, 0, 0, 13, 73, 72, 68, 82,
      0, 0, 0, 1, 0, 0, 0, 1,
      8, 4, 0, 0, 0, 181, 28, 12,
      2, 0, 0, 0, 11, 73, 68, 65,
      84, 120, 218, 99, 252, 255, 31, 0,
      2, 235, 1, 245, 143, 89, 46, 28,
      0, 0, 0, 0, 73, 69, 78, 68,
      174, 66, 96, 130
    ]);
  let releaseBattleGameFeelRoomCode = "";
  function attachReleaseTestImageUploadFile(
    uploadKind
  ) {
    const selector =
      releaseTestUploadSelectors[
        uploadKind
      ];
    const input = selector
      ? document.querySelector(selector)
      : null;

    if (!input) {
      throw new Error(
        `Unknown or unavailable upload control: ${uploadKind}`
      );
    }

    const transfer = new DataTransfer();
    const file = new File(
      [new Uint8Array(releaseTestPngBytes)],
      `ai-upload-verification-${uploadKind}.png`,
      { type: "image/png" }
    );
    transfer.items.add(file);
    input.files = transfer.files;
    input.dispatchEvent(
      new Event("change", {
        bubbles: true
      })
    );

    return {
      kind: uploadKind,
      name: input.files[0]?.name || "",
      size: input.files[0]?.size || 0,
      type: input.files[0]?.type || ""
    };
  }

  const releaseTestUploadKind =
    new URLSearchParams(
      window.location.search
    ).get("uploadTestKind");

  if (
    releaseTestUploadSelectors[
      releaseTestUploadKind
    ]
  ) {
    const attachButton =
      document.createElement("button");
    attachButton.type = "button";
    attachButton.textContent =
      `Attach ${releaseTestUploadKind} test image`;
    attachButton.style.cssText = [
      "position:fixed",
      "left:1rem",
      "bottom:1rem",
      "z-index:99999"
    ].join(";");
    attachButton.addEventListener(
      "click",
      function () {
        const result =
          attachReleaseTestImageUploadFile(
            releaseTestUploadKind
          );
        document.body.dataset
          .uploadTestAttached = result.kind;
        attachButton.textContent =
          `Attached ${result.name}`;
      }
    );
    document.body.appendChild(attachButton);
  }

  window.__HOMEBREW_GOD_RELEASE_TEST__ =
    Object.freeze({
      attachImageUploadTestFile:
        attachReleaseTestImageUploadFile,

      setNavigationContext:
        function ({ role = "player", roomOpen = true, screen = "battle" } = {}) {
          navigationController?.setContext({ role, roomOpen, screen });
          return {
            visible: !navigationController?.root?.hidden,
            labels: [...document.querySelectorAll("#homebrewGodSidebar [data-sidebar-target]")]
              .map((button) => button.textContent.trim()),
            role,
            screen
          };
        },

      openScreen:
        async function (screenName) {
          if (
            !releaseTestScreens.includes(
              screenName
            )
          ) {
            throw new Error(
              `Unknown release-test screen: ${screenName}`
            );
          }

          navigateMainScreen(
            screenName
          );

          if (
            screenName ===
            "characterCreator"
          ) {
            await initCharacterCreatorSystem();
          }

          if (
            screenName ===
            "monsterCreator"
          ) {
            await initMonsterCreatorSystem();
          }

          if (screenName === "magicItemCreator") {
            await initMagicItemCreatorSystem();
          }

          if (screenName === "spellCreator") {
            await initSpellCreatorSystem();
          }

          if (screenName === "npcCreator") {
            await initNpcCreatorSystem();
          }

          if (screenName === "encounterCreator") {
            await initEncounterCreatorSystem();
          }

          if (screenName === "summonCreator") {
            await initSummonCreatorSystem();
          }

          if (screenName === "workshop") {
            await initWorkshopSystem();
          }

          // Creator modules load asynchronously. During a cold smoke-test
          // start, the auth observer can finish while that import is pending
          // and restore its own screen. Reassert the requested destination so
          // openScreen resolves only after its documented screen is visible.
          navigateMainScreen(
            screenName
          );

          return {
            screenName,
            visible:
              !releaseScreenElements[
                screenName
              ]?.classList.contains(
                "hidden"
              ),
            tokenSystemReady:
              Boolean(tokenSystem),
            characterCreatorReady:
              Boolean(
                characterCreatorSystem
              ),
            monsterCreatorReady:
              Boolean(
                monsterCreatorSystem
              ),
            magicItemCreatorReady:
              Boolean(
                magicItemCreatorSystem
              ),
            spellCreatorReady:
              Boolean(
                spellCreatorSystem
              ),
            npcCreatorReady:
              Boolean(
                npcCreatorSystem
              ),
            encounterCreatorReady:
              Boolean(
                encounterCreatorSystem
              ),
            summonCreatorReady:
              Boolean(
                summonCreatorSystem
              )
          };
        },

      getVisibleScreen:
        function () {
          return (
            releaseTestScreens.find(
              (screenName) => {
                const screen =
                  releaseScreenElements[
                    screenName
                  ];

                return (
                  screen &&
                  !screen.classList
                    .contains("hidden")
                );
              }
            ) ||
            ""
          );
        },

      getListenerState:
        function () {
          return {
            screenName:
              activeMainScreenName,
            app:
              appRealtimeListeners.getSnapshot(),
            tokens:
              tokenSystem?.getListenerSnapshot?.() ||
              null,
            characterCreator:
              characterCreatorSystem?.getListenerSnapshot?.() ||
              null,
            monsterCreator:
              monsterCreatorSystem?.getListenerSnapshot?.() ||
              null,
            mapObjects:
              mapObjectSystem?.getListenerSnapshot?.() ||
              null,
            puzzles:
              puzzleSystem?.getListenerSnapshot?.() ||
              null
          };
        },

      getBattleMapPerformanceState:
        function () {
          return {
            tokens: tokenSystem?.getRenderMetrics?.() || null,
            mapObjects: mapObjectSystem?.getRenderMetrics?.() || null,
            fog: fogOfWarSystem?.getState?.().renderMetrics || null,
            dom: {
              tokens: document.querySelectorAll("#tokenLayer .hg-token").length,
              objects: document.querySelectorAll(".hg-map-object-layer .hg-map-object").length,
              activeEffects: document.querySelectorAll("#tokenLayer .hg-token-effect-badge").length
            }
          };
        },

      getFloorSystemState:
        function () {
          return floorSystem?.getState?.() || null;
        },

      playVfxTest:
        function (options = {}) {
          const overlay =
            battleMapVfx?.getOverlayElement();
          const result = battleMapVfx?.play({
            type:
              options.type ||
              "procedural-pulse",
            position:
              options.position || {
                x:
                  Math.max(
                    1,
                    overlay?.clientWidth || 1
                  ) / 2,
                y:
                  Math.max(
                    1,
                    overlay?.clientHeight || 1
                  ) / 2
              },
            startPosition:
              options.startPosition || null,
            endPosition:
              options.endPosition || null,
            duration:
              options.duration ?? 250,
            delay:
              options.delay ?? 0,
            intensity:
              options.intensity ?? 1,
            scale:
              options.scale ?? 1,
            rotation:
              options.rotation ?? 0,
            opacity:
              options.opacity ?? 1,
            particles:
              options.particles || null,
            sprite:
              options.sprite || null,
            clip:
              options.clip || "",
            preset: options.preset || "",
            layer: options.layer || "",
            motion: options.motion || null,
            shadow: options.shadow ?? false,
            heightScaling: options.heightScaling ?? false,
            heightGlow: options.heightGlow ?? false,
            trail: options.trail ?? false,
            debris: options.debris ?? false,
            shake: options.shake ?? false,
            impactPunch: options.impactPunch ?? false,
            attachment: options.attachment || null,
            timeline: options.timeline || null,
            persistent: options.persistent === true,
            persistentLifetime: options.persistentLifetime
          }) || {
            ok: false,
            skipped: true,
            reason: "engine-unavailable"
          };

          return {
            ok: result.ok,
            skipped: result.skipped,
            reason: result.reason || "",
            id: result.id || ""
          };
        },

      getVfxState:
        function () {
          return battleMapVfx?.getState() || null;
        },

      getVfxDebugState:
        function () {
          return battleMapVfx?.getDebugState() || null;
        },

      getVfxSequenceState:
        function () {
          return battleMapVfxSequences
            ?.getState() || null;
        },

      setDmRole:
        function (isDm) {
          currentIsDM = isDm === true;
          setDmControlsVisible(
            currentIsDM
          );
          syncBattleManagerVisibility();
          return currentIsDM;
        },

      setCampaignTimeTestState:
        function (state) {
          return campaignTimeSystem
            .applySnapshot(state || {});
        },

      getCampaignTimeTestState:
        function () {
          return campaignTimeSystem
            .getState();
        },

      advanceCampaignTimeForTest:
        function (seconds) {
          return campaignTimeSystem
            .advanceSeconds(seconds);
        },

      setInitiativeTestState:
        function (state) {
          return initiativeSystem
            .applySnapshot(state || {});
        },

      getInitiativeTestState:
        function () {
          return initiativeSystem.getState();
        },

      setMovementTestTokens:
        function (tokens) {
          currentRoomData = {
            ...(currentRoomData || {}),
            currentMap: {
              id: "movement-test-map",
              name: "Movement test map",
              url: "data:image/gif;base64,R0lGODlhAQABAAAAACw="
            },
            tokenMediumSize: 64
          };
          const result = tokenSystem?.setRoomTokensForTest?.(tokens) || [];
          movementSystem?.sync();
          tokenSystem?.render?.(currentRoomData);
          return result;
        },

      setGameplayEffectsForTest:
        function (records) {
          latestGameplayEffectRecords = Array.isArray(records) ? records : [];
          const result = gameplayEffectRuntime.hydrate(latestGameplayEffectRecords);
          tokenSystem?.render?.(currentRoomData || {});
          return result;
        },

      getMovementTestState:
        function () {
          return movementSystem?.getState?.() || null;
        },

      setBattleGameFeelTestContext:
        async function (roomCode = "TEST-ROOM") {
          releaseBattleGameFeelRoomCode = String(roomCode || "TEST-ROOM");
          battleGameFeelTestRoomCode = releaseBattleGameFeelRoomCode;
          ensureBattleGameFeelSystems();
          const actionBar = await ensureCombatActionBar();
          actionBar?.setScreen?.("battle");
          tokenContextMenuSystem?.setScreen?.("battle");
          floorConnectionMarkerSystem?.setScreen?.("battle");
          combatFeedbackSystem?.setContext?.({
            roomCode: releaseBattleGameFeelRoomCode,
            screen: activeMainScreenName
          });
          return {
            roomCode: releaseBattleGameFeelRoomCode,
            feedbackReady: Boolean(combatFeedbackSystem),
            menuReady: Boolean(tokenContextMenuSystem),
            markersReady: Boolean(floorConnectionMarkerSystem),
            actionBarReady: Boolean(actionBar)
          };
        },

      dispatchCombatOutcomeForTest:
        function (detail = {}) {
          document.dispatchEvent(new CustomEvent("homebrewgod:combat-outcome", {
            detail: {
              roomCode: releaseBattleGameFeelRoomCode || currentRoomCode,
              ...detail
            }
          }));
          return combatFeedbackSystem?.getEntries?.() || [];
        },

      cancelMovementForTest:
        function () {
          const state = movementSystem?.cancelPreview?.();
          tokenSystem?.cancelPendingMovement?.();
          return state;
        },

      addInitiativeCombatantForTest:
        function (combatant) {
          return initiativeSystem
            .addCombatant(combatant);
        },

      startInitiativeForTest:
        function () {
          return initiativeSystem.startCombat();
        },

      nextInitiativeTurnForTest:
        function () {
          return initiativeSystem.nextTurn();
        },

      previousInitiativeTurnForTest:
        function () {
          return initiativeSystem.previousTurn();
        },

      endInitiativeForTest:
        function () {
          return initiativeSystem.endCombat();
        },

      getMapLightingTestState:
        function () {
          return battleMapLighting?.getState() || null;
        },

      getSpellPreviewVfxState:
        function () {
          return {
            isDm: currentIsDM,
            preview: activeSpellPreviewSession?.getState() || null,
            event:
              lastSpellPreviewVfxEvent
                ? JSON.parse(JSON.stringify(
                    lastSpellPreviewVfxEvent
                  ))
                : null,
            result:
              lastSpellPreviewVfxResult
                ? {
                    ok:
                      lastSpellPreviewVfxResult.ok === true,
                    skipped:
                      lastSpellPreviewVfxResult.skipped === true,
                    reason:
                      lastSpellPreviewVfxResult.reason || "",
                    id:
                      lastSpellPreviewVfxResult.id || ""
                  }
                : null
          };
        },

      prepareCharacterCreatorClassTest:
        function ({
          totalLevel = 1,
          stepId = "abilities"
        } = {}) {
          if (!characterCreatorSystem) {
            throw new Error(
              "Character Creator is not initialized."
            );
          }

          const draft = JSON.parse(
            JSON.stringify(
              characterCreatorSystem.getDraft?.() || {}
            )
          );
          const level = Math.max(
            1,
            Math.min(
              20,
              Math.round(
                Number(totalLevel) || 1
              )
            )
          );
          draft.classProgression = {
            ...(draft.classProgression || {}),
            totalLevel: level,
            classes: [],
            levelOrder: []
          };
          draft.className = "";
          draft.selectedClassSnapshot = null;
          draft.subclassName = "";
          draft.level = level;
          draft.abilities = {
            ...(draft.abilities || {}),
            method: "manual"
          };

          characterCreatorSystem.replaceDraft(
            draft,
            {
              skipDiscardGuard: true
            }
          );
          characterCreatorSystem.navigateToStep(
            stepId,
            { replace: true }
          );

          return {
            currentStepId:
              characterCreatorSystem
                .getState?.()
                ?.currentStepId || "",
            classProgression:
              JSON.parse(JSON.stringify(
                characterCreatorSystem
                  .getDraft?.()
                  ?.classProgression || {}
              ))
          };
        },

      setCharacterCreatorTestStep:
        function (stepId) {
          if (!characterCreatorSystem) {
            throw new Error(
              "Character Creator is not initialized."
            );
          }
          characterCreatorSystem.navigateToStep(
            stepId,
            { replace: true }
          );
          return characterCreatorSystem
            .getState?.()
            ?.currentStepId || "";
        },

      getCharacterCreatorTestState:
        function () {
          if (!characterCreatorSystem) {
            return null;
          }
          const state =
            characterCreatorSystem.getState?.();
          const draft =
            characterCreatorSystem.getDraft?.() || {};
          return {
            currentStepId:
              state?.currentStepId || "",
            currentCharacterId:
              state?.currentCharacterId || "",
            revision:
              Number(draft.revision) || 0,
            isSaving:
              state?.isSaving === true,
            dirty:
              state?.dirty === true,
            statusMessage:
              state?.statusMessage || "",
            multiclassAddStatus:
              state?.multiclassAddStatus
                ? { ...state.multiclassAddStatus }
                : null,
            classProgression:
              JSON.parse(JSON.stringify(
                draft.classProgression || {}
              ))
          };
        },

      beginSpellCast:
        async function ({
          spellId = "fireball",
          spell: requestedSpell = null,
          characterId =
            "release-test-character",
          characterName =
            "Release Test Wizard",
          slotOptions = null,
          characterLevel = 1
        } = {}) {
          const { getDefaultSpellById } =
            await import(
              "./data/defaultSpells.js?v=stage8-20260826"
            );
          const spell =
            requestedSpell || getDefaultSpellById(
              spellId
            );

          document.body.dataset
            .testCastConfirmed = "0";

          await beginCharacterSpellTargeting({
            spell,
            characterId,
            character: {
              id: characterId,
              level: characterLevel,
              identity: {
                name: characterName
              },
              magic: {
                spellSaveDc: 15,
                spellAttackBonus: 7
              }
            },
            slotOptions:
              slotOptions || [{
                kind: "normal",
                level:
                  Math.max(
                    1,
                    Number(spell?.level) || 1
                  ),
                sourceId: "",
                label:
                  `Level ${Math.max(1, Number(spell?.level) || 1)} slot (1 remaining)`,
                remaining: 1
              }],
            onConfirmCast: () => {
              document.body.dataset
                .testCastConfirmed = "1";
              return true;
            },
            allowWithoutRoom: true
          });

          return activeSpellCastingSession
            ?.getState();
        },

      getSpellCastState:
        function () {
          return activeSpellCastingSession
            ?.getState() || null;
        }
    });
}

// =====================================================
// APP SECTION 14 — STARTUP / AUTH WATCHER
// Supports startup tabs:
// ?room=ROOMCODE&view=battle
// ?room=ROOMCODE&view=characterCreator
// ?room=ROOMCODE&view=monsterCreator
// ?room=ROOMCODE&view=workshop
// =====================================================

console.log("Registering auth listener");

let authStateGeneration = 0;

onAuthStateChanged(auth, async function (user) {
  console.log("Auth state changed:", user ? user.uid : "no user");

  const generation =
    ++authStateGeneration;
  const previousUserId =
    currentUser?.uid || "";
  const nextUserId =
    user?.uid || "";

  // The battle game-feel smoke suite owns synthetic screen and token state. A
  // delayed Firebase callback must not navigate or clear it mid-assertion.
  if (battleGameFeelTestMode) {
    currentUser = user;
    return;
  }

  if (
    previousUserId &&
    previousUserId !== nextUserId
  ) {
    await showLoggedOut();

    if (generation !== authStateGeneration) {
      return;
    }
  }

  currentUser = user;
  animationDocumentSession.presentation?.setContext();
  await animationDocumentSession.persistence?.setContext();
  await animationDocumentSession.presentation?.load({ force: true });
  if (
    generation !== authStateGeneration ||
    currentUser !== user
  ) {
    return;
  }

  if (!user) {
    if (!previousUserId) {
      await showLoggedOut();
    }
    return;
  }

  showLoggedIn(user);

  try {
    await saveUserDoc(user);
  } catch (error) {
    console.error(
      "Authenticated, but the user profile could not be saved to Firestore:",
      error
    );
  }

  if (!alreadyUsedStartupLink && startupRoomCode) {
    const startupScreen =
      startupView === "battle"
        ? "battle"
        : "room";

    await joinRoom(
      startupRoomCode,
      "player",
      startupScreen
    );
  }
});

