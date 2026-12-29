import { getLongCastingStatus, getLongCastingRounds, getTimedCastingSeconds, supportsTrackedLongCasting } from "./longCasting.js";
import { getMonsterSpellAvailability } from "./monsterSpellcasting.js";
import { buildCombatActionBarModel } from "./actionBarModel.js";
import {
  createEmptyActionEconomy,
  synchronizeReactionEconomy
} from "./actionEconomy.js";
import { getCharacterSpellSlotOptions } from "./characterCombatCommands.js";
import {
  buildActionTooltip,
  getActionAvailability,
  getActionRemainingUses,
  resolveActionIcon
} from "./actionIconRegistry.js";

const TABS = Object.freeze([
  ["main", "Main"],
  ["weapons", "Weapons"],
  ["spells", "Spells"],
  ["abilities", "Abilities"],
  ["items", "Items"]
]);
const DISPLAY_MODES = new Set(["expanded", "compact", "hidden"]);
const DISPLAY_MODE_STORAGE_KEY = "homebrewGodCombatActionBarDisplay";

function text(value) {
  return String(value ?? "").trim();
}
function button(label, className = "") {
  const element = document.createElement("button");
  element.type = "button";
  element.className = className;
  element.textContent = label;
  return element;
}

function sectionLabel(resource) {
  if (resource === "bonus") return "Bonus Action";
  if (resource === "reaction") return "Reaction";
  if (resource === "free") return "Free";
  return "Action";
}

function resourceAvailable(resource, economy, combatActive) {
  if (!combatActive || resource === "free") return true;
  if (resource === "bonus") return Number(economy?.bonusActionsRemaining) > 0;
  if (resource === "reaction") return economy?.reactionAvailable === true;
  return Number(economy?.actionsRemaining) > 0;
}

export function isCombatActionTurnUsable(action = {}, initiative = {}, tokenId = "") {
  return action?.id === "cancel-standing" || initiative.combatActive !== true ||
    text(initiative.currentCombatantId) === text(tokenId) ||
    action?.resource === "reaction";
}

