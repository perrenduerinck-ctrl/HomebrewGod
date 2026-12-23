import test from 'node:test';
import assert from 'node:assert/strict';
import {controlledCantripMemory} from './fixtures/controlled-cantrips.mjs';
import {recordAttackRoll} from '../combat/attackRollPersistence.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {recordGuidedSpellDecision} from '../spells/guidedSpellPersistence.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {validControlledSpellAttack,assertControlledSpellAttackReceipt} from '../spells/controlledSpellAttacks.js';
import {validSpellOutcomeProtocol as publishedProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';
const state=f=>f.read('characters','caster').combat;
const attack=f=>state(f).spellOutcomes.find(row=>row.id.startsWith('controlled-attack-'));
const roll=(f,random=()=>.5)=>recordAttackRoll({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:attack(f).id,unitId:'target-token',options:{armorClass:10,nearbyThreat:false},random});
const apply=f=>applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:attack(f).id,context:{worldTime:f.read().worldTime}});
async function held(level=1){const f=controlledCantripMemory('produce-flame',{level});await f.pay();await f.activate();f.nextTurn('target-token');f.nextTurn('caster-token');return f;}
const hurl=(f,extra={})=>f.command({targetTokenId:'target-token',reviewedDistanceFeet:20,...extra});

for(const [level,formula] of [[1,'1d8'],[5,'2d8'],[11,'3d8'],[17,'4d8']])test('level '+level+' holds a light, retains original statistics and hurls '+formula+' through saved attack/HP processing',async()=>{
 const f=await held(level);assert.deepEqual(getSpellBehavior(f.spell).errors,[]);assert.equal(state(f).spellOutcomes[0].guided.mode.mode.control.attack.capture.formula,formula);
 f.read('characters','caster').level=20;f.read('characters','caster').abilities.scores.cha=1;
 await hurl(f);const request=attack(f);assert.equal(request.attack.bonus,7);assert.equal(request.damage[0].formula,formula);assert(isSpellOutcomeRequest(request));assert(validControlledSpellAttack(request));assert.equal(publishedProtocol(request),false);assert.equal(state(f).spellOutcomes.find(row=>row.id==='controlled-cast').guided.status,'completed');assert.equal(f.read('combatTurns','caster-token').actionsRemaining,0);
 const recorded=await roll(f);assert.equal(recorded.roll.outcome,'hit');const before=f.read('characters','enemy').combat.currentHp;await apply(f);assert.equal(f.read('characters','enemy').combat.currentHp,before-request.damage[0].total+2); // existing target has 2 temporary HP
 assert.equal(request.controlledAttackUse.characterLevel,level);assert.equal(attack(f).status,'applied');assert.equal((await hurl(f)).alreadyRecorded,true);assert.equal(f.read().controlledCantripEvents.length,1);assert.equal(f.read('characters','caster').magic.slotUsage,undefined);
});
test('initial hurl uses the original casting action, closes the flame and cannot be retargeted on replay',async()=>{
 const f=controlledCantripMemory('produce-flame',{level:5,modeId:'hurl-now'});await f.pay();const decision={outcome:'resolved',targetTokenId:'target-token',reviewedDistanceFeet:20};await f.activate(decision);
 assert.equal(state(f).spellOutcomes.find(row=>row.id==='controlled-cast').guided.status,'completed');assert.equal(f.read().controlledCantripEvents[0].cost,'free');assert.equal(f.read('combatTurns','caster-token').actionsRemaining,0);assert.equal(attack(f).controlledAttackUse.initial,true);
 assert.equal((await f.activate(decision)).changed,false);await assert.rejects(f.activate({...decision,targetTokenId:'ally-token'}),/different target/);await roll(f);await apply(f);assert.equal(attack(f).status,'applied');
});
test('a missed hurl still spends and ends the light; critical fire dice and fire resistance share ordinary damage rules',async()=>{
 const miss=await held();await hurl(miss);await roll(miss,()=>0);await apply(miss);assert.equal(miss.read('characters','enemy').combat.currentHp,30);assert.equal(state(miss).spellOutcomes.find(row=>row.id==='controlled-cast').guided.status,'completed');
 const critical=await held(5);critical.read('characters','enemy').damageResistances=['fire'];await hurl(critical);const damage=attack(critical).damage[0];const result=await roll(critical,()=>.999);assert.equal(result.roll.outcome,'critical');await apply(critical);assert.equal(critical.read('characters','enemy').combat.currentHp,30-Math.floor((damage.total+damage.criticalBonus)/2)+2);
});
test('private, relinked, distant, stale and incapacitated hurls fail without another action or queued damage',async()=>{
 for(const edit of [f=>f.read('tokens','target-token').visibility='dm',f=>f.read('tokens','target-token').linkedCharacterId='missing',f=>f.read('characters','caster').conditions=['incapacitated'],f=>f.read().worldTime+=600]){const f=await held();edit(f);await assert.rejects(hurl(f));assert.equal(attack(f),undefined);assert.equal(f.read().controlledCantripEvents,undefined);}
 const far=await held();await assert.rejects(hurl(far,{reviewedDistanceFeet:31}),/30-foot/);await assert.rejects(hurl(far,{reviewedCharacterLevel:20}),/original caster/);await assert.rejects(hurl(far,{userUid:'owner'}),/Only the current room DM/);assert.equal(attack(far),undefined);
});
test('forged, stripped and changed damage cannot bypass the protected spent-flame receipt',async()=>{
 const f=await held();await hurl(f);attack(f).damage[0].total++;await assert.rejects(roll(f),/awaiting a roll|receipt/);assert.equal(f.read('characters','enemy').combat.currentHp,30);
 const stripped=await held();await hurl(stripped);const strippedRequest=attack(stripped);delete strippedRequest.controlledAttackUse;delete strippedRequest.capabilities;strippedRequest.schemaVersion=1;await assert.rejects(roll(stripped),/lost its controlled attack/);
 const changed=await held();await hurl(changed);const request=attack(changed);request.damage[0].rolls=[6];request.damage[0].total=6;assert.throws(()=>assertControlledSpellAttackReceipt(changed.read(),request,{sourceActorKey:'characters:caster'}),/protected attack receipt/);
 const moved=await held();await hurl(moved);moved.read('tokens','target-token').x++;await assert.rejects(roll(moved),/positions changed/);
});
test('queue pruning cannot overwrite another result or leave a hurled flame active',async()=>{
 const f=await held();const original=state(f).spellOutcomes[0];const settled=Array.from({length:9},(_,i)=>{const row=structuredClone(original);row.id=row.guided.id='old-'+i;row.guided.status='completed';row.guided.decisions.push({commandId:'old-end-'+i,byUid:'dm',outcome:'end',summary:'Old retained effect ended.',atMillis:1});return row;});state(f).spellOutcomes=[...settled,original];await hurl(f);assert.equal(state(f).spellOutcomes.filter(row=>row.id==='controlled-cast').length,1);assert.equal(state(f).spellOutcomes.find(row=>row.id==='controlled-cast').guided.status,'completed');assert.equal(state(f).spellOutcomes.at(-1).controlledAttackUse.castId,'controlled-cast');
});
test('an initial hurl recast replaces a previous held flame while retaining both paid histories',async()=>{
 const f=await held();await f.pay(f.create({id:'second-cast',declaration:{modeId:'hurl-now',intent:'Hurl immediately.',targets:'The actual target.'}}));await recordGuidedSpellDecision({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'second-cast',commandId:'second-initial',outcome:'resolved',summary:'Hurl at the actual target after reviewing its range.',reviewedRules:true,targetTokenId:'target-token',reviewedDistanceFeet:20});assert.equal(state(f).spellOutcomes.find(row=>row.id==='controlled-cast').guided.status,'completed');assert.equal(state(f).spellOutcomes.find(row=>row.id==='second-cast').guided.status,'completed');assert.equal(attack(f).controlledAttackUse.castId,'second-cast');
});

