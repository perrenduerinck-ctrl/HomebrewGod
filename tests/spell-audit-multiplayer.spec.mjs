import { test, expect } from "@playwright/test";
const firebase = "https://www.gstatic.com/firebasejs/10.12.5/";
async function signIn(page, name) {
  await page.goto("?firebaseEmulator=1&smokeTest=1");
  await expect(page.locator("#homebrewGodSmokeResult")).toContainText("SMOKE TEST PASS", { timeout: 60000 });
  await page.locator("#guestNameInput").fill(name);
  await page.locator("#guestButton").click();
  await expect(page.locator("#lobbyScreen")).toBeVisible();
  return page.evaluate(async (base) => (await import(base + "firebase-auth.js")).getAuth().currentUser.uid, firebase);
}
async function record(page, path, value) {
  return page.evaluate(async ({ base, path, value }) => {
    const { getFirestore, doc, setDoc, getDoc } = await import(base + "firebase-firestore.js");
    const ref = doc(getFirestore(), ...path);
    if (value) await setDoc(ref, value);
    return (await getDoc(ref)).data();
  }, { base: firebase, path, value });
}
test("player and DM confirm real spells, synchronize resources and concentration, and retain them after refresh", async ({ browser }) => {
  test.setTimeout(120000);
  const dmContext = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  const playerContext = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  const dm = await dmContext.newPage(); const player = await playerContext.newPage();
  try {
    for (const page of [dm, player]) {
      page.setDefaultTimeout(15000);
      await page.route("https://example.test/spell-map.svg", (route) => route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"><rect width="1600" height="1000" fill="#334455"/></svg>' }));
    }
    const [dmUid, playerUid] = await Promise.all([signIn(dm, "Spell DM"), signIn(player, "Spell Player")]);
    await dm.locator("#roomNameInput").fill("Spell regression");
    await dm.locator("#createRoomButton").click();
    await expect(dm.locator("#roomCodeText")).toHaveText(/^[A-Z0-9]+-[A-Z0-9]+$/);
    const roomCode = (await dm.locator("#roomCodeText").textContent()).trim();
    await player.locator("#joinRoomCodeInput").fill(roomCode);
    await player.locator("#joinRoomButton").click();
    await expect(player.locator("#roomDashboardScreen")).toBeVisible();
    const room = ["rooms", roomCode];
    await dm.evaluate(async ({ base, room }) => {
      const { getFirestore, doc, updateDoc } = await import(base + "firebase-firestore.js");
      await updateDoc(doc(getFirestore(), ...room), { currentMap: { id: "spell-map", name: "Spell map", url: "https://example.test/spell-map.svg" } });
    }, { base: firebase, room });
    const hero = { roomCode, ownerUid: playerUid, revision: 1, schemaVersion: 13, identity: { name: "Spell Hero" }, combat: { maxHp: 20, currentHp: 20 }, magic: { knownSpellIds: ["blur"], classSources: { wizard: { classId: "wizard", className: "Wizard", spellbookSpellIds: ["blur"] }, sorcerer: { classId: "sorcerer", className: "Sorcerer", knownSpellIds: ["blur"] } }, slots: { 2: 1 } } };
    await record(player, [...room, "characters", "hero"], hero);
    await record(dm, [...room, "monsters", "mage"], { roomCode, ownerUid: dmUid, revision: 1, name: "Spell Mage", spellcasting: { enabled: true, slotPools: { 1: { maximum: 1, used: 0 }, 2: { maximum: 2, used: 1 }, 3: { maximum: 1, used: 0 } }, spells: [{ id: "mirror-entry", source: "library", sourceId: "mirror-image", name: "Mirror Image", level: 2, castingTime: "1 action", range: "Self", usage: "slot" }, { id: "shield-entry", source: "library", sourceId: "shield", name: "Shield", level: 1, castingTime: "1 reaction", range: "Self", usage: "slot" }, { id: "blur-entry", source: "library", sourceId: "blur", name: "Blur", level: 2, castingTime: "1 action", range: "Self", usage: "daily", uses: 1 }] } });
    for (const [id, linked, uid, type, x] of [["hero-token", { linkedCharacterId: "hero" }, playerUid, "player", 25], ["mage-token", { linkedMonsterId: "mage" }, dmUid, "enemy", 70]]) {
      await record(dm, [...room, "tokens", id], { id, name: id, ownerUid: uid, ...linked, type, sourceType: type === "player" ? "character" : "monster", visibility: "shared", mapMode: "single", x, y: 50, currentHp: 20, maxHp: 20, movementSpeed: 30 });
    }
    for (const page of [dm, player]) await page.evaluate(() => window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen("battle"));
    await player.locator('.hg-token[data-token-id="hero-token"]').click();
    await player.locator("#combatActionBar").getByRole("tab", { name: /^Spells/ }).click();
    await player.locator('#combatActionBar [data-action-list]').getByRole("button", { name: /Blur/ }).click();
    await expect(player.locator("#confirmSpellCastButton")).toBeEnabled();
    await expect(player.locator("#spellCastingSlotSelect option:disabled")).toContainText("Wizard");
    await player.locator("#confirmSpellCastButton").click();
    await expect(player.locator("#confirmSpellCastButton")).toHaveText("Cast Confirmed");
    await expect.poll(() => record(dm, [...room, "characters", "hero"])).toMatchObject({ magic: { slotUsage: { normal: { 2: 1 } } }, combat: { concentration: { spellId: "blur" } } });
    await dm.locator('.hg-token[data-token-id="mage-token"]').click();
    await dm.locator("#combatActionBar").getByRole("tab", { name: /^Spells/ }).click();
    await dm.locator('#combatActionBar [data-action-list]').getByRole("button", { name: /Blur/ }).click();
    await expect(dm.locator("#confirmSpellCastButton")).toBeEnabled();
    await dm.locator("#confirmSpellCastButton").click();
    await expect(dm.locator("#confirmSpellCastButton")).toHaveText("Cast Confirmed");
    await expect.poll(() => record(player, [...room, "monsters", "mage"])).toMatchObject({ spellcasting: { concentration: { spellId: "blur" }, spells: expect.arrayContaining([expect.objectContaining({ id: "blur-entry", usesUsed: 1 })]) } });
    await dm.locator("#cancelSpellCastButton").click();
    const originalConcentration = (await record(dm, [...room, "monsters", "mage"])).spellcasting.concentration;
    const editMage = async (hp, hidden) => {
      await dm.locator('.hg-token[data-token-id="mage-token"]').click({ button: "right" });
      await dm.getByRole("menuitem", { name: "Edit Token", exact: true }).click();
      await dm.getByRole('spinbutton', { name: 'Current HP', exact: true }).fill(String(hp));
      await dm.getByRole('checkbox', { name: 'DM-only hidden token', exact: true }).setChecked(hidden);
      await dm.getByRole("button", { name: "Save Token", exact: true }).click();
      await expect(dm.getByRole("button", { name: "Save Token", exact: true })).not.toBeVisible();
      await expect.poll(async () => (await record(dm, [...room, hidden ? "dmTokens" : "tokens", "mage-token"]))?.currentHp).toBe(hp);
    };
    await editMage(19, false);
    await expect.poll(() => record(player, [...room, "monsters", "mage"])).toMatchObject({ spellcasting: { pendingConcentrationCheck: { dc: 10 } } });
    await editMage(18, true);
    await expect(player.locator('.hg-token[data-token-id="mage-token"]')).toHaveCount(0);
    await editMage(17, false);
    await expect(player.locator('.hg-token[data-token-id="mage-token"]')).toBeVisible();
    await expect.poll(async () => (await record(player, [...room, "monsters", "mage"])).spellcasting.pendingConcentrationChecks.length).toBe(3);
    await dm.locator('.hg-token[data-token-id="mage-token"]').click({ button: "right" });
    dm.once("dialog", (dialog) => dialog.accept("5"));
    await dm.getByRole("menuitem", { name: "Adjust HP", exact: true }).click();
    await expect.poll(() => record(player, [...room, "monsters", "mage"])).toMatchObject({ spellcasting: { pendingConcentrationCheck: { dc: 10 } } });
    await dm.locator('.hg-token[data-token-id="mage-token"]').click({ button: "right" });
    dm.once("dialog", (dialog) => dialog.accept("9"));
    await dm.getByRole("menuitem", { name: "Resolve Concentration Save", exact: true }).click();
    await expect.poll(() => record(player, [...room, "monsters", "mage"])).toMatchObject({ spellcasting: { concentration: null, pendingConcentrationCheck: null } });
    await dm.evaluate(async ({ base, room, concentration }) => {
      const { getFirestore, doc, getDoc, updateDoc, serverTimestamp } = await import(base + "firebase-firestore.js");
      const ref = doc(getFirestore(), ...room, "monsters", "mage");
      const current = (await getDoc(ref)).data();
      await updateDoc(ref, { revision: current.revision + 1, "spellcasting.concentration": concentration, updatedAt: serverTimestamp(), updatedAtMillis: Date.now() });
    }, { base: firebase, room, concentration: originalConcentration });
    await editMage(0, true);
    await expect.poll(() => record(player, [...room, "monsters", "mage"])).toMatchObject({ spellcasting: { concentration: null, pendingConcentrationCheck: null, pendingConcentrationChecks: [] } });
    await editMage(20, false);
    const beforeRest = (await record(dm, room)).worldTime || 0;
    await dm.locator('[data-time-rest="short"]').first().evaluate((button) => button.click());
    await expect.poll(async () => (await record(dm, room)).worldTime || 0).toBeGreaterThanOrEqual(beforeRest + 3600);
    expect((await record(player, [...room, "monsters", "mage"])).spellcasting.spells.find((entry) => entry.id === "blur-entry").usesUsed).toBe(1);
    await dm.locator('[data-time-rest="long"]').first().evaluate((button) => button.click());
    await expect.poll(() => record(player, [...room, "monsters", "mage"])).toMatchObject({ spellcasting: { slotPools: { 2: { used: 0 } }, spells: expect.arrayContaining([expect.objectContaining({ id: "blur-entry", usesUsed: 0 })]) } });
    await Promise.all([dm.reload(), player.reload()]);
    await expect.poll(() => record(player, [...room, "characters", "hero"])).toMatchObject({ magic: { slotUsage: { normal: { 2: 1 } } }, combat: { concentration: { spellId: "blur" } } });
    await expect.poll(() => record(dm, [...room, "monsters", "mage"])).toMatchObject({ spellcasting: { concentration: null, slotPools: { 2: { used: 0 } }, spells: expect.arrayContaining([expect.objectContaining({ id: "blur-entry", usesUsed: 0 })]) } });

    for (const page of [dm, player]) await page.evaluate(() => window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen("battle"));
    const editHero = async (hp, hidden = false) => {
      await dm.locator('.hg-token[data-token-id="hero-token"]').click({ button: "right" });
      await dm.getByRole("menuitem", { name: "Edit Token", exact: true }).click();
      await dm.getByRole("spinbutton", { name: "Current HP", exact: true }).fill(String(hp));
      await dm.getByRole("checkbox", { name: "DM-only hidden token", exact: true }).setChecked(hidden);
      await dm.getByRole("button", { name: "Save Token", exact: true }).click();
      await expect.poll(async () => (await record(player, [...room, "characters", "hero"])).combat.currentHp).toBe(hp);
      await expect.poll(async () => (await record(dm, [...room, hidden ? "dmTokens" : "tokens", "hero-token"]))?.currentHp).toBe(hp);
    };
    await editHero(19);
    await expect.poll(() => record(player, [...room, "characters", "hero"])).toMatchObject({ combat: { concentration: { spellId: "blur" }, pendingConcentrationCheck: { dc: 10 } } });
    await editHero(18, true);
    await expect(player.locator('.hg-token[data-token-id="hero-token"]')).toHaveCount(0);
    await expect.poll(async () => (await record(player, [...room, "characters", "hero"])).combat.pendingConcentrationChecks.length).toBe(2);
    await editHero(0, false);
    await expect.poll(() => record(player, [...room, "characters", "hero"])).toMatchObject({ combat: { concentration: null, pendingConcentrationChecks: [] } });
    await editHero(20);
    await expect(player.locator('.hg-token[data-token-id="hero-token"]')).toBeVisible();

    // A real monster upcast must offer and charge the chosen shared pool.
    await dm.locator('.hg-token[data-token-id="mage-token"]').click();
    await dm.locator("#combatActionBar").getByRole("tab", { name: /^Spells/ }).click();
    await dm.locator('#combatActionBar [data-action-list]').getByRole("button", { name: /^Mirror Image/ }).click();
    await dm.locator("#spellCastingSlotSelect").selectOption({ label: "Level 3 shared slot (1 remaining)" });
    await dm.locator("#confirmSpellCastButton").click();
    await expect(dm.locator("#confirmSpellCastButton")).toHaveText("Cast Confirmed");
    await expect.poll(() => record(player, [...room, "monsters", "mage"])).toMatchObject({ spellcasting: { slotPools: { 2: { used: 0 }, 3: { used: 1 } } } });
    await dm.locator("#cancelSpellCastButton").click();

    // An entry that keeps its ID but changes resource type cannot confirm stale targeting.
    await dm.locator('#combatActionBar [data-action-list]').getByRole("button", { name: /^Mirror Image/ }).click();
    await dm.locator("#spellCastingSlotSelect").selectOption({ label: "Level 2 shared slot (2 remaining)" });
    await expect(dm.locator("#confirmSpellCastButton")).toBeEnabled();
    const changedMageRevision = await dm.evaluate(async ({ base, room }) => {
      const { getFirestore, doc, getDoc, updateDoc } = await import(base + "firebase-firestore.js");
      const ref = doc(getFirestore(), ...room, "monsters", "mage");
      const current = (await getDoc(ref)).data();
      await updateDoc(ref, { revision: current.revision + 1, "spellcasting.spells": current.spellcasting.spells.map((entry) => entry.id === "mirror-entry" ? { ...entry, usage: "atWill" } : entry) });
      return current.revision + 1;
    }, { base: firebase, room });
    await dm.locator("#confirmSpellCastButton").click();
    await expect(dm.locator("#spellCastingResolution")).toContainText("reference changed");
    expect((await record(player, [...room, "monsters", "mage"])).revision).toBe(changedMageRevision);
    expect((await record(player, [...room, "monsters", "mage"])).spellcasting.slotPools[2].used).toBe(0);
    await dm.locator("#cancelSpellCastButton").click();

    // Start a real one-minute cast, persist it across refresh, then complete ten distinct turns.
    await player.evaluate(async ({ base, room }) => {
      const { getFirestore, doc, getDoc, updateDoc } = await import(base + "firebase-firestore.js");
      const ref = doc(getFirestore(), ...room, "characters", "hero");
      const current = (await getDoc(ref)).data();
      await updateDoc(ref, { revision: current.revision + 1, "magic.slots.1": 1, "magic.customSpells": [{ id: "long-spell", name: "Long Ward", level: 1, range: "Self", castingTime: "1 minute", known: true, manualOverride: true }, { id: "ritual-spell", name: "Ritual Ward", level: 1, range: "Self", castingTime: "1 action", ritual: true, known: true, manualOverride: true }], "magic.classSources.wizard.spellbookSpellIds": ["blur", "ritual-spell"] });
    }, { base: firebase, room });
    // Complete exploration casting only after the persisted campaign clock advances.
    await player.locator('.hg-token[data-token-id="hero-token"]').click();
    await player.locator("#combatActionBar").getByRole("tab", { name: /^Spells/ }).click();
    await player.locator('#combatActionBar [data-action-list]').getByRole("button", { name: /Long Ward/ }).click();
    await player.getByRole("button", { name: "Begin Casting", exact: true }).click();
    await expect.poll(() => record(dm, [...room, "characters", "hero"])).toMatchObject({ combat: { longCasting: { mode: "elapsed", requiredSeconds: 60 } } });
    await expect(player.locator('[data-long-casting-command="continue"]')).toBeDisabled();
    const elapsedAttempt = (await record(dm, [...room, "characters", "hero"])).combat.longCasting;
    await dm.evaluate(async ({ base, room, worldTime }) => {
      const { getFirestore, doc, updateDoc } = await import(base + "firebase-firestore.js");
      await updateDoc(doc(getFirestore(), ...room), { worldTime });
    }, { base: firebase, room, worldTime: elapsedAttempt.startedWorldTime + 60 });
    await expect(player.locator('[data-long-casting-command="continue"]')).toBeEnabled();
    await player.locator('[data-long-casting-command="continue"]').click();
    await player.locator("#confirmSpellCastButton").click();
    await expect(player.locator("#confirmSpellCastButton")).toHaveText("Cast Confirmed");
    await expect.poll(() => record(dm, [...room, "characters", "hero"])).toMatchObject({ magic: { slotUsage: { normal: { 1: 1 } } }, combat: { longCasting: { status: "completed" } } });
    await player.locator("#cancelSpellCastButton").click();
    await player.evaluate(async ({ base, room }) => {
      const { getFirestore, doc, getDoc, updateDoc } = await import(base + "firebase-firestore.js");
      const ref = doc(getFirestore(), ...room, "characters", "hero");
      const current = (await getDoc(ref)).data();
      await updateDoc(ref, { revision: current.revision + 1, "magic.slotUsage.normal.1": 0 });
    }, { base: firebase, room });
    const ritualResource = player.locator('[data-long-casting-resource="ritual-spell"]');
    await expect(ritualResource).toBeVisible();
    const ritualValue = await ritualResource.locator("option").filter({ hasText: /Ritual/i }).first().getAttribute("value");
    await ritualResource.selectOption(ritualValue);
    await player.locator('#combatActionBar [data-action-list]').getByRole("button", { name: /^Ritual Ward/ }).click();
    await player.getByRole("button", { name: "Begin Casting", exact: true }).click();
    await expect.poll(() => record(dm, [...room, "characters", "hero"])).toMatchObject({ combat: { longCasting: { requiredSeconds: 606, status: "casting" } } });
    let ritualAttempt = (await record(dm, [...room, "characters", "hero"])).combat.longCasting;
    expect(ritualAttempt.requiredSeconds).toBe(606);
    // The real map Effects path ends a player's casting concentration atomically.
    await dm.locator('.hg-token[data-token-id="hero-token"]').click({ button: "right" });
    await dm.getByRole("menuitem", { name: "Apply / Remove Condition", exact: true }).click();
    await dm.locator('[data-effect-field="definitionId"]').selectOption("stunned");
    await dm.locator('[data-effect-field="targetTokenId"]').selectOption("hero-token");
    await dm.getByRole("button", { name: "Apply Effect", exact: true }).click();
    await expect.poll(() => record(player, [...room, "characters", "hero"])).toMatchObject({ combat: { concentration: null } });
    await expect.poll(async () => Object.values((await record(dm, [...room, "tokens", "hero-token"])).effectConditions || {})).toContain("stunned");
    await dm.locator(".hg-gameplay-effect-card").filter({ hasText: "Stunned" }).getByRole("button", { name: "Remove", exact: true }).click();
    await expect.poll(async () => Object.values((await record(dm, [...room, "tokens", "hero-token"])).effectConditions || {})).toHaveLength(0);
    await dm.keyboard.press("Escape");
    await player.locator('[data-long-casting-command="cancel"]').click();
    await expect.poll(() => record(dm, [...room, "characters", "hero"])).toMatchObject({ combat: { longCasting: { status: "cancelled" } } });
    await ritualResource.selectOption(ritualValue);
    await player.locator('#combatActionBar [data-action-list]').getByRole("button", { name: /^Ritual Ward/ }).click();
    await player.getByRole("button", { name: "Begin Casting", exact: true }).click();
    await expect.poll(() => record(dm, [...room, "characters", "hero"])).toMatchObject({ combat: { longCasting: { status: "casting", requiredSeconds: 606 } } });
    ritualAttempt = (await record(dm, [...room, "characters", "hero"])).combat.longCasting;

    await dm.evaluate(async ({ base, room, worldTime }) => {
      const { getFirestore, doc, updateDoc } = await import(base + "firebase-firestore.js");
      await updateDoc(doc(getFirestore(), ...room), { worldTime });
    }, { base: firebase, room, worldTime: ritualAttempt.startedWorldTime + ritualAttempt.requiredSeconds });
    await expect(player.locator('[data-long-casting-command="continue"]')).toBeEnabled();
    await player.locator('[data-long-casting-command="continue"]').click();
    await player.locator("#confirmSpellCastButton").click();
    await expect(player.locator("#confirmSpellCastButton")).toHaveText("Cast Confirmed");
    expect((await record(dm, [...room, "characters", "hero"])).magic.slotUsage.normal[1]).toBe(0);
    await player.locator("#cancelSpellCastButton").click();
    const setRound = (round) => dm.evaluate(async ({ base, room, round }) => {
      const { getFirestore, doc, updateDoc } = await import(base + "firebase-firestore.js");
      await updateDoc(doc(getFirestore(), ...room), { initiativeState: { combatActive: true, roundNumber: round, turnCounter: round - 1, currentCombatantId: "hero-token", initiativeOrder: [{ tokenId: "hero-token", initiative: 18 }, { tokenId: "mage-token", initiative: 10 }] } });
    }, { base: firebase, room, round });
    await setRound(1);
    // Off-turn monster defenses now use an actual saved incoming hit. The
    // bar must open that reaction, rather than independently spending Shield.
    await dm.evaluate(async({base,room})=>{
      const {getFirestore,doc,getDoc,updateDoc,runTransaction,serverTimestamp}=await import(base+'firebase-firestore.js'),{getAuth}=await import(base+'firebase-auth.js'),map=JSON.parse(document.querySelector('script[type="importmap"]').textContent).imports,imp=p=>import(new URL(map[p]||p,location.href)),{createWeaponAttackRequest}=await imp('./combat/weaponAttackRequests.js'),{queueSpellOutcome}=await imp('./spells/spellOutcomes.js'),{recordAttackRoll}=await imp('./combat/attackRollPersistence.js'),{runActorTransaction}=await imp('./combat/actorTransaction.js'),db=getFirestore(),roomCode=room[1];
      const targetRef=doc(db,...room,'tokens','mage-token');await updateDoc(targetRef,{armorClass:15});const sourceRef=doc(db,...room,'characters','hero'),deps={db,doc,runTransaction,roomCode,userUid:getAuth().currentUser.uid,sourceKind:'characters',sourceActorId:'hero'};await runActorTransaction(deps,async(tx,capture)=>{const snap=await tx.get(sourceRef);capture(snap);const hero=snap.data(),caster={...(await tx.get(doc(db,...room,'tokens','hero-token'))).data(),id:'hero-token'},target={...(await tx.get(targetRef)).data(),id:'mage-token'},request=createWeaponAttackRequest({id:'off-turn-defense-hit',action:{id:'test-sword',kind:'weapon',name:'Incoming sword',raw:{attackBonus:7}},casterToken:caster,targetIds:[target.id],tokens:[target],mapId:'spell-map'});queueSpellOutcome(hero,request);tx.update(sourceRef,{combat:hero.combat,revision:hero.revision+1,updatedAt:serverTimestamp(),updatedAtMillis:Date.now()});});await recordAttackRoll({...deps,serverTimestamp,requestId:'off-turn-defense-hit',unitId:'mage-token',random:()=>.5});
    },{base:firebase,room});
    await expect(dm.locator('[data-reaction-window]')).toBeVisible();
    await dm.locator('.hg-token[data-token-id="mage-token"]').click();
    await dm.locator('#combatActionBar').getByRole('tab',{name:/^Spells/}).click();
    await dm.locator('#combatActionBar [data-action-list]').getByRole('button',{name:/^Shield/}).click();
    await dm.locator('[data-reaction-window] [data-reaction-action="defense"]').click();
    await expect(dm.locator('[data-reaction-window]')).toHaveCount(0);
    await expect.poll(()=>record(player,[...room,'monsters','mage'])).toMatchObject({spellcasting:{slotPools:{1:{used:1}},spellTurnState:{turnKey:'1:0:hero-token',spellCastCount:1}}});
    await dm.locator('[data-spell-outcome-dismiss]').click();
    if(await dm.locator('#cancelSpellCastButton').isVisible())await dm.locator('#cancelSpellCastButton').click();

    await player.evaluate(() => window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen("battle"));
    await player.locator('.hg-token[data-token-id="hero-token"]').click();
    await player.locator("#combatActionBar").getByRole("tab", { name: /^Spells/ }).click();
    await player.locator('#combatActionBar [data-action-list]').getByRole("button", { name: /Long Ward/ }).click();
    await player.getByRole("button", { name: "Begin Casting", exact: true }).click();
    await expect.poll(() => record(dm, [...room, "characters", "hero"])).toMatchObject({ combat: { longCasting: { completedRounds: 1, status: "casting" } } });
    expect((await record(dm, [...room, "characters", "hero"])).magic.slotUsage?.normal?.[1] || 0).toBe(0);
    await player.reload();
    await player.evaluate(() => window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen("battle"));
    await player.locator('.hg-token[data-token-id="hero-token"]').click();
    await expect(player.locator('[data-long-casting-panel]')).toContainText("1/10 rounds");
    for (let round = 2; round <= 10; round += 1) {
      await setRound(round);
      const next = player.locator('[data-long-casting-command="continue"]');
      await expect(next).toBeEnabled();
      await next.click();
      await expect.poll(() => record(dm, [...room, "characters", "hero"])).toMatchObject({ combat: { longCasting: { completedRounds: round } } });
    }
    await expect(player.locator("#confirmSpellCastButton")).toBeEnabled();
    expect((await record(dm, [...room, "characters", "hero"])).magic.slotUsage?.normal?.[1] || 0).toBe(0);
    await player.locator("#confirmSpellCastButton").click();
    await expect(player.locator("#confirmSpellCastButton")).toHaveText("Cast Confirmed");
    await expect.poll(() => record(dm, [...room, "characters", "hero"])).toMatchObject({ magic: { slotUsage: { normal: { 1: 1 } } }, combat: { longCasting: { status: "completed" }, concentration: null } });

    await player.locator("#cancelSpellCastButton").click();
    await player.evaluate(async ({ base, room }) => {
      const { getFirestore, doc, getDoc, updateDoc } = await import(base + "firebase-firestore.js");
      const ref = doc(getFirestore(), ...room, "characters", "hero");
      const current = (await getDoc(ref)).data();
      await updateDoc(ref, { revision: current.revision + 1, "magic.knownSpellIds": ["blur", "fire-bolt"] });
    }, { base: firebase, room });
    await setRound(11);
    const beforeInvalidTargets = await record(player, [...room, "combatTurns", "hero-token"]);
    await player.locator("#combatActionBar").getByRole("tab", { name: /^Spells/ }).click();
    const fireBolt = player.locator('#combatActionBar [data-action-list]').getByRole("button", { name: /^Fire Bolt/ });
    const target = player.locator('.hg-token[data-token-id="mage-token"]');
    const lockTarget = async () => { const rect = await target.boundingBox(); if (rect) await player.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2); };
    const moveMage = (patch) => dm.evaluate(async ({ base, room, patch }) => {
      const { getFirestore, doc, updateDoc } = await import(base + "firebase-firestore.js");
      await updateDoc(doc(getFirestore(), ...room, "tokens", "mage-token"), patch);
    }, { base: firebase, room, patch });
    await expect(fireBolt).toBeEnabled(); await fireBolt.click(); await lockTarget();
    await expect(player.locator("#confirmSpellCastButton")).toBeEnabled();
    const setHeroConditions = (conditions) => dm.evaluate(async ({ base, room, conditions }) => {
      const { getFirestore, doc, getDoc, updateDoc } = await import(base + "firebase-firestore.js");
      const ref = doc(getFirestore(), ...room, "characters", "hero");
      const current = (await getDoc(ref)).data();
      await updateDoc(ref, { revision: current.revision + 1, "combat.conditions": conditions });
    }, { base: firebase, room, conditions });
    await setHeroConditions(["Stunned"]);
    await player.locator("#confirmSpellCastButton").click();
    await expect(player.locator("#spellCastingResolution")).toContainText("incapacitated");
    expect((await record(player, [...room, "combatTurns", "hero-token"])).revision).toBe(beforeInvalidTargets.revision);
    await player.locator("#cancelSpellCastButton").click();
    await expect(fireBolt).toBeDisabled();
    await setHeroConditions([]);
    await expect(fireBolt).toBeEnabled(); await fireBolt.click(); await lockTarget();
    await moveMage({ x: 90 });
    await expect.poll(() => target.evaluateAll((elements) => elements.length === 0 || elements.some((element) => /left:\s*calc\(90%/.test(element.getAttribute("style") || "")))).toBe(true);
    if (await player.locator("#confirmSpellCastButton").isEnabled()) await player.locator("#confirmSpellCastButton").click();
    await expect(player.locator("#confirmSpellCastButton")).toBeDisabled();
    expect((await record(player, [...room, "combatTurns", "hero-token"])).revision).toBe(beforeInvalidTargets.revision);
    await player.locator("#cancelSpellCastButton").click();
    await moveMage({ x: 70, elevation: 200, elevationFeet: 200 });
    await expect.poll(async () => (await target.getAttribute("data-token-elevation"))).toBe("200");
    await fireBolt.click(); await lockTarget();
    await expect(player.locator("#confirmSpellCastButton")).toBeDisabled();
    await player.locator("#cancelSpellCastButton").click();
    await moveMage({ elevation: 0, elevationFeet: 0 });
    await expect(target).toHaveAttribute("data-token-elevation", "0");
    await fireBolt.click(); await lockTarget();
    await expect(player.locator("#confirmSpellCastButton")).toBeEnabled();
    await dm.evaluate(async ({ base, room }) => {
      const { getFirestore, doc, updateDoc } = await import(base + "firebase-firestore.js");
      await updateDoc(doc(getFirestore(), ...room), { "currentMap.id": "different-map", "currentMap.name": "Different map" });
    }, { base: firebase, room });
    await expect(player.locator("#battleMapNameText")).toContainText("Different map");
    // The map switch may cancel the panel outright; otherwise the captured scope must reject confirmation.
    if (await player.locator("#confirmSpellCastButton").isVisible() && await player.locator("#confirmSpellCastButton").isEnabled()) await player.locator("#confirmSpellCastButton").click();
    expect((await record(player, [...room, "combatTurns", "hero-token"])).revision).toBe(beforeInvalidTargets.revision);

    if (await player.locator("#cancelSpellCastButton").isVisible()) await player.locator("#cancelSpellCastButton").click();
    await record(dm, [...room, "scenes", "spell-floors"], { id: "spell-floors", roomCode, name: "Spell floors", schemaVersion: 1 });
    for (const [id, name, elevation] of [["ground", "Ground", 0], ["upper", "Upper", 20]]) {
      await record(dm, [...room, "scenes", "spell-floors", "floors", id], { id, roomCode, sceneId: "spell-floors", name, description: "", baseElevation: elevation, order: elevation, grid: {}, lighting: {}, map: { id: "same-map", name, url: "https://example.test/spell-map.svg", timeVariants: {} }, schemaVersion: 1 });
    }
    await dm.evaluate(async ({ base, room }) => {
      const { getFirestore, doc, updateDoc } = await import(base + "firebase-firestore.js");
      const db = getFirestore();
      await updateDoc(doc(db, ...room, "tokens", "hero-token"), { sceneId: "spell-floors", floorId: "ground" });
      await updateDoc(doc(db, ...room, "tokens", "mage-token"), { sceneId: "spell-floors", floorId: "ground" });
      await updateDoc(doc(db, ...room), { activeSceneId: "spell-floors", activeFloorId: "ground" });
    }, { base: firebase, room });
    await dm.locator('[data-floor-manage-toggle]').click();
    await dm.locator('[data-floor-location]').selectOption("spell-floors");
    await dm.keyboard.press("Escape");
    await expect(dm.locator('[data-floor-jump]')).toBeEnabled();
    await expect(player.locator('[data-floor-active]')).toContainText("Ground");
    await player.locator('.hg-token[data-token-id="hero-token"]').click();
    await player.locator("#combatActionBar").getByRole("tab", { name: /^Spells/ }).click();
    await fireBolt.click(); await lockTarget();
    await expect(player.locator("#confirmSpellCastButton")).toBeEnabled();
    await dm.locator('[data-floor-jump]').selectOption("upper");
    await expect(player.locator('[data-floor-active]')).toContainText("Upper");
    if (await player.locator("#confirmSpellCastButton").isVisible() && await player.locator("#confirmSpellCastButton").isEnabled()) await player.locator("#confirmSpellCastButton").click();
    expect((await record(player, [...room, "combatTurns", "hero-token"])).revision).toBe(beforeInvalidTargets.revision);
  } finally { await dmContext.close(); await playerContext.close(); }
});


async function savedJourneyCharacters(page,roomCode) {
  return page.evaluate(async({base,roomCode})=>{const {getFirestore,collection,getDocs}=await import(base+'firebase-firestore.js');return (await getDocs(collection(getFirestore(),'rooms',roomCode,'characters'))).docs.map(doc=>({id:doc.id,...doc.data()}));},{base:firebase,roomCode});
}
async function openJourneySheet(page,id) {
  await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen('characterCreator'));
  const library=page.locator('[data-cc-action="library"]').first();if(await library.isVisible())await library.click();
  await page.locator('[data-cc-action="open-character-sheet-from-library"][data-character-id="'+id+'"]').click();
  await expect(page.locator('.hg-character-sheet-header')).toBeVisible();
}

