import {test,expect} from '@playwright/test';
for(const viewport of [{name:'desktop',width:1100,height:900},{name:'phone',width:390,height:844}])test.describe('physical condition saves '+viewport.name,()=>{
 test.use({viewport:{width:viewport.width,height:viewport.height}});
 test.beforeEach(async({page})=>{await page.goto('/tests/browser-pages/physical-condition-saves.html');await expect(page.locator('body')).toHaveAttribute('data-test-status','passed');});
 test('the actual app callback saves the affected copy even when another copy is listed first',async({page})=>{
  const first=page.locator('[data-condition-repeat-save="hold-first"]'),second=page.locator('[data-condition-repeat-save="hold-second"]');await expect(first).toBeDisabled();await expect(second).toBeDisabled();
  await page.evaluate(()=>{window.__PHYSICAL_CONDITION_SAVES__.turn('first');window.__PHYSICAL_CONDITION_SAVES__.turn('second');});await expect(first).toBeEnabled();await expect(second).toBeDisabled();
  await first.click();await expect.poll(()=>page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.data().room.conditionRepeatSaveReceipts?.length||0)).toBe(1);await expect(first).toBeDisabled();
  const data=await page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.data());expect(data.room.conditionRepeatSaveReceipts[0].targetTokenId).toBe('first');expect(data.room.conditionRepeatSaveReceipts[0].passed).toBe(false);expect(data.effects).toHaveLength(2);
  await page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.turn('hero'));await expect(second).toBeEnabled();await expect(first).toBeDisabled();
 });
 test('legacy guidance explains shared timing and records the explicitly granted save',async({page})=>{
  await page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.seed('legacy'));const first=page.locator('[data-condition-repeat-save="hold-first"]');await expect(first).toBeEnabled();
  await expect(page.locator('[data-condition-repeat-review="hold-first"]')).toContainText('copies using the same monster template');
  page.once('dialog',async dialog=>{expect(dialog.message()).toContain('Grant one eligible repeat save');await dialog.accept();});await first.click();
  await expect.poll(()=>page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.data().room.conditionRepeatSaveReceipts?.length||0)).toBe(1);await expect(first).toBeDisabled();
  const data=await page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.data());expect(data.effects.find(row=>row.id==='hold-first').spell.repeatSaveTiming.version).toBe(2);expect(data.room.conditionRepeatSaveReceipts[0].reviewedTiming).toBe(true);expect(data.room.conditionRepeatSaveReceipts[0].opportunityReason).toBe('legacy-monster-turns');
 });
 test('cancelling a timing review leaves saved conditions untouched and remains readable on phone',async({page})=>{
  await page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.seed('legacy'));page.once('dialog',dialog=>dialog.dismiss());await page.locator('[data-condition-repeat-save="hold-first"]').click();
  await expect.poll(()=>page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.data().callbacks)).toBe(1);await expect(page.locator('[data-condition-repeat-save="hold-first"]')).toBeEnabled();
  const data=await page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.data());expect(data.writes).toEqual([]);expect(data.effects.every(row=>row.spell.repeatSaveTiming.version===1)).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);await page.locator('[data-condition-repeat-review="hold-first"]').scrollIntoViewIfNeeded();await page.screenshot({path:'output/physical-condition-saves-'+viewport.name+'.png'});
 });
});
