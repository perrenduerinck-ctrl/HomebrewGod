import {test,expect} from '@playwright/test';
for(const viewport of [{name:'desktop',width:1400,height:900},{name:'phone',width:390,height:844}]){
 test.describe(viewport.name,()=>{
  test.beforeEach(async({page})=>{
    await page.setViewportSize(viewport);
    await page.goto('tests/browser-pages/maximum-hp-panel.html',{waitUntil:'domcontentloaded'});
    await expect(page.locator('body')).toHaveAttribute('data-test-status','ready');
  });
  test(`maximum-HP recovery is explicit and does not heal on ${viewport.name}`,async({page})=>{
    await expect(page.locator('[data-maximum-hp-owner]')).toContainText('Harm');
    await expect(page.locator('[data-maximum-hp-owner]')).toContainText('Maximum 44');
    await page.locator('[data-maximum-hp-reason]').selectOption('disease-removal');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);
    await page.screenshot({path:'output/maximum-hp-panel-'+viewport.name+'.png'});
    await page.locator('[data-maximum-hp-end]').click();
    await expect.poll(()=>page.evaluate(()=>window.__MAXIMUM_HP_TEST__.actor().combat.maxHp)).toBe(100);
    const actor=await page.evaluate(()=>window.__MAXIMUM_HP_TEST__.actor());
    expect(actor.combat.currentHp).toBe(20);expect(actor.combat.temporaryHp).toBe(9);expect(actor.combat.spellMaximumHp.history[0].reason).toBe('disease-removal');
    await expect(page.locator('[data-maximum-hp-owner]')).toHaveCount(0);
  });
  test(`unknown clocks stay visible and idle expiration recovers on ${viewport.name}`,async({page})=>{
    await page.evaluate(()=>window.__MAXIMUM_HP_TEST__.advance(null));
    await expect(page.locator('[role="alert"]')).toContainText('campaign clock');
    expect(await page.evaluate(()=>window.__MAXIMUM_HP_TEST__.writes())).toEqual([]);
    await page.evaluate(()=>window.__MAXIMUM_HP_TEST__.advance(3700));
    await expect.poll(()=>page.evaluate(()=>window.__MAXIMUM_HP_TEST__.actor().combat.maxHp)).toBe(100);
    expect(await page.evaluate(()=>window.__MAXIMUM_HP_TEST__.actor().combat.currentHp)).toBe(20);
  });
  test(`players can see their own effect while expiry remains DM-controlled on ${viewport.name}`,async({page})=>{
    await page.evaluate(()=>{window.__MAXIMUM_HP_TEST__.role(false);window.__MAXIMUM_HP_TEST__.advance(3700);});
    await expect(page.locator('[data-maximum-hp-owner]')).toContainText('The DM manages recovery');
    await expect(page.locator('[data-maximum-hp-end]')).toHaveCount(0);
    expect(await page.evaluate(()=>window.__MAXIMUM_HP_TEST__.writes())).toEqual([]);
    await page.evaluate(()=>window.__MAXIMUM_HP_TEST__.role(true));
    await expect.poll(()=>page.evaluate(()=>window.__MAXIMUM_HP_TEST__.actor().combat.maxHp)).toBe(100);
  });
  test('a reconnect repairs cleared-effect aliases and later wounds without another ending',async({page})=>{
    await page.evaluate(()=>{window.__MAXIMUM_HP_TEST__.role(false);window.__MAXIMUM_HP_TEST__.settleCaster();});
    await expect(page.locator('[data-maximum-hp-owner]')).toContainText('HP displays need synchronization');
    expect((await page.evaluate(()=>window.__MAXIMUM_HP_TEST__.body())).maxHp).toBe(44);
    await page.evaluate(()=>window.__MAXIMUM_HP_TEST__.role(true));
    await expect.poll(()=>page.evaluate(()=>window.__MAXIMUM_HP_TEST__.body().maxHp)).toBe(100);
    await expect(page.locator('[data-maximum-hp-owner]')).toHaveCount(0);
    await page.evaluate(()=>window.__MAXIMUM_HP_TEST__.woundCaster());
    await expect.poll(()=>page.evaluate(()=>window.__MAXIMUM_HP_TEST__.body().currentHp)).toBe(19);
    await page.evaluate(()=>window.__MAXIMUM_HP_TEST__.staleBody());
    await expect.poll(()=>page.evaluate(()=>window.__MAXIMUM_HP_TEST__.body().maxHp)).toBe(100);
    expect((await page.evaluate(()=>window.__MAXIMUM_HP_TEST__.actor())).combat.spellMaximumHp.history).toHaveLength(1);
  });
  test(`an old expiry read cannot change rooms and cannot stall the new room on ${viewport.name}`,async({page})=>{
    await page.evaluate(()=>{window.__MAXIMUM_HP_TEST__.hold();window.__MAXIMUM_HP_TEST__.advance(3700);});
    await page.evaluate(()=>window.__MAXIMUM_HP_TEST__.switchRoom('SECOND'));
    await page.evaluate(()=>window.__MAXIMUM_HP_TEST__.release());
    await expect.poll(()=>page.evaluate(()=>window.__MAXIMUM_HP_TEST__.actor('SECOND').combat.maxHp)).toBe(100);
    expect(await page.evaluate(()=>window.__MAXIMUM_HP_TEST__.actor('FIRST').combat.maxHp)).toBe(44);
    expect(await page.evaluate(()=>window.__MAXIMUM_HP_TEST__.writes().every(path=>path.startsWith('rooms/SECOND/')))).toBe(true);
  });
 });
}