const SPELLCASTER_JOURNEYS = [
  {name:'Sorcerer 3 / Warlock 3',classes:[['sorcerer',3],['warlock',3]],caster:'warlock',spellId:'expeditious-retreat',spellName:'Expeditious Retreat',mode:'known',pact:true,secondSlots:2},
  {name:'Bard 3 / Cleric 3',classes:[['bard',3],['cleric',3]],caster:'cleric',spellId:'detect-magic',spellName:'Detect Magic',mode:'prepared',secondSlots:3},
  {name:'Bard 10 / Cleric 10',classes:[['bard',10],['cleric',10]],caster:'cleric',spellId:'detect-magic',spellName:'Detect Magic',mode:'prepared',secondSlots:3},
  {name:'Paladin 19 / Druid 1',classes:[['paladin',19],['druid',1]],caster:'druid',spellId:'detect-magic',upcast:5,spellName:'Detect Magic',mode:'prepared',secondSlots:3},
  {name:'Wizard 3 / Cleric 1',classes:[['wizard',3],['cleric',1]],caster:'wizard',spellId:'detect-magic',spellName:'Detect Magic',mode:'book',secondSlots:3},
  {name:'Druid 3 / Cleric 1',classes:[['druid',3],['cleric',1]],caster:'druid',spellId:'detect-magic',spellName:'Detect Magic',mode:'prepared',secondSlots:3},
  {name:'Ranger 3 / Druid 3',classes:[['ranger',3],['druid',3]],caster:'ranger',concentrationSpellId:'guidance',spellId:'speak-with-animals',spellName:'Speak with Animals',mode:'known',secondSlots:3,thirdSlots:0,upcast:2},
  {name:'Artificer 3 / Wizard 1',classes:[['artificer',3],['wizard',1]],caster:'artificer',spellId:'detect-magic',spellName:'Detect Magic',mode:'prepared',secondSlots:2,thirdSlots:0},
  {name:'Sorcerer 3',classes:[['sorcerer',3]],caster:'sorcerer',spellId:'expeditious-retreat',spellName:'Expeditious Retreat',mode:'known',secondSlots:2}
];
for (const journey of SPELLCASTER_JOURNEYS) test('spellcaster journey: '+journey.name+' creation, casting, reopening and rests',async({page})=>{
  test.setTimeout(180000);page.setDefaultTimeout(15000);page.on('dialog',dialog=>dialog.accept());
  await page.route('https://example.test/journey-map.svg',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"><rect width="1600" height="1000" fill="#334455"/></svg>'}));
  const uid=await signIn(page,'Journey Tester');await page.locator('#roomNameInput').fill('Spellcaster journey');await page.locator('#createRoomButton').click();
  await expect(page.locator('#roomCodeText')).toHaveText(/^[A-Z0-9]+-[A-Z0-9]+$/);const roomCode=(await page.locator('#roomCodeText').textContent()).trim();
  await page.evaluate(async({base,roomCode})=>{const {getFirestore,doc,updateDoc}=await import(base+'firebase-firestore.js');await updateDoc(doc(getFirestore(),'rooms',roomCode),{currentMap:{id:'journey-map',name:'Journey map',url:'https://example.test/journey-map.svg'}});},{base:firebase,roomCode});
  await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen('characterCreator'));
  const name='Journey '+journey.name;
  await page.locator('[data-cc-action="new-character"]').first().click();await page.locator('#ccCharacterName').fill(name);
  await page.locator('.hg-character-step-button[data-step-id="class"]').click();await page.locator('#ccClassBuildTotalLevel').fill(String(journey.classes.reduce((sum,[,level])=>sum+level,0)));await page.locator('#ccClassBuildTotalLevel').blur();
  if(journey.classes.length>1)await page.locator('[data-build-mode="multiclass"]').click();
  for(const [id] of journey.classes)await page.locator('[data-cc-action="toggle-class-build-class"][data-class-id="'+id+'"]').click();
  if(journey.classes.length>1)for(let i=1;i<journey.classes[1][1];i++)await page.locator('[data-cc-action="adjust-class-build-level"][data-class-id="'+journey.classes[1][0]+'"][data-level-delta="1"]').click();
  await page.locator('[data-cc-action="confirm-class-build"]').click();
  await page.locator('.hg-character-step-button[data-step-id="abilities"]').click();await page.locator('#ccAbilityMethod').selectOption('manual');
  for(const [ability,score] of [['int',18],['wis',16],['cha',14]]){await page.locator('#ccAbility-'+ability).fill(String(score));await page.locator('#ccAbility-'+ability).blur();}
  await page.locator('.hg-character-step-button[data-step-id="spells"]').click();await page.locator('#ccDefaultSpellSearch').fill(journey.spellName);
  const card=page.locator('article[data-spell-id="'+journey.spellId+'"]');await expect(card).toBeVisible();const source=card.locator('[data-cc-spell-source-select]');
  if(await source.count()){const value=await source.locator('option').evaluateAll((options,caster)=>options.find(option=>option.textContent.toLowerCase().startsWith(caster+' '))?.value,journey.caster);expect(value).toBeTruthy();await source.selectOption(value);}
  if(journey.mode!=='prepared')await card.locator('[data-cc-action="toggle-spell-known"]').click();
  if(journey.mode!=='known')await card.locator('[data-cc-action="toggle-spell-prepared"]').click();
  const cantripId=journey.classes.some(([id])=>['bard','sorcerer','warlock','wizard'].includes(id)) ? 'blade-ward' : 'guidance';
  await page.locator('#ccDefaultSpellSearch').fill(cantripId==='blade-ward' ? 'Blade Ward' : 'Guidance');
  const cantrip=page.locator('article[data-spell-id="'+cantripId+'"]');await expect(cantrip).toBeVisible();
  await cantrip.locator('[data-cc-action="toggle-spell-known"]').click();
  await page.locator('[data-cc-action="save-character"]').first().click();
  await expect.poll(async()=>(await savedJourneyCharacters(page,roomCode)).filter(c=>c.identity?.name===name).length).toBe(1);
  let hero=(await savedJourneyCharacters(page,roomCode)).find(c=>c.identity?.name===name);const id=hero.id;
  expect(hero.classProgression.classes.map(c=>c.level)).toEqual(journey.classes.map(([,level])=>level));expect(hero.magic.slots['1']).toBe(4);expect(hero.magic.slots['2']).toBe(journey.secondSlots);if(journey.thirdSlots!==undefined)expect(hero.magic.slots['3'] || 0).toBe(journey.thirdSlots);
  await record(page,['rooms',roomCode,'tokens','journey-caster'],{id:'journey-caster',name,ownerUid:uid,linkedCharacterId:id,type:'player',sourceType:'character',visibility:'shared',mapMode:'single',x:50,y:50,currentHp:20,maxHp:20,movementSpeed:30});
  const cast=async(kind,level,confirm=true,spellId=journey.spellId)=>{
    await openJourneySheet(page,id);await page.locator('[data-character-sheet-tab="spells"]').click();
    await page.locator('[data-sheet-spell-id="'+spellId+'"] [data-character-sheet-action="target-spell"]').click();
    const slots=page.locator('#spellCastingSlotSelect');await expect(slots).toBeVisible();const value=await slots.locator('option').evaluateAll((options,{kind,level})=>options.find(o=>!o.disabled&&o.value.startsWith(kind+'|'+level+'|'))?.value,{kind,level});expect(value).toBeTruthy();await slots.selectOption(value);
    if(spellId===journey.spellId){
      const sourceId=decodeURIComponent(value.split('|')[3]);const option=await page.evaluate(({kind,level,sourceId})=>window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState().slotOptions.find(option=>option.kind===kind&&option.level===level&&option.castingSourceId===sourceId),{kind,level,sourceId});
      const ability=['wizard','artificer'].includes(journey.caster)?'int':['cleric','druid','ranger'].includes(journey.caster)?'wis':'cha';const modifier={int:4,wis:3,cha:2}[ability];const total=journey.classes.reduce((sum,[,level])=>sum+level,0);
      expect(option.castingSourceName.toLowerCase()).toContain(journey.caster);expect(option.spellcastingAbility).toBe(ability);expect(option.spellSaveDc).toBe(8+Math.ceil(total/4)+1+modifier);
    }
    if(await page.locator('#confirmSpellCastButton').isDisabled()){const caster=await page.locator('.hg-token[data-token-id="journey-caster"]').boundingBox();await page.mouse.click(caster.x+caster.width/2,caster.y+caster.height/2);}
    await expect(page.locator('#confirmSpellCastButton')).toBeEnabled();if(confirm){await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');}await page.locator('#cancelSpellCastButton').click();
  };
  await cast('cantrip',0,true,cantripId);expect((await record(page,['rooms',roomCode,'characters',id])).magic.slotUsage.normal['1'] || 0).toBe(0);
  await cast('normal',1,false);expect((await record(page,['rooms',roomCode,'characters',id])).magic.slotUsage.normal['1'] || 0).toBe(0);
  await cast('normal',1);await expect.poll(async()=>(await record(page,['rooms',roomCode,'characters',id])).magic.slotUsage.normal['1']).toBe(1);
  await expect.poll(async()=>(await record(page,['rooms',roomCode,'characters',id])).combat.concentration?.spellId).toBe(journey.concentrationSpellId || journey.spellId);
  if(journey.pact){
    await cast('pact',2);await expect.poll(async()=>(await record(page,['rooms',roomCode,'characters',id])).magic.slotUsage.pact).toBe(1);
    await cast('pact',2);await expect.poll(async()=>(await record(page,['rooms',roomCode,'characters',id])).magic.slotUsage.pact).toBe(2);
    await openJourneySheet(page,id);await page.locator('[data-character-sheet-tab="spells"]').click();await page.locator('[data-sheet-spell-id="'+journey.spellId+'"] [data-character-sheet-action="target-spell"]').click();
    await expect.poll(async()=>page.locator('#spellCastingSlotSelect option').evaluateAll(options=>options.filter(option=>!option.disabled&&option.value.startsWith('pact|')).length)).toBe(0);
    await page.locator('#cancelSpellCastButton').click();
  }
  for(let used=2;used<=4;used++){await cast('normal',1);await expect.poll(async()=>(await record(page,['rooms',roomCode,'characters',id])).magic.slotUsage.normal['1']).toBe(used);}
  await openJourneySheet(page,id);await page.locator('[data-character-sheet-tab="spells"]').click();await page.locator('[data-sheet-spell-id="'+journey.spellId+'"] [data-character-sheet-action="target-spell"]').click();
  await expect.poll(async()=>page.locator('#spellCastingSlotSelect option').evaluateAll(options=>options.filter(option=>!option.disabled&&option.value.startsWith('normal|1|')).length)).toBe(0);await page.locator('#cancelSpellCastButton').click();
  if(journey.upcast){await cast('normal',journey.upcast);await expect.poll(async()=>(await record(page,['rooms',roomCode,'characters',id])).magic.slotUsage.normal[String(journey.upcast)]).toBe(1);}
  await page.reload();await expect(page.locator('#homebrewGodSmokeResult')).toContainText('SMOKE TEST PASS',{timeout:60000});
  await expect(page.locator('.hg-token[data-token-id="journey-caster"]')).toBeVisible();
  await openJourneySheet(page,id);await page.locator('[data-character-sheet-action="short-rest"]').click();
  if(journey.pact)await expect.poll(async()=>(await record(page,['rooms',roomCode,'characters',id])).magic.slotUsage.pact).toBe(0);
  hero=await record(page,['rooms',roomCode,'characters',id]);expect(hero.magic.slotUsage.normal['1']).toBe(4);if(journey.upcast)expect(hero.magic.slotUsage.normal[String(journey.upcast)]).toBe(1);
  await page.locator('[data-character-sheet-action="long-rest"]').click();await expect.poll(async()=>(await record(page,['rooms',roomCode,'characters',id])).magic.slotUsage.normal['1']).toBe(0);
  if(journey.upcast)await expect.poll(async()=>(await record(page,['rooms',roomCode,'characters',id])).magic.slotUsage.normal[String(journey.upcast)]).toBe(0);
  await expect.poll(async()=>(await record(page,['rooms',roomCode,'characters',id])).combat.concentration ?? null).toBeNull();
});


async function createEffectCaster(page,{primary='bard',primaryLevel=3,secondaryLevel=3,subclass='Light'}={}) {
  page.setDefaultTimeout(15000);page.on('dialog',dialog=>dialog.accept());
  await page.route('https://example.test/effects-map.svg',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"><rect width="1600" height="1000" fill="#334455"/></svg>'}));
  const uid=await signIn(page,'Effect Tester');await page.locator('#roomNameInput').fill('Spell effects');await page.locator('#createRoomButton').click();
  await expect(page.locator('#roomCodeText')).toHaveText(/^[A-Z0-9]+-[A-Z0-9]+$/);const roomCode=(await page.locator('#roomCodeText').textContent()).trim();
  await page.evaluate(async({base,roomCode})=>{const {getFirestore,doc,updateDoc}=await import(base+'firebase-firestore.js');await updateDoc(doc(getFirestore(),'rooms',roomCode),{currentMap:{id:'effects-map',name:'Effects map',url:'https://example.test/effects-map.svg'}});},{base:firebase,roomCode});
  await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen('characterCreator'));await page.locator('[data-cc-action="new-character"]').first().click();await page.locator('#ccCharacterName').fill('Effect Caster');
  await page.locator('.hg-character-step-button[data-step-id="class"]').click();await page.locator('#ccClassBuildTotalLevel').fill(String(primaryLevel+secondaryLevel));await page.locator('#ccClassBuildTotalLevel').blur();await page.locator('[data-build-mode="multiclass"]').click();
  for(const id of [primary,'cleric'])await page.locator('[data-cc-action="toggle-class-build-class"][data-class-id="'+id+'"]').click();
  for(let i=1;i<secondaryLevel;i++)await page.locator('[data-cc-action="adjust-class-build-level"][data-class-id="cleric"][data-level-delta="1"]').click();await page.locator('[data-cc-action="confirm-class-build"]').click();
  await page.locator('[data-multiclass-subclass-index="1"]').selectOption({label:subclass});
  await page.locator('.hg-character-step-button[data-step-id="abilities"]').click();await page.locator('#ccAbilityMethod').selectOption('manual');
  for(const [ability,score] of [['int',18],['wis',18],['cha',14]]){await page.locator('#ccAbility-'+ability).fill(String(score));await page.locator('#ccAbility-'+ability).blur();}
  return {uid,roomCode};
}
async function chooseEffectSpell(page,name,caster,{known=false,prepared=false}={}) {
  await page.locator('.hg-character-step-button[data-step-id="spells"]').click();await page.locator('#ccDefaultSpellSearch').fill(name);
  const card=page.locator('article[data-cc-default-spell-option]').filter({has:page.getByRole('heading',{name,exact:true})});await expect(card).toBeVisible();const source=card.locator('[data-cc-spell-source-select]');
  if(await source.count()){const value=await source.locator('option').evaluateAll((options,caster)=>options.find(o=>o.textContent.toLowerCase().startsWith(caster+' '))?.value,caster);expect(value).toBeTruthy();await source.selectOption(value);}
  if(known)await card.locator('[data-cc-action="toggle-spell-known"]').click();if(prepared)await card.locator('[data-cc-action="toggle-spell-prepared"]').click();
}
async function saveEffectCaster(page,context,{area=false}={}) {
  await page.locator('[data-cc-action="save-character"]').first().click();await expect.poll(async()=>(await savedJourneyCharacters(page,context.roomCode)).filter(c=>c.identity?.name==='Effect Caster').length).toBe(1);
  const hero=(await savedJourneyCharacters(page,context.roomCode)).find(c=>c.identity?.name==='Effect Caster');
  await record(page,['rooms',context.roomCode,'tokens','effect-caster'],{id:'effect-caster',name:'Effect Caster',ownerUid:context.uid,linkedCharacterId:hero.id,type:'player',sourceType:'character',visibility:'shared',mapMode:'single',x:area?20:50,y:50,currentHp:20,maxHp:20,movementSpeed:30});
  return {...context,id:hero.id};
}
async function startEffectCast(page,context,spellId,{caster='cleric',level=2,targetId='effect-caster',kind='normal'}={}) {
  await openJourneySheet(page,context.id);await page.locator('[data-character-sheet-tab="spells"]').click();await page.locator('[data-sheet-spell-id="'+spellId+'"] [data-character-sheet-action="target-spell"]').click();
  const slots=page.locator('#spellCastingSlotSelect');await expect(slots).toBeVisible();const value=await slots.locator('option').evaluateAll((options,{caster,level,kind})=>options.find(o=>!o.disabled&&o.value.startsWith(kind+'|'+level+'|')&&o.textContent.toLowerCase().includes(caster))?.value,{caster,level,kind});expect(value).toBeTruthy();await slots.selectOption(value);
  if(targetId){const target=await page.locator('.hg-token[data-token-id="'+targetId+'"]').boundingBox();await page.mouse.click(target.x+target.width/2,target.y+target.height/2);}
  await expect(page.locator('#confirmSpellCastButton')).toBeEnabled();
}

test('spell effects: healing follows the selected Bard or Cleric after upcasting and reopening',async({page})=>{
  test.setTimeout(180000);const context=await createEffectCaster(page);
  await chooseEffectSpell(page,'Cure Wounds','bard',{known:true});await chooseEffectSpell(page,'Cure Wounds','cleric',{prepared:true});const saved=await saveEffectCaster(page,context);
  await startEffectCast(page,saved,'cure-wounds',{caster:'bard'});await expect(page.locator('#spellCastingResolution')).toContainText('2d8 + 2');await page.locator('#cancelSpellCastButton').click();
  expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.slotUsage.normal['2'] || 0).toBe(0);
  await startEffectCast(page,saved,'cure-wounds');await expect(page.locator('#spellCastingResolution')).toContainText('2d8 + 4');await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');
  expect(await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState().resolution.healing)).toEqual(['2d8 + 4']);await page.locator('#cancelSpellCastButton').click();
  // Apply an adjudicated healing roll through the sheet and verify the linked map token stays in sync.
  await openJourneySheet(page,saved.id);await page.locator('[data-character-sheet-tab="actions"]').click();
  await page.locator('[data-character-sheet-input="hp-amount"]').fill('20');await page.locator('[data-character-sheet-action="set-current-hp"]').click();
  await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.currentHp).toBe(20);
  const beforeHealing=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat;
  expect(beforeHealing.currentHp).toBeGreaterThan(6);
  await page.locator('[data-character-sheet-input="hp-amount"]').fill('6');await page.locator('[data-character-sheet-action="damage"]').click();
  await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.currentHp).toBe(beforeHealing.currentHp-6);
  await page.locator('[data-character-sheet-input="hp-amount"]').fill('8');await page.locator('[data-character-sheet-action="heal"]').click();
  const healedHp=Math.min(beforeHealing.maxHp,beforeHealing.currentHp+2);
  await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.currentHp).toBe(healedHp);
  await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens','effect-caster'])).currentHp).toBe(healedHp);
  await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen('battle'));
  await page.reload();await expect(page.locator('.hg-token[data-token-id="effect-caster"]')).toBeVisible({timeout:60000});
  expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.currentHp).toBe(healedHp);
  await startEffectCast(page,saved,'cure-wounds',{caster:'bard',level:1});await expect(page.locator('#spellCastingResolution')).toContainText('1d8 + 2');await page.locator('#cancelSpellCastButton').click();
  expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.slotUsage.normal['2']).toBe(1);
});

