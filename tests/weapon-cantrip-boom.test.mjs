import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponCantripMemory} from './fixtures/weapon-cantrips.mjs';
import {recordAttackRoll} from '../combat/attackRollPersistence.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {commandWeaponCantripBoom} from '../spells/weaponCantripBoomPersistence.js';
import {captureWeaponCantripBoom,readWeaponCantripBooms,validWeaponCantripBoomRequest,weaponCantripBoomTiming} from '../spells/weaponCantripBoom.js';
import {chargedProjectilePosition} from '../spells/chargedProjectiles.js';
import {isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {isInterruptibleSpellCast} from '../combat/castInterruptions.js';
const event=m=>m.read().spellWeaponCantripBooms[0];
const clock={schemaVersion:1,combatSerial:3,revision:10,activeKey:'characters:caster',participants:{'caster-token':'characters:caster','target-token':'characters:enemy'},tokens:{'characters:caster':{starts:2,ends:1},'characters:enemy':{starts:1,ends:1}}};
async function initial({level=5,critical=false,legacy=false,combat=false,missingClock=false}={}){
 const m=weaponCantripMemory({level});if(combat){m.read().initiativeState={combatActive:true,currentCombatantId:'caster-token',turnCounter:3,initiativeOrder:[{tokenId:'caster-token'},{tokenId:'target-token'}]};if(!missingClock)m.read().spellTurns=structuredClone(clock);}
 const request=m.create();if(legacy){request.weaponCantrip.version=1;delete request.weaponCantrip.movementStamp;delete request.weaponCantrip.followUp;request.capabilities=['weapon-cantrip-v1'];}
 await m.pay(request);await recordAttackRoll({...m.rollDeps,...(critical?{options:{externalOutcome:'critical'}}:{})});await applySpellOutcome(m.applyDeps);return m;
}
function declaration(m,extra={}){return {commandId:'movement-decision',eventId:event(m).id,sourceActorId:'caster',operation:'queue',distanceFeet:5,willing:true,beforeExpiry:true,sameBody:true,overlapReviewed:true,expectedTarget:chargedProjectilePosition(m.read('tokens','target-token')),note:'The target willingly walked five feet before the caster’s next turn; no other copy applies.',...extra};}
const command=(m,d=declaration(m),extra={})=>commandWeaponCantripBoom({...m.deps,declaration:d,...extra});
const apply=(m,extra={})=>applySpellOutcome({...m.applyDeps,requestId:event(m).requestId,...extra});
const ending=(m,operation)=>({commandId:'ending',eventId:event(m).id,sourceActorId:'caster',operation,note:operation==='expire'?'No willing movement triggered the spell before its verified expiry.':'The DM resolved the unsupported movement or body manually; no automatic HP change.',noMissedTrigger:true});

test('a reviewed willing-movement trigger reuses saved thunder without another action, attack, critical or slot',async()=>{
 const m=await initial(),turn=structuredClone(m.read('characters','caster').combat.spellTurnState);assert.equal(event(m).status,'pending');assert.equal(event(m).capture.roll.formula,'2d8');assert.equal(event(m).capture.roll.total,10);assert.equal(m.read('characters','enemy').combat.currentHp,20);
 m.read('tokens','target-token').x+=10;const result=await command(m);assert.equal(result.alreadyApplied,false);assert.equal(event(m).status,'queued');const request=m.read('characters','caster').combat.spellOutcomes.find(row=>row.id===result.requestId);assert(validWeaponCantripBoomRequest(request));assert(isSpellOutcomeRequest(request));assert.equal(isInterruptibleSpellCast(request),false);assert.equal(request.attack,null);assert.equal(request.damage[0].criticalBonus,0);await apply(m);assert.equal(m.read('characters','enemy').combat.currentHp,10);assert.equal(event(m).status,'resolved');assert.deepEqual(m.read('characters','caster').combat.spellTurnState,turn);
});

test('movement damage scales by total character level and is never doubled by the initial critical',async()=>{
 for(const [level,formula,total]of [[1,'1d8',5],[4,'1d8',5],[5,'2d8',10],[11,'3d8',15],[17,'4d8',20],[20,'4d8',20]]){const capture=captureWeaponCantripBoom(level,()=>.5);assert.equal(capture.roll.formula,formula);assert.equal(capture.roll.total,total);}
 const m=await initial({critical:true});assert.equal(event(m).capture.roll.total,10);await command(m);const result=await apply(m);assert.equal(result.results[0].damage,10);
});

test('teleportation, forced travel, too-short distance, unknown timing or body and unreviewed stacking cannot auto-trigger',async()=>{
 for(const extra of [{willing:false},{beforeExpiry:false},{sameBody:false},{overlapReviewed:false},{distanceFeet:4.99},{distanceFeet:NaN}]){const m=await initial();await assert.rejects(command(m,declaration(m,extra)),/willing travel/);assert.equal(event(m).status,'pending');assert.equal(m.read('characters','enemy').combat.currentHp,20);}
 const m=await initial();m.read('tokens','target-token').x+=30;assert.equal(event(m).status,'pending');assert.equal(m.read('characters','enemy').combat.currentHp,20);
});

test('outside combat expiry requires a recorded no-trigger decision and never silently discards earlier damage',async()=>{
 const early=await initial();early.read().worldTime=105.99;await assert.rejects(command(early,ending(early,'expire')),/not been verified/);early.read().worldTime=106;assert.equal(weaponCantripBoomTiming(event(early),early.read()),'elapsed');await command(early,ending(early,'expire'));assert.equal(event(early).status,'expired');assert.equal(early.read('characters','enemy').combat.currentHp,20);
 const late=await initial();late.read().worldTime=200;await command(late,declaration(late,{note:'After reconnect the DM verified the five-foot willing movement happened before expiry.'}));await apply(late);assert.equal(late.read('characters','enemy').combat.currentHp,10);
});

test('caster start counters, including character aliases, control combat expiry rather than six seconds',async()=>{
 const m=await initial({combat:true});assert.equal(event(m).turnExpiry.threshold,3);m.read().worldTime=200;assert.equal(weaponCantripBoomTiming(event(m),m.read()),'active');await assert.rejects(command(m,ending(m,'expire')),/not been verified/);
 m.read().spellTurns.participants['caster-copy']='characters:caster';m.read().initiativeState.currentCombatantId='caster-copy';m.read().initiativeState.initiativeOrder.push({tokenId:'caster-copy'});m.read().spellTurns.tokens['characters:caster'].starts=3;m.read().spellTurns.revision++;assert.equal(weaponCantripBoomTiming(event(m),m.read()),'elapsed');await command(m,ending(m,'expire'));assert.equal(event(m).status,'expired');
});

test('missing and rewound clocks require review; ending combat uses the original world-time fallback',async()=>{
 const unknown=await initial({combat:true,missingClock:true});assert.equal(weaponCantripBoomTiming(event(unknown),unknown.read()),'review');unknown.read().worldTime=200;await assert.rejects(command(unknown,ending(unknown,'expire')),/not been verified/);await command(unknown,ending(unknown,'manual'));assert.equal(event(unknown).status,'manual-resolved');
 const reset=await initial({combat:true});reset.read().spellTurns.revision=0;reset.read().spellTurns.tokens['characters:caster'].starts=99;assert.equal(weaponCantripBoomTiming(event(reset),reset.read()),'review');
 const lost=await initial({combat:true});delete lost.read().spellTurns;lost.read().worldTime=200;assert.equal(weaponCantripBoomTiming(event(lost),lost.read()),'review');
 const ended=await initial({combat:true});ended.read().initiativeState.combatActive=false;ended.read().worldTime=106;assert.equal(weaponCantripBoomTiming(event(ended),ended.read()),'elapsed');
});

test('thunder defenses and temporary HP are separate from the original weapon hit',async()=>{
 const m=await initial();m.read('characters','enemy').combat.damageResistances=['thunder'];m.read('characters','enemy').combat.temporaryHp=3;await command(m);const result=await apply(m);assert.equal(result.results[0].damage,5);assert.equal(m.read('characters','enemy').combat.currentHp,18);assert.equal(m.read('characters','enemy').combat.temporaryHp,0);
});

test('the movement decision and damage application are idempotent and survive pruning the primary result',async()=>{
 const m=await initial();m.read('characters','caster').combat.spellOutcomes=[];const choice=declaration(m),result=await command(m,choice);assert((await command(m,choice)).alreadyApplied);assert.equal(m.read('characters','caster').combat.spellOutcomes.length,1);await assert.rejects(command(m,{...choice,note:'A different decision cannot reuse an existing command identifier.'}),/different movement decision/);await apply(m);const hp=m.read('characters','enemy').combat.currentHp;assert((await apply(m)).alreadyApplied);assert.equal(m.read('characters','enemy').combat.currentHp,hp);assert.equal(result.requestId,'boom-damage-blade-booming-blade');
});

test('changed or stripped trigger receipts cannot forge follow-up damage, but a damaged result can be dismissed',async()=>{
 for(const mutate of [row=>{row.damage[0].total++;},row=>{row.targets[0].name='Changed';},row=>{delete row.weaponCantripBoom;row.schemaVersion=1;delete row.capabilities;},row=>{row.damage[0].criticalBonus=99;},row=>{row.healing=[{formula:'5',total:5,rolls:[]}];}]){const m=await initial();await command(m);const request=m.read('characters','caster').combat.spellOutcomes.find(row=>row.id===event(m).requestId);mutate(request);await assert.rejects(apply(m),/Booming Blade|manual resolution|amounts|changed/i);assert.equal(m.read('characters','enemy').combat.currentHp,20);await apply(m,{dismiss:true});assert.equal(event(m).status,'dismissed');assert.equal(m.read('characters','enemy').combat.currentHp,20);}
});

test('stale positions, private targets, body changes and unauthorized movement decisions fail without consuming the follow-up',async()=>{
 for(const mutate of [m=>{m.read('tokens','target-token').x++;},m=>{m.read('tokens','target-token').visibility='dm';},m=>{m.read('characters','enemy').combat.activeSpellForm={id:'form'};},m=>{m.read('tokens','target-token').linkedCharacterId='ally';}]){const m=await initial(),choice=declaration(m);mutate(m);await assert.rejects(command(m,choice),/changed|public|manual/);assert.equal(event(m).status,'pending');}
 const m=await initial();await assert.rejects(command(m,declaration(m),{userUid:'owner'}),/Only the current room DM/);m.store.delete('rooms/PROJECTILES/tokens/target-token');m.store.delete('rooms/PROJECTILES/characters/caster');await command(m,ending(m,'manual'));assert.equal(event(m).status,'manual-resolved');
});

test('overlapping copies cannot independently queue damage on a creature or character alias',async()=>{
 const m=await initial(),other={...structuredClone(event(m)),id:'boom-other',castId:'other',primary:{...structuredClone(event(m).primary),tokenId:'target-copy'}};m.read().spellWeaponCantripBooms.push(other);await assert.rejects(command(m),/Overlapping/);await command(m,{...ending(m,'manual'),commandId:'end-overlap',eventId:other.id});await command(m);await apply(m);assert.equal(m.read('characters','enemy').combat.currentHp,10);
});

test('a miss and existing version-one paid casts do not gain a new movement follow-up',async()=>{
 const m=weaponCantripMemory();await m.pay();await recordAttackRoll({...m.rollDeps,options:{externalOutcome:'miss'}});await applySpellOutcome(m.applyDeps);assert.equal(m.read().spellWeaponCantripBooms,undefined);
 const old=await initial({legacy:true});assert.equal(old.read().spellWeaponCantripBooms,undefined);assert.equal(old.read('characters','caster').combat.spellOutcomes[0].weaponCantrip.version,1);
});

test('bounded history is retained rather than trimming an unprocessed Booming Blade',async()=>{
 const m=await initial(),template=structuredClone(event(m));m.read().spellWeaponCantripBooms=Array.from({length:64},(_,i)=>({...structuredClone(template),id:'boom-old-'+i,castId:'old-'+i}));assert.equal(readWeaponCantripBooms(m.read()).length,64);const request=m.create({id:'new-cast'});await m.pay(request);await recordAttackRoll({...m.rollDeps,requestId:request.id});const hp=m.read('characters','enemy').combat.currentHp;await assert.rejects(applySpellOutcome({...m.applyDeps,requestId:request.id}),/archive/);assert.equal(m.read('characters','enemy').combat.currentHp,hp);
});
