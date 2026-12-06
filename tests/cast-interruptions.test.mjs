import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COUNTERSPELL_2014_PROFILE as profile, CAST_INTERRUPTION_LIMITS as limits,
  createCastInterruption as capture, validCastInterruption as valid,
  activeCastFrame as active, addCounterspellFrame as add,
  createCounterspellCheck as check, validCounterspellCheck as validCheck,
  resolveCastFrame as resolve, dismissCastInterruption as dismiss,
  assertCastInterruptionReleased as guard
} from '../combat/castInterruptions.js';
const clone = value => structuredClone(value);
const request = () => ({ id: 'cast-1', status: 'pending', createdAtMillis: 100,
  spellId: 'fireball', spellName: 'Fireball', slotLevel: 3,
  sourceCollection: 'tokens', sourceTokenId: 'caster', mapId: 'map', sceneId: '', floorId: '',
  targets: [{ tokenId: 'target', collection: 'tokens' }], damage: [{ formula: '8d6', total: 28 }], units: [] });
const args = () => ({ id: 'root', sourceKind: 'characters', sourceActorId: 'mage', request: request(),
  sourceToken: { id: 'caster', linkedCharacterId: 'mage' }, context: { mapId: 'map', turnCounter: 4 } });
const make = (targetLevel = 3) => { const input = args(); input.request.slotLevel = targetLevel; return capture(input); };
const frame = (stack, overrides = {}) => { const n = stack.frames.length; return {
  id: 'counter-' + n, parentId: active(stack).id, actorKey: 'characters:reactor-' + n,
  tokenId: 'reactor-' + n, spellId: 'counterspell', spellName: 'Counterspell', level: 3,
  profile, payment: { commandId: 'payment-' + n, kind: 'normal', level: 3, castingSourceId: 'wizard' }, ...overrides }; };
const append = (stack, overrides) => add(stack, frame(stack, overrides)).stack;

test('a public cast captures one stable spell event without copying actor or hidden target data', () => {
  const input = args(), before = clone(input), stack = capture(input);
  assert(valid(stack)); assert.deepEqual(input, before); assert.equal(active(stack).spellName, 'Fireball');
  assert.equal(stack.frames[0].actorKey, 'characters:mage');
  for (const mutate of [a => a.sourceToken.visibility = 'dm', a => a.request.sourceCollection = 'dmTokens',
    a => a.request.targets[0].collection = 'dmTokens', a => a.sourceToken.linkedCharacterId = 'other',
    a => a.sourceToken.floorId = 'different', a => a.context.mapId = 'different', a => a.request.slotLevel = 10]) {
    const invalid = args(); mutate(invalid); assert.throws(() => capture(invalid));
  }
});

test('equal-level Counterspell stops the original cast once and retains the paid receipt', () => {
  const original = make(), pending = append(original), before = clone(pending);
  assert.throws(() => guard([pending], 'characters', 'mage', request()), /paused/);
  const settled = resolve(pending, { frameId: 'counter-1' });
  assert(valid(settled.stack)); assert.equal(settled.stack.status, 'countered');
  assert.equal(settled.stack.frames[0].resolution.byFrameId, 'counter-1');
  assert.deepEqual(settled.stack.frames[1].payment, before.frames[1].payment);
  assert.deepEqual(pending, before); assert.equal(original.frames.length, 1);
  assert.throws(() => guard([settled.stack], 'characters', 'mage', request()), /stopped/);
  assert.equal(resolve(settled.stack, { frameId: 'counter-1' }).alreadyResolved, true);
  assert.equal(add(settled.stack, frame(original)).alreadyPresent, true);
});

test('a higher-level spell needs an ability check with no automatic natural-one or natural-twenty result', () => {
  const high = append(make(9)), good = check({ bonus: 20, random: () => 0 }), bad = check({ bonus: -10, random: () => .999 });
  assert.equal(good.natural, 1); assert.equal(good.total, 21); assert(validCheck(good));
  assert.equal(resolve(high, { frameId: 'counter-1', check: good }).stack.status, 'countered');
  assert.equal(bad.natural, 20); const failed = resolve(high, { frameId: 'counter-1', check: bad }).stack;
  assert(valid(failed)); assert.equal(failed.frames[1].resolution.outcome, 'failed');
  assert.equal(failed.frames[1].resolution.dc, 19); assert.equal(active(failed).id, 'root');
  assert.throws(() => resolve(high, { frameId: 'counter-1' }), /ability check/);
  assert.throws(() => resolve(append(make()), { frameId: 'counter-1', check: good }), /without an ability check/);
  assert.throws(() => check({ random: () => { throw Error('must not roll unknown stats'); } }), /bonus/);
  assert.throws(() => check({ bonus: 2, random: () => 1 }), /die/);
});

