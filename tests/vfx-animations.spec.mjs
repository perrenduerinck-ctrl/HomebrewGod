import { test, expect } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { animationRecords, mockAnimationServices } from "./helpers/animation-services.mjs";
test.use({ actionTimeout: 20000 });

const sheet = fileURLToPath(new URL("../assets/vfx/combat/melee/sword-slash-test.png", import.meta.url));
async function openLibrary(page) {
  await page.goto("?smokeTest=1&vfxTest=1");
  await page.waitForFunction(() => Boolean(window.__HOMEBREW_GOD_RELEASE_TEST__));
  await page.evaluate(async () => { const api = window.__HOMEBREW_GOD_RELEASE_TEST__; await api.openScreen("battle"); api.setDmRole(true); });
  await page.locator("#battleToolsMenu").evaluate(el => { el.open = true; });
  await page.locator("#battleVfxModeSelect").selectOption("full");
  await page.locator("#battleToolsMenu").evaluate(el => { el.open = true; }); await page.locator("#animationLibraryButton").click();
  const dialog = page.locator("#animationLibraryDialog"); await expect(dialog).toBeVisible();
  return dialog;
}
const field = (dialog, name) => dialog.locator(`[data-animation-${name}]`);
const section = (dialog, key) => dialog.locator(`[data-section="${key}"]`);
async function expand(dialog, key) { const item = section(dialog, key); if (!await item.evaluate(el => el.open)) await item.locator("summary").first().click(); }
async function slider(dialog, key, value) { await field(dialog, key).evaluate((el, value) => { el.value = String(value); el.dispatchEvent(new Event("input", { bubbles: true })); }, value); }
async function saveFireballSetup(page, id) {
  await page.locator("#spellTemplateSelect").selectOption("fireball");
  await page.locator("#battleToolsMenu").evaluate(el => { el.open = true; }); await page.locator("#editSpellPresentationButton").click();
  const panel = page.getByRole("dialog", { name: "Spell animations", exact: true });
  const row = panel.locator('[data-spell-animation-slot="cast"]');
  if (id) {
    await row.locator('[data-slot-action="choose"]').click();
    const dialog = page.locator("#animationLibraryDialog");
    await dialog.getByRole("tab", { name: "All", exact: true }).click();
    await field(dialog, "select").selectOption(id); await field(dialog, "use-selected").click();
  } else await row.locator('[data-slot-action="clear"]').click();
  await panel.getByRole("button", { name: "Save Animation Setup", exact: true }).click();
  await expect(panel).toHaveCount(0);
}

test("users upload, preview, save, duplicate and hot-swap a spell using Animation IDs", async ({ page }, testInfo) => {
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  await mockAnimationServices(page);
  const dialog = await openLibrary(page);
  await field(dialog, "select").selectOption("healing_burst_01");
  await field(dialog, "play").click();
  await expect(dialog.locator('[data-animation-id="healing_burst_01"]')).toBeVisible();
  await expect(field(dialog, "preview-info")).toContainText("25 frames");
  await field(dialog, "stop").click(); await expect(dialog.locator(".hg-map-vfx-effect")).toHaveCount(0);
  await field(dialog, "select").selectOption("sword_slash_01");
  await field(dialog, "play").click(); await expect(dialog.locator('[data-animation-id="sword_slash_01"]')).toBeVisible();
  await field(dialog, "stop").click();
  await field(dialog, "custom").click(); await dialog.getByRole('button', { name: 'Magic', exact: true }).click();
  await field(dialog, "name").fill("My slash"); await field(dialog, "file").setInputFiles(sheet);
  await expect(field(dialog, "file-info")).toContainText("sword-slash-test.png");
  await expect(field(dialog, "sheet-editor")).toBeVisible(); await expect(field(dialog, "frame-grid").locator(".hg-animation-frame-cell")).toHaveCount(36);
  await expect(field(dialog, "sheet-grid-label")).toHaveText("6 columns × 6 rows · 36 cells");
  await expect(field(dialog, "grid-suggestions").locator("button")).toHaveCount(5);
  await field(dialog, "frame-grid").locator('[data-frame-preview="17"]').click(); await expect(field(dialog, "frame-position")).toHaveText("FRAME 18 / 36");
  await field(dialog, "frame-crop-toggle").check(); await expect(field(dialog, "frame-padding")).toBeVisible();
  await field(dialog, "grid").selectOption("7"); await expect(field(dialog, "frames")).toHaveValue("49");
  await field(dialog, "grid").selectOption("custom");
  await field(dialog, "columns").fill("6"); await field(dialog, "rows").fill("6"); await field(dialog, "frames").fill("30");
  await field(dialog, "frame-grid").locator('[data-frame-enabled="3"]').uncheck(); await expect(field(dialog, "sequence")).not.toHaveValue("");
  await field(dialog, "fps").fill("18"); await field(dialog, "scale").fill("1.2"); await field(dialog, "playback").selectOption("loop");
  await field(dialog, "draft-preview").click();
  await expect(dialog.locator('[data-animation-id="draft_preview"] .hg-vfx-sprite')).toBeVisible();
  await expect(field(dialog, "preview-info")).toContainText("29 frames"); await expect(field(dialog, "preview-info")).toContainText("Loops until Stop");
  await field(dialog, "preview").scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("animation-editor.png") });
  await page.setViewportSize({ width: 390, height: 844 }); expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  await page.setViewportSize({ width: 1280, height: 720 });
  await dialog.getByRole("button", { name: "Save Animation", exact: true }).click();
  await expect(field(dialog, "status")).toContainText("personal library");
  const id = await field(dialog, "select").inputValue(); expect(id).toMatch(/^custom_/);
  const saved = (await animationRecords(page)).find(animation => animation.id === id); expect(saved.frames.sequence).toHaveLength(29); expect(saved.frames.sequence).not.toContain(3);
  await field(dialog, "close").click();
  await saveFireballSetup(page, id);
  await page.locator("#battleToolsMenu").evaluate(el => { el.open = true; }); await page.locator("#battleVfxTestFireballButton").click();
  const effect = page.locator(`#battleMapSurface [data-animation-id="${id}"]`);
  await expect(effect.locator(".hg-vfx-sprite")).toBeVisible();
  await expect(page.locator('#battleMapSurface [data-effect-type="fireball-clip-sprite"]')).toHaveCount(0);
  await expect(effect).toHaveCount(0); // Assigned spell loops have a bounded 5-second lifetime.
  await page.locator("#battleToolsMenu").evaluate(el => { el.open = true; }); await page.locator("#animationLibraryButton").click();
  await field(dialog, "duplicate").click(); const copyId = await field(dialog, "select").inputValue(); expect(copyId).not.toBe(id);
  await field(dialog, "name").fill("My second slash"); await field(dialog, "fps").fill("36"); await field(dialog, "playback").selectOption("once");
  await dialog.getByRole("button", { name: "Save Animation", exact: true }).click();
  await expect(field(dialog, "status")).toContainText("personal library");
  await field(dialog, "close").click(); await saveFireballSetup(page, copyId);
  await page.locator("#battleToolsMenu").evaluate(el => { el.open = true; }); await page.locator("#battleVfxTestFireballButton").click();
  await expect(page.locator(`#battleMapSurface [data-animation-id="${copyId}"] .hg-vfx-sprite`)).toBeVisible();
  await expect(page.locator(`#battleMapSurface [data-animation-id="${copyId}"]`)).toHaveCount(0);
  await saveFireballSetup(page, null);
  await page.locator("#battleToolsMenu").evaluate(el => { el.open = true; }); await page.locator("#battleVfxTestFireballButton").click();
  await expect(page.locator('#battleMapSurface [data-effect-type="fireball-clip-sprite"]')).not.toHaveCount(0);
  expect(errors).toEqual([]);
});

