import {test,expect} from '@playwright/test';
for(const width of [1366,390])for(const spell of ['mage-hand','light','dancing-lights'])test(spell+' records controls and endings at width '+width,async({page})=>{test.setTimeout(45000);
 await page.setViewportSize({width,height:900});await page.goto('/tests/browser-pages/controlled-cantrips.html?spell='+spell);await expect(page.locator('body')).toHaveAttribute('data-test-status','passed');
 const card=page.locator('[data-guided-cast]');await expect(card).toContainText('Record spell operation');await page.locator('#results > summary').click();await page.evaluate(()=>window.controlTest.nextTurn());
 await card.locator('[data-guided-field="summary"]').fill('The DM moved the actual marker to the table, checked range, and retained the original state.');await card.locator('[data-guided-field="reviewedRules"]').check();await card.locator('[data-guided-action="record"]').click();
 await expect(card).toContainText('retained the original state');await expect.poll(()=>page.evaluate(()=>window.controlTest.read().controlledCantripEvents?.length)).toBe(1);
 const operation=spell==='mage-hand'?'control':spell==='light'?'object-update':'move';expect((await page.evaluate(()=>window.controlTest.read())).controlledCantripEvents[0].operation).toBe(operation);
 await page.evaluate(()=>window.controlTest.nextTurn());await card.locator('[data-guided-field="operation"]').selectOption('dismiss');await card.locator('[data-guided-field="summary"]').fill('The DM removed the marker and restored the original map lighting.');await card.locator('[data-guided-field="reviewedRules"]').check();await card.locator('[data-guided-action="record"]').click();
 await expect.poll(()=>page.evaluate(()=>window.controlTest.read('characters','caster').combat.spellOutcomes[0].guided.status)).toBe('completed');await expect(card).toContainText('restored the original map lighting');await expect(card.locator('[data-guided-action="record"]')).toHaveCount(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test('players can read persistent spell decisions without control approval buttons',async({page})=>{
 await page.goto('/tests/browser-pages/controlled-cantrips.html');await expect(page.locator('body')).toHaveAttribute('data-test-status','passed');await page.evaluate(()=>window.controlTest.setDM(false));await expect(page.locator('[data-guided-action="record"]')).toHaveCount(0);await expect(page.locator('[data-guided-cast]')).toContainText('doorway');
});

test('a malformed control ledger produces review guidance without crashing the result panel',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));await page.goto('/tests/browser-pages/controlled-cantrips.html');await expect(page.locator('body')).toHaveAttribute('data-test-status','passed');await page.evaluate(()=>window.controlTest.corruptHistory());await expect(page.locator('[data-guided-cast]')).toContainText('Control history needs DM review');expect(errors).toEqual([]);
});
