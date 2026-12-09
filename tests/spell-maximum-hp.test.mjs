import test from 'node:test';
import assert from 'node:assert/strict';
import {SPELL_MAXIMUM_HP_LIMITS,validSpellMaximumHpEntry,spellMaximumHpTotal,readSpellMaximumHp,grantSpellMaximumHp,expireSpellMaximumHp,endSpellMaximumHp,rebaseSpellMaximumHp} from '../spells/spellMaximumHp.js';
const copy=value=>structuredClone(value),context=(worldTime=100,ownerKey='characters:hero')=>({worldTime,ownerKey});
const entry=(id='effect',patch={})=>({id,castId:'cast-'+id,spellId:'spell-'+id,sourceActorKey:'characters:caster',kind:'increase',amount:10,startsAtWorldTime:100,expiresAtWorldTime:200,removalTags:['spell-ending'],...patch});
const state=()=>({currentHp:80,maxHp:100,temporaryHp:7,conditions:['poisoned'],custom:{keep:'unchanged'}});

test('history compaction retains an ended cast until its original duration ends',()=>{
 const actor=state(),long=entry('long',{expiresAtWorldTime:10000});
 grantSpellMaximumHp(actor,long,context());
 endSpellMaximumHp(actor,{effectId:long.id,castId:long.castId},context(101));
 for(let index=0;index<70;index++){
  const time=102+index*2,row=entry('short-'+index,{startsAtWorldTime:time,expiresAtWorldTime:time+1});
  grantSpellMaximumHp(actor,row,context(time));expireSpellMaximumHp(actor,context(time+1));
 }
 assert.ok(actor.spellMaximumHp.history.some(row=>row.entry.id===long.id));
 const before=copy(actor),result=grantSpellMaximumHp(actor,long,context(250));
 assert.equal(result.alreadyRecorded,true);assert.equal(result.status,'ended');assert.deepEqual(actor,before);
});

test('legacy HP is read without creating metadata or changing unrelated saved fields',()=>{
 const actor=state(),before=copy(actor);assert.deepEqual(readSpellMaximumHp(actor),{needsReview:false,currentHp:80,maximum:100,ledger:null});assert.deepEqual(expireSpellMaximumHp(actor,context()),{changed:false,previousMaximum:100,maximum:100,currentHp:80,expiredIds:[]});assert.deepEqual(actor,before);
 assert.equal(readSpellMaximumHp({currentHp:'8',maxHp:'10'}).maximum,10);
 for(const value of [null,[],{},false,{currentHp:11,maxHp:10},{currentHp:0,maxHp:0},{currentHp:NaN,maxHp:10}])assert.equal(readSpellMaximumHp(value).needsReview,true);
});

test('applying a maximum adjustment does not invent healing or replace temporary HP',()=>{
 const actor=state(),result=grantSpellMaximumHp(actor,entry(),context());assert.equal(result.maximum,110);assert.equal(actor.currentHp,80);assert.equal(actor.temporaryHp,7);assert.deepEqual(actor.conditions,['poisoned']);assert.deepEqual(actor.custom,{keep:'unchanged'});assert.equal(actor.spellMaximumHp.baseMaximum,100);assert.equal(actor.spellMaximumHp.ownerKey,'characters:hero');assert.equal(actor.spellMaximumHp.revision,1);
 const injured={currentHp:0,maxHp:30};grantSpellMaximumHp(injured,entry(),context());assert.equal(injured.currentHp,0);
});

test('same-spell strengths do not add across casters, while distinct spell adjustments combine',()=>{
 const actor=state();
 for(const row of [entry('first',{spellId:'aid',amount:5}),entry('second',{spellId:'aid',amount:15,sourceActorKey:'monsters:priest'}),entry('feast',{spellId:'feast',amount:12}),entry('harm',{spellId:'harm',kind:'reduction',amount:20,removalTags:['disease-removal','maximum-hp-restoration']})])grantSpellMaximumHp(actor,row,context());
 assert.equal(actor.maxHp,107);assert.equal(actor.spellMaximumHp.entries.length,4);assert.equal(actor.spellMaximumHp.baseMaximum,100);
 const records=actor.spellMaximumHp.entries;assert.equal(spellMaximumHpTotal(100,records),spellMaximumHpTotal(100,records.toReversed()));
});

test('an expiring stronger spell reveals the retained weaker casting without healing',()=>{
 const actor=state();grantSpellMaximumHp(actor,entry('weak',{spellId:'aid',amount:5,expiresAtWorldTime:300}),context());grantSpellMaximumHp(actor,entry('strong',{spellId:'aid',amount:20,expiresAtWorldTime:150}),context());assert.equal(actor.maxHp,120);
 const result=expireSpellMaximumHp(actor,context(150));assert.equal(actor.maxHp,105);assert.equal(actor.currentHp,80);assert.deepEqual(result.expiredIds,['strong']);assert.equal(actor.spellMaximumHp.entries[0].id,'weak');
 expireSpellMaximumHp(actor,context(300));assert.equal(actor.maxHp,100);assert.equal(actor.currentHp,80);
});