test("editable frame boxes drag, diagnose bleed, reset and persist without changing sprite data", async ({ page }) => {
  await mockAnimationServices(page);
  const dialog = await openLibrary(page);
  await field(dialog, "custom").click(); await dialog.getByRole("button", { name: "Magic", exact: true }).click();
  await field(dialog, "name").fill("Aligned frames"); await field(dialog, "file").setInputFiles(sheet);
  await expect(field(dialog, "sheet-editor")).toBeVisible();
  await field(dialog, "edit-frame-boxes").check();
  await expect(field(dialog, "frame-alignment-controls")).toBeVisible();
  await expect(field(dialog, "frame-alignment-overlay")).toBeVisible();

  const overlay = field(dialog, "frame-alignment-overlay"); await overlay.scrollIntoViewIfNeeded();
  const box = await overlay.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 8, box.y + box.height / 2 + 5); await page.mouse.up();
  await expect(field(dialog, "grid-offset-x")).not.toHaveValue("0");
  await expect(field(dialog, "grid-offset-y")).not.toHaveValue("0");

  await field(dialog, "reset-alignment").click();
  await expect(field(dialog, "grid-offset-x")).toHaveValue("0"); await expect(field(dialog, "grid-offset-y")).toHaveValue("0");
  await expect(field(dialog, "frame-inset-x")).toHaveValue("0"); await expect(field(dialog, "frame-inset-y")).toHaveValue("0");
  await field(dialog, "grid-offset-x").fill("3"); await field(dialog, "grid-offset-y").fill("-2");
  await field(dialog, "frame-inset-x").fill("4"); await field(dialog, "frame-inset-y").fill("5");
  await field(dialog, "neighbor-bleed").check();
  await expect(field(dialog, "frame-intended")).toBeVisible(); await expect(field(dialog, "frame-sampled")).toBeVisible();
  await expect(field(dialog, "neighbor-bleed-summary")).toContainText("sampled frame");

  await dialog.getByRole("button", { name: "Save Animation", exact: true }).click();
  await expect(field(dialog, "status")).toContainText("personal library");
  const id = await field(dialog, "select").inputValue();
  const saved = (await animationRecords(page)).find(animation => animation.id === id);
  expect(saved.atlas).toMatchObject({ offsetX: 3, offsetY: -2, insetX: 4, insetY: 5 });
  expect(saved.sprite).not.toContain("data:image");

  await field(dialog, "close").click();
  await page.locator("#battleToolsMenu").evaluate(el => { el.open = true; }); await page.locator("#animationLibraryButton").click();
  await field(dialog, "select").selectOption(id); await field(dialog, "edit").click(); await field(dialog, "edit-frame-boxes").check();
  await expect(field(dialog, "grid-offset-x")).toHaveValue("3"); await expect(field(dialog, "grid-offset-y")).toHaveValue("-2");
  await expect(field(dialog, "frame-inset-x")).toHaveValue("4"); await expect(field(dialog, "frame-inset-y")).toHaveValue("5");
});

