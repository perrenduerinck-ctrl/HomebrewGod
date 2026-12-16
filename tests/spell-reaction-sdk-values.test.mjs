import {spellEffectCacheVersion} from './fixtures/spell-effect-release-cache.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
test('reaction SDK snapshot fixes and historical import aliases are registered for release',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),imports=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
 for(const path of ["combat/castInterruptionPersistence.js","combat/counterspellPersistence.js","combat/counterspellResponses.js","combat/reactionWindowPersistence.js","combat/reactionDefensePersistence.js","combat/reactionOpportunities.js"]){const key='./'+path;assert.equal(imports[key],key+'?v='+spellEffectCacheVersion(path,'spell-reaction-data-20261211'));assert(Object.keys(imports).some(k=>k.startsWith(key+'?')));for(const [k,v]of Object.entries(imports))if(k.split('?')[0]===key)assert.equal(v,imports[key]);}
 const pkg=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));assert(pkg.scripts['test:unit'].includes('tests/spell-reaction-sdk-values.test.mjs'));assert(pkg.scripts['test:browser'].includes('tests/spell-reaction-sdk-values.spec.mjs'));
});
