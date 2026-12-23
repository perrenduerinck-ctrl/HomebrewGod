import {isGuidedSpellCast} from '../spells/guidedSpellCasts.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {controlledCantripMemory} from './fixtures/controlled-cantrips.mjs';
import {controlledCantripHistory} from '../spells/controlledCantripPersistence.js';
import {recordGuidedSpellDecision} from '../spells/guidedSpellPersistence.js';

for(const id of ['mage-hand','light','dancing-lights'])test(id+' retains actual casting, control cost, readable history and explicit cleanup',async()=>{
 const f=controlledCantripMemory(id);await f.pay();await f.activate();const actor=f.read('characters','caster');assert.equal(actor.combat.spellOutcomes[0].guided.status,'active');assert.equal(f.read('combatTurns','caster-token').actionsRemaining,0);
 if(id==='mage-hand'){await assert.rejects(f.command(),/action/i);f.nextTurn('target-token');f.nextTurn('caster-token');}
 const saved=await f.command(),replay=await f.command();assert.equal(replay.alreadyRecorded,true);assert.equal(f.read().controlledCantripEvents.length,1);assert.equal(saved.receipt.cost,id==='mage-hand'?'action':id==='dancing-lights'?'bonus':'free');assert.equal(saved.receipt.summary.includes('adjacent table'),true);
 if(id!=='light')await assert.rejects(f.command({commandId:'second'}),/action|bonus/i);
 if(id!=='dancing-lights'){f.nextTurn('target-token');f.nextTurn('caster-token');}
 await f.command({commandId:'dismiss',operation:'dismiss',summary:'The DM removed the actual marker and restored the original light settings.'});assert.equal(f.read('characters','caster').combat.spellOutcomes[0].guided.status,'completed');assert.equal(f.read().controlledCantripEvents.length,2);if(id==='dancing-lights')assert.equal(f.read('characters','caster').combat.concentration,null);
 await assert.rejects(f.command({commandId:'late'}),/ended/);
});
test('control approval is bound to the actual DM, current caster, reviewed operations and scope',async()=>{
 const f=controlledCantripMemory();await f.pay();await f.activate();f.nextTurn('target-token');f.nextTurn('caster-token');
 for(const patch of [{userUid:'owner'},{reviewedRules:false},{operation:'attack'},{getCurrentScope:()=>({roomCode:'OTHER',userUid:'dm'})}])await assert.rejects(f.command(patch));
 f.read('tokens','caster-token').visibility='dm';await assert.rejects(f.command(),/caster or map/);assert.equal(f.read().controlledCantripEvents,undefined);
});
test('conditions, expired duration and replaced concentration cannot perform another paid control',async()=>{
 const f=controlledCantripMemory();await f.pay();await f.activate();f.nextTurn('target-token');f.nextTurn('caster-token');f.read('characters','caster').conditions=['incapacitated'];await assert.rejects(f.command(),/incapacitated/);delete f.read('characters','caster').conditions;f.read().worldTime+=60;await assert.rejects(f.command(),/ended/);
 const g=controlledCantripMemory('dancing-lights');await g.pay();await g.activate();g.read('characters','caster').combat.concentration={spellId:'other',startedAtMillis:999};await assert.rejects(g.command(),/ended/);
 await recordGuidedSpellDecision({...g.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'controlled-cast',sync:true});assert.equal(g.read('characters','caster').combat.spellOutcomes[0].guided.status,'completed');assert.equal(g.read('characters','caster').combat.concentration.spellId,'other');
});
test('bad or full control history fails safely without deleting old results',async()=>{
 assert.throws(()=>controlledCantripHistory({controlledCantripEvents:[null]}),/DM review/);
 const f=controlledCantripMemory('light');await f.pay();await f.activate();const first=await f.command();f.read().controlledCantripEvents=Array.from({length:128},(_,i)=>({...first.receipt,id:'retained-'+i}));await assert.rejects(f.command({commandId:'overflow'}),/archive/);assert.equal(f.read().controlledCantripEvents.length,128);
});

for(const id of ['mage-hand','light','dancing-lights'])test(id+' recast retains old history and replaces the old effect only at DM activation',async()=>{
 const f=controlledCantripMemory(id);await f.pay();await f.activate();f.nextTurn('target-token');f.nextTurn('caster-token');await f.pay(f.create({id:'second-cast'}));assert.equal(f.read('characters','caster').combat.spellOutcomes.find(row=>row.id==='controlled-cast').guided.status,'active');
 await recordGuidedSpellDecision({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'second-cast',commandId:'second-activation',outcome:'ongoing',summary:'The new light or hand replaces its previous cast; the DM restored the old marker.',reviewedRules:true});const rows=f.read('characters','caster').combat.spellOutcomes;assert.equal(rows.find(row=>row.id==='controlled-cast').guided.status,'completed');assert.equal(rows.find(row=>row.id==='second-cast').guided.status,'active');assert(rows.find(row=>row.id==='controlled-cast').guided.decisions.length>=2);
});

test('guided concentration and strict control profiles cannot disagree with their casting spell',()=>{
 const spell=getDefaultSpellById('dancing-lights'),invalid={...spell,concentration:false,targeting:{...spell.targeting,duration:{...spell.targeting.duration,concentration:false}}};assert(getSpellBehavior(invalid).errors.some(value=>value.includes('mode profile')));
 const f=controlledCantripMemory(),cast=f.create();cast.guided.mode.mode.control.operations[0].cost='slot';assert.equal(isGuidedSpellCast(cast),false);assert.equal(getSpellBehavior(f.spell).errors.length,0);
});
