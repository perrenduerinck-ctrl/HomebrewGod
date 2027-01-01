import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';
import {spellMultiplayerFiles,spellMultiplayerArguments} from '../scripts/run-spell-multiplayer.mjs';

test('database test files sharing the emulator project run sequentially within each grouped command',()=>{
 const scripts=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).scripts;
 for(const command of scripts['test:spell-audit:emulator'].split(/\s+&&\s+/)){
  const files=command.match(/tests\/[^\s"]+\.test\.mjs/g)||[];
  if(files.length>1)assert(command.includes('--test-concurrency=1'),'Shared emulator resets require sequential files: '+files.join(', '));
 }
});
test('release discovery includes every actual mapped journey and both authenticated base suites',()=>{const names=readdirSync(new URL('./',import.meta.url)),files=spellMultiplayerFiles(names);for(const name of names.filter(name=>name.startsWith('mapped-')&&name.endsWith('.spec.mjs')))assert(files.includes('tests/'+name),name);for(const name of ['spell-audit-multiplayer','guided-spell-casts','mapped-charms','mapped-defenses'])assert(files.includes('tests/'+name+'.spec.mjs'));assert.equal(new Set(files).size,files.length);});
test('future mapped suites are included without duplicating a workflow test list and unrelated unit/browser files stay outside the emulator journey job',()=>{const files=spellMultiplayerFiles(['mapped-future-spell.spec.mjs','spell-audit-multiplayer.spec.mjs','guided-spell-casts.spec.mjs','level1-defenses.spec.mjs','mapped-guided-declaration.test.mjs']);assert(files.includes('tests/mapped-future-spell.spec.mjs'));assert.equal(files.length,3);});
test('the release runner keeps isolated one-worker shards and rejects injected arguments or invalid shard numbers',()=>{assert.deepEqual(spellMultiplayerArguments(['--fully-parallel','--workers=1','--shard=2/2']),['--fully-parallel','--workers=1','--shard=2/2']);for(const args of [['--workers=4'],['--shard=3/2'],['--grep=only-one-spell'],['--shard=0/2'],['; echo unchecked']])assert.throws(()=>spellMultiplayerArguments(args));});
test('CI uses full-suite discovery with enough time for the observed near-complete 35-minute run',()=>{const workflow=readFileSync(new URL('../.github/workflows/release-readiness.yml',import.meta.url),'utf8'),job=workflow.split('  spell-multiplayer:')[1].split('  deploy:')[0];assert(job.includes('timeout-minutes: 50'));assert(job.includes('node scripts/run-spell-multiplayer.mjs --fully-parallel --workers=1 --shard=${{ matrix.shard }}'));assert(!job.includes('playwright test tests/'));assert(job.includes('fail-fast: false'));});