test('saved advantage, disadvantage and external check totals retain their exact evidence', () => {
  const dice = [0, .95], advantage = check({ bonus: 2, mode: 'advantage', random: () => dice.shift() });
  assert.deepEqual(advantage.dice, [1, 20]); assert.equal(advantage.total, 22); assert(validCheck(advantage));
  const disadvantage = check({ bonus: 2, mode: 'disadvantage', random: () => .5 });
  assert.equal(disadvantage.total, 13); assert(validCheck(disadvantage));
  const external = check({ externalTotal: 18, reason: 'Table roll includes Jack of All Trades.' });
  assert(validCheck(external)); assert.throws(() => check({ externalTotal: 18 }), /reason/);
  const stack = append(make(8)), settled = resolve(stack, { frameId: 'counter-1', check: external }).stack;
  assert.deepEqual(settled.frames[1].resolution.check, external);
  assert.equal(resolve(settled, { frameId: 'counter-1', check: check({ externalTotal: 1, reason: 'retry' }) }).stack.frames[1].resolution.check.total, 18);
  assert.equal(validCheck({ ...advantage, total: 23 }), false);
});

test('countering a Counterspell releases its parent without erasing either spell payment', () => {
  let stack = append(make(5), { level: 5, payment: { commandId: 'pay-first', kind: 'pact', level: 5 } });
  stack = append(stack); assert.equal(active(stack).id, 'counter-2');
  assert.throws(() => resolve(stack, { frameId: 'counter-1' }), /most recent/);
  stack = resolve(stack, { frameId: 'counter-2', check: check({ bonus: 5, random: () => .5 }) }).stack;
  assert(valid(stack)); assert.equal(stack.frames[1].resolution.outcome, 'countered');
  assert.equal(active(stack).id, 'root'); assert.equal(stack.frames.filter(f => f.payment).length, 2);
  stack = resolve(stack, { frameId: 'root' }).stack; assert(valid(stack)); assert.equal(stack.status, 'released');
  const r = request(); r.slotLevel = 5; assert.doesNotThrow(() => guard([stack], 'characters', 'mage', r));
  assert.equal(stack.frames[1].payment.kind, 'pact');
});

test('a failed interruption of a Counterspell lets the saved earlier Counterspell resolve', () => {
  let stack = append(make(5), { level: 5, payment: { commandId: 'pay-first', kind: 'normal', level: 5 } });
  stack = append(stack); stack = resolve(stack, { frameId: 'counter-2', check: check({ bonus: 0, random: () => 0 }) }).stack;
  assert.equal(active(stack).id, 'counter-1'); stack = resolve(stack, { frameId: 'counter-1' }).stack;
  assert(valid(stack)); assert.equal(stack.status, 'countered'); assert.equal(stack.frames[2].resolution.check.total, 1);
});

test('duplicate commands are idempotent and cannot be reused for another actor, parent or payment', () => {
  const root = make(), command = frame(root), pending = add(root, command).stack;
  assert.equal(add(pending, command).alreadyPresent, true);
  assert.throws(() => add(pending, { ...command, actorKey: 'characters:another' }), /different event/);
  assert.throws(() => append(pending, { payment: command.payment }), /payment already/);
  assert.throws(() => append(root, { actorKey: 'characters:mage' }), /own spell/);
  assert.throws(() => append(pending, { parentId: 'root' }), /spell changed/);
});

test('deep and long chains stop before discarding any pending spell or payment', () => {
  let deep = make(9);
  for (let i = 1; i < limits.depth; i++) deep = append(deep);
  const before = clone(deep); assert.throws(() => append(deep), /long interruption chain/); assert.deepEqual(deep, before); assert(valid(deep));
  let long = make(9);
  for (let i = 1; i < limits.frames; i++) { long = append(long); long = resolve(long, { frameId: active(long).id, check: check({ bonus: 0, random: () => 0 }) }).stack; }
  assert.equal(long.frames.length, limits.frames); assert.throws(() => append(long), /long interruption chain/); assert(valid(long));
});

