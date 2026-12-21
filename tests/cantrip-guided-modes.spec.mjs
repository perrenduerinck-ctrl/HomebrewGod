import {test,expect} from '@playwright/test';

for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
 test('named cantrip modes retain selection, use their duration and record a real paid cast at width '+viewport.width,async({page})=>{
  await page.setViewportSize(viewport);
  await page.goto('/tests/browser-pages/spell-creator-self-test.html');
  await page.evaluate(async()=>{
   const {openGuidedSpellDeclaration}=await import('/spells/guidedSpellDeclaration.js');
   const {getDefaultSpellById}=await import('/data/defaultSpells.js');
   const {getCharacterSpellSlotOptions,applyConfirmedSpellCast}=await import('/combat/characterCombatCommands.js');
   const {createGuidedSpellCast}=await import('/spells/guidedSpellCasts.js');
   const spell=getDefaultSpellById('prestidigitation'),actor={id:'mage',level:1,magic:{knownSpellIds:[spell.id]},combat:{currentHp:20,maxHp:20}};
   const slots=getCharacterSpellSlotOptions(actor,spell);window.modeCalls=0;
   window.modeDialog=openGuidedSpellDeclaration({spell,slotOptions:slots,onConfirm:({slot,declaration})=>{
    window.modeCalls++;
    if(window.modeCalls===1)throw Error('Keep this selection while retrying.');
    const request=createGuidedSpellCast({id:'paid-mode',spell,source:{kind:'characters',id:'mage'},sourceToken:{id:'caster',linkedCharacterId:'mage'},requesterUid:'owner',resourceSelection:slot,castingStats:{ability:slot.spellcastingAbility||'',modifier:slot.spellcastingModifier??null,saveDc:slot.spellSaveDc??null,attackBonus:slot.spellAttackBonus??null},declaration,context:{roomCode:'ROOM'},castingContext:{worldTime:100}});
    window.paidMode=applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:request});return {paid:true};
   }});
  });
  const dialog=page.locator('[data-guided-declaration]'),confirm=dialog.locator('[data-guided-confirm]');
  await confirm.click();await expect(dialog.locator('[data-guided-error]')).toHaveText('Choose the specific spell effect before confirming.');
  await dialog.locator('[data-guided-effect-mode]').selectOption('sensory');
  await expect(dialog.locator('[data-guided-duration]')).toContainText('Instantaneous');
  await dialog.locator('[data-guided-effect-mode]').selectOption('trinket');
  await expect(dialog.locator('[data-guided-duration]')).toContainText('end of your next turn');
  await dialog.locator('[data-guided-effect-mode]').selectOption('temperature');
  await expect(dialog.locator('[data-guided-duration]')).toContainText('1 hour');
  await confirm.click();await expect(dialog.locator('[data-guided-error]')).toHaveText('Identify the actual object, location, or recipient for this effect.');
  await dialog.locator('[data-guided-targets]').fill('The mug of tea on the table.');
  await confirm.click();await expect(dialog.locator('[data-guided-error]')).toHaveText('Keep this selection while retrying.');
  await expect(dialog.locator('[data-guided-effect-mode]')).toHaveValue('temperature');
  await expect(dialog.locator('[data-guided-targets]')).toHaveValue('The mug of tea on the table.');
  await confirm.click();await expect(dialog).toHaveCount(0);
  const saved=await page.evaluate(()=>window.paidMode.combat.spellOutcomes[0]);
  expect(saved.guided.mode.mode.id).toBe('temperature');expect(saved.guided.duration.seconds).toBe(3600);
  expect(saved.guided.declaration.targets).toBe('The mug of tea on the table.');expect(saved.damage).toEqual([]);
 });
}

test('Gust offers creature, object and harmless-air choices and records the selected object branch',async({page})=>{
 await page.goto('/tests/browser-pages/spell-creator-self-test.html');
 await page.evaluate(async()=>{
  const {openSpellGuidedAlternativeChoice,openGuidedSpellDeclaration}=await import('/spells/guidedSpellDeclaration.js');
  const {getDefaultSpellById}=await import('/data/defaultSpells.js');
  const {createGuidedSpellCast}=await import('/spells/guidedSpellCasts.js');
  const spell=getDefaultSpellById('gust'),slot={kind:'cantrip',level:0,label:'Gust — cantrip'};
  const choice=openSpellGuidedAlternativeChoice({spell});
  choice.result.then(value=>{if(value)openGuidedSpellDeclaration({spell,alternativeId:value.alternativeId,slotOptions:[slot],onConfirm:({declaration})=>{
   window.gustObjectCast=createGuidedSpellCast({id:'object-gust',spell,alternativeId:value.alternativeId,source:{kind:'characters',id:'mage'},sourceToken:{id:'caster',linkedCharacterId:'mage'},requesterUid:'owner',resourceSelection:slot,declaration,context:{roomCode:'ROOM'},castingContext:{worldTime:100}});return {recorded:true};
  }});});
 });
 const choices=page.locator('[data-guided-mode-choice]');await expect(choices.locator('[data-guided-mode]')).toHaveCount(3);
 await choices.locator('[data-guided-mode="unattended-object"]').click();
 const dialog=page.locator('[data-guided-declaration]');await expect(dialog).toContainText('Unattended light object');
 await dialog.locator('[data-guided-targets]').fill('The loose parchment on the courtyard table.');
 await dialog.locator('[data-guided-confirm]').click();await expect(dialog).toHaveCount(0);
 const record=await page.evaluate(()=>window.gustObjectCast);
 expect(record.guided.alternative.id).toBe('unattended-object');expect(record.damage).toEqual([]);expect(record.targets).toEqual([]);
});
