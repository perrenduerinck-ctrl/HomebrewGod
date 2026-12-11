import {test,expect} from '@playwright/test';

for(const viewport of [{name:'desktop',width:1400,height:900},{name:'phone',width:390,height:844}]){
 test(`legacy fractional and large manual HP remain saveable on ${viewport.name}`,async({page})=>{
  await page.setViewportSize(viewport);
  await page.goto('tests/browser-pages/character-creator-performance.html',{waitUntil:'domcontentloaded'});
  await expect(page.locator('body')).toHaveAttribute('data-test-status','ready');
  const values=await page.evaluate(()=>{
   const creator=window.__CHARACTER_CREATOR_PERFORMANCE__;
   return [80.5,2000000].map(maximum=>{
    const draft=creator.getDraft();draft.combat.maxHp=100;draft.combat.currentHp=33;draft.combat.hpCalculation={mode:'manual',manualOverride:maximum};
    const saved=creator.getCharacter();return {maximum:saved.combat.maxHp,current:saved.combat.currentHp,managed:saved.combat.spellMaximumHp!==undefined};
   });
  });
  expect(values).toEqual([{maximum:80.5,current:33,managed:false},{maximum:2000000,current:33,managed:false}]);
 });
 test(`maximum-HP creator controls distinguish base HP and preserve wounds on ${viewport.name}`,async({page})=>{
  await page.setViewportSize(viewport);
  await page.goto('tests/browser-pages/character-creator-performance.html',{waitUntil:'domcontentloaded'});
  await expect(page.locator('body')).toHaveAttribute('data-test-status','ready');
  await page.evaluate(async()=>{
   const creator=window.__CHARACTER_CREATOR_PERFORMANCE__,draft=structuredClone(creator.getDraft());
   const {grantSpellMaximumHp}=await import(new URL('../../spells/spellMaximumHp.js',location.href).href);
   draft.id='maximum-hp-native-hero';draft.classProgression={totalLevel:1,classes:[{entryId:'fighter',classId:'fighter',className:'Fighter',level:1}],levelOrder:['fighter']};
   draft.combat.maxHp=100;draft.combat.currentHp=40;draft.combat.hpCalculation={mode:'manual',manualOverride:100};
   grantSpellMaximumHp(draft.combat,{id:'native-aid',castId:'native-cast',spellId:'aid',sourceActorKey:'characters:caster',kind:'increase',amount:10,startsAtWorldTime:100,expiresAtWorldTime:200,removalTags:['spell-ending']},{ownerKey:'characters:'+draft.id,worldTime:100});
   creator.replaceDraft(draft,{characterId:draft.id,stepId:'class',skipDiscardGuard:true});
  });
  await page.locator('[data-cc-action="show-advanced-progression-tools"]').click();
  await expect(page.locator('#ccMaximumHp')).toHaveAttribute('readonly','');
  await expect(page.locator('#ccMaximumHp')).toHaveValue('110');
  await expect(page.locator('#ccMaximumHpExplanation')).toContainText('Base HP: 100.');
  await page.locator('#ccHpManualOverride').fill('120');
  await page.locator('#ccHpManualOverride').blur();
  await page.locator('[data-cc-action="calculate-character-hp"]').click();
  await expect(page.locator('#ccMaximumHp')).toHaveValue('130');
  await expect(page.locator('#ccCurrentHp')).toHaveValue('40');
  const saved=await page.evaluate(()=>{const row=window.__CHARACTER_CREATOR_PERFORMANCE__.getCharacter();return {base:row.combat.spellMaximumHp.baseMaximum,maximum:row.combat.maxHp,current:row.combat.currentHp,expires:row.combat.spellMaximumHp.entries[0].expiresAtWorldTime};});
  expect(saved).toEqual({base:120,maximum:130,current:40,expires:200});
 });
 test(`maximum-HP adjustments survive actual creator normalization, editing and reload on ${viewport.name}`,async({page})=>{
  await page.setViewportSize(viewport);
  await page.goto('tests/browser-pages/character-creator-self-test.html',{waitUntil:'domcontentloaded'});
  // The hosted self-test loads the full rules graph before these HP assertions.
  await expect(page.locator('body')).toHaveAttribute('data-test-status','pass',{timeout:60000});
  const result=await page.evaluate(async()=>{
   const {createCharacterCreator}=await import(new URL('../../characterCreator/index.js',location.href).href);
   const {grantSpellMaximumHp,expireSpellMaximumHp}=await import(new URL('../../spells/spellMaximumHp.js',location.href).href);
   const creator=createCharacterCreator({getCurrentRoomData:()=>({worldTime:200})}),draft=creator.getDraft();
   draft.id='maximum-hp-browser-hero';
   draft.combat.maxHp=100;draft.combat.currentHp=40;
   draft.combat.hpCalculation={mode:'manual',manualOverride:null};
   grantSpellMaximumHp(draft.combat,{id:'browser-aid',castId:'browser-cast',spellId:'aid',sourceActorKey:'characters:caster',kind:'increase',amount:10,startsAtWorldTime:100,expiresAtWorldTime:200,removalTags:['spell-ending']},{ownerKey:'characters:'+draft.id,worldTime:100});
   const {rememberMaximumHpSpell}=await import(new URL('../../spells/spellMaximumHpDisplay.js',location.href).href);
   rememberMaximumHpSpell(draft.combat,draft.combat.spellMaximumHp.entries[0],'Saved Aid');
   const first=creator.getCharacter();
   draft.combat.hpCalculation.manualOverride=120;
   const edited=creator.getCharacter();
   // A saved room record supplies the authoritative document ID on reload.
   creator.replaceDraft({...JSON.parse(JSON.stringify(edited)),id:draft.id},{characterId:draft.id,skipDiscardGuard:true});
   const restored=creator.getCharacter(),body=structuredClone(restored.combat);
   expireSpellMaximumHp(body,{ownerKey:'characters:'+draft.id,worldTime:200});
   creator.takeRest('longRest');const rest=creator.getCharacter();
   const summarize=value=>({maximum:value.combat.maxHp,current:value.combat.currentHp,base:value.combat.spellMaximumHp.baseMaximum,expires:value.combat.spellMaximumHp.entries[0]?.expiresAtWorldTime,manual:value.combat.hpCalculation.manualOverride,name:value.combat.spellMaximumHpDisplay.spells['browser-aid'].name});
   creator.cleanup();
   return {first:summarize(first),edited:summarize(edited),restored:summarize(restored),expired:{maximum:body.maxHp,current:body.currentHp,entries:body.spellMaximumHp.entries.length},rest:{maximum:rest.combat.maxHp,current:rest.combat.currentHp,entries:rest.combat.spellMaximumHp.entries.length}};
  });
  expect(result).toEqual({first:{maximum:110,current:40,base:100,expires:200,manual:100,name:'Saved Aid'},edited:{maximum:130,current:40,base:120,expires:200,manual:120,name:'Saved Aid'},restored:{maximum:130,current:40,base:120,expires:200,manual:120,name:'Saved Aid'},expired:{maximum:120,current:40,entries:0},rest:{maximum:120,current:120,entries:0}});
 });
}
