import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  MAX_BASE_MOVEMENT_SPEED,
  canControlToken,
  cancelPendingMovement,
  confirmPendingMovement,
  createMovementSystem,
  createPendingMovement,
  deriveMovementDistance,
  getTokenMovementMode,
  measureMovementDistance,
  normalizeBaseMovementSpeed,
  normalizeMovementState,
  readTokenBaseSpeed,
  synchronizeMovementState,
  toRoomMovementFields
} from "../combat/movementSystem.js";
import { applyInitiativeCommand, combatantFromToken } from "../combat/initiativeSystem.js";
import { buildInitiativeRoomTransition } from "../combat/initiativeTimeIntegration.js";
import { createTokenSystem,getTokenCharacterLink } from "../tokens/index.js";

function initiative(tokenId = "hero", roundNumber = 1, baseSpeed = 30) {
  return {
    combatActive: true,
    roundNumber,
    currentTurnIndex: 0,
    currentCombatantId: tokenId,
    initiativeOrder: [{ tokenId, name: tokenId, baseSpeed }]
  };
}

function fresh(speed = 30) {
  return synchronizeMovementState({}, initiative("hero", 1, speed), {
    activeToken: { id: "hero", name: "Hero", x: 10, y: 10, movementSpeed: speed }
  });
}

function preview(state, feet, x = 20) {
  return createPendingMovement(state, {
    tokenId: state.activeTokenId,
    startPosition: state.lastConfirmedPosition || { x: 10, y: 10 },
    endPosition: { x, y: 10 },
    distanceFeet: feet
  });
}

test("linked characters and monsters inherit canonical base walking speed", () => {
  const tokens = createTokenSystem({ autoInit: false });
  const character = tokens.buildCharacterLinkedTokenPatch({
    id: "sheet", ownerUid: "owner", identity: { name: "Hero" },
    combat: { maxHp: 20, armorClass: 15, baseSpeed: { walk: 45 } }
  }, {});
  assert.equal(character.movementSpeed, 45);
  assert.equal(character.linkedCharacter.walkingSpeed, 45);
  assert.equal(combatantFromToken({ id: "hero", ...character }).baseSpeed, 45);

  const monster = tokens.buildMonsterLinkedTokenPatch({
    id: "wolf", name: "Wolf", hp: 11, ac: 13,
    speed: "40 ft., climb 20 ft."
  }, {});
  assert.equal(monster.movementSpeed, 40);
  assert.equal(monster.linkedMonster.walkingSpeed, 40);
});

test("base speed normalization rejects invalid values and clamps huge values", () => {
  assert.equal(normalizeBaseMovementSpeed("45 ft."), 45);
  assert.equal(normalizeBaseMovementSpeed("invalid"), 30);
  assert.equal(normalizeBaseMovementSpeed(-100), 0);
  assert.equal(normalizeBaseMovementSpeed(3e30), MAX_BASE_MOVEMENT_SPEED);
  assert.equal(readTokenBaseSpeed({ combat: { baseSpeed: { walk: 35 } } }), 35);
  assert.equal(readTokenBaseSpeed({ speed: { walk: 25 } }), 25);
});

test("a current turn starts full, rerenders preserve it, and a new turn resets it", () => {
  const start = fresh(30);
  assert.equal(start.movementRemaining, 30);
  const moved = confirmPendingMovement(preview(start, 10));
  const rerender = synchronizeMovementState(moved, initiative(), {
    activeToken: { id: "hero", x: 20, y: 10, movementSpeed: 30 }
  });
  assert.equal(rerender.movementRemaining, 20);
  assert.equal(rerender.movementSpent, 10);
  const newTurn = synchronizeMovementState(moved, initiative("hero", 2), {
    activeToken: { id: "hero", x: 20, y: 10, movementSpeed: 30 }
  });
  assert.equal(newTurn.movementRemaining, 30);
  assert.equal(newTurn.movementSpent, 0);
});

