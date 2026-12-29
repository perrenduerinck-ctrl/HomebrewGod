import {test,expect} from '@playwright/test';
for(const viewport of [{width:390,height:640},{width:390,height:844},{width:1366,height:768}])test(`saved spell results remain clickable beside a confirmed preview at ${viewport.width}x${viewport.height}`,async({page})=>{
 test.setTimeout(20000);page.setDefaultTimeout(3000);await page.setViewportSize(viewport);await page.goto('tests/browser-pages/spell-result-overlap.html');
 const result=page.locator('[data-spell-outcome-apply]');await result.scrollIntoViewIfNeeded();
 // Keep the actual result control under the real casting-panel footprint. The
 // test exercises stylesheet stacking and ordinary pointer clicks, never force.
 await page.evaluate(()=>{const button=document.querySelector('[data-spell-outcome-apply]'),preview=document.querySelector('#spellCastingPanel'),confirm=document.querySelector('#confirmSpellCastButton'),rect=button.getBoundingClientRect();preview.style.maxHeight='calc(100dvh - 178px)';preview.style.top=(preview.getBoundingClientRect().top+rect.top-confirm.getBoundingClientRect().top)+'px';});
 await expect(page.locator('#spellOutcomesPanel')).toHaveCSS('z-index','8100');
 await result.click({timeout:3000});await expect(result).toHaveText('Results applied');await expect(page.locator('#spellOutcomesPanel')).toHaveCSS('z-index','7900');
 await page.locator('#spellOutcomesPanel').evaluate(el=>el.classList.add('has-cast-interruption'));await expect(page.locator('#spellOutcomesPanel')).toHaveCSS('z-index','8300');await page.locator('#spellOutcomesPanel').evaluate(el=>el.classList.remove('has-cast-interruption'));
 await page.locator('#spellOutcomesPanel > summary').click();await expect(result).toBeVisible();await page.locator('#spellOutcomesPanel > summary').click();
 await page.locator('#cancelSpellCastButton').click();await expect(page.locator('#spellCastingPanel')).toBeHidden();
});