test('spell effects: subclass-granted Burning Hands keeps Cleric DC and cone targets',async({page})=>{
  test.setTimeout(180000);const saved=await saveEffectCaster(page,await createEffectCaster(page));
  for(const [id,x,y] of [['near-one',55,50],['near-two',56,51],['far-away',90,90]])await record(page,['rooms',saved.roomCode,'tokens',id],{id,name:id,ownerUid:saved.uid,type:'enemy',sourceType:'manual',visibility:'shared',mapMode:'single',x,y,currentHp:30,maxHp:30,movementSpeed:30});
  await startEffectCast(page,saved,'burning-hands',{targetId:'near-one'});await expect(page.locator('#spellCastingResolution')).toContainText('4d6 fire');await expect(page.locator('#spellCastingResolution')).toContainText('15');
  const targets=await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState().target.affectedTokens.map(t=>t.id));expect(targets).toEqual(expect.arrayContaining(['near-one','near-two']));expect(targets).not.toContain('far-away');
  await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');const result=await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState().resolution);expect(result.save).toMatchObject({ability:'dex',dc:15});expect(result.damage).toEqual(['4d6 fire']);
  await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.slotUsage.normal['2']).toBe(1);
  await page.locator('#cancelSpellCastButton').click();await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen('characterCreator'));
  const library=page.locator('[data-cc-action="library"]').first();if(await library.isVisible())await library.click();await page.locator('[data-cc-action="edit-character"][data-character-id="'+saved.id+'"]').click();
  await page.locator('.hg-character-step-button[data-step-id="class"]').click();await page.locator('[data-multiclass-subclass-index="1"]').selectOption({label:'Life'});await page.locator('[data-cc-action="save-character"]').first().click();
  await expect.poll(async()=>Object.values((await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.classSources).find(source=>source.classId==='cleric')?.alwaysPreparedSpellIds).toContain('bless');
  await openJourneySheet(page,saved.id);await page.locator('[data-character-sheet-tab="spells"]').click();await expect(page.locator('[data-sheet-spell-id="bless"]')).toBeVisible();await expect(page.locator('[data-sheet-spell-id="burning-hands"]')).toHaveCount(0);
});

test('spell effects: upcast Fireball uses its sphere, Wizard DC, and shared fourth-level slot',async({page})=>{
  test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard',primaryLevel:5,secondaryLevel:3});await chooseEffectSpell(page,'Fireball','wizard',{known:true,prepared:true});const saved=await saveEffectCaster(page,context,{area:true});
  for(const [id,x,y] of [['near-one',60,50],['near-two',65,50],['far-away',90,90]])await record(page,['rooms',saved.roomCode,'tokens',id],{id,name:id,ownerUid:saved.uid,type:'enemy',sourceType:'manual',visibility:'shared',mapMode:'single',x,y,currentHp:30,maxHp:30,movementSpeed:30});
  await startEffectCast(page,saved,'fireball',{caster:'wizard',level:4,targetId:'near-one'});await expect(page.locator('#spellCastingResolution')).toContainText('9d6 fire');
  const state=await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState());expect(state.instruction.templateShape).toBe('sphere');expect(state.target.affectedTokens.map(t=>t.id)).toEqual(expect.arrayContaining(['near-one','near-two']));expect(state.target.affectedTokens.map(t=>t.id)).not.toContain('far-away');
  await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');const result=await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState().resolution);expect(result.save).toMatchObject({ability:'dex',dc:15});expect(result.damage).toEqual(['9d6 fire']);
  await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.slotUsage.normal['4']).toBe(1);
});