export function createCombatActionBar({
  root,
  tokenSystem,
  initiativeSystem,
  movementSystem,
  watchActor,
  watchEconomy,
  getEffects = () => [],
  getStandingRequest = () => null,
  getCastingContext = () => ({}),
  canControl = () => false,
  onExecute = async () => {},
  onToggleFavorite = async () => {},
  onLongCastingCommand = async () => {},
  onEndTurn = async () => {},
  onMovementMode = async () => {},
  onStatus = null,
  storage = globalThis.localStorage
} = {}) {
  if (!root) throw new Error("The Combat Action Bar needs a Battle Map root.");

  const dock = document.createElement("section");
  dock.id = "combatActionBar";
  dock.className = "hg-combat-action-bar hidden";
  dock.setAttribute("aria-label", "Combat Action Bar");
  dock.innerHTML = `
    <div class="hg-action-bar-chrome">
      <button type="button" data-action-bar-collapse aria-expanded="true" title="Collapse hotbar">⌄</button>
      <button type="button" data-action-bar-hide title="Hide hotbar" aria-label="Hide hotbar">×</button>
    </div>
    <div class="hg-action-bar-actor" data-action-actor></div>
    <div class="hg-action-bar-center">
      <div class="hg-action-bar-tabs" role="tablist" aria-label="Action sections" data-action-tabs></div>
      <div class="hg-action-bar-tools">
        <label class="hg-action-bar-search-label"><span>Filter</span><input type="search" data-action-search placeholder="Search actions"></label>
        <div class="hg-action-bar-modes" data-movement-modes></div>
      </div>
      <div class="hg-action-bar-actions" role="tabpanel" data-action-list></div>
      <p class="hg-action-bar-status" data-action-status aria-live="polite"></p>
    </div>
    <div class="hg-action-bar-turn" data-action-turn></div>
    <div data-long-casting-panel></div>`;
  root.appendChild(dock);
  const reopen = button("Actions", "hg-action-bar-reopen hidden");
  reopen.type = "button";
  reopen.setAttribute("aria-label", "Show Combat Action Bar");
  reopen.title = "Show Combat Action Bar";
  root.appendChild(reopen);

  const actorRoot = dock.querySelector("[data-action-actor]");
  const tabsRoot = dock.querySelector("[data-action-tabs]");
  const listRoot = dock.querySelector("[data-action-list]");
  const turnRoot = dock.querySelector("[data-action-turn]");
  const modesRoot = dock.querySelector("[data-movement-modes]");
  const searchInput = dock.querySelector("[data-action-search]");
  const statusRoot = dock.querySelector("[data-action-status]");
  const collapseButton = dock.querySelector("[data-action-bar-collapse]");
  const hideButton = dock.querySelector("[data-action-bar-hide]");

  let selectedToken = null;
  let actor = null;
  let actorKind = "generic";
  let actorPrivate = false;
  let economy = createEmptyActionEconomy();
  let initiative = initiativeSystem?.getState?.() || {};
  let movement = movementSystem?.getState?.() || {};
  let activeTab = "main";
  let search = "";
  let busy = false;
  let busyKey = "";
  let activeActionKey = "";
  let activeActionState = "";
  let attemptCounter = 0;
  let screen = "";
  let displayMode = "expanded";
  let stopActorWatch = null;
  let stopEconomyWatch = null;
  const unsubscribers = [];
  const view=document.defaultView;
  const updatePanelClearance=()=>{
    const rect=dock.getBoundingClientRect(),height=view?.innerHeight||document.documentElement.clientHeight;
    const clearance=rect.height>0&&!dock.classList.contains('hidden')?Math.max(14,height-rect.top+10):14;
    document.documentElement.style.setProperty('--hg-combat-panel-clearance',clearance+'px');
  };
  const Resize=view?.ResizeObserver;
  if(typeof Resize==='function'){const observer=new Resize(updatePanelClearance);observer.observe(dock);unsubscribers.push(()=>observer.disconnect());}
  view?.addEventListener('resize',updatePanelClearance);unsubscribers.push(()=>{view?.removeEventListener('resize',updatePanelClearance);document.documentElement.style.removeProperty('--hg-combat-panel-clearance');});


  try {
    const savedMode = storage?.getItem?.(DISPLAY_MODE_STORAGE_KEY);
    if (DISPLAY_MODES.has(savedMode)) displayMode = savedMode;
  } catch {
    // Browsers that block local storage still get a fully working hotbar.
  }

  function setDisplayMode(mode) {
    displayMode = DISPLAY_MODES.has(mode) ? mode : "expanded";
    try {
      storage?.setItem?.(DISPLAY_MODE_STORAGE_KEY, displayMode);
    } catch {
      // Display preferences are optional and never block combat.
    }
    render();
  }

  function setStatus(message, tone = "") {
    statusRoot.textContent = message || "";
    statusRoot.dataset.tone = tone;
    if (typeof onStatus === "function") onStatus(message, tone);
  }

  function dispatchActionState(action, state, message = "", attemptId = "") {
    const detail = {
      id: attemptId || `${text(selectedToken?.id) || "token"}:${action?.key || action?.id || "action"}:${++attemptCounter}`,
      roomLocal: true,
      tokenId: text(selectedToken?.id),
      actorName: text(selectedToken?.name) || "Token",
      actionKey: text(action?.key || action?.id),
      actionName: text(action?.name) || "Action",
      state,
      message,
      round: Number(initiative?.roundNumber) || 0,
      timestamp: Date.now()
    };
    document.dispatchEvent(new CustomEvent("homebrewgod:combat-action-state", { detail }));
    return detail.id;
  }

  function currentModel() {
    return buildCombatActionBarModel({ token: selectedToken || {}, actor, actorKind, effects:selectedToken?getEffects(selectedToken.id)||[]:[],context:{worldTime:getCastingContext()?.room?.worldTime} });
  }

  function isTurnUsable(action = null) {
    return isCombatActionTurnUsable(
      action || {},
      initiative,
      selectedToken?.id
    );
  }

  function renderActor() {
    actorRoot.replaceChildren();
    if (!selectedToken) return;
    const image = selectedToken.imageUrl
      ? document.createElement("img")
      : document.createElement("span");
    image.className = "hg-action-bar-portrait";
    if (image.tagName === "IMG") {
      image.src = selectedToken.imageUrl;
      image.alt = "";
    } else {
      image.textContent = text(selectedToken.name).charAt(0).toUpperCase() || "?";
      image.setAttribute("aria-hidden", "true");
    }
    const details = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = selectedToken.name || "Token";
    const stats = document.createElement("span");
    const values = [];
    if (Number(selectedToken.maxHp) > 0) values.push(`HP ${selectedToken.currentHp}/${selectedToken.maxHp}`);
    if (Number(selectedToken.armorClass) > 0) values.push(`AC ${selectedToken.armorClass}`);
    const modeSpeed = Number(movement.combatActive ? movement.movementModeBaseSpeed : selectedToken.movementSpeed ?? selectedToken.baseSpeed);
    if (Number.isFinite(modeSpeed) && modeSpeed >= 0) values.push(`Speed ${modeSpeed} ft`);
    stats.textContent = values.join(" · ");
    details.append(name, stats);
    const effects = getEffects(selectedToken.id) || [];
    const badges = document.createElement("div");
    badges.className = "hg-action-bar-badges";
    const concentrationState = actor?.combat?.concentration || actor?.spellcasting?.concentration;
    if (concentrationState) {
      const concentration = document.createElement("span");
      const pending = actor?.combat?.pendingConcentrationCheck || actor?.spellcasting?.pendingConcentrationCheck;
      concentration.textContent = pending ? `Concentration · DC ${pending.dc} save pending` : "Concentration";
      concentration.title = text(concentrationState.spellName) || "Concentrating";
      badges.appendChild(concentration);
    }
    effects.slice(0, 3).forEach((effect) => {
      const badge = document.createElement("span");
      badge.textContent = text(effect.name) || "Effect";
      badges.appendChild(badge);
    });
    details.appendChild(badges);
    actorRoot.append(image, details);
  }

  function renderTabs(model) {
    tabsRoot.replaceChildren();
    const counts = {
      main: model.universal.length + model.favorites.length,
      weapons: model.weapons.length,
      spells: model.spells.length,
      abilities: model.abilities.length,
      items: model.items.length
    };
    TABS.forEach(([id, label]) => {
      const tab = button(`${label}${counts[id] ? ` ${counts[id]}` : ""}`, "hg-action-bar-tab");
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", String(activeTab === id));
      tab.dataset.active = activeTab === id ? "true" : "false";
      tab.addEventListener("click", () => {
        activeTab = id;
        render();
      });
      tabsRoot.appendChild(tab);
    });
  }

  function tabEntries(model) {
    if (activeTab === "main") {
      const seen = new Set();
      return [...model.favorites, ...model.universal].filter((entry) => {
        if (seen.has(entry.key)) return false;
        seen.add(entry.key);
        return true;
      });
    }
    return model[activeTab] || [];
  }

  function renderActions(model) {
    listRoot.replaceChildren();
    const controlled = canControl(selectedToken);
    const query = search.toLowerCase();
    const entries = tabEntries(model).filter(action=>action.id!=='cancel-standing'||Boolean(getStandingRequest(selectedToken))).filter((action) => (
      !query || `${action.name} ${action.summary}`.toLowerCase().includes(query)
    ));
    if (!entries.length) {
      const empty = document.createElement("p");
      empty.className = "hg-action-bar-empty";
      empty.textContent = actorPrivate
        ? "This token's private character details are not available to you."
        : `No ${activeTab === "main" ? "actions" : activeTab} match this view.`;
      listRoot.appendChild(empty);
      return;
    }
    entries.forEach((action) => {
      const wrapper = document.createElement("div");
      wrapper.className = "hg-action-button-wrap";
      const economyAvailable = resourceAvailable(
        action.resource,
        economy,
        initiative.combatActive === true
      );
      let spellSlotOptions = action.kind === "spell"
        ? getCharacterSpellSlotOptions(actor || {}, action.raw || {})
        : [];
      if (action.kind === "monster-spell") {
        const remaining = getMonsterSpellAvailability(actor, action.raw?.resourceReference || action.raw);
        spellSlotOptions = remaining.kind === "slot" ? remaining.options : [{ kind: "special", level: Number(action.raw?.level) || 0, sourceId: action.raw?.resourceReference?.id || action.raw?.id || "", remaining: remaining.remaining, label: "Monster spell use" }];
      }
      const availability = getActionAvailability({
        action,
        actor,
        token: selectedToken,
        effects: getEffects(selectedToken.id) || [],
        room:{...(getCastingContext()?.room||{}),initiativeState:initiative,movementState:movementSystem?.getState?.()||{}},standingRequest:getStandingRequest(selectedToken),
        controlled,
        busy: busyKey === action.key,
        turnUsable: isTurnUsable(action),
        resourceAvailable: economyAvailable,
        spellSlotOptions,
        inCombat: initiative.combatActive === true
      });
      const actionState = busyKey === action.key
        ? "processing"
        : activeActionKey === action.key
          ? activeActionState || "selected"
          : availability.state;
      const tooltip = buildActionTooltip(action, {
        actor,
        availability,
        costLabel: sectionLabel(action.resource),
        spellSlotOptions
      });
      const actionButton = button("", "hg-action-button");
      actionButton.title = tooltip;
      actionButton.dataset.tooltip = tooltip;
      actionButton.setAttribute("aria-label", tooltip.replace(/\n/g, ". "));
      actionButton.dataset.resourceAvailable = String(economyAvailable);
      actionButton.dataset.actionState = actionState;
      actionButton.disabled = !availability.available || busy || ["targeting", "awaiting", "processing"].includes(actionState);
      const icon = resolveActionIcon(action);
      const iconElement = icon.type === "image"
        ? document.createElement("img")
        : document.createElement("span");
      iconElement.className = "hg-action-icon";
      if (icon.type === "image") {
        iconElement.src = icon.value;
        iconElement.alt = "";
        iconElement.referrerPolicy = "no-referrer";
      } else {
        iconElement.textContent = icon.value;
        iconElement.setAttribute("aria-hidden", "true");
      }
      const name = document.createElement("span");
      name.className = "hg-action-name";
      name.textContent = action.name;
      const economyLabel = document.createElement("small");
      economyLabel.className = "hg-action-cost";
      economyLabel.textContent = sectionLabel(action.resource);
      const remaining = getActionRemainingUses(action, actor);
      actionButton.append(iconElement, name, economyLabel);
      if (remaining != null) {
        const remainingLabel = document.createElement("span");
        remainingLabel.className = "hg-action-remaining";
        remainingLabel.textContent = String(remaining);
        remainingLabel.setAttribute("aria-label", `${remaining} remaining`);
        actionButton.appendChild(remainingLabel);
      }
      let longCastingSelection = null;
      if (["spell", "monster-spell"].includes(action.kind) && (supportsTrackedLongCasting(action.raw || {}) || (!initiative.combatActive && spellSlotOptions.some((option) => option.kind === "ritual" && getTimedCastingSeconds(action.raw, option) !== null)))) {
        const select = document.createElement("select");
        select.dataset.longCastingResource = action.id;
        select.setAttribute("aria-label", `Resource for casting ${action.name}`);
        for (const option of spellSlotOptions.filter((option) => (!initiative.combatActive || option.kind !== "ritual") && option.remaining > 0)) {
          const element = document.createElement("option");
          element.textContent = option.label;
          element.value = String(select.options.length);
          select.append(element);
        }
        const eligible = spellSlotOptions.filter((option) => (!initiative.combatActive || option.kind !== "ritual") && option.remaining > 0);
        longCastingSelection = eligible[0];
        select.addEventListener("change", () => { longCastingSelection = eligible[Number(select.value)]; });
        wrapper.append(select);
        economyLabel.textContent = initiative.combatActive ? `Begin ${getLongCastingRounds(action.raw)} rounds` : "Timed casting / ritual";
      }
      actionButton.addEventListener("click", async () => {
        if (busy) return;
        busy = true;
        busyKey = action.key;
        activeActionKey = action.key;
        activeActionState = "selected";
        const attemptId = dispatchActionState(action, "selected", `${action.name} selected.`);
        render();
        setStatus(`${action.name} ready…`);
        try {
          dispatchActionState(action, "processing", `${action.name} is being prepared.`, attemptId);
          const result = await onExecute(action, {
            token: selectedToken,
            actor,
            actorKind,
            model,
            economy,
            initiative,
            movement,
            actionAttemptId: attemptId,
            longCastingSelection
          });
          const nextState = text(result?.state) || "committed";
          activeActionState = nextState;
          if (!["targeting", "awaiting"].includes(nextState)) activeActionKey = "";
          dispatchActionState(action, nextState, result?.message || `${action.name} ready.`, attemptId);
          if (result?.message) setStatus(result.message, "success");
        } catch (error) {
          activeActionKey = "";
          activeActionState = "";
          const failureState = /permission|denied|save|network|offline/i.test(`${error?.code || ""} ${error?.message || ""}`)
            ? "save-failed"
            : "rejected";
          dispatchActionState(action, failureState, error?.message || "That action could not be completed.", attemptId);
          setStatus(error?.message || "That action could not be completed.", "error");
        } finally {
          busy = false;
          busyKey = "";
          render();
        }
      });
      wrapper.appendChild(actionButton);
      if (actorKind === "character" && action.kind !== "universal") {
        const pinned = model.favoriteKeys.has(action.key);
        const favorite = button(pinned ? "★" : "☆", "hg-action-favorite");
        favorite.title = pinned ? "Remove from Main" : "Pin to Main";
        favorite.setAttribute("aria-label", favorite.title);
        favorite.setAttribute("aria-pressed", String(pinned));
        favorite.disabled = busy || !controlled;
        favorite.addEventListener("click", async () => {
          busy = true;
          render();
          try {
            await onToggleFavorite(action, !pinned, { token: selectedToken, actor });
            setStatus(!pinned ? `${action.name} pinned to Main.` : `${action.name} removed from Main.`, "success");
          } catch (error) {
            setStatus(error?.message || "The favorite could not be saved.", "error");
          } finally {
            busy = false;
            render();
          }
        });
        wrapper.appendChild(favorite);
      }
      listRoot.appendChild(wrapper);
    });
  }

  function renderModes(model) {
    modesRoot.replaceChildren();
    if (!model.movementModes.length || !canControl(selectedToken)) return;
    const label = document.createElement("span");
    label.textContent = "Movement";
    modesRoot.appendChild(label);
    model.movementModes.forEach((mode) => {
      const modeButton = button(`${mode.label} ${mode.speed}`, "hg-action-mode");
      const active = text(movement.movementMode || "walk") === mode.id;
      modeButton.setAttribute("aria-pressed", String(active));
      modeButton.dataset.active = active ? "true" : "false";
      modeButton.disabled = busy || !isTurnUsable();
      modeButton.addEventListener("click", async () => {
        busy = true;
        render();
        try {
          await onMovementMode(mode, { token: selectedToken, actor, movement, initiative });
          setStatus(`${mode.label} movement selected.`, "success");
        } catch (error) {
          setStatus(error?.message || "Movement mode could not be changed.", "error");
        } finally {
          busy = false;
          render();
        }
      });
      modesRoot.appendChild(modeButton);
    });
  }

  function resourceMeter(label, available, detail = "") {
    const meter = document.createElement("div");
    meter.className = "hg-action-resource";
    meter.dataset.available = available ? "true" : "false";
    const dot = document.createElement("span");
    dot.setAttribute("aria-hidden", "true");
    const value = document.createElement("span");
    value.textContent = `${label}${detail ? ` ${detail}` : ""}`;
    meter.append(dot, value);
    return meter;
  }

  function renderTurn() {
    turnRoot.replaceChildren();
    if (!selectedToken) return;
    if (initiative.combatActive === true) {
      turnRoot.append(
        resourceMeter("Action", economy.actionsRemaining > 0),
        resourceMeter("Bonus", economy.bonusActionsRemaining > 0),
        resourceMeter("Reaction", economy.reactionAvailable),
        resourceMeter("Movement", movement.movementRemaining > 0, `${movement.movementRemaining || 0}/${movement.baseSpeed || 0} ft`)
      );
      const active = text(initiative.currentCombatantId) === text(selectedToken.id);
      const end = button("End Turn", "hg-action-end-turn");
      end.disabled = busy || !active || !canControl(selectedToken);
      end.addEventListener("click", async () => {
        if (busy) return;
        busy = true;
        end.disabled = true;
        try {
          await onEndTurn({ token: selectedToken, initiative });
          setStatus("Turn advance requested.", "success");
        } catch (error) {
          setStatus(error?.message || "The turn could not be ended.", "error");
        } finally {
          busy = false;
          render();
        }
      });
      turnRoot.appendChild(end);
    } else {
      const free = document.createElement("p");
      free.textContent = "Free exploration";
      turnRoot.appendChild(free);
    }
  }

  function renderLongCasting() {
    const root = dock.querySelector("[data-long-casting-panel]");
    root.replaceChildren();
    const attempt = getLongCastingStatus(actor || {}, actorKind, { ...getCastingContext(), initiative, token: selectedToken });
    if (!attempt || ["completed", "cancelled"].includes(attempt.status)) return;
    const label = document.createElement("p");
    label.textContent = `${attempt.spell.name}: ${attempt.mode === "elapsed" ? `${Math.min(attempt.elapsedSeconds, attempt.requiredSeconds)}/${attempt.requiredSeconds} campaign seconds` : `${attempt.completedRounds}/${attempt.requiredRounds} rounds`} · ${attempt.status}${attempt.reason ? ` — ${attempt.reason}` : ""}`;
    root.append(label);
    const canUse = canControl(selectedToken) && !busy;
    for (const [command, title] of [["continue", attempt.mode === "elapsed" ? "Finish Timed Casting" : attempt.status === "ready" && Number(initiative.roundNumber) === attempt.lastRound ? "Finish Casting" : "Continue Casting (Action)"], ["cancel", "Stop Casting"]]) {
      const control = button(title, "hg-action-button");
      control.dataset.longCastingCommand = command;
      const ready = attempt.status === "ready" && (attempt.mode === "elapsed" || Number(initiative.roundNumber) === attempt.lastRound);
      control.disabled = !canUse || (command === "continue" && ((attempt.mode === "elapsed" ? !ready : !isTurnUsable()) || (attempt.status !== "casting" && attempt.status !== "ready") || attempt.pendingSave || (!ready && (!attempt.canAdvance || !resourceAvailable("action", economy, true)))));
      control.addEventListener("click", async () => {
        if (busy) return;
        busy = true; render();
        try {
          const result = await onLongCastingCommand(command, { token: selectedToken, actor, actorKind, attempt, initiative });
          if (result?.message) setStatus(result.message, "success");
        } catch (error) { setStatus(error.message, "error"); }
        finally { busy = false; render(); }
      });
      root.append(control);
    }
  }

  function render() {
    const visible = screen === "battle" && Boolean(selectedToken);
    const dockVisible = visible && displayMode !== "hidden";
    dock.classList.toggle("hidden", !dockVisible);
    dock.classList.toggle("is-compact", displayMode === "compact");
    reopen.classList.toggle("hidden", !visible || displayMode !== "hidden");
    document.body.classList.toggle("hg-combat-action-bar-visible", dockVisible);
    if (!visible) return;
    collapseButton.textContent = displayMode === "compact" ? "⌃" : "⌄";
    collapseButton.title = displayMode === "compact" ? "Expand hotbar" : "Collapse hotbar";
    collapseButton.setAttribute("aria-label", collapseButton.title);
    collapseButton.setAttribute("aria-expanded", String(displayMode === "expanded"));
    const model = currentModel();
    renderActor();
    renderTabs(model);
    renderModes(model);
    renderActions(model);
    renderTurn();
    renderLongCasting();
  }

  function stopRecordWatches() {
    stopActorWatch?.();
    stopEconomyWatch?.();
    stopActorWatch = null;
    stopEconomyWatch = null;
  }

  function selectToken(token) {
    if (token && selectedToken && text(token.id) === text(selectedToken.id) &&
      text(token.linkedCharacterId) === text(selectedToken.linkedCharacterId) &&
      text(token.linkedMonsterId || token.linkedMonster?.id) === text(selectedToken.linkedMonsterId || selectedToken.linkedMonster?.id)) {
      selectedToken = token;
      render();
      return;
    }
    stopRecordWatches();
    selectedToken = token || null;
    actor = null;
    actorKind = "generic";
    actorPrivate = false;
    economy = createEmptyActionEconomy(token?.id);
    activeTab = "main";
    search = "";
    searchInput.value = "";
    setStatus("");
    if (selectedToken && typeof watchActor === "function") {
      stopActorWatch = watchActor(selectedToken, (snapshot = {}) => {
        actor = snapshot.actor || null;
        actorKind = snapshot.kind || "generic";
        actorPrivate = snapshot.private === true;
        render();
      });
    }
    if (selectedToken && typeof watchEconomy === "function") {
      stopEconomyWatch = watchEconomy(selectedToken, (snapshot) => {
        economy = snapshot || createEmptyActionEconomy(selectedToken.id);
        render();
      });
    }
    render();
  }

  searchInput.addEventListener("input", () => {
    search = searchInput.value.trim();
    render();
  });
  collapseButton.addEventListener("click", () => {
    setDisplayMode(displayMode === "compact" ? "expanded" : "compact");
  });
  hideButton.addEventListener("click", () => setDisplayMode("hidden"));
  reopen.addEventListener("click", () => setDisplayMode("compact"));
  unsubscribers.push(tokenSystem?.subscribeSelection?.(selectToken));
  unsubscribers.push(initiativeSystem?.subscribe?.((state) => {
    initiative = state;
    economy = synchronizeReactionEconomy(economy, state, selectedToken?.id || "");
    render();
  }));
  unsubscribers.push(movementSystem?.subscribe?.((state) => {
    const previewEnded = Boolean(movement.pendingMovement) && !state?.pendingMovement;
    movement = state;
    if (previewEnded && ["universal:move", "universal:jump"].includes(activeActionKey)) {
      activeActionKey = "";
      activeActionState = "";
    }
    render();
  }));
  const onExternalActionState = (event) => {
    const detail = event?.detail || {};
    if (text(detail.tokenId) !== text(selectedToken?.id)) return;
    if (detail.actionKey) activeActionKey = text(detail.actionKey);
    activeActionState = text(detail.state);
    if (["cancelled", "committed", "rejected", "save-failed"].includes(activeActionState)) {
      activeActionKey = "";
    }
    render();
  };
  document.addEventListener("homebrewgod:combat-action-lifecycle", onExternalActionState);
  unsubscribers.push(() => document.removeEventListener("homebrewgod:combat-action-lifecycle", onExternalActionState));
  const onCombatOutcome = (event) => {
    const detail = event?.detail || {};
    if (detail.type !== "movement" || text(detail.tokenId) !== text(selectedToken?.id)) return;
    if (!["universal:move", "universal:jump"].includes(activeActionKey)) return;
    activeActionKey = "";
    activeActionState = "";
    render();
  };
  document.addEventListener("homebrewgod:combat-outcome", onCombatOutcome);
  unsubscribers.push(() => document.removeEventListener("homebrewgod:combat-outcome", onCombatOutcome));

  return Object.freeze({
    root: dock,
    setScreen(nextScreen) {
      const next = text(nextScreen);
      const enteringBattle = screen !== "battle" && next === "battle";
      if (screen === "battle" && next !== "battle") stopRecordWatches();
      screen = next;
      if (enteringBattle && selectedToken) {
        selectToken(selectedToken);
        return;
      }
      render();
    },
    openTab(tabId) {
      if (TABS.some(([id]) => id === tabId)) {
        activeTab = tabId;
        render();
      }
    },
    refresh() {
      selectedToken = tokenSystem?.getSelectedToken?.() || selectedToken;
      render();
    },
    setStatus,
    setDisplayMode,
    getDisplayMode() {
      return displayMode;
    },
    destroy() {
      stopRecordWatches();
      unsubscribers.filter(Boolean).forEach((unsubscribe) => unsubscribe());
      dock.remove();
      reopen.remove();
      document.body.classList.remove("hg-combat-action-bar-visible");
    }
  });
}

