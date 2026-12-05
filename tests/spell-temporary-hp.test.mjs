import test from 'node:test';
import assert from 'node:assert/strict';
import {assertTemporaryHpRoomTime,validTemporaryHpGrant,readTemporaryHpPool,grantTemporaryHpPool,setManualTemporaryHp,releaseTemporaryHpPool,absorbTemporaryHp,temporaryHpEffectEnding} from '../spells/spellTemporaryHp.js';
const grant=(extra={})=>({version:1,effectId:'effect-one',castId:'cast-one',maximum:9,expiresAtWorldTime:3700,...extra});

test('spell temporary HP requires an explicit replacement choice and never stacks',()=>{
 const state={temporaryHp:12};assert.throws(()=>grantTemporaryHpPool(state,grant()),/keep.*replace/);assert.deepEqual(state,{temporaryHp:12});
 assert.equal(grantTemporaryHpPool(state,grant(),{choice:'keep'}).applied,false);assert.deepEqual(state,{temporaryHp:12});
 assert.equal(grantTemporaryHpPool(state,grant(),{choice:'replace'}).applied,true);assert.equal(state.temporaryHp,9);assert.deepEqual(state.temporaryHpGrant,grant());
 const again=grant({effectId:'effect-two',castId:'cast-two',maximum:5});grantTemporaryHpPool(state,again,{choice:'replace'});assert.equal(state.temporaryHp,5);assert.equal(state.temporaryHpGrant.effectId,'effect-two');
});

test('ending an older spell cannot erase a newer or manually replaced pool, including equal values',()=>{
 const state={temporaryHp:0};grantTemporaryHpPool(state,grant());grantTemporaryHpPool(state,grant({effectId:'effect-two',castId:'cast-two'}),{choice:'replace'});
 assert.equal(releaseTemporaryHpPool(state,{effectId:'effect-one',castId:'cast-one'}).released,false);assert.equal(state.temporaryHp,9);
 assert.equal(releaseTemporaryHpPool(state,{effectId:'effect-two',castId:'wrong'}).released,false);
 assert.equal(setManualTemporaryHp(state,9).changed,true);assert.equal(state.temporaryHpGrant,null);assert.equal(releaseTemporaryHpPool(state,{effectId:'effect-two',castId:'cast-two'}).released,false);assert.equal(state.temporaryHp,9);
});

test('damage consumes the owned pool, clears it on exhaustion, and never uses an expired pool',()=>{
 const state={temporaryHp:0};grantTemporaryHpPool(state,grant());const first=absorbTemporaryHp(state,5,{worldTime:3699});assert.equal(first.absorbed,5);assert.equal(first.damageToHp,0);assert.equal(first.remaining,4);assert.equal(state.temporaryHpGrant.effectId,'effect-one');
 const second=absorbTemporaryHp(state,7,{worldTime:3699});assert.equal(second.absorbed,4);assert.equal(second.damageToHp,3);assert.equal(second.endedGrant.castId,'cast-one');assert.equal(state.temporaryHpGrant,null);
 grantTemporaryHpPool(state,grant());const expired=absorbTemporaryHp(state,3,{worldTime:3700});assert.equal(expired.absorbed,0);assert.equal(expired.damageToHp,3);assert.equal(expired.expired,true);assert.equal(state.temporaryHp,0);
});

test('unknown clocks and malformed ownership retain HP for review instead of inventing an expiry',()=>{
 const state={temporaryHp:0};grantTemporaryHpPool(state,grant());for(const worldTime of [undefined,null,'3700',NaN,Infinity,-1]){const before=structuredClone(state);assert.throws(()=>absorbTemporaryHp(state,3,{worldTime}),/current room time/);assert.deepEqual(state,before);}
 for(const mutate of [s=>s.temporaryHp=10,s=>s.temporaryHpGrant.maximum=0,s=>s.temporaryHpGrant.effectId='../other',s=>s.temporaryHpGrant.extra=true,s=>s.temporaryHp=null]){const bad=structuredClone(state);mutate(bad);assert.equal(readTemporaryHpPool(bad).needsReview,true);const before=structuredClone(bad);assert.equal(releaseTemporaryHpPool(bad,{effectId:'effect-one',castId:'cast-one'}).released,false);assert.deepEqual(bad,before);}
});

test('durable pool snapshots distinguish exhaustion, replacement, expiry and active grants',()=>{
 const state=JSON.parse(JSON.stringify({temporaryHp:6,temporaryHpGrant:grant()})),record={id:'effect-one',castId:'cast-one'};assert.equal(temporaryHpEffectEnding(state,record,{worldTime:200}).ended,false);assert.equal(temporaryHpEffectEnding(state,record).needsReview,true);assert.equal(temporaryHpEffectEnding(state,record,{worldTime:3700}).ended,true);
 assert.equal(temporaryHpEffectEnding({...state,temporaryHp:0},record,{worldTime:200}).ended,true);assert.equal(temporaryHpEffectEnding(state,{id:'other',castId:'other'},{worldTime:200}).ended,true);
 const removal=releaseTemporaryHpPool(state,{effectId:'effect-one',castId:'cast-one'});assert.equal(removal.removed,6);assert.equal(state.temporaryHp,0);assert.equal(releaseTemporaryHpPool(state,record).released,false);
});

