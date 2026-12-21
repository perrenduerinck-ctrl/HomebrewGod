import {test,expect} from '@playwright/test';
test.setTimeout(30000);
test.beforeEach(async({page})=>{await page.goto('/tests/browser-pages/weapon-hit-damage.html');await expect(page.locator('body')).toHaveAttribute('data-test-status','passed');await page.locator('#results > summary').click();});
async function chooseDamage(page) {
 const card=page.locator('[data-spell-outcome]');await card.locator('[data-attack-roll-options] summary').click();await card.locator('[data-spell-outcome-field="weaponDamageMode"]').selectOption('one-hand');await card.locator('[data-spell-outcome-field="weaponDamageReviewed"]').check();await card.locator('[data-spell-outcome-field="weaponDamageNote"]').fill('One held staff; base weapon damage only, with no additional riders.');await card.locator('[data-record-attack-roll]').click();return card;
}
for(const width of [1366,390])test('Shillelagh base weapon damage rolls and applies through the actual results panel at '+width,async({page})=>{
 await page.setViewportSize({width,height:844});const card=await chooseDamage(page);await expect(card).toContainText('1d8+5');await expect(card.locator('[data-weapon-damage-source]')).toContainText('magical');expect(await page.evaluate(()=>window.weaponHitTest.read('characters','enemy').combat.currentHp)).toBe(30);await card.locator('[data-spell-outcome-apply]').click();await expect.poll(()=>page.evaluate(()=>window.weaponHitTest.read('characters','enemy').combat.currentHp)).toBe(22);expect((await page.evaluate(()=>window.weaponHitTest.read())).weaponHitReceipts).toHaveLength(1);
});
test('conditional material defenses require the actual recorded review and retain its explanation',async({page})=>{
 await page.evaluate(()=>window.weaponHitTest.setConditionalDefense());const card=await chooseDamage(page);await card.locator('[data-spell-outcome-apply]').click();await expect(page.locator('[data-spell-outcome-status]')).toContainText('conditional weapon defenses');expect(await page.evaluate(()=>window.weaponHitTest.read('characters','enemy').combat.currentHp)).toBe(30);
 await card.locator('[data-spell-outcome-field="weaponDefenseReviewed"]').check();await card.locator('[data-spell-outcome-field="weaponDefenseNote"]').fill('The staff is magical, so nonmagical-only resistance does not apply.');await card.locator('[data-spell-outcome-apply]').click();await expect.poll(()=>page.evaluate(()=>window.weaponHitTest.read('characters','enemy').combat.currentHp)).toBe(22);expect((await page.evaluate(()=>window.weaponHitTest.read('characters','caster'))).combat.spellOutcomes[0].results[0].notes).toContain('nonmagical-only');
});
test('leaving damage manual preserves the existing attack-only workflow',async({page})=>{
 const card=page.locator('[data-spell-outcome]');await card.locator('[data-attack-roll-options] summary').click();await card.locator('[data-record-attack-roll]').click();await expect(card).toContainText('total 19');await card.locator('[data-spell-outcome-apply]').click();await expect.poll(()=>page.evaluate(()=>window.weaponHitTest.read('characters','caster').combat.spellOutcomes[0].status)).toBe('applied');expect(await page.evaluate(()=>window.weaponHitTest.read('characters','enemy').combat.currentHp)).toBe(30);expect((await page.evaluate(()=>window.weaponHitTest.read())).weaponHitReceipts).toBeUndefined();
});
test('the actual creator rules self-tests still pass with the shared weapon calculator',async({page})=>{
 // This runs the full creator suite after the weapon fixture's setup. Its
 // existing 60-second readiness check must fit inside the overall test budget.
 test.setTimeout(120000);
 await page.goto('/tests/browser-pages/character-creator-self-test.html');await expect.poll(()=>page.evaluate(()=>window.__CHARACTER_CREATOR_SELF_TEST_RESULT__?.total||0),{timeout:60000}).toBeGreaterThan(0);expect(await page.evaluate(()=>window.__CHARACTER_CREATOR_SELF_TEST_RESULT__.failed)).toEqual([]);
});
