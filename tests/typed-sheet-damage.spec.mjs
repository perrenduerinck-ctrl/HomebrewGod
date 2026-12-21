import {test,expect} from '@playwright/test';
test.setTimeout(30000);
test.beforeEach(async({page})=>{await page.goto('/tests/browser-pages/typed-sheet-damage.html');await expect(page.locator('body')).toHaveAttribute('data-test-status','passed');});
for(const width of [1366,390])test('typed weapon damage uses current defenses and displays its recorded result at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});await page.locator('[data-sheet-typed-damage] > summary').click();await page.locator('[data-character-sheet-input="hp-amount"]').fill('11');
 await page.locator('[data-character-sheet-input="damage-type"]').selectOption('slashing');await page.locator('[data-character-sheet-input="damage-category"]').selectOption('weapon');await page.locator('[data-character-sheet-action="typed-damage"]').click();
 await expect(page.locator('.hg-sheet-hp-display')).toContainText('38');const saved=await page.evaluate(()=>window.typedDamageTest.read());expect(saved.combat.temporaryHp).toBe(0);expect(saved.combat.typedDamageEvents).toHaveLength(1);expect(saved.combat.typedDamageEvents[0].damage).toBe(5);
 await expect(page.locator('[data-sheet-typed-damage]')).toHaveAttribute('open','');await page.locator('[data-sheet-damage-history] > summary').click();await expect(page.locator('[data-sheet-damage-history]')).toContainText('11 slashing (weapon) → 5 damage');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test('unknown source is rejected, physical spell damage is not halved and absolute corrections retain their value',async({page})=>{
 await page.locator('[data-sheet-typed-damage] > summary').click();await page.locator('[data-character-sheet-input="hp-amount"]').fill('11');await page.locator('[data-character-sheet-input="damage-type"]').selectOption('slashing');await page.locator('[data-character-sheet-action="typed-damage"]').click();await expect(page.locator('[data-test-message]')).toContainText('damage type and source');expect((await page.evaluate(()=>window.typedDamageTest.read())).combat.currentHp).toBe(40);
 await page.locator('[data-character-sheet-input="damage-category"]').selectOption('spell');await page.locator('[data-character-sheet-action="typed-damage"]').click();await expect(page.locator('.hg-sheet-hp-display')).toContainText('32');
 await page.locator('[data-character-sheet-input="hp-amount"]').fill('20');await page.locator('[data-character-sheet-action="set-current-hp"]').click();await expect(page.locator('.hg-sheet-hp-display')).toContainText('20');expect((await page.evaluate(()=>window.typedDamageTest.read())).combat.typedDamageEvents).toHaveLength(1);
});
test('older or malformed damage history does not break the character sheet',async({page})=>{
 await page.evaluate(()=>{const t=window.typedDamageTest,actor=t.read();actor.combat.typedDamageEvents={legacy:true};t.view.open(actor);});await expect(page.locator('.hg-sheet-hp-display')).toContainText('40');await expect(page.locator('[data-sheet-damage-history]')).toHaveCount(0);
});