test('released guards tolerate later attack rolls, reject changed cast payloads and keep unrelated events separate', () => {
  const root = make(), released = resolve(root, { frameId: 'root' }).stack, r = request();
  r.attackRolls = { target: { total: 18, outcome: 'hit' } }; assert.doesNotThrow(() => guard([released], 'characters', 'mage', r));
  r.damage[0].total = 99; assert.throws(() => guard([released], 'characters', 'mage', r), /spell changed/);
  assert.doesNotThrow(() => guard([root], 'characters', 'another-caster', r));
  const cancelled = dismiss(append(make()), 'The DM cancelled this cast after a map change.');
  assert(valid(cancelled)); assert.equal(cancelled.frames[1].payment.commandId, 'payment-1');
  assert.throws(() => guard([cancelled], 'characters', 'mage', request()), /stopped/);
  assert.throws(() => dismiss(root, ' '), /Record why/); assert.throws(() => dismiss(released, 'Undo it'), /correction/);
});

test('malformed saved chains cannot authorize released spell effects', () => {
  const original = make(), pending = append(original);
  for (const mutate of [s => s.status = 'released', s => s.frames[1].parentId = s.frames[1].id,
    s => s.frames[1].payment.level = 9, s => s.frames[1].profile.rules = '2024', s => s.context.turnCounter = Infinity,
    s => s.frames.push({ ...s.frames[1], id: 'parallel', payment: { ...s.frames[1].payment, commandId: 'parallel-payment' } })]) {
    const malformed = clone(pending); mutate(malformed); assert.equal(valid(malformed), false); assert.throws(() => active(malformed), /DM review/);
  }
  const settled = resolve(append(make(9)), { frameId: 'counter-1', check: check({ bonus: 20, random: () => 0 }) }).stack;
  settled.frames[1].resolution.check.total = 100; assert.equal(valid(settled), false);
});

test('Firestore field ordering does not change a cast fingerprint or duplicate-command identity', () => {
  const original = make(), command = frame(original), pending = add(original, command).stack;
  const reordered = JSON.parse(JSON.stringify(pending), (_key, value) => value && typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).reverse()) : value);
  assert.equal(add(reordered, command).alreadyPresent, true);
  const released = resolve(original, { frameId: 'root' }).stack, r = request();
  r.damage = [{ total: 28, formula: '8d6' }]; assert.doesNotThrow(() => guard([released], 'characters', 'mage', r));
  r.rules = { allowedCreatureTypes: ['humanoid'] }; assert.throws(() => guard([released], 'characters', 'mage', r), /spell changed/);
});

test('Counterspell discovery uses actual preparation, canonical resources and source ability statistics', async () => {
  const { getCounterspellOptions: options, payCounterspell: pay } = await import('../combat/counterspellOptions.js');
  const actor = { abilities: { scores: { int: 18 } }, magic: { spellSourceModelVersion: 3, slots: { 3: 2, 5: 1 },
    spellSources: [{ sourceId: 'wizard-main', sourceName: 'Wizard', sourceType: 'class', classId: 'wizard',
      spellcastingAbility: 'int', selectedSpellIds: ['counterspell'], spellStates: { counterspell: { prepared: true, spellbook: true } } }] } };
  const found = options({ actor, kind: 'characters' }); assert.equal(found.length, 2);
  assert.deepEqual(found.map(option => option.selection.level), [3, 5]); assert.equal(found[0].selection.castingSourceId, 'wizard-main');
  assert.equal(found[0].spellcastingModifier, 4); const paid = pay(actor, 'characters', found[1]);
  assert.equal(paid.magic.slotUsage.normal[5], 1); assert.equal(actor.magic.slotUsage, undefined);
  actor.magic.spellSources[0].spellStates.counterspell.prepared = false; assert.deepEqual(options({ actor, kind: 'characters' }), []);
});