test("effect-adjusted speed is locked for the turn and recalculated next turn", () => {
  const slowed = synchronizeMovementState({}, initiative("hero", 1, 30), {
    activeToken: { id: "hero", x: 10, y: 10, movementSpeed: 30 },
    baseSpeed: 10
  });
  assert.equal(slowed.baseSpeed, 10);
  const partlyMoved = confirmPendingMovement(preview(slowed, 5));
  const effectExpiredMidTurn = synchronizeMovementState(
    partlyMoved,
    initiative("hero", 1, 30),
    {
      activeToken: { id: "hero", x: 20, y: 10, movementSpeed: 30 },
      baseSpeed: 30
    }
  );
  assert.equal(effectExpiredMidTurn.baseSpeed, 10);
  assert.equal(effectExpiredMidTurn.movementRemaining, 5);
  const nextTurn = synchronizeMovementState(
    effectExpiredMidTurn,
    initiative("hero", 2, 30),
    {
      activeToken: { id: "hero", x: 20, y: 10, movementSpeed: 30 },
      baseSpeed: 30
    }
  );
  assert.equal(nextTurn.baseSpeed, 30);
  assert.equal(nextTurn.movementRemaining, 30);
});

test("confirmed moves accumulate while cancelled and unconfirmed moves consume zero", () => {
  let state = fresh();
  state = confirmPendingMovement(preview(state, 10, 20));
  assert.equal(state.movementRemaining, 20);
  const cancelled = cancelPendingMovement(preview(state, 5, 25));
  assert.equal(cancelled.movementRemaining, 20);
  state = confirmPendingMovement(preview(cancelled, 5, 25));
  state = confirmPendingMovement(preview(state, 8, 33));
  assert.equal(state.movementRemaining, 7);
  assert.equal(state.movementSpent, 23);
  const local = preview(state, 2, 35);
  assert.equal(toRoomMovementFields(local).movementState.pendingMovement, undefined);
});

test("non-current and over-budget moves are blocked; DM Force Move stays safe", () => {
  assert.throws(() => createPendingMovement(fresh(), {
    tokenId: "goblin",
    startPosition: { x: 0, y: 0 }, endPosition: { x: 1, y: 1 }, distanceFeet: 5
  }), /current combatant/i);
  const withFive = confirmPendingMovement(preview(fresh(), 25));
  const tooFar = preview(withFive, 18, 40);
  assert.equal(tooFar.pendingMovement.overage, 13);
  assert.throws(() => confirmPendingMovement(tooFar), /exceeds/i);
  const forced = confirmPendingMovement(tooFar, { force: true });
  assert.equal(forced.movementRemaining, 0);
  assert.equal(forced.movementSpent, 30);
  assert.equal(forced.lastMoveForced, true);
  assert.equal(forced.movementOverage, 13);
  assert.equal(normalizeMovementState({
    combatActive: true, activeTokenId: "hero", baseSpeed: 30,
    movementRemaining: -1, movementSpent: 900, movementTurnKey: "1:hero"
  }).movementRemaining, 0);
});

test("refresh preserves budget; turn change, deletion, removal, and combat end clear stale state", () => {
  const moved = confirmPendingMovement(preview(fresh(35), 12.5));
  const restored = synchronizeMovementState(
    toRoomMovementFields(moved), initiative("hero", 1, 35),
    { activeToken: { id: "hero", x: 20, y: 10, movementSpeed: 35 } }
  );
  assert.equal(restored.movementRemaining, 22.5);
  const other = synchronizeMovementState(preview(restored, 2), initiative("goblin", 1, 25), {
    activeToken: { id: "goblin", x: 40, y: 40, movementSpeed: 25 }
  });
  assert.equal(other.activeTokenId, "goblin");
  assert.equal(other.pendingMovement, null);
  assert.equal(other.movementRemaining, 25);
  assert.equal(synchronizeMovementState(other, initiative("goblin"), { tokenExists: false }).combatActive, false);
  assert.equal(synchronizeMovementState(other, { combatActive: false }).activeTokenId, null);
});

