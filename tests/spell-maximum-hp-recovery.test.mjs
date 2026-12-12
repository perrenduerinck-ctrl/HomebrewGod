import test from 'node:test';
import assert from 'node:assert/strict';
import {Timestamp,GeoPoint,Bytes} from 'firebase/firestore';
import {grantSpellMaximumHp,readSpellMaximumHp,SPELL_MAXIMUM_HP_LIMITS} from '../spells/spellMaximumHp.js';
import {validSpellMaximumHpRecoveryProfile,previewSpellMaximumHpRecovery,applySpellMaximumHpRecovery} from '../spells/spellMaximumHpRecovery.js';

const copy=value=>structuredClone(value);
const disease={version:1,removalTag:'disease-removal',selection:'all-eligible'};
const restoration={version:1,removalTag:'maximum-hp-restoration',selection:'one-effect'};
const context=(worldTime=110,ownerKey='characters:hero',extra={})=>({worldTime,ownerKey,...extra});
const row=(id,patch={})=>({id,castId:'cast-'+id,spellId:'spell-'+id,sourceActorKey:'characters:caster',kind:'reduction',amount:10,startsAtWorldTime:100,expiresAtWorldTime:200,removalTags:['disease-removal','maximum-hp-restoration'],...patch});
const fixture=(entries=[row('loss')],pool={currentHp:40,maxHp:100},ctx=context(100))=>{for(const entry of entries)grantSpellMaximumHp(pool,entry,ctx);return pool;};
const choice=(pool,profile=disease,ctx=context(),extra={})=>({expected:previewSpellMaximumHpRecovery(pool,profile,ctx).facts,...extra});

test('recovery profiles explicitly select a supported tag and bounded policy',()=>{
 for(const removalTag of ['disease-removal','maximum-hp-restoration'])for(const selection of ['all-eligible','one-effect'])assert.equal(validSpellMaximumHpRecoveryProfile({version:1,removalTag,selection}),true);
 for(const profile of [null,[],{},false,{...disease,version:2},{...disease,removalTag:'spell-ending'},{...disease,selection:'all'},{...disease,guessFromName:true}])assert.equal(validSpellMaximumHpRecoveryProfile(profile),false);
});

test('preview lists tagged reductions without changing HP, expiration or unrelated data',()=>{
 const pool=fixture([row('loss'),row('bonus',{kind:'increase',amount:20}),row('other',{removalTags:['maximum-hp-restoration']})]);
 const before=copy(pool),preview=previewSpellMaximumHpRecovery(pool,disease,context());
 assert.deepEqual(preview.facts.candidates,[{id:'loss',castId:'cast-loss',spellId:'spell-loss',amount:10,expiresAtWorldTime:200}]);
 assert.equal(preview.maximum,100);assert.equal(preview.currentHp,40);assert.deepEqual(pool,before);
});

test('disease recovery ends every eligible overlap but preserves bonuses and unrelated reductions',()=>{
 const pool=fixture([row('strong',{spellId:'harm',amount:30}),row('weak',{spellId:'harm',amount:15}),row('another',{amount:5}),row('bonus',{kind:'increase',amount:20}),row('other',{amount:7,removalTags:['maximum-hp-restoration']})]);
 assert.equal(pool.maxHp,78);const result=applySpellMaximumHpRecovery(pool,disease,choice(pool),context());
 assert.deepEqual(result.recoveredEffectIds,['strong','weak','another']);assert.equal(result.restoredMaximum,35);assert.equal(pool.maxHp,113);assert.equal(pool.currentHp,40);
 assert.deepEqual(pool.spellMaximumHp.entries.map(entry=>entry.id),['bonus','other']);assert.ok(pool.spellMaximumHp.history.every(entry=>entry.reason==='disease-removal'));
 assert.equal(readSpellMaximumHp(pool,{ownerKey:'characters:hero'}).needsReview,false);
});

test('one-effect recovery selects an exact effect and cast, retaining other reductions',()=>{
 const pool=fixture([row('first',{amount:20}),row('second',{amount:15})]);
 const result=applySpellMaximumHpRecovery(pool,restoration,choice(pool,restoration,context(),{effectId:'first',castId:'cast-first'}),context());
 assert.deepEqual(result.recoveredEffectIds,['first']);assert.equal(result.restoredMaximum,20);assert.equal(pool.maxHp,85);assert.equal(pool.currentHp,40);
 assert.equal(pool.spellMaximumHp.history[0].reason,'maximum-hp-restoration');
});

test('removing a suppressed reduction records its ending without inventing an HP increase',()=>{
 const pool=fixture([row('strong',{spellId:'harm',amount:30}),row('weak',{spellId:'harm',amount:15})]);
 const result=applySpellMaximumHpRecovery(pool,restoration,choice(pool,restoration,context(),{effectId:'weak',castId:'cast-weak'}),context());
 assert.equal(result.changed,true);assert.equal(result.restoredMaximum,0);assert.equal(pool.maxHp,70);assert.deepEqual(result.recoveredEffectIds,['weak']);
});

