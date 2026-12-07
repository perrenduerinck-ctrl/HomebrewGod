import test from 'node:test';
import assert from 'node:assert/strict';
import {readConcentrationChecks,enqueueConcentrationCheck,resolveConcentrationCheck,clearConcentrationChecks} from '../combat/concentrationChecks.js';
import {concentrationSaveSnapshot,resolveConcentrationSave} from '../combat/concentrationSavePersistence.js';
import {normalizeMonsterSpellcasting} from '../monsters/spellcastingEditor.js';
import {applyGameplayAction,ensureGameplayState} from '../characterSheet/gameplayState.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
const clone=structuredClone;
function fixture({retry=false,kind='characters',unknown=false,legacy=false}={}){
 const concentration={spellId:'bless',spellName:'Bless',startedAtMillis:1},state={concentration,effectConditions:{penalty:'spell-buff'}},actor={ownerUid:'player',revision:1,...(kind==='characters'?{abilities:{scores:unknown?{}:{con:14}},combat:state}:{abilities:unknown?{}:{con:14},spellcasting:state})};
 if(legacy)state.pendingConcentrationCheck={dc:10,damage:3};else{enqueueConcentrationCheck(state,{dc:10,damage:3});enqueueConcentrationCheck(state,{dc:10,damage:3});}
 const effect=normalizeEffectInstance({id:'penalty',roomCode:'SAVE',name:'Next save penalty',type:'debuff',definitionId:'spell-buff',targetTokenId:'original',targetCharacterId:kind==='characters'?'target':'',duration:{mode:'until-removed'},modifiers:[{kind:'saving-throw-die',mode:'penalty',value:4}],spell:{id:'custom-next-save',targetActorKey:kind+':target',consumeOn:'saving-throw-made',saveConsumptionVersion:1}}),token={visibility:'shared',effectConditions:{penalty:'spell-buff'},...(kind==='characters'?{linkedCharacterId:'target'}:{linkedMonsterId:'target'})};
 const store=new Map([['rooms/SAVE',{dmUid:'dm',worldTime:100}],['rooms/SAVE/'+kind+'/target',actor],['rooms/SAVE/tokens/original',clone(token)],['rooms/SAVE/tokens/alias',clone(token)],['rooms/SAVE/effects/penalty',serializeEffectInstance(effect)]]);let rolls=0;
 const deps={db:{},doc:(_,...path)=>path.join('/'),serverTimestamp:()=>0,roomCode:'SAVE',userUid:'dm',sourceKind:kind,sourceActorId:'target',targetTokenId:'alias',expected:concentrationSaveSnapshot(state),reviewedDamage:true,random:()=>{rolls++;return .99;},runTransaction:async(_,operation)=>{
  const run=async commit=>{const writes=[];let writing=false;const tx={get:async ref=>{assert.equal(writing,false,'read after write');return {exists:()=>store.has(ref),data:()=>clone(store.get(ref))};},update:(ref,value)=>{writing=true;writes.push(()=>store.set(ref,{...store.get(ref),...clone(value)}));},delete:ref=>{writing=true;writes.push(()=>store.delete(ref));}};const result=await operation(tx);if(commit)writes.forEach(write=>write());return result;};if(retry)await run(false);return run(true);
 }};
 return {store,deps,state:()=>store.get('rooms/SAVE/'+kind+'/target')[kind==='characters'?'combat':'spellcasting'],resolve:extra=>resolveConcentrationSave({...deps,...extra}),rolls:()=>rolls};
}
test('identical damage has distinct stable IDs and legacy FIFO identities survive each passed save',()=>{
 const state={concentration:{spellId:'bless',startedAtMillis:1}};enqueueConcentrationCheck(state,{dc:10,damage:2});enqueueConcentrationCheck(state,{dc:10,damage:2});const before=readConcentrationChecks(state);assert.notEqual(before[0].id,before[1].id);assert.deepEqual(readConcentrationChecks(clone(state)),before);resolveConcentrationCheck(state,true);assert.equal(readConcentrationChecks(state)[0].id,before[1].id);
 const older={concentration:state.concentration,pendingConcentrationChecks:[{dc:10},{dc:10}]},old=readConcentrationChecks(older);resolveConcentrationCheck(older,true);assert.equal(readConcentrationChecks(older)[0].id,old[1].id);clearConcentrationChecks(older);assert.deepEqual(readConcentrationChecks(older),[]);
});
test('single-field character migration and monster edits preserve check identities and saved histories',()=>{
 const character={combat:{currentHp:20,maxHp:20,concentration:{spellId:'bless'},pendingConcentrationCheck:{id:'saved-id',dc:10,damage:3}}};ensureGameplayState(character);assert.equal(character.combat.pendingConcentrationChecks[0].id,'saved-id');const input={...character.combat,concentrationSaveHistory:[{id:'save'}],conditionRepeatSaveHistory:[{id:'repeat'}],concentrationCheckSequence:4};const normalized=normalizeMonsterSpellcasting(input);assert.equal(normalized.pendingConcentrationChecks[0].id,'saved-id');assert.deepEqual(normalized.concentrationSaveHistory,input.concentrationSaveHistory);assert.deepEqual(normalized.conditionRepeatSaveHistory,input.conditionRepeatSaveHistory);assert.equal(normalized.concentrationCheckSequence,4);
});
test('passed concentration saves retain retry dice, consume the penalty and both indexes, and advance only one check',async()=>{
 const f=fixture({retry:true}),before=readConcentrationChecks(f.state()),result=await f.resolve();assert.equal(result.passed,true);assert.equal(f.rolls(),3);assert.equal(result.roll.total,18);assert.deepEqual(result.roll.consumedEffectIds,['penalty']);assert.equal(f.state().pendingConcentrationChecks.length,1);assert.equal(f.state().pendingConcentrationChecks[0].id,before[1].id);for(const id of ['original','alias'])assert.deepEqual(f.store.get('rooms/SAVE/tokens/'+id).effectConditions,{});assert.equal(f.store.has('rooms/SAVE/effects/penalty'),false);assert.equal(f.state().concentrationSaveHistory.length,1);assert.deepEqual((await f.resolve()).roll,result.roll);assert.equal(f.state().pendingConcentrationChecks.length,1);
});
test('failed saves end concentration and clear the remaining queue without spending another resource',async()=>{
 const f=fixture(),result=await f.resolve({random:()=>0});assert.equal(result.passed,false);assert.equal(f.state().concentration,null);assert.deepEqual(readConcentrationChecks(f.state()),[]);assert.equal((await f.resolve()).alreadyResolved,true);assert.equal(f.store.get('rooms/SAVE/characters/target').revision,2);
});
test('a changed concentration instance, head, DM, scope, or private target rejects without partial writes',async()=>{
 for(const mutate of [f=>f.state().concentration.startedAtMillis++,f=>f.state().pendingConcentrationChecks.shift(),f=>f.store.get('rooms/SAVE').dmUid='other',f=>f.store.get('rooms/SAVE/tokens/alias').visibility='dm',f=>f.store.get('rooms/SAVE/characters/target').visibility='dm']){const f=fixture();mutate(f);const before=clone([...f.store]);await assert.rejects(f.resolve());assert.deepEqual([...f.store],before);assert.equal(f.rolls(),0);}
 const f=fixture();await assert.rejects(f.resolve({getCurrentScope:()=>({roomCode:'OTHER',userUid:'dm'})}),/account changed/);assert.equal(f.rolls(),0);
});
test('DM review is required for player damage and legacy queues before any dice are rolled',async()=>{
 for(const options of [{},{kind:'monsters',legacy:true}]){const f=fixture(options);await assert.rejects(f.resolve({reviewedDamage:false}),/Confirm.*recorded damage/);assert.equal(f.rolls(),0);assert.equal((await f.resolve()).passed,true);}
});
test('monster saves use their statistics and unknown bonuses require an explicit confirmed value',async()=>{
 const f=fixture({kind:'monsters',unknown:true});await assert.rejects(f.resolve(),/CON saving throw bonus/);assert.equal(f.rolls(),0);const result=await f.resolve({bonus:2});assert.equal(result.roll.bonus,2);assert.match(result.roll.notes.join(' '),/DM confirmed saving throw bonus/);
 const known=fixture({kind:'monsters'});await assert.rejects(known.resolve({bonus:8}),/known saving throw bonus/);assert.equal(known.rolls(),0);
});
test('requesting a save leaves concentration, queue and one-use effects unchanged; stale requests are rejected',()=>{
 const f=fixture(),actor=f.store.get('rooms/SAVE/characters/target'),before=clone(f.state()),id=before.pendingConcentrationChecks[0].id;assert.equal(applyGameplayAction(actor,{type:'request-concentration-check',checkId:'stale'}).changed,false);assert.equal(applyGameplayAction(actor,{type:'request-concentration-check',checkId:id}).changed,true);assert.equal(actor.combat.concentrationSaveRequest.checkId,id);assert.deepEqual(actor.combat.pendingConcentrationChecks,before.pendingConcentrationChecks);assert.deepEqual(actor.combat.effectConditions,before.effectConditions);assert.equal(applyGameplayAction(actor,{type:'request-concentration-check',checkId:id}).changed,false);applyGameplayAction(actor,{type:'end-concentration'});assert.equal(actor.combat.concentrationSaveRequest,undefined);assert(f.store.has('rooms/SAVE/effects/penalty'));
});
test('a forged actor mirror cannot replace the DM receipt or force re-resolution of a newer check',async()=>{
 const f=fixture();const first=await f.resolve();f.state().concentrationSaveHistory=[];const next=concentrationSaveSnapshot(f.state());assert.equal((await f.resolve()).alreadyResolved,true);assert.deepEqual(concentrationSaveSnapshot(f.state()),next);f.store.get('rooms/SAVE').concentrationSaveReceipts[0].roll.total++;const before=clone([...f.store]);await assert.rejects(f.resolve(),/history needs DM review/);assert.deepEqual([...f.store],before);assert(first.roll);
});
test('duplicate saved check identities and incapacitating conditions require review without rolling or consuming',async()=>{
 const duplicate=fixture();duplicate.state().pendingConcentrationChecks[1].id=duplicate.deps.expected.check.id;await assert.rejects(duplicate.resolve(),/queue needs DM review/);assert.equal(duplicate.rolls(),0);
 const incapacitated=fixture();incapacitated.state().conditions=['stunned'];const before=clone([...incapacitated.store]);await assert.rejects(incapacitated.resolve(),/cannot maintain concentration/);assert.deepEqual([...incapacitated.store],before);assert.equal(incapacitated.rolls(),0);
});
test('situational save modes preserve both d20s and record the explicit DM choice',async()=>{
 const f=fixture();const values=[.1,.99,.5];const result=await f.resolve({rollMode:'advantage',random:()=>values.shift()});assert.deepEqual(result.roll.dice,[3,20]);assert.equal(result.roll.mode,'advantage');assert.equal(result.roll.natural,20);assert.match(result.roll.notes.join(' '),/DM selected advantage/);
 const other=fixture();await assert.rejects(other.resolve({rollMode:'always-pass'}),/valid concentration/);assert.equal(other.rolls(),0);
});
test('a situational numeric modifier requires a reason and joins the current known bonus without replacing it',async()=>{
 const f=fixture();await assert.rejects(f.resolve({bonusAdjustment:5}),/adjustment and its reason/);assert.equal(f.rolls(),0);const result=await f.resolve({bonusAdjustment:5,bonusAdjustmentReason:'Nearby paladin aura confirmed by DM'});assert.equal(result.roll.bonus,7);assert.equal(result.roll.total,23);assert.match(result.roll.notes.join(' '),/\+5: Nearby paladin aura/);
});
test('invalid saved timestamps are rejected before a roll can produce a room receipt',async()=>{
 const f=fixture();for(const value of [{},-1,Infinity,'123'])await assert.rejects(f.resolve({expected:{...f.deps.expected,check:{...f.deps.expected.check,createdAtMillis:value}}}),/timestamp/);assert.equal(f.rolls(),0);assert.equal(f.store.get('rooms/SAVE').concentrationSaveReceipts,undefined);
});