test('spell effects: split projectiles spend one slot and adjudicated target HP and conditions survive reload',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard'});await chooseEffectSpell(page,'Magic Missile','wizard',{known:true,prepared:true});const saved=await saveEffectCaster(page,context,{area:true});
 for(const [id,x,y] of [['dart-one',55,50],['dart-two',70,65]])await record(page,['rooms',saved.roomCode,'tokens',id],{id,name:id,ownerUid:saved.uid,type:'enemy',sourceType:'manual',visibility:'shared',mapMode:'single',x,y,currentHp:30,maxHp:30,movementSpeed:30});
 await startEffectCast(page,saved,'magic-missile',{caster:'wizard',level:2,targetId:'dart-one'});
 const choices=page.locator('#spellProjectileTargets select');await expect(choices).toHaveCount(4);await choices.nth(2).selectOption('dart-two');await choices.nth(3).selectOption('dart-two');
 await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');
 const resolution=await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState().resolution);expect(resolution.projectiles.map(p=>p.targetId)).toEqual(['dart-one','dart-one','dart-two','dart-two']);
 await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.slotUsage.normal['2']).toBe(1);
 await page.locator('#cancelSpellCastButton').click();
 // Apply explicit DM-adjudicated totals through the real map controls; casting alone does not invent hit/save outcomes.
 for(const [id,hp] of [['dart-one',24],['dart-two',22]]){
  await page.locator('.hg-token[data-token-id="'+id+'"]').click({button:'right'});page.removeAllListeners('dialog');page.once('dialog',dialog=>dialog.accept(String(hp)));await page.getByRole('menuitem',{name:'Adjust HP',exact:true}).click();
  await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens',id])).currentHp).toBe(hp);
 }
 await page.locator('.hg-token[data-token-id="dart-one"]').click({button:'right'});await page.getByRole('menuitem',{name:'Apply / Remove Condition',exact:true}).click();
 await page.locator('[data-effect-field="definitionId"]').selectOption('poisoned');await page.locator('[data-effect-field="targetTokenId"]').selectOption('dart-one');await page.getByRole('button',{name:'Apply Effect',exact:true}).click();
 await expect.poll(async()=>Object.values((await record(page,['rooms',saved.roomCode,'tokens','dart-one'])).effectConditions||{})).toContain('poisoned');
 expect(Object.values((await record(page,['rooms',saved.roomCode,'tokens','dart-two'])).effectConditions||{})).not.toContain('poisoned');
 await page.reload();await expect(page.locator('#homebrewGodSmokeResult')).toContainText('SMOKE TEST PASS',{timeout:60000});await expect(page.locator('.hg-token[data-token-id="dart-one"]')).toBeVisible();
 expect((await record(page,['rooms',saved.roomCode,'tokens','dart-one'])).currentHp).toBe(24);expect((await record(page,['rooms',saved.roomCode,'tokens','dart-two'])).currentHp).toBe(22);
 await page.locator('.hg-token[data-token-id="dart-one"]').click({button:'right'});await page.getByRole('menuitem',{name:'Apply / Remove Condition',exact:true}).click();
 await page.locator('.hg-gameplay-effect-card').filter({hasText:'Poisoned'}).getByRole('button',{name:'Remove',exact:true}).click();
 await expect.poll(async()=>Object.values((await record(page,['rooms',saved.roomCode,'tokens','dart-one'])).effectConditions||{})).toHaveLength(0);
 expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.slotUsage.normal['2']).toBe(1);
});


test('spell effects: Death domain Ray of Sickness works without repairing its definition and survives reopening',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{subclass:'Death'});
 await page.locator('.hg-character-step-button[data-step-id="spells"]').click();await page.locator('#ccDefaultSpellSearch').fill('Ray of Sickness');
 const card=page.locator('article[data-spell-id="ray-of-sickness"]');await expect(card).toContainText('2024 spell mechanics');await expect(card).not.toContainText('requires a spell definition');
 const saved=await saveEffectCaster(page,context);
 await startEffectCast(page,saved,'ray-of-sickness',{level:3});await expect(page.locator('#spellCastingResolution')).toContainText('4d8 poison');await expect(page.locator('#spellCastingResolution')).not.toContainText('CON save');
 await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');
 await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.slotUsage.normal['3']).toBe(1);
 await page.reload();await expect(page.locator('#homebrewGodSmokeResult')).toContainText('SMOKE TEST PASS',{timeout:60000});
 await expect(page.locator('.hg-token[data-token-id="effect-caster"]')).toBeVisible();await openJourneySheet(page,saved.id);await page.locator('[data-character-sheet-tab="spells"]').click();const row=page.locator('[data-sheet-spell-id="ray-of-sickness"]');await expect(row).toBeVisible();await expect(row.locator('[data-character-sheet-action="target-spell"]')).toBeEnabled();
 expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.slotUsage.normal['3']).toBe(1);
});

test('automated outcomes: Fireball saves and resistance update selected HP once and survive reload',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard',primaryLevel:5});await chooseEffectSpell(page,'Fireball','wizard',{known:true,prepared:true});const saved=await saveEffectCaster(page,context,{area:true});
 for(const [id,x,resist] of [['auto-burn-one',60,false],['auto-burn-two',65,true]])await record(page,['rooms',saved.roomCode,'tokens',id],{id,name:id,ownerUid:saved.uid,type:'enemy',sourceType:'manual',visibility:'shared',mapMode:'single',x,y:50,currentHp:100,maxHp:100,movementSpeed:30,damageResistances:resist?['fire']:[]});
 await startEffectCast(page,saved,'fireball',{caster:'wizard',level:4,targetId:'auto-burn-one'});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');
 await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes?.filter(r=>r.status==='pending').length).toBe(1);
 const request=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.status==='pending'),rolled=request.damage[0].total;expect(request.damage[0].formula).toBe('9d6');
 const panel=page.locator('#spellOutcomesPanel');if(!(await panel.evaluate(e=>e.open)))await panel.locator(':scope > summary').click();const card=panel.locator('[data-spell-outcome-id="'+request.id+'"]');
 await card.locator('[data-spell-outcome-unit="auto-burn-one"][data-spell-outcome-field="outcome"]').selectOption('failed-save');await card.locator('[data-spell-outcome-unit="auto-burn-two"][data-spell-outcome-field="outcome"]').selectOption('saved');await card.locator('[data-spell-outcome-apply]').click();
 await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens','auto-burn-one'])).currentHp).toBe(100-rolled);await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens','auto-burn-two'])).currentHp).toBe(100-Math.floor(Math.floor(rolled/2)/2));
 await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[0].status).toBe('applied');expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.slotUsage.normal['4']).toBe(1);
 await page.locator('#cancelSpellCastButton').click();await page.reload();await expect(page.locator('#homebrewGodSmokeResult')).toContainText('SMOKE TEST PASS',{timeout:60000});await expect(page.locator('.hg-token[data-token-id="auto-burn-one"]')).toBeVisible();expect((await record(page,['rooms',saved.roomCode,'tokens','auto-burn-one'])).currentHp).toBe(100-rolled);await expect(page.locator('[data-spell-outcome-id="'+request.id+'"]')).toHaveCount(0);
});

test('automated outcomes: Cure Wounds uses Cleric scaling, heals its caster, and records completion',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page);await chooseEffectSpell(page,'Cure Wounds','cleric',{prepared:true});const saved=await saveEffectCaster(page,context);
 await openJourneySheet(page,saved.id);await page.locator('[data-character-sheet-input="hp-amount"]').fill('20');await page.locator('[data-character-sheet-action="set-current-hp"]').click();
 const before=await record(page,['rooms',saved.roomCode,'characters',saved.id]);await startEffectCast(page,saved,'cure-wounds',{level:2});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');
 await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes?.length).toBe(1);const request=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[0];expect(request.healing[0].formula).toBe('2d8 + 4');
 const panel=page.locator('#spellOutcomesPanel');if(!(await panel.evaluate(e=>e.open)))await panel.locator(':scope > summary').click();await panel.locator('[data-spell-outcome-id="'+request.id+'"] [data-spell-outcome-apply]').click();
 const hp=Math.min(before.combat.maxHp,20+request.healing[0].total);await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.currentHp).toBe(hp);await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens','effect-caster'])).currentHp).toBe(hp);await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[0].status).toBe('applied');
 expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.slotUsage.normal['2']).toBe(1);
});

test('automated outcomes: Hold Person applies paralysis and clears it when source concentration ends',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard'});await chooseEffectSpell(page,'Hold Person','wizard',{known:true,prepared:true});const saved=await saveEffectCaster(page,context);
 const original=await record(page,['rooms',saved.roomCode,'characters',saved.id]);const victim={...structuredClone(original),id:'condition-victim',revision:1,identity:{...original.identity,name:'Condition target'},combat:{...original.combat,currentHp:40,maxHp:40,temporaryHp:0,spellOutcomes:[],concentration:{spellId:'bless',spellName:'Bless',startedAtMillis:1}}};
 await record(page,['rooms',saved.roomCode,'characters','condition-victim'],victim);await record(page,['rooms',saved.roomCode,'tokens','condition-target'],{id:'condition-target',name:'Condition target',ownerUid:saved.uid,linkedCharacterId:'condition-victim',type:'player',sourceType:'character',visibility:'shared',mapMode:'single',x:60,y:50,currentHp:40,maxHp:40,movementSpeed:30});
 await startEffectCast(page,saved,'hold-person',{caster:'wizard',level:2,targetId:'condition-target'});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');
 const panel=page.locator('#spellOutcomesPanel');await expect(panel).toBeVisible();if(!(await panel.evaluate(e=>e.open)))await panel.locator(':scope > summary').click();await panel.locator('[data-spell-outcome-unit="condition-target"][data-spell-outcome-field="outcome"]').selectOption('failed-save');await panel.locator('[data-spell-outcome-apply]').click();
 await expect.poll(async()=>Object.values((await record(page,['rooms',saved.roomCode,'tokens','condition-target'])).effectConditions||{})).toContain('paralyzed');await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters','condition-victim'])).combat.concentration).toBeNull();
 expect(Object.values((await record(page,['rooms',saved.roomCode,'characters','condition-victim'])).combat.effectConditions)).toContain('paralyzed');
 await page.locator('#cancelSpellCastButton').click();
 await page.locator('.hg-token[data-token-id="condition-target"]').click({button:'right'});await page.getByRole('menuitem',{name:'Apply / Remove Condition',exact:true}).click();
 const effect=page.locator('.hg-gameplay-effect-card').filter({hasText:'Paralyzed'});page.removeAllListeners('dialog');page.once('dialog',d=>d.accept('0'));await effect.getByRole('button',{name:'Resolve WIS save (DC 15)',exact:true}).click();expect(Object.values((await record(page,['rooms',saved.roomCode,'tokens','condition-target'])).effectConditions)).toContain('paralyzed');
 page.once('dialog',d=>d.accept('20'));await effect.getByRole('button',{name:'Resolve WIS save (DC 15)',exact:true}).click();await expect.poll(async()=>Object.values((await record(page,['rooms',saved.roomCode,'tokens','condition-target'])).effectConditions||{})).not.toContain('paralyzed');
 await startEffectCast(page,saved,'hold-person',{caster:'wizard',level:2,targetId:'condition-target'});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');if(!(await panel.evaluate(e=>e.open)))await panel.locator(':scope > summary').click();await panel.locator('[data-spell-outcome-field="outcome"]').selectOption('failed-save');await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>Object.values((await record(page,['rooms',saved.roomCode,'tokens','condition-target'])).effectConditions||{})).toContain('paralyzed');
 await page.locator('#cancelSpellCastButton').click();await openJourneySheet(page,saved.id);await page.locator('[data-character-sheet-tab="spells"]').click();await page.locator('[data-character-sheet-action="end-concentration"]').click();
 await expect.poll(async()=>Object.values((await record(page,['rooms',saved.roomCode,'tokens','condition-target'])).effectConditions||{})).not.toContain('paralyzed');await expect.poll(async()=>Object.values((await record(page,['rooms',saved.roomCode,'characters','condition-victim'])).combat.effectConditions||{})).not.toContain('paralyzed');
});

test('automated outcomes: Lesser Restoration removes selected poison while preserving blindness',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page);await chooseEffectSpell(page,'Lesser Restoration','cleric',{prepared:true});const saved=await saveEffectCaster(page,context);
 await record(page,['rooms',saved.roomCode,'tokens','restoration-target'],{id:'restoration-target',name:'Restoration target',ownerUid:saved.uid,type:'enemy',sourceType:'manual',visibility:'shared',mapMode:'single',x:52,y:50,currentHp:20,maxHp:20,movementSpeed:30});await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen('battle'));
 await expect(page.locator('.hg-token[data-token-id="restoration-target"]')).toBeVisible();await page.locator('.hg-token[data-token-id="restoration-target"]').click({button:'right'});await page.getByRole('menuitem',{name:'Apply / Remove Condition',exact:true}).click();
 for(const id of ['poisoned','blinded']){await page.locator('[data-effect-field="definitionId"]').selectOption(id);await page.locator('[data-effect-field="targetTokenId"]').selectOption('restoration-target');await page.getByRole('button',{name:'Apply Effect',exact:true}).click();await expect.poll(async()=>Object.values((await record(page,['rooms',saved.roomCode,'tokens','restoration-target'])).effectConditions||{})).toContain(id);}
 await startEffectCast(page,saved,'lesser-restoration',{level:2,targetId:'restoration-target'});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');
 const panel=page.locator('#spellOutcomesPanel');if(!(await panel.evaluate(e=>e.open)))await panel.locator(':scope > summary').click();await panel.locator('[data-spell-outcome-field="removeCondition"]').selectOption('poisoned');await panel.locator('[data-spell-outcome-apply]').click();
 await expect.poll(async()=>Object.values((await record(page,['rooms',saved.roomCode,'tokens','restoration-target'])).effectConditions||{})).not.toContain('poisoned');expect(Object.values((await record(page,['rooms',saved.roomCode,'tokens','restoration-target'])).effectConditions)).toContain('blinded');expect((await record(page,['rooms',saved.roomCode,'tokens','restoration-target'])).currentHp).toBe(20);
});

test('automated outcomes: multiclass cantrip damage uses total character level',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard'});await chooseEffectSpell(page,'Fire Bolt','wizard',{known:true});const saved=await saveEffectCaster(page,context);
 await record(page,['rooms',saved.roomCode,'tokens','cantrip-target'],{id:'cantrip-target',name:'Cantrip target',ownerUid:saved.uid,type:'enemy',sourceType:'manual',visibility:'shared',mapMode:'single',x:65,y:50,currentHp:100,maxHp:100,movementSpeed:30});
 await openJourneySheet(page,saved.id);await page.locator('[data-character-sheet-tab="spells"]').click();await page.locator('[data-sheet-spell-id="fire-bolt"] [data-character-sheet-action="target-spell"]').click();const target=await page.locator('.hg-token[data-token-id="cantrip-target"]').boundingBox();await page.mouse.click(target.x+target.width/2,target.y+target.height/2);await expect(page.locator('#confirmSpellCastButton')).toBeEnabled();await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');
 await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes?.length).toBe(1);const request=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[0];expect(request.damage[0].formula).toBe('2d10');
 const panel=page.locator('#spellOutcomesPanel');if(!(await panel.evaluate(e=>e.open)))await panel.locator(':scope > summary').click();await panel.locator('[data-spell-outcome-field="outcome"]').selectOption('hit');await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens','cantrip-target'])).currentHp).toBe(100-request.damage[0].total);expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.slotUsage?.normal?.['1']||0).toBe(0);
});

test('automated outcomes: player casts queue for the DM without changing target HP until resolved',async({page,browser})=>{
 test.setTimeout(180000);const dmContext=await createEffectCaster(page);const playerContext=await browser.newContext();const player=await playerContext.newPage();
 try{
  await player.route('https://example.test/effects-map.svg',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"><rect width="1600" height="1000" fill="#334455"/></svg>'}));
  const playerUid=await signIn(player,'Outcome Player');await player.locator('#joinRoomCodeInput').fill(dmContext.roomCode);await player.locator('#joinRoomButton').click();await expect(player.locator('#roomDashboardScreen')).toBeVisible();
  await player.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen('characterCreator'));await player.locator('[data-cc-action="new-character"]').first().click();await player.locator('#ccCharacterName').fill('Player healer');await player.locator('.hg-character-step-button[data-step-id="class"]').click();await player.locator('#ccClassBuildTotalLevel').fill('3');await player.locator('#ccClassBuildTotalLevel').blur();await player.locator('[data-cc-action="toggle-class-build-class"][data-class-id="bard"]').click();await player.locator('[data-cc-action="confirm-class-build"]').click();
  await player.locator('.hg-character-step-button[data-step-id="abilities"]').click();await player.locator('#ccAbilityMethod').selectOption('manual');await player.locator('#ccAbility-cha').fill('16');await player.locator('#ccAbility-cha').blur();await chooseEffectSpell(player,'Cure Wounds','bard',{known:true});await player.locator('[data-cc-action="save-character"]').first().click();
  await expect.poll(async()=>(await savedJourneyCharacters(player,dmContext.roomCode)).filter(c=>c.identity?.name==='Player healer').length).toBe(1);const hero=(await savedJourneyCharacters(player,dmContext.roomCode)).find(c=>c.identity?.name==='Player healer');const saved={id:hero.id,roomCode:dmContext.roomCode};
  for(const [id,linkedCharacterId,x,hp,maxHp] of [['player-caster',hero.id,50,20,20],['player-patient','',52,10,20]])await record(page,['rooms',dmContext.roomCode,'tokens',id],{id,name:id,ownerUid:playerUid,linkedCharacterId,type:'player',sourceType:linkedCharacterId?'character':'manual',visibility:'shared',mapMode:'single',x,y:50,currentHp:hp,maxHp,movementSpeed:30});
  await startEffectCast(player,saved,'cure-wounds',{caster:'bard',level:1,targetId:'player-patient'});await player.locator('#confirmSpellCastButton').click();await expect(player.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');
  await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes?.length).toBe(1);const request=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[0];expect((await record(page,['rooms',saved.roomCode,'tokens','player-patient'])).currentHp).toBe(10);await expect(player.locator('[data-spell-outcome-apply]')).toHaveCount(0);
  await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen('battle'));const panel=page.locator('#spellOutcomesPanel');await expect(panel).toBeVisible();if(!(await panel.evaluate(e=>e.open)))await panel.locator(':scope > summary').click();await panel.locator('[data-spell-outcome-id="'+request.id+'"] [data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens','player-patient'])).currentHp).toBe(Math.min(20,10+request.healing[0].total));await expect.poll(async()=>(await record(player,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[0].status).toBe('applied');expect((await record(player,['rooms',saved.roomCode,'characters',saved.id])).magic.slotUsage.normal['1']).toBe(1);
 }finally{await playerContext.close();}
});

