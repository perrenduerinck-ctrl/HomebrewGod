import { expect, test } from "@playwright/test";

async function openCastingFixture(page) {
  await page.goto("?smokeTest=1&release=casting-rules-20261103", {
    waitUntil: "domcontentloaded"
  });
  await expect(page.locator("#homebrewGodSmokeResult")).toContainText("SMOKE TEST PASS", {timeout:30000});
  await page.evaluate(async () => {
    await window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen("battle");
    const layer = document.getElementById("tokenLayer");
    const token = document.createElement("div");
    token.className = "hg-token hg-token-player";
    token.dataset.tokenId = "casting-rules-caster";
    token.dataset.tokenName = "Rule Tester";
    token.dataset.tokenType = "player";
    token.dataset.linkedCharacterId = "release-test-character";
    Object.assign(token.style, {
      position: "absolute",
      left: "120px",
      top: "120px",
      width: "64px",
      height: "64px"
    });
    layer.appendChild(token);
  });
}

test("Self reaction spells lock to the caster and confirm without a fake map target", async ({ page }) => {
  await openCastingFixture(page);
  await page.evaluate(() => window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({
    spellId: "shield",
    characterId: "release-test-character",
    slotOptions: [{
      kind: "normal",
      level: 1,
      sourceId: "",
      label: "Level 1 slot (1 remaining)",
      remaining: 1
    }]
  }));

  await expect(page.locator("#spellCastingPanel")).toBeVisible();
  await expect(page.locator(".hg-map-template-layer")).toHaveAttribute(
    "data-template-phase",
    "confirmed"
  );
  await expect(page.locator("#confirmSpellCastButton")).toBeEnabled();
  await page.locator("#confirmSpellCastButton").click();
  await expect(page.getByRole("dialog")).toContainText("when you are hit");
  await page.getByRole("button", { name: "DM confirmed trigger" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-test-cast-confirmed", "1");
  await expect(page.locator("#confirmSpellCastButton")).toHaveText("Cast Confirmed");
});

test("Touch spells expose a five-foot target workflow", async ({ page }) => {
  await openCastingFixture(page);
  await page.evaluate(() => window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({
    spellId: "cure-wounds",
    characterId: "release-test-character",
    slotOptions: [{
      kind: "normal",
      level: 1,
      sourceId: "",
      label: "Level 1 slot (1 remaining)",
      remaining: 1
    }]
  }));
  const state = await page.evaluate(() => (
    window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState()
  ));
  expect(state.instruction.rangeFeet).toBe(5);
  expect(state.instruction.singleTarget).toBe(true);
  await expect(page.locator("#spellCastingResolution")).toContainText("Healing: 1d8 + MOD");
});

test("cancelling reaction trigger confirmation never confirms or animates a cast", async ({ page }) => {
  await openCastingFixture(page);
  await page.evaluate(() => window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({ spellId: "shield", characterId: "release-test-character", slotOptions: [{ kind: "normal", level: 1, sourceId: "", remaining: 1 }] }));
  await page.locator("#confirmSpellCastButton").click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.locator("body")).not.toHaveAttribute("data-test-cast-confirmed", "1");
  await expect(page.locator("#confirmSpellCastButton")).toBeEnabled();
});

async function addCastingTarget(page) {
  await page.evaluate(() => {
    const target = document.querySelector('[data-token-id="casting-rules-caster"]').cloneNode(true);
    target.dataset.tokenId = "moving-target"; target.dataset.tokenName = "Moving target";
    target.dataset.linkedCharacterId = ""; target.dataset.tokenElevation = "0";
    target.style.left = "300px";
    document.getElementById("tokenLayer").append(target);
  });
}
async function lockCastingTarget(page) {
  const rect = await page.locator('[data-token-id="moving-target"]').boundingBox();
  await page.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2);
}
test("a creature moving out of a locked target blocks confirmation without spending or animating", async ({ page }) => {
  await openCastingFixture(page); await addCastingTarget(page);
  await page.evaluate(() => window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({ spellId: "fire-bolt" }));
  await lockCastingTarget(page);
  await expect(page.locator("#confirmSpellCastButton")).toBeEnabled();
  await page.locator('[data-token-id="moving-target"]').evaluate((target) => { target.style.left = "900px"; });
  await page.locator("#confirmSpellCastButton").click();
  await expect(page.locator("#confirmSpellCastButton")).toBeDisabled();
  await expect(page.locator("#spellCastingInstructions")).toContainText("may have moved");
  await expect(page.locator("body")).toHaveAttribute("data-test-cast-confirmed", "0");
});
test("confirmation rechecks the caster's position and the target's actual elevation", async ({ page }) => {
  await openCastingFixture(page); await addCastingTarget(page);
  await page.evaluate(() => window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({ spell: { id: "short-ray", name: "Short ray", level: 1, range: "30 feet", castingTime: "1 action", known: true } }));
  await lockCastingTarget(page);
  await expect(page.locator("#confirmSpellCastButton")).toBeEnabled();
  await page.locator('[data-token-id="casting-rules-caster"]').evaluate((target) => { target.style.left = "1000px"; });
  await page.locator("#confirmSpellCastButton").click();
  await expect(page.locator("#confirmSpellCastButton")).toBeDisabled();
  const state = await page.evaluate(() => window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState());
  expect(state.target.distanceFeet).toBeGreaterThan(30);
  await page.locator("#cancelSpellCastButton").click();
  await page.locator('[data-token-id="casting-rules-caster"]').evaluate((target) => { target.style.left = "120px"; });
  await page.locator('[data-token-id="moving-target"]').evaluate((target) => { target.dataset.tokenElevation = "100"; });
  await page.evaluate(() => window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({ spell: { id: "short-ray", name: "Short ray", level: 1, range: "30 feet", castingTime: "1 action", known: true } }));
  await lockCastingTarget(page);
  const elevated = await page.evaluate(() => window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState());
  expect(elevated.target.endElevationFeet).toBe(100);
  await expect(page.locator("#confirmSpellCastButton")).toBeDisabled();
});

