import {reactionSdkValues,assertReactionSdkValues} from './fixtures/spell-reaction-sdk-values.mjs';
import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { getDefaultSpellById } from '../data/defaultSpells.js';
import { createSpellOutcomeRequest } from '../spells/spellOutcomes.js';
import { applySpellOutcome } from '../spells/spellOutcomePersistence.js';
import { recordSavingThrow } from '../combat/savingThrowPersistence.js';
import { recordAttackRoll } from '../combat/attackRollPersistence.js';
import { openCastInterruption, continueCastInterruption, cancelInterruptedCast } from '../combat/castInterruptionPersistence.js';
let environment;
const roomCode = 'CAST-INTERRUPTIONS';
before(async () => {
  assert(process.env.FIRESTORE_EMULATOR_HOST);
  environment = await initializeTestEnvironment({ projectId: 'demo-homebrew-god', firestore: { rules: await readFile(new URL('../firestore.rules', import.meta.url), 'utf8') } });
});
after(async () => environment?.cleanup());
beforeEach(async () => environment.clearFirestore());
const client = (uid = 'interrupt-dm') => environment.authenticatedContext(uid).firestore();
const read = async (path, db = client()) => (await getDoc(doc(db, 'rooms', roomCode, ...path))).data();
const deps = (db = client(), extra = {}) => ({ db, doc, runTransaction, serverTimestamp, roomCode, userUid: 'interrupt-dm',
  sourceKind: 'characters', sourceActorId: 'mage', requestId: 'spell-cast', stackId: 'cast-window', ...extra });
async function seed(id = 'fireball', level = 3) {
  const request = createSpellOutcomeRequest({ id: 'spell-cast', spell: getDefaultSpellById(id), slot: { level, spellSaveDc: 15, spellAttackBonus: 7 },
    casterToken: { id: 'caster', linkedCharacterId: 'mage', x:40, y:50 }, tokens: [{ id: 'target', linkedCharacterId: 'victim' }],
    target: { affectedTokens: [{ id: 'target' }] }, mapId: 'map', random: () => .5 });
  request.concentrationStartedAtMillis = request.concentration ? 100 : 0;
  await environment.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    for (const [path, value] of [
      [[], { roomCode, dmUid: 'interrupt-dm', currentMap: { id: 'map' }, initiativeState: { combatActive: true, turnCounter: 1, currentCombatantId: 'caster', initiativeOrder: [{ tokenId: 'caster' }, { tokenId: 'target' }] } }],
      [['players', 'interrupt-owner'], { uid: 'interrupt-owner', role: 'player' }],
      [['characters', 'mage'], { roomCode, ownerUid: 'interrupt-owner', revision: 1, magic: { slots: {[level]:2}, slotUsage: {normal:{[level]:1}} }, combat: { currentHp: 40, maxHp: 40, spellOutcomes: [request], ...(request.concentration ? {concentration:{spellId:id,startedAtMillis:100},pendingConcentrationChecks:[]} : {}) } }],
      [['characters', 'victim'], { roomCode, ownerUid: 'interrupt-owner', revision: 1, abilities: {scores:{dex:12}}, combat: { currentHp: 100, maxHp: 100 } }],
      [['tokens', 'caster'], { ownerUid: 'interrupt-owner', visibility: 'shared', linkedCharacterId: 'mage', x:40, y:50 }],
      [['tokens', 'target'], { ownerUid: 'interrupt-owner', visibility: 'shared', linkedCharacterId: 'victim', x:50, y:50, currentHp: 100, maxHp: 100 }]
    ]) await setDoc(doc(db, 'rooms', roomCode, ...path), value);
  });
}
const apply = (extra = {}) => applySpellOutcome({ ...deps(), decisions: { target: { outcome: 'failed-save' } }, ...extra });

