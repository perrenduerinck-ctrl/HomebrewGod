import { expect, test } from "@playwright/test";

test("DM applies, inspects, and removes a built-in gameplay condition", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/tests/browser-pages/gameplay-effects-self-test.html");
  await page.locator('[data-effect-field="definitionId"]').selectOption("poisoned");
  await expect(page.locator('[data-effect-field="name"]')).toHaveValue("Poisoned");
  await page.locator('[data-effect-field="targetTokenId"]').selectOption("target");
  await page.locator('[data-effect-field="sourceId"]').selectOption("caster");
  await page.locator('[data-effect-field="durationMode"]').selectOption("rounds");
  await page.locator('[data-effect-field="durationValue"]').fill("2");
  await page.getByRole("button", { name: "Apply Effect" }).click();
  await expect(page.locator(".hg-gameplay-effect-card")).toContainText("Poisoned");
  await expect(page.locator(".hg-gameplay-effect-card")).toContainText("Ogre · 2 rounds");
  expect(await page.evaluate(() => window.effectTest.runtime.getSnapshot()[0].duration.expiresAtTurnCounter)).toBe(12);
  expect((await page.evaluate(() => window.effectTest.effectiveTarget())).attackRoll).toBe("disadvantage");
  expect((await page.evaluate(() => window.effectTest.authoritativeTarget())).attackRoll).toBe("disadvantage");
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.locator("[data-gameplay-effect-list]")).toContainText("No active gameplay effects");
  expect((await page.evaluate(() => window.effectTest.authoritativeTarget())).attackRoll).toBe("normal");
  expect(pageErrors).toEqual([]);
});

test("custom modifiers work, members are read-only, and mobile does not overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tests/browser-pages/gameplay-effects-self-test.html");
  await page.locator('[data-effect-field="name"]').fill("Shielded");
  await page.locator('[data-effect-field="type"]').selectOption("buff");
  await page.locator('[data-effect-field="targetTokenId"]').selectOption("target");
  await page.getByText("Custom modifiers and animation IDs").click();
  await page.locator('[data-effect-modifier="kind"]').selectOption("ac");
  await page.locator('[data-effect-modifier="mode"]').selectOption("bonus");
  await page.locator('[data-effect-modifier="value"]').fill("3");
  await page.getByRole("button", { name: "Add modifier" }).click();
  await page.getByRole("button", { name: "Apply Effect" }).click();
  expect((await page.evaluate(() => window.effectTest.effectiveTarget())).ac).toBe(15);
  expect((await page.evaluate(() => window.effectTest.authoritativeTarget())).ac).toBe(15);
  await page.evaluate(() => window.effectTest.setDm(false));
  await expect(page.getByRole("button", { name: "Apply Effect" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Remove" })).toBeDisabled();
  await expect(page.locator("[data-effect-status]")).toContainText("Only the DM");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  await page.evaluate(() => window.effectTest.setDm(true));
  await page.getByRole("button", {name:"Remove",exact:true}).click();
  expect((await page.evaluate(() => window.effectTest.authoritativeTarget())).ac).toBe(12);
});

test('effect targets populate after loading without losing drafts or silently replacing removed creatures',async({page})=>{
 await page.goto('/tests/browser-pages/gameplay-effects-self-test.html');const source=page.locator('[data-effect-field="sourceId"]'),target=page.locator('[data-effect-field="targetTokenId"]'),name=page.locator('[data-effect-field="name"]');
 await page.evaluate(()=>window.effectTest.setTokens([]));await expect(target).toContainText('No tokens');await page.evaluate(()=>window.effectTest.setTokens([{id:'caster',name:'Source'},{id:'target',name:'Target'}]));await target.selectOption('target');await source.selectOption('caster');await name.fill('Unfinished effect draft');await name.focus();
 await page.evaluate(()=>window.effectTest.setTokens([{id:'caster',name:'Source'},{id:'target',name:'Target'},{id:'other',name:'Other creature'}]));await expect(source).toHaveValue('caster');await expect(target).toHaveValue('target');await expect(name).toHaveValue('Unfinished effect draft');await expect(name).toBeFocused();
 await page.evaluate(()=>window.effectTest.setTokens([{id:'target',name:'Target'},{id:'other',name:'Other creature'}]));await expect(source).toHaveValue('caster');await page.getByRole('button',{name:'Apply Effect',exact:true}).click();await expect(page.locator('[data-effect-status]')).toContainText('source is no longer available');expect(await page.evaluate(()=>window.effectTest.runtime.getSnapshot().length)).toBe(0);
 await source.selectOption('');await page.evaluate(()=>window.effectTest.setTokens([{id:'other',name:'Other creature'}]));await expect(target).toHaveValue('');await expect(target).toContainText('Choose a target again');await page.evaluate(()=>window.effectTest.setTokens([{id:'other',name:'Other creature'},{id:'new',name:'New creature'}]));await expect(target).toHaveValue('');
});
