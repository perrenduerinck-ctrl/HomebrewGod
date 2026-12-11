import {test,expect} from '@playwright/test';
for(const viewport of [{name:'desktop',width:1100,height:850},{name:'phone',width:390,height:844}])test.describe('healing block controls '+viewport.name,()=>{
 test.use({viewport:{width:viewport.width,height:viewport.height}});
 test.beforeEach(async({page})=>{await page.goto('/tests/browser-pages/healing-block-controls.html');await expect(page.locator('body')).toHaveAttribute('data-test-status','passed');});
 for(const mode of ['new','legacy'])test(mode+' source data blocks only the actual affected creature',async({page})=>{
  await page.evaluate(mode=>window.__HEALING_BLOCK_CONTROLS__.seed(mode),mode);
  await expect(page.locator('[data-creature="first"] [data-healing-pool-target]')).toContainText('Chill Touch');await expect(page.locator('[data-creature="second"] [data-healing-pool-target]')).toHaveText('Missing HP: 15.');
  expect(await page.evaluate(()=>window.__HEALING_BLOCK_CONTROLS__.info('first').needsReview)).toBe(false);expect(await page.evaluate(()=>window.__HEALING_BLOCK_CONTROLS__.info('second').missing)).toBe(15);
  await page.locator('[data-creature="second"] input').fill('10');await expect(page.locator('[data-creature="second"] input')).toHaveValue('10');
 });
 test('unknown legacy scope explains the review instead of claiming healing is definitely prevented',async({page})=>{
  await page.evaluate(()=>window.__HEALING_BLOCK_CONTROLS__.seed('unknown'));await expect(page.locator('[data-creature="second"] [data-healing-pool-target]')).toContainText(/older healing restriction.*needs DM review/);
  expect(await page.evaluate(()=>window.__HEALING_BLOCK_CONTROLS__.info('second').needsReview)).toBe(true);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);await page.screenshot({path:'output/healing-block-controls-'+viewport.name+'.png'});
 });
});
