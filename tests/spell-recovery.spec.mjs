import {test,expect} from '@playwright/test';
for(const viewport of [{name:'desktop',width:1100,height:850},{name:'phone',width:390,height:844}])test.describe('Recovery controls '+viewport.name,()=>{
 test.use({viewport:{width:viewport.width,height:viewport.height}});
 test.beforeEach(async({page})=>{await page.goto('/tests/browser-pages/spell-recovery.html');await expect(page.locator('body')).toHaveAttribute('data-test-status','passed');await expect(page.locator('[data-spell-recovery]')).toBeVisible();});
 test('Heal applies the shared recovery and actual healing without another payment',async({page})=>{
  await page.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>page.evaluate(()=>window.recoveryTest.read().actor.combat.currentHp)).toBe(100);
  const value=await page.evaluate(()=>window.recoveryTest.read());expect(value.actor.combat.maxHp).toBe(100);expect(value.alias.currentHp).toBe(100);expect(value.source.combat.spellOutcomes[0].status).toBe('applied');expect(value.source.magic.slotUsage.normal[6]).toBe(1);expect(value.actor.combat.conditions).toEqual(['poisoned']);
 });
 test('Lesser Restoration has an ordinary disease choice that preserves wounds and other conditions',async({page})=>{
  await page.evaluate(()=>window.recoveryTest.setup({spell:'lesser-restoration'}));await page.locator('[data-spell-outcome-field="removeCondition"]').selectOption('recovery');await page.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>page.evaluate(()=>window.recoveryTest.read().actor.combat.maxHp)).toBe(100);const value=await page.evaluate(()=>window.recoveryTest.read());expect(value.actor.combat.currentHp).toBe(40);expect(value.actor.combat.conditions).toEqual(['blinded','deafened','poisoned']);
 });
 test('Mass Heal distributes against the recovered maximum and retains allocation across a stale review',async({page})=>{
  await page.evaluate(()=>window.recoveryTest.setup({spell:'mass-heal',full:true}));await expect(page.locator('[data-healing-pool-target]')).toContainText('30');await page.locator('[data-healing-pool-distribute]').click();const allocation=page.locator('[data-spell-outcome-field="healingAllocation"]');await expect(allocation).toHaveValue('30');await allocation.fill('20');await page.evaluate(()=>window.recoveryTest.changeHp());await expect(page.locator('[data-recovery-stale]')).toBeVisible();await expect(allocation).toHaveValue('20');await page.locator('[data-spell-outcome-apply]').click();await expect(page.locator('[data-spell-outcome-status]')).toContainText(/changed|review/);expect((await page.evaluate(()=>window.recoveryTest.read())).actor.combat.maxHp).toBe(70);await page.locator('[data-recovery-refresh]').click();await expect(allocation).toHaveValue('20');await page.locator('[data-spell-outcome-apply]').click();await expect.poll(async()=>page.evaluate(()=>window.recoveryTest.read().actor.combat.currentHp)).toBe(89);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);await page.screenshot({path:'output/spell-recovery-'+viewport.name+'.png'});
 });
 test('players see recovery guidance without DM apply or disease controls',async({page})=>{
  await page.evaluate(()=>window.recoveryTest.setup({player:true,spell:'lesser-restoration'}));await expect(page.locator('[data-spell-outcome-list]')).toContainText('DM reviews');await expect(page.locator('[data-spell-outcome-apply]')).toHaveCount(0);await expect(page.locator('[data-spell-outcome-field="removeCondition"]')).toBeDisabled();
 });
});
