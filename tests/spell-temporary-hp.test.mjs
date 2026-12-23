import {validTemporaryHpProfile,getTemporaryHpAmountTable,getTemporaryHpAmountFormula,getTemporaryHpSpellDuration} from '../spells/spellTemporaryHp.js';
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


const temporaryProfile={version:1,amountSource:'temporary-hp-or-legacy-healing',expireWithEffect:true};
test('temporary HP amount profiles preserve older copied scaling and prefer explicit current tables',()=>{
 const legacy={id:'old-false-life',name:'Old False Life',level:1,duration:'1 hour',temporaryHpBySlotLevel:{},healing:[{atSlotLevel:{1:'1d4 + 4',2:'1d4 + 9',9:'1d4 + 44'}}]};assert.equal(getTemporaryHpAmountFormula(legacy,temporaryProfile,2),'1d4 + 9');assert.equal(getTemporaryHpAmountFormula(legacy,temporaryProfile,8),'1d4 + 9');assert.equal(getTemporaryHpSpellDuration(legacy,temporaryProfile),3600);
 const copy={...structuredClone(legacy),id:'borrowed-vigor',name:'Borrowed Vigor',temporaryHpBySlotLevel:{1:'2d4 + 5',3:'2d4 + 15'}};assert.equal(getTemporaryHpAmountFormula(copy,temporaryProfile,3),'2d4 + 15');assert.deepEqual(legacy.temporaryHpBySlotLevel,{});assert.equal(getTemporaryHpAmountTable(legacy),null,'legacy healing is not interpreted without an explicit profile');
});

test('temporary HP presets reject malformed formulas, unsupported settings and unbounded duration',()=>{
 for(const profile of [null,{...temporaryProfile,version:2},{...temporaryProfile,expireWithEffect:false},{...temporaryProfile,amountSource:'healing'},{...temporaryProfile,extra:true}])assert.equal(validTemporaryHpProfile(profile),false);
 for(const table of [null,[],{'0':'1d4'},{'10':'1d4'},{'01':'1d4'},{1:'1d4 or 1d12'},{1:'1d4 + MOD'},{1:'101d4'},{1:Infinity},{1:true}])assert.equal(getTemporaryHpAmountTable({temporaryHpBySlotLevel:table},temporaryProfile),null);
 assert.equal(getTemporaryHpAmountTable({healing:[{dice:'1d4'},{dice:'1d6'}]},temporaryProfile),null);
 for(const duration of ['Instantaneous','Until dispelled','2 days'])assert.equal(getTemporaryHpSpellDuration({duration},temporaryProfile),null);
 assert.throws(()=>getTemporaryHpAmountFormula({temporaryHpBySlotLevel:{2:'9'}},temporaryProfile,1),/Review/);assert.throws(()=>getTemporaryHpAmountFormula({},temporaryProfile,Infinity),/valid slot/);
});