test("object-only spells select map objects and never substitute creatures", async ({ page }) => {
  await openCastingFixture(page); await addCastingTarget(page);
  await page.evaluate(() => {
    const object = document.createElement("button");
    object.className = "hg-map-object"; object.dataset.objectId = "chest"; object.title = "Chest";
    Object.assign(object.style, { position: "absolute", left: "300px", top: "120px", width: "64px", height: "64px" });
    document.getElementById("tokenLayer").append(object);
  });
  await page.evaluate(async () => {
    const { createSpellTargetingData } = await import("/data/spellTargeting.js");
    const targeting = structuredClone(createSpellTargetingData({ range: "60 feet" })); targeting.target.type = "object";
    await window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({ spell: { id: "object-ray", name: "Object ray", level: 1, range: "60 feet", castingTime: "1 action", targeting, known: true } });
  });
  await lockCastingTarget(page);
  await expect(page.locator("#confirmSpellCastButton")).toBeEnabled();
  const state = await page.evaluate(() => window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState());
  expect(state.target.affectedTokens.map((target) => target.id)).toEqual(["object:chest"]);
  expect(state.target.affectedTokens[0].type).toBe("object");
});

test("a locked area point stays attached to map coordinates after zoom and pan", async ({ page }) => {
  await openCastingFixture(page);
  await page.route("https://example.test/zoom-map.svg", (route) => route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"><rect width="1600" height="1000" fill="#445566"/></svg>' }));
  await page.evaluate(() => { const image = document.getElementById("battleMapImage"); image.src = "https://example.test/zoom-map.svg"; image.style.display = "block"; });
  await expect(page.locator("#battleMapImage")).toBeVisible();
  await page.evaluate(() => window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({ spellId: "fireball" }));
  const initialImage = await page.locator("#battleMapImage").boundingBox();
  await page.mouse.click(initialImage.x + initialImage.width * .4, initialImage.y + initialImage.height * .4);
  const before = await page.evaluate(() => {
    const state = window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState();
    const rect = document.querySelector(".hg-map-template-layer").getBoundingClientRect();
    return { x: state.target.geometry.anchor.x / rect.width, y: state.target.geometry.anchor.y / rect.height };
  });
  await page.locator("#zoomInButton").evaluate((button) => button.click());
  await page.locator("#battleMapSurface").evaluate((surface) => { surface.scrollLeft = 100; surface.scrollTop = 50; surface.dispatchEvent(new Event("scroll")); });
  const after = await page.evaluate(() => {
    const state = window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState();
    const rect = document.querySelector(".hg-map-template-layer").getBoundingClientRect();
    return { x: state.target.geometry.anchor.x / rect.width, y: state.target.geometry.anchor.y / rect.height, radius: state.target.geometry.sizeFeet };
  });
  expect(after.x).toBeCloseTo(before.x, 3); expect(after.y).toBeCloseTo(before.y, 3); expect(after.radius).toBe(20);
});


test("custom spell upcasting updates the displayed dice and confirmed resolution",async({page})=>{
  await openCastingFixture(page);await addCastingTarget(page);
  await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({spell:{id:'scaled-ray',name:'Scaled ray',level:1,known:true,castingTime:'1 action',range:'60 feet',damage:[{dice:'1d6',type:'fire'},{dice:'1d4',type:'cold'}],scaling:{atSlotLevel:{1:'1d6',3:'3d6'}}},slotOptions:[{kind:'normal',level:1,remaining:1},{kind:'normal',level:3,remaining:1}]}));
  const slots=page.locator('#spellCastingSlotSelect');const value=await slots.locator('option').evaluateAll(options=>options.find(option=>option.value.startsWith('normal|3|'))?.value);expect(value).toBeTruthy();await slots.selectOption(value);
  await expect(page.locator('#spellCastingResolution')).toContainText('3d6 fire');await expect(page.locator('#spellCastingResolution')).toContainText('1d4 cold');
  await lockCastingTarget(page);await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');
  expect(await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState().resolution.damage)).toEqual(['3d6 fire','1d4 cold']);
});


