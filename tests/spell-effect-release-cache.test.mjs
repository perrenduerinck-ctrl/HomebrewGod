import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {SPELL_EFFECT_CACHE_VERSION,SPELL_EFFECT_RELEASE_MODULES,spellEffectCacheVersion} from './fixtures/spell-effect-release-cache.mjs';

const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const html=await read('index.html');
const imports=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;

test('the complete spell effect update and every mapped historical alias load one checked version',async()=>{
 for(const path of SPELL_EFFECT_RELEASE_MODULES){
  const bare='./'+path,url=bare+'?v='+spellEffectCacheVersion(path);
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
  ['combat/attackRollPersistence.js','repeat-attacks-20261209'],
  ...['app.js','effects/effectPanel.js','combat/characterCombatCommands.js','effects/conditionRepeatSavePersistence.js','spells/spellReactionMovement.js'].map(path=>[path,'level1-reaction-movement-20261224'])
 ]){
  const bare='./'+path;
  assert.equal(imports[bare+'?v='+oldVersion],imports[bare]);
 }
});

test('the actual startup script and result stylesheet use this release',async()=>{
 assert.equal(html.match(/src="(\.\/app\.js\?v=[^"]+)"/)[1],imports['./app.js']);
 assert((await read('spells/spellOutcomePanel.js')).includes('./spellOutcomePanel.css?v='+SPELL_EFFECT_CACHE_VERSION));
  assert((await read('effects/effectPanel.js')).includes('./effectPanel.css?v='+SPELL_EFFECT_CACHE_VERSION));
  assert(html.includes('./effects/effectPanel.css?v='+SPELL_EFFECT_CACHE_VERSION));
});

test('release gates include scope compatibility and real manual effect indexing',async()=>{
 const pkg=JSON.parse(await read('package.json'));
 assert(pkg.scripts['test:unit'].includes('tests/spell-effect-release-cache.test.mjs'));
 assert(pkg.scripts['test:unit'].includes('tests/healing-block-scope.test.mjs'));
 assert(pkg.scripts['test:spell-audit:emulator'].includes('tests/manual-effect-indexing-emulator.test.mjs'));
});

test('map navigation startup, floor aliases and stylesheet load the matching repair',async()=>{
 const appVersion=spellEffectCacheVersion('app.js');
 for(const path of ['battleMap/floorSystem.js','battleMap/mapViewIntent.js']){
  const bare='./'+path,url=bare+'?v='+appVersion;
  assert.equal(imports[bare],url);
  for(const [key,value] of Object.entries(imports))if(key.split('?')[0]===bare)assert.equal(value,url);
 }
 assert.equal(imports['./app.js?v=level1-secondary-20261223'],imports['./app.js']);
 assert(html.includes('./assets/styles/screens.css?v='+appVersion));
 assert(html.includes('./assets/styles/screens.css?v='+appVersion+'&amp;layout=spell-results-split-20261230'));
 const pkg=JSON.parse(await read('package.json'));
 assert(pkg.scripts['test:stage8:browser'].includes('tests/puzzle-map-navigation.spec.mjs'));
});
