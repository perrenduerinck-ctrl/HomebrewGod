import test from 'node:test';
import assert from 'node:assert/strict';
import {chargedProjectileMemory} from './fixtures/charged-projectiles.mjs';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {captureConditionEscapeReview,assertConditionEscapeReview} from '../effects/conditionEscape.js';
import {resolveConditionEscape} from '../effects/conditionEscapePersistence.js';
import {createFreshActionEconomy} from '../combat/actionEconomy.js';

function fixture({combat=true,monster=false}={}){
 const m=chargedProjectileMemory(),key=monster?'monsters:enemy':'characters:enemy',kind=monster?'monsters':'characters',room=m.read();
 room.initiativeState={combatActive:combat,roundNumber:1,turnCounter:2,currentCombatantId:'target-token',initiativeOrder:[{tokenId:'target-token'}]};
 const token=m.read('tokens','target-token');if(monster){delete token.linkedCharacterId;token.linkedMonsterId='enemy';m.store.set('rooms/PROJECTILES/monsters/enemy',{revision:1,spellcasting:{}});}
 const actor=m.read(kind,'enemy'),state=monster?(actor.spellcasting||={}):(actor.combat||={});
 const record=normalizeEffectInstance({id:'vines',roomCode:'PROJECTILES',type:'condition',definitionId:'restrained',name:'Restrained',sourceId:'caster-token',targetTokenId:'target-token',createdAtMillis:1,duration:{mode:'until-removed'},spell:{id:'entangle',castId:'original-cast',targetActorKey:key,escapeCheck:'str',saveDc:15}});
 m.store.set('rooms/PROJECTILES/effects/vines',record);token.effectConditions={vines:'restrained'};state.effectConditions={vines:'restrained'};
 const args={...m.deps,effectId:record.id,targetActorKey:key,attemptId:'attempt-one',review:captureConditionEscapeReview(record,room),total:10,confirmed:true};
 return {...m,record,args,actor,token,room,state,kind};
}
test('a failed check spends one action and keeps restraint with a recorded total; replay is free',async()=>{
 const m=fixture(),before=structuredClone(m.actor.magic);const result=await resolveConditionEscape(m.args);assert.equal(result.passed,false);assert.equal(result.receipt.actionSpent,true);assert.equal(result.receipt.total,10);assert.equal(m.read('combatTurns','target-token').actionsRemaining,0);assert(m.read('effects','vines'));assert.equal(m.read('characters','enemy').combat.conditionEscapeHistory.length,1);assert.equal((await resolveConditionEscape(m.args)).alreadyResolved,true);assert.equal(m.read().conditionEscapeReceipts.length,1);assert.deepEqual(m.actor.magic,before);
 await assert.rejects(resolveConditionEscape({...m.args,attemptId:'attempt-two'}),/No Action/);
});
test('successful escape removes only restraint and retains unrelated terrain and concentration',async()=>{
 const m=fixture();m.room.spellTerrains=[{id:'kept-ground'}];m.state.concentration={spellId:'other',startedAtMillis:2};const result=await resolveConditionEscape({...m.args,total:15});assert.equal(result.passed,true);assert.equal(m.read('effects','vines'),undefined);assert.deepEqual(m.read('characters','enemy').combat.effectConditions,{});assert.deepEqual(m.read('tokens','target-token').effectConditions,{});assert.equal(m.read().spellTerrains[0].id,'kept-ground');assert.equal(m.read('characters','enemy').combat.concentration.spellId,'other');assert.equal((await resolveConditionEscape({...m.args,total:15})).alreadyResolved,true);
});
test('outside combat retains a DM action decision without inventing a turn ledger',async()=>{const m=fixture({combat:false});const result=await resolveConditionEscape(m.args);assert.equal(result.receipt.actionSpent,'dm-reviewed');assert.equal(m.read('combatTurns','target-token'),undefined);assert.equal(result.receipt.mode,'external');});
test('an expired incapacitation marker cannot block the current escape action while cleanup is pending',async()=>{
 const m=fixture(),expired=normalizeEffectInstance({id:'old-incapacitated',roomCode:'PROJECTILES',type:'condition',definitionId:'incapacitated',name:'Old incapacity',targetTokenId:'target-token',createdAtMillis:1,duration:{mode:'world-time',expiresAtWorldTime:99}});m.store.set('rooms/PROJECTILES/effects/'+expired.id,expired);m.token.effectConditions[expired.id]='incapacitated';m.state.effectConditions[expired.id]='incapacitated';assert.equal((await resolveConditionEscape(m.args)).passed,false);assert.equal(m.read('combatTurns','target-token').actionsRemaining,0);assert(m.read('effects',expired.id));
});
test('the physical monster body pays its own action and receives its saved history',async()=>{const m=fixture({monster:true});const result=await resolveConditionEscape({...m.args,total:20});assert.equal(result.passed,true);assert.equal(m.read('monsters','enemy').spellcasting.conditionEscapeHistory.length,1);assert.equal(m.read('combatTurns','target-token').actionsRemaining,0);});
test('wrong turn, spent action and incapacitation reject without ending the condition',async()=>{
 for(const change of [m=>{m.room.initiativeState.currentCombatantId='caster-token';m.args.review=captureConditionEscapeReview(m.record,m.room);},m=>{m.store.set('rooms/PROJECTILES/combatTurns/target-token',{...createFreshActionEconomy(m.room.initiativeState,'target-token'),actionsRemaining:0});},m=>{m.token.conditions=['incapacitated'];}]){const m=fixture();change(m);const before=structuredClone(m.read());await assert.rejects(resolveConditionEscape({...m.args,total:20}));assert(m.read('effects','vines'));assert.deepEqual(m.read(),before);assert.equal(m.read('characters','enemy').combat.conditionEscapeHistory,undefined);}
});
test('stale turn, changed condition and relinked token reject the old review',async()=>{
 for(const change of [m=>m.room.worldTime++,m=>m.room.initiativeState.turnCounter++,m=>{const altered=structuredClone(m.read('effects','vines'));altered.spell.saveDc++;m.store.set('rooms/PROJECTILES/effects/vines',altered);},m=>m.token.linkedCharacterId='ally']){const m=fixture();change(m);await assert.rejects(resolveConditionEscape(m.args));assert(m.read('effects','vines'));assert.equal(m.read('combatTurns','target-token'),undefined);}
});
test('player forgery, unconfirmed or malformed totals and account changes reject',async()=>{
 for(const override of [{userUid:'owner'},{confirmed:false},{total:NaN},{total:1.5},{total:101},{getCurrentScope:()=>({roomCode:'OTHER',userUid:'dm'})}]){const m=fixture();await assert.rejects(resolveConditionEscape({...m.args,...override}));assert.equal(m.read('combatTurns','target-token'),undefined);assert(m.read('effects','vines'));}
});
test('capture rejects non-escape or malformed conditions and unknown review keys',()=>{const m=fixture();assert.throws(()=>captureConditionEscapeReview({...m.record,spell:{...m.record.spell,escapeCheck:''}},m.room));assert.throws(()=>assertConditionEscapeReview({...m.args.review,unexpected:true},m.args.review));});