test('a blank monster range uses its catalog reaction while real spent and at-will resources remain distinct', async () => {
  const { getCounterspellOptions: options, payCounterspell: pay } = await import('../combat/counterspellOptions.js');
  const { normalizeMonsterSpellcasting: normalize } = await import('../monsters/spellcastingEditor.js');
  const actor = { spellcasting: normalize({ enabled: true, spells: [{ id: 'counter-daily', sourceId: 'counterspell', name: 'Counterspell',
    level: 3, usage: 'daily', uses: 2, usesUsed: 0 }, { id: 'counter-unlimited', sourceId: 'counterspell', name: 'Counterspell', level: 3, usage: 'atWill' }] }) };
  const found = options({ actor, kind: 'monsters' }); assert.equal(found.length, 2);
  const daily = found.find(option => option.selection.kind === 'daily'), unlimited = found.find(option => option.atWill);
  assert(daily); assert(unlimited); const paid = pay(actor, 'monsters', daily);
  assert.equal(paid.spellcasting.spells.find(spell => spell.id === 'counter-daily').usesUsed, 1);
  assert.equal(pay(actor, 'monsters', unlimited).spellcasting.spells.find(spell => spell.id === 'counter-unlimited').usesUsed, 0);
});

test('homebrew interruption profiles reject unsupported editions and ignored effects', async () => {
  const { getDefaultSpellById } = await import('../data/defaultSpells.js');
  const { getCounterspellProfile: get } = await import('../combat/counterspellOptions.js');
  const custom = { ...getDefaultSpellById('counterspell'), id: 'silver-silence', name: 'Silver Silence',
    behavior: { version: 1, presets: ['spell-interruption'], params: { interruption: profile } } };
  assert.deepEqual(get(custom), profile);
  for (const changed of [{ ...custom, rulesEdition: '2024' }, { ...custom, range: '120 feet' }, { ...custom, damageDice: '2d6' },
    { ...custom, concentration: true }, { ...custom, behavior: { ...custom.behavior, params: { interruption: profile, forcedMovement: {} } } }]) assert.equal(get(changed), null);
});


test('shared reaction discovery restores catalog Self range for a legacy blank Shield reference', async () => {
  const { getReactionDefenseOptions } = await import('../combat/reactionDefenses.js');
  const { normalizeMonsterSpellcasting } = await import('../monsters/spellcastingEditor.js');
  const monster = { spellcasting: normalizeMonsterSpellcasting({ enabled: true, spells: [{ id: 'shield-reference', sourceId: 'shield', name: 'Shield', level: 1, usage: 'atWill', range: '', castingTime: '' }] }) };
  const found = getReactionDefenseOptions({ actor: monster, kind: 'monsters' });
  assert.equal(found.length, 1); assert.equal(found[0].spell.range, 'Self'); assert.equal(found[0].profile.armorClassBonus, 5);
});

test('a spell cannot be interrupted retroactively after its attack, save or partial result', () => {
  for (const update of [{ attackRolls: { target: { outcome: 'hit' } } }, { saveRolls: { target: { outcome: 'saved' } } }, { results: [{ tokenId: 'target', damage: 5 }] }]) {
    const input = args(); Object.assign(input.request, update); assert.throws(() => capture(input), /already started resolving/);
  }
});

test('payment and roll receipts cannot accidentally copy unrelated private data', () => {
  const stack = make(), command = frame(stack);
  command.payment.privateActor = { name: 'Hidden creature' }; assert.throws(() => add(stack, command), /paid resource/);
  const saved = check({ bonus: 4, random: () => .5 }); assert.equal(validCheck({ ...saved, privateActor: 'hidden' }), false);
  assert.equal(validCheck({ ...check({ externalTotal: 17, reason: 'Table roll' }), privateActor: 'hidden' }), false);
});

test('an explicit DM resolution can release a stale open chain without erasing paid or already settled reactions', async () => {
  const { adjudicateCastInterruption: adjudicate } = await import('../combat/castInterruptions.js');
  const pending = append(make(9)), before = clone(pending), released = adjudicate(pending, {outcome:'released',reason:'The DM resolves the interrupted timing and allows the original spell.'});
  assert(valid(released)); assert.equal(released.status,'released'); assert.equal(released.frames[1].resolution.outcome,'dismissed');assert.deepEqual(released.frames[1].payment,pending.frames[1].payment);assert.deepEqual(pending,before);
  assert.throws(()=>adjudicate(pending,{outcome:'released',reason:''}),/explain/);assert.throws(()=>adjudicate(released,{outcome:'dismissed',reason:'late change'}),/correction/);
});

