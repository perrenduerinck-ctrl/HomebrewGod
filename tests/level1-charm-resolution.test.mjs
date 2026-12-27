import test from 'node:test';
import assert from 'node:assert/strict';
import {levelOneCharmMemory} from './fixtures/level1-charms.mjs';
import {collectConditionSources,reviewCharmedHarm} from '../effects/conditionSourceRules.js';
import {getEffectExpirationReason} from '../effects/effectDuration.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
const state=f=>f.read('characters','caster').combat;
for(const id of ['charm-person','animal-friendship'])test(id+' reviewed failed Wisdom save applies one actual source-bound condition without damage or repayment',async()=>{
 const f=levelOneCharmMemory(id);await f.pay();const saved=await f.roll();assert.equal(saved.roll.outcome,'failed-save');assert.equal(saved.roll.mode,id==='charm-person'?'advantage':'normal');assert.equal(saved.roll.charmReview.eligible,true);assert.equal((await f.roll()).alreadyRolled,true);await f.apply();const effects=f.effects();assert.equal(effects.length,1);const effect=effects[0];assert.equal(effect.definitionId,'charmed');assert.equal(effect.sourceId,f.caster.id);assert.equal(effect.spell.sourceActorKey,'characters:caster');assert.equal(effect.spell.targetActorKey,'characters:enemy');assert.equal(effect.spell.charm.version,1);assert.equal(effect.spell.charm.profile.durationSeconds,id==='charm-person'?3600:86400);assert.equal(effect.duration.expiresAtWorldTime,id==='charm-person'?3700:86500);assert.equal(effect.spell.endsOnDamage,false);assert.equal(f.read('characters','enemy').combat.currentHp,10);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);assert.equal((await f.apply()).alreadyApplied,true);assert.equal(f.effects().length,1);assert.equal(f.read().savingThrowEvents.length,1);assert.equal(f.read().savingThrowEvents[0].status,'applied');
 const sources=collectConditionSources({actor:f.read('characters','enemy'),token:f.target,effects});assert.equal(reviewCharmedHarm({conditions:sources,target:f.caster,tokens:[f.caster,f.target]}).blocked,true);
});
for(const id of ['charm-person','animal-friendship'])test(id+' actual successful save retains its protected outcome and applies no condition',async()=>{
 const f=levelOneCharmMemory(id);await f.pay();await f.roll({random:()=>.99});await f.apply({decisions:{$spell:{acknowledgeLinkedTargets:true},[f.target.id]:{}}});assert.equal(f.effects().length,0);assert.equal(state(f).spellOutcomes[0].results[0].results[0].outcome,'saved');assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);
});
test('the real fighting save uses advantage; explicit mode overrides require a retained DM reason',async()=>{
 const f=levelOneCharmMemory();await f.pay();let n=0;const saved=await f.roll({random:()=>n++===0?0:.99});assert.equal(saved.roll.mode,'advantage');assert.equal(saved.roll.natural,20);assert.equal(saved.roll.outcome,'saved');const g=levelOneCharmMemory();await g.pay();await assert.rejects(g.roll({options:{...g.choice(),acknowledgeLinkedTargets:true,bonus:0,rollMode:'normal'}}),/override reason/);assert.equal(g.read().savingThrowEvents,undefined);const override=await g.roll({options:{...g.choice(),acknowledgeLinkedTargets:true,bonus:0,rollMode:'normal',charmSaveModeOverride:true,charmSaveOverrideReason:'The DM records an actual campaign rule correction for this original save.'}});assert.equal(override.roll.mode,'normal');assert(override.roll.notes.some(note=>note.includes('campaign rule correction')));
});
test('external charm saves must acknowledge their original rules and create the same protected review/effect',async()=>{
 const f=levelOneCharmMemory();await f.pay();await assert.rejects(f.apply({decisions:f.decisions({outcome:'failed-save'})}),/external charm save/);assert.equal(f.effects().length,0);assert.equal(f.read().savingThrowEvents,undefined);await f.apply({decisions:f.decisions({outcome:'failed-save',acknowledgeCharmSave:true})});assert.equal(f.effects().length,1);const saved=state(f).spellOutcomes[0].saveRolls[f.target.id];assert.equal(saved.mode,'external');assert.equal(saved.charmReview.saveAdvantage,true);assert.equal(f.read().savingThrowEvents[0].roll.charmReview.note,f.choice().charmReviewNote);
});
test('known creature/Intelligence/sensory exclusions apply no charm and consume no saving throw bonus',async()=>{
 for(const patch of [{creatureType:'undead'},{creatureType:'beast',abilities:{scores:{int:4}}}]){const f=levelOneCharmMemory('animal-friendship');Object.assign(f.read('characters','enemy'),patch);await f.pay();await assert.rejects(f.roll(),/no effect/);await f.apply({decisions:f.decisions({outcome:'failed-save',acknowledgeCharmSave:true})});assert.equal(f.effects().length,0);assert.equal(f.read().savingThrowEvents,undefined);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);}
 const g=levelOneCharmMemory('animal-friendship');g.read('characters','enemy').combat.conditions=['deafened'];await g.pay();const chosen=g.choice();delete chosen.charmFacts.hearing;await g.apply({decisions:{$spell:{acknowledgeLinkedTargets:true},[g.target.id]:{...chosen,outcome:'failed-save'}}});assert.equal(g.effects().length,0);assert.equal(g.read().savingThrowEvents,undefined);
});
test('a recorded charm save cannot be rewritten by changing its fighting facts or selected outcome',async()=>{
 const f=levelOneCharmMemory();await f.pay();await f.roll();const changed=f.choice();changed.charmFacts.fighting={value:false,reason:'Attempt to change the original fight after seeing the dice.'};await assert.rejects(f.apply({decisions:{$spell:{acknowledgeLinkedTargets:true},[f.target.id]:changed}}),/original charm facts changed/);await assert.rejects(f.apply({decisions:f.decisions({outcome:'saved'})}),/protected charm saving throw/);assert.equal(f.effects().length,0);assert.equal(state(f).spellOutcomes[0].status,'pending');await f.apply();assert.equal(f.effects().length,1);
});
test('protected save receipts reject a forged charm review even on an otherwise writable source actor',async()=>{
 const f=levelOneCharmMemory();await f.pay();await f.roll();state(f).spellOutcomes[0].saveRolls[f.target.id].charmReview.facts.fighting.value=false;await assert.rejects(f.apply(),/saved saving throw or spell declaration changed/);assert.equal(f.effects().length,0);
});
test('a late initial result cannot create an already-expired charm; dismissal retains its original payment',async()=>{
 const f=levelOneCharmMemory();await f.pay();f.read().worldTime=3700;await assert.rejects(f.roll(),/duration ended/);await assert.rejects(f.apply(),/duration ended/);assert.equal(f.effects().length,0);await f.apply({dismiss:true});assert.equal(state(f).spellOutcomes[0].status,'dismissed');assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);
});
test('condition immunity prevents application while keeping the failed save and original full duration',async()=>{
 const f=levelOneCharmMemory();await f.pay();await f.roll();await f.apply({decisions:f.decisions({conditionStatus:'immune'})});assert.equal(f.effects().length,0);assert.equal(state(f).spellOutcomes[0].saveRolls[f.target.id].outcome,'failed-save');assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);
});
test('known charm metadata survives normalized serialization and unfamiliar versions remain marked for review',async()=>{
 const f=levelOneCharmMemory();await f.pay();await f.roll();await f.apply();const effect=f.effects()[0];assert.equal(getEffectExpirationReason(effect,{worldTime:3699}),'');assert.equal(getEffectExpirationReason(effect,{worldTime:3700}),'world-time-expired');const unknown=normalizeEffectInstance({...effect,spell:{...effect.spell,charm:{...effect.spell.charm,version:99}}});assert.equal(unknown.spell.charmNeedsReview,true);assert.equal(unknown.spell.charm,null);
});
