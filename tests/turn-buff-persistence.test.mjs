import test from 'node:test';
import assert from 'node:assert/strict';
import {turnBuffMemory} from './fixtures/turn-buffs.mjs';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {captureTurnBuffTiming,turnBuffEventIdentity,turnBuffOpportunity} from '../spells/spellTurnBuffTurns.js';
import {resolveTurnBuffTurn} from '../spells/spellTurnBuffPersistence.js';
import {temporaryHpPoolFacts,setManualTemporaryHp} from '../spells/spellTemporaryHp.js';
import {scheduledTurnBuffMemory as setup} from './fixtures/turn-buffs.mjs';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';

test('a verified recipient start grants only original temporary HP, mirrors character aliases and spends no further resources',async()=>{
 const f=setup(),casterBefore=structuredClone(f.read('characters','ally')),fearBefore=structuredClone(f.read('effects','original-fear'));f.store.set('rooms/PROJECTILES/tokens/alias',{...f.target,id:'alias'});const before=structuredClone([...f.store]);await assert.rejects(resolveTurnBuffTurn(f.input()),/not due/);assert.deepEqual([...f.store],before);f.start();const result=await resolveTurnBuffTurn(f.input({aliasTokenIds:['alias']}));assert.equal(result.receipt.amount,3);assert.equal(f.state().temporaryHp,3);assert.equal(f.read('tokens','target-token').temporaryHp,3);assert.equal(f.read('tokens','alias').temporaryHp,3);assert.equal(f.state().currentHp,30);assert.deepEqual(f.read('characters','ally'),casterBefore);assert.deepEqual(f.read('effects','original-fear'),fearBefore);assert.equal(turnBuffOpportunity(f.effect(),f.read()).kind,'none');assert.equal(f.read().turnBuffEvents.length,1);
});
test('identical commands replay once; a competing or altered grant cannot refill the same consumed turn',async()=>{
 const f=setup();f.start();const input=f.input(),first=await resolveTurnBuffTurn(input);assert.equal(first.alreadyResolved,false);const after=structuredClone([...f.store]);assert.equal((await resolveTurnBuffTurn(input)).alreadyResolved,true);assert.deepEqual([...f.store],after);await assert.rejects(resolveTurnBuffTurn({...input,commandId:'other-dm'}),/changed|not due/);await assert.rejects(resolveTurnBuffTurn({...input,choice:'keep'}),/different start-turn/);assert.deepEqual([...f.store],after);
});
test('keep and replace never stack, and a stale equal-sized ownership change rejects without partial writes',async()=>{
 const f=setup();f.state().temporaryHp=8;f.start();const kept=await resolveTurnBuffTurn(f.input({choice:'keep'}));assert.equal(kept.receipt.applied,false);assert.equal(f.state().temporaryHp,8);assert.equal(f.state().temporaryHpGrant,undefined);f.start();f.state().temporaryHpGrant={version:1,effectId:'different-pool',castId:'different-cast',maximum:8,expiresAtWorldTime:150};const stale=f.input({commandId:'next-turn'});setManualTemporaryHp(f.state(),8);const before=structuredClone([...f.store]);await assert.rejects(resolveTurnBuffTurn(stale),/changed/);assert.deepEqual([...f.store],before);await resolveTurnBuffTurn(f.input({commandId:'next-turn'}));assert.equal(f.state().temporaryHp,3);
});
test('a monster grant stays on its physical token without sharing HP with the library template or another copy',async()=>{
 const f=setup({monster:true}),actorBefore=structuredClone(f.read('monsters','orc'));f.target.temporaryHp=0;f.store.set('rooms/PROJECTILES/tokens/second',{...f.target,id:'second',temporaryHp:9});f.start();await resolveTurnBuffTurn(f.input({aliasTokenIds:['second']}));assert.equal(f.read('tokens','target-token').temporaryHp,3);assert.equal(f.read('tokens','second').temporaryHp,9);assert.deepEqual(f.read('monsters','orc'),actorBefore);assert.equal(f.read('characters','enemy').combat.temporaryHp,2);
});
test('missing turn history requires a recorded actual-turn decision and every resolved decision advances the saved cursor',async()=>{
 const f=setup();delete f.read().spellTurns;const input=f.input();await assert.rejects(resolveTurnBuffTurn(input),/timing decision/);await resolveTurnBuffTurn({...input,reason:'The DM confirms one actual recipient turn after its original casting; history is unavailable.'});assert.equal(f.effect().spell.turnBuffTurn.sequence,1);await assert.rejects(resolveTurnBuffTurn({...input,commandId:'again'}),/changed/);assert.equal(f.read().turnBuffEvents.length,1);
});
test('foreign accounts, changed scopes, ended original concentration, elapsed time and relinked bodies reject atomically',async()=>{
 for(const change of [(f,d)=>d.userUid='owner',(f,d)=>d.getCurrentScope=()=>({roomCode:'elsewhere',userUid:'dm'}),f=>f.read('characters','ally').combat.concentration={spellId:'newer',startedAtMillis:888},f=>f.read().worldTime=160,f=>f.target.linkedCharacterId='different',f=>f.target.visibility='dm',f=>f.target.spellForm={id:'new-body'}]){const f=setup();f.start();const input=f.input();change(f,input);const before=structuredClone([...f.store]);await assert.rejects(resolveTurnBuffTurn(input));assert.deepEqual([...f.store],before);}
});
test('grant calculation touches only the HP pool and preserves non-cloneable native state owned by other systems',async()=>{
 const f=setup();f.state().futureNativeMetadata={sentinel:()=>123};f.start();const result=await resolveTurnBuffTurn(f.input());assert.equal(result.receipt.amount,3);assert.equal(f.state().futureNativeMetadata.sentinel(),123);
});