test('Counterspell range includes elevation and unknown geometry requires an explained DM choice', async () => {
  const {counterspellRangeReview:range,confirmCounterspellTrigger:confirm,captureInterruptionPosition:point}=await import('../combat/counterspellTrigger.js');
  const scale={feetPerPercentX:1,feetPerPercentY:2},caster={x:20,y:20,elevation:0};
  assert.equal(range(caster,{x:50,y:20,elevation:40},scale).distanceFeet,50);
  assert.equal(range(caster,{x:50,y:20,elevation:60},scale).status,'out-of-range');
  assert.equal(range(caster,{x:50,y:20,elevation:null},scale).status,'unknown');
  assert.throws(()=>confirm({range:range(caster,null,scale),canSeeCasting:true}),/unknown range/);
  assert.equal(confirm({range:range(caster,null,scale),canSeeCasting:true,rangeConfirmed:true,reason:'The DM measured the uncaptured map.'}).range,'confirmed-by-dm');
  assert.throws(()=>confirm({range:range(caster,{x:90,y:20,elevation:0},scale),canSeeCasting:true,rangeConfirmed:true,reason:'override'}),/beyond 60/);
  assert.throws(()=>confirm({range:{status:'in-range',distanceFeet:10},canSeeCasting:false}),/can see/);
  assert.equal(point({x:0,y:0}).elevation,null);assert.equal(point({x:'',y:0}),null);
});

test('invalid trigger evidence cannot enter a counter frame or reveal unrelated fields', async()=>{
 const {validCounterspellTriggerReceipt:validTrigger}=await import('../combat/counterspellTrigger.js'),root=make();
 assert.throws(()=>append(root,{trigger:{canSeeCasting:true,range:'measured',distanceFeet:1000}}),/paid resource/);
 assert.equal(validTrigger({canSeeCasting:true,range:'confirmed-by-dm',reason:'Checked',distanceFeet:Infinity}),false);
 const input=args();input.context.scale={feetPerPercentX:1,feetPerPercentY:1,privateActor:{name:'Hidden'}};assert(!JSON.stringify(capture(input)).includes('privateActor'));
});

test('Counterspell check bonuses include Bard half proficiency or Improved Abjuration full proficiency without stacking',async()=>{
 const {getCounterspellCheckContext:get,validCounterspellCheckContext:valid}=await import('../combat/counterspellChecks.js'),{getDefaultSpellById:spell}=await import('../data/defaultSpells.js');
 const actor={abilities:{scores:{cha:18,int:16}},classProgression:{classes:[{classId:'bard',level:10},{classId:'cleric',level:10}]},magic:{spellSources:[{sourceId:'bard',spellcastingAbility:'cha',selectedSpellIds:['counterspell']}]}};
 const bard=get({actor,kind:'characters',spell:spell('counterspell'),selection:{castingSourceId:'bard'}});assert(valid(bard));assert.equal(bard.proficiencyBonus,6);assert.equal(bard.baseBonus,4);assert.equal(bard.bonus,7);assert.match(bard.notes.join(' '),/Jack of All Trades/);
 actor.classProgression.classes=[{classId:'wizard',level:10,subclassId:'abjuration'},{classId:'bard',level:2}];const wizard=get({actor,kind:'characters',spell:spell('counterspell'),selection:{castingSourceId:'bard'}});assert.equal(wizard.bonus,8);assert.equal(wizard.featureBonus,4);assert(!wizard.notes.some(note=>note.includes('Jack')));
 const otherSchool=get({actor,kind:'characters',spell:{...spell('counterspell'),school:'evocation'},selection:{castingSourceId:'bard'}});assert.equal(otherSchool.bonus,6);assert.match(otherSchool.notes.join(' '),/Jack/);
});

test('saved Counterspell check context respects legacy poisoned conditions, conditional fear and cancellation of advantage',async()=>{
 const {getCounterspellCheckContext:get}=await import('../combat/counterspellChecks.js'),{getDefaultSpellById:spell}=await import('../data/defaultSpells.js');
 const actor={abilities:{scores:{int:18}},classProgression:{classes:[{classId:'wizard',level:5}]},magic:{spellSources:[{sourceId:'wizard',spellcastingAbility:'int',selectedSpellIds:['counterspell']}]},combat:{effectConditions:{old:'poisoned'}}};
 let context=get({actor,kind:'characters',spell:spell('counterspell'),selection:{castingSourceId:'wizard'}});assert.equal(context.bonus,4);assert.equal(context.mode,'disadvantage');
 actor.combat.effectConditions={fear:'frightened'};context=get({actor,kind:'characters',spell:spell('counterspell'),selection:{castingSourceId:'wizard'}});assert.equal(context.requiresFearChoice,true);assert.equal(context.disadvantage,false);
 context=get({actor,kind:'characters',spell:spell('counterspell'),selection:{castingSourceId:'wizard'},fearSourceVisible:true,effects:[{id:'help',modifiers:[{kind:'ability-check',mode:'advantage'}]}]});assert.equal(context.mode,'normal');assert.equal(context.advantage,true);assert.equal(context.disadvantage,true);
});