test('two actual DM clients open one saved cast pause; a player cannot release it or bypass its HP and save guards', async () => {
  await seed(); const opened = await Promise.all([openCastInterruption(deps()), openCastInterruption(deps(client()))]);
  assert.equal(opened.filter(result => !result.alreadyOpened).length, 1);
  assert.equal((await read([])).castInterruptions.length, 1);
  await assert.rejects(apply(), /paused for Counterspell/);
  await assert.rejects(recordSavingThrow({ ...deps(), targetId: 'target' }), /paused for Counterspell/);
  const player = deps(client('interrupt-owner'), { userUid: 'interrupt-owner', frameId: 'cast-window' });
  await assert.rejects(continueCastInterruption(player), /Only the current room DM/);
  await assertFails(updateDoc(doc(player.db, 'rooms', roomCode), { castInterruptions: [] }));
  assert.equal((await read(['characters', 'victim'])).combat.currentHp, 100);
  assert.equal((await read(['characters', 'mage'])).magic.slotUsage.normal[3], 1);
});

test('a DM pass resumes the exact cast once, archives its window on application and retains the original spell payment', async () => {
  await seed(); await openCastInterruption(deps());
  const results = await Promise.allSettled([continueCastInterruption(deps(client(), {frameId:'cast-window'})), continueCastInterruption(deps(client(), {frameId:'cast-window'}))]);
  assert(results.some(result => result.status === 'fulfilled'));
  for (const result of results) if (result.status === 'rejected') assert.match(result.reason.message, /permission|contention|ABORTED/i);
  const source = await read(['characters', 'mage']); assert.equal(source.combat.spellOutcomes[0].interruption.status, 'released');
  await apply(); const victim = await read(['characters', 'victim']); assert(victim.combat.currentHp < 100);
  assert.equal((await read([])).castInterruptions[0].archived, true);
  await apply(); assert.equal((await read(['characters', 'victim'])).combat.currentHp, victim.combat.currentHp);
  assert.equal((await read(['characters', 'mage'])).magic.slotUsage.normal[3], 1);
});

test('stale turns reject resumption; recorded DM cancellation stops the original cast without refunding or applying damage', async () => {
  await seed(); await openCastInterruption(deps());
  await updateDoc(doc(client(), 'rooms', roomCode), { 'initiativeState.turnCounter': 2 });
  await assert.rejects(continueCastInterruption(deps(client(), {frameId:'cast-window'})), /map or turn changed/);
  await assert.rejects(cancelInterruptedCast(deps(client(), {reason:' '})), /Record why/);
  await cancelInterruptedCast(deps(client(), {reason:'The turn advanced while this cast was unresolved; DM cancels it.'}));
  const source = await read(['characters', 'mage']); assert.equal(source.combat.spellOutcomes[0].status, 'dismissed');
  assert.equal(source.magic.slotUsage.normal[3], 1); await apply(); assert.equal((await read(['characters', 'victim'])).combat.currentHp, 100);
});

test('an open cast pause also blocks recorded attacks and dismissing its result cancels and archives the pause', async () => {
  await seed('guiding-bolt'); await openCastInterruption(deps());
  await assert.rejects(recordAttackRoll({ ...deps(), unitId:'target', options:{nearbyThreat:false} }), /paused for Counterspell/);
  await apply({dismiss:true}); const row = (await read([])).castInterruptions[0]; assert.equal(row.archived, true); assert.equal(row.status, 'dismissed');
  assert.equal((await read(['characters', 'victim'])).combat.currentHp, 100);
});

