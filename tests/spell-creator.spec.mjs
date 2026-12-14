import {DEFAULT_SPELLS} from '../data/defaultSpells.js';
import {buildSpellPresetInventory} from '../spells/spellPresetInventory.js';
import { expect, test } from "@playwright/test";

test("Spell Creator saves, filters, previews, attaches animations, and publishes one canonical record", async ({ page }) => {
  await page.goto("/tests/browser-pages/spell-creator-self-test.html");
  await page.locator('[data-spell-field="name"]').fill("Frost Chain");
  await page.locator('[data-spell-field="level"]').selectOption("2");
  await page.locator('[data-spell-field="school"]').selectOption("Evocation");
  await page.locator('[data-spell-field="classes"]').fill("Wizard, Sorcerer");
  await page.locator('[data-spell-field="damageType"]').selectOption("Cold");
  await page.locator('[data-spell-field="damageDice"]').fill("4d6");
  await page.locator('[data-spell-field="description"]').fill("Chains one target in supernatural frost.");
  await page.locator('[data-spell-field="concentration"]').check();
  const animationButton = page.getByRole("button", { name: "Attach / Edit Animations" });
  await animationButton.evaluate((button) => button.scrollIntoView({ block: "center" }));
  await animationButton.click();
  await expect(page.locator("[data-spell-status]")).toContainText("Animation sequence attached");
  await expect(page.locator("[data-spell-animation-summary]")).toHaveText("cast → impact");
  await expect(page.locator("[data-spell-preview]")).toContainText("Frost Chain");
  await expect(page.locator("[data-spell-preview]")).toContainText("4d6 · Cold");
  await page.getByRole("button", { name: "Save to My Library" }).click();
  await expect(page.locator("[data-spell-library]")).toContainText("Frost Chain");

  await page.locator('[data-spell-filter="className"]').selectOption("Wizard");
  await page.locator('[data-spell-filter="damageType"]').selectOption("Cold");
  await expect(page.locator("[data-spell-library]")).toContainText("Frost Chain");
  await page.locator('[data-spell-filter="level"]').selectOption("3");
  await expect(page.locator("[data-spell-library]")).toContainText("No personal spells match");
  await page.locator('[data-spell-filter="level"]').selectOption("");

  await page.getByRole("button", { name: "Preview Animation" }).click();
  expect(await page.evaluate(() => window.__animationPreviews)).toBe(1);
  await page.locator(".hg-overflow-menu > summary").click();
  await page.getByRole("button", { name: "Publish to Workshop" }).click();
  const published = await page.evaluate(() => window.__published);
  expect(published.assetType).toBe("spell");
  expect(published.sourceScope).toBe("user:user-1");
  expect(published.content.classes).toEqual(["Wizard", "Sorcerer"]);
  expect(published.content.animations.impact.animationId).toBe("frost-impact");
  await page.getByRole("button", { name: "Add to Character" }).click();
  await expect(page.locator("[data-spell-status]")).toHaveText("Spell queued.");
  expect((await page.evaluate(() => window.__characterSpell)).id).toBe("spell-1");
});

test("Spell Creator duplicates independently and fits a mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tests/browser-pages/spell-creator-self-test.html");
  await page.locator('[data-spell-field="name"]').fill("Moon Ward");
  await page.getByRole("button", { name: "Save to My Library" }).click();
  await page.locator(".hg-overflow-menu > summary").click();
  await page.getByRole("button", { name: "Duplicate" }).click();
  await expect(page.locator('[data-spell-field="name"]')).toHaveValue("Moon Ward Copy");
  await page.getByRole("button", { name: "Save to My Library" }).click();
  expect(await page.evaluate(() => window.spellRecords().map((spell) => spell.id))).toHaveLength(2);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("Spell Creator basic edits preserve hidden advanced mechanics", async ({ page }) => {
  await page.goto("/tests/browser-pages/spell-creator-self-test.html");
  await page.evaluate(async () => {
    await window.creator.openSpell({
      id: "advanced-spell",
      name: "Gravity Snare",
      level: 3,
      school: "Transmutation",
      castingTime: "1 action",
      range: "90 ft.",
      duration: "Concentration, up to 1 minute",
      components: "V, S, M",
      material: "a lodestone worth 50 gp",
      materialCostGp: 50,
      materialConsumed: false,
      concentration: true,
      classes: ["Wizard"],
      damage: [{ dice: "3d8", damageType: "Force", atSlotLevel: { 4: "4d8" } }],
      healing: [{ dice: "1d4 + MOD", atSlotLevel: { 4: "2d4 + MOD" } }],
      scaling: { atCharacterLevel: { 5: "4d8" } },
      effects: [{ type: "condition", condition: "restrained" }],
      targeting: (await import("/data/spellTargeting.js")).createSpellTargetingData({ range: "90 ft.", duration: "Concentration, up to 1 minute", concentration: true, areaOfEffect: { type: "sphere", size: 20 } }),
      animations: { impact: { animationId: "gravity-impact" } },
      sourceWorkshopAssetId: "publication-1",
      sourceLibrarySpellId: "source-spell"
    });
  });
  await page.locator('[data-spell-field="name"]').fill("Gravity Snare Revised");
  await page.getByRole("button", { name: "Save to My Library" }).click();
  const saved = await page.evaluate(() => window.spellRecords().find((spell) => spell.id === "advanced-spell"));
  expect(saved.name).toBe("Gravity Snare Revised");
  expect(saved.targeting.area).toEqual({ shape: "sphere", radius: 20 });
  expect(saved.damage[0].atSlotLevel).toEqual({ 4: "4d8" });
  expect(saved.healing[0].atSlotLevel).toEqual({ 4: "2d4 + MOD" });
  expect(saved.scaling.atCharacterLevel).toEqual({ 5: "4d8" });
  expect(saved.effects).toEqual([{ type: "condition", condition: "restrained" }]);
  expect(saved.materialCostGp).toBe(50);
  expect(saved.animations.impact.animationId).toBe("gravity-impact");
  expect(saved.sourceWorkshopAssetId).toBe("publication-1");
  expect(saved.sourceLibrarySpellId).toBe("source-spell");
});

