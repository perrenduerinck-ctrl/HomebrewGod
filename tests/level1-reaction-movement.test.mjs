import test from 'node:test';
import assert from 'node:assert/strict';
import {levelOneReactionMovementMemory} from './fixtures/level1-reaction-movement.mjs';
import {validReactionMovementCapture,reviewReactionSpellMovement} from '../spells/spellReactionMovement.js';
import {validForcedMovementProfile} from '../spells/spellForcedMovement.js';
import {getSpellBehaviorSpec,validateSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {synchronizeReactionEconomy,toCombatTurnDocument} from '../combat/actionEconomy.js';
import {validSpellOutcomeProtocol as previousProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';

test('reaction movement captures its own immutable contract, source origin and one paid Bard target',async()=>{
 const f=levelOneReactionMovementMemory(),r=f.create();assert(isSpellOutcomeRequest(r));assert(validReactionMovementCapture(r));assert.equal(r.sourceActorKey,'characters:caster');assert.deepEqual(r.forcedMovement.origin,{x:10,y:10,elevation:0,sizeCategory:'medium'});assert.equal(r.targetLimit.maximum,1);assert(r.capabilities.includes('reaction-movement-v1'));assert.equal(previousProtocol(r),false);assert.equal(validForcedMovementProfile({...r.forcedMovement.profile,opportunityAttacks:false}),false);
 for(const mutate of [r=>delete r.forcedMovement,r=>r.forcedMovement.profile.reaction=false,r=>r.capabilities=r.capabilities.filter(cap=>cap!=='reaction-movement-v1')]){const bad=structuredClone(r);mutate(bad);await assert.rejects(f.pay(bad));assert.equal(f.read('characters','caster').magic.slotUsage,undefined);}
 const spec=getSpellBehaviorSpec(f.spell);assert(validateSpellBehavior({...f.spell,behavior:{...spec,params:{...spec.params,maxTargets:2}}}).length>0);
});

for(const slotLevel of [1,2])test('failed-save level '+slotLevel+' psychic damage spends one target reaction, moves at speed and preserves its turn movement',async()=>{
 const f=levelOneReactionMovementMemory({slotLevel}),request=f.create(),decision=f.choice(request);assert.equal(request.damage[0].formula,(slotLevel+2)+'d6');f.target.movementRemaining=0;f.read().movementSpent=27;await f.pay(request);const result=await f.apply({decisions:{'target-token':decision}});assert.equal(result.alreadyApplied,false);assert.equal(f.read('characters','enemy').combat.currentHp,50-Math.max(0,request.damage[0].total-2));assert.equal(f.read('tokens','target-token').x,60);assert.equal(f.read('tokens','target-token').movementRemaining,0);assert.equal(f.read().movementSpent,27);const turn=f.read('combatTurns','target-token');assert.equal(turn.reactionAvailable,false);assert.equal(turn.actionsRemaining,0);assert.equal(f.saved().results[0].forcedMovement.reactionSpent,true);assert.equal(f.saved().results[0].forcedMovement.opportunityAttacks,'dm-reviewed');assert.equal(f.read('characters','caster').magic.slotUsage.normal[slotLevel],1);assert.equal((await f.apply()).alreadyApplied,true);assert.equal(f.read('tokens','target-token').x,60);
});

test('successful saves halve damage without moving or spending a target reaction',async()=>{
 const f=levelOneReactionMovementMemory(),r=f.create();await f.pay(r);await f.apply({decisions:{'target-token':{outcome:'saved'}}});assert.equal(f.read('characters','enemy').combat.currentHp,50-Math.max(0,Math.floor(r.damage[0].total/2)-2));assert.equal(f.read('tokens','target-token').x,30);assert.equal(f.read('combatTurns','target-token'),undefined);assert.equal(f.saved().results[0].forcedMovement,undefined);
});

test('psychic immunity prevents damage but does not erase the failed-save reaction movement',async()=>{
 const f=levelOneReactionMovementMemory();f.read('characters','enemy').damageImmunities=['psychic'];const r=f.create(),decision=f.choice(r);await f.pay(r);await f.apply({decisions:{'target-token':decision}});assert.equal(f.read('characters','enemy').combat.currentHp,50);assert.equal(f.read('tokens','target-token').x,60);assert.equal(f.read('combatTurns','target-token').reactionAvailable,false);assert.equal(f.saved().results[0].damage,0);
});

test('a second paid cast before the target’s next turn applies new damage without restoring its reaction',async()=>{
 const f=levelOneReactionMovementMemory(),r=f.create();await f.pay(r);await f.apply({decisions:{'target-token':f.choice(r)}});const hp=f.read('characters','enemy').combat.currentHp;f.nextTurn('caster-token');const next=f.create({id:'second-whispers'});await f.pay(next);await f.apply({requestId:next.id,decisions:{'target-token':{outcome:'failed-save'}}});assert.equal(f.read('tokens','target-token').x,60);assert.equal(f.read('characters','enemy').combat.currentHp,hp-next.damage[0].total);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],2);const second=f.read('characters','caster').combat.spellOutcomes.find(row=>row.id===next.id);assert.equal(second.results[0].forcedMovement.reactionSpent,false);
});