test('ending a maximum bonus clamps current HP; ending a reduction does not restore lost HP',()=>{
 const actor=state();grantSpellMaximumHp(actor,entry('bonus',{amount:20}),context());actor.currentHp=117;endSpellMaximumHp(actor,{effectId:'bonus',castId:'cast-bonus',reason:'spell-ending'},context(110));assert.equal(actor.maxHp,100);assert.equal(actor.currentHp,100);
 grantSpellMaximumHp(actor,entry('loss',{kind:'reduction',amount:60,removalTags:['disease-removal']}),context(110));assert.equal(actor.maxHp,40);assert.equal(actor.currentHp,40);endSpellMaximumHp(actor,{effectId:'loss',castId:'cast-loss',reason:'disease-removal'},context(120));assert.equal(actor.maxHp,100);assert.equal(actor.currentHp,40);
});

test('maximum reductions are bounded without resurrecting a creature at zero HP',()=>{
 const actor={currentHp:0,maxHp:30};grantSpellMaximumHp(actor,entry('loss',{kind:'reduction',amount:100}),context());assert.equal(actor.maxHp,1);assert.equal(actor.currentHp,0);expireSpellMaximumHp(actor,context(200));assert.equal(actor.maxHp,30);assert.equal(actor.currentHp,0);
});

test('creator base changes preserve active modifiers rather than absorbing them into the new base',()=>{
 const actor=state();grantSpellMaximumHp(actor,entry('bonus',{amount:10}),context());grantSpellMaximumHp(actor,entry('loss',{kind:'reduction',amount:25}),context());assert.equal(actor.maxHp,85);
 rebaseSpellMaximumHp(actor,120,context(110));assert.equal(actor.spellMaximumHp.baseMaximum,120);assert.equal(actor.maxHp,105);assert.equal(actor.currentHp,80);expireSpellMaximumHp(actor,context(200));assert.equal(actor.maxHp,120);assert.equal(actor.currentHp,80);
});

test('save/load round trips retain original base, exact ownership and suppressed adjustments',()=>{
 const actor=state();grantSpellMaximumHp(actor,entry('one',{spellId:'aid',amount:15}),context());grantSpellMaximumHp(actor,entry('two',{spellId:'aid',amount:5,expiresAtWorldTime:300}),context());const restored=JSON.parse(JSON.stringify(actor));assert.deepEqual(readSpellMaximumHp(restored,{ownerKey:'characters:hero'}),readSpellMaximumHp(actor,{ownerKey:'characters:hero'}));expireSpellMaximumHp(restored,context(200));assert.equal(restored.maxHp,105);assert.equal(restored.spellMaximumHp.baseMaximum,100);
});

test('replay returns the original grant and cannot revive a manually ended effect',()=>{
 const actor=state(),row=entry();grantSpellMaximumHp(actor,row,context());const active=copy(actor);const again=grantSpellMaximumHp(actor,copy(row),context(110));assert.equal(again.alreadyRecorded,true);assert.equal(again.changed,false);assert.deepEqual(actor,active);
 endSpellMaximumHp(actor,{effectId:row.id,castId:row.castId},context(120));const ended=copy(actor),late=grantSpellMaximumHp(actor,row,context(130));assert.equal(late.status,'ended');assert.equal(late.changed,false);assert.deepEqual(actor,ended);
});

test('changing a saved effect ID or duplicating its cast cannot apply another adjustment',()=>{
 const actor=state(),row=entry();grantSpellMaximumHp(actor,row,context());const before=copy(actor);for(const changed of [{...row,amount:20},{...row,id:'other-id'},{...row,sourceActorKey:'characters:other'}])assert.throws(()=>grantSpellMaximumHp(actor,changed,context(110)));assert.deepEqual(actor,before);
});

test('late initial application records expiration and never supplies a fresh duration',()=>{
 const actor=state(),row=entry(),result=grantSpellMaximumHp(actor,row,context(210));assert.equal(result.status,'expired-before-application');assert.equal(actor.maxHp,100);assert.equal(actor.spellMaximumHp.entries.length,0);assert.equal(actor.spellMaximumHp.history[0].entry.expiresAtWorldTime,200);assert.equal(grantSpellMaximumHp(actor,row,context(220)).status,'ended');
});

test('new effects expire prior records in the same atomic maximum calculation',()=>{
 const actor=state();grantSpellMaximumHp(actor,entry('old',{amount:20}),context());const result=grantSpellMaximumHp(actor,entry('new',{amount:5,startsAtWorldTime:200,expiresAtWorldTime:300}),context(200));assert.deepEqual(result.expiredIds,['old']);assert.equal(actor.maxHp,105);assert.equal(actor.spellMaximumHp.revision,2);
});