async function seedReactor(id = 'fireball', level = 3) {
  await seed(id, level);
  await environment.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await updateDoc(doc(db, 'rooms', roomCode), { 'initiativeState.roundNumber':1, 'initiativeState.initiativeOrder':[{tokenId:'caster'},{tokenId:'target'},{tokenId:'reactor'}] });
    await updateDoc(doc(db, 'rooms', roomCode, 'tokens', 'caster'), {elevation:0});
    await setDoc(doc(db, 'rooms', roomCode, 'tokens', 'reactor'), {ownerUid:'interrupt-owner',visibility:'shared',linkedCharacterId:'reactor',x:50,y:50,elevation:0});
    await setDoc(doc(db, 'rooms', roomCode, 'characters', 'reactor'), {roomCode,ownerUid:'interrupt-owner',revision:1,magic:{knownSpellIds:['counterspell'],slots:{3:2}},combat:{longCasting:{id:'timed',mode:'elapsed',status:'casting'},concentration:{spellId:'casting:timed',startedAtMillis:50},currentHp:30,maxHp:30}});
  });
  await openCastInterruption(deps(client(), {scale:{feetPerPercentX:1,feetPerPercentY:1},participants:[{kind:'characters',id:'reactor',tokenId:'reactor'}]}));
  const {getCounterspellOptions}=await import('../combat/counterspellOptions.js');
  const actor=await read(['characters','reactor']),token=await read(['tokens','reactor']),option=getCounterspellOptions({actor,kind:'characters',token})[0];assert(option);
  return {counterId:'counter-paid',commandId:'counter-payment',parentFrameId:'cast-window',reactorKind:'characters',reactorActorId:'reactor',reactorTokenId:'reactor',optionKey:option.key,trigger:{canSeeCasting:true}};
}

test('two DM clients pay for one Counterspell and reaction; resuming it stops Fireball without applying damage or changing prior concentration', async()=>{
  const command=await seedReactor(),{castCounterspell}=await import('../combat/counterspellPersistence.js');
  const results=await Promise.allSettled([castCounterspell(deps(client(),command)),castCounterspell(deps(client(),command))]);
  assert.equal(results.filter(result=>result.status==='fulfilled'&&!result.value.alreadyCast).length,1);
  for(const result of results)if(result.status==='rejected')assert.match(result.reason.message,/permission|contention|ABORTED/i);
  const reactor=await read(['characters','reactor']);assert.equal(reactor.magic.slotUsage.normal[3],1);assert.equal(reactor.combat.longCasting.status,'casting');assert.equal(reactor.combat.concentration.spellId,'casting:timed');
  assert.equal((await read(['combatTurns','reactor'])).reactionAvailable,false);await assert.rejects(apply(),/paused for Counterspell/);
  await continueCastInterruption(deps(client(),{frameId:'counter-paid'}));assert.equal((await read(['characters','mage'])).combat.spellOutcomes[0].interruption.status,'countered');await apply();assert.equal((await read(['characters','victim'])).combat.currentHp,100);
  assert.equal((await castCounterspell(deps(client(),command))).alreadyCast,true);assert.equal((await read(['characters','reactor'])).magic.slotUsage.normal[3],1);assert.equal((await read(['characters','mage'])).magic.slotUsage.normal[3],1);
});

test('countering a concentration spell ends only the new spell concentration and keeps its spent slot',async()=>{
 const command=await seedReactor('hold-person'),{castCounterspell}=await import('../combat/counterspellPersistence.js');await castCounterspell(deps(client(),command));await continueCastInterruption(deps(client(),{frameId:'counter-paid'}));const mage=await read(['characters','mage']);assert.equal(mage.combat.concentration,null);assert.deepEqual(mage.combat.pendingConcentrationChecks,[]);assert.equal(mage.magic.slotUsage.normal[3],1);assert.equal((await read(['characters','reactor'])).combat.concentration.spellId,'casting:timed');
});