test('ordinary nonconcentration play preserves another spell and explicit expiry ends the old light',async()=>{
 const f=controlledCantripMemory('produce-flame',{level:1});f.read('characters','caster').combat.concentration={spellId:'bless',startedAtMillis:123};await f.pay();await f.activate();assert.equal(state(f).concentration.spellId,'bless');f.read().worldTime=700;await recordGuidedSpellDecision({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'controlled-cast',sync:true});assert.equal(state(f).spellOutcomes[0].guided.status,'expired');assert.equal(state(f).concentration.spellId,'bless');
});
test('fire immunity and a manual special-target ending preserve actual HP and retained source history',async()=>{
 const f=await held();f.read('characters','enemy').damageImmunities=['fire'];await hurl(f);await roll(f);await apply(f);assert.equal(f.read('characters','enemy').combat.currentHp,30);
 const manual=await held();await manual.command({operation:'manual-hurl',summary:'The DM recorded the actual unusual target, external attack and fire damage, applied the ordinary HP controls, and removed the held light.'});assert.equal(state(manual).spellOutcomes[0].guided.status,'completed');assert.equal(attack(manual),undefined);assert.equal(manual.read().controlledCantripEvents[0].cost,'action');
});
test('forged prepayment scaling and unknown original levels cannot silently acquire automatic damage',async()=>{
 const f=controlledCantripMemory('produce-flame'),bad=f.create();bad.guided.mode.mode.control.attack.capture={characterLevel:20,formula:'4d8'};await assert.rejects(f.pay(bad),/named spell effect changed/);assert.equal(state(f).spellOutcomes.length,0);
 const unknown=controlledCantripMemory('produce-flame');delete unknown.read('characters','caster').level;await unknown.pay();await unknown.activate();unknown.nextTurn('target-token');unknown.nextTurn('caster-token');await assert.rejects(hurl(unknown),/actual cantrip level/);assert.equal(attack(unknown),undefined);await hurl(unknown,{reviewedCharacterLevel:5});assert.equal(attack(unknown).damage[0].formula,'2d8');assert.equal(unknown.read().controlledCantripEvents.length,1);
});
test('a harmful hurl cannot bypass an unresolved charm source by starting as a held light',async()=>{
 const f=await held();f.read('characters','caster').conditions=['charmed'];await assert.rejects(hurl(f),/charm source/i);assert.equal(attack(f),undefined);assert.equal(f.read().controlledCantripEvents,undefined);
});

test('cantrip scaling uses total multiclass progression rather than a stale root level or one class level',async()=>{
 const f=controlledCantripMemory('produce-flame',{level:1});f.read('characters','caster').classProgression=[{classId:'warlock',level:2},{classId:'druid',level:3}];await f.pay();assert.equal(state(f).spellOutcomes[0].guided.mode.mode.control.attack.capture.characterLevel,5);assert.equal(state(f).spellOutcomes[0].guided.mode.mode.control.attack.capture.formula,'2d8');
});