test('unknown imported check features and missing monster ability scores require a DM value',async()=>{
 const {getCounterspellCheckContext:get}=await import('../combat/counterspellChecks.js');
 assert.equal(get({actor:{abilities:{scores:{int:18}},magic:{spellcastingAbility:'int'}},kind:'characters',spell:{id:'counterspell'}}).bonus,null);
 assert.equal(get({actor:{spellcasting:{ability:'int'}},kind:'monsters'}).bonus,null);
 assert.equal(get({actor:{abilities:{int:18},spellcasting:{ability:'int'}},kind:'monsters'}).bonus,4);
});

test('Counterspell cannot interrupt a weapon attack, recurring area trigger or repeat action as a new spell',()=>{
 for(const extra of [{attackCategory:'weapon'},{rollOnly:true},{areaTrigger:{phase:'enter'}},{repeatAction:{kind:'repeat'}}]){const input=args();Object.assign(input.request,extra);assert.throws(()=>capture(input),/new public spell cast/);}
});

test('released cast guards bind every extended result rule and preserve ordinary historical fingerprints',async()=>{
 const {castInterruptionSignature:signature}=await import('../combat/castInterruptions.js'),{createHash}=await import('node:crypto');assert.equal(createHash('sha256').update(signature(request())).digest('hex'),'b75e7a18821b88469342734a69610fc92b06dd62ec3baa90a435721794d51488');
 const extensions={conditionalDamage:{when:'target-missing-hp',alternateDie:12},temporaryHpPool:{version:1,durationSeconds:3600,effectId:'pool'},temporaryHpRoll:{formula:'1d4',total:3,rolls:[3]},healingPool:{version:1,allocation:'per-target',restoration:'healed-targets'},damageChoices:{version:1,components:[{index:0,types:['fire','cold'],label:'Damage'}]},declaredDamageChoices:{0:'cold'},targetTypeEffects:{version:1,rules:[{creatureTypes:['plant'],saveMode:'disadvantage',maximizeDamage:true}]},stabilization:true,capabilities:['target-type-effects-v1']};
 for(const [field,value]of Object.entries(extensions)){const r={...request(),schemaVersion:4,[field]:clone(value)},stack=resolve(capture({...args(),request:r}),{frameId:'root'}).stack;assert.doesNotThrow(()=>guard([stack],'characters','mage',clone(r)),field);const changed=clone(r);changed[field]=field==='stabilization'?false:field==='capabilities'?['damage-type-choice-v1']:{changed:true};assert.throws(()=>guard([stack],'characters','mage',changed),/spell changed/,field);const removed=clone(r);delete removed[field];assert.throws(()=>guard([stack],'characters','mage',removed),/spell changed/,field+' removal');assert.throws(()=>guard([stack],'characters','mage',{...r,schemaVersion:1}),/spell changed/,field+' protocol');}
});

test('a released real damage declaration cannot be changed to another otherwise valid type',async()=>{
 const {getDefaultSpellById}=await import('../data/defaultSpells.js'),{createSpellOutcomeRequest,isSpellOutcomeRequest}=await import('../spells/spellOutcomes.js');const r=createSpellOutcomeRequest({id:'cast-1',spell:getDefaultSpellById('destructive-wave'),slot:{level:5,spellSaveDc:16},casterToken:{id:'caster',linkedCharacterId:'mage'},tokens:[{id:'target',linkedCharacterId:'victim'}],target:{affectedTokens:[{id:'target'}],declaredDamageChoices:{1:'necrotic'}},random:()=>.5}),stack=resolve(capture({...args(),request:r}),{frameId:'root'}).stack;
 const changed={...r,declaredDamageChoices:{1:'radiant'}};assert.equal(isSpellOutcomeRequest(changed),true);assert.throws(()=>guard([stack],'characters','mage',changed),/spell changed/);assert.doesNotThrow(()=>guard([stack],'characters','mage',{...r,saveRolls:{target:{outcome:'failed-save'}}}));
});