test('the original caster counters a Counterspell with one atomic source-actor payment and its original spell then resumes',async()=>{
 const command=await seedReactor('hold-person'),{castCounterspell}=await import('../combat/counterspellPersistence.js'),{getCounterspellOptions}=await import('../combat/counterspellOptions.js');await castCounterspell(deps(client(),command));
 const ref=doc(client(),'rooms',roomCode,'characters','mage'),mage=await read(['characters','mage']);await updateDoc(ref,{magic:{...mage.magic,knownSpellIds:['counterspell'],slots:{3:3}},revision:mage.revision+1});
 const option=getCounterspellOptions({actor:await read(['characters','mage']),kind:'characters',token:await read(['tokens','caster'])})[0];assert(option);
 await castCounterspell(deps(client(),{...command,counterId:'counter-return',commandId:'counter-return-payment',parentFrameId:'counter-paid',reactorActorId:'mage',reactorTokenId:'caster',optionKey:option.key}));
 await continueCastInterruption(deps(client(),{frameId:'counter-return'}));const stack=(await read([])).castInterruptions[0];assert.equal(stack.frames[1].resolution.outcome,'countered');assert.equal(stack.status,'open');await continueCastInterruption(deps(client(),{frameId:'cast-window'}));await apply({decisions:{target:{outcome:'failed-save',targetCreatureType:'humanoid'}}});
 const source=await read(['characters','mage']);assert.equal(source.magic.slotUsage.normal[3],2);assert.equal(source.combat.concentration.spellId,'hold-person');assert.equal(source.combat.spellOutcomes[0].status,'applied');assert.equal((await read(['characters','reactor'])).magic.slotUsage.normal[3],1);assert.equal((await read(['combatTurns','caster'])).reactionAvailable,false);assert(Object.values((await read(['characters','victim'])).combat.effectConditions).includes('paralyzed'));
});

test('unconfirmed sight and known excessive range reject before paying; a forged DM claim cannot authorize the resource write',async()=>{
 const command=await seedReactor(),{castCounterspell}=await import('../combat/counterspellPersistence.js');
 await assert.rejects(castCounterspell(deps(client(),{...command,trigger:{canSeeCasting:false}})),/can see the spell/);
 await updateDoc(doc(client(),'rooms',roomCode,'tokens','reactor'),{x:100,y:100});await assert.rejects(castCounterspell(deps(client(),command)),/beyond 60 feet/);
 assert.equal((await read(['characters','reactor'])).magic.slotUsage,undefined);await updateDoc(doc(client(),'rooms',roomCode,'tokens','reactor'),{x:50,y:50});
 await assert.rejects(castCounterspell(deps(client('interrupt-owner'),command)),/permission|PERMISSION_DENIED/i);assert.equal((await read(['characters','reactor'])).magic.slotUsage,undefined);
});

test('a stale-turn DM adjudication records its reason and releases unchanged results without refunding the spell',async()=>{
 await seed();await openCastInterruption(deps());await updateDoc(doc(client(),'rooms',roomCode),{'initiativeState.turnCounter':2});const {recordCastInterruptionAdjudication}=await import('../combat/castInterruptionPersistence.js');await recordCastInterruptionAdjudication(deps(client(),{outcome:'released',reason:'The DM confirms the interruption timing and lets this original cast resolve.'}));await apply();const source=await read(['characters','mage']);assert(source.combat.spellOutcomes[0].interruption.manualResolution.reason.includes('timing'));assert.equal(source.magic.slotUsage.normal[3],1);assert((await read(['characters','victim'])).combat.currentHp<100);
});

test('a higher-level interruption saves one DM-confirmed check across two clients and never rerolls a settled event',async()=>{
 const command=await seedReactor('fireball',5),{castCounterspell}=await import('../combat/counterspellPersistence.js');await castCounterspell(deps(client(),command));
 await assert.rejects(continueCastInterruption(deps(client(),{frameId:'counter-paid',random:()=>{throw Error('unknown statistics must not roll');}})),/bonus/);
 const results=await Promise.allSettled([continueCastInterruption(deps(client(),{frameId:'counter-paid',check:{bonus:4,mode:'advantage'},random:(()=>{const dice=[0,.999];return()=>dice.shift();})()})),continueCastInterruption(deps(client(),{frameId:'counter-paid',check:{bonus:4,mode:'advantage'},random:(()=>{const dice=[0,.999];return()=>dice.shift();})()}))]);
 assert(results.some(result=>result.status==='fulfilled'));for(const result of results)if(result.status==='rejected')assert.match(result.reason.message,/permission|contention|ABORTED/i);
 const frame=(await read([])).castInterruptions[0].frames[1];assert.equal(frame.resolution.dc,15);assert.deepEqual(frame.resolution.check.dice,[1,20]);assert.equal(frame.resolution.check.total,24);assert.equal(frame.resolution.outcome,'succeeded');
 assert.equal((await continueCastInterruption(deps(client(),{frameId:'counter-paid',random:()=>{throw Error('must not reroll');}}))).alreadyResolved,true);assert.equal((await read(['characters','mage'])).magic.slotUsage.normal[5],1);assert.equal((await read(['characters','reactor'])).magic.slotUsage.normal[3],1);assert.equal((await read(['characters','victim'])).combat.currentHp,100);
});

