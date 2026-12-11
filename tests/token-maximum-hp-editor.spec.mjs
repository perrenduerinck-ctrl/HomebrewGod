import {test,expect} from '@playwright/test';
for(const viewport of [{name:'desktop',width:1400,height:900},{name:'phone',width:390,height:844}])test.describe(viewport.name,()=>{
 test.beforeEach(async({page})=>{
  await page.setViewportSize(viewport);await page.goto('tests/browser-pages/token-maximum-hp-editor.html',{waitUntil:'domcontentloaded'});
  await expect(page.locator('body')).toHaveAttribute('data-test-status','ready');
 });
 test('token HP editor preserves the entered HP until the fresh maximum is checked',async({page})=>{
  await page.evaluate(()=>window.__TOKEN_HP_EDITOR__.open());
  await expect(page.locator('[name="maxHp"]')).toHaveAttribute('readonly','');
  await expect(page.locator('[data-token-maximum-explanation]')).toContainText('spell effects');
  await page.locator('[name="currentHp"]').fill('80');await page.evaluate(()=>window.__TOKEN_HP_EDITOR__.advance(106));
  await page.locator('[data-token-editor-form] button[type="submit"]').click();await expect(page.locator('#result')).toHaveText('Saved');
  const {token,result}=await page.evaluate(()=>window.__TOKEN_HP_EDITOR__.data());
  expect(token.currentHp).toBe(80);expect(token.maxHp).toBe(100);expect(result.draft.currentHp).toBe(80);expect(result.draft.hpEditContext.editMaximum).toBe(false);
 });
 test('renaming a token does not restore an HP value changed by another client',async({page})=>{
  await page.evaluate(()=>window.__TOKEN_HP_EDITOR__.open());await page.locator('[name="name"]').fill('New token name');
  await page.evaluate(()=>{window.__TOKEN_HP_EDITOR__.setCurrent(20);window.__TOKEN_HP_EDITOR__.advance(106);});
  await page.locator('[data-token-editor-form] button[type="submit"]').click();await expect(page.locator('#result')).toHaveText('Saved');
  const {token,result}=await page.evaluate(()=>window.__TOKEN_HP_EDITOR__.data());expect(token.currentHp).toBe(20);expect(token.maxHp).toBe(100);expect(result.draft.hpEditContext.editCurrent).toBe(false);
 });
 test('maximum-HP controls explain character ownership and reset for an ordinary token',async({page})=>{
  await page.evaluate(()=>window.__TOKEN_HP_EDITOR__.open(false,true));await expect(page.locator('[name="maxHp"]')).toHaveAttribute('readonly','');
  await expect(page.locator('[data-token-maximum-explanation]')).toContainText('character creator');
  await page.evaluate(()=>{window.__TOKEN_HP_EDITOR__.cancel();window.__TOKEN_HP_EDITOR__.open(false,false);});
  await expect(page.locator('[name="maxHp"]')).not.toHaveAttribute('readonly','');
  await page.locator('[name="maxHp"]').fill('120');await page.locator('[name="currentHp"]').fill('80');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);
  await page.screenshot({path:'output/token-maximum-hp-editor-'+viewport.name+'.png'});
  await page.locator('[data-token-editor-form] button[type="submit"]').click();await expect(page.locator('#result')).toHaveText('Saved');
  const {token,result}=await page.evaluate(()=>window.__TOKEN_HP_EDITOR__.data());expect(token.maxHp).toBe(120);expect(token.currentHp).toBe(80);expect(result.draft.hpEditContext.editMaximum).toBe(true);
 });
});
