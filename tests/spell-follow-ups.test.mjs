import {normalizeMonsterSpellcasting} from '../monsters/spellcastingEditor.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {initializeApp,deleteApp} from 'firebase/app';
import {getFirestore,doc,Timestamp} from 'firebase/firestore';
import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior,validateSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {createIndependentSpellCopy} from '../spells/spellCreator.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest,getSpellTargetAmounts,queueSpellOutcome} from '../spells/spellOutcomes.js';
import {applyConfirmedSpellCast,getCharacterSpellSlotOptions} from '../combat/characterCombatCommands.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {recordSpellFollowUp} from '../spells/spellFollowUpPersistence.js';
import {validSpellFollowUps,validSpellFollowUpCapture,hasUnresolvedSpellFollowUps,decideSpellFollowUp} from '../spells/spellFollowUps.js';
import {createCastInterruption,resolveCastFrame,assertCastInterruptionReleased,castInterruptionSignature} from '../combat/castInterruptions.js';
const copy=cloneFirestoreData;
const geometry={shape:'sphere',anchor:{x:400,y:300},sizePixels:600,verticalBounds:{minFeet:0,maxFeet:120,heightFeet:120}};
const metrics={width:1000,height:800,tokenPixels:50};
const token={id:'caster',linkedCharacterId:'source',sceneId:'scene',floorId:'floor'};
function make({empty=false,spell=getDefaultSpellById('sunburst'),...extra}={}){return createSpellOutcomeRequest({id:'sun-cast',spell,slot:{level:8,spellcastingModifier:4,spellSaveDc:16},target:{geometry,affectedTokens:empty?[]:[{id:'target'}]},casterToken:token,tokens:empty?[]:[{id:'target',linkedCharacterId:'victim',sceneId:'scene',floorId:'floor'}],areaMetrics:metrics,mapId:'map',castingContext:{worldTime:100},random:()=>0,...extra});}
const decision={taskId:'spell-darkness',commandId:'secondary-1',byUid:'dm',outcome:'resolved',summary:'The spell-created darkness ended in the saved area.',reviewedRules:true,atMillis:200};
function fixture(request=make()){
 const store=new Map(Object.entries({'rooms/TEST':{dmUid:'dm',worldTime:100,currentMap:{id:'map'}},'rooms/TEST/characters/source':{roomCode:'TEST',ownerUid:'owner',revision:1,combat:{spellOutcomes:[request]},magic:{slotUsage:{normal:{8:1}}}},'rooms/TEST/characters/victim':{roomCode:'TEST',ownerUid:'other',revision:1,creatureType:'humanoid',combat:{currentHp:40,maxHp:40}},'rooms/TEST/tokens/caster':token,'rooms/TEST/tokens/target':{linkedCharacterId:'victim',sceneId:'scene',floorId:'floor',currentHp:40,maxHp:40}}));
 const deps={db:{},doc:(_db,...path)=>path.join('/'),serverTimestamp:()=>0,roomCode:'TEST',userUid:'dm',sourceKind:'characters',sourceActorId:'source',requestId:request.id,runTransaction:async(_db,fn)=>{let writing=false;const writes=[],result=await fn({get:async ref=>{assert.equal(writing,false);return {exists:()=>store.has(ref),data:()=>copy(store.get(ref))};},update:(ref,value)=>{writing=true;writes.push(()=>store.set(ref,{...store.get(ref),...copy(value)}));},set:(ref,value)=>{writing=true;writes.push(()=>store.set(ref,copy(value)));},delete:ref=>{writing=true;writes.push(()=>store.delete(ref));}});writes.forEach(fn=>fn());return result;}};
 const saved=()=>store.get('rooms/TEST/characters/source').combat.spellOutcomes[0];
 return {store,deps,saved,apply:()=>applySpellOutcome({...deps,decisions:{target:{outcome:'failed-save',acknowledgeTargetTypeSave:true}},context:{worldTime:100}}),record:extra=>recordSpellFollowUp({...deps,...decision,expectedFollowUps:request.followUps,...extra})};
}
test('Sunburst shares automatic damage, initial type saves, one-minute blindness and separate area follow-up',()=>{
 const r=make();assert.equal(getSpellBehavior(getDefaultSpellById('sunburst')).supported,true);assert.equal(isSpellOutcomeRequest(r),true);assert.deepEqual(r.capabilities,['secondary-effects-v1','target-type-effects-v1','condition-timing-v1']);assert.deepEqual(r.followUps.area,{shape:'ellipse',x:40,y:37.5,radiusX:60,radiusY:75,halfTokenX:2.5,halfTokenY:3.125,verticalBounds:{minFeet:0,maxFeet:120}});
 assert.equal(r.damage[0].total,12);assert.equal(r.targetTypeEffects.rules[0].saveMode,'disadvantage');assert.deepEqual(r.conditions,[{id:'blinded',when:'failed-save',duration:{version:1,value:1,unit:'minutes'},repeatSave:'con'}]);
 const failed=getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save',acknowledgeTargetTypeSave:true}},{creatureType:'undead'});assert.equal(failed.damage,12);assert.deepEqual(failed.conditions,['blinded']);const saved=getSpellTargetAmounts(r,'target',{target:{outcome:'saved',acknowledgeTargetTypeSave:true}},{creatureType:'humanoid'});assert.equal(saved.damage,6);assert.deepEqual(saved.conditions,[]);
});
test('zero-creature areas retain their environmental task and can still be interrupted',()=>{
 const r=make({empty:true});assert.equal(isSpellOutcomeRequest(r),true);assert.deepEqual(r.targets,[]);const stack=createCastInterruption({id:'stack',sourceKind:'characters',sourceActorId:'source',request:r,sourceToken:token,context:{mapId:'map'}});assert.doesNotThrow(()=>assertCastInterruptionReleased([resolveCastFrame(stack,{frameId:'stack'}).stack],'characters','source',r));
 assert.throws(()=>make({target:{affectedTokens:[]}}),/Place the spell area/);
});
test('profiles and captured protocols reject unknown semantics, injected fields and downgrades',()=>{
 const profile=getSpellBehavior(getDefaultSpellById('sunburst')).followUps;
 for(const mutate of [p=>p.version=2,p=>p.tasks=[],p=>p.tasks.push(p.tasks[0]),p=>p.tasks[0].scope='creature',p=>p.tasks[0].extra=true,p=>p.tasks[0].prompts=[]]){const bad=copy(profile);mutate(bad);assert.equal(validSpellFollowUps(bad),false);}
 for(const mutate of [r=>r.schemaVersion=3,r=>r.capabilities.pop(),r=>r.followUps.area.radiusX=Infinity,r=>r.followUps.area.verticalBounds={minFeet:120,maxFeet:0},r=>r.followUpDecisions={invented:decision},r=>r.followUps.extra=true]){const bad=make();mutate(bad);assert.equal(isSpellOutcomeRequest(bad),false);}
 const bad=createIndependentSpellCopy(getDefaultSpellById('sunburst'));bad.targeting.area={shape:'pyramid',length:60};bad.areaOfEffect={type:'pyramid',size:60};assert(validateSpellBehavior(bad).length);
});
test('secondary definitions remain reaction-bound; separate DM receipts cannot rewrite that declaration',()=>{
 const r=make(),signature=castInterruptionSignature(r),stack=createCastInterruption({id:'stack',sourceKind:'characters',sourceActorId:'source',request:r,sourceToken:token,context:{mapId:'map'}}),released=resolveCastFrame(stack,{frameId:'stack'}).stack;
 const changed=copy(r);changed.followUps.tasks[0].instructions='Different rules';assert.throws(()=>assertCastInterruptionReleased([released],'characters','source',changed),/spell changed/);
 const applied={...r,status:'applied'},done=decideSpellFollowUp(applied,decision).record;assert.equal(castInterruptionSignature(done),signature);assert.equal(hasUnresolvedSpellFollowUps(applied),true);assert.equal(hasUnresolvedSpellFollowUps(done),false);assert.equal(decideSpellFollowUp(done,decision).alreadyRecorded,true);assert.throws(()=>decideSpellFollowUp(done,{...decision,summary:'Changed history'}),/already has/);assert.throws(()=>decideSpellFollowUp(r,decision),/original spell/);
});
test('history trimming retains unresolved and unfamiliar follow-ups across many later casts',()=>{
 const unresolved={...make(),status:'applied'},actor={combat:{spellOutcomes:[unresolved]}};for(let index=0;index<12;index++)queueSpellOutcome(actor,{...make({spell:getDefaultSpellById('fireball')}),id:'later-'+index,status:'applied'});
 assert(actor.combat.spellOutcomes.some(row=>row.id===unresolved.id));assert.equal(actor.combat.spellOutcomes.length,9);
 const unfamiliar=actor.combat.spellOutcomes.find(row=>row.id===unresolved.id);unfamiliar.followUps.version=99;queueSpellOutcome(actor,{...make({spell:getDefaultSpellById('fireball')}),id:'another',status:'applied'});assert(actor.combat.spellOutcomes.some(row=>row.id===unresolved.id));
});
test('actual class payment retains copied rules, spends once and rejects stale definitions before payment',()=>{
 const spell=createIndependentSpellCopy(getDefaultSpellById('sunburst'));spell.id='daybreak';spell.name='Daybreak';const actor={id:'source',level:20,abilities:{scores:{int:18}},combat:{proficiencyBonus:6},magic:{spellSourceModelVersion:3,slots:{8:2},spellSources:[{sourceId:'wizard-main',sourceType:'class',classId:'wizard',sourceName:'Wizard',spellcastingAbility:'int',selectedSpellIds:[spell.id],spellStates:{[spell.id]:{prepared:true}}}]}},option=getCharacterSpellSlotOptions(actor,spell).find(row=>row.kind==='normal'),request=make({spell}),paid=applyConfirmedSpellCast(actor,spell,{...option,outcomeRequest:request});assert.equal(paid.magic.slotUsage.normal[8],1);assert.deepEqual(paid.combat.spellOutcomes[0].followUps,request.followUps);assert.throws(()=>applyConfirmedSpellCast(paid,spell,{...option,outcomeRequest:request}),/already recorded/);
 const stale=copy(request);stale.followUps.tasks[0].instructions='Changed';assert.throws(()=>applyConfirmedSpellCast(actor,spell,{...option,outcomeRequest:stale}),/secondary rules changed/);assert.equal(actor.magic.slotUsage,undefined);
});
test('damage, one-minute condition, secondary ruling and replay each persist without a second payment or damage',async()=>{
 const f=fixture();await assert.rejects(f.record(),/original spell/);await f.apply();assert.equal(f.store.get('rooms/TEST/characters/victim').combat.currentHp,28);assert.equal(hasUnresolvedSpellFollowUps(f.saved()),true);const effect=[...f.store].find(([key])=>key.includes('/effects/'))[1];assert.equal(effect.duration.expiresAtWorldTime,160);assert.equal(effect.timing.spell.repeatSave,'con');const hp=copy(f.store.get('rooms/TEST/characters/victim'));
 const result=await f.record();assert.equal(result.changed,true);assert.equal(hasUnresolvedSpellFollowUps(f.saved()),false);assert.equal((await f.record()).changed,false);assert.equal(f.store.get('rooms/TEST').spellFollowUpRevision,1);assert.deepEqual(f.store.get('rooms/TEST/characters/victim'),hp);assert.equal(f.store.get('rooms/TEST/characters/source').magic.slotUsage.normal[8],1);assert.equal((await f.apply()).alreadyApplied,true);
});
test('zero-target results resolve without HP writes; dismissed and paused casts never acquire secondary decisions',async()=>{
 const f=fixture(make({empty:true}));await f.apply();assert.deepEqual(f.saved().results,[]);assert.equal((await f.record()).changed,true);
 const dismissed=fixture();await applySpellOutcome({...dismissed.deps,dismiss:true});await assert.rejects(dismissed.record(),/original spell/);assert.equal(hasUnresolvedSpellFollowUps(dismissed.saved()),false);
 const paused=fixture(),r=paused.saved();paused.store.get('rooms/TEST').castInterruptions=[createCastInterruption({id:'stack',sourceKind:'characters',sourceActorId:'source',request:r,sourceToken:token,context:{mapId:'map'}})];await assert.rejects(paused.apply(),/paused for Counterspell/);await assert.rejects(paused.record(),/original spell/);
});
test('secondary persistence rechecks DM, saved rules, changed map, scope and bounded revision',async()=>{
 for(const [change,extra,match] of [[()=>{}, {userUid:'owner'},/Only the current room DM/],[f=>f.store.get('rooms/TEST').currentMap.id='new',{},/current map changed/],[()=>{},{expectedFollowUps:{}},/rules changed/],[()=>{},{getCurrentScope:()=>({roomCode:'OTHER',userUid:'dm'})},/account changed/],[f=>f.store.get('rooms/TEST').spellFollowUpRevision=Number.MAX_SAFE_INTEGER,{},/history needs/]]){const f=fixture();await f.apply();change(f);const before=copy([...f.store]);await assert.rejects(f.record(extra),match);assert.deepEqual([...f.store],before);}
 const f=fixture();await f.apply();f.store.get('rooms/TEST').currentMap.id='new';await f.record({contextReview:'Reviewed the original saved map and updated its darkness separately.'});assert.match(f.saved().followUpDecisions['spell-darkness'].contextReview,/original saved map/);assert.equal(validSpellFollowUpCapture(f.saved()),true);
});
test('prototype-named task identifiers remain pending until their own explicit receipt and pending casts cannot import receipts',()=>{
 const request=make();request.followUps.tasks[0].id='constructor';request.status='applied';request.followUpDecisions={};assert.equal(validSpellFollowUpCapture(request),true);assert.equal(hasUnresolvedSpellFollowUps(request),true);const completed=decideSpellFollowUp(request,{...decision,taskId:'constructor'}).record;assert.equal(hasUnresolvedSpellFollowUps(completed),false);assert.equal(validSpellFollowUpCapture(completed),true);completed.status='pending';assert.equal(isSpellOutcomeRequest(completed),false);
});