test("Spell Creator advanced controls survive save, reopen, basic edits, and deletion", async ({ page }) => {
  await page.goto("/tests/browser-pages/spell-creator-self-test.html");
  await page.locator('[data-spell-field="name"]').fill("Restoring Sphere");
  await page.locator('[data-spell-field="level"]').selectOption("2");
  await page.locator('[data-spell-field="components"]').fill("V, S, M");
  await page.getByText("Advanced mechanics", { exact: true }).click();
  await page.locator('[data-spell-field="healingDice"]').fill("2d8 + MOD");
  await page.locator('[data-spell-field="materialCostGp"]').fill("50");
  await page.locator('[data-spell-field="materialConsumed"]').check();
  await page.locator('[data-spell-field="targetType"]').selectOption("point");
  await page.locator('[data-spell-field="areaShape"]').selectOption("sphere");
  await page.locator('[data-spell-field="areaSize"]').fill("15");
  await page.locator('[data-spell-field="condition"]').selectOption("restrained");
  await page.locator('[data-spell-scale="3"]').fill("4d6");
  await page.getByRole("button", { name: "Save to My Library" }).click();
  await expect(page.locator('[data-spell-status]')).toContainText("saved to My Library");
  await page.getByRole("button", { name: "New Spell", exact: true }).click();
  await page.locator('[data-library-spell-id="spell-1"]').click();
  await expect(page.locator('[data-spell-field="healingDice"]')).toHaveValue("2d8 + MOD");
  await expect(page.locator('[data-spell-field="areaSize"]')).toHaveValue("15");
  await page.locator('[data-spell-field="name"]').fill("Restoring Sphere Revised");
  await page.getByRole("button", { name: "Save to My Library" }).click();
  await expect(page.locator('[data-spell-status]')).toContainText("saved to My Library");
  const saved = await page.evaluate(() => window.spellRecords()[0]);
  expect(saved.healing[0].dice).toBe("2d8 + MOD");
  expect(saved.targeting.area).toEqual({ shape: "sphere", radius: 15 });
  expect(saved.materialCostGp).toBe(50);
  expect(saved.materialConsumed).toBe(true);
  expect(saved.scaling.atSlotLevel[3]).toBe("4d6");
  expect(saved.effects[0].condition).toBe("restrained");
  await page.locator(".hg-overflow-menu > summary").click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.locator('[data-spell-status]')).toHaveText("Spell deleted.");
  expect(await page.evaluate(() => window.spellRecords())).toHaveLength(0);
});

test("Spell Creator edits multiple damage/healing components and keeps untouched mechanics", async ({ page }) => {
  await page.goto("/tests/browser-pages/spell-creator-self-test.html");
  await page.evaluate(() => window.creator.openSpell({ id: "components", name: "Twofold", level: 1, range: "60 feet", castingTime: "1 action", damage: [{ dice: "1d6", damageType: "Fire" }, { dice: "1d4", damageType: "Cold", atSlotLevel: { 3: "3d4" }, customMetadata: "keep-me" }], healing: [{ dice: "1d4" }, { dice: "2", atSlotLevel: { 2: "3" } }] }));
  await page.getByText("Advanced mechanics", { exact: true }).click();
  const extra = page.locator('[data-spell-component="damage:0"]');
  await extra.locator('[data-component-dice]').fill("2d4");
  await extra.getByText("Slot scaling", { exact: true }).click();
  await extra.locator('[data-component-scaling="atSlotLevel:3"]').fill("4d4");
  await page.getByRole("button", { name: "Add damage component", exact: true }).click();
  await page.locator('[data-spell-component="damage:1"] [data-component-dice]').fill("3d6");
  await page.locator('[data-spell-component="healing:0"] [data-component-dice]').fill("4");
  await page.getByText("Damage by character level", { exact: true }).click();
  await page.locator('[data-spell-character-scale="5"]').fill("2d6");
  await page.getByRole("button", { name: "Save to My Library" }).click();
  await expect(page.locator('[data-spell-status]')).toContainText("saved to My Library");
  const saved = await page.evaluate(() => window.spellRecords()[0]);
  expect(saved.damage).toHaveLength(3);
  expect(saved.damage[1]).toMatchObject({ dice: "2d4", atSlotLevel: { 3: "4d4" }, customMetadata: "keep-me" });
  expect(saved.damage[0].atCharacterLevel[5]).toBe("2d6");
  expect(saved.healing[1]).toMatchObject({ dice: "4", atSlotLevel: { 2: "3" } });
  await page.getByRole("button", { name: "New Spell", exact: true }).click();
  await page.locator('[data-library-spell-id="components"]').click();
  await expect(page.locator('[data-spell-component="damage:1"] [data-component-dice]')).toHaveValue("3d6");
});