test("an unrelated same-turn room snapshot preserves a local unconfirmed preview", () => {
  const hero = { id: "hero", ownerUid: "owner", x: 10, y: 10, movementSpeed: 30 };
  const system = createMovementSystem({
    initialState: fresh(),
    getInitiativeState: () => initiative(),
    getTokens: () => [hero],
    getUserUid: () => "owner"
  });
  system.previewMove({
    tokenId: "hero",
    startPosition: { x: 10, y: 10 },
    endPosition: { x: 20, y: 10 },
    distanceFeet: 10
  });
  system.applyRoomSnapshot({
    ...toRoomMovementFields(fresh()),
    roomName: "Unrelated room update"
  });
  assert.equal(system.getState().pendingMovement.distanceFeet, 10);
  assert.equal(system.getState().movementRemaining, 30);
});

test("controller synchronization clears a missing active token and restores after token load", () => {
  const hero = { id: "hero", ownerUid: "owner", x: 20, y: 10, movementSpeed: 30 };
  const persisted = toRoomMovementFields(
    confirmPendingMovement(preview(fresh(), 10, 20))
  );
  let tokens = [hero];
  const system = createMovementSystem({
    initialState: persisted,
    getInitiativeState: () => initiative(),
    getTokens: () => tokens,
    getUserUid: () => "owner"
  });
  system.sync(persisted);
  assert.equal(system.getState().movementRemaining, 20);

  tokens = [];
  system.sync(persisted);
  assert.equal(system.getState().combatActive, false);
  assert.equal(system.getState().activeTokenId, null);

  tokens = [hero];
  system.sync(persisted, "tokens-rendered");
  assert.equal(system.getState().activeTokenId, "hero");
  assert.equal(system.getState().movementRemaining, 20);

  tokens = [];
  system.applyRoomSnapshot(persisted);
  assert.equal(system.getState().activeTokenId, null);
});

test("initiative transitions atomically switch budgets and Previous Turn resets without position undo", () => {
  const order = [
    { tokenId: "hero", name: "Hero", baseSpeed: 30 },
    { tokenId: "goblin", name: "Goblin", baseSpeed: 25 }
  ];
  const room = {
    initiativeState: { ...initiative(), initiativeOrder: order },
    movementState: toRoomMovementFields(confirmPendingMovement(preview(fresh(), 18))).movementState,
    timeState: { worldTime: 0, timeMode: "combat", combatRoundsCompleted: 0 }
  };
  const next = buildInitiativeRoomTransition(room, { type: "next-turn" });
  assert.equal(next.movementState.activeTokenId, "goblin");
  assert.equal(next.movementState.movementRemaining, 25);
  assert.ok(next.roomFields.movementState);
  const previous = buildInitiativeRoomTransition({ ...room, ...next.roomFields }, { type: "previous-turn" });
  assert.equal(previous.movementState.activeTokenId, "hero");
  assert.equal(previous.movementState.movementRemaining, 30);
  assert.equal(previous.movementState.lastConfirmedPosition, null);

  const grappled = buildInitiativeRoomTransition(
    room,
    { type: "next-turn" },
    { getEffectiveBaseSpeed: () => 0 }
  );
  assert.equal(grappled.movementState.activeTokenId, "goblin");
  assert.equal(grappled.movementState.baseSpeed, 0);
  assert.equal(grappled.movementState.movementRemaining, 0);
});