test('recovery never supplies healing, temporary HP, resurrection or condition cleanup',()=>{
 const pool=fixture([row('loss',{amount:60})],{currentHp:0,maxHp:100,temporaryHp:12,conditions:['poisoned'],deathSaves:{failures:2},custom:{keep:true}});
 const before=copy(pool);applySpellMaximumHpRecovery(pool,disease,choice(pool),context());
 assert.equal(pool.maxHp,100);assert.equal(pool.currentHp,0);for(const key of ['temporaryHp','conditions','deathSaves','custom'])assert.deepEqual(pool[key],before[key]);
});

test('a legacy pool with no tracked reduction remains unchanged and gains no ledger',()=>{
 const pool={currentHp:'25',maxHp:'100',other:'keep'},before=copy(pool);
 const result=applySpellMaximumHpRecovery(pool,disease,choice(pool),context());
 assert.equal(result.changed,false);assert.deepEqual(result.recoveredEffectIds,[]);assert.equal(result.restoredMaximum,0);assert.deepEqual(pool,before);
 const single=applySpellMaximumHpRecovery(pool,restoration,choice(pool,restoration,context(),{effectId:null,castId:null}),context());assert.equal(single.changed,false);assert.deepEqual(pool,before);
});

test('expiry is projected first and only commits with a successful recovery',()=>{
 const pool=fixture([row('expired',{expiresAtWorldTime:105}),row('live',{amount:15}),row('bonus',{kind:'increase',amount:20,expiresAtWorldTime:105})]);pool.currentHp=95;
 const before=copy(pool),preview=previewSpellMaximumHpRecovery(pool,disease,context());assert.deepEqual(preview.expiredIds,['expired','bonus']);assert.equal(preview.maximum,85);assert.equal(preview.currentHp,85);assert.deepEqual(pool,before);
 const result=applySpellMaximumHpRecovery(pool,disease,{expected:preview.facts},context());assert.deepEqual(result.expiredIds,['expired','bonus']);assert.deepEqual(result.recoveredEffectIds,['live']);assert.equal(result.restoredMaximum,15);assert.equal(pool.maxHp,100);assert.equal(pool.currentHp,85);
});

test('failed selection does not partly commit expiration or remove another effect',()=>{
 const pool=fixture([row('expired',{expiresAtWorldTime:105}),row('live')]),before=copy(pool),expected=previewSpellMaximumHpRecovery(pool,restoration,context()).facts;
 for(const extra of [{effectId:'expired',castId:'cast-expired'},{effectId:'live',castId:'wrong'},{effectId:'missing',castId:'cast-missing'},{effectId:null,castId:null},{}]){
  assert.throws(()=>applySpellMaximumHpRecovery(pool,restoration,{expected,...extra},context()));assert.deepEqual(pool,before);
 }
});

for(const [name,mutate] of [
 ['HP changed',pool=>pool.currentHp--],
 ['new effect',pool=>grantSpellMaximumHp(pool,row('new'),context())],
 ['different amount',pool=>{pool.spellMaximumHp.entries[0].amount=20;pool.maxHp=80;pool.spellMaximumHp.appliedMaximum=80;}],
 ['changed recovery tags',pool=>pool.spellMaximumHp.entries[0].removalTags=['maximum-hp-restoration']],
 ['expired selection',()=>{}]
])test('stale review requires another choice: '+name,()=>{
 const pool=fixture(),saved=choice(pool);mutate(pool);const before=copy(pool);
 assert.throws(()=>applySpellMaximumHpRecovery(pool,disease,saved,context(name==='expired selection'?200:110)),/changed/);assert.deepEqual(pool,before);
});

test('tampered review facts and extra choice fields are rejected without mutation',()=>{
 const pool=fixture(),saved=choice(pool),before=copy(pool);
 for(const mutate of [value=>value.expected.maximum++,value=>value.expected.ownerKey='characters:other',value=>value.expected.revision++,value=>value.expected.candidates[0].castId='other',value=>value.expected.candidates[0].extra=true,value=>value.expected.extra=true,value=>value.extra=true,value=>value.effectId='loss']){
  const changed=copy(saved);mutate(changed);assert.throws(()=>applySpellMaximumHpRecovery(pool,disease,changed,context()),/changed/);assert.deepEqual(pool,before);
 }
 const reordered=Object.fromEntries(Object.entries(saved.expected).reverse());assert.equal(applySpellMaximumHpRecovery(pool,disease,{expected:reordered},context()).changed,true);
});