test("spell browsing filters concentration, rituals, secondary damage types and stable sort order", async ({ page }) => {
  await page.goto("/tests/browser-pages/spell-creator-self-test.html");
  await page.evaluate(async () => {
    for (const spell of [
      { id: "z", name: "Zebra", level: 1, concentration: true, ritual: false, damage: [{ dice: "1d6", damageType: "Fire" }, { dice: "1d4", damageType: "Cold" }] },
      { id: "a", name: "Amber", level: 2, ritual: true }
    ]) { await window.creator.openSpell(spell); await window.creator.save(); }
  });
  await page.locator('[data-spell-filter="sort"]').selectOption("name");
  await expect(page.locator('[data-library-spell-id] strong')).toHaveText(["Amber", "Zebra"]);
  await page.locator('[data-spell-filter="sort"]').selectOption("level");
  await expect(page.locator('[data-library-spell-id] strong')).toHaveText(["Zebra", "Amber"]);
  await page.locator('[data-spell-filter="concentration"]').selectOption("true");
  await expect(page.locator('[data-library-spell-id] strong')).toHaveText(["Zebra"]);
  await page.locator('[data-spell-filter="damageType"]').selectOption("Cold");
  await expect(page.locator('[data-library-spell-id] strong')).toHaveText(["Zebra"]);
  await page.locator('[data-spell-filter="damageType"]').selectOption("");
  await page.locator('[data-spell-filter="concentration"]').selectOption("");
  await page.locator('[data-spell-filter="ritual"]').selectOption("true");
  await expect(page.locator('[data-library-spell-id] strong')).toHaveText(["Amber"]);
});

test('spell presets: catalog categorizes every spell, filters coverage, and pages without losing the draft',async({page})=>{
 await page.goto('/tests/browser-pages/spell-creator-self-test.html');await page.locator('[data-spell-field="name"]').fill('Keep this draft');
 const catalog=page.locator('[data-spell-preset-browser]');await catalog.locator(':scope > summary').click();await expect(catalog).toContainText('20 categories');await expect(catalog).toContainText(buildSpellPresetInventory(DEFAULT_SPELLS).supportedResults+' supported result recipes');await expect(catalog.locator('[data-preset-count]')).toContainText('368 matching spells');await expect(catalog.locator('[data-preset-spell]')).toHaveCount(18);await catalog.locator('[data-preset-page="next"]').click();await expect(catalog.locator('[data-preset-count]')).toContainText('19–36');
 await catalog.locator('[data-preset-family]').selectOption('summon');await expect(catalog.locator('[data-preset-count]')).toContainText('20 matching spells');await catalog.locator('[data-preset-coverage]').selectOption('supported-results');await expect(catalog.locator('[data-preset-count]')).toContainText('1 matching spells');await expect(catalog.locator('[data-preset-spell="conjure-animals"]')).toBeVisible();await catalog.locator('[data-preset-family]').selectOption('ward-trigger');await expect(catalog.locator('[data-preset-count]')).toContainText('No spells match');await expect(page.locator('[data-spell-field="name"]')).toHaveValue('Keep this draft');
});

test('spell presets: a catalog template saves with independent mechanics and a different ID',async({page})=>{
 await page.goto('/tests/browser-pages/spell-creator-self-test.html');const catalog=page.locator('[data-spell-preset-browser]');await catalog.locator(':scope > summary').click();await catalog.locator('[data-preset-search]').fill('Fireball');await catalog.locator('[data-preset-spell="fireball"] [data-use-spell-preset]').click();await expect(page.locator('[data-spell-field="name"]')).toHaveValue('Fireball Copy');await page.locator('[data-spell-field="name"]').fill('Cinder Globe');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-status]')).toContainText('saved to My Library');
 const saved=await page.evaluate(()=>window.spellRecords()[0]);expect(saved.id).not.toBe('fireball');expect(saved.behavior.presets).toEqual(['save-damage']);expect(saved.targeting.area).toMatchObject({shape:'sphere',radius:20});expect(saved.damage[0].atSlotLevel['4']).toBe('9d6');expect(saved.targeting.save.success).toBe('half');
});

test('spell presets: choosing a behavior enforces required fields and saves a reusable custom recipe',async({page})=>{
 await page.goto('/tests/browser-pages/spell-creator-self-test.html');await page.locator('[data-spell-field="name"]').fill('Ice Pulse');await page.locator('[data-spell-field="behaviorPreset"]').selectOption('save-damage');await page.locator('[data-spell-field="damageType"]').selectOption('Cold');await page.locator('[data-spell-field="range"]').fill('60 feet');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-status]')).toContainText('saved to My Library');let saved=await page.evaluate(()=>window.spellRecords()[0]);expect(saved.behavior.presets).toEqual(['save-damage']);expect(saved.targeting.save).toMatchObject({ability:'dex',success:'half'});expect(saved.damageDice).toBe('2d6');
 await page.locator('[data-spell-field="saveAbility"]').selectOption('');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-status]')).toContainText('requires a saving throw ability');saved=await page.evaluate(()=>window.spellRecords()[0]);expect(saved.targeting.save.ability).toBe('dex');
});

test('spell presets: catalog and behavior controls fit a narrow screen',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/tests/browser-pages/spell-creator-self-test.html');const catalog=page.locator('[data-spell-preset-browser]');await catalog.locator(':scope > summary').click();await catalog.locator('[data-preset-family]').selectOption('recurring-area');await expect(catalog.locator('[data-preset-count]')).toContainText('25 matching spells');expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

 test('spell presets: a new timed buff exposes bounded numeric controls and saves its modifier recipe',async({page})=>{
 await page.goto('/tests/browser-pages/spell-creator-self-test.html');await page.locator('[data-spell-field="name"]').fill('Warding Step');await page.locator('[data-spell-field="behaviorPreset"]').selectOption('buff');await page.getByText('Advanced mechanics',{exact:true}).click();await page.locator('[data-spell-field="buffKind"]').selectOption('speed');await page.locator('[data-spell-field="buffValue"]').fill('10');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-status]')).toContainText('saved to My Library');const spell=await page.evaluate(()=>window.spellRecords()[0]);expect(spell.behavior.params.modifiers).toEqual([{kind:'speed',mode:'bonus',value:10}]);
 });