for(const [spellId,characterLevel,count] of [['magic-missile',5,3],['eldritch-blast',17,4],['scorching-ray',5,3]]){
 test('projectile targeting: '+spellId+' supports split targets and confirms one cast',async({page})=>{
  await openCastingFixture(page);await addCastingTarget(page);
  await page.evaluate(()=>{const t=document.querySelector('[data-token-id="moving-target"]').cloneNode(true);t.dataset.tokenId='second-target';t.dataset.tokenName='Second target';t.style.left='450px';document.getElementById('tokenLayer').append(t);});
  await page.evaluate(({spellId,characterLevel})=>window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({spellId,characterLevel,slotOptions:[{kind:spellId==='eldritch-blast'?'cantrip':'normal',level:spellId==='eldritch-blast'?0:spellId==='scorching-ray'?2:1,remaining:1}]}),{spellId,characterLevel});
  await lockCastingTarget(page);
  const choices=page.locator('#spellProjectileTargets select');await expect(choices).toHaveCount(count);
  await choices.nth(1).selectOption('second-target');
  await page.locator('#confirmSpellCastButton').click();await expect(page.locator('#confirmSpellCastButton')).toHaveText('Cast Confirmed');
  const resolution=await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState().resolution);expect(resolution.projectiles).toHaveLength(count);expect(resolution.projectiles[1].targetId).toBe('second-target');expect(resolution.affectedTokens.map(t=>t.id).sort()).toEqual(['moving-target','second-target']);
 });
}

test('projectile targeting: upcasting adds darts and a moved secondary target prevents spending',async({page})=>{
 await openCastingFixture(page);await addCastingTarget(page);
 await page.evaluate(()=>{const t=document.querySelector('[data-token-id="moving-target"]').cloneNode(true);t.dataset.tokenId='second-target';t.dataset.tokenName='Second target';t.style.left='450px';document.getElementById('tokenLayer').append(t);});
 await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({spellId:'magic-missile',slotOptions:[{kind:'normal',level:1,remaining:1},{kind:'normal',level:3,remaining:1}]}));
 await lockCastingTarget(page);await page.locator('#spellProjectileTargets select').nth(1).selectOption('second-target');
 const slot=await page.locator('#spellCastingSlotSelect option').evaluateAll(options=>options.find(o=>o.value.startsWith('normal|3|')).value);await page.locator('#spellCastingSlotSelect').selectOption(slot);
 await expect(page.locator('#spellProjectileTargets select')).toHaveCount(5);await expect(page.locator('#spellProjectileTargets select').nth(1)).toHaveValue('second-target');
 await page.locator('[data-token-id="second-target"]').evaluate(t=>{t.dataset.tokenElevation='1000';});
 await page.locator('#confirmSpellCastButton').click();await expect(page.locator('body')).toHaveAttribute('data-test-cast-confirmed','0');await expect(page.locator('#confirmSpellCastButton')).toBeDisabled();
 await page.locator('#spellProjectileTargets select').nth(1).selectOption('moving-target');await page.locator('#confirmSpellCastButton').click();await expect(page.locator('body')).toHaveAttribute('data-test-cast-confirmed','1');
});


