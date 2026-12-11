import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {SPELL_EFFECT_CACHE_VERSION,SPELL_EFFECT_RELEASE_MODULES} from './fixtures/spell-effect-release-cache.mjs';

const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const html=await read('index.html');
const imports=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;

test('the complete spell effect update and every mapped historical alias load one checked version',async()=>{
 for(const path of SPELL_EFFECT_RELEASE_MODULES){
  const bare='./'+path,url=bare+'?v='+SPELL_EFFECT_CACHE_VERSION;
  assert.equal(imports[bare],url,path);
  for(const [key,value] of Object.entries(imports))if(key.split('?')[0]===bare)assert.equal(value,url,key);
  assert((await read(path)).length>0,'The release must include '+path);
 }
});

test('previous live entry points cannot load the older ownership and healing engine through cached imports',()=>{
 for(const [path,oldVersion] of [
  ['app.js','maximum-hp-core-20261209'],
  ['effects/conditionPersistence.js','damage-save-consumption-20261206'],
  ['effects/healingRules.js','healing-pool-allocation-20261205'],
  ['combat/attackRollPersistence.js','repeat-attacks-20261209']
 ]){
  const bare='./'+path;
  assert.equal(imports[bare+'?v='+oldVersion],imports[bare]);
 }
});

test('the actual startup script and result stylesheet use this release',async()=>{
 assert.equal(html.match(/src="(\.\/app\.js\?v=[^"]+)"/)[1],imports['./app.js']);
 assert((await read('spells/spellOutcomePanel.js')).includes('./spellOutcomePanel.css?v='+SPELL_EFFECT_CACHE_VERSION));
});

test('release gates include scope compatibility and real manual effect indexing',async()=>{
 const pkg=JSON.parse(await read('package.json'));
 assert(pkg.scripts['test:unit'].includes('tests/spell-effect-release-cache.test.mjs'));
 assert(pkg.scripts['test:unit'].includes('tests/healing-block-scope.test.mjs'));
 assert(pkg.scripts['test:spell-audit:emulator'].includes('tests/manual-effect-indexing-emulator.test.mjs'));
});