for(const blocked of ['spent','incapacitated','damage-drops-to-zero'])test('a '+blocked+' reaction applies damage without invented movement or further reaction cost',async()=>{
 const f=levelOneReactionMovementMemory({hp:blocked==='damage-drops-to-zero'?5:50});if(blocked==='spent'){const ledger={...synchronizeReactionEconomy({},f.read().initiativeState,'target-token'),reactionAvailable:false};f.store.set('rooms/PROJECTILES/combatTurns/target-token',toCombatTurnDocument(ledger));}if(blocked==='incapacitated')f.read('characters','enemy').combat.conditions=['incapacitated'];const r=f.create();await f.pay(r);await f.apply({decisions:{'target-token':{outcome:'failed-save'}}});assert.equal(f.read('tokens','target-token').x,30);assert.equal(f.saved().results[0].forcedMovement.reactionSpent,false);assert(f.read('characters','enemy').combat.currentHp<50);if(blocked!=='spent')assert.equal(f.read('combatTurns','target-token'),undefined);
});

test('zero usable speed consumes the available reaction without displacement and does not invent a route',async()=>{
 const f=levelOneReactionMovementMemory();f.read('characters','enemy').combat.conditions=['grappled'];const r=f.create(),decision=f.choice(r);assert.equal(decision.forcedMoveSnapshot.reactionReview.speed.speed,0);await f.pay(r);await f.apply({decisions:{'target-token':decision}});assert.equal(f.read('tokens','target-token').x,30);assert.equal(f.read('combatTurns','target-token').reactionAvailable,false);assert.equal(f.saved().results[0].forcedMovement.status,'blocked');
});

test('stale reviewed speed or target position rolls back HP, reaction and source settlement',async()=>{
 for(const change of ['speed','position']){const f=levelOneReactionMovementMemory(),r=f.create(),decision=f.choice(r);await f.pay(r);if(change==='speed')f.target.movementSpeed=20;else f.target.x=35;const before=structuredClone([...f.store]);await assert.rejects(f.apply({decisions:{'target-token':decision}}),/changed|Preview/);assert.deepEqual([...f.store],before);}
});

test('safe-route judgment is explicit; missing approval cannot silently spend a reaction or apply damage',async()=>{
 const f=levelOneReactionMovementMemory(),r=f.create(),decision=f.choice(r);decision.forcedMoveConfirmed=false;await f.pay(r);const before=structuredClone([...f.store]);await assert.rejects(f.apply({decisions:{'target-token':decision}}),/Preview and confirm/);assert.deepEqual([...f.store],before);assert.equal(f.saved().status,'pending');
});

test('a recorded alternative DM route spends only the tracked target reaction and retains its actual ruling',async()=>{
 const f=levelOneReactionMovementMemory();await f.pay();const decision={outcome:'failed-save',forcedMoveAction:'manual',forcedMoveConfirmed:true,forcedMoveReason:'The DM applied the actual safe route around the hazard and resolved its opportunity attacks with the normal map and attack controls.'};await f.apply({decisions:{'target-token':decision}});assert.equal(f.read('combatTurns','target-token').reactionAvailable,false);assert.equal(f.saved().results[0].forcedMovement.status,'manual');assert.match(f.saved().results[0].forcedMovement.reason,/actual safe route/);assert.equal(f.read('tokens','target-token').x,30,'The recorded DM route does not invent a second automatic displacement.');
});

