import {test,expect} from '@playwright/test';
for(const viewport of [{name:'desktop',width:1100,height:850},{name:'phone',width:390,height:844}])test.describe('Mass Heal eligibility '+viewport.name,()=>{
 test.use({viewport:{width:viewport.width,height:viewport.height}});
 test.beforeEach(async({page})=>{await page.goto('/tests/browser-pages/mass-heal-types.html');await expect(page.locator('body')).toHaveAttribute('data-test-status','passed');});
 for(const type of ['undead','construct'])test('known '+type+' shows exclusion in both eligibility and healing controls',async({page})=>{
  await page.evaluate(type=>window.__MASS_HEAL_TYPES__.seed(type),type);await expect(page.locator('[data-target-type-exclusion]')).toContainText(/undead|construct/i);await expect(page.locator('[data-healing-pool-target]')).toContainText(/undead|construct/i);
  await page.locator('[data-spell-outcome-field="healingAllocation"]').fill('10');expect(await page.evaluate(()=>window.__MASS_HEAL_TYPES__.calculate())).toEqual({healing:0,removesConditions:[]});
 });
 test('unknown creature type has usable choices and fresh known facts reject a stale eligible selection',async({page})=>{
  const type=page.locator('[data-spell-outcome-field="targetCreatureType"]'),allocation=page.locator('[data-spell-outcome-field="healingAllocation"]');await expect(type).toBeVisible();await expect(page.locator('[data-healing-pool-target]')).toContainText(/creature type/i);
  await allocation.fill('10');expect((await page.evaluate(()=>window.__MASS_HEAL_TYPES__.calculate())).error).toMatch(/creature type/i);await type.selectOption('humanoid');expect(await page.evaluate(()=>window.__MASS_HEAL_TYPES__.calculate())).toEqual({healing:10,removesConditions:['blinded','deafened']});await expect(allocation).toHaveValue('10');
  await type.selectOption('undead');expect(await page.evaluate(()=>window.__MASS_HEAL_TYPES__.calculate())).toEqual({healing:0,removesConditions:[]});await type.selectOption('humanoid');await page.evaluate(()=>window.__MASS_HEAL_TYPES__.setKnownType('construct'));expect((await page.evaluate(()=>window.__MASS_HEAL_TYPES__.calculate())).error).toMatch(/changed|current|creature type/i);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);await page.screenshot({path:'output/mass-heal-types-'+viewport.name+'.png'});
 });
});