test('roll-die presets: creator saves penalties and rejects incompatible rules without overwriting the saved spell',async({page})=>{
 await page.goto('/tests/browser-pages/spell-creator-self-test.html');await page.locator('[data-spell-field="name"]').fill('Weakening Chant');await page.locator('[data-spell-field="behaviorPreset"]').selectOption('debuff-on-save');await page.getByText('Advanced mechanics',{exact:true}).click();await page.locator('[data-spell-field="buffKind"]').selectOption('saving-throw-die');await page.locator('[data-spell-field="buffMode"]').selectOption('penalty');await page.locator('[data-spell-field="buffValue"]').fill('6');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-status]')).toContainText('saved to My Library');let saved=await page.evaluate(()=>window.spellRecords()[0]);expect(saved.behavior.presets).toEqual(['debuff-on-save']);expect(saved.behavior.params.modifiers).toEqual([{kind:'saving-throw-die',mode:'penalty',value:6}]);expect(saved.targeting.save.ability).toBe('cha');
 await page.locator('[data-spell-field="buffMode"]').selectOption('minimum');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-status]')).toContainText('supported modifiers');saved=await page.evaluate(()=>window.spellRecords()[0]);expect(saved.behavior.params.modifiers[0].mode).toBe('penalty');
});

test('defense preset: an independent Shield template exposes its defense settings and retains edits when reopened',async({page})=>{
 await page.goto('/tests/browser-pages/spell-creator-self-test.html');const catalog=page.locator('[data-spell-preset-browser]');await catalog.locator(':scope > summary').click();await catalog.locator('[data-preset-search]').fill('Shield');await catalog.locator('[data-preset-spell="shield"] [data-use-spell-preset]').click();await page.locator('[data-spell-field="name"]').fill('Silver Aegis');await page.getByText('Defensive reaction rules',{exact:true}).click();await page.locator('[data-spell-field="defenseAcBonus"]').fill('3');await page.locator('[data-spell-field="defenseWard"]').uncheck();await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-status]')).toContainText('saved to My Library');const saved=await page.evaluate(()=>window.spellRecords()[0]);expect(saved.behavior.presets).toEqual(['reaction-defense']);expect(saved.behavior.params.reactionDefense.armorClassBonus).toBe(3);expect(saved.behavior.params.reactionDefense.wardTag).toBeUndefined();expect(saved.castingTime).toContain('reaction');expect(saved.range).toBe('Self');await page.locator('[data-spell-field="range"]').fill('60 feet');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-status]')).toContainText('Self range');expect((await page.evaluate(()=>window.spellRecords()[0])).range).toBe('Self');
});


test('interruption preset: a renamed Counterspell copy saves its rules and rejects incompatible edits',async({page},testInfo)=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/tests/browser-pages/spell-creator-self-test.html');const catalog=page.locator('[data-spell-preset-browser]');await catalog.locator(':scope > summary').click();await catalog.locator('[data-preset-search]').fill('Counterspell');await catalog.locator('[data-preset-spell="counterspell"] [data-use-spell-preset]').click();await page.locator('[data-spell-field="name"]').fill('Silver Interruption');await page.locator('[data-spell-field="behaviorPreset"]').selectOption('spell-interruption');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-status]')).toContainText('saved to My Library');const saved=await page.evaluate(()=>window.spellRecords()[0]);expect(saved.id).not.toBe('counterspell');expect(saved.behavior.presets).toEqual(['spell-interruption']);expect(saved.behavior.params.interruption).toMatchObject({rules:'legacy-2014',rangeFeet:60,resolution:'slot-or-ability-check'});expect(saved.targeting.target.type).toBe('creature');await expect(page.locator('[data-spell-behavior-help]')).toContainText('saved spell casting window');expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);await page.screenshot({path:testInfo.outputPath('interruption-editor-phone.png')});await page.locator('[data-spell-field="range"]').fill('120 feet');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-status]')).toContainText('60 feet');expect((await page.evaluate(()=>window.spellRecords()[0])).range).toBe('60 feet');
});


test('duration presets: phone editor preserves copied upcasts and saves explicit homebrew changes',async({page},testInfo)=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/tests/browser-pages/spell-creator-self-test.html');const catalog=page.locator('[data-spell-preset-browser]');await catalog.locator(':scope > summary').click();await catalog.locator('[data-preset-search]').fill('Major Image');await catalog.locator('[data-preset-spell="major-image"] [data-use-spell-preset]').click();await page.locator('[data-spell-field="name"]').fill('Glass Door');
 const editor=page.locator('[data-spell-duration-editor]');await editor.locator('summary').click();await expect(editor.locator('[data-duration-enabled]')).toBeChecked();await editor.locator('[data-duration-preview]').selectOption('6');await expect(editor.locator('[data-duration-summary]')).toHaveText('At slot level 6: Until dispelled · no concentration required');
 await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-status]')).toContainText('saved to My Library');const saved=await page.evaluate(()=>window.spellRecords()[0]);expect(saved.behavior.params.duration.rulesEdition).toBe('2014');expect(saved.behavior.params.duration.levels[1]).toEqual({slotLevel:6,seconds:null,concentration:false,ending:'until-dispelled'});
 await editor.locator('[data-duration-edition]').selectOption('homebrew');const step=editor.locator('[data-duration-step="6"]');await step.locator('[data-duration-ending]').selectOption('timed');await step.locator('[data-duration-amount]').fill('2');await step.locator('[data-duration-unit]').selectOption('3600');await expect(editor.locator('[data-duration-summary]')).toContainText('2 hours · no concentration required');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-status]')).toContainText('saved to My Library');expect((await page.evaluate(()=>window.spellRecords()[0])).behavior.params.duration.levels[1].seconds).toBe(7200);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);await page.screenshot({path:testInfo.outputPath('duration-editor-phone.png')});
 await editor.locator('[data-duration-enabled]').uncheck();await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-status]')).toContainText('saved to My Library');expect((await page.evaluate(()=>window.spellRecords()[0])).behavior.params.duration).toBeUndefined();
});


