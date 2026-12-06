import test from 'node:test';
import assert from 'node:assert/strict';
import {captureConditionRepeatTiming as capture,conditionRepeatOpportunity as opportunity,normalizeConditionRepeatMetadata as normalize,validConditionRepeatTiming as valid} from '../effects/conditionRepeatSaves.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {readSavingThrowActor} from '../combat/savingThrowActors.js';
import {getActorSavingThrowBonus} from '../combat/savingThrowBonuses.js';
const room=(ends=2,extra={})=>({initiativeState:{combatActive:true},spellTurns:{schemaVersion:1,combatSerial:3,activeKey:'characters:source',participants:{alias:'characters:target',caster:'characters:source'},tokens:{'characters:target':{starts:3,ends}}},...extra});
const effect=(timing=capture(room(),'characters:target'))=>({id:'condition',createdAtMillis:1,spell:{id:'hold-person',castId:'cast',targetActorKey:'characters:target',repeatSave:'wis',repeatSaveTiming:timing}});
test('new repeat schedules anchor to the affected actor at application, including another initiative token alias',()=>{
 assert.deepEqual(capture(room(),'characters:target'),{version:1,mode:'combat',sequence:0,combatSerial:3,endCount:2});assert.deepEqual(capture(room(),'characters:outsider'),{version:1,mode:'dm',sequence:0});assert.equal(opportunity(effect(),room()),null);const next=opportunity(effect(),room(3));assert.equal(next.phase,'end-turn');assert.equal(next.needsReview,false);assert.equal(next.endCount,3);assert.equal(next.nextTiming.endCount,3);assert.equal(opportunity(effect(next.nextTiming),room(3)),null);
});
test('a missed turn requires DM review and advances one actual opportunity at a time',()=>{
 const first=opportunity(effect(),room(5));assert.equal(first.missed,true);assert.equal(first.needsReview,true);assert.equal(first.endCount,3);const second=opportunity(effect(first.nextTiming),room(5));assert.equal(second.endCount,4);assert.notEqual(second.id,first.id);assert.equal(second.missed,true);const last=opportunity(effect(second.nextTiming),room(5));assert.equal(last.endCount,5);assert.equal(last.missed,false);
});
test('legacy effects, exploration, removed combatants and a new fight require explicit DM review',()=>{
 const legacy=effect();delete legacy.spell.repeatSaveTiming;for(const [record,current] of [[legacy,room(3)],[effect(),{initiativeState:{combatActive:false}}],[effect(),room(0,{spellTurns:{...room().spellTurns,combatSerial:4}})],[effect(),room(3,{spellTurns:{...room(3).spellTurns,participants:{},activeKey:''}})]]){const next=opportunity(record,current);assert.equal(next.phase,'dm');assert.equal(next.needsReview,true);assert.equal(next.nextTiming.sequence,1);}
 const first=opportunity(effect({version:1,mode:'dm',sequence:0}),{}),second=opportunity(effect(first.nextTiming),{});assert.notEqual(first.id,second.id);
});
test('a backwards or malformed counter rejects without inventing a new save',()=>{
 assert.throws(()=>opportunity(effect(),room(1)),/backwards/);assert.throws(()=>opportunity(effect(),room('3')),/backwards/);for(const timing of [{version:2,mode:'dm',sequence:0},{version:1,mode:'combat',sequence:0,combatSerial:3},{version:1,mode:'dm',sequence:-1},{version:1,mode:'dm',sequence:0,secret:'no'}]){assert.equal(valid(timing),false);assert.deepEqual(normalize({repeatSaveTiming:timing}),{repeatSaveTimingNeedsReview:true});assert.throws(()=>opportunity(effect(timing),room(3)),/needs DM review/);}
});
test('sight-dependent repeat saves retain their special eligibility and escape checks stay separate',()=>{
 const fear=effect();fear.spell.repeatWhen='end-turn-out-of-sight';assert.equal(opportunity(fear,room(3)).outOfSightRequired,true);const unknown=effect();unknown.spell.repeatWhen='unknown-start-turn-rule';assert.throws(()=>opportunity(unknown,room(3)),/trigger needs DM review/);const escape=effect();escape.spell.escapeCheck='str';assert.throws(()=>opportunity(escape,room(3)),/repeat saving throw/);
});
test('saved effect normalization retains versioned schedules and makes unfamiliar ones reviewable',()=>{
 const input={...effect(),roomCode:'TEST',definitionId:'paralyzed',name:'Paralyzed',type:'condition',targetTokenId:'target',duration:{mode:'until-removed'}},record=normalizeEffectInstance(input);assert.deepEqual(record.spell.repeatSaveTiming,input.spell.repeatSaveTiming);assert.deepEqual(normalizeEffectInstance(serializeEffectInstance(record)).spell.repeatSaveTiming,input.spell.repeatSaveTiming);assert.equal(normalizeEffectInstance({...input,spell:{...input.spell,repeatSaveTiming:{version:9}}}).spell.repeatSaveTimingNeedsReview,true);
});
test('a transformed creature uses current form saves while its condition remains bound to the original actor',async()=>{
 const actor={abilities:{scores:{wis:20}},combat:{activeSpellForm:{id:'beast'}}},form={abilities:{wis:6},spellEntity:{mode:'transform',originalActorKind:'characters',originalActorId:'target'}},token={linkedMonsterId:'beast',spellForm:{id:'beast',originalActorKind:'characters',originalActorId:'target'}},deps={db:{},doc:(_db,...parts)=>parts.join('/'),roomCode:'TEST',actor,kind:'characters',actorKey:'characters:target',token},tx={get:async ref=>{assert.equal(ref,'rooms/TEST/monsters/beast');return {exists:()=>true,data:()=>form};}};
 const current=await readSavingThrowActor(tx,deps);assert.equal(current.kind,'monsters');assert.equal(getActorSavingThrowBonus(current.actor,current.kind,'wis'),-2);assert.equal(getActorSavingThrowBonus(actor,'characters','wis'),5);assert.equal((await readSavingThrowActor({get:()=>{throw Error('No read needed');}},{...deps,token:{}})).actor,actor);
 await assert.rejects(readSavingThrowActor(tx,{...deps,token:{...token,spellForm:{...token.spellForm,id:'stale'}}}),/target changed/);await assert.rejects(readSavingThrowActor({get:async()=>({exists:()=>false})},deps),/no longer exists/);
});