const ownerChoice=(command,extra={})=>deps(client('interrupt-owner'),{...command,userUid:'interrupt-owner',choiceId:'owner-choice',frameId:'cast-window',...extra});
test('an owner request survives reloading, spends nothing until actual DM approval and resolves with its paid owner receipt',async()=>{
 const command=await seedReactor(),{submitCounterspellChoice:submit}=await import('../combat/counterspellRequests.js'),{castCounterspell}=await import('../combat/counterspellPersistence.js');
 const request=await submit(ownerChoice(command));assert.equal(request.choice.status,'pending');assert.equal((await read(['characters','reactor'])).magic.slotUsage,undefined);assert.equal((await read(['combatTurns','reactor'])),undefined);
 assert.equal((await submit(ownerChoice(command))).alreadySubmitted,true);assert.equal((await read(['characters','reactor'],client('interrupt-owner'))).combat.counterspellChoices[0].optionKey,command.optionKey);
 await assert.rejects(continueCastInterruption(deps(client(),{frameId:'cast-window',unansweredReason:'continue'})),/Approve or explicitly decline/);
 await castCounterspell(deps(client(),{...command,choiceId:'owner-choice'}));const reactor=await read(['characters','reactor']),frame=(await read([])).castInterruptions[0].frames[1];assert.equal(reactor.combat.counterspellChoices[0].status,'resolved');assert.equal(reactor.magic.slotUsage.normal[3],1);assert.deepEqual(frame.ownerRequest,{choiceId:'owner-choice',requesterUid:'interrupt-owner'});
});

test('withdrawing an owned request before approval preserves the slot, reaction and open original spell',async()=>{
 const command=await seedReactor(),{submitCounterspellChoice:submit,withdrawCounterspellChoice:withdraw}=await import('../combat/counterspellRequests.js'),{castCounterspell}=await import('../combat/counterspellPersistence.js');await submit(ownerChoice(command));await withdraw(ownerChoice(command));
 await assert.rejects(castCounterspell(deps(client(),{...command,choiceId:'owner-choice'})),/withdrew this request/);assert.equal((await read(['characters','reactor'])).magic.slotUsage,undefined);assert.equal((await read(['combatTurns','reactor'])),undefined);assert.equal((await read([])).castInterruptions[0].frames.length,1);assert.equal((await read(['characters','mage'])).combat.spellOutcomes[0].status,'pending');
});

test('a pass is recorded, while an unanswered player or a declined request needs the explicit DM decision',async()=>{
 let command=await seedReactor(),{submitCounterspellChoice:submit}=await import('../combat/counterspellRequests.js');await assert.rejects(continueCastInterruption(deps(client(),{frameId:'cast-window'})),/Wait for the player/);await submit(ownerChoice(command,{decision:'pass'}));await continueCastInterruption(deps(client(),{frameId:'cast-window'}));assert.equal((await read(['characters','reactor'])).combat.counterspellChoices[0].status,'resolved');assert.equal((await read([])).castInterruptions[0].frames[0].responses[0].status,'passed');
 command=await seedReactor();await submit(ownerChoice(command));await continueCastInterruption(deps(client(),{frameId:'cast-window',declineReasons:{'owner-choice':'The DM confirms the caster was not visible.'}}));const reactor=await read(['characters','reactor']);assert.equal(reactor.combat.counterspellChoices[0].status,'declined');assert.equal(reactor.magic.slotUsage,undefined);
});