test("ownership rejects other characters/enemies and permits the DM", async () => {
  const hero = { id: "hero", ownerUid: "owner", x: 10, y: 10, movementSpeed: 30 };
  assert.equal(canControlToken(hero, { userUid: "owner" }), true);
  assert.equal(canControlToken(hero, { userUid: "other" }), false);
  assert.equal(canControlToken({ id: "enemy", type: "enemy" }, { userUid: "owner" }), false);
  assert.equal(canControlToken({ id: "enemy" }, { isDm: true }), true);
  assert.equal(canControlToken({ ownerId: "owner" }, { userUid: "owner" }), false);
  assert.equal(canControlToken({ userUid: "owner" }, { userUid: "owner" }), false);
  assert.equal(canControlToken({ controllerUids: ["owner"] }, { userUid: "owner" }), false);
  assert.equal(canControlToken({ linkedCharacter: { ownerUid: "owner" } }, { userUid: "owner" }), false);

  const owner = createMovementSystem({
    initialState: fresh(), getInitiativeState: () => initiative(),
    getTokens: () => [hero], getUserUid: () => "owner"
  });
  owner.previewMove({
    tokenId: "hero", startPosition: { x: 10, y: 10 },
    endPosition: { x: 40, y: 10 }, distanceFeet: 40
  });
  await assert.rejects(owner.confirmMove({ force: true }), /Only the DM/i);
  const stranger = createMovementSystem({
    initialState: fresh(), getInitiativeState: () => initiative(),
    getTokens: () => [hero], getUserUid: () => "stranger"
  });
  assert.throws(() => stranger.previewMove({
    tokenId: "hero", startPosition: { x: 10, y: 10 },
    endPosition: { x: 20, y: 10 }, distanceFeet: 10
  }), /do not control/i);
});

test("exploration stays free while combat tracks only the current controlled token", () => {
  const hero = { id: "hero", ownerUid: "owner" };
  const ally = { id: "ally", ownerUid: "owner" };
  const enemy = { id: "enemy", ownerUid: "enemy-owner", type: "enemy" };
  assert.equal(getTokenMovementMode(hero, { combatActive: false }, {
    userUid: "owner"
  }), "free");
  assert.equal(getTokenMovementMode(hero, initiative(), {
    userUid: "owner"
  }), "tracked");
  assert.equal(getTokenMovementMode(ally, initiative(), {
    userUid: "owner"
  }), "blocked");
  assert.equal(getTokenMovementMode(enemy, initiative(), {
    userUid: "owner"
  }), "blocked");
  assert.equal(getTokenMovementMode(enemy, initiative("enemy"), {
    isDm: true
  }), "tracked");
  assert.equal(getTokenMovementMode(enemy, { combatActive: false }, {
    isDm: true
  }), "free");
});

test("movement distance exactly matches canonical flat and elevation-aware ruler math", () => {
  const flat = measureMovementDistance(
    { x: 0, y: 0 }, { x: 192, y: 0 },
    { pixelsPerSquare: 64, feetPerSquare: 5 }
  );
  assert.equal(flat.feet, 15);
  const elevated = measureMovementDistance(
    { x: 0, y: 0, elevation: 0 }, { x: 192, y: 0, elevation: 20 },
    { pixelsPerSquare: 64, feetPerSquare: 5 }
  );
  assert.equal(elevated.horizontalFeet, 15);
  assert.equal(elevated.verticalFeet, 20);
  assert.equal(elevated.feet, 25);
});

test("confirmed movement distance is derived from positions instead of a client claim", () => {
  const command = {
    startPosition: { x: 10, y: 20, elevation: 0 },
    endPosition: { x: 30, y: 20, elevation: 0 },
    distanceFeet: 0.1,
    measurement: {
      viewportWidth: 640,
      viewportHeight: 480,
      pixelsPerSquare: 64,
      feetPerSquare: 5
    }
  };
  assert.equal(deriveMovementDistance(command), 10);
  const pending = createPendingMovement(fresh(), {
    ...command,
    tokenId: "hero"
  });
  assert.equal(pending.pendingMovement.distanceFeet, 10);
  assert.throws(
    () => deriveMovementDistance({ ...command, measurement: null }),
    /measurement context/i
  );
});