async function setAreaTurn(page,roomCode,counter,currentToken='effect-caster'){
 await page.evaluate(async({base,roomCode,counter,currentToken})=>{const {getFirestore,doc,runTransaction,serverTimestamp}=await import(base+'firebase-firestore.js'),{getAuth}=await import(base+'firebase-auth.js'),{createFreshActionEconomy,toCombatTurnDocument}=await import(new URL('./combat/actionEconomy.js',location.href).href),{prepareSpellTurnTransition}=await import(new URL('./combat/spellTurnClock.js',location.href).href);const db=getFirestore(),initiative={combatActive:true,roundNumber:Math.ceil(counter/2),turnCounter:counter,currentCombatantId:currentToken,currentTurnIndex:currentToken==='effect-caster'?0:1,initiativeOrder:[{tokenId:'effect-caster',name:'Effect Caster',baseSpeed:30},{tokenId:'area-target',name:'Area target',baseSpeed:30}]};const ref=doc(db,'rooms',roomCode,'combatTurns',currentToken);await runTransaction(db,async tx=>{const roomRef=doc(db,'rooms',roomCode),room=(await tx.get(roomRef)).data(),spellTurns=await prepareSpellTurnTransition(tx,{db,doc,roomCode,clock:room.spellTurns,previous:room.initiativeState||{},next:initiative});const prior=await tx.get(ref),fresh={...createFreshActionEconomy(initiative,currentToken),revision:(Number(prior.data()?.revision)||0)+1,lastCommand:'turn-start',lastResource:'free',lastCommandByUid:getAuth().currentUser.uid,updatedAtMillis:Date.now()};tx.update(roomRef,{initiativeState:initiative,spellTurns});tx.set(ref,{...toCombatTurnDocument(fresh),updatedAt:serverTimestamp()});});},{base:firebase,roomCode,counter,currentToken});
}
for(const profile of [{id:'moonbeam',name:'Moonbeam',caster:'druid',prepared:true},{id:'hunger-of-hadar',name:'Hunger of Hadar',caster:'warlock',known:true}])test('recurring areas: '+profile.name+' persists, queues turn damage once, and ends with concentration',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:profile.caster,primaryLevel:profile.caster==='warlock'?5:3});await chooseEffectSpell(page,profile.name,profile.caster,profile);const saved=await saveEffectCaster(page,context,{area:true});
 await record(page,['rooms',saved.roomCode,'tokens','area-target'],{id:'area-target',name:'Area target',ownerUid:saved.uid,type:'enemy',sourceType:'manual',visibility:'shared',mapMode:'single',x:60,y:50,currentHp:100,maxHp:100,movementSpeed:30});await setAreaTurn(page,saved.roomCode,1,'effect-caster');
 await startEffectCast(page,saved,profile.id,{caster:profile.caster,level:3,targetId:'area-target',kind:profile.caster==='warlock'?'pact':'normal'});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');
 const panel=page.locator('#spellOutcomesPanel');await expect(panel).toBeVisible();if(!(await panel.evaluate(e=>e.open)))await panel.locator(':scope > summary').click();await expect(panel).toContainText('Casting deals no immediate damage');await panel.locator('[data-spell-outcome-apply]').click();
 await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellAreas?.length).toBe(1);expect((await record(page,['rooms',saved.roomCode,'tokens','area-target'])).currentHp).toBe(100);await page.locator('#cancelSpellCastButton').click();await expect(page.locator('[data-saved-spell-area]')).toHaveCount(1);
 await setAreaTurn(page,saved.roomCode,2,'area-target');await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.filter(r=>r.status==='pending').length).toBe(1);
 const request=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.status==='pending');expect(request.damage[0].formula).toBe(profile.id==='moonbeam'?'3d10':'2d6');expect(request.damage[0].damageType).toBe(profile.id==='moonbeam'?'radiant':'cold');
 await page.reload();await expect(page.locator('#homebrewGodSmokeResult')).toContainText('SMOKE TEST PASS',{timeout:60000});await expect(page.locator('[data-saved-spell-area]')).toHaveCount(1);const persisted=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.filter(r=>r.status==='pending');expect(persisted).toHaveLength(1);expect(persisted[0].damage).toEqual(request.damage);
 if(!(await panel.evaluate(e=>e.open)))await panel.locator(':scope > summary').click();const card=panel.locator('[data-spell-outcome-id="'+request.id+'"]');if(profile.id==='moonbeam')await card.locator('[data-spell-outcome-field="outcome"]').selectOption('failed-save');await card.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens','area-target'])).currentHp).toBe(100-request.damage[0].total);
 if(profile.id==='moonbeam'){
  const area=panel.locator('[data-spell-area]');await area.locator('[data-spell-area-target]').selectOption('area-target');await area.locator('[data-spell-area-enter]').click();await expect(panel.locator('[data-spell-outcome-status]')).toContainText('already resolved');expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.filter(r=>r.status==='pending')).toHaveLength(0);
  await setAreaTurn(page,saved.roomCode,3,'effect-caster');const before=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellAreas[0].area;await area.locator('[data-spell-area-move]').click();const target=await page.locator('.hg-token[data-token-id="area-target"]').boundingBox();await page.mouse.click(target.x+target.width+40,target.y+target.height/2);await expect(panel.locator('[data-spell-outcome-status]')).toContainText('Moonbeam moved');await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellAreas[0].area.x).not.toBe(before.x);expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.filter(r=>r.status==='pending')).toHaveLength(0);
 }else{
  await setAreaTurn(page,saved.roomCode,3,'effect-caster');await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.filter(r=>r.status==='pending').length).toBe(1);const acid=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.status==='pending');expect(acid.save.ability).toBe('dex');expect(acid.damage[0].damageType).toBe('acid');const acidCard=panel.locator('[data-spell-outcome-id="'+acid.id+'"]');await acidCard.locator('[data-spell-outcome-field="outcome"]').selectOption('saved');await acidCard.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.filter(r=>r.status==='pending').length).toBe(0);expect((await record(page,['rooms',saved.roomCode,'tokens','area-target'])).currentHp).toBe(100-request.damage[0].total);
 }
 await openJourneySheet(page,saved.id);await page.locator('[data-character-sheet-tab="spells"]').click();await page.locator('[data-character-sheet-action="end-concentration"]').click();await expect(page.locator('[data-saved-spell-area]')).toHaveCount(0);
});

test('spell presets: a renamed catalog template travels through the library, character, and real cast results',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard',primaryLevel:5});const saved=await saveEffectCaster(page,context,{area:true});
 await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen('spellCreator'));const catalog=page.locator('#spellCreatorScreen [data-spell-preset-browser]');await catalog.locator(':scope > summary').click();await catalog.locator('[data-preset-search]').fill('Fireball');await catalog.locator('[data-preset-spell="fireball"] [data-use-spell-preset]').click();await expect(page.locator('#spellCreatorScreen [data-spell-field="name"]')).toHaveValue('Fireball Copy');await page.locator('#spellCreatorScreen [data-spell-field="name"]').fill('Cinder Globe');await page.locator('#spellCreatorScreen [data-spell-action="save"]').click();await expect(page.locator('#spellCreatorScreen [data-spell-status]')).toContainText('saved to My Library');const librarySpell=await page.evaluate(async({base,uid})=>{const {getFirestore,collection,getDocs}=await import(base+'firebase-firestore.js');const matches=(await getDocs(collection(getFirestore(),'users',uid,'spells'))).docs.map(d=>d.data()).filter(s=>s.name==='Cinder Globe');if(matches.length!==1)throw new Error('One save created '+matches.length+' copies.');return matches[0];},{base:firebase,uid:saved.uid});expect(librarySpell.behavior.presets).toEqual(['save-damage']);await page.locator('#spellCreatorScreen [data-spell-action="add-character"]').click();
 await expect(page.locator('#characterCreatorScreen')).toBeVisible();await page.locator('[data-cc-action="save-character"]').first().click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.customSpells?.some(s=>s.name==='Cinder Globe')).toBe(true);
 const copy=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.customSpells.find(s=>s.name==='Cinder Globe');expect(copy.id).not.toBe('fireball');expect(copy.behavior.presets).toEqual(['save-damage']);
 await record(page,['rooms',saved.roomCode,'tokens','preset-target'],{id:'preset-target',name:'Preset target',ownerUid:saved.uid,type:'enemy',sourceType:'manual',visibility:'shared',mapMode:'single',x:72,y:50,currentHp:100,maxHp:100,movementSpeed:30});
 await openJourneySheet(page,saved.id);await page.locator('[data-character-sheet-tab="spells"]').click();await page.locator('[data-sheet-spell-id="'+copy.id+'"] [data-character-sheet-action="target-spell"]').click();const select=page.locator('#spellCastingSlotSelect');await expect.poll(()=>select.locator('option').evaluateAll(options=>options.find(o=>!o.disabled&&o.value.startsWith('normal|3|'))?.value)).toBeTruthy();const value=await select.locator('option').evaluateAll(options=>options.find(o=>!o.disabled&&o.value.startsWith('normal|3|'))?.value);await select.selectOption(value);const target=await page.locator('.hg-token[data-token-id="preset-target"]').boundingBox();await page.mouse.click(target.x+target.width/2,target.y+target.height/2);await expect(page.locator('#confirmSpellCastButton')).toBeEnabled();await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');
 await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes?.some(r=>r.spellId===copy.id)).toBe(true);const request=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.spellId===copy.id);expect(request.damage[0].formula).toBe('8d6');expect(request.save.ability).toBe('dex');expect(request.save.success).toBe('half');expect(request.targets.some(t=>t.tokenId==='preset-target')).toBe(true);
 const panel=page.locator('#spellOutcomesPanel');if(!(await panel.evaluate(e=>e.open)))await panel.locator(':scope > summary').click();const card=panel.locator('[data-spell-outcome-id="'+request.id+'"]');for(const input of await card.locator('[data-spell-outcome-field="outcome"]').all())await input.selectOption('failed-save');await card.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens','preset-target'])).currentHp).toBe(100-request.damage[0].total);await page.locator('#cancelSpellCastButton').click();await page.reload();await expect(page.locator('#homebrewGodSmokeResult')).toContainText('SMOKE TEST PASS',{timeout:60000});expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.customSpells.find(s=>s.id===copy.id).behavior.presets).toEqual(['save-damage']);expect((await record(page,['rooms',saved.roomCode,'tokens','preset-target'])).currentHp).toBe(100-request.damage[0].total);
});

test('summon presets: Conjure Animals creates selected stat blocks and clears them after concentration ends',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'druid',primaryLevel:5});await chooseEffectSpell(page,'Conjure Animals','druid',{prepared:true});const saved=await saveEffectCaster(page,context,{area:true});
 await record(page,['rooms',saved.roomCode,'monsters','spell-wolf'],{id:'spell-wolf',roomCode:saved.roomCode,ownerUid:saved.uid,revision:1,name:'Spell Wolf',type:'beast',cr:.25,hp:11,ac:13,speed:'40 ft.',abilities:{dex:15}});
 await openJourneySheet(page,saved.id);await page.locator('[data-character-sheet-tab="spells"]').click();await page.locator('[data-sheet-spell-id="conjure-animals"] [data-character-sheet-action="target-spell"]').click();const slots=page.locator('#spellCastingSlotSelect');await expect.poll(()=>slots.locator('option').evaluateAll(options=>options.find(o=>!o.disabled&&o.value.startsWith('normal|3|')&&o.textContent.includes('Druid'))?.value)).toBeTruthy();const slot=await slots.locator('option').evaluateAll(options=>options.find(o=>!o.disabled&&o.value.startsWith('normal|3|')&&o.textContent.includes('Druid'))?.value);await slots.selectOption(slot);const map=await page.locator('#tokenLayer').boundingBox();await page.mouse.click(map.x+map.width*.6,map.y+map.height*.5);await expect(page.locator('#confirmSpellCastButton')).toBeEnabled();await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');
 const panel=page.locator('#spellOutcomesPanel');if(!(await panel.evaluate(e=>e.open)))await panel.locator(':scope > summary').click();await panel.locator('[data-spell-outcome-unit="$spell"][data-spell-outcome-field="formId"]').selectOption('spell-wolf');await panel.locator('[data-spell-outcome-unit="$spell"][data-spell-outcome-field="count"]').selectOption('4');await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellEntities?.length).toBe(4);
 await page.locator('#cancelSpellCastButton').click();const entities=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellEntities;await expect(page.locator('.hg-token').filter({hasText:'Spell Wolf'})).toHaveCount(4);await page.reload();await expect(page.locator('#homebrewGodSmokeResult')).toContainText('SMOKE TEST PASS',{timeout:60000});for(const entity of entities)expect((await record(page,['rooms',saved.roomCode,'tokens',entity.tokenId])).currentHp).toBe(11);
 await expect(page.locator('#roomCodeText')).toHaveText(saved.roomCode);await expect(page.locator('.hg-token[data-token-id="effect-caster"]')).toBeVisible();await openJourneySheet(page,saved.id);await page.locator('[data-character-sheet-tab="spells"]').click();await page.locator('[data-character-sheet-action="end-concentration"]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellEntities.filter(e=>e.status==='active').length).toBe(0);expect((await record(page,['rooms',saved.roomCode,'monsters','spell-wolf'])).hp).toBe(11);
});

test('transformation presets: Polymorph creates a real beast form and restores the saved original after reloading',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'bard',primaryLevel:8});await chooseEffectSpell(page,'Polymorph','bard',{known:true});const saved=await saveEffectCaster(page,context);
 await record(page,['rooms',saved.roomCode,'monsters','form-wolf'],{id:'form-wolf',roomCode:saved.roomCode,ownerUid:saved.uid,revision:1,name:'Form Wolf',type:'beast',cr:.25,hp:11,ac:13,speed:'40 ft.',abilities:{dex:15}});
 const original=await record(page,['rooms',saved.roomCode,'tokens','effect-caster']);await startEffectCast(page,saved,'polymorph',{caster:'bard',level:4});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');
 const panel=page.locator('#spellOutcomesPanel');if(!(await panel.evaluate(e=>e.open)))await panel.locator(':scope > summary').click();await panel.locator('[data-spell-outcome-unit="$spell"][data-spell-outcome-field="formId"]').selectOption('form-wolf');await panel.locator('[data-spell-outcome-field="outcome"]').selectOption('failed-save');await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens','effect-caster'])).currentHp).toBe(11);await page.locator('#cancelSpellCastButton').click();
 let token=await record(page,['rooms',saved.roomCode,'tokens','effect-caster']);expect(token.name).toBe('Form Wolf');expect(token.armorClass).toBe(13);expect(token.linkedCharacterId).toBeNull();expect((await record(page,['rooms',saved.roomCode,'monsters',token.linkedMonsterId])).hp).toBe(11);await openJourneySheet(page,saved.id);await page.locator('[data-character-sheet-tab="actions"]').click();await expect(page.getByText('Currently transformed.',{exact:false})).toBeVisible();await expect(page.locator('[data-character-sheet-action="damage"]')).toBeDisabled();
 await page.reload();await expect(page.locator('#roomCodeText')).toHaveText(saved.roomCode,{timeout:60000});await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen('battle'));await expect(page.locator('.hg-token[data-token-id="effect-caster"]')).toBeVisible();await expect(page.locator('.hg-token[data-token-id="effect-caster"]')).toHaveAttribute('data-linked-character-id','');expect((await record(page,['rooms',saved.roomCode,'tokens','effect-caster'])).linkedCharacterId).toBeNull();const results=page.locator('#spellOutcomesPanel');if(!(await results.evaluate(e=>e.open)))await results.locator(':scope > summary').click();await results.locator('[data-spell-entity-end]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens','effect-caster'])).linkedCharacterId).toBe(saved.id);token=await record(page,['rooms',saved.roomCode,'tokens','effect-caster']);expect(token.name).toBe(original.name);expect(token.currentHp).toBe((await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.currentHp);expect(token.spellForm).toBeNull();expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.activeSpellForm).toBeNull();
});

async function roomPatch(page,roomCode,patch){await page.evaluate(async({base,roomCode,patch})=>{const {getFirestore,doc,updateDoc}=await import(base+'firebase-firestore.js');await updateDoc(doc(getFirestore(),'rooms',roomCode),patch);},{base:firebase,roomCode,patch});}
async function openResultPanel(page){const panel=page.locator('#spellOutcomesPanel');await expect(panel).toBeVisible();if(!(await panel.evaluate(e=>e.open)))await panel.locator(':scope > summary').click();return panel;}
test('expanded presets: Mass Healing Word chooses several distinct creatures and applies a single saved healing roll',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{secondaryLevel:5});await chooseEffectSpell(page,'Mass Healing Word','cleric',{prepared:true});const saved=await saveEffectCaster(page,context);
 for(const [id,x]of [['heal-first',52],['heal-second',55]])await record(page,['rooms',saved.roomCode,'tokens',id],{id,name:id,ownerUid:saved.uid,type:'npc',visibility:'shared',mapMode:'single',x,y:50,currentHp:1,maxHp:60,movementSpeed:30});
 await startEffectCast(page,saved,'mass-healing-word',{caster:'cleric',level:3,targetId:'heal-first'});await page.locator('[data-spell-creature-target="heal-second"]').check();await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');const request=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.at(-1);expect(request.targets.map(t=>t.tokenId).sort()).toEqual(['heal-first','heal-second']);const panel=await openResultPanel(page);await panel.locator('[data-spell-outcome-apply]').click();for(const id of ['heal-first','heal-second'])await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens',id])).currentHp).toBe(1+request.healing[0].total);expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.slotUsage.normal[3]).toBe(1);
});
test('expanded presets: Prayer of Healing finishes timed casting, selects creatures and saves its outcome with one slot',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page);await chooseEffectSpell(page,'Prayer of Healing','cleric',{prepared:true});const saved=await saveEffectCaster(page,context);await record(page,['rooms',saved.roomCode,'tokens','prayer-friend'],{id:'prayer-friend',name:'Prayer friend',ownerUid:saved.uid,type:'npc',visibility:'shared',mapMode:'single',x:60,y:50,currentHp:1,maxHp:60,movementSpeed:30});
 await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen('battle'));await page.locator('.hg-token[data-token-id="effect-caster"]').click();await page.locator('#combatActionBar').getByRole('tab',{name:/^Spells/}).click();await page.locator('#combatActionBar [data-action-list]').getByRole('button',{name:/Prayer of Healing/}).click();await page.getByRole('button',{name:'Begin Casting',exact:true}).click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.longCasting?.requiredSeconds).toBe(600);const attempt=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.longCasting;await roomPatch(page,saved.roomCode,{worldTime:attempt.startedWorldTime+600});await expect(page.locator('[data-long-casting-command="continue"]')).toBeEnabled();await page.locator('[data-long-casting-command="continue"]').click();const target=await page.locator('.hg-token[data-token-id="prayer-friend"]').boundingBox();await page.mouse.click(target.x+target.width/2,target.y+target.height/2);await expect(page.locator('#confirmSpellCastButton')).toBeEnabled();await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');const actor=await record(page,['rooms',saved.roomCode,'characters',saved.id]);expect(actor.combat.longCasting.status).toBe('completed');expect(actor.magic.slotUsage.normal[2]).toBe(1);expect(actor.combat.spellOutcomes.at(-1).healing[0].formula).toBe('2d8 + 4');const panel=await openResultPanel(page);await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens','prayer-friend'])).currentHp).toBe(1+actor.combat.spellOutcomes.at(-1).healing[0].total);
});
test('expanded presets: Spirit Guardians remembers exclusions and follows its caster while movement and turns queue damage once',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{secondaryLevel:5});await chooseEffectSpell(page,'Spirit Guardians','cleric',{prepared:true});const saved=await saveEffectCaster(page,context,{area:true});for(const [id,x]of [['guardian-target',25],['guardian-friend',27]])await record(page,['rooms',saved.roomCode,'tokens',id],{id,name:id,ownerUid:saved.uid,type:'npc',visibility:'shared',mapMode:'single',x,y:50,currentHp:100,maxHp:100,movementSpeed:30});
 await startEffectCast(page,saved,'spirit-guardians',{caster:'cleric',level:3});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');const panel=await openResultPanel(page);await panel.locator('[data-spell-outcome-unit="$spell"][data-spell-outcome-field="damageType"]').selectOption('necrotic');await panel.getByText('Creatures excluded from this aura',{exact:true}).click();await panel.locator('[data-spell-area-exclude="guardian-friend"]').check();await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellAreas?.length).toBe(1);await page.locator('#cancelSpellCastButton').click();const zone=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellAreas[0];expect(zone.excludedTargets).toContain('guardian-friend');expect(zone.damageType).toBe('necrotic');
 await roomPatch(page,saved.roomCode,{initiativeState:{combatActive:true,currentCombatantId:'effect-caster',turnCounter:1,roundNumber:1,initiativeOrder:[{tokenId:'effect-caster',name:'Caster',initiativeRoll:15,initiativeBonus:0},{tokenId:'guardian-target',name:'Target',initiativeRoll:10,initiativeBonus:0}]}});await roomPatch(page,saved.roomCode,{'initiativeState.currentCombatantId':'guardian-target','initiativeState.turnCounter':2});await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.filter(r=>r.status==='pending').length).toBe(1);let pending=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.status==='pending');expect(pending.damage[0].damageType).toBe('necrotic');await openResultPanel(page);await panel.locator('[data-spell-outcome-field="outcome"]').selectOption('failed-save');await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens','guardian-target'])).currentHp).toBe(100-pending.damage[0].total);
 const caster=await record(page,['rooms',saved.roomCode,'tokens','effect-caster']);await record(page,['rooms',saved.roomCode,'tokens','effect-caster'],{...caster,x:60});await roomPatch(page,saved.roomCode,{'initiativeState.currentCombatantId':'effect-caster','initiativeState.turnCounter':3});await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellAreas[0].area.x).toBe(60);expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.filter(r=>r.status==='pending').length).toBe(0);const target=await record(page,['rooms',saved.roomCode,'tokens','guardian-target']);await record(page,['rooms',saved.roomCode,'tokens','guardian-target'],{...target,x:65});await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.filter(r=>r.status==='pending').length).toBe(1);pending=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.status==='pending');expect(pending.areaTrigger.phase).toBe('enter');expect((await record(page,['rooms',saved.roomCode,'tokens','guardian-friend'])).currentHp).toBe(100);
});