test('two clients racing an owner withdrawal and DM approval cannot leave a cancelled paid request or spend twice',async()=>{
 const command=await seedReactor(),{submitCounterspellChoice:submit,withdrawCounterspellChoice:withdraw}=await import('../combat/counterspellRequests.js'),{castCounterspell}=await import('../combat/counterspellPersistence.js');await submit(ownerChoice(command));
 const results=await Promise.allSettled([withdraw(ownerChoice(command)),castCounterspell(deps(client(),{...command,choiceId:'owner-choice'}))]);for(const result of results)if(result.status==='rejected')assert.match(result.reason.message,/permission|contention|ABORTED|withdrew/i);
 const reactor=await read(['characters','reactor']),choice=reactor.combat.counterspellChoices[0],stack=(await read([])).castInterruptions[0];
 if(choice.status==='cancelled'){assert.equal(reactor.magic.slotUsage,undefined);assert.equal(stack.frames.length,1);}else{assert.equal(choice.status,'resolved');assert.equal(reactor.magic.slotUsage.normal[3],1);assert.equal(stack.frames.length,2);assert.equal((await read(['combatTurns','reactor'])).reactionAvailable,false);}
});

test('a late owner request cannot enter a resumed cast, and an owner token reassignment cannot approve the old choice',async()=>{
 let command=await seedReactor(),{submitCounterspellChoice:submit}=await import('../combat/counterspellRequests.js'),{castCounterspell}=await import('../combat/counterspellPersistence.js');await continueCastInterruption(deps(client(),{frameId:'cast-window',unansweredReason:'The DM checked with the absent player and continues.'}));await assert.rejects(submit(ownerChoice(command)),/no longer waiting/);
 command=await seedReactor();await submit(ownerChoice(command));await updateDoc(doc(client(),'rooms',roomCode,'tokens','reactor'),{ownerUid:'different-owner'});await assert.rejects(castCounterspell(deps(client(),{...command,choiceId:'owner-choice'})),/ownership or selected resource changed/);assert.equal((await read(['characters','reactor'])).magic.slotUsage,undefined);
});

test('a recorded DM decline handles the request without payment and a forged DM claim cannot decline an owned response',async()=>{
 const command=await seedReactor(),{submitCounterspellChoice:submit,declineCounterspellChoice:decline}=await import('../combat/counterspellRequests.js');await submit(ownerChoice(command));await assert.rejects(decline(deps(client('interrupt-owner'),{reactorActorId:'reactor',choiceId:'owner-choice',reason:'forged'})),/permission|PERMISSION_DENIED/i);assert.equal((await read(['characters','reactor'])).combat.counterspellChoices[0].status,'pending');await decline(deps(client(),{reactorActorId:'reactor',choiceId:'owner-choice',reason:'The DM checked sight and the cast was not visible.'}));await continueCastInterruption(deps(client(),{frameId:'cast-window'}));assert.equal((await read(['characters','reactor'])).magic.slotUsage,undefined);assert.equal((await read([])).castInterruptions[0].frames[0].responses[0].resolutionReason,'The DM checked sight and the cast was not visible.');
});

test('a competing actor update retries one Counterspell check without rerolling or duplicating its adjustment explanation',async()=>{
 const command=await seedReactor('fireball',5),{castCounterspell}=await import('../combat/counterspellPersistence.js');await castCounterspell(deps(client(),command));let injected=false,draws=0;
 const competingTransaction=(db,operation)=>runTransaction(db,async tx=>{const result=await operation(tx);if(!injected){injected=true;const ref=doc(client(),'rooms',roomCode,'characters','mage'),source=await read(['characters','mage']);await updateDoc(ref,{'combat.currentHp':39,revision:source.revision+1});}return result;});
 await continueCastInterruption(deps(client(),{runTransaction:competingTransaction,frameId:'counter-paid',check:{bonus:4,mode:'advantage'},random:()=>++draws%2===1?0:.999}));const check=(await read([])).castInterruptions[0].frames[1].resolution.check;assert.equal(draws,2);assert.deepEqual(check.dice,[1,20]);assert.equal((check.reason.match(/DM supplied/g)||[]).length,1);assert.equal((await read(['characters','mage'])).combat.currentHp,39);
});

