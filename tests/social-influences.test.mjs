import test from 'node:test';
import assert from 'node:assert/strict';
import {socialInfluenceMemory} from './fixtures/social-influences.mjs';
import {isGuidedSpellCast} from '../spells/guidedSpellCasts.js';
import {validSocialEvent,readSocialEvents} from '../spells/socialInfluenceEvents.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';

test('Friends requires one nonhostile public creature, retains selected class statistics and rejects unreviewed targets before payment',async()=>{
 const f=socialInfluenceMemory(),request=f.create();assert(isGuidedSpellCast(request));assert.equal(request.guided.schemaVersion,5);assert.equal(request.guided.castingStats.ability,'cha');assert.equal(request.targets.length,1);
 assert.throws(()=>f.create({targets:[]}),/exactly one/);assert.throws(()=>f.create({declaration:{intent:'Request assistance from this creature.'}}),/not hostile/);assert.throws(()=>f.create({targets:[{...f.recipient,visibility:'dm'}]}),/Private/);
 f.recipient.linkedCharacterId='ally';await assert.rejects(f.pay(request),/changed creature/);assert.equal(f.read('characters','caster').combat.spellOutcomes.length,0);
});

test('casting and explicit DM activation create one durable influence without changing HP or creature attitude',async()=>{
 const f=socialInfluenceMemory();await f.pay();assert.equal(f.read().socialInfluences,undefined);await f.decision();const event=readSocialEvents(f.read())[0];assert(validSocialEvent(event));assert.equal(event.scope.targetActorKey,'characters:enemy');assert.equal(event.expiresAtWorldTime,160);assert.equal(event.status,'active');assert.equal(f.read('characters','enemy').combat.currentHp,30);assert.equal(f.read('characters','enemy').attitude,undefined);
 await f.decision();assert.equal(f.read().socialInfluences.length,1);
});

test('authoritative Charisma checks retain dice and decisions, replay once, and remain usable after the actor’s recent-cast list is pruned',async()=>{
 const f=socialInfluenceMemory();await f.pay();await f.decision();f.read('characters','caster').combat.spellOutcomes=[];
 const a=await f.command();assert.equal(a.roll.ability,'cha');assert.equal(a.roll.mode,'advantage');assert.equal(a.roll.total,17);assert.equal(a.roll.outcome,'success');assert.equal((await f.command()).alreadyApplied,true);assert.equal(f.read().socialInfluences[0].checks.length,1);
 await assert.rejects(f.command({check:{description:'Persuade this creature to provide directions.',bonus:7,dc:15}}),/different social decision/);
 assert.equal(f.read('characters','enemy').attitude,undefined);assert.equal(f.read('characters','caster').combat.concentration.spellId,'friends');
});

test('unrelated creature links, private recipients and forged DM identity cannot record a check',async()=>{
 for(const change of [f=>f.recipient.linkedCharacterId='ally',f=>f.read('characters','enemy').visibility='dm',f=>f.read().dmUid='someone-else']){
  const f=socialInfluenceMemory();await f.pay();await f.decision();change(f);await assert.rejects(f.command(),/relinked|private|current room DM/);assert.equal(f.read().socialInfluences[0].checks.length,0);
 }
});

test('minute expiry stops the benefit, retains original check history, clears original concentration and requires a recorded aftermath',async()=>{
 const f=socialInfluenceMemory();await f.pay();await f.decision();await f.command();f.read().worldTime=160;
 await assert.rejects(f.command({commandId:'late-check'}),/ended/);await f.command({operation:'sync',commandId:'expiry',check:undefined});
 let event=f.read().socialInfluences[0];assert.equal(event.status,'ended');assert.equal(event.checks.length,1);assert.equal(f.read('characters','caster').combat.concentration,null);
 await assert.rejects(f.command({operation:'aftermath',commandId:'after',check:undefined,aftermath:{awarenessRecorded:false,attitude:'hostile',note:'The recipient noticed the magical influence.'}}),/awareness/);
 await f.command({operation:'aftermath',commandId:'after',check:undefined,aftermath:{awarenessRecorded:true,attitude:'hostile',note:'The recipient noticed the magical influence and the DM recorded hostility.'}});event=f.read().socialInfluences[0];assert(validSocialEvent(event));assert.equal(event.aftermath.attitude,'hostile');assert.equal(f.read('characters','enemy').attitude,undefined);
});

test('replacement concentration survives ending and a DM can explicitly end an active influence without automatic story edits',async()=>{
 const f=socialInfluenceMemory();await f.pay();await f.decision();const newer={spellId:'bless',startedAtMillis:999999};f.read('characters','caster').combat.concentration=cloneFirestoreData(newer);
 await f.command({operation:'sync',commandId:'replaced',check:undefined});assert.deepEqual(f.read('characters','caster').combat.concentration,newer);assert.equal(f.read().socialInfluences[0].status,'ended');
 const g=socialInfluenceMemory();await g.pay();await g.decision();await g.command({operation:'end',commandId:'end-now',note:'The caster voluntarily drops this original concentration.',check:undefined});assert.equal(g.read().socialInfluences[0].status,'ended');assert.equal(g.read('characters','caster').combat.concentration,null);
});

test('a changed owner-side cast history cannot block ending the protected original influence',async()=>{
 const f=socialInfluenceMemory();await f.pay();await f.decision();const state=f.read('characters','caster').combat;state.spellOutcomes=[f.create()];
 await f.command({operation:'end',commandId:'end-with-retained-ledger',check:undefined,note:'The DM ends the original influence using its protected record.'});assert.equal(f.read().socialInfluences[0].status,'ended');assert.equal(f.read('characters','caster').combat.spellOutcomes[0].guided.status,'awaiting-dm');assert.equal(f.read('characters','caster').combat.concentration,null);
});

test('malformed social history is rejected without a low-level validator crash and private-collection recipients cannot be captured',async()=>{
 const f=socialInfluenceMemory();assert.throws(()=>f.create({targets:[{...f.recipient,collection:'dmTokens'}]}),/Private/);await f.pay();await f.decision();const record=cloneFirestoreData(f.read().socialInfluences[0]);record.checks=[null];assert.equal(validSocialEvent(record),false);assert.throws(()=>readSocialEvents({socialInfluences:[record]}),/DM review/);
 await f.command({operation:'end',commandId:'end-for-invalid-history',note:'The caster ends its original social influence.',check:undefined});const ended=cloneFirestoreData(f.read().socialInfluences[0]);delete ended.aftermath;assert.equal(validSocialEvent(ended),false);
});