test('projectile targeting: high-level casts fit the panel on desktop and mobile',async({page})=>{
 await openCastingFixture(page);await addCastingTarget(page);await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({spellId:'magic-missile',slotOptions:[{kind:'normal',level:9,remaining:1}]}));await lockCastingTarget(page);
 await expect(page.locator('#spellProjectileTargets select')).toHaveCount(11);
 for(const width of [1280,390]){await page.setViewportSize({width,height:900});const sizes=await page.locator('#spellProjectileTargets').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));expect(sizes.scroll).toBeLessThanOrEqual(sizes.width+1);}
});


test('projectile targeting: an unassigned original target can disappear without blocking valid allocations',async({page})=>{
 await openCastingFixture(page);await addCastingTarget(page);
 await page.evaluate(()=>{const t=document.querySelector('[data-token-id="moving-target"]').cloneNode(true);t.dataset.tokenId='second-target';t.dataset.tokenName='Second target';t.style.left='450px';document.getElementById('tokenLayer').append(t);});
 await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({spellId:'magic-missile'}));await lockCastingTarget(page);
 for(let i=0;i<3;i++)await page.locator('#spellProjectileTargets select').nth(i).selectOption('second-target');
 await page.locator('[data-token-id="moving-target"]').evaluate(t=>t.remove());await page.locator('#confirmSpellCastButton').click();
 await expect(page.locator('body')).toHaveAttribute('data-test-cast-confirmed','1');const resolution=await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState().resolution);expect(resolution.affectedTokens.map(t=>t.id)).toEqual(['second-target']);
});


test('homebrew selection: Searing Smite retains its upcast preview and blocks an unrecorded hit',async({page})=>{
 await openCastingFixture(page);
 await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({spellId:'searing-smite',slotOptions:[{kind:'normal',level:3,remaining:1}]}));
 await expect(page.locator('#spellCastingResolution')).toContainText('3d6 fire');
 await expect(page.locator('#spellCastingResolution')).toContainText('CON save');
 // This smoke fixture has no saved or reviewed original hit. A generic trigger
 // dialog must not bypass the real hit selector. Full paid class/NPC paths are
 // covered by mapped-after-hit and mapped-external-hit spell journeys.
 await expect(page.locator('[data-weapon-hit-select]')).toContainText('No eligible recorded hit');
 await expect(page.locator('#confirmSpellCastButton')).toBeDisabled();
 await expect(page.locator('#spellCastingInstructions')).toContainText('immediately preceding');
 await expect(page.locator('body')).toHaveAttribute('data-test-cast-confirmed','0');
 const state=await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState());expect(state.spell.concentration).toBe(false);expect(state.resolution).toBeNull();
 await page.locator('#cancelSpellCastButton').click();
 await expect(page.locator('body')).toHaveAttribute('data-test-cast-confirmed','0');
});

test('homebrew selection: summons require empty placement and never highlight creatures as damage targets',async({page})=>{
 await openCastingFixture(page);await addCastingTarget(page);
 await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({spellId:'summon-construct',slotOptions:[{kind:'normal',level:4,remaining:1}]}));
 await lockCastingTarget(page);await expect(page.locator('#confirmSpellCastButton')).toBeDisabled();
 await expect(page.locator('#spellCastingResolution')).toContainText('unoccupied');
 const rect=await page.locator('[data-token-id="moving-target"]').boundingBox();await page.mouse.click(rect.x+rect.width+80,rect.y+rect.height+80);
 await expect(page.locator('#confirmSpellCastButton')).toBeEnabled();
 const state=await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.getSpellCastState());expect(state.instruction.placementOnly).toBe(true);expect(state.target.affectedTokens).toEqual([]);
 await page.locator('#confirmSpellCastButton').click();await expect(page.locator('body')).toHaveAttribute('data-test-cast-confirmed','1');
});

test('homebrew selection: ongoing healing and Hunger of Hadar describe their later timing',async({page})=>{
 await openCastingFixture(page);
 await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({spellId:'aura-of-vitality'}));
 await expect(page.locator('#spellCastingResolution')).toContainText('bonus action');await expect(page.locator('#spellCastingResolution')).toContainText('2d6');
 await page.evaluate(()=>window.__HOMEBREW_GOD_RELEASE_TEST__.beginSpellCast({spellId:'hunger-of-hadar'}));
 await expect(page.locator('#spellCastingResolution')).toContainText('Start');await expect(page.locator('#spellCastingResolution')).toContainText('2d6 cold');await expect(page.locator('#spellCastingResolution')).toContainText('2d6 acid');
 await expect(page.locator('#spellCastingResolution')).toContainText('immediate');
});