test("the creator saves, reorders, reloads and previews lightweight animation layers", async ({ page }) => {
  await mockAnimationServices(page);
  let dialog = await openLibrary(page);
  await field(dialog, "select").selectOption("sword_slash_01");
  await page.evaluate(async () => (await import("/vfx/animationWorkspace.js")).getAnimationSession(document).library.updateAnimation("sword_slash_01", { events: [{ frame: 5, type: "impact" }] }));
  await field(dialog, "duplicate").click();
  await field(dialog, "file").setInputFiles(sheet); await expect(field(dialog, "file-info")).toContainText("sword-slash-test.png");
  await expand(dialog, "layers"); await field(dialog, "add-layer").click();
  let rows = field(dialog, "layer-list").locator("[data-layer-index]"); await expect(rows).toHaveCount(1);
  await rows.nth(0).getByRole("button", { name: "Choose from Animation Library" }).click();
  await field(dialog, "select").selectOption("healing_burst_01"); await field(dialog, "use-selected").click();
  await expect(rows.nth(0).locator("[data-layer-name]")).toHaveText("Healing burst");
  await rows.nth(0).locator('[data-layer-field="startDelay"]').fill("0.05");
  await rows.nth(0).locator('[data-layer-field="duration"]').fill("0.4");
  await rows.nth(0).locator('[data-layer-field="scale"]').fill("1.4");
  await rows.nth(0).locator('[data-layer-field="opacity"]').fill("0.55");
  await rows.nth(0).locator('[data-layer-field="offsetX"]').fill("12");
  await rows.nth(0).locator('[data-layer-field="offsetY"]').fill("-8");
  await rows.nth(0).locator('[data-layer-field="rotation"]').fill("30");
  await rows.nth(0).locator('[data-layer-field="blendMode"]').selectOption("screen");
  await rows.nth(0).locator('[data-layer-field="placement"]').selectOption("target");
  await rows.nth(0).locator('[data-layer-field="followTarget"]').check();
  await rows.nth(0).getByRole("button", { name: "Duplicate Layer" }).click(); await expect(rows).toHaveCount(2);
  await rows.nth(1).getByRole("button", { name: "Choose from Animation Library" }).click();
  await field(dialog, "select").selectOption("cold_burst_01"); await field(dialog, "use-selected").click();
  await rows.nth(1).getByRole("button", { name: "Move layer 2 up" }).click();
  await expect(rows.nth(0).locator("[data-layer-name]")).toHaveText("Cold burst");
  await field(dialog, "add-layer").click(); await expect(rows).toHaveCount(3);
  await rows.nth(2).getByRole("button", { name: "Delete Layer" }).click(); await expect(rows).toHaveCount(2);
  await expand(dialog, "timeline"); const timeline = field(dialog, "timeline-editor");
  await expect(timeline.locator(".hg-animation-timeline-row")).toHaveCount(3); await expect(timeline.locator(".hg-animation-timeline-marker-event")).toHaveCount(1);
  const healingBlock = timeline.locator('[data-timeline-layer="1"]'), healingCanvas = healingBlock.locator("..");
  await expect.poll(async () => {
    const block = await healingBlock.elementHandle();
    if (!block) return false;
    await page.waitForTimeout(180);
    return block.evaluate(node => node.isConnected).catch(() => false);
  }).toBe(true);
  await expect(healingBlock).toBeVisible();
  await healingBlock.dragTo(healingCanvas, { sourcePosition: { x: 5, y: 10 }, targetPosition: { x: 40, y: 10 } });
  const delayInput = rows.nth(1).locator('[data-layer-field="startDelay"]'); await expect.poll(async () => Number(await delayInput.inputValue())).toBeGreaterThan(.05); await delayInput.fill("0.05");
  await timeline.locator("[data-timeline-zoom-in]").click(); await expect(timeline.locator("[data-timeline-zoom-label]")).toHaveText("120 px / second");
  await timeline.locator("[data-timeline-play]").click(); await expect(dialog.locator(".hg-vfx-animation-sprite")).toHaveCount(3);
  await expect.poll(async () => Number.parseFloat(await timeline.locator("[data-timeline-playhead-label]").textContent())).toBeGreaterThan(0);
  await timeline.locator("[data-timeline-pause]").click(); const pausedAt = await timeline.locator("[data-timeline-playhead-label]").textContent(); await page.waitForTimeout(150); await expect(timeline.locator("[data-timeline-playhead-label]")).toHaveText(pausedAt);
  await timeline.locator("[data-timeline-pause]").click(); await timeline.locator("[data-timeline-stop]").click(); await expect(timeline.locator("[data-timeline-playhead-label]")).toHaveText("0.00s");
  await timeline.locator("[data-timeline-replay]").click(); await expect(dialog.locator(".hg-vfx-animation-sprite")).toHaveCount(3); await timeline.locator("[data-timeline-stop]").click();
  await dialog.getByRole("button", { name: "Save Animation", exact: true }).click();
  await expect(field(dialog, "status")).toContainText("personal library");
  const id = await field(dialog, "select").inputValue();
  const [saved] = (await animationRecords(page)).filter(animation => animation.id === id);
  expect(saved.layers).toHaveLength(2); expect(saved.layers.map(layer => layer.animationId)).toEqual(["cold_burst_01", "healing_burst_01"]);
  expect(saved.layers[1]).toMatchObject({ startDelay: .05, duration: .4, scale: 1.4, opacity: .55, offsetX: 12, offsetY: -8, rotation: 30, blendMode: "screen", placement: "target", followTarget: true });
  await field(dialog, "close").click();
  dialog = await openLibrary(page); await field(dialog, "select").selectOption(id); await field(dialog, "edit").click(); await expand(dialog, "layers");
  rows = field(dialog, "layer-list").locator("[data-layer-index]"); await expect(rows).toHaveCount(2);
  await expect(rows.nth(0).locator("[data-layer-id]")).toHaveText("cold_burst_01");
  await expect(rows.nth(1).locator('[data-layer-field="startDelay"]')).toHaveValue("0.05");
});

