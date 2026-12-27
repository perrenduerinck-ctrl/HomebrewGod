import {readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {spawn} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
export function spellMultiplayerFiles(names=readdirSync(path.join(root,'tests'))){
 const files=names.filter(name=>/^(?:spell-audit-multiplayer|guided-spell-casts|mapped-[a-z0-9-]+)\.spec\.mjs$/.test(name)).sort().map(name=>'tests/'+name);
 if(!files.includes('tests/spell-audit-multiplayer.spec.mjs')||!files.includes('tests/guided-spell-casts.spec.mjs'))throw Error('The complete spell multiplayer entry points are required.');return files;
}
export function spellMultiplayerArguments(args){if(args.some(arg=>!/^--(?:fully-parallel|list|workers=1|shard=[1-9]\d*\/[1-9]\d*)$/.test(arg)))throw Error('Use the checked multiplayer shard, one worker and optional fully-parallel scheduling.');const shard=args.find(arg=>arg.startsWith('--shard='));if(shard){const [index,count]=shard.slice(8).split('/').map(Number);if(index>count)throw Error('The multiplayer shard index exceeds its total.');}return args;}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const files=spellMultiplayerFiles(),args=spellMultiplayerArguments(process.argv.slice(2)),command=['node','node_modules/@playwright/test/cli.js','test',...files,...args].join(' ');
 console.log('Spell multiplayer release includes '+files.length+' suites: '+files.join(', '));
 const child=spawn(process.execPath,[path.join(root,'node_modules/firebase-tools/lib/bin/firebase.js'),'emulators:exec','--only','firestore,auth','--project','demo-homebrew-god',command],{cwd:root,stdio:'inherit',env:process.env,windowsHide:true});
 process.exitCode=await new Promise((resolve,reject)=>{child.on('error',reject);child.on('exit',code=>resolve(code??1));});
}