test("player character saves refresh only canonically owned linked tokens", async () => {
  const updates = [];
  const tokens = createTokenSystem({
    autoInit: false,
    db: {},
    collection: (...parts) => parts,
    doc: (...parts) => parts,
    query: (collection) => collection,
    where: () => ({}),
    getDocs: async () => ({
      docs: [
        { id: "mine", ref: "mine", data: () => ({ ownerUid: "owner" }) },
        { id: "legacy-alias", ref: "legacy-alias", data: () => ({ ownerId: "owner" }) }
      ]
    }),
    runTransaction:async(_db,operation)=>operation({get:async reference=>({exists:()=>true,data:()=>reference.includes('characters')?{id:'sheet',roomCode:'ROOM',ownerUid:'owner',revision:4,identity:{name:'Hero',size:'medium'},abilities:{scores:{dex:14}},combat:{currentHp:12,maxHp:20,armorClass:15,baseSpeed:{walk:30}}}:reference.includes('tokens')?(reference.at(-1)==='legacy-alias'?{ownerId:'owner'}:{ownerUid:'owner',sourceType:'character',linkedCharacterId:'sheet'}):{dmUid:'dm',tokenMediumSize:64}}),update:(reference,patch)=>updates.push({reference,patch})}),
    serverTimestamp: () => "server-time",
    getCurrentRoomCode: () => "ROOM",
    getCurrentRoomData: () => ({ tokenMediumSize: 64 }),
    getCurrentIsDM: () => false,
    getCurrentUserUid: () => "owner"
  });
  const result = await tokens.syncLinkedCharacterTokens({
    id: "sheet",
    roomCode: "ROOM",
    ownerUid: "owner",
    revision: 4,
    identity: { name: "Hero", size: "medium" },
    abilities: { scores: { dex: 14 } },
    combat: {
      currentHp: 12,
      maxHp: 20,
      armorClass: 15,
      baseSpeed: { walk: 30 }
    }
  });
  assert.equal(result.updatedCount, 1);
  assert.equal(result.skippedCount, 1);
  assert.equal(updates[0].reference.at(-1), "mine");
  assert.equal(updates[0].patch.linkedCharacterRevision, 4);
  assert.equal(updates[0].patch.ownerUid, "owner");
});

test("full rounds remain exactly six seconds with two and twenty combatants", () => {
  for (const count of [2, 20]) {
    const order = Array.from({ length: count }, (_, index) => ({
      tokenId: `t-${index}`, name: `Token ${index}`,
      totalInitiative: count - index, baseSpeed: 30
    }));
    const started = applyInitiativeCommand({ initiativeOrder: order }, { type: "start-combat" }).state;
    let room = {
      initiativeState: started,
      worldTime: 100,
      timeMode: "combat",
      combatStartedAt: 100,
      combatRoundsCompleted: 0
    };
    for (let index = 0; index < count; index += 1) {
      const transition = buildInitiativeRoomTransition(room, { type: "next-turn" });
      room = { ...room, ...transition.roomFields };
    }
    assert.equal(room.initiativeState.roundNumber, 2);
    assert.equal(room.worldTime, 106);
  }
});

