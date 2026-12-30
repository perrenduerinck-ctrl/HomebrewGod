import {test,expect} from '@playwright/test';
for(const viewport of [{width:390,height:640},{width:390,height:844},{width:1366,height:768}])for(const closeFirst of [false,true])test(`saved results and preview controls stay reachable (${closeFirst?'close before results':'apply before close'}) at ${viewport.width}x${viewport.height}`,async({page})=>{
 test.setTimeout(20000);page.setDefaultTimeout(3000);await page.setViewportSize(viewport);await page.goto('tests/browser-pages/spell-result-overlap.html');
 const result=page.locator('[data-spell-outcome-apply]'),preview=page.locator('#spellCastingPanel'),panel=page.locator('#spellOutcomesPanel');
 // The real styles must allocate separate space, even above a combat hotbar.
 await page.evaluate(()=>document.documentElement.style.setProperty('--hg-combat-panel-clearance','100px'));
 const top=await preview.boundingBox(),bottom=await panel.boundingBox();expect(top.y+top.height+10).toBeLessThanOrEqual(bottom.y);
 await expect(panel).toHaveCSS('z-index','7900');
 if(closeFirst){await page.locator('#cancelSpellCastButton').click();await expect(preview).toBeHidden();await expect(page.locator('[data-spell-outcome]')).toHaveCount(1);}
 await result.click();await expect(result).toHaveText('Results applied');
 await panel.evaluate(el=>el.classList.add('has-cast-interruption'));await expect(panel).toHaveCSS('z-index','8300');await panel.evaluate(el=>el.classList.remove('has-cast-interruption'));
 await page.locator('#spellOutcomesPanel > summary').click();await expect(result).toBeVisible();await page.locator('#spellOutcomesPanel > summary').click();
 if(!closeFirst){await page.locator('#cancelSpellCastButton').click();await expect(preview).toBeHidden();}
});