test('legacy temporary HP remains usable without inventing a spell owner or expiry',()=>{
 const state={temporaryHp:5};const result=absorbTemporaryHp(state,2);assert.equal(result.absorbed,2);assert.equal(result.remaining,3);assert.equal(result.endedGrant,null);assert.equal(state.temporaryHpGrant,undefined);
 for(const extra of [{version:2},{maximum:100001},{expiresAtWorldTime:Infinity},{castId:''}])assert.equal(validTemporaryHpGrant(grant(extra)),false);
});


test('room clock proof rejects stale or unknown client snapshots without rounding away changes',()=>{
 assert.doesNotThrow(()=>assertTemporaryHpRoomTime(100,100));assert.doesNotThrow(()=>assertTemporaryHpRoomTime(100.5,100.5));
 for(const [expected,current] of [[100,101],[100.5,100.6],[undefined,100],[100,undefined],[100,'100'],[NaN,NaN]])assert.throws(()=>assertTemporaryHpRoomTime(expected,current),/room time changed/);
});

test('character damage uses verified-time spell pools and manual replacement clears ownership',async()=>{
 const {applyGameplayAction}=await import('../characterSheet/gameplayState.js');const actor={combat:{currentHp:20,maxHp:20,temporaryHp:9,temporaryHpGrant:grant()}};
 const first=applyGameplayAction(actor,{type:'damage',amount:5,context:{worldTime:200}});assert.equal(first.temporaryHpExpired,false);assert.equal(actor.combat.currentHp,20);assert.equal(actor.combat.temporaryHp,4);assert.equal(actor.combat.temporaryHpGrant.castId,'cast-one');
 applyGameplayAction(actor,{type:'damage',amount:7,context:{worldTime:3700}});assert.equal(actor.combat.currentHp,13);assert.equal(actor.combat.temporaryHp,0);assert.equal(actor.combat.temporaryHpGrant,null);
 grantTemporaryHpPool(actor.combat,grant());const changed=applyGameplayAction(actor,{type:'set-temp-hp',amount:9});assert.equal(changed.changed,true);assert.equal(actor.combat.temporaryHpGrant,null);assert.equal(actor.combat.temporaryHp,9);applyGameplayAction(actor,{type:'damage',amount:3});assert.equal(actor.combat.temporaryHp,6);assert.equal(actor.combat.temporaryHpGrant,null);
});

test('a missing clock or corrupt owned pool cannot partially consume character HP or queue damage',async()=>{
 const {applyGameplayAction}=await import('../characterSheet/gameplayState.js');
 for(const combat of [{currentHp:20,maxHp:20,temporaryHp:9,temporaryHpGrant:grant()},{currentHp:20,maxHp:20,temporaryHp:null,temporaryHpGrant:grant()}]){
  const actor={combat},before=structuredClone(actor.combat);assert.throws(()=>applyGameplayAction(actor,{type:'damage',amount:5}),/room time|Review/);assert.equal(actor.combat.currentHp,before.currentHp);assert.equal(actor.combat.temporaryHp,before.temporaryHp);assert.deepEqual(actor.combat.temporaryHpGrant,before.temporaryHpGrant);assert.equal(actor.combat.conditionDamageEvents,undefined);
 }
});


test('a saturated condition-damage queue rejects before consuming the owned pool',async()=>{
 const {applyGameplayAction}=await import('../characterSheet/gameplayState.js');const actor={combat:{currentHp:20,maxHp:20,temporaryHp:9,temporaryHpGrant:grant(),effectConditions:{effect:'charmed'},conditionDamageEvents:Array.from({length:128},(_,i)=>({id:'event-'+i,createdAtMillis:i,damage:1,effectIds:['effect']}))}};
 assert.throws(()=>applyGameplayAction(actor,{type:'damage',amount:5,context:{worldTime:200}}),/connected DM/);assert.equal(actor.combat.currentHp,20);assert.equal(actor.combat.temporaryHp,9);assert.deepEqual(actor.combat.temporaryHpGrant,grant());assert.equal(actor.combat.conditionDamageEvents.length,128);
});


test('ended ownership remains cleared when saved data preserves unrelated unknown fields',async()=>{
 const {mergeCharacterRecordPreservingUnknownFields:merge}=await import('../characterSheet/persistence.js');const original={combat:{currentHp:20,maxHp:20,temporaryHp:9,temporaryHpGrant:grant(),futureField:'preserve'}},next=structuredClone(original);absorbTemporaryHp(next.combat,5,{worldTime:3700});const saved=merge(original,next);assert.equal(saved.combat.temporaryHpGrant,null);assert.equal(saved.combat.temporaryHp,0);assert.equal(saved.combat.futureField,'preserve');assert.equal(readTemporaryHpPool(saved.combat).needsReview,false);assert.equal(readTemporaryHpPool(saved.combat).grant,null);
});