test('monster normalization preserves old unresolved secondary effects alongside active and pending casts',()=>{
 const unresolved={...make(),status:'applied'},pending={...make({spell:getDefaultSpellById('fireball')}),id:'pending'},active={id:'guided-active',kind:'guided',status:'applied',guided:{status:'active'}},history=Array.from({length:40},(_value,index)=>({id:'old-'+index,status:'applied'})),normalized=normalizeMonsterSpellcasting({spellOutcomes:[unresolved,pending,active,...history]});assert.equal(normalized.spellOutcomes.length,32);for(const id of [unresolved.id,pending.id,active.id])assert(normalized.spellOutcomes.some(row=>row.id===id));const many=normalizeMonsterSpellcasting({spellOutcomes:Array.from({length:40},(_value,index)=>({...pending,id:'live-'+index}))});assert.equal(many.spellOutcomes.length,40);
});

// The shared handler is also the foundation for lower-level environmental
// secondaries; unrelated native actor fields must remain valid database values.
test('secondary decisions preserve real native actor timestamps and document references',async()=>{
 const app=initializeApp({projectId:'demo-homebrew-god'},'follow-up-sdk-'+Date.now());
 try{const db=getFirestore(app),f=fixture(),source=f.store.get('rooms/TEST/characters/source');source.combat.nativeTime=Timestamp.fromMillis(123);source.combat.nativeRef=doc(db,'rooms','TEST');await f.apply();await f.record();const saved=f.store.get('rooms/TEST/characters/source');assert.equal(saved.combat.nativeTime.toMillis(),123);assert.equal(saved.combat.nativeRef.path,'rooms/TEST');assert.equal(f.saved().followUpDecisions['spell-darkness'].summary,decision.summary);}
 finally{await deleteApp(app);}
});