for(const hazard of [
 {id:'create-bonfire',name:'Create Bonfire',primary:'wizard',primaryLevel:3,secondaryLevel:3,caster:'wizard',known:true,level:0,kind:'cantrip',formula:'2d8',targets:1},
 {id:'insect-plague',name:'Insect Plague',primary:'bard',primaryLevel:3,secondaryLevel:9,caster:'cleric',prepared:true,level:6,kind:'normal',formula:'5d10',targets:2},
 {id:'incendiary-cloud',name:'Incendiary Cloud',primary:'wizard',primaryLevel:15,secondaryLevel:3,caster:'wizard',known:true,prepared:true,level:8,kind:'normal',formula:'10d8',targets:2}
])test('persistent hazards: '+hazard.name+' captures appearance damage once and keeps it through reloading',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,hazard);await chooseEffectSpell(page,hazard.name,hazard.caster,hazard);const saved=await saveEffectCaster(page,context,{area:true});for(let i=0;i<hazard.targets;i++){const id=i?'hazard-second':'area-target';await record(page,['rooms',saved.roomCode,'tokens',id],{id,name:id,ownerUid:saved.uid,type:'enemy',visibility:'shared',mapMode:'single',x:i?68:60,y:35,currentHp:200,maxHp:200,movementSpeed:30});}
 await startEffectCast(page,saved,hazard.id,{caster:hazard.caster,level:hazard.level,kind:hazard.kind,targetId:'area-target'});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');const placement=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.status==='pending');expect(placement.areaInitialDamage[0].formula).toBe(hazard.formula);const panel=await openResultPanel(page);await expect(panel).toContainText('appearance damage');await panel.locator('[data-spell-outcome-id="'+placement.id+'"] [data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.status==='pending')?.areaTrigger?.phase).toBe('cast');const pending=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.status==='pending');expect(pending.targets).toHaveLength(hazard.targets);expect(pending.damage).toEqual(placement.areaInitialDamage);expect((await record(page,['rooms',saved.roomCode,'tokens','area-target'])).currentHp).toBe(200);await page.locator('#cancelSpellCastButton').click();await page.reload();await expect(page.locator('#roomCodeText')).toHaveText(saved.roomCode,{timeout:60000});await expect(page.locator('[data-saved-spell-area]')).toHaveCount(1);if(hazard.id==='create-bonfire')await expect(page.locator('[data-saved-spell-area]')).toHaveCSS('border-radius','3px');const persisted=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.filter(r=>r.status==='pending');expect(persisted).toHaveLength(1);expect(persisted[0].damage).toEqual(pending.damage);const results=await openResultPanel(page);const card=results.locator('[data-spell-outcome-id="'+pending.id+'"]');for(const save of await card.locator('[data-spell-outcome-field="outcome"]').all())await save.selectOption('failed-save');await card.locator('[data-spell-outcome-apply]').click();for(const target of pending.targets)await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens',target.tokenId])).currentHp).toBe(200-pending.damage[0].total);expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellAreas[0].status).toBe('active');
});
test('persistent hazards: Flaming Sphere moves and rams with one bonus action and rejects another move that turn',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'druid'});await chooseEffectSpell(page,'Flaming Sphere','druid',{prepared:true});const saved=await saveEffectCaster(page,context,{area:true});await record(page,['rooms',saved.roomCode,'tokens','area-target'],{id:'area-target',name:'Sphere target',ownerUid:saved.uid,type:'enemy',visibility:'shared',mapMode:'single',x:60,y:35,currentHp:200,maxHp:200,movementSpeed:30});await setAreaTurn(page,saved.roomCode,1,'effect-caster');await openJourneySheet(page,saved.id);await page.locator('[data-character-sheet-tab="spells"]').click();await page.locator('[data-sheet-spell-id="flaming-sphere"] [data-character-sheet-action="target-spell"]').click();const slots=page.locator('#spellCastingSlotSelect');await expect.poll(()=>slots.locator('option').evaluateAll(options=>options.find(o=>!o.disabled&&o.value.startsWith('normal|2|')&&o.textContent.includes('Druid'))?.value)).toBeTruthy();const slot=await slots.locator('option').evaluateAll(options=>options.find(o=>!o.disabled&&o.value.startsWith('normal|2|')&&o.textContent.includes('Druid'))?.value);expect(slot).toBeTruthy();await slots.selectOption(slot);const map=await page.locator('#tokenLayer').boundingBox();await page.mouse.click(map.x+map.width*.45,map.y+map.height*.35);await expect(page.locator('#confirmSpellCastButton')).toBeEnabled();await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');const panel=await openResultPanel(page);await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellAreas?.length).toBe(1);await page.locator('#cancelSpellCastButton').click();await openResultPanel(page);const area=panel.locator('[data-spell-area]');await area.locator('[data-spell-area-ram-target]').selectOption('area-target');await area.locator('[data-spell-area-move]').click();let target=await page.locator('.hg-token[data-token-id="area-target"]').boundingBox();await page.mouse.click(target.x+target.width/2,target.y+target.height/2);await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.status==='pending')?.areaTrigger?.phase).toBe('ram');expect((await record(page,['rooms',saved.roomCode,'combatTurns','effect-caster'])).bonusActionsRemaining).toBe(0);const pending=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.status==='pending');expect(pending.damage[0].formula).toBe('2d6');await panel.locator('[data-spell-outcome-field="outcome"]').selectOption('failed-save');await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens','area-target'])).currentHp).toBe(200-pending.damage[0].total);const position=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellAreas[0].area;await area.locator('[data-spell-area-move]').click();target=await page.locator('.hg-token[data-token-id="area-target"]').boundingBox();await page.mouse.click(target.x+target.width+30,target.y+target.height/2);await expect(panel.locator('[data-spell-outcome-status]')).toContainText('No Bonus Action');expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellAreas[0].area).toEqual(position);expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.slotUsage.normal[2]).toBe(1);
});

for(const rider of [{id:'ray-of-frost',name:'Ray of Frost',text:'Speed reduced by 10 feet'},{id:'shocking-grasp',name:'Shocking Grasp',text:'Cannot take reactions'}])test('timed hit effects: '+rider.name+' applies its secondary rule, survives reload and ends on caster turn',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard'});await chooseEffectSpell(page,rider.name,'wizard',{known:true});await chooseEffectSpell(page,'Shield','wizard',{known:true,prepared:true});const saved=await saveEffectCaster(page,context);
 const original=await record(page,['rooms',saved.roomCode,'characters',saved.id]);await record(page,['rooms',saved.roomCode,'characters','rider-victim'],{...original,id:'rider-victim',identity:{...original.identity,name:'Rider target'},combat:{...original.combat,currentHp:80,maxHp:80,spellOutcomes:[],effectConditions:{},concentration:null}});
 await record(page,['rooms',saved.roomCode,'tokens','area-target'],{id:'area-target',name:'Rider target',ownerUid:saved.uid,linkedCharacterId:'rider-victim',type:'player',sourceType:'character',visibility:'shared',mapMode:'single',x:52,y:50,currentHp:80,maxHp:80,movementSpeed:30});await setAreaTurn(page,saved.roomCode,1);
 await startEffectCast(page,saved,rider.id,{caster:'wizard',level:0,kind:'cantrip',targetId:'area-target'});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');const panel=await openResultPanel(page);await expect(panel).toContainText(rider.text);await panel.locator('[data-spell-outcome-field="outcome"]').selectOption('hit');await panel.locator('[data-attack-roll-options] > summary').click();await panel.locator('[data-record-external-attack]').click();await expect(panel.locator('[data-reaction-window]')).toBeVisible();await panel.locator('[data-reaction-action="pass"]').click();await expect(panel.locator('[data-reaction-window]')).toHaveCount(0);await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>Object.keys((await record(page,['rooms',saved.roomCode,'tokens','area-target'])).effectConditions||{}).length).toBe(1);await page.locator('#cancelSpellCastButton').click();
 await page.reload();await expect(page.locator('#roomCodeText')).toHaveText(saved.roomCode,{timeout:60000});await expect(page.locator('.hg-token[data-token-id="area-target"]')).toBeVisible();
 if(rider.id==='ray-of-frost'){
  await setAreaTurn(page,saved.roomCode,2,'area-target');await expect.poll(async()=>(await record(page,['rooms',saved.roomCode])).movementState?.baseSpeed).toBe(20);expect((await record(page,['rooms',saved.roomCode])).movementState.movementRemaining).toBe(20);
 }else{
  await page.locator('.hg-token[data-token-id="area-target"]').press('Enter');const bar=page.locator('#combatActionBar');await bar.getByRole('tab',{name:/^Spells/}).click();const shield=bar.getByRole('button',{name:/^Shield\./});await expect(shield).toBeDisabled();await expect(shield).toHaveAttribute('title',/prevents reactions/);
  expect((await record(page,['rooms',saved.roomCode,'characters','rider-victim'])).magic.slotUsage.normal[1]||0).toBe(0);
 }
 await setAreaTurn(page,saved.roomCode,3,'effect-caster');await expect.poll(async()=>Object.keys((await record(page,['rooms',saved.roomCode,'characters','rider-victim'])).combat.effectConditions||{}).length).toBe(0);
 if(rider.id==='ray-of-frost'){await setAreaTurn(page,saved.roomCode,4,'area-target');await expect.poll(async()=>(await record(page,['rooms',saved.roomCode])).movementState?.baseSpeed).toBe(30);}else{await page.locator('.hg-token[data-token-id="area-target"]').press('Enter');const bar=page.locator('#combatActionBar');await bar.getByRole('tab',{name:/^Spells/}).click();await expect(bar.getByRole('button',{name:/^Shield\./})).toBeEnabled();}
});

test('secondary effects: Chill Touch prevents healing from spells and the character sheet until its caster turn',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard'});await chooseEffectSpell(page,'Chill Touch','wizard',{known:true});await chooseEffectSpell(page,'Cure Wounds','cleric',{prepared:true});const saved=await saveEffectCaster(page,context),original=await record(page,['rooms',saved.roomCode,'characters',saved.id]),maximum=original.combat.maxHp;await record(page,['rooms',saved.roomCode,'characters','healing-victim'],{...original,id:'healing-victim',identity:{...original.identity,name:'Healing target'},creatureType:'humanoid',combat:{...original.combat,currentHp:maximum,maxHp:maximum,temporaryHp:0,spellOutcomes:[],effectConditions:{},concentration:null}});await record(page,['rooms',saved.roomCode,'tokens','area-target'],{id:'area-target',name:'Healing target',ownerUid:saved.uid,linkedCharacterId:'healing-victim',type:'player',sourceType:'character',visibility:'shared',mapMode:'single',x:52,y:50,currentHp:maximum,maxHp:maximum,movementSpeed:30});await setAreaTurn(page,saved.roomCode,1);
 await startEffectCast(page,saved,'chill-touch',{caster:'wizard',level:0,kind:'cantrip',targetId:'area-target'});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');const panel=await openResultPanel(page);await expect(panel).toContainText('Cannot regain hit points');await panel.locator('[data-spell-outcome-field="outcome"]').selectOption('hit');await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>Object.keys((await record(page,['rooms',saved.roomCode,'characters','healing-victim'])).combat.spellHealingBlocks||{}).length).toBe(1);await page.locator('#cancelSpellCastButton').click();const hp=(await record(page,['rooms',saved.roomCode,'characters','healing-victim'])).combat.currentHp;
 await openJourneySheet(page,'healing-victim');await expect(page.locator('[data-character-sheet-action="heal"]')).toBeDisabled();await expect(page.getByText('Healing is prevented by Chill Touch.',{exact:true})).toBeVisible();
 await setAreaTurn(page,saved.roomCode,2,'area-target');await startEffectCast(page,{...saved,id:'healing-victim'},'cure-wounds',{caster:'cleric',level:1,targetId:'area-target'});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');await openResultPanel(page);await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters','healing-victim'])).magic.slotUsage.normal[1]).toBe(1);expect((await record(page,['rooms',saved.roomCode,'characters','healing-victim'])).combat.currentHp).toBe(hp);await page.locator('#cancelSpellCastButton').click();
 await setAreaTurn(page,saved.roomCode,3,'effect-caster');await expect.poll(async()=>Object.keys((await record(page,['rooms',saved.roomCode,'characters','healing-victim'])).combat.spellHealingBlocks||{}).length).toBe(0);await openJourneySheet(page,'healing-victim');await expect(page.locator('[data-character-sheet-action="heal"]')).toBeEnabled();await page.locator('[data-character-sheet-input="hp-amount"]').fill('5');await page.locator('[data-character-sheet-action="heal"]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters','healing-victim'])).combat.currentHp).toBe(Math.min(maximum,hp+5));
});

test('condition rolls: a spell attack records real d20s, survives reload and applies its saved outcome once',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard'});await chooseEffectSpell(page,'Fire Bolt','wizard',{known:true});const saved=await saveEffectCaster(page,context);await record(page,['rooms',saved.roomCode,'tokens','roll-target'],{id:'roll-target',name:'Roll target',ownerUid:saved.uid,type:'enemy',sourceType:'manual',visibility:'shared',mapMode:'single',x:60,y:50,currentHp:100,maxHp:100,armorClass:12});await startEffectCast(page,saved,'fire-bolt',{caster:'wizard',level:0,kind:'cantrip',targetId:'roll-target'});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');let panel=await openResultPanel(page);await panel.locator('[data-attack-roll-options] > summary').click();await panel.locator('[data-attack-roll-context="nearbyThreat"]').selectOption('false');await panel.locator('[data-record-attack-roll]').click();await expect.poll(async()=>Boolean((await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[0].attackRolls?.['roll-target'])).toBe(true);const request=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[0],roll=request.attackRolls['roll-target'];expect(roll.dice).toHaveLength(2);expect(roll.total).toBe(roll.natural+roll.bonus);await page.locator('#cancelSpellCastButton').click();await page.reload();await expect(page.locator('#roomCodeText')).toHaveText(saved.roomCode,{timeout:60000});panel=await openResultPanel(page);await expect(panel).toContainText('Recorded attack roll');await panel.locator('[data-spell-outcome-apply]').click();const damage=roll.outcome==='miss'?0:request.damage[0].total+(roll.outcome==='critical'?request.damage[0].criticalBonus:0);await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens','roll-target'])).currentHp).toBe(100-damage);expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[0].attackRolls['roll-target']).toEqual(roll);
});

test('next-attack effects: Guiding Bolt survives reloading and requires acknowledgment for an external miss',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard'});await chooseEffectSpell(page,'Fire Bolt','wizard',{known:true});await chooseEffectSpell(page,'Guiding Bolt','cleric',{prepared:true});const saved=await saveEffectCaster(page,context);
 await record(page,['rooms',saved.roomCode,'tokens','area-target'],{id:'area-target',name:'Guided target',ownerUid:saved.uid,type:'enemy',sourceType:'manual',visibility:'shared',mapMode:'single',x:52,y:50,currentHp:100,maxHp:100,armorClass:12,movementSpeed:30});await setAreaTurn(page,saved.roomCode,1);
 await startEffectCast(page,saved,'guiding-bolt',{caster:'cleric',level:1,kind:'normal',targetId:'area-target'});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');let panel=await openResultPanel(page);await expect(panel).toContainText('Advantage on the next attack');await panel.locator('[data-spell-outcome-field="outcome"]').selectOption('hit');await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>Object.keys((await record(page,['rooms',saved.roomCode,'tokens','area-target'])).effectConditions||{}).length).toBe(1);await page.locator('#cancelSpellCastButton').click();
 await setAreaTurn(page,saved.roomCode,2,'area-target');await setAreaTurn(page,saved.roomCode,3);await page.reload();await expect(page.locator('#roomCodeText')).toHaveText(saved.roomCode,{timeout:60000});
 await startEffectCast(page,saved,'fire-bolt',{caster:'wizard',level:0,kind:'cantrip',targetId:'area-target'});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');panel=await openResultPanel(page);await expect(panel.getByText('I rolled this attack using: Guiding Bolt.',{exact:false})).toBeVisible();await panel.locator('[data-spell-outcome-field="outcome"]').selectOption('miss');await panel.locator('[data-spell-outcome-apply]').click();await expect(panel.locator('[data-spell-outcome-status]')).toContainText('Confirm that this external attack');expect(Object.keys((await record(page,['rooms',saved.roomCode,'tokens','area-target'])).effectConditions)).toHaveLength(1);
 const hp=(await record(page,['rooms',saved.roomCode,'tokens','area-target'])).currentHp;await panel.locator('[data-spell-outcome-field="acknowledgeModifiers"]').check();await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>Object.keys((await record(page,['rooms',saved.roomCode,'tokens','area-target'])).effectConditions||{}).length).toBe(0);const actor=await record(page,['rooms',saved.roomCode,'characters',saved.id]),request=actor.combat.spellOutcomes.find(r=>r.spellId==='fire-bolt');expect(request.attackRolls['area-target'].external).toBe(true);expect(request.attackRolls['area-target'].outcome).toBe('miss');expect((await record(page,['rooms',saved.roomCode,'tokens','area-target'])).currentHp).toBe(hp);
});

test('next-attack effects: sheet and combat-bar weapons queue the same saved attack workflow',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard'}),saved=await saveEffectCaster(page,context),actor=await record(page,['rooms',saved.roomCode,'characters',saved.id]);await record(page,['rooms',saved.roomCode,'characters',saved.id],{...actor,equipment:{...actor.equipment,items:[...(actor.equipment?.items||[]),{id:'test-bow',name:'Test Bow',category:'weapon',equipped:true,ranged:true,attackBonus:6,damageDice:'1d6',quantity:1}]},revision:actor.revision+1});await record(page,['rooms',saved.roomCode,'tokens','area-target'],{id:'area-target',name:'Weapon target',ownerUid:saved.uid,type:'enemy',sourceType:'manual',visibility:'shared',mapMode:'single',x:60,y:50,currentHp:100,maxHp:100,armorClass:12,movementSpeed:30});await setAreaTurn(page,saved.roomCode,1);
 await openJourneySheet(page,saved.id);await page.locator('[data-character-sheet-tab="actions"]').click();await page.locator('[data-character-sheet-action="use-combat-action"][data-combat-action-key="test-bow:action"]').click();await page.locator('.hg-token[data-token-id="area-target"]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes?.length).toBe(1);let request=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[0];expect(request.rollOnly).toBe(true);expect(request.attackCategory).toBe('weapon');expect(request.attack.type).toBe('ranged');expect(request.attack.bonus).toBe(6);expect((await record(page,['rooms',saved.roomCode,'combatTurns','effect-caster'])).actionsRemaining).toBe(0);
 let panel=await openResultPanel(page);await panel.locator('[data-spell-outcome-field="outcome"]').selectOption('miss');await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[0].status).toBe('applied');await setAreaTurn(page,saved.roomCode,2,'area-target');await setAreaTurn(page,saved.roomCode,3);await page.locator('.hg-token[data-token-id="effect-caster"]').click();const bar=page.locator('#combatActionBar');await bar.getByRole('tab',{name:/Weapons/}).click();await bar.getByRole('button',{name:/Test Bow/}).click();await page.locator('.hg-token[data-token-id="area-target"]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes?.length).toBe(2);request=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[1];expect(request.attackCategory).toBe('weapon');expect(request.attack.type).toBe('ranged');expect((await record(page,['rooms',saved.roomCode,'tokens','area-target'])).currentHp).toBe(100);
});