test('stabilization preset: a new healing spell saves safe defaults and explains its zero-HP limits',async({page})=>{
 await page.goto('/tests/browser-pages/spell-creator-self-test.html');await page.locator('[data-spell-field="name"]').fill('Steady Soul');await page.locator('[data-spell-field="behaviorPreset"]').selectOption('stabilization');await expect(page.locator('[data-spell-behavior-help]')).toContainText('one living creature at zero HP');await expect(page.locator('[data-spell-field="range"]')).toHaveValue('Touch');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-status]')).toContainText('saved to My Library');const saved=await page.evaluate(()=>window.spellRecords()[0]);expect(saved.behavior.presets).toEqual(['stabilization']);expect(saved.behavior.params.excludedCreatureTypes).toEqual(['undead','construct']);expect(saved.damage).toEqual([]);expect(saved.healing).toEqual([]);await page.locator('[data-spell-field="damageDice"]').fill('1d8');await page.locator('[data-spell-field="damageType"]').selectOption('Fire');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-status]')).toContainText('non-damaging preset');expect((await page.evaluate(()=>window.spellRecords()[0])).damage).toEqual([]);
});

test('temporary HP presets expose complete slot amounts, preserve copies and reject oversized formulas',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/tests/browser-pages/spell-creator-self-test.html');await page.locator('[data-spell-field="name"]').fill('Borrowed Vigor');await page.locator('[data-spell-field="level"]').selectOption('1');await page.locator('[data-spell-field="behaviorPreset"]').selectOption('temporary-hp');await expect(page.locator('[data-spell-temporary-hp-editor]')).toBeVisible();await expect(page.locator('[data-spell-field="healingDice"]')).toBeHidden();await page.locator('[data-spell-temporary-hp-scale="1"]').fill('2d4 + 3');await page.locator('[data-spell-temporary-hp-scale="2"]').fill('2d4 + 8');await expect(page.locator('[data-spell-preview]')).toContainText('1: 2d4 + 3 · 2: 2d4 + 8');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-library]')).toContainText('Borrowed Vigor');
 const first=await page.evaluate(()=>window.spellRecords()[0]);expect(first.temporaryHpBySlotLevel).toEqual({'1':'2d4 + 3','2':'2d4 + 8'});expect(first.healing).toEqual([]);expect(first.behavior.presets).toEqual(['temporary-hp']);
 await page.evaluate(()=>window.creator.openSpell(window.spellRecords()[0]));await expect(page.locator('[data-spell-temporary-hp-scale="2"]')).toHaveValue('2d4 + 8');await page.locator('[data-spell-temporary-hp-scale="2"]').fill('100000 + 1');await expect(page.locator('[data-spell-behavior-help]')).toContainText('bounded slot amounts');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();expect((await page.evaluate(()=>window.spellRecords()[0])).temporaryHpBySlotLevel['2']).toBe('2d4 + 8');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

test('healing pools: complete amounts and recipient limits survive mobile edits and independent copies',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/tests/browser-pages/spell-creator-self-test.html');await page.locator('[data-spell-field="name"]').fill('Shared Recovery');await page.locator('[data-spell-field="level"]').selectOption('1');await page.locator('[data-spell-field="behaviorPreset"]').selectOption('healing-pool');await expect(page.locator('[data-spell-healing-pool-editor]')).toBeVisible();await page.locator('[data-spell-field="healingDice"]').fill('40');await page.locator('[data-spell-field="healingPoolMaximum"]').fill('3');await page.locator('[data-spell-healing-pool-scale="2"]').fill('60');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-library]')).toContainText('Shared Recovery');const first=await page.evaluate(()=>window.spellRecords()[0]);expect(first.behavior.params.maxTargets).toBe(3);expect(first.behavior.presets).toEqual(['healing-pool']);expect(first.healing[0].dice).toBe('40');expect(first.healing[0].atSlotLevel['2']).toBe('60');
 await page.evaluate(()=>window.creator.openSpell(window.spellRecords()[0]));await expect(page.locator('[data-spell-field="healingPoolMaximum"]')).toHaveValue('3');await expect(page.locator('[data-spell-healing-pool-scale="2"]')).toHaveValue('60');await page.locator('.hg-overflow-menu > summary').click();await page.getByRole('button',{name:'Duplicate',exact:true}).click();await page.getByRole('button',{name:'Save to My Library',exact:true}).click();expect(await page.evaluate(()=>window.spellRecords().length)).toBe(2);const copy=await page.evaluate(()=>window.spellRecords()[1]);expect(copy.id).not.toBe(first.id);expect(copy.behavior.params.healingPool).toEqual(first.behavior.params.healingPool);expect(copy.healing).toEqual(first.healing);
 await page.locator('[data-spell-healing-pool-scale="2"]').fill('100000 + 1');await expect(page.locator('[data-spell-behavior-help]')).toContainText('bounded complete healing formulas');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();expect((await page.evaluate(()=>window.spellRecords()[1])).healing[0].atSlotLevel['2']).toBe('60');expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

test('explicit healing-pool conversion clears hidden repeat timing while basic manual edits preserve it',async({page})=>{
 await page.goto('/tests/browser-pages/spell-creator-self-test.html');
 await page.evaluate(async()=>{const {getDefaultSpellById}=await import('/data/defaultSpells.js');window.creator.openSpell({...getDefaultSpellById('mass-heal'),id:'',name:'Timed Recovery',healingTiming:'At the start of each turn',behavior:{version:1,presets:['manual'],params:{}}});});
 await page.locator('[data-spell-field="name"]').fill('Timed Recovery Renamed');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-library]')).toContainText('Timed Recovery Renamed');expect((await page.evaluate(()=>window.spellRecords()[0])).healingTiming).toBe('At the start of each turn');
 await page.locator('[data-spell-field="behaviorPreset"]').selectOption('healing-pool');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.spellRecords()[0].healingTiming)).toBe('');
 const result=await page.evaluate(async()=>{const {createSpellOutcomeRequest}=await import('/spells/spellOutcomes.js');const saved=window.spellRecords()[0];const request=createSpellOutcomeRequest({id:'converted-pool',spell:saved,slot:{level:9},casterToken:{id:'caster'},tokens:[{id:'target',linkedCharacterId:'ally'}],target:{affectedTokens:[{id:'target'}]},random:()=>.5});return {protocol:request?.schemaVersion,total:request?.healing?.[0]?.total};});expect(result).toEqual({protocol:3,total:700});
});