test('a missing casting source has an explicit DM cleanup route and owned stale requests remain withdrawable',async()=>{
 const command=await seedReactor(),{submitCounterspellChoice:submit,withdrawCounterspellChoice:withdraw}=await import('../combat/counterspellRequests.js'),{closeOrphanedCastInterruption:close}=await import('../combat/castInterruptionPersistence.js');await submit(ownerChoice(command));await assert.rejects(close(deps(client(),{reason:'cleanup'})),/still pending/);await environment.withSecurityRulesDisabled(async context=>{const {deleteDoc}=await import('firebase/firestore');await deleteDoc(doc(context.firestore(),'rooms',roomCode,'characters','mage'));});await close(deps(client(),{reason:'The original caster record was removed; DM closes the stale window.'}));const row=(await read([])).castInterruptions[0];assert.equal(row.archived,true);assert.equal(row.cleanupOnly,true);await withdraw(ownerChoice(command));assert.equal((await read(['characters','reactor'])).combat.counterspellChoices[0].status,'cancelled');assert.equal((await read(['characters','reactor'])).magic.slotUsage,undefined);
});


test('an independently renamed interruption pays its own known spell and retains its identity under real permissions',async()=>{
 const command=await seedReactor(),{createIndependentSpellCopy}=await import('../spells/spellCreator.js'),{getCounterspellOptions}=await import('../combat/counterspellOptions.js'),{castCounterspell}=await import('../combat/counterspellPersistence.js'),copy=createIndependentSpellCopy(getDefaultSpellById('counterspell'));copy.id='silver-interruption';copy.name='Silver Interruption';const actor=await read(['characters','reactor']);await updateDoc(doc(client(),'rooms',roomCode,'characters','reactor'),{magic:{...actor.magic,knownSpellIds:[copy.id],customSpells:[copy]},revision:actor.revision+1});const option=getCounterspellOptions({actor:await read(['characters','reactor']),kind:'characters',token:await read(['tokens','reactor'])})[0];assert.equal(option.spell.id,copy.id);const result=await castCounterspell(deps(client(),{...command,optionKey:option.key}));assert.equal(result.frame.spellId,copy.id);assert.equal(result.frame.spellName,copy.name);await continueCastInterruption(deps(client(),{frameId:command.counterId}));assert.equal((await read(['characters','reactor'])).magic.slotUsage.normal[3],1);assert.equal((await read(['characters','mage'])).combat.spellOutcomes[0].interruption.status,'countered');assert.equal((await read(['characters','victim'])).combat.currentHp,100);
});

test('released result integrity: a changed valid declaration cannot record a save or apply HP after a reaction pass',async()=>{
 await seed('destructive-wave',5);const db=client(),request=(await read(['characters','mage'])).combat.spellOutcomes[0];request.declaredDamageChoices={1:'necrotic'};await updateDoc(doc(db,'rooms',roomCode,'characters','mage'),{'combat.spellOutcomes':[request],revision:2});await openCastInterruption(deps(db));await continueCastInterruption(deps(db,{frameId:'cast-window'}));const source=await read(['characters','mage']);const changed=structuredClone(source.combat.spellOutcomes);changed[0].declaredDamageChoices={1:'radiant'};await updateDoc(doc(db,'rooms',roomCode,'characters','mage'),{'combat.spellOutcomes':changed,revision:source.revision+1});
 await assert.rejects(recordSavingThrow({...deps(db),targetId:'target',options:{bonus:0}}),/spell changed/);await assert.rejects(apply({decisions:{target:{outcome:'failed-save'}}}),/spell changed/);assert.equal((await read(['characters','victim'])).combat.currentHp,100);assert.equal((await read(['characters','mage'])).combat.spellOutcomes[0].status,'pending');const current=await read(['characters','mage']);changed[0].declaredDamageChoices={1:'necrotic'};await updateDoc(doc(db,'rooms',roomCode,'characters','mage'),{'combat.spellOutcomes':changed,revision:current.revision+1});await apply({decisions:{target:{outcome:'failed-save'}}});assert.equal((await read(['characters','victim'])).combat.currentHp,60);await apply({decisions:{target:{outcome:'failed-save'}}});assert.equal((await read(['characters','victim'])).combat.currentHp,60);assert.equal((await read(['characters','mage'])).magic.slotUsage.normal[5],1);
});

