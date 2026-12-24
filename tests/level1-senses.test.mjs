import {applyLongCastingCommand} from '../combat/longCasting.js';
import {getCharacterSpellSlotOptions} from '../combat/characterCombatCommands.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {levelOneSenseMemory} from './fixtures/level1-senses.mjs';
import {recordGuidedSpellDecision} from '../spells/guidedSpellPersistence.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
const state=f=>f.read('characters','caster').combat;
for(const spellId of ['detect-magic','detect-evil-and-good','detect-poison-and-disease'])test(spellId+' pays once, records actual DM observations, preserves privacy and expires with original concentration',async()=>{
 const f=levelOneSenseMemory(spellId);assert.deepEqual(getSpellBehavior(f.spell).errors,[]);await f.pay();await f.activate();assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);assert.equal(state(f).concentration.spellId,spellId);assert.equal(state(f).spellOutcomes[0].guided.status,'active');
 await f.observe();assert.equal((await f.observe()).alreadyRecorded,true);assert.equal(f.read().controlledCantripEvents.length,1);assert.equal(f.read().controlledCantripEvents[0].cost,'free');assert.equal(f.read('combatTurns','caster-token').actionsRemaining,0);assert.equal(f.read('characters','enemy').combat.currentHp,10);
 f.read().worldTime=700;await assert.rejects(f.observe({commandId:'too-late'}),/ended/);await recordGuidedSpellDecision({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'sense-cast',sync:true});assert.equal(state(f).spellOutcomes[0].guided.status,'expired');assert.equal(state(f).concentration,null);assert.equal(f.read().controlledCantripEvents.length,1);
});
test('Detect Magic presence is free but visible aura inspection spends one actual action and rejects a second',async()=>{
 const f=levelOneSenseMemory();await f.pay();await f.activate();await f.observe();await assert.rejects(f.observe({commandId:'aura',operation:'aura'}),/Action remains/);f.nextTurn('target-token');f.nextTurn('caster-token');await f.observe({commandId:'aura',operation:'aura',summary:'The DM reviewed visibility, range and the actual aura/school; secret details were delivered privately.'});assert.equal(f.read('combatTurns','caster-token').actionsRemaining,0);assert.equal(f.read().controlledCantripEvents[1].cost,'action');await assert.rejects(f.observe({commandId:'another-aura',operation:'aura'}),/Action remains/);
});
test('senses follow the public caster after explicit map/context review without rewriting the original declaration',async()=>{
 const f=levelOneSenseMemory();await f.pay();await f.activate();f.read('tokens','caster-token').sceneId='next-scene';f.read().currentMap.id='next-map';await assert.rejects(f.observe(),/context review/);await f.observe({contextReview:'The DM verified this actual caster in the new scene and checked its current 30-foot surroundings.'});assert.equal(state(f).spellOutcomes[0].mapId,'map');assert(f.read().controlledCantripEvents[0].summary.includes('DM context review:'));assert.equal(f.read().controlledCantripEvents.length,1);
});
test('off-map narrative observations require a DM location review; private or relinked casters never gain shared controls',async()=>{
 const f=levelOneSenseMemory();await f.pay();await f.activate();f.store.delete('rooms/PROJECTILES/tokens/caster-token');await assert.rejects(f.observe(),/context review/);await f.observe({contextReview:'The public caster is off the battle map; the DM reviewed its actual location and reported a safe observation.'});assert.equal(f.read().controlledCantripEvents.length,1);await assert.rejects(f.observe({commandId:'offmap-action',operation:'aura',contextReview:'The caster is off-map.'}),/mapped current turn/);
 for(const patch of [{visibility:'dm'},{linkedCharacterId:'ally'}]){const g=levelOneSenseMemory();await g.pay();await g.activate();Object.assign(g.read('tokens','caster-token'),patch);await assert.rejects(g.observe({contextReview:'An input note cannot override private or changed identity.'}),/public caster/);assert.equal(g.read().controlledCantripEvents,undefined);}
});
test('a new concentration is preserved and invalid/oversized context never corrupts observation history',async()=>{
 const f=levelOneSenseMemory();await f.pay();await f.activate();await assert.rejects(f.observe({contextReview:'x'.repeat(501)}),/500/);await assert.rejects(f.observe({summary:'x'.repeat(2990),contextReview:'Reviewed context'}),/3000/);assert.equal(f.read().controlledCantripEvents,undefined);
 state(f).concentration={spellId:'bless',startedAtMillis:999};await assert.rejects(f.observe(),/ended/);await recordGuidedSpellDecision({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'sense-cast',sync:true});assert.equal(state(f).concentration.spellId,'bless');assert.equal(state(f).spellOutcomes[0].guided.status,'completed');
});
test('owner identity and forged effect modes cannot pay or approve a sense',async()=>{
 const f=levelOneSenseMemory(),changed=f.create();changed.guided.mode.mode.control.operations[0].cost='action';await assert.rejects(f.pay(changed),/named spell effect changed/);assert.equal(state(f).spellOutcomes.length,0);await f.pay();await f.activate();await assert.rejects(f.observe({userUid:'owner'}),/Only the current room DM/);assert.equal(f.read().controlledCantripEvents,undefined);
});

for(const id of ['detect-magic','detect-poison-and-disease'])test(id+' ritual finishes before its real ten-minute effect begins, survives reload and spends no slot',async()=>{
 const f=levelOneSenseMemory(id),actor=f.read('characters','caster'),ritual=getCharacterSpellSlotOptions(actor,f.spell).find(row=>row.kind==='ritual');assert(ritual);f.read().initiativeState={combatActive:false};const ctx=time=>({roomCode:f.deps.roomCode,room:{currentMap:{id:'map'},worldTime:time},token:f.caster,initiative:{combatActive:false}});
 const started=applyLongCastingCommand(actor,{type:'start',mode:'elapsed',attemptId:'sense-ritual',spell:f.spell,selection:ritual},ctx(100));assert.equal(started.combat.longCasting.requiredSeconds,606);assert.equal(started.magic.slotUsage,undefined);assert.throws(()=>applyLongCastingCommand(started,{type:'complete',attemptId:'sense-ritual'},ctx(705)),/finish.*casting time/i);
 const request=f.create({resourceSelection:ritual,castingContext:{worldTime:706,initiative:{combatActive:false}}}),reloaded=JSON.parse(JSON.stringify(started)),done=applyLongCastingCommand(reloaded,{type:'complete',attemptId:'sense-ritual',outcomeRequest:request},ctx(706));f.store.set('rooms/PROJECTILES/characters/caster',done);f.read().worldTime=706;assert.deepEqual(done.magic.slotUsage?.normal||{},{});assert.equal(done.combat.longCasting.status,'completed');assert.equal(done.combat.spellOutcomes[0].castingContext.worldTime,706);await f.activate();f.read().worldTime=1305;await f.observe();f.read().worldTime=1306;await assert.rejects(f.observe({commandId:'expired-ritual'}),/ended/);
});