test('wrong owners, body links and backward or unknown time preserve the original state',()=>{
 const ctx=context(100,'tokens:body',{bodyKey:'monsters:wolf'}),pool=fixture([row('loss')],{currentHp:40,maxHp:100},ctx),before=copy(pool);
 for(const bad of [context(110,'tokens:other',{bodyKey:'monsters:wolf'}),context(110,'tokens:body',{bodyKey:'monsters:other'}),context(99,'tokens:body',{bodyKey:'monsters:wolf'}),{ownerKey:'tokens:body',bodyKey:'monsters:wolf'}]){
  assert.throws(()=>previewSpellMaximumHpRecovery(pool,disease,bad));assert.deepEqual(pool,before);
 }
 const fresh=context(110,'tokens:body',{bodyKey:'monsters:wolf'}),result=applySpellMaximumHpRecovery(pool,disease,choice(pool,disease,fresh),fresh);assert.equal(result.maximum,100);assert.equal(pool.spellMaximumHp.bodyKey,'monsters:wolf');
});

test('unrecognized or inconsistent saved ledgers are preserved for DM review',()=>{
 for(const mutate of [pool=>pool.spellMaximumHp.version=99,pool=>pool.maxHp++,pool=>pool.spellMaximumHp.entries[0].unknown=true]){
  const pool=fixture();mutate(pool);const before=copy(pool);assert.throws(()=>previewSpellMaximumHpRecovery(pool,disease,context()));assert.deepEqual(pool,before);
 }
});

test('the complete 64-entry ledger can recover atomically and keeps replay receipts',()=>{
 const pool=fixture(Array.from({length:SPELL_MAXIMUM_HP_LIMITS.entries},(_,i)=>row('loss-'+i,{amount:1})));
 const result=applySpellMaximumHpRecovery(pool,disease,choice(pool),context());assert.equal(result.recoveredEffectIds.length,64);assert.equal(pool.maxHp,100);assert.equal(pool.spellMaximumHp.history.length,64);assert.equal(readSpellMaximumHp(pool,{ownerKey:'characters:hero'}).needsReview,false);
 const before=copy(pool);grantSpellMaximumHp(pool,row('loss-0',{amount:1}),context(120));assert.deepEqual(pool,before);
});

test('an already-ended selection cannot be applied twice using stale review facts',()=>{
 const pool=fixture(),saved=choice(pool);applySpellMaximumHpRecovery(pool,disease,saved,context());const before=copy(pool);
 assert.throws(()=>applySpellMaximumHpRecovery(pool,disease,saved,context()),/changed/);assert.deepEqual(pool,before);
});

test('real database SDK values survive without cloning the whole actor',()=>{
 const pool=fixture();pool.timestamp=Timestamp.fromMillis(1234);pool.point=new GeoPoint(1,2);pool.bytes=Bytes.fromUint8Array(new Uint8Array([3,4]));const original={timestamp:pool.timestamp,point:pool.point,bytes:pool.bytes};
 applySpellMaximumHpRecovery(pool,disease,choice(pool),context());
 for(const key of Object.keys(original))assert.equal(pool[key],original[key]);assert.equal(pool.timestamp.toMillis(),1234);assert.equal(pool.point.latitude,1);assert.deepEqual([...pool.bytes.toUint8Array()],[3,4]);
});

test('a late failure after a provisional ending leaves all original entries intact',()=>{
 const pool=fixture([row('first'),row('second')]);pool.spellMaximumHp.revision=Number.MAX_SAFE_INTEGER-1;
 const saved=choice(pool),before=copy(pool);
 assert.throws(()=>applySpellMaximumHpRecovery(pool,disease,saved,context()),/revision/);assert.deepEqual(pool,before);
});

test('expired-only recovery commits expiration without claiming a recovered effect',()=>{
 const pool=fixture([row('expired',{expiresAtWorldTime:105})]);const result=applySpellMaximumHpRecovery(pool,disease,choice(pool),context());
 assert.equal(result.changed,true);assert.equal(result.restoredMaximum,0);assert.deepEqual(result.recoveredEffectIds,[]);assert.deepEqual(result.expiredIds,['expired']);assert.equal(pool.maxHp,100);assert.equal(pool.currentHp,40);assert.equal(pool.spellMaximumHp.history[0].reason,'expired');
});

test('physical-body recovery leaves another token sharing the monster library unchanged',()=>{
 const aContext=context(100,'tokens:first',{bodyKey:'monsters:wolf'}),bContext=context(100,'tokens:second',{bodyKey:'monsters:wolf'});
 const a=fixture([row('a')],{currentHp:40,maxHp:100},aContext),b=fixture([row('b')],{currentHp:35,maxHp:80},bContext),before=copy(b),fresh=context(110,'tokens:first',{bodyKey:'monsters:wolf'});
 applySpellMaximumHpRecovery(a,disease,choice(a,disease,fresh),fresh);assert.equal(a.maxHp,100);assert.deepEqual(b,before);
});
