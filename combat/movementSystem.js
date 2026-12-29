import {
  measureMapDistance
} from "../battleMap/measurement.js?v=stage8-20260826";

export const MIN_BASE_MOVEMENT_SPEED = 0;
export const MAX_BASE_MOVEMENT_SPEED = 100;
export const MAX_TURN_MOVEMENT_BUDGET = 300;
export const DEFAULT_BASE_MOVEMENT_SPEED = 30;

function finiteNumber(value, fallback = 0) {
  const number = typeof value === "string"
    ? Number.parseFloat(value)
    : Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function roundDistance(value) {
  return Math.round(
    Math.max(0, finiteNumber(value, 0)) * 10
  ) / 10;
}

function cleanText(value) {
  return String(value ?? "").trim();
}

function cleanPosition(value) {
  if (!value || typeof value !== "object") return null;
  const x = Number(value.x);
  const y = Number(value.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return Object.freeze({
    x: Math.max(0, Math.min(100, x)),
    y: Math.max(0, Math.min(100, y)),
    elevation: finiteNumber(
      value.elevation ?? value.elevationFeet,
      0
    )
  });
}

export function normalizeMovementMeasurement(value = {}) {
  if (!value || typeof value !== "object") return null;
  const viewportWidth = finiteNumber(value.viewportWidth, Number.NaN);
  const viewportHeight = finiteNumber(value.viewportHeight, Number.NaN);
  const pixelsPerSquare = finiteNumber(value.pixelsPerSquare, Number.NaN);
  const feetPerSquare = finiteNumber(value.feetPerSquare, Number.NaN);
  if (
    !Number.isFinite(viewportWidth) || viewportWidth <= 0 || viewportWidth > 100000 ||
    !Number.isFinite(viewportHeight) || viewportHeight <= 0 || viewportHeight > 100000 ||
    !Number.isFinite(pixelsPerSquare) || pixelsPerSquare <= 0 || pixelsPerSquare > 10000 ||
    !Number.isFinite(feetPerSquare) || feetPerSquare < 1 || feetPerSquare > 1000
  ) {
    return null;
  }
  return Object.freeze({
    viewportWidth,
    viewportHeight,
    pixelsPerSquare,
    feetPerSquare
  });
}

export function deriveMovementDistance({
  startPosition,
  endPosition,
  measurement
} = {}) {
  const start = cleanPosition(startPosition);
  const end = cleanPosition(endPosition);
  const context = normalizeMovementMeasurement(measurement);
  if (!start || !end || !context) {
    throw new Error("Movement distance needs a valid map measurement context.");
  }
  return roundDistance(measureMapDistance(
    {
      x: context.viewportWidth * start.x / 100,
      y: context.viewportHeight * start.y / 100,
      elevation: start.elevation
    },
    {
      x: context.viewportWidth * end.x / 100,
      y: context.viewportHeight * end.y / 100,
      elevation: end.elevation
    },
    context
  ).feet);
}

export function normalizeBaseMovementSpeed(
  value,
  fallback = DEFAULT_BASE_MOVEMENT_SPEED
) {
  const safeFallback = Math.min(
    MAX_BASE_MOVEMENT_SPEED,
    Math.max(
      MIN_BASE_MOVEMENT_SPEED,
      Math.round(finiteNumber(fallback, DEFAULT_BASE_MOVEMENT_SPEED))
    )
  );
  const parsed = finiteNumber(value, Number.NaN);
  if (!Number.isFinite(parsed)) return safeFallback;
  return Math.min(
    MAX_BASE_MOVEMENT_SPEED,
    Math.max(MIN_BASE_MOVEMENT_SPEED, Math.round(parsed))
  );
}

function normalizeMovementBudget(value, fallback = DEFAULT_BASE_MOVEMENT_SPEED) {
  return Math.min(
    MAX_TURN_MOVEMENT_BUDGET,
    Math.max(0, Math.round(finiteNumber(value, fallback)))
  );
}

export function readTokenBaseSpeed(token = {}) {
  const value =
    token.movementSpeed ??
    token.walkingSpeed ??
    token.baseSpeed ??
    token.combat?.baseSpeed?.walk ??
    token.combat?.speed?.walk ??
    token.linkedCharacter?.movementSpeed ??
    token.linkedCharacter?.walkingSpeed ??
    token.linkedCharacter?.baseSpeed?.walk ??
    token.linkedCharacter?.combat?.baseSpeed?.walk ??
    token.linkedMonster?.movementSpeed ??
    token.linkedMonster?.walkingSpeed ??
    token.linkedMonster?.speed?.walk ??
    token.linkedMonster?.speed ??
    token.speed?.walk ??
    token.speed;
  return normalizeBaseMovementSpeed(value);
}

export function createMovementTurnKey(initiative = {}) {
  if (
    initiative.combatActive !== true ||
    !cleanText(initiative.currentCombatantId)
  ) {
    return null;
  }
  return `${Math.max(1, Math.round(finiteNumber(
    initiative.roundNumber,
    1
  )))}:${cleanText(initiative.currentCombatantId)}`;
}

export function createEmptyMovementState() {
  return Object.freeze({
    combatActive: false,
    activeTokenId: null,
    activeTokenName: "",
    baseSpeed: 0,
    movementMode: "walk",
    movementModeBaseSpeed: 0,
    dashCount: 0,
    movementRemaining: 0,
    movementSpent: 0,
    movementTurnKey: null,
    turnRoundNumber: 0,
    pendingMovement: null,
    lastConfirmedPosition: null,
    lastMoveForced: false,
    movementOverage: 0
  });
}

export function normalizeMovementState(source = {}) {
  const value = source?.movementState ?? source ?? {};
  const activeTokenId = cleanText(value.activeTokenId) || null;
  const combatActive = value.combatActive === true && Boolean(activeTokenId);
  if (!combatActive) return createEmptyMovementState();

  const baseSpeed = normalizeMovementBudget(value.baseSpeed);
  const movementMode = cleanText(value.movementMode) || "walk";
  const movementModeBaseSpeed = normalizeBaseMovementSpeed(
    value.movementModeBaseSpeed,
    baseSpeed
  );
  const dashCount = Math.max(0, Math.min(1, Math.round(finiteNumber(value.dashCount, 0))));
  // Only a separately authorized spell-use transaction may grant this budget.
  // Omit zero in persisted legacy states so existing saved turns stay readable.
  const spellDashCount = value.spellDashCount === 1 ? 1 : 0;
  const movementSpent = roundDistance(
    Math.min(
      MAX_TURN_MOVEMENT_BUDGET,
      Math.max(0,finiteNumber(value.movementSpent, 0))
    )
  );
  const movementRemaining = roundDistance(
    Math.min(
      baseSpeed,
      finiteNumber(
        value.movementRemaining,
        baseSpeed - movementSpent
      )
    )
  );
  const pending = value.pendingMovement;
  const costMultiplier=Math.max(1,Math.min(10,finiteNumber(pending?.costMultiplier,1)));
  const costFeet=roundDistance(finiteNumber(pending?.distanceFeet,0)*costMultiplier);
  const pendingMovement = pending?.tokenId === activeTokenId
    ? Object.freeze({
        tokenId: activeTokenId,
        turnKey: cleanText(pending.turnKey) || null,
        startPosition: cleanPosition(pending.startPosition),
        endPosition: cleanPosition(pending.endPosition),
        distanceFeet: roundDistance(pending.distanceFeet),
        costMultiplier, costFeet, costReason:cleanText(pending.costReason).slice(0,240),
        measurement: normalizeMovementMeasurement(pending.measurement),
        afterMove: roundDistance(
          Math.max(0, movementRemaining - costFeet)
        ),
        overage: roundDistance(
          Math.max(0, costFeet - movementRemaining)
        )
      })
    : null;

  return Object.freeze({
    combatActive: true,
    activeTokenId,
    activeTokenName: cleanText(value.activeTokenName),
    baseSpeed,
    movementMode,
    movementModeBaseSpeed,
    dashCount,
    ...(spellDashCount ? {spellDashCount} : {}),
    movementRemaining,
    movementSpent,
    movementTurnKey: cleanText(value.movementTurnKey) || null,
    turnRoundNumber: Math.max(1, Math.round(finiteNumber(
      value.turnRoundNumber,
      1
    ))),
    pendingMovement,
    lastConfirmedPosition: cleanPosition(value.lastConfirmedPosition),
    lastMoveForced: value.lastMoveForced === true,
    movementOverage: roundDistance(value.movementOverage)
  });
}

export function movementStatesEqual(left, right, { persistedOnly = false } = {}) {
  const a = persistedOnly
    ? toRoomMovementFields(left).movementState
    : normalizeMovementState(left);
  const b = persistedOnly
    ? toRoomMovementFields(right).movementState
    : normalizeMovementState(right);
  return JSON.stringify(a) === JSON.stringify(b);
}

export function synchronizeMovementState(
  currentState,
  initiative = {},
  {
    activeToken = null,
    baseSpeed,
    tokenExists = true,
    forceReset = false,
    recalculateSpeed = false
  } = {}
) {
  const activeTokenId = cleanText(initiative.currentCombatantId);
  if (
    initiative.combatActive !== true ||
    !activeTokenId ||
    tokenExists === false
  ) {
    return createEmptyMovementState();
  }

  const combatant = Array.isArray(initiative.initiativeOrder)
    ? initiative.initiativeOrder.find((entry) => (
        cleanText(entry?.tokenId) === activeTokenId
      ))
    : null;
  const turnKey = createMovementTurnKey(initiative);
  const current = normalizeMovementState(currentState);
  const speed = normalizeBaseMovementSpeed(
    baseSpeed ??
      activeToken?.movementSpeed ??
      activeToken?.baseSpeed ??
      combatant?.baseSpeed ??
      (activeToken ? readTokenBaseSpeed(activeToken) : undefined)
  );
  const position = cleanPosition(activeToken);
  const sameTurn =
    !forceReset &&
    current.combatActive &&
    current.activeTokenId === activeTokenId &&
    current.movementTurnKey === turnKey;

  if (sameTurn) {
    return normalizeMovementState({
      ...current,
      // Live effects may change speed; distance already spent is never reset.
      // Callers without authoritative speed retain the captured budget.
      baseSpeed: recalculateSpeed ? speed * (1 + current.dashCount + (current.spellDashCount||0)) : current.baseSpeed,
      movementMode: current.movementMode,
      movementModeBaseSpeed: recalculateSpeed ? speed : current.movementModeBaseSpeed,
      dashCount: current.dashCount,
      ...(current.spellDashCount ? {spellDashCount:current.spellDashCount} : {}),
      movementRemaining: Math.max(
        0,
        (recalculateSpeed ? speed * (1 + current.dashCount + (current.spellDashCount||0)) : current.baseSpeed) - current.movementSpent
      ),
      activeTokenName:
        cleanText(activeToken?.name ?? combatant?.name) ||
        current.activeTokenName,
      pendingMovement: current.pendingMovement,
      lastConfirmedPosition:
        current.lastConfirmedPosition ?? position
    });
  }

  return normalizeMovementState({
    combatActive: true,
    activeTokenId,
    activeTokenName: cleanText(activeToken?.name ?? combatant?.name),
    baseSpeed: speed,
    movementMode: "walk",
    movementModeBaseSpeed: speed,
    dashCount: 0,
    movementRemaining: speed,
    movementSpent: 0,
    movementTurnKey: turnKey,
    turnRoundNumber: initiative.roundNumber,
    pendingMovement: null,
    lastConfirmedPosition: position,
    lastMoveForced: false,
    movementOverage: 0
  });
}

export function readMovementModeSpeed(token, mode='walk') {
  return mode==='walk'?Number(token.movementSpeeds?.walk??readTokenBaseSpeed(token)):Math.max(0,Number(token.movementSpeeds?.[mode])||0);
}

export function applyMovementMode(currentState, { mode = "walk", speed } = {}) {
  const state = normalizeMovementState(currentState);
  if (!state.combatActive) throw new Error("Movement modes are tracked during active initiative.");
  const movementMode = cleanText(mode).toLowerCase();
  if (!["walk", "fly", "swim", "climb", "burrow"].includes(movementMode)) {
    throw new Error("That movement mode is not supported.");
  }
  const movementModeBaseSpeed = normalizeBaseMovementSpeed(speed, 0);
  if (movementModeBaseSpeed <= 0) throw new Error("That movement mode has no usable speed.");
  const baseSpeed = movementModeBaseSpeed * (1 + state.dashCount + (state.spellDashCount||0));
  if (state.movementSpent > baseSpeed) {
    throw new Error("You have already moved farther than that mode allows this turn.");
  }
  return normalizeMovementState({
    ...state,
    movementMode,
    movementModeBaseSpeed,
    baseSpeed,
    movementRemaining: baseSpeed - state.movementSpent,
    pendingMovement: null
  });
}

export function applyStandingMovement(currentState,{speed}={}){
 const state=normalizeMovementState(currentState);
 if(!state.combatActive)throw new Error('Standing movement is tracked during active initiative.');
 const normalSpeed=normalizeBaseMovementSpeed(speed??state.movementModeBaseSpeed,0),cost=Math.floor(normalSpeed/2);
 if(normalSpeed<=0)throw new Error('You cannot stand while your speed is zero.');
 if(state.movementRemaining<cost)throw new Error('Standing requires '+cost+' feet of remaining movement.');
 return normalizeMovementState({...state,movementSpent:state.movementSpent+cost,movementRemaining:state.movementRemaining-cost,pendingMovement:null});
}

export function applyMovementDash(currentState) {
  const state = normalizeMovementState(currentState);
  if (!state.combatActive) throw new Error("Dash is only tracked during active initiative.");
  if (state.dashCount >= 1) throw new Error("The generic Dash has already increased movement this turn.");
  const increase = normalizeBaseMovementSpeed(state.movementModeBaseSpeed, state.baseSpeed);
  return normalizeMovementState({
    ...state,
    dashCount: 1,
    baseSpeed: state.baseSpeed + increase,
    movementRemaining: state.movementRemaining + increase,
    pendingMovement: null
  });
}

// This is only budget arithmetic. The spell-use caller must independently
// validate its actual source/effect, turn, resource payment and protected receipt.
export function applySpellMovementDash(currentState) {
  const state=normalizeMovementState(currentState);
  if(!state.combatActive)throw Error('Spell Dash is only tracked during active initiative.');
  if(state.spellDashCount===1)throw Error('A spell Dash has already increased movement this turn.');
  const increase=normalizeBaseMovementSpeed(state.movementModeBaseSpeed,state.baseSpeed);
  if(increase<=0)throw Error('A Dash cannot grant movement while the current speed is zero.');
  return normalizeMovementState({...state,spellDashCount:1,baseSpeed:state.baseSpeed+increase,movementRemaining:state.movementRemaining+increase,pendingMovement:null});
}

export function createPendingMovement(
  currentState,
  {
    tokenId,
    startPosition,
    endPosition,
    distanceFeet,
    costMultiplier = 1,
    costReason = "",
    measurement,
    turnKey
  } = {}
) {
  const state = normalizeMovementState(currentState);
  if (!state.combatActive) {
    throw new Error("Movement tracking is not active outside combat.");
  }
  if (cleanText(tokenId) !== state.activeTokenId) {
    throw new Error("Only the current combatant can use turn movement.");
  }
  if (turnKey && cleanText(turnKey) !== state.movementTurnKey) {
    throw new Error("That movement preview belongs to an expired turn.");
  }
  const start = cleanPosition(startPosition) ?? state.lastConfirmedPosition;
  const end = cleanPosition(endPosition);
  if (!start || !end) {
    throw new Error("Movement preview requires valid map positions.");
  }
  const normalizedMeasurement = normalizeMovementMeasurement(measurement);
  const distance = normalizedMeasurement
    ? deriveMovementDistance({
        startPosition: start,
        endPosition: end,
        measurement: normalizedMeasurement
      })
    : roundDistance(distanceFeet);

  return normalizeMovementState({
    ...state,
    pendingMovement: {
      tokenId: state.activeTokenId,
      turnKey: state.movementTurnKey,
      startPosition: start,
      endPosition: end,
      distanceFeet: distance,
      costMultiplier, costReason,
      measurement: normalizedMeasurement
    }
  });
}

export function cancelPendingMovement(currentState) {
  const state = normalizeMovementState(currentState);
  return normalizeMovementState({
    ...state,
    pendingMovement: null
  });
}

export function confirmPendingMovement(
  currentState,
  { force = false } = {}
) {
  const state = normalizeMovementState(currentState);
  const pending = state.pendingMovement;
  if (!pending) throw new Error("There is no movement preview to confirm.");
  if (
    pending.tokenId !== state.activeTokenId ||
    pending.turnKey !== state.movementTurnKey
  ) {
    throw new Error("That movement preview belongs to an expired turn.");
  }
  if (pending.overage > 0 && force !== true) {
    throw new Error("That move exceeds the remaining movement budget.");
  }

  const consumed = Math.min(
    state.movementRemaining,
    pending.costFeet
  );
  return normalizeMovementState({
    ...state,
    movementRemaining: roundDistance(
      state.movementRemaining - consumed
    ),
    movementSpent: roundDistance(
      state.movementSpent + consumed
    ),
    pendingMovement: null,
    lastConfirmedPosition: pending.endPosition,
    lastMoveForced: force === true && pending.overage > 0,
    movementOverage:
      force === true ? pending.overage : 0
  });
}

export function toRoomMovementFields(value) {
  const state = normalizeMovementState(value);
  return {
    movementState: {
      combatActive: state.combatActive,
      activeTokenId: state.activeTokenId,
      activeTokenName: state.activeTokenName,
      baseSpeed: state.baseSpeed,
      movementMode: state.movementMode,
      movementModeBaseSpeed: state.movementModeBaseSpeed,
      dashCount: state.dashCount,
      ...(state.spellDashCount ? {spellDashCount:state.spellDashCount} : {}),
      movementRemaining: state.movementRemaining,
      movementSpent: state.movementSpent,
      movementTurnKey: state.movementTurnKey,
      turnRoundNumber: state.turnRoundNumber,
      lastConfirmedPosition: state.lastConfirmedPosition
        ? { ...state.lastConfirmedPosition }
        : null,
      lastMoveForced: state.lastMoveForced,
      movementOverage: state.movementOverage
    }
  };
}

export function canControlToken(
  token = {},
  { isDm = false, userUid = "" } = {}
) {
  if (isDm === true) return true;
  const uid = cleanText(userUid);
  if (!uid) return false;
  // Firestore authorizes player token writes with this one canonical field.
  // Legacy aliases are deliberately not treated as write authority.
  return cleanText(token.ownerUid) === uid;
}

export function getTokenMovementMode(
  token,
  initiative = {},
  { isDm = false, userUid = "" } = {}
) {
  if (!token || !canControlToken(token, { isDm, userUid })) {
    return "blocked";
  }
  if (initiative.combatActive !== true) return "free";
  return cleanText(initiative.currentCombatantId) ===
    cleanText(token.id ?? token.tokenId)
    ? "tracked"
    : "blocked";
}

export function measureMovementDistance(
  startPoint,
  endPoint,
  options = {}
) {
  return measureMapDistance(startPoint, endPoint, options);
}

export function createMovementSystem({
  initialState = {},
  getInitiativeState = () => ({}),
  getTokens = () => [],
  getEffectiveBaseSpeed = (_token, baseSpeed) => baseSpeed,
  getMovementCost = () => ({costMultiplier:1,costReason:""}),
  validateMovement = () => {},
  getUserUid = () => "",
  getIsDm = () => false,
  commit = null
} = {}) {
  let state = normalizeMovementState(initialState);
  let queue = Promise.resolve();
  const subscribers = new Set();

  const getState = () => ({
    ...state,
    pendingMovement: state.pendingMovement
      ? {
          ...state.pendingMovement,
          startPosition: { ...state.pendingMovement.startPosition },
          endPosition: { ...state.pendingMovement.endPosition }
        }
      : null,
    lastConfirmedPosition: state.lastConfirmedPosition
      ? { ...state.lastConfirmedPosition }
      : null
  });

  function notify(reason) {
    const snapshot = getState();
    subscribers.forEach((subscriber) => subscriber(snapshot, reason));
  }

  function findToken(tokenId) {
    return (getTokens() || []).find((token) => (
      cleanText(token?.id ?? token?.tokenId) === cleanText(tokenId)
    )) || null;
  }

  function effectiveModeSpeed(value, initiative, token) {
    if(!token)return undefined;
    const previous=normalizeMovementState(value),sameTurn=previous.movementTurnKey===createMovementTurnKey(initiative);
    const mode=sameTurn?previous.movementMode:'walk';
    return getEffectiveBaseSpeed(token,readMovementModeSpeed(token,mode));
  }

  function sync(value = state, reason = "initiative") {
    const initiative = getInitiativeState() || {};
    const activeToken = findToken(initiative.currentCombatantId);
    const baseSpeed = effectiveModeSpeed(value, initiative, activeToken);
    const next = synchronizeMovementState(value, initiative, {
      activeToken,
      baseSpeed,
      recalculateSpeed: true,
      tokenExists: Boolean(activeToken)
    });
    const changed = !movementStatesEqual(state, next);
    state = next;
    if (changed) notify(reason);
    return getState();
  }

  function applyRoomSnapshot(value) {
    const initiative = getInitiativeState() || value || {};
    const activeToken = findToken(initiative.currentCombatantId);
    const baseSpeed = effectiveModeSpeed(value, initiative, activeToken);
    let next = synchronizeMovementState(value, initiative, {
      activeToken,
      baseSpeed,
      recalculateSpeed: true,
      tokenExists: Boolean(activeToken)
    });
    const localPending = state.pendingMovement;
    const sameConfirmedState =
      localPending &&
      next.movementTurnKey === state.movementTurnKey &&
      next.activeTokenId === state.activeTokenId &&
      next.movementRemaining === state.movementRemaining &&
      next.movementSpent === state.movementSpent &&
      JSON.stringify(next.lastConfirmedPosition) ===
        JSON.stringify(state.lastConfirmedPosition);
    if (sameConfirmedState) {
      next = normalizeMovementState({
        ...next,
        pendingMovement: localPending
      });
    }
    const changed = !movementStatesEqual(state, next);
    state = next;
    if (changed) notify("snapshot");
    return getState();
  }

  function previewMove(details) {
    const token = findToken(details?.tokenId);
    if (!canControlToken(token || {}, {
      isDm: getIsDm(),
      userUid: getUserUid()
    })) {
      throw new Error("You do not control that token.");
    }
    const cost=getMovementCost(token,state.movementMode,details);
    if(cost.requiresFlightDecision)throw new Error('Prone flight needs the DM to resolve hovering, magical support or falling before this move.');
    try { validateMovement(token,details); }
    catch (error) { state = cancelPendingMovement(state); notify("preview-blocked"); throw error; }
    state = createPendingMovement(state, {...details,...cost});
    notify("preview");
    return getState();
  }

  function cancelPreview(reason = "cancel") {
    if (!state.pendingMovement) return getState();
    state = cancelPendingMovement(state);
    notify(reason);
    return getState();
  }

  function confirmMove({ force = false } = {}) {
    const pending = state.pendingMovement;
    if (!pending) {
      return Promise.reject(new Error("There is no movement preview to confirm."));
    }
    if (force === true && getIsDm() !== true) {
      return Promise.reject(new Error("Only the DM can force movement."));
    }
    const token = findToken(pending.tokenId);
    if (!canControlToken(token || {}, {
      isDm: getIsDm(),
      userUid: getUserUid()
    })) {
      return Promise.reject(new Error("You do not control that token."));
    }
    const command = Object.freeze({
      type: "confirm-movement",
      movementCommandId:globalThis.crypto.randomUUID(),
      sceneId: String(token.sceneId || ""),
      floorId: String(token.floorId || ""),
      tokenId: pending.tokenId,
      turnKey: pending.turnKey,
      startPosition: { ...pending.startPosition },
      endPosition: { ...pending.endPosition },
      distanceFeet: pending.distanceFeet,
      costMultiplier: pending.costMultiplier,
      measurement: pending.measurement
        ? { ...pending.measurement }
        : null,
      force: force === true
    });

    queue = queue.catch(() => {}).then(async () => {
      const previewState = confirmPendingMovement(state, { force });
      const committed = typeof commit === "function"
        ? await commit(command, {
            previousState: getState(),
            previewState
          })
        : previewState;
      state = normalizeMovementState(
        committed?.state ?? committed ?? previewState
      );
      notify(force ? "force-move" : "confirm");
      return getState();
    });
    return queue;
  }

  function changeMode({ mode, speed } = {}) {
    const previewState = applyMovementMode(state, { mode, speed });
    const command = Object.freeze({
      type: "select-movement-mode",
      tokenId: state.activeTokenId,
      turnKey: state.movementTurnKey,
      mode: previewState.movementMode,
      speed: previewState.movementModeBaseSpeed
    });
    queue = queue.catch(() => {}).then(async () => {
      const committed = typeof commit === "function"
        ? await commit(command, { previousState: getState(), previewState })
        : previewState;
      state = normalizeMovementState(committed?.state ?? committed ?? previewState);
      notify("movement-mode");
      return getState();
    });
    return queue;
  }

  function dash() {
    const previewState = applyMovementDash(state);
    const command = Object.freeze({
      type: "dash-movement",
      tokenId: state.activeTokenId,
      turnKey: state.movementTurnKey
    });
    queue = queue.catch(() => {}).then(async () => {
      const committed = typeof commit === "function"
        ? await commit(command, { previousState: getState(), previewState })
        : previewState;
      state = normalizeMovementState(committed?.state ?? committed ?? previewState);
      notify("dash");
      return getState();
    });
    return queue;
  }

  function subscribe(subscriber) {
    subscribers.add(subscriber);
    subscriber(getState(), "subscribe");
    return () => subscribers.delete(subscriber);
  }

  return Object.freeze({
    getState,
    applyRoomSnapshot,
    sync,
    previewMove,
    cancelPreview,
    confirmMove,
    changeMode,
    dash,
    subscribe,
    canControl(token) {
      return canControlToken(token, {
        isDm: getIsDm(),
        userUid: getUserUid()
      });
    }
  });
}
