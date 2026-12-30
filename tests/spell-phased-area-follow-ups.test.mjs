import test from 'node:test';import assert from 'node:assert/strict';
import {outlineMemory} from './fixtures/outline-spells.mjs';
import {LEVEL_ONE_OUTLINE_FOLLOW_UPS} from '../data/levelOneOutlineProfiles.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {recordSpellFollowUp} from '../spells/spellFollowUpPersistence.js';
import {castInterruptionSignature} from '../combat/castInterruptions.js';
import {validSpellFollowUps,validSpellFollowUpCapture,hasUnresolvedSpellFollowUps,spellFollowUpPhase,decideSpellFollowUp,spellFollowUpSignature} from '../spells/spellFollowUps.js';
const clone=structuredClone;
const decision={taskId:'outline-objects-light',commandId:'objects',byUid:'dm',outcome:'resolved',summary:'Blue outlines on the chest and failed-save creature; both shed ten-foot dim light. Kept the existing torch unchanged.',reviewedRules:true,contextReview:'',atMillis:1000,worldTime:100};
const saved=f=>f.read('characters','caster').combat.spellOutcomes[0];
const context=f=>({worldTime:f.read().worldTime,concentration:f.read('characters','caster').combat.concentration});
async function ready(){const f=outlineMemory({phased:true});await f.pay();await f.apply();return f;}
test('phased environmental rules negotiate new semantics without changing legacy follow-ups',()=>{
 const f=outlineMemory({phased:true});assert.deepEqual(getSpellBehavior(f.spell).errors,[]);const r=f.create();assert(isSpellOutcomeRequest(r));assert(r.capabilities.includes('phased-area-follow-ups-v1'));assert.equal(r.followUps.capturedAtWorldTime,100);
 for(const change of [r=>r.capabilities.splice(r.capabilities.indexOf('phased-area-follow-ups-v1'),1),r=>r.followUps.version=1,r=>r.followUps.area.x+=1,r=>r.followUps.durationSeconds=600,r=>r.followUps.tasks[1].phase='active']){const changed=clone(r);change(changed);assert.equal(isSpellOutcomeRequest(changed),false);}
 for(const change of [p=>p.tasks[0]=null,p=>p.tasks[0].phase='later',p=>p.tasks[0].extra=true,p=>p.tasks.reverse()]){const p=clone(LEVEL_ONE_OUTLINE_FOLLOW_UPS['faerie-fire']);change(p);assert.equal(validSpellFollowUps(p),false);}
});
test('the original reaction declaration binds outline color, original cube and casting source',()=>{
 const r=outlineMemory({phased:true}).create(),signature=castInterruptionSignature(r);
 for(const change of [r=>r.outline.color='violet',r=>r.outlinePlacement.area.x+=1,r=>r.sourceActorKey='characters:other']){const changed=clone(r);change(changed);assert.notEqual(castInterruptionSignature(changed),signature);}
});
test('original lighting is recorded once and cleanup is unavailable until actual expiry or original concentration loss',async()=>{
 const f=await ready(),r=saved(f),original=spellFollowUpSignature(r.followUps),first=decideSpellFollowUp(r,{...decision,...context(f)}).record;
 assert(validSpellFollowUpCapture(first));assert(hasUnresolvedSpellFollowUps(first));assert.throws(()=>decideSpellFollowUp(first,{...decision,...context(f),taskId:'outline-light-cleanup',commandId:'cleanup'}),/Wait until/);
 const done=decideSpellFollowUp(first,{...decision,taskId:'outline-light-cleanup',commandId:'cleanup',summary:'Removed only the blue object and creature lights; existing torch retained.',worldTime:160,atMillis:2000,concentration:context(f).concentration}).record;
 assert.equal(hasUnresolvedSpellFollowUps(done),false);assert.equal(spellFollowUpSignature(done.followUps),original);assert.equal(done.followUpDecisions['outline-light-cleanup'].endReason,'duration');
 assert.equal(spellFollowUpPhase(first,{worldTime:110,concentration:null}).ended,true);assert.equal(spellFollowUpPhase(first,{worldTime:110,concentration:{...context(f).concentration,startedAtMillis:1}}).reason,'concentration');
 const skewed=decideSpellFollowUp(first,{...decision,taskId:'outline-light-cleanup',commandId:'other-dm-cleanup',byUid:'other-dm',worldTime:160,atMillis:500,concentration:null}).record;assert(validSpellFollowUpCapture(skewed),'Authoritative campaign time governs cleanup even when DM device clocks differ.');
});
test('late historical recording requires actual context and cannot orphan cleanup or invent an active light',async()=>{
 const f=await ready(),r=saved(f),late={...decision,worldTime:170,concentration:null};
 assert.throws(()=>decideSpellFollowUp(r,late),/historical facts/);assert.throws(()=>decideSpellFollowUp(r,{...late,taskId:'outline-light-cleanup',contextReview:'Reviewed the actual objects.'}),/Record the original/);
 const first=decideSpellFollowUp(r,{...late,contextReview:'The spell expired before its result record was opened. The blue sources had been applied and have now been restored.'}).record;
 assert.equal(first.followUpDecisions['outline-objects-light'].spellPhase,'ended');assert(hasUnresolvedSpellFollowUps(first));
 const done=decideSpellFollowUp(first,{...late,taskId:'outline-light-cleanup',commandId:'cleanup',atMillis:2000,summary:'Original lighting restored; no remaining changes.'}).record;assert(validSpellFollowUpCapture(done));assert(!hasUnresolvedSpellFollowUps(done));
});
test('persistence uses the fresh room clock and caster concentration; replay does not alter resources or HP',async()=>{
 const f=await ready(),r=saved(f),record=extra=>recordSpellFollowUp({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:r.id,expectedFollowUps:r.followUps,...decision,...extra});
 await record();const paid=f.read('characters','caster').magic.slotUsage.normal[1],hp=f.read('characters','enemy').combat.currentHp;
 const before=clone([...f.store]);await assert.rejects(record({taskId:'outline-light-cleanup',commandId:'cleanup',worldTime:999,concentration:null}),/Wait until/);assert.deepEqual([...f.store],before);
 f.read('characters','caster').combat.concentration=null;await record({taskId:'outline-light-cleanup',commandId:'cleanup',summary:'Restored prior lighting after concentration ended.'});assert.equal(saved(f).followUpDecisions['outline-light-cleanup'].endReason,'concentration');
 assert.equal((await record()).changed,false);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],paid);assert.equal(f.read('characters','enemy').combat.currentHp,hp);assert.equal(f.read().spellFollowUpRevision,2);
 await assert.rejects(record({userUid:'owner',commandId:'player'}),/Only the current room DM/);
});
test('all-object casts omit creature saves but retain both original area tasks and fresh paid time',async()=>{
 const f=outlineMemory({phased:true}),object={id:'chest',type:'object',x:30,y:10,elevation:0,sceneId:f.caster.sceneId,floorId:f.caster.floorId},r=f.create({tokens:[f.caster,object],target:{affectedTokens:[object],geometry:f.geometry,outlineColor:'violet'}});
 assert.deepEqual(r.targets,[]);assert(isSpellOutcomeRequest(r));f.read().worldTime=120;await f.pay(r);assert.equal(saved(f).followUps.capturedAtWorldTime,120);assert.equal(saved(f).castingContext.worldTime,120);await f.apply({decisions:{}});assert.equal(f.effects().length,0);assert(hasUnresolvedSpellFollowUps(saved(f)));assert.equal(saved(f).outline.color,'violet');
});