test("editor validation, replay, close cleanup and responsive layout remain usable", async ({ page }) => {
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  const dialog = await openLibrary(page);
  await field(dialog, "search").fill("no-such-animation"); await field(dialog, "edit").click();
  await expect(field(dialog, "status")).toContainText("Choose an animation first");
  await field(dialog, "search").fill("");
  await field(dialog, "custom").click(); await dialog.getByRole('button', { name: 'Magic', exact: true }).click(); await field(dialog, "name").fill("Missing image");
  await field(dialog, "draft-preview").click(); await expect(field(dialog, "status")).toContainText("Choose a sprite sheet");
  await field(dialog, "file").setInputFiles({ name: "broken.png", mimeType: "image/png", buffer: Buffer.from("not a png") });
  await expect(field(dialog, "file-info")).toContainText("broken.png");
  await field(dialog, "draft-preview").click(); await expect(field(dialog, "status")).toContainText("Unable to load");
  await expect(dialog.locator(".hg-map-vfx-effect")).toHaveCount(0);
  await field(dialog, "editor-cancel").click();
  await field(dialog, "select").selectOption("sword_slash_01");
  await field(dialog, "preview-fps").fill("0"); await field(dialog, "play").click();
  await expect(field(dialog, "status")).toContainText("FPS");
  await field(dialog, "preview-fps").fill("24");
  await field(dialog, "replay").click(); await field(dialog, "replay").click();
  await expect(dialog.locator(".hg-map-vfx-effect")).toHaveCount(1);
  await page.keyboard.press("Escape"); await expect(dialog).not.toBeVisible();
  await expect(dialog).not.toHaveAttribute("open", "");
  await expect(dialog.locator(".hg-map-vfx-effect")).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("#battleToolsMenu").evaluate(el => { el.open = true; });
  await page.locator("#battleToolsMenu").evaluate(el => { el.open = true; }); await page.locator("#animationLibraryButton").click();
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  expect(errors).toEqual([]);
});

test("shared renderer preserves full rectangular cells, pivots, flips and alpha", async ({ page }) => {
  await page.goto("/output/vfx/priority-seven/index.html");
  await page.addStyleTag({ url: "/assets/styles/app.css" });
  const result = await page.evaluate(async () => {
    const { createAnimationLibrary } = await import("/vfx/animationLibrary.js");
    const { createAnimationPlayer } = await import("/vfx/animationPlayer.js");
    const { createBattleMapEffectEngine } = await import("/vfx/effectEngine.js");
    const canvas = document.createElement("canvas"); canvas.width = 800; canvas.height = 200;
    const ctx = canvas.getContext("2d"); ctx.fillStyle = "rgba(80,160,255,.5)"; ctx.fillRect(0,0,100,100);
    const library = createAnimationLibrary(); library.registerAnimation({ id: "rect", name: "Rect", sprite: canvas.toDataURL(),
      grid: { columns: 4, rows: 2 }, frameCount: 1, fps: 1, anchorX: 0, anchorY: 1, playback: "loop" });
    const surface = document.createElement("div"); surface.style.cssText = "position:relative;width:500px;height:400px"; document.body.append(surface);
    const engine = createBattleMapEffectEngine({ surface }); const player = createAnimationPlayer({ engine, library });
    const played = await player.playAnimation("rect", { x: 220, y: 180, rotation: 90, flipX: true });
    const node = surface.querySelector(".hg-vfx-sprite"), effect = node.parentElement;
    const snapshot = { ok: played.ok, width: parseFloat(node.style.width), height: parseFloat(node.style.height),
      transform: node.style.transform, pivot: node.style.transformOrigin, angle: effect.style.getPropertyValue("--hg-vfx-rotation"),
      blend: node.style.mixBlendMode, pointer: getComputedStyle(node).pointerEvents,
      backgroundPosition: node.style.backgroundPosition, backgroundSize: node.style.backgroundSize };
    surface.style.width = "1000px"; surface.style.height = "800px"; engine.refresh();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    snapshot.resized = { x: parseFloat(effect.style.left), y: parseFloat(effect.style.top) };
    player.destroy(); engine.destroy(); snapshot.remaining = surface.querySelectorAll(".hg-map-vfx-effect").length; surface.remove(); return snapshot;
  });
  expect(result).toMatchObject({ ok: true, width: 160, height: 80, angle: "90deg", blend: "normal", pointer: "none", remaining: 0 });
  expect(result.transform).toContain("translate(0%, -100%) scale(-1, 1)");
  expect(result.pivot).toBe("0% 100%"); expect(result.backgroundPosition).toBe("0px 0px");
  expect(result.backgroundSize).toBe("640px 160px");
  expect(result.resized).toEqual({ x: 440, y: 360 });
});

