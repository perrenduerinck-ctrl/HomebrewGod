import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponHitSpellMemory} from './fixtures/weapon-hit-spells.mjs';
import {recordGuidedSpellDecision} from '../spells/guidedSpellPersistence.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {isSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {assertWeaponHitReceipt,appendWeaponHitSpellReceipt} from '../combat/weaponHitDamage.js';
import {validWeaponCantripRequest} from '../spells/weaponCantrips.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {weaponHitSpellEffectId} from '../spells/spellWeaponHitSpellPersistence.js';
import {resolveHitSpellTurn} from '../spells/spellHitTurnPersistence.js';
import {hitTurnEventIdentity} from '../spells/spellHitTurnTiming.js';
import {commandWeaponCantripBoom} from '../spells/weaponCantripBoomPersistence.js';
import {commandWeaponCantripLeap} from '../spells/weaponCantripLeapPersistence.js';
import {chargedProjectilePosition} from '../spells/chargedProjectiles.js';

const approve=(f,extra={})=>recordGuidedSpellDecision({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'hit-spell-cast',commandId:'approve-blade-smite',outcome:'ongoing',summary:'The DM confirmed the actual protected melee weapon cantrip hit and immediate spell timing.',reviewedRules:true,random:()=>.5,...extra});
const apply=f=>applySpellOutcome({...f.applyDeps,requestId:f.request.id});
const hp=f=>f.read('characters','enemy').combat;
async function paid(kind,extra={}){const f=await weaponHitSpellMemory('searing-smite',{weaponCantrip:kind,...extra});Object.assign(hp(f),{currentHp:100,maxHp:100,temporaryHp:0,concentration:{spellId:'target-focus',startedAtMillis:5}});f.read('characters','caster').combat.concentration={spellId:'bless',startedAtMillis:55};await f.pay();return f;}

for(const kind of ['booming-blade','green-flame-blade'])test(kind+' appends a paid upcast Smite to the protected original weapon hit and applies one combined concentration event',async()=>{
 const f=await paid(kind,{slotLevel:3}),before=structuredClone(f.original());await approve(f);const hit=f.original();
 assert(validWeaponCantripRequest(hit));assert(isSpellOutcomeRequest(hit));assert.deepEqual(hit.damage,before.damage);assert.deepEqual(hit.weaponCantrip,before.weaponCantrip);assert.deepEqual(hit.attackRolls,before.attackRolls);assertWeaponHitReceipt(f.read(),hit,{sourceActorKey:'characters:caster'});
 assert.equal(hit.weaponHitBonuses.entries[0].damage.total,12);assert.equal(hp(f).currentHp,100);const result=await apply(f);assert.equal(result.results[0].damage,24);assert.equal(hp(f).currentHp,76);assert.equal(hp(f).pendingConcentrationChecks.length,1);assert.equal(hp(f).pendingConcentrationChecks[0].damage,24);
 assert.equal(f.read('characters','caster').magic.slotUsage.normal[3],1);assert.equal(f.read('combatTurns','caster-token').actionsRemaining,0);assert.equal(f.read('combatTurns','caster-token').bonusActionsRemaining,0);assert.equal(f.read('combatTurns','caster-token').attackActionStarted,false);assert.equal(f.read('characters','caster').combat.concentration.spellId,'bless');assert.equal((await apply(f)).alreadyApplied,true);
 const event=kind==='booming-blade'?f.read().spellWeaponCantripBooms[0]:f.read().spellWeaponCantripLeaps[0];assert.equal(event.status,'pending');assert.deepEqual(event.capture,before.weaponCantrip.followUp);
});

test('critical weapon, cantrip and initial Searing dice double once, with distinct spell and weapon defenses',async()=>{
 for(const kind of ['booming-blade','green-flame-blade']){
  const f=await paid(kind,{slotLevel:2,random:()=>.99});await approve(f,{random:()=>.99});assert.equal(getSpellTargetAmounts(f.original(),'target-token').damage,55);await apply(f);assert.equal(hp(f).currentHp,45);assert.equal(hp(f).pendingConcentrationChecks.length,1);assert.equal(hp(f).pendingConcentrationChecks[0].damage,55);
  const resistant=await paid(kind);resistant.read('characters','enemy').damageResistances=['fire'];await approve(resistant);await apply(resistant);assert.equal(hp(resistant).currentHp,kind==='booming-blade'?86:89);
 }
});

