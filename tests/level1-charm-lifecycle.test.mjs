import test from 'node:test';
import assert from 'node:assert/strict';
import {levelOneCharmMemory} from './fixtures/level1-charms.mjs';
import {readCharmEvents} from '../spells/spellCharmEvents.js';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';
import {applyGameplayAction} from '../characterSheet/gameplayState.js';
import {resolveConditionDamageEvent} from '../effects/conditionDamagePersistence.js';
const cast=async(id='charm-person')=>{const f=levelOneCharmMemory(id);await f.pay();await f.roll();await f.apply();return f;};
const endChoice=(cause='companion-harm',awarenessRecorded=true)=>({operation:'end',commandId:'charm-end',check:undefined,ending:{cause,awarenessRecorded,note:'The DM reviewed the actual original charm ending and informed this recipient as required; no attitude or choices are invented.'}});
test('actual charm results retain a protected original source, profile, recipient, save review and duration',async()=>{
 const f=await cast(),row=readCharmEvents(f.read())[0];assert.equal(row.status,'active');assert.equal(row.profile.creatureType,'humanoid');assert.equal(row.effectId,f.effects()[0].id);assert.equal(row.requestId,'level1-cast');assert.equal(row.sourceActorKey,'characters:caster');assert.equal(row.targetActorKey,'characters:enemy');assert.equal(row.review.saveAdvantage,true);assert.equal(row.expiresAtWorldTime,3700);assert.equal(row.ending,null);assert.deepEqual(row.checks,[]);assert.equal((await f.apply()).alreadyApplied,true);assert.equal(f.read().spellCharmEvents.length,1);
});
test('actual charmer Charisma checks retain advantage and replay once even after recent cast history is pruned',async()=>{
 const f=await cast();f.read('characters','caster').combat.spellOutcomes=[];let draw=0;const result=await f.command({random:()=>draw++===0?0:.99});assert.equal(result.roll.mode,'advantage');assert.equal(result.roll.total,23);assert.equal(result.roll.outcome,'success');assert.equal((await f.command()).alreadyApplied,true);assert.equal(readCharmEvents(f.read())[0].checks.length,1);assert.equal(f.effects().length,1);assert.equal(f.read('characters','enemy').attitude,undefined);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);assert.equal(f.read('characters','enemy').combat.currentHp,10);
});
test('a different charmer identity cannot use the benefit; a public token alias of the actual character can',async()=>{
 const f=await cast();await assert.rejects(f.command({sourceActorId:'ally'}),/original charm source/);f.store.set('rooms/PROJECTILES/tokens/caster-alias',{...f.read('tokens','caster-token'),id:'caster-alias'});await f.command({sourceTokenId:'caster-alias'});assert.equal(readCharmEvents(f.read())[0].checks.length,1);assert.equal(f.effects().length,1);
});
test('Charm Person harmful-action ending requires awareness and removes only its original condition, preserving concentration',async()=>{
 const f=await cast(),caster=f.read('characters','caster');caster.combat.concentration={spellId:'bless',startedAtMillis:999};await assert.rejects(f.command(endChoice('companion-harm',false)),/awareness/);assert.equal(f.effects().length,1);await f.command(endChoice());const row=readCharmEvents(f.read())[0];assert.equal(row.status,'ended');assert.equal(row.ending.awarenessRecorded,true);assert.equal(row.ending.cause,'companion-harm');assert.equal(f.effects().length,0);assert.equal(caster.combat.concentration.spellId,'bless');assert.deepEqual(f.read('characters','enemy').combat.effectConditions,{});assert.deepEqual(f.read('tokens','target-token').effectConditions,{});assert.equal((await f.command(endChoice())).alreadyApplied,true);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);
});
test('Animal Friendship ends on the recorded original caster/companion harm without inventing Charm Person awareness',async()=>{
 const f=await cast('animal-friendship');await f.command(endChoice('caster-harm',false));const row=readCharmEvents(f.read())[0];assert.equal(row.status,'ended');assert.equal(row.ending.awarenessRecorded,false);assert.equal(row.expiresAtWorldTime,86500);assert.equal(f.effects().length,0);assert.equal(f.read('characters','enemy').attitude,undefined);
});
test('natural expiry stops the social benefit and retains an awareness decision after actual condition cleanup',async()=>{
 const f=await cast();await assert.rejects(f.command(endChoice('duration')),/duration has not ended/);f.read().worldTime=3700;await assert.rejects(f.command(),/effect ended/);const record=f.effects()[0];await f.deps.runTransaction(f.deps.db,async tx=>{const prepared=await prepareConditionMutation(tx,{...f.deps,record,remove:true,automaticReason:'world-time-expired'});tx.delete('rooms/PROJECTILES/effects/'+record.id);prepared.write();});assert.equal(f.effects().length,0);assert.equal(readCharmEvents(f.read())[0].status,'active');await f.command(endChoice('duration'));assert.equal(readCharmEvents(f.read())[0].ending.awarenessRecorded,true);assert.equal(readCharmEvents(f.read())[0].status,'ended');
});
test('ordinary damage does not invent caster/companion harm or automatically end the charm',async()=>{
 const f=await cast(),target=f.read('characters','enemy');applyGameplayAction(target,{type:'damage',amount:3});const event=target.combat.conditionDamageEvents.at(-1);await resolveConditionDamageEvent({...f.deps,sourceKind:'characters',sourceActorId:'enemy',eventId:event.id,approveRecordedDamage:true,expectedEvent:event});assert.equal(f.effects().length,1);assert.equal(readCharmEvents(f.read())[0].status,'active');assert.equal(readCharmEvents(f.read())[0].ending,null);
});
test('private or transformed current creatures cannot use the public social-check workflow',async()=>{
 for(const change of [f=>f.read('characters','enemy').visibility='dm',f=>f.read('characters','caster').visibility='dm',f=>f.read('tokens','target-token').spellForm={originalActorKind:'characters',originalActorId:'enemy'}]){const f=await cast();change(f);await assert.rejects(f.command(),/public|original bod/);assert.equal(readCharmEvents(f.read())[0].checks.length,0);}
});
test('changed scope or a forged DM identity cannot approve a charm social check or ending',async()=>{
 const f=await cast();await assert.rejects(f.command({userUid:'owner'}),/current room DM/);await assert.rejects(f.command({...endChoice(),getCurrentScope:()=>({roomCode:'OTHER',userUid:'dm'})}),/room or account changed/);assert.equal(f.effects().length,1);assert.equal(readCharmEvents(f.read())[0].status,'active');
});
test('ending an old ledger record cannot remove a newer condition reusing its effect ID',async()=>{
 const f=await cast(),record=f.effects()[0],raw=f.store.get('rooms/PROJECTILES/effects/'+record.id);(raw.spell||raw.timing.spell).castId='newer-cast';await assert.rejects(f.command(endChoice()),/different spell/);await f.command(endChoice('dm-correction'));assert.equal(f.effects().length,1);assert.equal(f.effects()[0].spell.castId,'newer-cast');assert.equal(readCharmEvents(f.read())[0].status,'ended');
});
test('unknown saved charm metadata requires DM correction and malformed ledger records never crash or erase effects',async()=>{
 const f=await cast(),record=f.effects()[0],raw=f.store.get('rooms/PROJECTILES/effects/'+record.id);(raw.spell||raw.timing.spell).charm.version=99;await assert.rejects(f.command(),/needs DM review/);await assert.rejects(f.command(endChoice()),/version or profile needs explicit DM correction/);await f.command(endChoice('dm-correction'));assert.equal(f.effects().length,0);const g=await cast(),originalEventId=g.read().spellCharmEvents[0].id;g.read().spellCharmEvents=[null];assert.throws(()=>readCharmEvents(g.read()),/charm history needs DM review/);await assert.rejects(g.command({eventId:originalEventId}),/charm history needs DM review/);assert.equal(g.effects().length,1);
});
test('skipped targets retain a protected no-effect decision without requiring invented sensory facts',async()=>{
 const f=levelOneCharmMemory();await f.pay();await f.apply({decisions:{$spell:{acknowledgeLinkedTargets:true},[f.target.id]:{outcome:'skip'}}});const row=readCharmEvents(f.read())[0];assert.equal(row.status,'not-applied');assert.equal(row.initialOutcome,'skip');assert.equal(row.review,null);assert.equal(f.effects().length,0);assert.equal(f.read().savingThrowEvents,undefined);
});

test('known but changed charm profiles cannot borrow a protected social benefit or ordinary ending',async()=>{
 const f=await cast(),record=f.effects()[0],raw=f.store.get('rooms/PROJECTILES/effects/'+record.id);const {LEVEL_ONE_CHARM_PROFILES}=await import('../data/levelOneCharmProfiles.js');(raw.spell||raw.timing.spell).charm.profile=structuredClone(LEVEL_ONE_CHARM_PROFILES['animal-friendship']);await assert.rejects(f.command(),/needs DM review/);await assert.rejects(f.command(endChoice()),/profile needs explicit DM correction/);await f.command(endChoice('dm-correction'));assert.equal(f.effects().length,0);assert.equal(readCharmEvents(f.read())[0].status,'ended');
});
