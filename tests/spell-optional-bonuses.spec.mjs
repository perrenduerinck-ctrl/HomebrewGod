import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{await page.goto('/tests/browser-pages/optional-roll-bonuses.html');await expect(page.locator('body')).toHaveAttribute('data-test-status','passed');await page.evaluate(()=>window.optionalTest.random());});
async function startCheck(page,{external=false}={}){
 await page.locator('[data-optional-bonus-use]').click();const form=page.locator('[data-optional-check]');
 await expect(form).toContainText('shared with the room');await form.locator('[data-optional-check-description]').fill('The actual Insight check.');await form.locator('[data-optional-check-ability]').selectOption('wis');
 if(external){await form.locator('[data-optional-check-external]').fill('13');await form.locator('[data-optional-check-external-ack]').check();}
 else await form.locator('[data-optional-check-bonus]').fill('2');
 await form.locator('[data-optional-check-dc]').fill('15');await form.locator('[data-optional-check-next]').click();return page.locator('[data-optional-roll-preview]');
}
for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
 test('Guidance records one chosen d4 and retains readable history at width '+viewport.width,async({page})=>{
  await page.setViewportSize(viewport);const dialog=await startCheck(page);await expect(dialog.locator('[data-optional-effect]')).toBeChecked();
  await dialog.locator('[data-optional-roll-dice]').click();await expect(dialog.locator('[data-optional-roll-result]')).toContainText('= 16');await dialog.locator('[data-optional-roll-confirm]').click();
  await expect(page.locator('[data-optional-check]')).toHaveCount(0);await expect(page.locator('[data-optional-bonus-use]')).toHaveCount(0);
  const saved=await page.evaluate(()=>window.optionalTest.read());expect(saved.source.combat.concentration).toBeNull();expect(saved.room.optionalRollEvents).toHaveLength(1);expect(saved.room.optionalRollEvents[0].roll.optionalBonus.timing).toBe('before-roll');expect(saved.hero.combat.currentHp).toBe(20);
  await page.locator('[data-optional-roll-history] > summary').click();await expect(page.locator('[data-optional-roll-history]')).toContainText('The actual Insight check.');await expect(page.locator('[data-optional-roll-history]')).toContainText('Guidance d4 = 3');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
 test('Resistance can be chosen after an actual spell save preview at width '+viewport.width,async({page})=>{
  await page.setViewportSize(viewport);await page.evaluate(()=>window.optionalTest.setup({spellId:'resistance',incoming:true}));await page.evaluate(()=>window.optionalTest.random());
  await page.locator('[data-save-roll-options] > summary').click();await page.locator('[data-spell-outcome-field="saveBonus"]').fill('2');await page.locator('[data-record-saving-throw]').click();
  const dialog=page.locator('[data-optional-roll-preview]');await expect(dialog.locator('[data-optional-effect]')).not.toBeChecked();await dialog.locator('[data-optional-roll-dice]').click();await expect(dialog.locator('[data-optional-roll-result]')).toContainText('= 13');
  await dialog.locator('[data-optional-effect]').check();await expect(dialog.locator('[data-optional-roll-result]')).toContainText('= 16');await dialog.locator('[data-optional-roll-confirm]').click();
  await expect(page.locator('[data-spell-outcome-status]')).toContainText('Saving throw total 16');await page.locator('[data-spell-outcome-apply]').click();
  await expect.poll(()=>page.evaluate(()=>window.optionalTest.read().source.combat.spellOutcomes.find(row=>row.id==='incoming-save').status)).toBe('applied');
  const saved=await page.evaluate(()=>window.optionalTest.read());expect(saved.hero.combat.currentHp).toBe(20);expect(saved.source.combat.concentration).toBeNull();expect(saved.room.savingThrowEvents[0].roll.optionalBonus.timing).toBe('after-roll');expect(saved.room.savingThrowEvents[0].status).toBe('applied');
 });
}

test('external totals roll only the optional die and cancellation never spends the effect',async({page})=>{
 let dialog=await startCheck(page,{external:true});await expect(dialog.locator('[data-optional-roll-result]')).toContainText('External base total 13 + optional bonus 3 = 16');await expect(dialog.locator('[data-optional-roll-dice]')).toBeDisabled();
 await dialog.locator('[data-optional-roll-cancel]').click();expect((await page.evaluate(()=>window.optionalTest.read())).effects).toHaveLength(1);await page.locator('[data-optional-check-cancel]').click();
 dialog=await startCheck(page,{external:true});await dialog.locator('[data-optional-roll-confirm]').click();await expect(page.locator('[data-optional-check]')).toHaveCount(0);
 const saved=await page.evaluate(()=>window.optionalTest.read());expect(saved.room.optionalRollEvents[0].roll.dice).toEqual([]);expect(saved.room.optionalRollEvents[0].roll.externalTotal).toBe(13);expect(saved.room.optionalRollEvents[0].roll.total).toBe(16);
});

test('touch and willingness must be confirmed before the spell effect is applied',async({page})=>{
 await page.evaluate(()=>window.optionalTest.setup({pending:true}));await page.locator('[data-spell-outcome-apply]').click();await expect(page.locator('[data-spell-outcome-status]')).toContainText('willing and within touch');
 await page.locator('[data-spell-outcome-field="optionalBonusWilling"]').check();await page.locator('[data-spell-outcome-field="optionalBonusTouch"]').check();await page.locator('[data-spell-outcome-apply]').click();await expect(page.locator('[data-optional-bonus-use]')).toHaveCount(1);
});

test('player controls cannot invoke an optional check or record its outcome',async({page})=>{
 await page.evaluate(()=>window.optionalTest.setup({player:true}));const button=page.locator('[data-optional-bonus-use]');await expect(button).toBeDisabled();
 await button.evaluate(button=>{button.disabled=false;button.click();});await expect(page.locator('[data-optional-check]')).toHaveCount(0);expect((await page.evaluate(()=>window.optionalTest.read())).room.optionalRollEvents).toBeUndefined();
});

for(const width of [1440,390])test('Resistance records a death-save bonus while the DM retains counters at width '+width,async({page})=>{
 await page.setViewportSize({width,height:900});await page.evaluate(()=>window.optionalTest.setup({spellId:'resistance',zeroHp:true}));await page.evaluate(()=>window.optionalTest.random());await page.locator('[data-optional-bonus-use]').click();
 const form=page.locator('[data-optional-check]');await form.locator('[data-optional-check-description]').fill('Actual death saving throw; original natural die retained.');await form.locator('[data-optional-check-ability]').selectOption('death');await expect(form.locator('[data-optional-check-dc]')).toBeDisabled();
 await form.locator('[data-optional-check-external]').fill('9');await form.locator('[data-optional-check-external-ack]').check();await form.locator('[data-optional-check-next]').click();await expect(page.locator('[data-optional-roll-preview]')).toHaveCount(0);
 await form.locator('[data-optional-check-death-ack]').check();await form.locator('[data-optional-check-next]').click();const preview=page.locator('[data-optional-roll-preview]');await expect(preview).toContainText('External base total 9 + optional bonus 3 = 12');await preview.locator('[data-optional-roll-confirm]').click();await expect(form).toHaveCount(0);
 const saved=await page.evaluate(()=>window.optionalTest.read());expect(saved.hero.combat.currentHp).toBe(0);expect(saved.hero.combat.deathSaves).toEqual({successes:0,failures:1});expect(saved.source.combat.concentration).toBeNull();expect(saved.room.optionalRollEvents[0].roll).toMatchObject({externalVersion:3,ability:'death',total:12,outcome:'unresolved',deathRulesAcknowledged:true});expect(saved.effects).toHaveLength(0);
});
