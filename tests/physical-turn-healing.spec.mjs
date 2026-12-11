import {test,expect} from '@playwright/test';
for(const viewport of [{name:'desktop',width:1100,height:850},{name:'phone',width:390,height:844}])test.describe('physical turn healing '+viewport.name,()=>{
 test.use({viewport:{width:viewport.width,height:viewport.height}});
 test.beforeEach(async({page})=>{await page.goto('/tests/browser-pages/physical-turn-healing.html');await expect(page.locator('body')).toHaveAttribute('data-test-status','passed');});
 test('the live panel processes each monster’s own turn exactly once',async({page})=>{
  await page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.turn('first'));
  await expect.poll(()=>page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.data().first)).toBe(11);
  expect(await page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.data().second)).toBe(20);
  await page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.turn('second'));
  await expect.poll(()=>page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.data().second)).toBe(21);
  const data=await page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.data());expect(data.first).toBe(11);expect(data.room.spellHealingHistory).toHaveLength(2);
  await expect(page.locator('[data-periodic-healing-action="rebind"]')).toHaveCount(0);
 });
 test('old shared counters show useful guidance and can be explicitly ended without healing',async({page})=>{
  await page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.seed('legacy'));
  const card=page.locator('[data-periodic-healing="healing-first"]');await expect(card).toContainText('older effect uses shared monster turn counters');
  await expect(card.locator('[data-periodic-healing-action="resolve"]')).toHaveCount(0);await expect(card.locator('[data-periodic-healing-field="reviewedRules"]')).toHaveCount(0);await expect(card.locator('[data-periodic-healing-action="rebind"]')).toHaveCount(0);
  expect(await page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.data().writes)).toEqual([]);
  await card.locator('[data-periodic-healing-field="reason"]').fill('Ending the old schedule before recreating this creature’s healing.');await card.getByRole('button',{name:'End this healing effect'}).click();
  await expect(card).toHaveCount(0);const data=await page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.data());expect(data.first).toBe(10);expect(data.second).toBe(20);expect(data.room.spellHealingHistory[0].status).toBe('ended');
 });
 test('another copy’s legacy block does not prevent this creature’s turn healing',async({page})=>{
  await page.evaluate(()=>{window.__PHYSICAL_TURN_HEALING__.addBlock();window.__PHYSICAL_TURN_HEALING__.turn('first');});
  await expect.poll(()=>page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.data().first)).toBe(11);expect(await page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.data().second)).toBe(20);
  await page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.turn('second'));await expect.poll(()=>page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.data().room.spellHealingHistory?.length)).toBe(2);
  const data=await page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.data());expect(data.second).toBe(20);expect(data.room.spellHealingHistory.at(-1).status).toBe('blocked');
 });
 test('an unknown block preserves the interval until verified source data changes',async({page})=>{
  await page.evaluate(()=>{window.__PHYSICAL_TURN_HEALING__.addBlock(true);window.__PHYSICAL_TURN_HEALING__.turn('first');});
  await expect(page.locator('[data-periodic-healing="healing-first"]')).toContainText(/older healing restriction.*needs DM review/);
  const before=await page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.data());expect(before.first).toBe(10);expect(before.room.spellHealingHistory).toBeUndefined();expect(before.room.spellHealingSchedules[0].cursor.starts).toBe(0);
  await page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.restoreBlock());await expect.poll(()=>page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.data().first)).toBe(11);expect(await page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.data().room.spellHealingHistory)).toHaveLength(1);
 });
 test('replaced counters pause automation and keep review controls readable',async({page})=>{
  await page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.seed('replaced'));
  await expect(page.locator('[data-periodic-healing="healing-first"]')).toContainText('turn history was replaced');
  await expect(page.locator('[data-periodic-healing-action="resolve"]')).toHaveCount(0);
  const data=await page.evaluate(()=>window.__PHYSICAL_TURN_HEALING__.data());expect(data.writes).toEqual([]);expect(data.first).toBe(10);expect(data.second).toBe(20);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);
  await page.screenshot({path:'output/physical-turn-healing-'+viewport.name+'.png'});
 });
});
