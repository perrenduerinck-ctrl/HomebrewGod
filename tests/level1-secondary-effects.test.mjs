import test from 'node:test';
import assert from 'node:assert/strict';
import {levelOneSecondaryMemory} from './fixtures/level1-secondary-effects.mjs';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
for(const id of ['burning-hands','thunderwave'])for(const level of [1,2])test(id+' level '+level+' resolves actual save damage before its retained environmental rule',async()=>{
 const f=levelOneSecondaryMemory(id,{slotLevel:level});assert.deepEqual(getSpellBehavior(f.spell).errors,[]);await f.pay();await assert.rejects(f.follow(),/original spell/);await f.apply();const saved=f.read('characters','caster').combat.spellOutcomes[0],expected=id==='burning-hands'?(level+2)*4:(level+1)*5;assert.equal(f.read('characters','enemy').combat.currentHp,52-expected);assert.equal(f.read('characters','enemy').combat.temporaryHp,0);assert.equal(f.read('characters','caster').magic.slotUsage.normal[level],1);assert.equal(f.read('combatTurns','caster-token').actionsRemaining,0);assert.equal(f.read('tokens','target-token').x,id==='thunderwave'?30:20);assert.equal(saved.followUps.area.shape,id==='burning-hands'?'cone':'oriented-box');assert.equal(saved.followUps.area.lengthFeet,15);
 const before=f.read('characters','enemy').combat.currentHp;await f.follow();assert.equal((await f.follow()).changed,false);assert.equal(f.read('characters','enemy').combat.currentHp,before);assert.equal(f.read('characters','caster').combat.spellOutcomes[0].followUpDecisions[id==='burning-hands'?'flammable-objects':'objects-and-boom'].summary.includes('actual object/map/session changes'),true);assert.equal(f.read().spellFollowUpRevision,1);
});
for(const id of ['burning-hands','thunderwave'])test(id+' successful save halves damage and does not push, but retains independent environmental obligations',async()=>{
 const f=levelOneSecondaryMemory(id);await f.pay();await f.apply({decisions:{'target-token':{outcome:'saved'}}});const damage=Math.floor((id==='burning-hands'?12:10)/2);assert.equal(f.read('characters','enemy').combat.currentHp,52-damage);assert.equal(f.read('tokens','target-token').x,20);await f.follow({outcome:'not-applicable',summary:'The DM reviewed the actual area and recorded why no object change applied, plus the actual audible boom when applicable.'});assert.equal(f.read().spellFollowUpRevision,1);
});
test('damage cancellation never opens an environmental task or refunds the paid spell',async()=>{
 const f=levelOneSecondaryMemory();await f.pay();await f.apply({dismiss:true});await assert.rejects(f.follow(),/original spell/);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);assert.equal(f.read('characters','enemy').combat.currentHp,50);
});
test('empty environmental casts keep their actual original shape, source and paid resource',async()=>{
 for(const id of ['burning-hands','thunderwave']){const f=levelOneSecondaryMemory(id);await f.pay(f.create({target:{affectedTokens:[],geometry:f.geometry}}));await f.apply({decisions:{}});await f.follow();assert.equal(f.read('characters','enemy').combat.currentHp,50);assert.equal(f.read('characters','caster').combat.spellOutcomes[0].targets.length,0);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);}
});
