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
  await openCastInterruption(deps(client(), {scale:{feetPerPercentX:1,feetPerPercentY:1}}));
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
 await continueCastInterruption(deps(client(),{frameId:'counter-return'}));const stack=(await read([])).castInterruptions[0];assert.equal(stack.frames[1].resolution.outcome,'countered');assert.equal(stack.status,'open');await continueCastInterruption(deps(client(),{frameId:'cast-window'}));await apply();
 const source=await read(['characters','mage']);assert.equal(source.magic.slotUsage.normal[3],2);assert.equal(source.combat.concentration.spellId,'hold-person');assert.equal(source.combat.spellOutcomes[0].status,'applied');assert.equal((await read(['characters','reactor'])).magic.slotUsage.normal[3],1);assert.equal((await read(['combatTurns','caster'])).reactionAvailable,false);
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
