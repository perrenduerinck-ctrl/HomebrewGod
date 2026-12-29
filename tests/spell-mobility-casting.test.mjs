import test from 'node:test';
import assert from 'node:assert/strict';
import {mobilityMemory} from './fixtures/mobility-spells.mjs';
import {isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {getSpellOutcomeSupport} from '../spells/spellOutcomes.js';
import {getLegacyJumpProfile,buildCombatActionBarModel} from '../combat/actionBarModel.js';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';
import {getEffectExpirationReason} from '../effects/effectDuration.js';

test('one selected slot and action create a target-bound minute of tripled jump distance, without HP or speed',async()=>{
 for(const slotLevel of [1,2]){const f=mobilityMemory({slotLevel}),request=f.create();assert(getSpellOutcomeSupport(f.spell).supported);assert(isSpellOutcomeRequest(request));assert.equal(request.schemaVersion,4);assert(request.capabilities.includes('mobility-v1'));assert.deepEqual(request.damage,[]);assert.deepEqual(request.healing,[]);await f.pay(request);await f.apply();const target=f.read('characters','enemy'),effect=f.effects()[0],profile=getLegacyJumpProfile(target,{effects:f.effects(),token:f.target,worldTime:100});assert.equal(effect.type,'buff');assert.equal(effect.spell.mobility.profile.multiplier,3);assert.equal(effect.duration.expiresAtWorldTime,160);assert.equal(effect.spell.targetActorKey,'characters:enemy');assert.equal(profile.runningLong,33);assert.equal(profile.standingLong,16.5);assert.equal(profile.runningHigh,9);assert.equal(profile.standingHigh,4.5);assert.equal(target.combat.currentHp,30);assert.equal(target.combat.speed,undefined);assert.equal(f.read('characters','caster').magic.slotUsage.normal[slotLevel],1);assert.equal(f.read('combatTurns','caster-token').actionsRemaining,0);assert.equal(f.read('combatTurns','caster-token').reactionAvailable,true);}
});

test('the combat hotbar model reads the same active jump profile and returns to base after expiry',async()=>{
 const f=mobilityMemory();await f.pay();await f.apply();const actor=f.read('characters','enemy'),args={actor,token:f.target,actorKind:'character',effects:f.effects()},model=buildCombatActionBarModel({...args,context:{worldTime:159.9}});assert.equal(model.jump.runningLong,33);assert.equal(buildCombatActionBarModel({...args,context:{worldTime:160}}).jump.runningLong,11);assert.equal(buildCombatActionBarModel({...args,context:{}}).jump.needsReview,true);assert(getEffectExpirationReason(f.effects()[0],{worldTime:160}));
});

test('a public monster hotbar displays the actual body-bound benefit without borrowing another body',async()=>{
 const f=mobilityMemory();await f.pay();await f.apply();const effect=structuredClone(f.effects()[0]);effect.spell={...effect.spell,targetActorKey:'monsters:enemy'};const token={...f.target,linkedCharacterId:undefined,linkedMonsterId:'enemy'},actor=f.read('characters','enemy'),args={actor,token,actorKind:'monster',effects:[effect],context:{worldTime:100}};assert.equal(buildCombatActionBarModel(args).jump.standingLong,16.5);assert.equal(buildCombatActionBarModel({...args,token:{...token,id:'another-body'}}).jump.standingLong,5.5);assert.equal(buildCombatActionBarModel({...args,context:{worldTime:160}}).jump.standingLong,5.5);
});

test('unconfirmed contact and changed public bodies preserve the paid pending cast without applying an effect',async()=>{
 for(const kind of ['touch','private','form']){const f=mobilityMemory();await f.pay();if(kind==='private')f.target.visibility='dm';if(kind==='form')f.target.spellForm={id:'new-form',originalActorKind:'characters',originalActorId:'enemy'};await assert.rejects(f.apply(kind==='touch'?{decisions:{}}:{}),/touch|public|private|transformation/);assert.equal(f.effects().length,0);assert.equal(f.read('characters','caster').combat.spellOutcomes[0].status,'pending');assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);}
});

test('expired application retains paid history without adding a new minute, and unknown time rejects',async()=>{
 const f=mobilityMemory();await f.pay();f.read().worldTime=160;await f.apply();assert.equal(f.effects().length,0);assert.equal(f.read('characters','caster').combat.spellOutcomes[0].status,'applied');assert.match(f.read('characters','caster').combat.spellOutcomes[0].results[0].notes,/expired/);
 const g=mobilityMemory();await g.pay();delete g.read().worldTime;await assert.rejects(g.apply(),/campaign time/);assert.equal(g.effects().length,0);
});

test('old readers cannot resolve the new capability and changed profiles reject before payment',async()=>{
 const f=mobilityMemory(),request=f.create(),old=structuredClone(request);old.schemaVersion=1;delete old.capabilities;assert.equal(isSpellOutcomeRequest(old),false);request.mobility.profile.multiplier=4;await assert.rejects(f.pay(request),/movement spell|resource changed/);assert.equal(f.read('characters','caster').magic.slotUsage?.normal?.[1]||0,0);assert.equal(f.effects().length,0);
});

test('removing the movement effect restores ordinary distances and retains unrelated target data',async()=>{
 const f=mobilityMemory();await f.pay();await f.apply();const effect=f.effects()[0];f.read('characters','enemy').combat.futureField='preserve';await f.deps.runTransaction(f.deps.db,async tx=>{const prepared=await prepareConditionMutation(tx,{...f.deps,record:effect,remove:true});prepared.write();tx.delete('rooms/PROJECTILES/effects/'+effect.id);});assert.equal(f.effects().length,0);assert.equal(f.read('characters','enemy').combat.futureField,'preserve');assert.equal(getLegacyJumpProfile(f.read('characters','enemy'),{effects:f.effects(),token:f.target,worldTime:110}).runningLong,11);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);
});