test("integration remains modular and Firestore validates meaningful confirmed writes", () => {
  const root = new URL("../", import.meta.url);
  const app = fs.readFileSync(new URL("app.js", root), "utf8");
  const tokens = fs.readFileSync(new URL("tokens/index.js", root), "utf8");
  const rules = fs.readFileSync(new URL("firestore.rules", root), "utf8");
  const html = fs.readFileSync(new URL("index.html", root), "utf8");
  assert.match(app, /createMovementSystem/);
  assert.match(app, /transaction\.update\(tokenRef[\s\S]*transaction\.update\(roomRef/);
  assert.match(tokens, /measureMovementDistance/);
  assert.match(rules, /tokenMovementFieldsOnly/);
  assert.match(rules, /ownsRoomToken/);
  assert.match(rules, /trackedTokenMoveIsConfirmed/);
  assert.match(rules, /validLinkedCharacterTokenSync/);
  assert.match(rules, /linkedCharacterRevision/);
  assert.match(rules, /movementRemaining[\s\S]*< previous\.get\('movementRemaining'/);
  assert.match(html, /data-movement-action="confirm"/);
});

test('monster stat-block links and transformed forms never normalize into character sheet links',()=>{
 assert.equal(getTokenCharacterLink({linkedMonsterId:'wolf',linkedMonster:{id:'wolf'},sheetId:'wolf'}),null);
 assert.equal(getTokenCharacterLink({linkedCharacterId:null,linkedCharacter:{id:'original'},linkedMonsterId:'form-wolf',sheetId:'form-wolf',spellForm:{id:'form-wolf'}}),null);
 assert.equal(getTokenCharacterLink({sheetId:'hero'}),'hero');
});

test('live speed changes preserve spent movement and recalculate Dash and alternate modes',async()=>{
 const {applyMovementDash,applyMovementMode,readMovementModeSpeed}=await import('../combat/movementSystem.js');
 const moved=confirmPendingMovement(preview(fresh(30),15));const slow=synchronizeMovementState(moved,initiative(),{activeToken:{id:'hero'},baseSpeed:20,recalculateSpeed:true});assert.equal(slow.movementSpent,15);assert.equal(slow.movementRemaining,5);assert.equal(slow.baseSpeed,20);
 const dashed=applyMovementDash(slow);assert.equal(dashed.baseSpeed,40);assert.equal(dashed.movementRemaining,25);
 const stopped=synchronizeMovementState(dashed,initiative(),{activeToken:{id:'hero'},baseSpeed:0,recalculateSpeed:true});assert.equal(stopped.movementRemaining,0);assert.equal(stopped.movementSpent,15);
 const restored=synchronizeMovementState(stopped,initiative(),{activeToken:{id:'hero'},baseSpeed:30,recalculateSpeed:true});assert.equal(restored.baseSpeed,60);assert.equal(restored.movementRemaining,45);
 const flying=applyMovementMode(restored,{mode:'fly',speed:50});assert.equal(flying.baseSpeed,100);assert.equal(flying.movementSpent,15);assert.equal(readMovementModeSpeed({movementSpeeds:{walk:30,fly:60}},'fly'),60);
});

test('prone crawling spends movement cost without changing normal speed, prior distance or Dash budget',async()=>{
 const {getMovementCostRules}=await import('../combat/movementCostRules.js'),{defaultEffectRegistry}=await import('../effects/effectRegistry.js'),{applyMovementDash,applyStandingMovement}=await import('../combat/movementSystem.js');const rules=getMovementCostRules({effects:[defaultEffectRegistry.get('prone')]});assert.equal(rules.costMultiplier,2);
 let state=confirmPendingMovement(preview(fresh(),10));const pending=createPendingMovement(state,{tokenId:'hero',startPosition:state.lastConfirmedPosition,endPosition:{x:30,y:10},distanceFeet:5,...rules});assert.equal(pending.pendingMovement.distanceFeet,5);assert.equal(pending.pendingMovement.costFeet,10);assert.equal(pending.pendingMovement.afterMove,10);state=confirmPendingMovement(pending);assert.equal(state.movementSpent,20);assert.equal(state.movementRemaining,10);assert.equal(state.baseSpeed,30);assert.throws(()=>applyStandingMovement(state),/15 feet/);state=applyMovementDash(state);state=applyStandingMovement(state);assert.equal(state.movementRemaining,25);assert.equal(state.movementSpent,35);assert.equal(state.baseSpeed,60);assert.equal(state.pendingMovement,null);
 assert.equal(applyStandingMovement(fresh(35)).movementSpent,17);assert.throws(()=>applyStandingMovement(fresh(0)),/speed is zero/);assert.equal(toRoomMovementFields(state).movementState.costMultiplier,undefined);assert.equal(getMovementCostRules({effects:[defaultEffectRegistry.get('prone')],mode:'fly'}).requiresFlightDecision,true);
});

test('standing requests preserve movement history, reject stale context and remain bounded and idempotent',async()=>{
 const {getStandingAvailability,createStandingRequest,queueStandingRequest,standingContextChanged}=await import('../combat/standingRequests.js');const token={id:'hero',linkedCharacterId:'character',movementSpeed:30,x:10,y:10,conditions:['prone']},room={initiativeState:initiative(),movementState:{...fresh(),movementSpent:10,movementRemaining:20},spellTurns:{combatSerial:1}},actor={combat:{}};
 const available=getStandingAvailability({actor,token,room});assert.equal(available.available,true);assert.equal(available.cost,15);assert.equal(available.movement.movementSpent,25);assert.equal(available.movement.movementRemaining,5);
 const request=createStandingRequest({id:'standing',token,room,userUid:'owner'});assert.equal(standingContextChanged(request,token,room),false);assert.equal(standingContextChanged(request,token,{...room,spellTurns:{combatSerial:2}}),true);assert.equal(standingContextChanged(request,{...token,linkedCharacterId:'other'},room),true);assert.equal(queueStandingRequest(actor,request).id,'standing');assert.equal(queueStandingRequest(actor,{...request,id:'duplicate'}).id,'standing');assert.equal(actor.combat.standRequests.length,1);
 assert.equal(getStandingAvailability({actor:{conditions:['grappled']},token,room}).available,false);assert.equal(getStandingAvailability({token,room:{...room,movementState:{...fresh(),movementSpent:20,movementRemaining:10}}}).available,false);assert.equal(getStandingAvailability({token,room:{}}).cost,null);
});


test('spell caster lookup chooses a controlled alias and never derives authority from copied actor ownership',async()=>{
 const tokens=createTokenSystem({autoInit:false,db:{},collection:(_db,...parts)=>parts,doc:(_db,...parts)=>parts,getDocs:async()=>({docs:[
  {id:'other',data:()=>({ownerUid:'dm',linkedCharacterId:'hero',type:'player',mapMode:'single'})},
  {id:'copied-owner',data:()=>({linkedCharacterId:'hero',linkedCharacter:{id:'hero',ownerUid:'player'},type:'player',mapMode:'single'})},
  {id:'mine',data:()=>({ownerUid:'player',linkedCharacterId:'hero',type:'player',mapMode:'single'})}
 ]}),getCurrentRoomCode:()=> 'ROOM',getCurrentRoomData:()=>({}),buildMapFromRoomFields:()=>({url:'https://example.test/map.svg'}),getCurrentIsDM:()=>false,getCurrentUserUid:()=> 'player'});
 assert.equal((await tokens.loadCharacterLinkedToken('hero',{requireControl:true})).id,'mine');
 assert.equal(canControlToken(tokens.getRoomTokens().find(token=>token.id==='copied-owner'),{userUid:'player'}),false);
 assert.equal(tokens.getCharacterLinkedToken('hero').id,'other');
});


test('a delayed caster lookup cannot replace the next room token cache',async()=>{
 let room='FIRST';const tokens=createTokenSystem({autoInit:false,db:{},collection:(_db,...parts)=>parts,getDocs:async()=>{room='SECOND';return {docs:[{id:'old',data:()=>({ownerUid:'player',linkedCharacterId:'hero',type:'player',mapMode:'single'})}]};},getCurrentRoomCode:()=>room,getCurrentUserUid:()=> 'player',getCurrentIsDM:()=>false,getCurrentRoomData:()=>({}),buildMapFromRoomFields:()=>({url:'https://example.test/map.svg'})});
 await assert.rejects(tokens.loadCharacterLinkedToken('hero',{requireControl:true}),/room or account changed/);assert.deepEqual(tokens.getRoomTokens(),[]);
});


test('a player with only another account’s mapped token receives actionable casting guidance',async()=>{
 const tokens=createTokenSystem({autoInit:false,db:{},collection:(_db,...parts)=>parts,getDocs:async()=>({docs:[{id:'other',data:()=>({ownerUid:'dm',linkedCharacterId:'hero',type:'player',mapMode:'single'})}]}),getCurrentRoomCode:()=> 'ROOM',getCurrentUserUid:()=> 'player',getCurrentIsDM:()=>false,getCurrentRoomData:()=>({}),buildMapFromRoomFields:()=>({url:'https://example.test/map.svg'})});await assert.rejects(tokens.loadCharacterLinkedToken('hero',{requireControl:true}),/Ask the DM to grant token control/);assert.equal(tokens.getCharacterLinkedToken('hero').id,'other');
});
