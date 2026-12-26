import {test,expect} from '@playwright/test';
for(const viewport of [{name:'desktop',width:1100,height:900},{name:'phone',width:390,height:844}])test.describe('saved spell ending '+viewport.name,()=>{
 test.use({viewport:{width:viewport.width,height:viewport.height}});
 test('the actual app repeat-save callback ends original concentration and retains prone',async({page})=>{
  await page.goto('/tests/browser-pages/physical-condition-saves.html');await expect(page.locator('body')).toHaveAttribute('data-test-status','passed');await page.evaluate(()=>{const f=window.__PHYSICAL_CONDITION_SAVES__;f.seedEnding();f.turn('first');f.turn('second');Math.random=()=>.99;});await page.locator('[data-condition-repeat-save="laughter-incapacitated"]').click();await expect.poll(()=>page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.data().source.combat.concentration)).toBeNull();const data=await page.evaluate(()=>window.__PHYSICAL_CONDITION_SAVES__.data());expect(data.effects.map(e=>e.definitionId)).toEqual(['prone']);expect(data.room.conditionRepeatSaveReceipts[0].spellEnding.ended).toBe(true);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);
 });
});
