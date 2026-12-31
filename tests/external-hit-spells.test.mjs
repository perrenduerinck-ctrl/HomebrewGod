import test from 'node:test';
import assert from 'node:assert/strict';
import {externalHitSpellMemory} from './fixtures/external-hit-spells.mjs';
import {weaponHitSpellMemory} from './fixtures/weapon-hit-spells.mjs';
import {captureExternalHitTrigger} from '../spells/spellExternalHitTrigger.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {recordGuidedSpellDecision} from '../spells/guidedSpellPersistence.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {validAfterHitBonusCapture,validBurningHitCapture,validEnsnaringHitCapture} from '../spells/spellAfterHitCapture.js';
import {createAfterHitBonusEntry} from '../spells/spellAfterHitBonus.js';
import {weaponHitSpellEffectId} from '../spells/spellWeaponHitSpellPersistence.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {readExternalHitResolutions} from '../spells/spellHitExternalRecords.js';
import {resolveHitSpellTurn} from '../spells/spellHitTurnPersistence.js';
import {hitTurnEventIdentity} from '../spells/spellHitTurnTiming.js';
import {resolveEnsnaringEscape} from '../spells/spellEnsnaringEscapePersistence.js';
import {captureEnsnaringEscapeReview} from '../spells/spellEnsnaringEscape.js';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';
const resolution={version:1,damage:12,concentrationOutcome:'resolved-with-original-hit',summary:'The DM resolved the actual full initial hit including applicable fire, separate defenses and one combined concentration event through normal controls.',effectsReviewed:true};
const decide=(f,extra={})=>recordGuidedSpellDecision({...f.deps,sourceKind:f.sourceKind||'characters',sourceActorId:'caster',requestId:'hit-spell-cast',commandId:'external-hit-approved',outcome:'ongoing',summary:'The actual original hit and immediate spell timing were reviewed by the DM.',reviewedRules:true,random:()=>0,hitSpellExternalResolution:resolution,...extra});
const request=f=>f.actor()[f.sourceField].spellOutcomes.find(r=>r.id==='hit-spell-cast');
const effect=async f=>{const id=await weaponHitSpellEffectId(request(f),f.deps.roomCode);return normalizeEffectInstance({...f.read('effects',id),id});};
const snapshot=f=>structuredClone([...f.store]);
async function paid(spellId='searing-smite',options={}){const f=await externalHitSpellMemory(spellId,options),victim=f.read('characters','enemy');victim.abilities={scores:{str:10,con:10}};victim.size='medium';victim.combat={...victim.combat,currentHp:88,maxHp:100,temporaryHp:0,pendingConcentrationChecks:[{id:'original-combined-hit',damage:12,dc:10}],concentration:{spellId:'victim-focus',startedAtMillis:5}};f.actor()[f.sourceField].concentration={spellId:'unrelated-focus',startedAtMillis:55};await f.pay();return f;}

for(const sourceKind of ['characters','monsters'])for(const spellId of ['searing-smite','ensnaring-strike'])test(sourceKind+' '+spellId+' pays one upcast Bonus and records external initial damage without another HP/save/attack',async()=>{
 const f=await paid(spellId,{sourceKind,slotLevel:3}),before=structuredClone(f.read('characters','enemy'));assert.equal(f.read().weaponHitReceipts,undefined);assert.equal(f.actor()[f.sourceField].spellOutcomes.length,1);await decide(f);assert.equal(f.read('characters','enemy').combat.currentHp,88);assert.deepEqual(f.read('characters','enemy').combat.pendingConcentrationChecks,before.combat.pendingConcentrationChecks);
 const cap=(await effect(f)).spell.afterHitSpell;assert.equal(cap.version,spellId==='searing-smite'?3:4);assert.equal(cap.trigger.method,'dm-reviewed-hit');assert.equal(Object.hasOwn(cap.trigger,'recordedAtMillis'),false);assert.deepEqual(cap.externalResolution,resolution);assert.deepEqual(normalizeEffectInstance(serializeEffectInstance(await effect(f))).spell.afterHitSpell,cap);assert.equal(readExternalHitResolutions(f.read()).length,1);assert.equal(f.read().weaponHitReceipts,undefined);
 if(sourceKind==='characters')assert.equal(f.actor().magic.slotUsage.normal[3],1);else assert.equal(f.actor().spellcasting.slotPools[3].used,1);assert.equal(f.read('combatTurns','caster-token').actionsRemaining,0);assert.equal(f.read('combatTurns','caster-token').bonusActionsRemaining,0);assert.equal(f.actor()[f.sourceField].concentration.spellId,spellId==='searing-smite'?'unrelated-focus':spellId);assert.equal(request(f).guided.status,'active');
 const after=snapshot(f);assert.equal((await decide(f)).changed,false);assert.deepEqual(snapshot(f),after);await assert.rejects(decide(f,{hitSpellExternalResolution:{...resolution,damage:13}}),/different external/);assert.deepEqual(snapshot(f),after);
});