test("animation browser offers thumbnails, style and collection filters, favorites, recents and remixes", async ({ page }, testInfo) => {
  const errors = [], imageRequests = []; page.on("pageerror", e => errors.push(e.message));
  page.on("request", request => { if (request.resourceType() === "image") imageRequests.push(request.url()); });
  const dialog = await openLibrary(page);
  await expect(dialog.locator(".hg-animation-card")).toHaveCount(6);
  // Thumbnails outside the dialog viewport load only when brought into view.
  await dialog.locator(".hg-animation-card").last().scrollIntoViewIfNeeded();
  await expect.poll(() => dialog.locator("[data-thumbnail-id]").evaluateAll(nodes => nodes.filter(n => n.style.backgroundImage).length)).toBe(6);
  expect(imageRequests.some(url => /assets\/vfx\/thumbnails\/.+\.webp/.test(url))).toBe(true);
  expect(imageRequests.some(url => /sword-slash-test|fireball-impact-alpha-6x6|regeneration\.png|cold-cast-6x6|fire-impact-spritesheet|radiant-spear\.png/.test(url))).toBe(false);
  await dialog.getByRole("tab", { name: "Magic", exact: true }).click(); await field(dialog, "filter-style").selectOption("impact"); await expect(dialog.locator(".hg-animation-card")).toHaveCount(3);
  await dialog.locator('[data-choose-animation="fireball_explosion_01"]').click();
  await dialog.getByRole("button", { name: "Favorite Fireball explosion", exact: true }).click();
  await dialog.locator(".hg-animation-filters summary").click(); await field(dialog, "favorites").check(); await field(dialog, "filter-tags").fill("fire");
  await expect(dialog.locator(".hg-animation-card")).toHaveCount(1); await field(dialog, "filter-tags").fill("ice"); await expect(dialog.locator(".hg-animation-card")).toHaveCount(0);
  await field(dialog, "filter-tags").fill(""); await field(dialog, "favorites").uncheck(); await field(dialog, "filter-style").selectOption(""); await field(dialog, "recent").check();
  await expect(dialog.locator(".hg-animation-card")).toHaveCount(1); await expect(field(dialog, "select")).toHaveValue("fireball_explosion_01");
  await field(dialog, "recent").uncheck(); await dialog.locator(".hg-animation-filters summary").click();
  await dialog.evaluate(el => { el.scrollTop = 0; }); await page.screenshot({ path: testInfo.outputPath("animation-browser.png") });
  await field(dialog, "duplicate").click(); await expect(field(dialog, "name")).toHaveValue("Fireball explosion copy");
  await field(dialog, "name").fill("Blue fire remix"); await field(dialog, "tags").fill("fire, blue, custom sparkle"); await field(dialog, "collections").fill("Gary, Boss Attacks");
  await dialog.getByRole("button", { name: "Save Animation", exact: true }).click(); await expect(field(dialog, "status")).toContainText("saved for this session");
  await field(dialog, "search").fill("custom sparkle"); await expect(dialog.locator(".hg-animation-card")).toHaveCount(1);
  await field(dialog, "search").fill(""); await dialog.getByRole("tab", { name: "My Animations", exact: true }).click(); await field(dialog, "collection").selectOption("gary");
  await expect(dialog.locator(".hg-animation-card")).toContainText(["Blue fire remix"]);
  await field(dialog, "collection").selectOption(""); await dialog.getByRole("tab", { name: "All", exact: true }).click(); await field(dialog, "select").selectOption("fireball_explosion_01"); await field(dialog, "edit").click();
  await expect(field(dialog, "name")).toHaveValue("Fireball explosion"); expect(errors).toEqual([]);
});