test('condition saves: automatic failures are recorded, survive reload and drive the saved spell result',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard'});await chooseEffectSpell(page,'Sacred Flame','cleric',{known:true});const saved=await saveEffectCaster(page,context);await record(page,['rooms',saved.roomCode,'tokens','area-target'],{id:'area-target',name:'Paralyzed target',ownerUid:saved.uid,type:'enemy',sourceType:'manual',visibility:'shared',mapMode:'single',x:60,y:50,currentHp:100,maxHp:100,conditions:['paralyzed']});await startEffectCast(page,saved,'sacred-flame',{caster:'cleric',level:0,kind:'cantrip'});await page.locator('#cancelSpellCastButton').click();
 await startEffectCast(page,saved,'sacred-flame',{caster:'cleric',level:0,kind:'cantrip',targetId:'area-target'});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');let panel=await openResultPanel(page);await panel.locator('[data-save-roll-options] > summary').click();await panel.locator('[data-record-saving-throw]').click();await expect.poll(async()=>Boolean((await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[0].saveRolls?.['area-target'])).toBe(true);const request=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[0];expect(request.saveRolls['area-target'].mode).toBe('automatic-failure');expect(request.saveRolls['area-target'].bonus).toBeNull();await page.locator('#cancelSpellCastButton').click();await page.reload();await expect(page.locator('#roomCodeText')).toHaveText(saved.roomCode,{timeout:60000});panel=await openResultPanel(page);await expect(panel).toContainText('Recorded saving throw');await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'tokens','area-target'])).currentHp).toBe(100-request.damage[0].total);
});

test('condition saves: unknown bonuses ask the DM and saved corrections keep an automatic-failure reason',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard'});await chooseEffectSpell(page,'Sacred Flame','cleric',{known:true});const saved=await saveEffectCaster(page,context);await record(page,['rooms',saved.roomCode,'tokens','area-target'],{id:'area-target',name:'Unknown save target',ownerUid:saved.uid,type:'enemy',sourceType:'manual',visibility:'shared',mapMode:'single',x:60,y:50,currentHp:100,maxHp:100});await startEffectCast(page,saved,'sacred-flame',{caster:'cleric',level:0,kind:'cantrip',targetId:'area-target'});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');let panel=await openResultPanel(page);await panel.locator('[data-save-roll-options] > summary').click();await panel.locator('[data-record-saving-throw]').click();await expect(panel.locator('[data-spell-outcome-status]')).toContainText('Confirm the target saving throw bonus');await panel.locator('[data-spell-outcome-field="saveBonus"]').fill('2');await panel.locator('[data-record-saving-throw]').click();await expect.poll(async()=>Boolean((await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[0].saveRolls?.['area-target'])).toBe(true);const request=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[0];expect(request.saveRolls['area-target'].bonus).toBe(2);await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[0].status).toBe('applied');await page.locator('#cancelSpellCastButton').click();
 const target=await record(page,['rooms',saved.roomCode,'tokens','area-target']);await record(page,['rooms',saved.roomCode,'tokens','area-target'],{...target,conditions:['paralyzed']});await startEffectCast(page,saved,'sacred-flame',{caster:'cleric',level:0,kind:'cantrip',targetId:'area-target'});await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');panel=await openResultPanel(page);await panel.locator('[data-spell-outcome-field="outcome"]').selectOption('saved');await panel.locator('[data-spell-outcome-apply]').click();await expect(panel.locator('[data-spell-outcome-status]')).toContainText('override reason');await panel.locator('[data-spell-outcome-field="overrideAutomaticFailure"]').check();await panel.locator('[data-spell-outcome-field="overrideReason"]').fill('Campaign exception');await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[1].status).toBe('applied');const result=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes[1];expect(result.results[0].results[0].saveRuleNote).toContain('Campaign exception');
});


test('prone movement: Stand Up pays once, player cancellation costs nothing and a reconnected DM completes saved intent',async({browser})=>{
 test.setTimeout(180000);
 const dmContext=await browser.newContext({viewport:{width:1600,height:1000}}),playerContext=await browser.newContext({viewport:{width:1600,height:1000}}),dm=await dmContext.newPage(),player=await playerContext.newPage();
 try{
  for(const p of [dm,player])await p.route('https://example.test/standing-map.svg',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"><rect width="1600" height="1000" fill="#334455"/></svg>'}));
  await signIn(dm,'Standing DM');const owner=await signIn(player,'Standing player');await dm.locator('#roomNameInput').fill('Standing regression');await dm.locator('#createRoomButton').click();await expect(dm.locator('#roomCodeText')).toHaveText(/^[A-Z0-9]+-[A-Z0-9]+$/);const roomCode=(await dm.locator('#roomCodeText').textContent()).trim(),room=['rooms',roomCode];await player.locator('#joinRoomCodeInput').fill(roomCode);await player.locator('#joinRoomButton').click();await expect(player.locator('#roomDashboardScreen')).toBeVisible();
  await record(player,[...room,'characters','standing-hero'],{roomCode,ownerUid:owner,revision:1,schemaVersion:13,identity:{name:'Standing hero'},combat:{maxHp:20,currentHp:20,conditions:['prone']}});
  await record(dm,[...room,'tokens','standing-token'],{id:'standing-token',name:'Standing hero',ownerUid:owner,linkedCharacterId:'standing-hero',type:'player',sourceType:'character',visibility:'shared',mapMode:'single',x:50,y:50,currentHp:20,maxHp:20,movementSpeed:30,conditions:['prone']});
  await dm.evaluate(async({base,roomCode})=>{const {getFirestore,doc,updateDoc}=await import(base+'firebase-firestore.js'),{synchronizeMovementState}=await import('/combat/movementSystem.js');const initiativeState={combatActive:true,roundNumber:1,turnCounter:1,currentCombatantId:'standing-token',initiativeOrder:[{tokenId:'standing-token',name:'Standing hero',totalInitiative:20,baseSpeed:30}]};await updateDoc(doc(getFirestore(),'rooms',roomCode),{currentMap:{id:'standing-map',name:'Standing map',url:'https://example.test/standing-map.svg'},initiativeState,movementState:synchronizeMovementState({},initiativeState,{activeToken:{id:'standing-token',movementSpeed:30,x:50,y:50}})});},{base:firebase,roomCode});
  for(const p of [dm,player])await p.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen('battle'));
  const bar=p=>p.locator('#combatActionBar'),stand=p=>bar(p).getByRole('button',{name:/^Stand Up[. ]/}),cancel=p=>bar(p).getByRole('button',{name:/^Cancel Standing[. ]/});
  await dm.locator('.hg-token[data-token-id="standing-token"]').click();await expect(stand(dm)).toBeEnabled();
  const initiativePanel=dm.locator('#battleInitiativePanel');if(!(await initiativePanel.evaluate(e=>e.open)))await initiativePanel.locator(':scope > summary').click();const movementPanel=initiativePanel.locator('[data-movement-panel]'),box=await dm.locator('.hg-token[data-token-id="standing-token"]').boundingBox();await dm.mouse.move(box.x+box.width/2,box.y+box.height/2);await dm.mouse.down();await dm.mouse.move(box.x+box.width/2+32,box.y+box.height/2,{steps:5});await dm.mouse.up();await expect(movementPanel.locator('[data-movement-proposed]')).toContainText('costs');const preview=await dm.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.getMovementTestState().pendingMovement);expect(preview.costMultiplier).toBe(2);expect(preview.costFeet).toBe(preview.distanceFeet*2);await movementPanel.locator('[data-movement-action="confirm"]').click();await expect.poll(async()=>(await record(player,room)).movementState.movementSpent).toBe(preview.costFeet);await dm.locator('.hg-token[data-token-id="standing-token"]').click();const economyBefore=await record(dm,[...room,'combatTurns','standing-token']);await stand(dm).click();await expect.poll(async()=>(await record(player,room)).movementState.movementSpent).toBe(preview.costFeet+15);await expect(stand(dm)).toBeDisabled();expect((await record(player,[...room,'characters','standing-hero'])).combat.conditions).toEqual([]);expect((await record(dm,[...room,'combatTurns','standing-token']))?.actionsRemaining).toBe(economyBefore?.actionsRemaining);
  // Reapply prone, with a separate zero-speed condition, to exercise the reason.
  const reset=async(conditions)=>dm.evaluate(async({base,room,conditions})=>{const {getFirestore,doc,getDoc,updateDoc}=await import(base+'firebase-firestore.js'),db=getFirestore(),ref=doc(db,...room,'characters','standing-hero'),a=(await getDoc(ref)).data();await updateDoc(ref,{'combat.conditions':conditions,revision:a.revision+1});await updateDoc(doc(db,...room,'tokens','standing-token'),{conditions});await updateDoc(doc(db,...room),{'movementState.movementSpent':0,'movementState.movementRemaining':30});},{base:firebase,room,conditions});
  await reset(['prone','grappled']);await expect(stand(dm)).toBeDisabled();await expect(stand(dm)).toHaveAttribute('title',/speed is zero/);await reset(['prone']);await expect(stand(dm)).toBeEnabled();
  const dmUrl=dm.url();await dm.goto('about:blank');await player.locator('.hg-token[data-token-id="standing-token"]').click();await expect(stand(player)).toBeEnabled();await stand(player).click();await expect(cancel(player)).toBeVisible();await expect.poll(async()=>(await record(player,[...room,'characters','standing-hero'])).combat.standRequests.filter(r=>r.status==='pending').length).toBe(1);await cancel(player).click();await expect(cancel(player)).toHaveCount(0);expect((await record(player,room)).movementState.movementSpent).toBe(0);expect((await record(player,[...room,'tokens','standing-token'])).conditions).toContain('prone');
  await stand(player).click();await expect(cancel(player)).toBeVisible();await dm.goto(dmUrl);await expect(dm.locator('#homebrewGodSmokeResult')).toContainText('SMOKE TEST PASS',{timeout:60000});await expect.poll(async()=>(await record(player,room)).movementState.movementSpent,{timeout:30000}).toBe(15);await expect(cancel(player)).toHaveCount(0);await expect(stand(player)).toBeDisabled();await expect(bar(player).locator('[data-action-status]')).toContainText('Stood up using 15 feet');await player.reload();await expect(player.locator('#homebrewGodSmokeResult')).toContainText('SMOKE TEST PASS',{timeout:60000});expect((await record(player,room)).movementState.movementSpent).toBe(15);expect((await record(player,[...room,'characters','standing-hero'])).combat.standRequests.filter(r=>r.status==='applied').length).toBe(2);
 }finally{await dmContext.close();await playerContext.close();}
});


test('roll buffs: Bless and Bane travel through casting, recorded attacks and saves, reload and concentration cleanup',async({page})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard'});for(const name of ['Bless','Bane'])await chooseEffectSpell(page,name,'cleric',{prepared:true});await chooseEffectSpell(page,'Fire Bolt','wizard',{known:true});await chooseEffectSpell(page,'Sacred Flame','cleric',{known:true});const saved=await saveEffectCaster(page,context),room=['rooms',saved.roomCode],original=await record(page,[...room,'characters',saved.id]);
 await record(page,[...room,'characters','buff-target'],{...original,id:'buff-target',identity:{...original.identity,name:'Buff target'},combat:{...original.combat,currentHp:original.combat.maxHp,maxHp:original.combat.maxHp,temporaryHp:100,spellOutcomes:[],concentration:null,effectConditions:{}}});await record(page,[...room,'tokens','area-target'],{id:'area-target',name:'Buff target',ownerUid:saved.uid,linkedCharacterId:'buff-target',type:'player',sourceType:'character',visibility:'shared',mapMode:'single',x:55,y:50,currentHp:original.combat.maxHp,maxHp:original.combat.maxHp,armorClass:12,movementSpeed:30});
 await startEffectCast(page,saved,'bless',{level:1});
 const authToken=await page.evaluate(async base=>(await import(base+'firebase-auth.js')).getAuth().currentUser.getIdToken(),firebase);let injected=false;
 await page.route('**/documents:commit*',async route=>{const payload=route.request().postDataJSON();if(!injected&&payload?.writes?.some(w=>w.update?.name.endsWith('/characters/'+saved.id))){injected=true;const url='http://127.0.0.1:8080/v1/projects/homebrewgd/databases/(default)/documents/rooms/'+saved.roomCode+'/characters/'+saved.id,headers={'Authorization':'Bearer '+authToken,'Content-Type':'application/json'},current=await fetch(url,{headers}).then(r=>r.json()),revision=Number(current.fields.revision.integerValue)+1,response=await fetch(url+'?updateMask.fieldPaths=revision&updateMask.fieldPaths=combat.temporaryHp',{method:'PATCH',headers,body:JSON.stringify({fields:{revision:{integerValue:String(revision)},combat:{mapValue:{fields:{temporaryHp:{integerValue:'1'}}}}}})});expect(response.ok).toBe(true);}await route.continue();});
 await page.locator('#confirmSpellCastButton').click();await awaitCastConfirmed(page,saved,'bless');expect(injected).toBe(true);expect((await record(page,[...room,'characters',saved.id])).combat.temporaryHp).toBe(1);let panel=await openResultPanel(page);await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>Object.keys((await record(page,[...room,'characters',saved.id])).combat.effectConditions||{}).length).toBe(1);await page.locator('#cancelSpellCastButton').click();
 await startEffectCast(page,saved,'fire-bolt',{caster:'wizard',level:0,kind:'cantrip',targetId:'area-target'});await page.locator('#confirmSpellCastButton').click();await awaitCastConfirmed(page,saved,'fire-bolt');panel=await openResultPanel(page);const attack=panel.locator('[data-attack-roll-options]');await attack.locator(':scope > summary').click();await attack.locator('[data-attack-roll-context="nearbyThreat"]').selectOption('false');await attack.locator('[data-record-attack-roll]').click();await expect(attack).toContainText('Bless d4:');let hero=await record(page,[...room,'characters',saved.id]),request=hero.combat.spellOutcomes.find(r=>r.status==='pending'&&r.spellId==='fire-bolt'),roll=request.attackRolls['area-target'];expect(roll.extraDice).toHaveLength(1);expect(roll.total).toBe(roll.natural+roll.bonus+roll.extraDice[0].roll);const rollId=request.id;
 await page.reload();await expect(page.locator('#homebrewGodSmokeResult')).toContainText('SMOKE TEST PASS',{timeout:60000});expect((await record(page,[...room,'characters',saved.id])).combat.spellOutcomes.find(r=>r.id===rollId).attackRolls['area-target']).toEqual(roll);panel=await openResultPanel(page);await panel.locator('[data-spell-outcome-apply]').click();
 // Changing concentration ends Bless. A successful Bane save creates no penalty.
 await startEffectCast(page,saved,'bane',{level:1,targetId:'area-target'});await page.locator('#confirmSpellCastButton').click();await awaitCastConfirmed(page,saved,'bane');panel=await openResultPanel(page);await panel.locator('[data-spell-outcome-field="outcome"]').selectOption('saved');await panel.locator('[data-spell-outcome-apply]').click();expect(Object.keys((await record(page,[...room,'characters','buff-target'])).combat.effectConditions||{})).toHaveLength(0);await page.locator('#cancelSpellCastButton').click();
 await startEffectCast(page,saved,'bane',{level:1,targetId:'area-target'});await page.locator('#confirmSpellCastButton').click();await awaitCastConfirmed(page,saved,'bane');panel=await openResultPanel(page);await panel.locator('[data-spell-outcome-field="outcome"]').selectOption('failed-save');await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>Object.keys((await record(page,[...room,'characters','buff-target'])).combat.effectConditions||{}).length).toBe(1);await page.locator('#cancelSpellCastButton').click();
 await startEffectCast(page,saved,'sacred-flame',{caster:'cleric',level:0,kind:'cantrip',targetId:'area-target'});await page.locator('#confirmSpellCastButton').click();await awaitCastConfirmed(page,saved,'sacred-flame');panel=await openResultPanel(page);await expect(panel.locator('[data-spell-outcome-field="acknowledgeSaveModifiers"]')).toBeVisible();const save=panel.locator('[data-save-roll-options]');await save.locator(':scope > summary').click();await save.locator('[data-record-saving-throw]').click();await expect(save).toContainText('Bane d4:');hero=await record(page,[...room,'characters',saved.id]);request=hero.combat.spellOutcomes.find(r=>r.status==='pending'&&r.spellId==='sacred-flame');roll=request.saveRolls['area-target'];expect(roll.extraDice).toHaveLength(1);expect(roll.total).toBe(roll.natural+roll.bonus-roll.extraDice[0].roll);await panel.locator('[data-spell-outcome-apply]').click();await page.locator('#cancelSpellCastButton').click();await openJourneySheet(page,saved.id);await page.locator('[data-character-sheet-tab="spells"]').click();await page.locator('[data-character-sheet-action="end-concentration"]').click();await expect.poll(async()=>Object.keys((await record(page,[...room,'characters','buff-target'])).combat.effectConditions||{}).length).toBe(0);
});

async function awaitCastConfirmed(page,saved,spellId){await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.some(r=>r.spellId===spellId&&r.status==='pending')).toBe(true);}