test('modified weapon-cantrip base, follow-up, roll, target or captured Smite cannot replace a protected pending hit',async()=>{
 for(const change of [r=>r.damage[1].total++,r=>r.weaponCantrip.followUp.roll.total++,r=>r.attackRolls['target-token'].outcome='critical',r=>r.targets[0].characterId='ally',r=>r.weaponHitBonuses.entries[0].damage.total++]){
  const f=await paid('booming-blade');await approve(f);const before=structuredClone(f.original());change(f.original());const snapshot=structuredClone([...f.store]);await assert.rejects(apply(f));assert.deepEqual([...f.store],snapshot);assert.throws(()=>appendWeaponHitSpellReceipt(f.read(),before,f.original(),{sourceActorKey:'characters:caster'}));assert.equal(hp(f).currentHp,100);
 }
});

test('Searing cleanup after a cantrip leaves its independent Booming movement or Green-Flame leap usable without another Smite',async()=>{
 for(const kind of ['booming-blade','green-flame-blade']){
  const f=await paid(kind);await approve(f);await apply(f);await approve(f,{commandId:'end-blade-burning',outcome:'end',summary:'The DM ended only the original burning; the independent blade follow-up still remains.'});
  const before=structuredClone(f.read('characters','caster').magic),turn=structuredClone(f.read('combatTurns','caster-token'));
  if(kind==='booming-blade'){
   const event=f.read().spellWeaponCantripBooms[0];f.read('tokens','target-token').x+=5;
   const result=await commandWeaponCantripBoom({...f.deps,declaration:{commandId:'blade-follow-up',eventId:event.id,sourceActorId:'caster',operation:'queue',distanceFeet:5,willing:true,beforeExpiry:true,sameBody:true,overlapReviewed:true,expectedTarget:chargedProjectilePosition(f.read('tokens','target-token')),note:'The victim willingly traveled five feet before the original caster next turn.'}});
   await applySpellOutcome({...f.applyDeps,requestId:result.requestId});assert.equal(hp(f).currentHp,74);assert.equal(f.read().spellWeaponCantripBooms[0].status,'resolved');
  }else{
   const event=f.read().spellWeaponCantripLeaps[0],result=await commandWeaponCantripLeap({...f.deps,declaration:{commandId:'blade-follow-up',eventId:event.id,sourceActorId:'caster',operation:'queue',targetTokenId:'ally-token',expectedSource:chargedProjectilePosition(f.read('tokens','caster-token')),expectedPrimary:chargedProjectilePosition(f.read('tokens','target-token')),expectedSecondary:chargedProjectilePosition(f.read('tokens','ally-token')),distanceFeet:5,reviewedFacts:true,note:'The caster sees this other physical creature within five feet of the original victim.'}});
   await applySpellOutcome({...f.applyDeps,requestId:result.requestId});assert.equal(f.read('characters','ally').combat.currentHp,21);assert.equal(f.read().spellWeaponCantripLeaps[0].status,'resolved');
  }
  assert.deepEqual(f.read('characters','caster').magic,before);assert.deepEqual(f.read('combatTurns','caster-token'),turn);assert.equal(f.original().weaponHitBonuses.entries.length,1);
 }
});

test('a saved blade hit blocks premature periodic fire, then uses the original Searing deadline and successful-save cleanup',async()=>{
 const f=await paid('booming-blade');hp(f).savingThrows={con:0};f.read('characters','enemy').abilities={scores:{con:10}};await approve(f);const request=f.read('characters','caster').combat.spellOutcomes.find(r=>r.id==='hit-spell-cast'),id=await weaponHitSpellEffectId(request,f.deps.roomCode);f.nextTurn('target-token');let effect=normalizeEffectInstance({...f.read('effects',id),id});const d={...f.deps,effectId:id,expectedEvent:hitTurnEventIdentity(effect,f.read()),commandId:'blade-burning-turn',reviewedRules:true,random:()=>.99};await assert.rejects(resolveHitSpellTurn(d),/original recorded weapon hit/);assert.equal(hp(f).currentHp,100);await apply(f);await resolveHitSpellTurn(d);assert.equal(hp(f).currentHp,78);assert.equal(f.read('effects',id),undefined);assert.equal(f.read().spellWeaponCantripBooms.length,1);assert.equal(f.read('characters','caster').combat.concentration.spellId,'bless');
});