test('outside initiative an actual DM reaction/route record is required; no turn resource is fabricated',async()=>{
 const f=levelOneReactionMovementMemory();await f.pay();f.read().initiativeState={combatActive:false};await assert.rejects(f.apply(),/Start initiative/);await f.apply({decisions:{'target-token':{outcome:'failed-save',forcedMoveAction:'manual',forcedMoveConfirmed:true,forcedMoveReason:'Outside combat the DM confirmed the available reaction, applied the real safe path and resolved any opportunity attacks.'}}});assert.equal(f.saved().results[0].forcedMovement.reactionSpent,'dm-reviewed');assert.equal(f.read('combatTurns','target-token'),undefined);
});

test('proposals respect current speed modifiers and barriers without claiming to solve safe paths around them',()=>{
 const f=levelOneReactionMovementMemory(),r=f.create(),wall={id:'wall',revision:1,mapId:'map',sceneId:'scene',floorId:'floor',type:'prop',blocksMovement:true,transform:{x:50,y:10,width:1,height:15,rotation:0}},options={profile:r.forcedMovement.profile,origin:r.forcedMovement.origin,target:f.target,actor:f.read('characters','enemy'),scale:r.forcedMovement.scale,objects:[wall],context:{mapId:'map',sceneId:'scene',floorId:'floor'}};const checked=reviewReactionSpellMovement(options);assert(checked.plan.distanceFeet<30);assert.match(checked.plan.reason,/physical barrier/);assert.equal(checked.speed.speed,30);
});

test('dismissal clears the pending cast without damage, movement or a target reaction',async()=>{
 const f=levelOneReactionMovementMemory();await f.pay();await f.apply({dismiss:true,decisions:{}});assert.equal(f.saved().status,'dismissed');assert.equal(f.read('characters','enemy').combat.currentHp,50);assert.equal(f.read('tokens','target-token').x,30);assert.equal(f.read('combatTurns','target-token'),undefined);
});

test('a delayed cast cannot spend a later turn reaction; the DM can retain the actual original resolution',async()=>{
 const f=levelOneReactionMovementMemory(),request=f.create(),decision=f.choice(request);await f.pay(request);f.nextTurn('target-token');const before=structuredClone([...f.store]);await assert.rejects(f.apply({decisions:{'target-token':decision}}),/turn.*changed|campaign time changed/);assert.deepEqual([...f.store],before);await f.apply({decisions:{'target-token':{outcome:'failed-save',forcedMoveAction:'manual',forcedMoveConfirmed:true,forcedMoveReason:'The DM resolved the original reaction and safe route before advancing the turn; this records that ruling without spending a new reaction.'}}});assert.equal(f.saved().results[0].forcedMovement.reactionSpent,'dm-reviewed');assert.equal(f.read('combatTurns','target-token'),undefined);
});

test('older paid casts retain their original declaration and use a recorded DM reaction/route without charging a new reaction',async()=>{
 const f=levelOneReactionMovementMemory(),legacy=f.create({spell:{...f.spell,behavior:{version:1,presets:['save-damage'],params:{maxTargets:1}}}});assert(isSpellOutcomeRequest(legacy));assert.equal(legacy.forcedMovement,undefined);assert.equal(legacy.saveRules,undefined);await f.pay();f.read('characters','caster').combat.spellOutcomes[0]=legacy;const before=structuredClone([...f.store]);await assert.rejects(f.apply({decisions:{'target-token':{outcome:'failed-save'}}}),/older cast|captured reaction/);assert.deepEqual([...f.store],before);await f.apply({decisions:{'target-token':{outcome:'failed-save',forcedMoveAction:'manual',forcedMoveConfirmed:true,forcedMoveReason:'The DM resolved this earlier cast’s original reaction and actual safe route.'}}});assert.equal(f.saved().forcedMovement,undefined);assert.equal(f.saved().saveRules,undefined);assert.equal(f.saved().results[0].forcedMovement.legacy,true);assert.equal(f.saved().results[0].forcedMovement.reactionSpent,'dm-reviewed');assert.equal(f.read('combatTurns','target-token'),undefined);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);
});