test("animation library stays bounded at 50, 100, 500 and 1000 records without requesting sprite sheets", async ({ page }) => {
  let spriteRequests = 0, thumbnailRequests = 0;
  await page.route("https://sprites.test/**", route => { spriteRequests++; return route.fulfill({ contentType: "image/png", body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAF/gL+XwL5WQAAAABJRU5ErkJggg==", "base64") }); });
  await page.route("https://thumbs.test/**", route => { thumbnailRequests++; return route.fulfill({ contentType: "image/webp", body: Buffer.from("UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEALmk0mk0iIiIiIgBoSygABc6zbAAA", "base64") }); });
  await page.goto("?smokeTest=1&vfxTest=1");
  const results = await page.evaluate(async () => {
    const [{ createAnimationLibrary }, { createAnimationSelector }] = await Promise.all([
      import("/vfx/animationLibrary.js"), import("/vfx/animationBrowser.js")
    ]);
    const output = [];
    for (const count of [50, 100, 500, 1000]) {
      const library = createAnimationLibrary();
      for (let index = 0; index < count; index++) library.registerAnimation({
        id: `scale_${count}_${index}`, name: `Scale animation ${String(index).padStart(4, "0")}`,
        sprite: `https://sprites.test/${count}/${index}.png`, thumbnailUrl: `https://thumbs.test/${count}/${index}.webp`,
        grid: { columns: 6, rows: 6 }, frameCount: 36
      });
      const container = document.createElement("div");
      container.style.cssText = "position:fixed;inset:0 auto auto 0;width:720px;height:560px;overflow:auto;z-index:99999;background:#111";
      document.body.append(container);
      const started = performance.now();
      const selector = createAnimationSelector({ container, library });
      await new Promise(resolve => setTimeout(resolve, 75));
      output.push({ count, cards: container.querySelectorAll(".hg-animation-card").length, milliseconds: performance.now() - started });
      selector.destroy();
      container.remove();
    }
    return output;
  });
  expect(results.map(result => [result.count, result.cards])).toEqual([[50, 24], [100, 24], [500, 24], [1000, 24]]);
  expect(Math.max(...results.map(result => result.milliseconds))).toBeLessThan(1500);
  expect(spriteRequests).toBe(0);
  expect(thumbnailRequests).toBeGreaterThan(0);
  expect(thumbnailRequests).toBeLessThanOrEqual(96);
});

test("advanced projectile settings survive Simple Mode save and the preview pauses without drifting", async ({ page }, testInfo) => {
  const errors = []; page.on("pageerror", e => errors.push(e.message)); const dialog = await openLibrary(page);
  await field(dialog, "select").selectOption("cold_burst_01"); await field(dialog, "duplicate").click();
  await expect(section(dialog, "direction")).not.toBeVisible();
  await field(dialog, "name").fill("Directional ice missile"); await field(dialog, "advanced-mode").check(); await field(dialog, "preset").selectOption("projectile"); await field(dialog, "apply-preset").click();
  await field(dialog, "advanced-mode").check(); await expect(section(dialog, "direction")).toBeVisible();
  await field(dialog, "frames").fill("12"); await field(dialog, "start").fill("6"); await expect(field(dialog, "end")).toHaveValue("17"); await field(dialog, "reverse").check();
  await field(dialog, "speed").fill("0.75"); await field(dialog, "travel-speed").fill("60"); await field(dialog, "arc").fill("45");
  await field(dialog, "lock").uncheck(); await field(dialog, "scale-x").fill("1.5"); await field(dialog, "scale-y").fill("0.5"); await field(dialog, "offset-x").fill("8");
  await dialog.getByRole("button", { name: "Bottom", exact: true }).click();
  await expand(dialog, "direction"); await field(dialog, "source-direction").selectOption("up"); await field(dialog, "rotation").fill("10"); await field(dialog, "flip-x").check();
  await expand(dialog, "visual"); await slider(dialog, "opacity", 70); await field(dialog, "tint-enabled").check(); await field(dialog, "tint").fill("#3355ff"); await slider(dialog, "tint-strength", 60);
  await field(dialog, "fade-in").fill("0.2"); await field(dialog, "fade-out").fill("0.25");
  await field(dialog, "background").selectOption("light"); await dialog.locator(".hg-animation-preview-tools summary").click();
  await field(dialog, "show-frame").check(); await field(dialog, "show-bounds").check(); await field(dialog, "show-pivot").check();
  await field(dialog, "draft-preview").click(); const effect = dialog.locator(".hg-vfx-animation-sprite"); await expect(effect).toHaveCount(1);
  await expect(effect.locator("feColorMatrix")).toHaveCount(1);
  const matrix = (await effect.locator("feColorMatrix").getAttribute("values")).split(" ").map(Number); expect(matrix.slice(-5)).toEqual([0, 0, 0, 1, 0]);
  await field(dialog, "pause").click(); await expect(field(dialog, "pause")).toHaveText("Resume");
  const before = await effect.evaluate(el => ({ frame: el.dataset.animationFrame, x: el.style.left, y: el.style.top }));
  await page.waitForTimeout(350); expect(await effect.evaluate(el => ({ frame: el.dataset.animationFrame, x: el.style.left, y: el.style.top }))).toEqual(before);
  await field(dialog, "pause").click(); await expect.poll(() => effect.evaluate(el => el.style.left)).not.toBe(before.x);
  await field(dialog, "pause").click(); await dialog.evaluate(el => { el.scrollTop = 0; }); await page.screenshot({ path: testInfo.outputPath("advanced-projectile.png") });
  await field(dialog, "advanced-mode").uncheck(); await dialog.getByRole("button", { name: "Save Animation", exact: true }).click();
  await expect(field(dialog, "status")).toContainText("saved for this session"); await field(dialog, "edit").click(); await field(dialog, "advanced-mode").check();
  await expand(dialog, "direction"); await expect(field(dialog, "source-direction")).toHaveValue("up"); await expect(field(dialog, "rotation")).toHaveValue("10"); await expect(field(dialog, "flip-x")).toBeChecked();
  await expand(dialog, "visual"); await expect(field(dialog, "tint")).toHaveValue("#3355ff"); await expect(field(dialog, "opacity")).toHaveValue("70");
  await expect(field(dialog, "scale-x")).toHaveValue("1.5"); await expect(field(dialog, "anchor-y")).toHaveValue("1"); await expect(field(dialog, "frames")).toHaveValue("12");
  await field(dialog, "close").click(); await expect(dialog.locator(".hg-map-vfx-effect")).toHaveCount(0); expect(errors).toEqual([]);
});

test("new animations derive placement from behavior and legacy animations keep manual geometry", async ({ page }) => {
  const dialog = await openLibrary(page);
  await field(dialog, "custom").click(); await dialog.getByRole("button", { name: "Magic", exact: true }).click();
  await expect(field(dialog, "override-placement")).not.toBeChecked(); await expect(field(dialog, "placement-controls")).toBeHidden();
  const cases = [
    ["projectile", "source-to-target", false, false, false, "Face target"],
    ["melee", "source-toward-target", true, false, false, "Face target"],
    ["beam", "between", true, true, false, "Follow target: Yes"],
    ["source-effect", "source", true, false, false, "Follow source: Yes"],
    ["target-effect", "target", false, true, false, "Follow target: Yes"],
    ["ground", "map", false, false, true, "WORLD"],
    ["summon", "target", false, false, false, "TARGET"],
    ["attached", "target", false, true, false, "Follow target: Yes"]
  ];
  for (const [behavior, spawn, followSource, followTarget, fixed, summary] of cases) {
    await field(dialog, "behavior").selectOption(behavior);
    await expect(field(dialog, "spawn")).toHaveValue(spawn); await expect(field(dialog, "follow-source")).toBeChecked({ checked: followSource });
    await expect(field(dialog, "follow-target")).toBeChecked({ checked: followTarget }); await expect(field(dialog, "fixed-map")).toBeChecked({ checked: fixed });
    await expect(field(dialog, "placement-summary")).toContainText(summary);
  }
  await field(dialog, "behavior").selectOption("aura"); await expect(field(dialog, "playback")).toHaveValue("loop"); await expect(field(dialog, "loops")).toHaveValue("0");
  await field(dialog, "override-placement").check(); await expect(field(dialog, "placement-controls")).toBeVisible();
  await field(dialog, "spawn").selectOption("map"); await field(dialog, "follow-source").uncheck();
  await field(dialog, "editor-cancel").click(); await field(dialog, "select").selectOption("sword_slash_01"); await field(dialog, "duplicate").click();
  await expect(field(dialog, "override-placement")).toBeChecked(); await expect(field(dialog, "placement-controls")).toBeVisible();
  // The built-in predates behavior-derived placement, so its original WORLD /
  // non-following geometry remains untouched when duplicated and edited.
  await expect(field(dialog, "spawn")).toHaveValue("map"); await expect(field(dialog, "follow-source")).not.toBeChecked();
});

test("creator debugger shows runtime geometry, facing, follow state and every quick distance", async ({ page }) => {
  const dialog = await openLibrary(page);
  await field(dialog, "select").selectOption("sword_slash_01"); await field(dialog, "duplicate").click();
  await expect(field(dialog, "show-points")).toBeChecked();
  expect(await field(dialog, "distance").locator("option").evaluateAll(options => options.map(option => option.value)))
    .toEqual(["adjacent", "5", "10", "15", "30", "60", "90", "120", "custom"]);
  await dialog.locator(".hg-animation-preview-tools > summary").click();
  await field(dialog, "advanced-mode").check(); await field(dialog, "override-placement").uncheck();
  await field(dialog, "behavior").selectOption("projectile"); await field(dialog, "travel-speed").fill("20"); await field(dialog, "distance").selectOption("30");
  await field(dialog, "draft-preview").click(); const debug = dialog.locator(".hg-animation-runtime-debug"); await expect(debug).toBeVisible();
  await expect(debug.locator("[data-animation-debug-info]")).toContainText("SOURCE → TARGET");
  const state = await debug.evaluate(root => ({ info: root.querySelector("[data-animation-debug-info]").textContent,
    markers: [...root.querySelectorAll("[data-debug-marker]")].map(node => node.dataset.debugMarker),
    path: root.querySelector(".hg-animation-debug-path").dataset.pathKind,
    distance: root.querySelector(".hg-animation-debug-distance").textContent }));
  expect(state.info).toContain("SOURCE → TARGET"); expect(state.info).toContain("Distance: 30 ft"); expect(state.info).toContain("Behavior: Projectile");
  expect(state.info).toContain("Placement: Source To Target"); expect(state.info).toContain("Facing: Target"); expect(state.info).toContain("Follow Source: No"); expect(state.info).toContain("Follow Target: No"); expect(state.info).toContain("Angle:");
  expect(state.markers).toEqual(["source", "target", "spawn", "impact", "pivot"]); expect(state.path).toBe("projectile"); expect(state.distance).toBe("30 ft");
  await field(dialog, "stop").click();
});

test("preview source attachments follow dragged tokens and beam stretching spans the endpoints", async ({ page }) => {
  const dialog = await openLibrary(page); await field(dialog, "select").selectOption("healing_burst_01"); await field(dialog, "duplicate").click();
  await field(dialog, "advanced-mode").check();
  await field(dialog, "preset").selectOption("aura"); await field(dialog, "apply-preset").click(); await field(dialog, "draft-preview").click();
  const effect = dialog.locator(".hg-vfx-animation-sprite"); await expect(effect).toHaveCount(1);
  const before = await effect.evaluate(el => Number.parseFloat(el.style.left));
  const source = field(dialog, "source"); await source.focus(); await source.press("ArrowRight"); await source.press("ArrowRight");
  await expect.poll(() => effect.evaluate(el => Number.parseFloat(el.style.left))).toBeGreaterThan(before + 5);
  await field(dialog, "stop").click(); await field(dialog, "preset").selectOption("beam"); await field(dialog, "apply-preset").click(); await field(dialog, "draft-preview").click();
  await expect(effect).toHaveCount(1);
  const readSize = () => dialog.evaluate(el => { const a = el.querySelector("[data-animation-source]").getBoundingClientRect(), b = el.querySelector("[data-animation-target]").getBoundingClientRect(); const sprite = el.querySelector(".hg-vfx-animation-sprite .hg-vfx-sprite"); const matrix = new DOMMatrix(getComputedStyle(sprite).transform); return { distance: Math.hypot(b.left - a.left, b.top - a.top), width: parseFloat(sprite.style.width) * Math.hypot(matrix.a, matrix.b), height: parseFloat(sprite.style.height) * Math.hypot(matrix.c, matrix.d) }; });
  // Beam sizing is applied by the renderer on its first frame.
  await expect.poll(async () => { const size = await readSize(); return Math.abs(size.width - size.distance); }).toBeLessThan(.5);
  await expect.poll(async () => Math.abs((await readSize()).height - 24)).toBeLessThan(.5);
  await field(dialog, "stop").click(); await expect(effect).toHaveCount(0);
});

test("sprite inspection warns on opaque and fractional cells without blocking a valid upload", async ({ page }) => {
  const dialog = await openLibrary(page); await field(dialog, "custom").click(); await dialog.getByRole('button', { name: 'Magic', exact: true }).click(); await field(dialog, "name").fill("Opaque test marker");
  const data = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 101; c.height = 99; const ctx = c.getContext("2d"); ctx.fillStyle = "#225588"; ctx.fillRect(0, 0, 101, 99); return c.toDataURL().split(",")[1]; });
  await field(dialog, "file").setInputFiles({ name: "opaque.png", mimeType: "image/png", buffer: Buffer.from(data, "base64") });
  await expect(field(dialog, "sheet-stats")).toContainText("101 × 99"); await expect(field(dialog, "sheet-stats")).toContainText("do not divide evenly"); await expect(field(dialog, "sheet-stats")).toContainText("No transparency detected");
  await dialog.getByRole("button", { name: "Save Animation", exact: true }).click(); await expect(field(dialog, "status")).toContainText("saved for this session");
});

test("optional animation sound follows the frame clock, respects mute and disposes with the sprite", async ({ page }) => {
  await openLibrary(page);
  await page.evaluate(async () => {
    const [{ createAnimationLibrary }, { createAnimationPlayer }, { createBattleMapEffectEngine }] = await Promise.all([
      import("/vfx/animationLibrary.js"), import("/vfx/animationPlayer.js"), import("/vfx/effectEngine.js")]);
    const original = window.Audio, calls = []; let enabled = true;
    window.Audio = class {
      constructor(src) { this.src = src; this.plays = 0; this.pauses = 0; calls.push(this); }
      play() { this.plays++; return Promise.resolve(); }
      pause() { this.pauses++; }
      removeAttribute() { this.src = null; }
      load() { this.disposed = true; }
    };
    const surface = document.createElement("div"); surface.style.cssText = "position:relative;width:400px;height:300px"; document.body.appendChild(surface);
    const library = createAnimationLibrary(); library.registerAnimation({ id: "sound_test", name: "Sound test", sprite: "./assets/vfx/combat/melee/sword-slash-test.png", grid: { columns: 6, rows: 6 }, fps: 60,
      playback: "loop", timing: { speed: 4 }, sound: { src: "./assets/audio/spells/lightning-bolt.mp3", volume: .3, startFrame: 10, playbackRate: 1.5 } });
    const engine = createBattleMapEffectEngine({ surface }), player = createAnimationPlayer({ engine, library, isSoundEnabled: () => enabled });
    const result = await player.playAnimation("sound_test", { x: 100, y: 100 });
    window.animationSoundTest = { calls, surface, engine, player, result, mute: () => { enabled = false; }, destroy() { player.destroy(); engine.destroy(); surface.remove(); window.Audio = original; } };
  });
  await expect.poll(() => page.evaluate(() => window.animationSoundTest.calls[0]?.plays)).toBe(1);
  await page.waitForTimeout(220); expect(await page.evaluate(() => window.animationSoundTest.calls[0].plays)).toBe(1);
  expect(await page.evaluate(() => window.animationSoundTest.calls[0].volume)).toBe(.3);
  expect(await page.evaluate(() => window.animationSoundTest.calls[0].playbackRate)).toBe(1.5);
  await page.evaluate(() => window.animationSoundTest.mute());
  await expect.poll(() => page.evaluate(() => window.animationSoundTest.calls[0].pauses)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.animationSoundTest.engine.getState().activeCount)).toBe(1);
  await page.evaluate(() => window.animationSoundTest.destroy());
  expect(await page.evaluate(() => window.animationSoundTest.calls[0].disposed)).toBe(true);
  expect(await page.evaluate(() => window.animationSoundTest.engine.getState().activeCount)).toBe(0);
});
