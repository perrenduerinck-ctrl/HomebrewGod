import {getCharacterSpellSlotOptions} from '../combat/characterCombatCommands.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {temporaryHpRetaliationMemory,retaliationSpell} from './fixtures/temporary-hp-retaliation.mjs';
import {isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {validateSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {createCastResolution} from '../battleMap/castingSession.js';
import {captureTemporaryHpRetaliationHits,readTemporaryHpRetaliations,validTemporaryHpRetaliationRequest} from '../spells/spellTemporaryHpRetaliation.js';
import {setManualTemporaryHp} from '../spells/spellTemporaryHp.js';
import {endTemporaryHpEffect} from '../spells/spellTemporaryHpPersistence.js';
import {createGuidedSpellCast,isGuidedSpellCast} from '../spells/guidedSpellCasts.js';
const state=f=>f.read('characters','caster').combat;

test('retaliation preset pays one selected slot/action and creates only scaled spell-owned temporary HP',async()=>{
 for(const level of [1,2]){const f=temporaryHpRetaliationMemory({slotLevel:level}),request=f.create();assert.deepEqual(validateSpellBehavior(f.spell),[]);assert(isSpellOutcomeRequest(request));assert.equal(request.schemaVersion,4);assert.equal(request.temporaryHp,5*level);assert.deepEqual(request.damage,[]);assert.deepEqual(createCastResolution({spell:f.spell,slotLevel:level}).damage,[]);await f.pay(request);await f.apply();assert.equal(getCharacterSpellSlotOptions(f.read('characters','caster'),f.spell).find(row=>row.kind==='normal'&&row.level===level&&row.castingSourceId==='warlock').remaining,level===1?3:1);assert.equal(state(f).temporaryHp,5*level);assert.equal(f.effects()[0].spell.temporaryHpRetaliation.amount,5*level);assert.equal(f.read('combatTurns','caster-token').actionsRemaining,0);assert.equal(f.read('combatTurns','caster-token').reactionAvailable,true);assert.equal(f.read('characters','enemy').combat.currentHp,30);}
});

test('a final exhausting melee hit saves one retaliation before pool cleanup and a reload preserves it',async()=>{
 const f=temporaryHpRetaliationMemory();await f.pay();await f.apply();const effect=f.effects()[0];await f.hit(f.attack());assert.equal(state(f).temporaryHp,0);assert.equal(state(f).currentHp,28);let rows=readTemporaryHpRetaliations(f.read());assert.equal(rows.length,1);assert.equal(rows[0].remainingBeforeHit,5);assert.equal(rows[0].capture.amount,5);assert.equal(rows[0].status,'pending');assert(isSpellOutcomeRequest(rows[0].request));
 await endTemporaryHpEffect({...f.deps,effectId:effect.id});assert.equal(f.effects().length,0);for(const [key,value] of f.store)f.store.set(key,JSON.parse(JSON.stringify(value)));
 const result=await f.apply({requestId:rows[0].request.id});assert.equal(result.alreadyApplied,false);assert.equal(f.read('characters','enemy').combat.currentHp,27,'two existing temp HP absorb part of the cold retaliation');assert.equal(readTemporaryHpRetaliations(f.read())[0].status,'applied');assert.equal((await f.apply({requestId:rows[0].request.id})).alreadyApplied,true);assert.equal(f.read('characters','enemy').combat.currentHp,27);assert.equal(getCharacterSpellSlotOptions(f.read('characters','caster'),f.spell).find(row=>row.kind==='normal'&&row.level===1&&row.castingSourceId==='warlock').remaining,3);
});

test('retaliation checks each hit before damage, including zero damage, and stops after exhaustion',async()=>{
 const f=temporaryHpRetaliationMemory();await f.pay();await f.apply();await f.hit(f.attack({damage:'3',units:3}));assert.equal(state(f).currentHp,26);const rows=readTemporaryHpRetaliations(f.read());assert.equal(rows.length,2);assert.deepEqual(rows.map(row=>row.remainingBeforeHit),[5,2]);assert.deepEqual(rows.map(row=>row.hitUnitId),['hit-0','hit-1']);
 const g=temporaryHpRetaliationMemory();await g.pay();await g.apply();g.read('characters','caster').damageImmunities=['slashing'];await g.hit(g.attack());assert.equal(state(g).temporaryHp,5);assert.equal(readTemporaryHpRetaliations(g.read()).length,1);
});

test('ranged attacks, misses, replaced pools and expired pools never invent retaliation',async()=>{
 for(const variant of ['ranged','miss','manual','expired']){const f=temporaryHpRetaliationMemory();await f.pay();await f.apply();if(variant==='manual')setManualTemporaryHp(state(f),5);if(variant==='expired')f.read().worldTime=3700;const request=f.attack({type:variant==='ranged'?'ranged':'melee'});await f.hit(request,variant==='miss'?{[f.caster.id]:{outcome:'miss',attackReviewNote:'The actual melee attack missed.'}}:undefined);assert.equal(readTemporaryHpRetaliations(f.read()).length,0,variant);}
});

test('protected retaliation rejects altered amounts, targets, stripped markers and owner-made packets',async()=>{
 for(const mutate of [r=>r.damage[0].total++,r=>r.targets[0].characterId='caster',r=>{delete r.temporaryHpRetaliation;r.schemaVersion=1;delete r.capabilities;},r=>r.temporaryHpRetaliation.capture.amount++]){const f=temporaryHpRetaliationMemory();await f.pay();await f.apply();await f.hit(f.attack());const original=readTemporaryHpRetaliations(f.read())[0],request=state(f).spellOutcomes.find(row=>row.id===original.id);mutate(request);const before=JSON.stringify(f.read('characters','enemy'));await assert.rejects(f.apply({requestId:request.id}),/retaliation|manual resolution/);assert.equal(JSON.stringify(f.read('characters','enemy')),before);}
});

test('retaliation profiles reject mismatched scaling and current paid captures without weakening False Life',async()=>{
 const f=temporaryHpRetaliationMemory(),spell=retaliationSpell();for(const change of [s=>s.damage[0].atSlotLevel[2]=11,s=>s.healing=[{dice:'1d8'}],s=>s.healingDice='1d8',s=>s.behavior.params.temporaryHp.retaliation.damageType='fire',s=>s.targeting.attack={type:'melee'},s=>s.concentration=true]){const bad=structuredClone(spell);change(bad);assert(validateSpellBehavior(bad).length);}
 const request=f.create();request.temporaryHp+=1;request.temporaryHpRoll.total+=1;request.temporaryHpRoll.formula=String(request.temporaryHp);request.temporaryHpPool.retaliation.amount+=1;await assert.rejects(f.pay(request),/retaliation|resource changed/);assert.equal(f.read('characters','caster').magic.slots[1],4);
 const invalid={temporaryHpRetaliation:{version:99}};assert.equal(validTemporaryHpRetaliationRequest(invalid),false);
});

test('unknown time and malformed original binding fail without partially applying the hit',async()=>{
 for(const variant of ['clock','binding']){const f=temporaryHpRetaliationMemory();await f.pay();await f.apply();const attack=f.attack();if(variant==='clock')delete f.read().worldTime;else{const effect=f.effects()[0];f.read('effects',effect.id).timing.spell.targetActorKey='characters:enemy';}const before=structuredClone(state(f));await assert.rejects(f.hit(attack),/time|retaliation|pool/);assert.deepEqual(state(f),before);assert.equal(readTemporaryHpRetaliations(f.read()).length,0);}
});

test('every catalog upcast retains matching flat pool and retaliation amounts without immediate damage',()=>{
 const f=temporaryHpRetaliationMemory({catalog:true});for(let level=1;level<=9;level++){const request=f.create({slot:{...f.slot,level}}),preview=createCastResolution({spell:f.spell,slotLevel:level});assert(isSpellOutcomeRequest(request));assert.equal(request.temporaryHp,5*level);assert.equal(request.temporaryHpPool.retaliation.amount,5*level);assert.equal(preview.temporaryHpRetaliation.amount,String(5*level));assert.deepEqual(request.damage,[]);assert.deepEqual(preview.damage,[]);}
});

test('older paid guided Armor of Agathys keeps its saved workflow and cannot be silently recast as the new engine',async()=>{
 const f=temporaryHpRetaliationMemory({catalog:true}),manual={...f.spell,behavior:{version:1,presets:['manual'],params:{}}},request=createGuidedSpellCast({id:'old-guided-agathys',spell:manual,source:{kind:'characters',id:'caster'},sourceToken:f.caster,targets:[f.caster],requesterUid:'owner',castingStats:{sourceId:f.slot.castingSourceId,ability:f.slot.spellcastingAbility,modifier:f.slot.spellcastingModifier,attackBonus:f.slot.spellAttackBonus,saveDc:f.slot.spellSaveDc},resourceSelection:{kind:'normal',level:1,castingSourceId:f.slot.castingSourceId},declaration:{intent:'Retain the original paid temporary-HP and retaliation ruling.',targets:'The actual casting creature'},context:{roomCode:f.deps.roomCode},castingContext:{worldTime:f.read().worldTime}});await f.pay(request,manual);const saved=state(f).spellOutcomes.find(row=>row.id===request.id);assert(isGuidedSpellCast(saved));assert.equal(saved.temporaryHpPool,undefined);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);const fresh=temporaryHpRetaliationMemory({catalog:true});await assert.rejects(fresh.pay(request),/changed/);assert.equal(fresh.read('characters','caster').magic.slotUsage?.normal?.[1]||0,0);
});

test('a critical melee hit triggers flat cold once and dismissal retains the original hit without damage',async()=>{
 const f=temporaryHpRetaliationMemory();await f.pay();await f.apply();await f.hit(f.attack(),{[f.caster.id]:{outcome:'critical',attackReviewNote:'The actual melee attack was a critical hit.'}});const rows=readTemporaryHpRetaliations(f.read());assert.equal(rows.length,1);assert.equal(rows[0].request.damage[0].total,5);assert.equal(rows[0].request.damage[0].criticalBonus,0);await f.apply({requestId:rows[0].request.id,dismiss:true});assert.equal(readTemporaryHpRetaliations(f.read())[0].status,'dismissed');assert.equal(f.read('characters','enemy').combat.currentHp,30);
});