test('ordinary removal and time/concentration expiry release only this recipient’s original owned pool and retain other fear',async()=>{
 for(const monster of [false,true])for(const ending of ['manual','world-time-expired','concentration-ended']){
  const f=setup({monster});if(monster)f.target.temporaryHp=0;f.start();await resolveTurnBuffTurn(f.input());const record=f.effect();if(ending==='world-time-expired')f.read().worldTime=160;if(ending==='concentration-ended')f.read('characters','ally').combat.concentration={spellId:'newer',startedAtMillis:888};
  await f.deps.runTransaction(f.deps.db,async tx=>{const prepared=await prepareConditionMutation(tx,{...f.deps,record,remove:true,automaticReason:ending==='manual'?'':ending});prepared.write();tx.delete(f.deps.doc(f.deps.db,'rooms','PROJECTILES','effects',record.id));});
  assert.equal(f.state().temporaryHp,0);assert.equal(f.state().temporaryHpGrant,null);assert.equal(f.read('tokens','target-token').temporaryHp,0);assert.equal(f.read('effects','bravery'),undefined);assert(f.read('effects','original-fear'));assert.equal(f.read('characters','caster').combat.concentration.spellId,'cause-fear');if(ending==='concentration-ended')assert.equal(f.read('characters','ally').combat.concentration.spellId,'newer');
 }
});
test('ordinary removal preserves a retained foreign pool and stale edits cannot rewind a resolved grant cursor',async()=>{
 const f=setup(),old=f.effect();f.start();await resolveTurnBuffTurn(f.input());const before=structuredClone([...f.store]);await assert.rejects(f.deps.runTransaction(f.deps.db,async tx=>{const prepared=await prepareConditionMutation(tx,{...f.deps,record:old});prepared.write();}),/consumed turn/);assert.deepEqual([...f.store],before);setManualTemporaryHp(f.state(),3);await f.deps.runTransaction(f.deps.db,async tx=>{const prepared=await prepareConditionMutation(tx,{...f.deps,record:f.effect(),remove:true});prepared.write();tx.delete(f.deps.doc(f.deps.db,'rooms','PROJECTILES','effects','bravery'));});assert.equal(f.state().temporaryHp,3);assert.equal(f.state().temporaryHpGrant,null);
});