test('reaction windows: a player sees a saved hit pause, passes after reload, and the DM resumes the original roll',async({page,browser})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard'});await chooseEffectSpell(page,'Guiding Bolt','cleric',{prepared:true});await chooseEffectSpell(page,'Shield','wizard',{known:true,prepared:true});const saved=await saveEffectCaster(page,context),original=await record(page,['rooms',saved.roomCode,'characters',saved.id]),playerContext=await browser.newContext({viewport:{width:1600,height:1000}}),player=await playerContext.newPage();
 try{
  await player.route('https://example.test/effects-map.svg',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"><rect width="1600" height="1000" fill="#334455"/></svg>'}));const uid=await signIn(player,'Reaction player');await player.locator('#joinRoomCodeInput').fill(saved.roomCode);await player.locator('#joinRoomButton').click();await expect(player.locator('#roomDashboardScreen')).toBeVisible();
  await record(player,['rooms',saved.roomCode,'characters','reactor'],{...original,id:'reactor',ownerUid:uid,identity:{...original.identity,name:'Reacting hero'},combat:{...original.combat,currentHp:original.combat.maxHp,temporaryHp:100,spellOutcomes:[],effectConditions:{},concentration:null}});await record(page,['rooms',saved.roomCode,'tokens','reaction-target'],{id:'reaction-target',name:'Reacting hero',ownerUid:uid,linkedCharacterId:'reactor',type:'player',sourceType:'character',visibility:'shared',mapMode:'single',x:55,y:50,currentHp:original.combat.maxHp,maxHp:original.combat.maxHp,armorClass:12,movementSpeed:30});await player.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen('battle'));
  await startEffectCast(page,saved,'guiding-bolt',{caster:'cleric',level:1,targetId:'reaction-target'});await page.locator('#confirmSpellCastButton').click();await awaitCastConfirmed(page,saved,'guiding-bolt');let panel=await openResultPanel(page);await panel.locator('[data-attack-roll-options] > summary').click();await panel.locator('[data-attack-roll-context="nearbyThreat"]').selectOption('false');await page.evaluate(()=>{window.__reactionRandom=Math.random;Math.random=()=>.5;});await panel.locator('[data-record-attack-roll]').click();await expect(panel.locator('[data-open-reaction-window]')).toBeVisible();await page.evaluate(()=>{Math.random=window.__reactionRandom;delete window.__reactionRandom;});let source=await record(page,['rooms',saved.roomCode,'characters',saved.id]),cast=source.combat.spellOutcomes.find(r=>r.status==='pending'),roll=cast.attackRolls['reaction-target'];await panel.locator('[data-open-reaction-window]').click();await expect(panel.locator('[data-reaction-window]')).toBeVisible();await expect(panel.locator('[data-spell-outcome-apply]')).toBeDisabled();await expect(player.locator('[data-reaction-window]')).toBeVisible();
  await player.reload();await expect(player.locator('#homebrewGodSmokeResult')).toContainText('SMOKE TEST PASS',{timeout:60000});await expect(player.locator('[data-reaction-window]')).toBeVisible();await player.locator('[data-reaction-action="pass"]').click();await expect(player.locator('[data-reaction-window]')).toContainText('Waiting for the DM');await expect(panel.locator('[data-reaction-window]')).toContainText('Player passed.');await panel.locator('[data-reaction-action="pass"]').click();await expect(panel.locator('[data-reaction-window]')).toHaveCount(0);await expect(panel.locator('[data-spell-outcome-apply]')).toBeEnabled();source=await record(page,['rooms',saved.roomCode,'characters',saved.id]);expect(source.combat.spellOutcomes.find(r=>r.id===cast.id).attackRolls['reaction-target']).toEqual(roll);await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.id===cast.id).status).toBe('applied');expect((await record(player,['rooms',saved.roomCode,'characters','reactor'])).combat.reactionChoices[0].status).toBe('resolved');expect((await record(page,['rooms',saved.roomCode,'characters',saved.id])).magic.slotUsage.normal['1']).toBe(1);
  await page.locator('#cancelSpellCastButton').click();const hpBefore=(await record(page,['rooms',saved.roomCode,'characters','reactor'])).combat;await startEffectCast(page,saved,'guiding-bolt',{caster:'cleric',level:1,targetId:'reaction-target'});await page.locator('#confirmSpellCastButton').click();await awaitCastConfirmed(page,saved,'guiding-bolt');panel=await openResultPanel(page);await panel.locator('[data-attack-roll-options] > summary').click();await panel.locator('[data-attack-roll-context="nearbyThreat"]').selectOption('false');await page.evaluate(()=>{window.__reactionRandom=Math.random;Math.random=()=>.5;});await panel.locator('[data-record-attack-roll]').click();await expect(panel.locator('[data-open-reaction-window]')).toBeVisible();await page.evaluate(()=>{Math.random=window.__reactionRandom;delete window.__reactionRandom;});source=await record(page,['rooms',saved.roomCode,'characters',saved.id]);cast=source.combat.spellOutcomes.find(r=>r.status==='pending');roll=cast.attackRolls['reaction-target'];await panel.locator('[data-open-reaction-window]').click();const incoming=player.locator('[data-reaction-window]');await expect(incoming).toBeVisible();await incoming.getByText('Request a reaction',{exact:true}).click();await incoming.locator('[data-reaction-field="message"]').fill('Use a defensive reaction');await incoming.locator('[data-reaction-action="request"]').click();const dmWindow=panel.locator('[data-reaction-window]');await expect(dmWindow).toContainText('Use a defensive reaction');await dmWindow.getByText('Record a DM adjustment',{exact:true}).click();await dmWindow.locator('[data-reaction-field="armorClass"]').fill('25');await dmWindow.locator('[data-reaction-field="reason"]').fill('The DM confirmed a defensive reaction and resulting armor class.');await roomPatch(page,saved.roomCode,{worldTime:1});await expect(dmWindow.locator('[data-reaction-field="reason"]')).toHaveValue('The DM confirmed a defensive reaction and resulting armor class.');await dmWindow.locator('[data-reaction-action="adjust"]').click();await expect(dmWindow).toHaveCount(0);await expect(panel.locator('[data-spell-outcome-field="outcome"]')).toHaveValue('miss');await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.id===cast.id).status).toBe('applied');const hpAfter=(await record(page,['rooms',saved.roomCode,'characters','reactor'])).combat;expect(hpAfter.currentHp).toBe(hpBefore.currentHp);expect(hpAfter.temporaryHp).toBe(hpBefore.temporaryHp);const adjusted=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.id===cast.id).attackRolls['reaction-target'];expect(adjusted.dice).toEqual(roll.dice);expect(adjusted.total).toBe(roll.total);expect(adjusted.outcome).toBe('miss');
  await page.locator('#cancelSpellCastButton').click();await page.evaluate(async({base,roomCode})=>{const {getFirestore,doc,getDoc,runTransaction,serverTimestamp}=await import(base+'firebase-firestore.js'),{prepareSpellTurnTransition}=await import('/combat/spellTurnClock.js'),{createFreshActionEconomy,toCombatTurnDocument}=await import('/combat/actionEconomy.js'),{getAuth}=await import(base+'firebase-auth.js'),db=getFirestore(),roomRef=doc(db,'rooms',roomCode);await runTransaction(db,async tx=>{const room=(await tx.get(roomRef)).data(),initiative={combatActive:true,roundNumber:1,turnCounter:1,currentCombatantId:'effect-caster',currentTurnIndex:0,initiativeOrder:[{tokenId:'effect-caster',name:'Caster',baseSpeed:30},{tokenId:'reaction-target',name:'Reacting hero',baseSpeed:30}]},clock=await prepareSpellTurnTransition(tx,{db,doc,roomCode,clock:room.spellTurns,previous:room.initiativeState||{},next:initiative}),econRef=doc(db,'rooms',roomCode,'combatTurns','effect-caster'),prior=await tx.get(econRef),fresh={...createFreshActionEconomy(initiative,'effect-caster'),revision:(Number(prior.data()?.revision)||0)+1,lastCommand:'turn-start',lastResource:'free',lastCommandByUid:getAuth().currentUser.uid,updatedAtMillis:Date.now()};tx.update(roomRef,{initiativeState:initiative,spellTurns:clock});tx.update(doc(db,'rooms',roomCode,'tokens','reaction-target'),{armorClass:15});tx.set(econRef,{...toCombatTurnDocument(fresh),updatedAt:serverTimestamp()});});},{base:firebase,roomCode:saved.roomCode});
  await startEffectCast(page,saved,'guiding-bolt',{caster:'cleric',level:1,targetId:'reaction-target'});await page.locator('#confirmSpellCastButton').click();await awaitCastConfirmed(page,saved,'guiding-bolt');panel=await openResultPanel(page);await panel.locator('[data-attack-roll-options] > summary').click();await panel.locator('[data-attack-roll-context="nearbyThreat"]').selectOption('false');await page.evaluate(()=>{window.__reactionRandom=Math.random;Math.random=()=>.4;});await panel.locator('[data-record-attack-roll]').click();await expect(panel.locator('[data-open-reaction-window]')).toBeVisible();await page.evaluate(()=>{Math.random=window.__reactionRandom;delete window.__reactionRandom;});source=await record(page,['rooms',saved.roomCode,'characters',saved.id]);cast=source.combat.spellOutcomes.find(r=>r.status==='pending');roll=cast.attackRolls['reaction-target'];await panel.locator('[data-open-reaction-window]').click();await expect(player.locator('[data-reaction-field="defenseOption"]')).toBeVisible();await player.locator('[data-reaction-action="defense"]').click();await expect(panel.locator('[data-reaction-action="defense"]')).toHaveText('Approve defensive spell');await panel.locator('[data-reaction-action="defense"]').click();await expect(panel.locator('[data-reaction-window]')).toHaveCount(0);await expect(panel.locator('[data-spell-outcome-field="outcome"]')).toHaveValue('miss');expect((await record(player,['rooms',saved.roomCode,'characters','reactor'])).magic.slotUsage.normal['1']).toBe(1);expect((await record(page,['rooms',saved.roomCode,'combatTurns','reaction-target'])).reactionAvailable).toBe(false);const defended=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.id===cast.id).attackRolls['reaction-target'];expect(defended.dice).toEqual(roll.dice);expect(defended.armorClass).toBe(20);expect(defended.outcome).toBe('miss');await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.id===cast.id).status).toBe('applied');
 }finally{await playerContext.close();}
});


test('reaction wards: Magic Missile pauses automatically and the player sheet routes Shield into one paid defense after reload',async({page,browser})=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard'});await chooseEffectSpell(page,'Magic Missile','wizard',{known:true,prepared:true});await chooseEffectSpell(page,'Shield','wizard',{known:true,prepared:true});const saved=await saveEffectCaster(page,context),original=await record(page,['rooms',saved.roomCode,'characters',saved.id]),playerContext=await browser.newContext({viewport:{width:1600,height:1000}}),player=await playerContext.newPage();player.setDefaultTimeout(15000);
 try{
  await player.route('https://example.test/effects-map.svg',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"><rect width="1600" height="1000" fill="#334455"/></svg>'}));const uid=await signIn(player,'Ward player');await player.locator('#joinRoomCodeInput').fill(saved.roomCode);await player.locator('#joinRoomButton').click();await expect(player.locator('#roomDashboardScreen')).toBeVisible();
  await record(player,['rooms',saved.roomCode,'characters','ward-reactor'],{...original,id:'ward-reactor',ownerUid:uid,identity:{...original.identity,name:'Ward hero'},combat:{...original.combat,currentHp:original.combat.maxHp,temporaryHp:10,spellOutcomes:[],effectConditions:{},concentration:null}});
  await record(page,['rooms',saved.roomCode,'tokens','ward-target'],{id:'ward-target',name:'Ward hero',ownerUid:uid,linkedCharacterId:'ward-reactor',type:'player',sourceType:'character',visibility:'shared',mapMode:'single',x:55,y:50,currentHp:original.combat.maxHp,maxHp:original.combat.maxHp,armorClass:15,movementSpeed:30});
  await record(page,['rooms',saved.roomCode,'tokens','dart-bystander'],{id:'dart-bystander',name:'Other target',ownerUid:saved.uid,type:'enemy',sourceType:'manual',visibility:'shared',mapMode:'single',x:65,y:65,currentHp:30,maxHp:30,movementSpeed:30});
  await page.evaluate(async({base,roomCode,sourceId})=>{const {getFirestore,doc,getDoc,updateDoc}=await import(base+'firebase-firestore.js'),{advanceSpellTurns}=await import('/combat/spellTurnClock.js'),db=getFirestore(),ref=doc(db,'rooms',roomCode),room=(await getDoc(ref)).data(),initiative={combatActive:true,roundNumber:1,turnCounter:1,currentCombatantId:'effect-caster',currentTurnIndex:0,initiativeOrder:[{tokenId:'effect-caster',name:'Caster'},{tokenId:'ward-target',name:'Ward hero'}]};await updateDoc(ref,{initiativeState:initiative,spellTurns:advanceSpellTurns(room.spellTurns,room.initiativeState||{},initiative,{toToken:{id:'effect-caster',linkedCharacterId:sourceId},participants:{'effect-caster':'characters:'+sourceId,'ward-target':'characters:ward-reactor'}})});},{base:firebase,roomCode:saved.roomCode,sourceId:saved.id});
  await startEffectCast(page,saved,'magic-missile',{caster:'wizard',level:1,targetId:'ward-target'});const choices=page.locator('#spellProjectileTargets select');await expect(choices).toHaveCount(3);await choices.nth(2).selectOption('dart-bystander');await page.locator('#confirmSpellCastButton').click();await awaitCastConfirmed(page,saved,'magic-missile');const panel=await openResultPanel(page);await expect(panel.locator('[data-reaction-window]')).toBeVisible();await expect(panel.locator('[data-spell-outcome-apply]')).toBeDisabled();await player.reload();await expect(player.locator('#homebrewGodSmokeResult')).toContainText('SMOKE TEST PASS',{timeout:60000});
  await expect(player.locator('#roomDashboardScreen')).toBeVisible();await expect(player.locator('#roomCodeText')).toHaveText(saved.roomCode);await player.locator('#openBattleMapButton').click();await expect(player.locator('#battleMapScreen')).toBeVisible();await player.locator('.hg-token[data-token-id="ward-target"]').click({button:'right'});await player.getByRole('menuitem',{name:'View Character Sheet',exact:true}).click();await expect(player.locator('.hg-character-sheet-header')).toBeVisible();await player.locator('[data-character-sheet-tab="spells"]').click();await player.locator('[data-sheet-spell-id="shield"] [data-character-sheet-action="target-spell"]').click();await expect(player.locator('.hg-character-sheet-header')).toBeHidden();await expect(player.locator('[data-reaction-field="defenseOption"]')).toBeVisible();await expect(player.locator('#spellCastingSlotSelect')).toBeHidden();expect((await record(player,['rooms',saved.roomCode,'characters','ward-reactor'])).magic.slotUsage?.normal?.['1']||0).toBe(0);await player.locator('[data-reaction-action="defense"]').click();await expect(panel.getByRole('button',{name:'Approve defensive spell',exact:true})).toBeVisible();await panel.getByRole('button',{name:'Approve defensive spell',exact:true}).click();await expect(panel.locator('[data-reaction-window]')).toHaveCount(0);await expect(panel.locator('[data-spell-ward-note]')).toHaveCount(2);await expect(panel.locator('[data-spell-ward-note]').first()).toContainText('These projectiles deal no damage.');await panel.locator('[data-spell-outcome-apply]').click();
  await expect.poll(async()=>(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.spellId==='magic-missile').status).toBe('applied');const defender=await record(player,['rooms',saved.roomCode,'characters','ward-reactor']);expect(defender.magic.slotUsage.normal['1']).toBe(1);expect(defender.combat.temporaryHp).toBe(10);expect(defender.combat.currentHp).toBe(original.combat.maxHp);expect((await record(page,['rooms',saved.roomCode,'combatTurns','ward-target'])).reactionAvailable).toBe(false);expect((await record(page,['rooms',saved.roomCode,'tokens','dart-bystander'])).currentHp).toBeLessThan(30);const request=(await record(page,['rooms',saved.roomCode,'characters',saved.id])).combat.spellOutcomes.find(r=>r.spellId==='magic-missile');expect(request.results.find(r=>r.tokenId==='ward-target')?.damage??request.results[0].damage).toBe(0);expect(request.results.find(r=>r.tokenId==='ward-target')).toMatchObject({damage:0,notes:expect.stringContaining('Shield negated all projectiles')});
 }finally{let closeTimer;try{await Promise.race([playerContext.close(),new Promise(resolve=>{closeTimer=setTimeout(resolve,5000);})]);}finally{clearTimeout(closeTimer);}}
});


test('forced spell movement: Thunderwave keeps its cube at the caster and applies one checked push with its damage',async({page},testInfo)=>{
 test.setTimeout(180000);const context=await createEffectCaster(page,{primary:'wizard'});await chooseEffectSpell(page,'Thunderwave','wizard',{known:true,prepared:true});const saved=await saveEffectCaster(page,context),room=['rooms',saved.roomCode];await record(page,[...room,'tokens','force-target'],{id:'force-target',name:'Push target',ownerUid:saved.uid,type:'enemy',sourceType:'manual',visibility:'shared',mapMode:'single',x:55,y:50,elevation:0,sizeCategory:'medium',currentHp:30,maxHp:30,movementSpeed:30});
 await startEffectCast(page,saved,'thunderwave',{caster:'wizard',level:1,targetId:'force-target'});const state=await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState());expect(state.target.affectedTokens.map(t=>t.id)).toEqual(['force-target']);await page.locator('#confirmSpellCastButton').click();await awaitCastConfirmed(page,saved,'thunderwave');const source=await record(page,[...room,'characters',saved.id]),request=source.combat.spellOutcomes.find(r=>r.spellId==='thunderwave'&&r.status==='pending');expect(request.forcedMovement.origin.x).toBe(50);expect(request.forcedMovement.scale.feetPerPercentX).toBeGreaterThan(0);const panel=await openResultPanel(page);await panel.locator('[data-spell-outcome-field="outcome"]').selectOption('failed-save');await panel.locator('[data-spell-force-options] > summary').click();await panel.locator('[data-spell-movement-preview]').click();await expect(page.locator('[data-spell-force-preview]')).toBeVisible();await expect(page.getByRole('button',{name:'Return to spell results',exact:true})).toBeVisible();await expect(page.locator('#spellCastingPanel')).toBeHidden();await expect(page.locator('#battleMapSurface')).not.toHaveClass(/is-playing-spell-vfx/);await page.screenshot({path:testInfo.outputPath('spell-push-preview.png')});await page.getByRole('button',{name:'Return to spell results',exact:true}).click();await expect(panel.locator('[data-spell-movement-summary]')).toContainText('10 feet proposed');await panel.locator('[data-spell-outcome-apply]').click();await expect(panel.locator('[data-spell-outcome-status]')).toContainText('Preview and confirm');expect((await record(page,[...room,'tokens','force-target'])).currentHp).toBe(30);await panel.locator('[data-spell-outcome-field="forcedMoveConfirmed"]').check();
 await page.evaluate(async({base,room})=>{const {getFirestore,doc,updateDoc}=await import(base+'firebase-firestore.js');await updateDoc(doc(getFirestore(),...room,'tokens','force-target'),{x:56});},{base:firebase,room});await panel.locator('[data-spell-outcome-apply]').click();await expect(panel.locator('[data-spell-outcome-status]')).toContainText('target moved');expect((await record(page,[...room,'tokens','force-target'])).currentHp).toBe(30);await panel.locator('[data-spell-movement-preview]').click();await page.getByRole('button',{name:'Return to spell results',exact:true}).click();await panel.locator('[data-spell-outcome-field="forcedMoveConfirmed"]').check();await panel.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>(await record(page,[...room,'characters',saved.id])).combat.spellOutcomes.find(r=>r.id===request.id).status).toBe('applied');const target=await record(page,[...room,'tokens','force-target']);expect(target.x).toBeCloseTo(56+10/request.forcedMovement.scale.feetPerPercentX,5);expect(target.currentHp).toBeLessThan(30);expect((await record(page,[...room,'characters',saved.id])).magic.slotUsage.normal[1]).toBe(1);await expect(page.locator('[data-spell-force-preview]')).toHaveCount(0);await page.reload();await expect(page.locator('#roomCodeText')).toHaveText(saved.roomCode,{timeout:60000});expect((await record(page,[...room,'tokens','force-target'])).x).toBeCloseTo(target.x,5);
});