test('a future clock, wrong physical body or unknown ledger version requires review without data loss',()=>{
 const actor=state();grantSpellMaximumHp(actor,entry(),context());
 assert.equal(readSpellMaximumHp(actor,{ownerKey:'monsters:form-body'}).needsReview,true);const before=copy(actor);assert.throws(()=>expireSpellMaximumHp(actor,context(99)));assert.throws(()=>expireSpellMaximumHp(actor,context(110,'monsters:form-body')));assert.deepEqual(actor,before);
 for(const mutation of [value=>value.spellMaximumHp.version=2,value=>value.spellMaximumHp.extra='future metadata',value=>value.spellMaximumHp.entries[0].extra='unknown',value=>value.maxHp=150]){const modified=copy(actor);mutation(modified);const saved=copy(modified);assert.equal(readSpellMaximumHp(modified).needsReview,true);assert.throws(()=>rebaseSpellMaximumHp(modified,120,context(110)));assert.deepEqual(modified,saved);}
});

test('invalid changes never partially expire other adjustments',()=>{
 const actor=state();grantSpellMaximumHp(actor,entry(),context());const before=copy(actor);assert.throws(()=>grantSpellMaximumHp(actor,entry('future',{startsAtWorldTime:250,expiresAtWorldTime:300}),context(210)));assert.deepEqual(actor,before);assert.throws(()=>endSpellMaximumHp(actor,{effectId:'effect',castId:'wrong-cast'},context(210)));assert.deepEqual(actor,before);
});

test('recovery must match the exact effect, cast and supported removal tag',()=>{
 const actor=state();grantSpellMaximumHp(actor,entry('harm',{kind:'reduction',removalTags:['disease-removal']}),context());const before=copy(actor);assert.throws(()=>endSpellMaximumHp(actor,{effectId:'harm',castId:'cast-harm',reason:'spell-ending'},context(110)));assert.deepEqual(actor,before);const result=endSpellMaximumHp(actor,{effectId:'harm',castId:'cast-harm',reason:'disease-removal'},context(110));assert.equal(result.removed,true);assert.equal(endSpellMaximumHp(actor,{effectId:'harm',castId:'cast-harm',reason:'disease-removal'},context(120)).alreadyEnded,true);
});

test('bounded active records stop cleanly, then expiration frees capacity and bounds history',()=>{
 const actor={currentHp:100,maxHp:1000};for(let index=0;index<SPELL_MAXIMUM_HP_LIMITS.entries;index++)grantSpellMaximumHp(actor,entry('active-'+index,{amount:1}),context());const before=copy(actor);assert.throws(()=>grantSpellMaximumHp(actor,entry('overflow'),context()));assert.deepEqual(actor,before);
 grantSpellMaximumHp(actor,entry('next',{startsAtWorldTime:201,expiresAtWorldTime:1000}),context(201));assert.equal(actor.spellMaximumHp.entries.length,1);assert.equal(actor.spellMaximumHp.history.length,64);
 for(let index=0;index<70;index++){const time=202+index*2,row=entry('history-'+index,{startsAtWorldTime:time,expiresAtWorldTime:time+1});grantSpellMaximumHp(actor,row,context(time));expireSpellMaximumHp(actor,context(time+1));}assert.equal(actor.spellMaximumHp.history.length,64);assert.equal(readSpellMaximumHp(actor).needsReview,false);
});

test('unexpired ended casts retain bounded replay protection instead of being silently evicted',()=>{
 const actor=state();
 for(let index=0;index<64;index++){
  const row=entry('ended-'+index,{expiresAtWorldTime:1000});
  grantSpellMaximumHp(actor,row,context());endSpellMaximumHp(actor,{effectId:row.id,castId:row.castId},context());
 }
 const before=copy(actor);assert.throws(()=>grantSpellMaximumHp(actor,entry('blocked'),context(110)));assert.deepEqual(actor,before);
 assert.equal(grantSpellMaximumHp(actor,entry('ended-0',{expiresAtWorldTime:1000}),context(110)).status,'ended');assert.deepEqual(actor,before);
 grantSpellMaximumHp(actor,entry('after-expiry',{startsAtWorldTime:1000,expiresAtWorldTime:1100}),context(1000));
 assert.equal(actor.spellMaximumHp.entries.length,1);assert.equal(actor.spellMaximumHp.history.length,64);assert.equal(readSpellMaximumHp(actor).needsReview,false);
});

test('unsupported formulas, malformed timing and overflowing totals are rejected before mutation',()=>{
 const row=entry();for(const patch of [{amount:0},{amount:-1},{amount:1.5},{amount:100001},{kind:'temporary-hp'},{expiresAtWorldTime:100},{sourceActorKey:'characters:bad/path'},{removalTags:['anything']},{removalTags:['spell-ending','spell-ending']}])assert.equal(validSpellMaximumHpEntry({...row,...patch}),false);
 const actor={currentHp:100,maxHp:SPELL_MAXIMUM_HP_LIMITS.maximum},before=copy(actor);assert.throws(()=>grantSpellMaximumHp(actor,row,context()));assert.deepEqual(actor,before);
});
