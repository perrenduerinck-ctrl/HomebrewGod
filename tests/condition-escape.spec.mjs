import {test,expect} from '@playwright/test';
for(const viewport of [{name:'desktop',width:1100,height:900},{name:'phone',width:390,height:844}])test.describe('escape checks '+viewport.name,()=>{
 test.use({viewport:{width:viewport.width,height:viewport.height}});
 test.beforeEach(async({page})=>{await page.goto('/tests/browser-pages/physical-condition-saves.html');await expect(page.locator('body')).toHaveAttribute('data-test-status','passed');await page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.seedEscape());});
 test('actual app callback retains failed checks, spends actions and shows successful history',async({page})=>{
  const button=page.locator('[data-condition-escape="escape-first"]');let total=2;const handler=dialog=>dialog.accept(dialog.type()==='prompt'?String(total):undefined);page.on('dialog',handler);
  await button.click();const history=page.locator('[data-condition-escape-history]');await expect(history).toBeVisible();await history.locator('summary').click();await expect(history).toContainText('2 vs DC 15');await expect(history).toContainText('condition remains');await expect(history).toContainText('Action spent');
  await page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.turn('first'));total=20;await button.click();await expect(button).toHaveCount(0);await expect(history).toContainText('20 vs DC 15');await expect(history).toContainText('escaped');const data=await page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.data());expect(data.room.conditionEscapeReceipts.map(r=>r.passed)).toEqual([false,true]);expect(data.effects).toHaveLength(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);
 });
 test('cancellation writes nothing and player controls cannot resolve the check',async({page})=>{
  page.once('dialog',dialog=>dialog.dismiss());const button=page.locator('[data-condition-escape="escape-first"]');await button.click();await expect.poll(()=>page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.data().callbacks)).toBe(1);const data=await page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.data());expect(data.writes).toEqual([]);expect(data.effects).toHaveLength(1);await page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.setDm(false));await expect(button).toBeDisabled();await expect(page.locator('[data-condition-escape-history]')).toBeHidden();
 });
});