test('unarmed critical Searing is a distinct reviewed trigger and cannot be converted into a protected weapon bonus',async()=>{
 const f=await paid('searing-smite',{slotLevel:2,externalHit:{attackKind:'unarmed',hitKind:'critical'}});await decide(f);const cap=(await effect(f)).spell.afterHitSpell;assert(validBurningHitCapture(cap));assert.equal(validAfterHitBonusCapture(cap),false);assert.equal(cap.trigger.attackKind,'unarmed');assert.equal(cap.trigger.hitKind,'critical');assert.throws(()=>createAfterHitBonusEntry(request(f),{effectId:'forged-bonus'}),/original hit spell|captured save DC/);
 const wrong=await externalHitSpellMemory('ensnaring-strike',{externalHit:{attackKind:'unarmed'}});assert.throws(()=>wrong.create(),/requires a weapon/);
});

test('external Searing later uses the original slot and fire-before-save cleanup, preserving the original recorded hit and other concentration',async()=>{
 const f=await paid('searing-smite',{sourceKind:'monsters',slotLevel:2});await decide(f);const e=await effect(f);f.nextTurn('target-token');const d={...f.deps,effectId:e.id,commandId:'external-burning-turn',expectedEvent:hitTurnEventIdentity(e,f.read()),reviewedRules:true,random:()=>.99},result=await resolveHitSpellTurn(d);assert.equal(result.receipt.damage,12);assert.equal(result.receipt.passed,true);assert.equal(f.read('characters','enemy').combat.currentHp,76);assert.equal(f.read('characters','enemy').combat.pendingConcentrationChecks.length,2);assert.equal(f.read('effects',e.id),undefined);assert.equal(request(f).guided.status,'completed');assert.equal(f.actor().spellcasting.concentration.spellId,'unrelated-focus');assert.equal(f.actor().spellcasting.slotPools[2].used,1);assert.equal(readExternalHitResolutions(f.read()).length,1);assert.equal((await resolveHitSpellTurn(d)).alreadyResolved,true);
});

test('a monster-cast external Ensnaring uses its own concentration, piercing and victim/helper Action cleanup',async()=>{
 const f=await paid('ensnaring-strike',{sourceKind:'monsters',slotLevel:2,externalHit:{attackType:'ranged'}});await decide(f);const e=await effect(f);assert(validEnsnaringHitCapture(e.spell.afterHitSpell));f.nextTurn('target-token');await resolveHitSpellTurn({...f.deps,effectId:e.id,commandId:'external-ensnaring-turn',expectedEvent:hitTurnEventIdentity(e,f.read()),reviewedRules:true,random:()=>.5});assert.equal(f.read('characters','enemy').combat.currentHp,80);assert.equal(f.read().afterHitSpellEvents[0].save,null);f.nextTurn('ally-token');await resolveEnsnaringEscape({...f.deps,effectId:e.id,escaperTokenId:'ally-token',commandId:'external-helper',total:30,note:'The actual helper is within reach and uses its own Action; the DM verified the full STR Athletics total.',confirmed:true,review:captureEnsnaringEscapeReview(e,f.read(),f.read('tokens','ally-token'),f.read('tokens','target-token'))});assert.equal(f.actor().spellcasting.concentration,null);assert.equal(request(f).guided.status,'completed');assert.equal(f.read('combatTurns','ally-token').actionsRemaining,0);assert.equal(f.read('effects',e.id),undefined);
});

test('a successful initial external Ensnaring save ends only its original concentration and keeps the external ruling',async()=>{
 const f=await paid('ensnaring-strike',{sourceKind:'monsters'});await decide(f,{random:()=>.99});assert.equal(request(f).guided.status,'completed');assert.equal(f.actor().spellcasting.concentration,null);assert.equal(f.read('effects',await weaponHitSpellEffectId(request(f),f.deps.roomCode)),undefined);assert.equal(readExternalHitResolutions(f.read()).length,1);assert.equal(f.read().afterHitInitialSaves[0].passed,true);assert.equal(f.read('characters','enemy').combat.currentHp,88);
});

test('missing damage/concentration review, altered facts, private bodies and non-DM approvals reject atomically',async()=>{
 for(const change of [(f,d)=>d.hitSpellExternalResolution=undefined,(f,d)=>d.hitSpellExternalResolution={...resolution,effectsReviewed:false},(f,d)=>d.hitSpellExternalResolution={...resolution,damage:-1},(f,d)=>d.hitSpellExternalResolution={...resolution,concentrationOutcome:'not-needed'},(f,d)=>d.userUid='owner',(f,d)=>f.read('tokens','target-token').linkedCharacterId='ally',(f,d)=>f.read('characters','enemy').visibility='dm',(f,d)=>f.read().currentMap.id='other']){
  const f=await paid(),d={hitSpellExternalResolution:resolution};change(f,d);const before=snapshot(f);await assert.rejects(decide(f,d));assert.deepEqual(snapshot(f),before);
 }
});

