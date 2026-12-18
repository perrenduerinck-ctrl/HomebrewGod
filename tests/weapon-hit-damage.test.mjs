import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponDamageMemory,baseWeaponChoice} from './fixtures/weapon-hit-damage.mjs';
import {recordAttackRoll} from '../combat/attackRollPersistence.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {getSpellTargetAmounts,isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {assertWeaponHitReceipt,weaponDefenseReview} from '../combat/weaponHitDamage.js';
import {reactionRollSignature} from '../combat/reactionWindows.js';
import {validSpellOutcomeProtocol as publishedProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';
const target='target-token',request=m=>m.read('characters','caster').combat.spellOutcomes[0];
const roll=(m,options={})=>recordAttackRoll({...m.rollDeps,options:{weaponDamage:baseWeaponChoice,...options}});

test('recorded Shillelagh attacks capture d8, original hit-time modifier and magical base damage without changing HP early',async()=>{
 const m=weaponDamageMemory({enchanted:true});await roll(m);const saved=request(m);assert(isSpellOutcomeRequest(saved));assert.equal(publishedProtocol(saved),false);assert.equal(saved.weaponDamage.formula,'1d8+5');assert.equal(saved.weaponDamage.magical,true);assert.equal(saved.weaponDamage.heldWeaponEnchantmentId,'staff-enchantment');assert.equal(saved.damage[0].total,10);assert.equal(m.read('characters','enemy').combat.currentHp,30);
 m.read().worldTime=200;m.read('characters','caster').equipment.items[0].equipped=false;
 const applied=await applySpellOutcome(m.applyDeps);assert.equal(applied.results[0].damage,10);assert.equal(m.read('characters','enemy').combat.currentHp,22);assert.equal(m.read('characters','enemy').combat.temporaryHp,0);
});
test('replayed rolls and result application never reroll, duplicate a receipt or apply damage twice',async()=>{
 const m=weaponDamageMemory();await roll(m);const before=structuredClone(request(m));const replay=await recordAttackRoll({...m.rollDeps,random:()=>{throw Error('Must not reroll');},options:{weaponDamage:baseWeaponChoice}});assert.equal(replay.alreadyRolled,true);assert.deepEqual(request(m),before);assert.equal(m.read().weaponHitReceipts.length,1);
 await applySpellOutcome(m.applyDeps);const hp=m.read('characters','enemy').combat.currentHp;assert((await applySpellOutcome(m.applyDeps)).alreadyApplied);assert.equal(m.read('characters','enemy').combat.currentHp,hp);
});
test('negative modifiers apply once after critical dice and weapon defenses use the weapon source category',async()=>{
 const m=weaponDamageMemory({modifier:-5});await roll(m,{externalOutcome:'critical'});const saved=request(m);assert.equal(saved.damage[0].total,0);assert.equal(saved.damage[0].criticalBonus,4);assert.equal(getSpellTargetAmounts(saved,target).damage,3);
 const effect={id:'ward',type:'buff',modifiers:[{kind:'scoped-damage-resistance',mode:'set',damageType:'bludgeoning',attackCategory:'weapon'}]};assert.equal(getSpellTargetAmounts(saved,target,{}, {},{}, {effects:[effect]}).damage,1);
 const other={...effect,modifiers:[{...effect.modifiers[0],attackCategory:'spell'}]};assert.equal(getSpellTargetAmounts(saved,target,{}, {},{}, {effects:[other]}).damage,3);
});
test('actual grip, dice, type and deliberate base-only review are required before recording automatic damage',async()=>{
 for(const [item,choice]of [[{twoHanded:true},baseWeaponChoice],[{versatileDamageDice:''},{...baseWeaponChoice,mode:'two-hand'}],[{damageType:''},baseWeaponChoice],[{damageDice:'special'},baseWeaponChoice],[{}, {...baseWeaponChoice,reviewed:false}]]){
  const m=weaponDamageMemory({item});await assert.rejects(roll(m,{weaponDamage:choice}),/weapon|damage|grip|dice/i);assert.equal(request(m).attackRolls,undefined);assert.equal(m.read().weaponHitReceipts,undefined);
 }
 const m=weaponDamageMemory();await roll(m,{weaponDamage:{...baseWeaponChoice,mode:'two-hand'}});assert.equal(request(m).weaponDamage.formula,'1d8+3');
});
test('conditional material defenses need a fresh recorded DM adjustment rather than being silently ignored',async()=>{
 const m=weaponDamageMemory({enchanted:true});m.read('characters','enemy').combat.damageResistances=['bludgeoning from nonmagical attacks'];await roll(m);await assert.rejects(applySpellOutcome(m.applyDeps),/conditional weapon defenses/);assert.equal(m.read('characters','enemy').combat.currentHp,30);
 const enemy=m.read('characters','enemy'),token=m.read('tokens',target),facts=weaponDefenseReview(enemy,token).facts,decisions={[target]:{weaponDefenseReviewed:true,weaponDefenseFacts:facts,weaponDefenseNote:'The staff is magical; this nonmagical-only resistance does not apply.',adjustment:'normal'}};
 const applied=await applySpellOutcome({...m.applyDeps,decisions});assert.match(applied.results[0].notes,/nonmagical-only/);assert.equal(m.read('characters','enemy').combat.currentHp,22);
 const stale=weaponDamageMemory();stale.read('characters','enemy').combat.damageResistances=['special material'];await roll(stale);await assert.rejects(applySpellOutcome({...stale.applyDeps,decisions}),/conditional weapon defenses/);
});
test('receipt protection rejects changed damage, critical outcomes, target or stripped metadata before HP changes',async()=>{
 for(const mutation of [saved=>{saved.damage[0].total++;},saved=>{saved.attackRolls[target].outcome='critical';},saved=>{saved.targets[0].name='Forged';},saved=>{delete saved.weaponDamage;delete saved.capabilities;saved.schemaVersion=1;}]){
  const m=weaponDamageMemory();await roll(m);mutation(request(m));await assert.rejects(applySpellOutcome(m.applyDeps),/weapon|manual resolution|stored|saved/i);assert.equal(m.read('characters','enemy').combat.currentHp,30);
 }
});
test('only protected DM reaction chains can revise the captured hit',async()=>{
 const m=weaponDamageMemory();await roll(m);const saved=request(m),row=m.read().weaponHitReceipts[0],original=row.rollSignature;assert.throws(()=>getSpellTargetAmounts(saved,target,{[target]:{outcome:'critical'}}),/recorded weapon attack outcome/);saved.attackRolls[target].outcome='miss';const final=reactionRollSignature(saved.attackRolls[target]);assert.throws(()=>assertWeaponHitReceipt(m.read(),saved,{sourceActorKey:'characters:caster'}),/roll changed/);
 m.read().reactionWindows=[{sourceKind:'characters',sourceActorId:'caster',requestId:saved.id,unitId:target,status:'closed',rollSignature:original,finalRollSignature:final}];assert.doesNotThrow(()=>assertWeaponHitReceipt(m.read(),saved,{sourceActorKey:'characters:caster'}));
 m.read().reactionWindows[0].rollSignature='untrusted';assert.throws(()=>assertWeaponHitReceipt(m.read(),saved,{sourceActorKey:'characters:caster'}),/roll changed/);
});
test('ordinary manual attacks retain their previous workflow and misses need no conditional damage ruling',async()=>{
 const manual=weaponDamageMemory();await recordAttackRoll(manual.rollDeps);assert.equal(request(manual).rollOnly,true);assert.equal(request(manual).weaponDamage,undefined);await applySpellOutcome(manual.applyDeps);assert.equal(manual.read('characters','enemy').combat.currentHp,30);
 const miss=weaponDamageMemory();miss.read('characters','enemy').combat.damageResistances=['special material'];await roll(miss,{externalOutcome:'miss'});await applySpellOutcome(miss.applyDeps);assert.equal(miss.read('characters','enemy').combat.currentHp,30);
});
test('private actors, transformed attackers and non-DMs cannot capture this public weapon-damage path',async()=>{
 const privateActor=weaponDamageMemory();privateActor.read('characters','caster').visibility='dm';await assert.rejects(roll(privateActor),/Private/);
 const form=weaponDamageMemory();form.read('characters','caster').combat.activeSpellForm={id:'form'};await assert.rejects(roll(form),/current supported character body/);
 const owner=weaponDamageMemory();await assert.rejects(recordAttackRoll({...owner.rollDeps,userUid:'owner',options:{weaponDamage:baseWeaponChoice}}),/Only the current room DM/);
});
