import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponCantripMemory} from './fixtures/weapon-cantrips.mjs';
import {getSpellBehavior,validateSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {recordAttackRoll} from '../combat/attackRollPersistence.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {getSpellTargetAmounts,isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {validWeaponCantripRequest,getWeaponCantripProfile,weaponCantripLimitations} from '../spells/weaponCantrips.js';
import {createFreshActionEconomy,applyActionEconomyCommand} from '../combat/actionEconomy.js';
import {isInterruptibleSpellCast,castInterruptionSignature} from '../combat/castInterruptions.js';
import {validSpellOutcomeProtocol as publishedProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';
const target='target-token',saved=m=>m.read('characters','caster').combat.spellOutcomes[0];
for(const kind of ['booming-blade','green-flame-blade'])test(kind+' captures the actual weapon and class source, rolls one attack and applies only its initial damage',async()=>{
 const m=weaponCantripMemory({kind}),request=m.create(),before=structuredClone(m.source);assert.equal(getSpellBehavior(m.spell).supported,false);assert.deepEqual(validateSpellBehavior(m.spell),[]);assert(validWeaponCantripRequest(request));assert(isSpellOutcomeRequest(request));assert.equal(publishedProtocol(request),false);assert(isInterruptibleSpellCast(request));assert.deepEqual(m.source,before);assert.equal(request.attack.bonus,6);assert.equal(request.weaponCantrip.ability,'cha');assert.equal(request.weaponCantrip.modifier,4);assert.equal(request.damage[0].formula,'1d6+3');assert.equal(request.damage[1].formula,'1d8');assert.match(request.notes,/manual resolution/);
 await m.pay(request);assert.equal(m.read('characters','enemy').combat.currentHp,30);assert.equal(m.read('characters','caster').combat.concentration,undefined);assert.equal(m.read('characters','caster').magic.slotUsage,undefined);
 await assert.rejects(applySpellOutcome(m.applyDeps),/weapon target/);await recordAttackRoll(m.rollDeps);const result=await applySpellOutcome(m.applyDeps);assert.equal(result.results[0].damage,12);assert.equal(m.read('characters','enemy').combat.currentHp,20);assert.match(result.results[0].notes,/manual resolution/);assert.equal(m.read().weaponHitReceipts.length,1);assert.equal(m.read('characters','caster').equipment.items[0].damageDice,'1d6');
});
test('character-level scaling covers levels one, five, eleven and seventeen, and criticals double both initial dice packets only',async()=>{
 for(const [level,extra]of [[1,0],[4,0],[5,1],[10,1],[11,2],[16,2],[17,3],[20,3]]){const m=weaponCantripMemory({level}),request=m.create();assert.equal(request.damage.length,extra?2:1);assert.equal(request.damage[1]?.formula,extra?extra+'d8':undefined);const amount=getSpellTargetAmounts(request,target,{[target]:{outcome:'critical'}});assert.equal(amount.damage,11+extra*10);}
 const m=weaponCantripMemory({level:1});await m.pay();await recordAttackRoll({...m.rollDeps,options:{externalOutcome:'miss'}});const result=await applySpellOutcome(m.applyDeps);assert.equal(result.results[0].damage,0);assert.equal(m.read('characters','enemy').combat.currentHp,30);
});
test('weapon and spell packets use separate conditional defenses and separate DM adjustments',()=>{
 const m=weaponCantripMemory(),request=m.create(),ward={id:'ward',type:'buff',modifiers:[{kind:'scoped-damage-resistance',mode:'set',attackCategory:'weapon',damageType:'bludgeoning'},{kind:'damage-resistance',mode:'set',attackCategory:'spell',damageType:'thunder'}]},decisions={[target]:{outcome:'hit'}};
 assert.equal(getSpellTargetAmounts(request,target,decisions,{}, {},{effects:[ward]}).damage,5);assert.equal(getSpellTargetAmounts(request,target,{[target]:{outcome:'hit',adjustment:'immune'}}).damage,5);assert.equal(getSpellTargetAmounts(request,target,{[target]:{outcome:'hit',spellAdjustment:'immune'}}).damage,7);
});
test('weapon enchantments use their current actual statistics at payment and remain captured after the hit',async()=>{
 const m=weaponCantripMemory({enchanted:true}),request=m.create();assert.equal(request.damage[0].formula,'1d8+5');assert.equal(request.weaponCantrip.weapon.magical,true);assert.equal(request.attack.bonus,8);await m.pay(request);await recordAttackRoll(m.rollDeps);m.read().worldTime=200;m.read('characters','caster').equipment.items[0].equipped=false;await applySpellOutcome(m.applyDeps);assert.equal(m.read('characters','enemy').combat.currentHp,17);
 const stale=weaponCantripMemory({enchanted:true}),old=stale.create();stale.read().worldTime=160;await assert.rejects(stale.pay(old),/statistics changed/);assert.equal(stale.read('characters','caster').combat.spellOutcomes.length,0);
});
test('changed weapon, selected class, target pose, body, value confirmation and range fail before payment',async()=>{
 for(const change of [m=>{m.source.equipment.items[0].equipped=false;},m=>{m.source.abilities.scores.str=18;},m=>{m.targetToken.x++;},m=>{m.targetToken.visibility='dm';}]){const m=weaponCantripMemory(),request=m.create();change(m);await assert.rejects(m.pay(request),/changed|moved|weapon cantrip|manual/i);assert.equal(m.read('characters','caster').combat.spellOutcomes.length,0);}
 for(const choice of [{distanceFeet:6},{valueConfirmed:false},{holdingConfirmed:false},{reviewed:false},{reviewNote:'short'}]){const m=weaponCantripMemory();assert.throws(()=>m.create({choice:{...m.choice,...choice}}),/held melee weapon/);}
 const m=weaponCantripMemory(),request=m.create();request.weaponCantrip.modifier=20;await assert.rejects(m.pay(request),/class source/);assert.equal(m.read('characters','caster').combat.spellOutcomes.length,0);
});
test('casting spends the spell action once, not a sequence of Extra Attack weapon actions; replay cannot pay it again',async()=>{
 const m=weaponCantripMemory();await m.pay();await assert.rejects(m.pay(m.create()),/already paid/);const turn=createFreshActionEconomy({combatActive:true,currentCombatantId:'caster-token',turnCounter:1,roundNumber:1},'caster-token'),spent=applyActionEconomyCommand(turn,{type:'spell',resource:'action',spellLevel:0,castingKind:'action'});assert.equal(spent.actionsRemaining,0);assert.equal(spent.attacksRemaining,0);
});
test('saved initial hits cannot be forged, retargeted, stripped or rerolled and interruptions bind the weapon profile',async()=>{
 const m=weaponCantripMemory(),request=m.create(),altered=structuredClone(request);altered.weaponCantrip.weapon.itemName='Changed';assert.notEqual(castInterruptionSignature(request),castInterruptionSignature(altered));await m.pay(request);await recordAttackRoll(m.rollDeps);assert((await recordAttackRoll({...m.rollDeps,random:()=>{throw Error('No reroll');}})).alreadyRolled);saved(m).damage[1].total++;await assert.rejects(applySpellOutcome(m.applyDeps),/manual resolution|weapon/);assert.equal(m.read('characters','enemy').combat.currentHp,30);
 const moved=weaponCantripMemory();await moved.pay();moved.targetToken.x++;await assert.rejects(recordAttackRoll(moved.rollDeps),/positions changed/);assert.equal(saved(moved).attackRolls,undefined);
 const relinked=weaponCantripMemory();await relinked.pay();await recordAttackRoll(relinked.rollDeps);saved(relinked).sourceActorKey='characters:ally';await assert.rejects(applySpellOutcome(relinked.applyDeps),/caster changed/);assert.equal(relinked.read('characters','enemy').combat.currentHp,30);
});
test('malformed declared profiles cannot silently spend a plain cast, while explicit manual spell copies retain their behavior',async()=>{
 const m=weaponCantripMemory();await assert.rejects(m.pay(undefined,{outcomeRequest:undefined}),/changed/);const {applyConfirmedSpellCast}=await import('../combat/characterCombatCommands.js');for(const extra of [{healing:[{amount:5}]},{conditions:['poisoned']},{effects:[{type:'condition',id:'poisoned'}]},{damage:[{damageType:'cold'}]}]){const combined={...m.spell,...extra};assert.equal(getWeaponCantripProfile(combined),null);assert(validateSpellBehavior(combined).length);assert.throws(()=>applyConfirmedSpellCast(m.source,combined,{...m.slot,outcomeRequest:m.create()},{worldTime:100}),/changed/);} const bad={...m.spell,duration:'1 hour'};assert.equal(getWeaponCantripProfile(bad),null);assert(validateSpellBehavior(bad).length);const manual={...m.spell,behavior:{version:1,presets:['manual'],params:{}}};assert.equal(getWeaponCantripProfile(manual),null);assert.match(weaponCantripLimitations({kind:'green-flame-blade'}),/secondary creature/);
});