test('a named already-applied protected hit remains bound to its final target and outcome and cannot be recaptured if it already includes Smite',async()=>{
 const f=await weaponHitSpellMemory();f.read('characters','enemy').combat.temporaryHp=0;await applySpellOutcome({...f.applyDeps,requestId:f.request.id});const input={profile:getSpellBehavior(f.spell).weaponHitSpell,sourceToken:f.caster,targetToken:f.target,room:f.read(),requests:f.read('characters','caster').combat.spellOutcomes,requestId:f.request.id,opportunityId:'actual-saved-hit',hitKind:'hit',attackType:'melee',attackKind:'weapon',immediateHitReviewed:true,originalCostReviewed:true,note:'The original protected hit was applied; the DM will add and record its actual initial fire once.'};const trigger=captureExternalHitTrigger(input);await f.pay(f.create({weaponHitSpellTrigger:trigger}));const beforeHp=f.read('characters','enemy').combat.currentHp;await decide(f);assert.equal(f.read('characters','enemy').combat.currentHp,beforeHp);assert.equal(f.original().weaponHitBonuses,undefined);assert.equal(f.read().weaponHitReceipts.length,1);
 for(const change of [i=>i.hitKind='critical',i=>i.targetToken={...i.targetToken,linkedCharacterId:'ally'},i=>i.requests[0].status='pending',i=>i.requests[0].attackRolls['target-token'].outcome='miss']){const clone=structuredClone(input);change(clone);assert.throws(()=>captureExternalHitTrigger(clone));}
});

test('a second cast cannot pay for the same external opportunity after its original ruling',async()=>{
 const f=await paid();await decide(f);f.nextTurn('target-token');f.nextTurn('caster-token');const second=f.create({id:'duplicate-external-cast'}),before=snapshot(f);await assert.rejects(f.pay(second),/already has its original/);assert.deepEqual(snapshot(f),before);
});

test('unknown original external spell DC has a real DM entry while known DCs and capture versions remain protected',async()=>{
 for(const spellId of ['searing-smite','ensnaring-strike']){
  const f=await paid(spellId,{unknownSaveDc:true});assert.equal(request(f).guided.castingStats.saveDc,null);const before=snapshot(f);await assert.rejects(decide(f));assert.deepEqual(snapshot(f),before);await decide(f,{hitSpellReview:{saveDc:12}});const cap=(await effect(f)).spell.afterHitSpell;assert.equal(cap.saveDc,12);assert.equal(request(f).guided.castingStats.saveDc,null);const forged={...cap,version:spellId==='searing-smite'?1:2};assert.equal(validAfterHitBonusCapture(forged),false);assert.equal(validEnsnaringHitCapture(forged),false);
 }
 const known=await paid();const before=snapshot(known);await assert.rejects(decide(known,{hitSpellReview:{saveDc:1}}),/original hit spell DC/);assert.deepEqual(snapshot(known),before);
});

test('an already captured Searing hit cannot be relabeled as an external fresh bonus, and blank hit labels cannot declare one',async()=>{
 const f=await weaponHitSpellMemory();await f.pay();await decide(f);await applySpellOutcome({...f.applyDeps,requestId:f.request.id});const input={profile:getSpellBehavior(f.spell).weaponHitSpell,sourceToken:f.caster,targetToken:f.target,room:f.read(),requests:f.read('characters','caster').combat.spellOutcomes,requestId:f.request.id,opportunityId:'same-original-hit',hitKind:'hit',attackType:'melee',attackKind:'weapon',immediateHitReviewed:true,originalCostReviewed:true,note:'The actual just-applied hit cannot receive another copy of its already captured original Searing.'};assert.throws(()=>captureExternalHitTrigger(input),/already captured/);assert.throws(()=>captureExternalHitTrigger({...input,requestId:'',opportunityId:'   '}),/hit.*label|eligible hit/);
});

test('external lasting effects require their protected original ruling before later damage and normal expiration preserves it',async()=>{
 const f=await paid();await decide(f);const e=await effect(f);f.nextTurn('target-token');const saved=f.read().afterHitExternalResolutions;f.read().afterHitExternalResolutions=[];const before=snapshot(f);await assert.rejects(resolveHitSpellTurn({...f.deps,effectId:e.id,expectedEvent:hitTurnEventIdentity(e,f.read()),commandId:'missing-ruling-tick',reviewedRules:true}),/protected external/);assert.deepEqual(snapshot(f),before);f.read().afterHitExternalResolutions=saved;f.read().worldTime=e.duration.expiresAtWorldTime;await f.deps.runTransaction(f.deps.db,async tx=>{const prepared=await prepareConditionMutation(tx,{...f.deps,record:e,remove:true,automaticReason:'world-time-expired'});prepared.write();tx.delete('rooms/PROJECTILES/effects/'+e.id);});assert.equal(readExternalHitResolutions(f.read()).length,1);assert.equal(f.read('characters','enemy').combat.effectConditions[e.id],undefined);assert.equal(f.actor().combat.concentration.spellId,'unrelated-focus');
});