test('released result integrity: pre-upgrade extended signatures are held for DM review and remain dismissible',async()=>{
 await seed('destructive-wave',5);const db=client(),request=(await read(['characters','mage'])).combat.spellOutcomes[0];await openCastInterruption(deps(db));await continueCastInterruption(deps(db,{frameId:'cast-window'}));const {castInterruptionSignature}=await import('../combat/castInterruptions.js'),old={...request};delete old.damageChoices;delete old.capabilities;const room=await read([]),stacks=structuredClone(room.castInterruptions);stacks[0].signature=castInterruptionSignature(old);await updateDoc(doc(db,'rooms',roomCode),{castInterruptions:stacks});await assert.rejects(apply({decisions:{$spell:{damageChoice1:'necrotic'},target:{outcome:'failed-save'}}}),/spell changed/);assert.equal((await read(['characters','victim'])).combat.currentHp,100);await apply({dismiss:true});assert.equal((await read(['characters','mage'])).combat.spellOutcomes[0].status,'dismissed');assert.equal((await read(['characters','mage'])).magic.slotUsage.normal[5],1);assert.equal((await read([])).castInterruptions[0].archived,true);
});

async function seedReactionSdk(path=[]){await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore(),values=reactionSdkValues(db,roomCode);await updateDoc(doc(db,'rooms',roomCode,...path),path.length?Object.fromEntries(Object.entries(values).map(([k,v])=>['combat.'+k,v])):values);});}
for(const rich of ['source','room'])test('SDK reaction: opening and releasing a cast pause preserves '+rich+' opaque values',async()=>{
 await seed();const db=client(),path=rich==='room'?[]:['characters','mage'],values=reactionSdkValues(db,roomCode);await seedReactionSdk(path);
 await openCastInterruption(deps(db));await continueCastInterruption(deps(db,{frameId:'cast-window'}));const saved=await read(path);assertReactionSdkValues(rich==='room'?saved:saved.combat,roomCode);assert.equal((await read(['characters','mage'])).combat.spellOutcomes[0].interruption.status,'released');assert.equal((await read(['characters','mage'])).magic.slotUsage.normal[3],1);
});
test('SDK reaction: Counterspell preserves the reacting creature and pays once',async()=>{
 const command=await seedReactor(),db=client(),values=reactionSdkValues(db,roomCode),{castCounterspell}=await import('../combat/counterspellPersistence.js');await seedReactionSdk(['characters','reactor']);
 await castCounterspell(deps(db,command));await continueCastInterruption(deps(db,{frameId:'counter-paid'}));assert.equal((await castCounterspell(deps(db,command))).alreadyCast,true);const saved=await read(['characters','reactor']);assertReactionSdkValues(saved.combat,roomCode);assert.equal(saved.magic.slotUsage.normal[3],1);assert.equal((await read(['combatTurns','reactor'])).reactionAvailable,false);assert.equal((await read(['characters','mage'])).combat.spellOutcomes[0].interruption.status,'countered');
});
test('SDK reaction: passing a counterspell owner response preserves unrelated saved values',async()=>{
 const command=await seedReactor(),db=client(),{submitCounterspellChoice}=await import('../combat/counterspellRequests.js');await submitCounterspellChoice(ownerChoice(command,{decision:'pass'}));await seedReactionSdk(['characters','reactor']);
 await continueCastInterruption(deps(db,{frameId:'cast-window'}));const saved=await read(['characters','reactor']);assertReactionSdkValues(saved.combat,roomCode);assert.equal(saved.combat.counterspellChoices[0].status,'resolved');assert.equal(saved.magic.slotUsage,undefined);assert.equal((await read(['characters','mage'])).combat.spellOutcomes[0].interruption.status,'released');
});