test('temporary HP casts save scaled dice once with a distinct protocol and no healing outcome',async()=>{
 const {createSpellOutcomeRequest:request,isSpellOutcomeRequest:valid}=await import('../spells/spellOutcomes.js'),{createCastResolution:preview}=await import('../battleMap/castingSession.js'),{normalizeHomebrewSpell:normalize,validateHomebrewSpell:validate}=await import('../spells/spellModel.js');
 const source={id:'borrowed-vigor',name:'Borrowed Vigor',level:1,range:'Self',duration:'1 hour',castingTime:'1 action',healing:[{atSlotLevel:{1:'1d4 + 4',2:'1d4 + 9',9:'1d4 + 44'}}],behavior:{version:1,presets:['temporary-hp'],params:{maxTargets:1,temporaryHp:temporaryProfile}}};
 assert.deepEqual(validate(normalize(source)),[]);
 for(const [level,formula,total] of [[1,'1d4 + 4',7],[2,'1d4 + 9',12],[9,'1d4 + 44',47]]){
  let rolls=0;const args={id:'pool-cast',spell:source,slot:{level},target:{affectedTokens:[{id:'target'}]},tokens:[{id:'target',linkedCharacterId:'hero'}],casterToken:{id:'caster'},castingContext:{worldTime:100},random:()=>{rolls++;return .5;}},r=request(args),shown=preview({spell:source,slotLevel:level});
  assert.equal(r.schemaVersion,2,'older result resolvers must reject this new pool protocol');assert.equal(r.temporaryHp,total);assert.equal(r.temporaryHpRoll.formula,formula);assert.equal(r.temporaryHpPool.durationSeconds,3600);assert.deepEqual(r.healing,[]);assert.deepEqual(shown.healing,[]);assert.equal(shown.temporaryHp,formula);assert.equal(rolls,1);assert(valid(JSON.parse(JSON.stringify(r))));
  const downgraded={...r,schemaVersion:1};assert.equal(valid(downgraded),false);const corrupt=structuredClone(r);corrupt.temporaryHpRoll.total++;assert.equal(valid(corrupt),false);
  const noClock={...args,castingContext:{}};assert.throws(()=>request(noClock),/room time changed/);
 }
});

test('temporary HP formulas and saved dice cannot overflow or forge their bounded amount',async()=>{
 const {validTemporaryHpFormula,validTemporaryHpCapture}=await import('../spells/spellTemporaryHp.js'),{createSpellOutcomeRequest}=await import('../spells/spellOutcomes.js'),{getDefaultSpellById}=await import('../data/defaultSpells.js');
 for(const value of ['100000 + 1','100d1000 + 1','-100000 - 1','1d4 + MOD'])assert.equal(validTemporaryHpFormula(value),false,value);
 assert.equal(validTemporaryHpFormula('100d1000'),true);assert.equal(validTemporaryHpFormula('1d4 - 9'),true);
 const request=createSpellOutcomeRequest({id:'bounded-pool',spell:getDefaultSpellById('false-life'),slot:{level:1},casterToken:{id:'caster',linkedCharacterId:'hero'},tokens:[{id:'caster',linkedCharacterId:'hero'}],target:{affectedTokens:[{id:'caster'}]},castingContext:{worldTime:100},random:()=>.5});assert.equal(validTemporaryHpCapture(request),true);
 for(const mutate of [r=>r.temporaryHpRoll.rolls[0]=5,r=>r.temporaryHpRoll.rolls.push(1),r=>{r.temporaryHp=8;r.temporaryHpRoll.total=8;}]){const bad=structuredClone(request);mutate(bad);assert.equal(validTemporaryHpCapture(bad),false);}
});

test('form HP is separate from original-body pool ownership and overflow checks its expiry',async()=>{
 const {applySpellFormDamage,formTokenPatch}=await import('../spells/spellEntities.js');assert.equal(formTokenPatch({name:'Wolf',type:'beast',cr:.25,hp:11,ac:13},'wolf').temporaryHpGrant,null);
 for(const kind of ['characters','monsters'])for(const worldTime of [200,3700]){
  const original={kind,value:kind==='characters'?{combat:{currentHp:20,maxHp:20,temporaryHp:9,temporaryHpGrant:grant()}}:{spellcasting:{activeSpellForm:{bodyHp:20,bodyTemporaryHp:9,bodyTemporaryHpGrant:grant()}}}};
  applySpellFormDamage(original,15,4,{worldTime});const state=kind==='characters'?original.value.combat:original.value.spellcasting.activeSpellForm;
  assert.equal(kind==='characters'?state.currentHp:state.bodyHp,worldTime===200?20:16);assert.equal(kind==='characters'?state.temporaryHp:state.bodyTemporaryHp,worldTime===200?5:0);assert.equal((kind==='characters'?state.temporaryHpGrant:state.bodyTemporaryHpGrant)?.effectId,worldTime===200?'effect-one':undefined);
 }
});