test('Ice Storm catalog copies retain separate cold damage and bludgeoning scaling through save and reopen',async({page})=>{
 await page.goto('/tests/browser-pages/spell-creator-self-test.html');await page.evaluate(async()=>{const {getDefaultSpellById}=await import('/data/defaultSpells.js'),{createIndependentSpellCopy}=await import('/spells/spellCreator.js');window.creator.openSpell(createIndependentSpellCopy(getDefaultSpellById('ice-storm')));});
 await page.locator('[data-spell-field="name"]').fill('Independent Hail');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-library]')).toContainText('Independent Hail');const saved=await page.evaluate(()=>window.spellRecords()[0]);expect(saved.damage.map(row=>row.damageType.toLowerCase())).toEqual(['bludgeoning','cold']);expect(saved.damage[0].atSlotLevel).toEqual({'4':'2d8','5':'3d8','6':'4d8','7':'5d8','8':'6d8','9':'7d8'});expect(saved.damage[1].atSlotLevel).toEqual({'4':'4d6'});
 await page.evaluate(()=>window.creator.openSpell(window.spellRecords()[0]));await page.locator('[data-spell-field="name"]').fill('Independent Hail Renamed');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();expect((await page.evaluate(()=>window.spellRecords()[0])).damage).toEqual(saved.damage);
});

test('component damage choices remain editable on phones, reject unknown types and survive independent copies',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/tests/browser-pages/spell-creator-self-test.html');await page.evaluate(async()=>{const {getDefaultSpellById}=await import('/data/defaultSpells.js'),{createIndependentSpellCopy}=await import('/spells/spellCreator.js');window.creator.openSpell(createIndependentSpellCopy(getDefaultSpellById('destructive-wave')));});
 const types=page.locator('[data-spell-damage-choice-index="1"]');await expect(types).toHaveValue('radiant, necrotic');await page.locator('[data-spell-field="name"]').fill('Independent Wave');await types.fill('');await expect(types).toBeVisible();await types.fill('cold, fire');await expect(page.locator('[data-spell-preview]')).toContainText('Secondary damage: cold / fire');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-library]')).toContainText('Independent Wave');const saved=await page.evaluate(()=>window.spellRecords()[0]);expect(saved.damage[1].damageType.toLowerCase()).toBe('cold or fire');expect(saved.behavior.params.damageChoices.components[0].types).toEqual(['cold','fire']);
 await types.fill('cold, imaginary');await expect(types).toBeVisible();await page.getByRole('button',{name:'Save to My Library',exact:true}).click();expect((await page.evaluate(()=>window.spellRecords()[0])).behavior.params.damageChoices.components[0].types).toEqual(['cold','fire']);await types.fill('cold, fire');await page.locator('.hg-overflow-menu > summary').click();await page.getByRole('button',{name:'Duplicate',exact:true}).click();await page.getByRole('button',{name:'Save to My Library',exact:true}).click();expect(await page.evaluate(()=>window.spellRecords().length)).toBe(2);const copy=await page.evaluate(()=>window.spellRecords()[1]);expect(copy.id).not.toBe(saved.id);expect(copy.behavior.params.damageChoices).toEqual(saved.behavior.params.damageChoices);expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

test('primary damage choices replace the redundant single-type field and retain the edited summary',async({page})=>{
 await page.goto('/tests/browser-pages/spell-creator-self-test.html');await page.evaluate(async()=>{const {getDefaultSpellById}=await import('/data/defaultSpells.js'),{createIndependentSpellCopy}=await import('/spells/spellCreator.js');window.creator.openSpell({...createIndependentSpellCopy(getDefaultSpellById('fire-bolt')),name:'Elemental Spark',behavior:{version:1,presets:['attack-damage'],params:{damageChoices:{version:1,components:[{index:0,types:['fire','cold'],label:'Spark damage'}]}}}});});await expect(page.locator('[data-spell-field="damageType"]')).toBeHidden();await page.locator('[data-spell-damage-choice-index="0"]').fill('acid, lightning');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();await expect(page.locator('[data-spell-library]')).toContainText('Elemental Spark');const saved=await page.evaluate(()=>window.spellRecords()[0]);expect(saved.damageType.toLowerCase()).toBe('acid or lightning');expect(saved.damage[0].damageType.toLowerCase()).toBe('acid or lightning');
});

test('creature-type preset rules are editable on phones and invalid edits cannot replace a saved spell',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/tests/browser-pages/spell-creator-self-test.html');await page.evaluate(async()=>{const {getDefaultSpellById}=await import('/data/defaultSpells.js'),{createIndependentSpellCopy}=await import('/spells/spellCreator.js');window.creator.openSpell(createIndependentSpellCopy(getDefaultSpellById('fireball')));});const editor=page.locator('[data-spell-target-type-editor]');await expect(editor).toBeVisible();await editor.locator(':scope > summary').click();const row=editor.locator('[data-spell-target-type-row="0"]');await row.locator('[data-target-type-types]').fill('plant');await row.locator('[data-target-type-mode]').selectOption('disadvantage');await row.locator('[data-target-type-maximum]').check();await expect(page.locator('[data-spell-preview]')).toContainText('plant: disadvantage; maximum damage before save and defenses');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();const saved=await page.evaluate(()=>window.spellRecords()[0]);expect(saved.behavior.params.targetTypeEffects.rules).toEqual([{creatureTypes:['plant'],saveMode:'disadvantage',maximizeDamage:true}]);await row.locator('[data-target-type-types]').fill('');await expect(row.locator('[data-target-type-types]')).toBeVisible();await page.getByRole('button',{name:'Save to My Library',exact:true}).click();expect((await page.evaluate(()=>window.spellRecords()[0])).behavior.params.targetTypeEffects).toEqual(saved.behavior.params.targetTypeEffects);await row.locator('[data-target-type-types]').fill('ooze, undead');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();expect((await page.evaluate(()=>window.spellRecords()[0])).behavior.params.targetTypeEffects.rules[0].creatureTypes).toEqual(['ooze','undead']);expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

test('instantaneous copied spells preview and retain a separate timed condition through save',async({page})=>{
 await page.goto('/tests/browser-pages/spell-creator-self-test.html');await page.evaluate(async()=>{const {getDefaultSpellById}=await import('/data/defaultSpells.js'),{createIndependentSpellCopy}=await import('/spells/spellCreator.js');window.creator.openSpell({...createIndependentSpellCopy(getDefaultSpellById('sunburst')),name:'Sunlit Test',behavior:{version:1,presets:['save-damage','condition-on-save'],params:{conditions:[{id:'blinded',when:'failed-save',duration:{version:1,value:1,unit:'minutes'},repeatSave:'con'}],maxTargets:24}}});});await expect(page.locator('[data-spell-preview]')).toContainText('blinded: 1 minute from casting; CON save at the end of each turn to end');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();const saved=await page.evaluate(()=>window.spellRecords()[0]);expect(saved.duration).toBe('Instantaneous');expect(saved.behavior.params.conditions[0].duration).toEqual({version:1,value:1,unit:'minutes'});expect(saved.behavior.params.conditions[0].repeatSave).toBe('con');
});

test('Blight alternatives preserve independent guided modes through creator save, rename and duplicate',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/tests/browser-pages/spell-creator-self-test.html');const expected=await page.evaluate(async()=>{const {getDefaultSpellById}=await import('/data/defaultSpells.js'),{getSpellBehavior}=await import('/spells/spellBehaviorPresets.js'),{createIndependentSpellCopy}=await import('/spells/spellCreator.js');const spell=getDefaultSpellById('blight');await window.creator.openSpell(createIndependentSpellCopy(spell));return getSpellBehavior(spell).guidedAlternatives;});await page.locator('[data-spell-field="name"]').fill('Blighted Garden');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();const original=await page.evaluate(()=>window.spellRecords()[0]);expect(original.behavior.params.guidedAlternatives).toEqual(expected);await page.locator('.hg-overflow-menu > summary').click();await page.getByRole('button',{name:'Duplicate',exact:true}).click();await page.getByRole('button',{name:'Save to My Library',exact:true}).click();const records=await page.evaluate(()=>window.spellRecords());expect(records).toHaveLength(2);expect(records[1].id).not.toBe(original.id);expect(records[1].behavior.params.guidedAlternatives).toEqual(expected);expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});


test('Sunburst secondary tasks remain visible and independent through phone rename and duplicate',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/tests/browser-pages/spell-creator-self-test.html');const expected=await page.evaluate(async()=>{const {getDefaultSpellById}=await import('/data/defaultSpells.js'),{getSpellBehavior}=await import('/spells/spellBehaviorPresets.js'),{createIndependentSpellCopy}=await import('/spells/spellCreator.js');const spell=getDefaultSpellById('sunburst');await window.creator.openSpell(createIndependentSpellCopy(spell));return getSpellBehavior(spell).followUps;});await expect(page.locator('[data-spell-preview]')).toContainText('Dispel spell-created darkness');await page.locator('[data-spell-field="name"]').fill('Daybreak');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();const original=await page.evaluate(()=>window.spellRecords()[0]);expect(original.behavior.params.followUps).toEqual(expected);await page.locator('.hg-overflow-menu > summary').click();await page.getByRole('button',{name:'Duplicate',exact:true}).click();await page.getByRole('button',{name:'Save to My Library',exact:true}).click();const records=await page.evaluate(()=>window.spellRecords());expect(records).toHaveLength(2);expect(records[1].id).not.toBe(original.id);expect(records[1].behavior.params.followUps).toEqual(expected);expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});


test('Lightning Lure copies retain single-target range and preview movement-dependent damage on phones',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/tests/browser-pages/spell-creator-self-test.html');await page.evaluate(async()=>{const {getDefaultSpellById}=await import('/data/defaultSpells.js'),{createIndependentSpellCopy}=await import('/spells/spellCreator.js');window.creator.openSpell(createIndependentSpellCopy(getDefaultSpellById('lightning-lure')));});await expect(page.locator('[data-spell-preview]')).toContainText('Movement before damage');await page.locator('[data-spell-field="name"]').fill('Storm Tether');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();const saved=await page.evaluate(()=>window.spellRecords()[0]);expect(saved.behavior.params.movementDamage).toEqual({version:1,withinFeet:5});expect(saved.behavior.params.forcedMovement.path).toBe('spatial');expect(saved.targeting.range.feet).toBe(15);expect(saved.targeting.target.type).toBe('creature');expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

for(const spellId of ['spiritual-weapon','arcane-sword'])test('canonical weapon preset '+spellId+' survives phone editing, saving and independent duplication',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/tests/browser-pages/spell-creator-self-test.html');const expected=await page.evaluate(async id=>{const {getDefaultSpellById}=await import('/data/defaultSpells.js'),{createIndependentSpellCopy}=await import('/spells/spellCreator.js'),{getSpellBehavior}=await import('/spells/spellBehaviorPresets.js');const spell=getDefaultSpellById(id);await window.creator.openSpell(createIndependentSpellCopy(spell));return getSpellBehavior(spell).repeatAttack;},spellId);await expect(page.locator('[data-spell-preview]')).toContainText('Floating weapon:');await expect(page.locator('[data-spell-behavior-help]')).toContainText('later action controls are supported');await page.locator('[data-spell-field="name"]').fill('Saved '+spellId);await page.getByRole('button',{name:'Save to My Library',exact:true}).click();const first=await page.evaluate(()=>window.spellRecords()[0]);expect(first.behavior.params.repeatAttack).toEqual(expected);await page.getByRole('button',{name:'New Spell',exact:true}).click();await page.locator('[data-library-spell-id="'+first.id+'"]').click();await expect(page.locator('[data-spell-preview]')).toContainText('Floating weapon:');await page.locator('.hg-overflow-menu > summary').click();await page.getByRole('button',{name:'Duplicate',exact:true}).click();await page.getByRole('button',{name:'Save to My Library',exact:true}).click();const records=await page.evaluate(()=>window.spellRecords());expect(records).toHaveLength(2);expect(records[1].id).not.toBe(first.id);expect(records[1].behavior.params.repeatAttack).toEqual(expected);expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

test('canonical random movement survives phone editing, save, reopen and independent duplication',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/tests/browser-pages/spell-creator-self-test.html');
 const expected=await page.evaluate(async()=>{const {getDefaultSpellById}=await import('/data/defaultSpells.js'),{createIndependentSpellCopy}=await import('/spells/spellCreator.js'),{getSpellBehavior}=await import('/spells/spellBehaviorPresets.js');const spell=getDefaultSpellById('infestation');await window.creator.openSpell(createIndependentSpellCopy(spell));return getSpellBehavior(spell).forcedMovement;});
 await expect(page.locator('[data-spell-preview]')).toContainText('Random movement:');await expect(page.locator('[data-spell-preview]')).toContainText('Blocked routes leave the creature in place');await page.locator('[data-spell-field="name"]').fill('Parasitic Swarm');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();const first=await page.evaluate(()=>window.spellRecords()[0]);expect(first.behavior.params.forcedMovement).toEqual(expected);
 await page.getByRole('button',{name:'New Spell',exact:true}).click();await page.locator('[data-library-spell-id="'+first.id+'"]').click();await expect(page.locator('[data-spell-preview]')).toContainText('Random movement:');await page.locator('.hg-overflow-menu > summary').click();await page.getByRole('button',{name:'Duplicate',exact:true}).click();await page.getByRole('button',{name:'Save to My Library',exact:true}).click();const records=await page.evaluate(()=>window.spellRecords());expect(records).toHaveLength(2);expect(records[1].id).not.toBe(first.id);expect(records[1].behavior.params.forcedMovement).toEqual(expected);expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});


for(const viewport of [{name:'desktop',width:1400,height:950},{name:'phone',width:390,height:844}])test('maximum-HP editor: compatible rules, invalid duration and independent copies on '+viewport.name,async({page})=>{
 await page.setViewportSize(viewport);await page.goto('/tests/browser-pages/spell-creator-self-test.html');
 await page.evaluate(async()=>{const {getDefaultSpellById}=await import('/data/defaultSpells.js'),{createIndependentSpellCopy}=await import('/spells/spellCreator.js'),spell=createIndependentSpellCopy(getDefaultSpellById('harm'));spell.behavior={version:1,presets:['save-damage'],params:{maxTargets:1}};await window.creator.openSpell(spell);});
 const controls=page.locator('[data-spell-maximum-hp-editor]');await controls.locator(':scope > summary').click();await page.locator('[data-spell-field="maximumHpDamageEnabled"]').check();await page.locator('[data-spell-field="maximumHpDamageSeconds"]').fill('1800');await page.locator('[data-spell-field="maximumHpDamageDisease"]').selectOption('not-applicable');await page.locator('[data-spell-field="maximumHpDamageDiseaseRemoval"]').uncheck();
 await expect(page.locator('[data-spell-maximum-hp-preview]')).toContainText('30 minutes');await page.locator('[data-spell-field="maximumHpDamageSeconds"]').fill('0');await expect(page.locator('[data-spell-behavior-help]')).toContainText('requires one compatible');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();expect(await page.evaluate(()=>window.spellRecords().length)).toBe(0);
 await page.locator('[data-spell-field="maximumHpDamageSeconds"]').fill('1800');await page.locator('[data-spell-field="name"]').fill('Withering Pulse');await page.getByRole('button',{name:'Save to My Library',exact:true}).click();const first=await page.evaluate(()=>window.spellRecords()[0]);expect(first.behavior.params.maximumHpDamage).toMatchObject({version:1,durationSeconds:1800,diseaseImmunity:'not-applicable',removalTags:['maximum-hp-restoration']});
 await page.getByRole('button',{name:'New Spell',exact:true}).click();await page.locator('[data-library-spell-id="'+first.id+'"]').click();await expect(page.locator('[data-spell-field="maximumHpDamageEnabled"]')).toBeChecked();await expect(page.locator('[data-spell-maximum-hp-preview]')).toContainText('30 minutes');await page.locator('.hg-overflow-menu > summary').click();await page.getByRole('button',{name:'Duplicate',exact:true}).click();await page.getByRole('button',{name:'Save to My Library',exact:true}).click();const records=await page.evaluate(()=>window.spellRecords());expect(records).toHaveLength(2);expect(records[1].id).not.toBe(first.id);expect(records[1].behavior.params.maximumHpDamage).toEqual(first.behavior.params.maximumHpDamage);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);
});
