import test from 'node:test';
import assert from 'node:assert/strict';
import {levelOneEnvironmentMemory} from './fixtures/level1-environment.mjs';
import {guidedCompanionTokenId,isOriginalGuidedCompanion} from '../spells/guidedCompanion.js';
import {recordControlledCantripAction} from '../spells/controlledCantripPersistence.js';
import {needsGuidedEnvironmentCleanup} from '../spells/guidedEnvironmentCleanup.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {createGuidedSpellCast,decideGuidedSpellCast} from '../spells/guidedSpellCasts.js';

const saved = f => f.read('characters','caster').combat.spellOutcomes.find(row=>row.id==='environment-cast');
function fixture(){const f=levelOneEnvironmentMemory('unseen-servant');f.caster.mapMode='single';return f;}
async function active(){const f=fixture(),r=f.create();await f.pay(r);await f.resolve({outcome:'ongoing'});return {...f,bodyId:await guidedCompanionTokenId(r)};}
const control=(f,extra={})=>recordControlledCantripAction({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'environment-cast',commandId:'original-command',operation:'command-task',summary:'DM reviewed an actual ten-foot ground path and a nearby table. The servant fetches the cup; no attack or independent turn is granted.',reviewedRules:true,companionReview:{movementFeet:10,taskDistanceFeet:30},...extra});
const cleanup=(f,extra={})=>f.resolve({outcome:'cleanup',commandId:'original-cleanup',summary:'Removed only the original servant token and left the actual fetched cup, completed task and other bodies unchanged.',...extra});

test('canonical unseen force pays one action and slot, then creates one original stat-bearing token on actual DM activation',async()=>{
 const f=await active(),body=f.read('tokens',f.bodyId);assert.deepEqual(getSpellBehavior(f.spell).errors,[]);assert(isOriginalGuidedCompanion(body,saved(f)));assert.equal(body.ownerUid,'owner');assert.equal(body.mapMode,'single');assert.equal(body.armorClass,10);assert.equal(body.currentHp,1);assert.equal(body.x,10);assert.equal(body.y,10);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);assert.equal(f.read('combatTurns','caster-token').actionsRemaining,0);assert.equal(f.read('combatTurns','caster-token').bonusActionsRemaining,1);assert.equal(saved(f).guided.duration.concentration,false);assert.equal(saved(f).guided.duration.seconds,3600);
 const before=structuredClone([...f.store]);await f.resolve({outcome:'ongoing'});assert.deepEqual([...f.store],before,'replayed original activation does not create a second body');
});

test('actual commands spend exactly one caster bonus action and replay retains the original movement/task review',async()=>{
 const f=await active();await control(f);assert.equal(f.read('combatTurns','caster-token').bonusActionsRemaining,0);assert.equal(f.read().controlledCantripEvents.length,1);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);const before=structuredClone([...f.store]);assert.equal((await control(f)).alreadyRecorded,true);assert.deepEqual([...f.store],before);await assert.rejects(control(f,{companionReview:{movementFeet:5,taskDistanceFeet:30}}),/another choice/);await assert.rejects(control(f,{commandId:'second-command'}),/No Bonus Action/);assert.deepEqual([...f.store],before);
});

test('unknown, oversized and mismatched command reviews fail before any payment, task or body change',async()=>{
 for(const patch of [{companionReview:undefined},{companionReview:{movementFeet:16,taskDistanceFeet:20}},{companionReview:{movementFeet:10,taskDistanceFeet:61}},{companionReview:{movementFeet:NaN,taskDistanceFeet:20}},{operation:'range-command-end',companionReview:{movementFeet:0,taskDistanceFeet:60}}]){const f=await active(),before=structuredClone([...f.store]);await assert.rejects(control(f,patch),/Review|beyond/);assert.deepEqual([...f.store],before);}
});

test('a command requiring work beyond sixty feet spends its actual bonus action, ends only that servant and retains cleanup',async()=>{
 const f=await active();await control(f,{operation:'range-command-end',companionReview:{movementFeet:0,taskDistanceFeet:65}});assert(needsGuidedEnvironmentCleanup(saved(f)));assert.equal(f.read('combatTurns','caster-token').bonusActionsRemaining,0);assert(f.read('tokens',f.bodyId));await cleanup(f);assert.equal(f.read('tokens',f.bodyId),undefined);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);assert.equal(f.read('tokens','target-token').linkedCharacterId,'enemy');
});

test('the actual zero-HP ending is free, denies further commands and deletes only the original bound body during cleanup',async()=>{
 const f=await active();await assert.rejects(control(f,{operation:'destroyed-end',companionReview:undefined}),/actual servant at 0 HP/);f.read('tokens',f.bodyId).currentHp=0;await assert.rejects(control(f),/destroyed/);await control(f,{operation:'destroyed-end',companionReview:undefined});assert(needsGuidedEnvironmentCleanup(saved(f)));assert.equal(f.read('combatTurns','caster-token').bonusActionsRemaining,1);await cleanup(f);assert.equal(f.read('tokens',f.bodyId),undefined);
});

test('an ongoing ordered task needs no additional command, while original expiry retains an actionable one-body cleanup',async()=>{
 const f=await active();await control(f,{operation:'task-progress',companionReview:undefined});assert.equal(f.read('combatTurns','caster-token').bonusActionsRemaining,1);f.read().worldTime=3700;await f.resolve({sync:true,commandId:'original-hour'});assert(needsGuidedEnvironmentCleanup(saved(f)));await assert.rejects(control(f,{commandId:'new-command-after-expiry'}),/ended/);await cleanup(f);const before=structuredClone([...f.store]);await cleanup(f);assert.deepEqual([...f.store],before);assert.equal(f.read('tokens','target-token').linkedCharacterId,'enemy');
});

test('cleanup cannot delete an original identifier that now belongs to an actual character or private body',async()=>{
 const f=await active();await control(f,{operation:'dispelled-end',companionReview:undefined});f.read('tokens',f.bodyId).linkedCharacterId='another-character';const before=structuredClone([...f.store]);await assert.rejects(cleanup(f),/replaced or relinked/);assert.deepEqual([...f.store],before);await cleanup(f,{contextReview:'The DM removed the original force manually. This identifier is now a different character and must remain.'});assert.equal(f.read('tokens',f.bodyId).linkedCharacterId,'another-character');assert(!needsGuidedEnvironmentCleanup(saved(f)));
});

test('a changed original map or caster body cannot create a force in an unrelated current view',async()=>{
 const f=fixture();await f.pay();f.read().currentMap.id='another-map';const before=structuredClone([...f.store]);await assert.rejects(f.resolve({outcome:'ongoing',contextReview:'The table reviewed the old map.'}),/original mapped public caster/);assert.deepEqual([...f.store],before);
});

test('a no-effect decision retains the paid cast without inventing a companion or cleanup requirement',async()=>{
 const f=fixture(),r=f.create();await f.pay(r);await f.resolve({outcome:'no-effect'});assert.equal(f.read('tokens',await guidedCompanionTokenId(r)),undefined);assert(!needsGuidedEnvironmentCleanup(saved(f)));assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);
});

test('independent recasts create separate servants and ending one preserves the other original body',async()=>{
 const f=await active();f.nextTurn('target-token');f.nextTurn('caster-token');const r=f.create({id:'second-servant'});await f.pay(r);await f.resolve({requestId:r.id,outcome:'ongoing',commandId:'second-activation'});const other=await guidedCompanionTokenId(r);assert.notEqual(other,f.bodyId);assert(f.read('tokens',other));await control(f,{operation:'dispelled-end',companionReview:undefined});await cleanup(f);assert.equal(f.read('tokens',f.bodyId),undefined);assert(f.read('tokens',other));assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],2);
});

test('an older paid manual servant keeps its own declared task and ending without gaining or deleting a new force token',()=>{
 const f=fixture(),original=createGuidedSpellCast({id:'old-servant',spell:{...f.spell,behavior:{version:1,family:'summon',presets:['manual'],params:{}}},source:{kind:'characters',id:'caster'},sourceToken:f.caster,requesterUid:'owner',resourceSelection:f.slot,declaration:{intent:'The original actual servant and simple task.',targets:'The previously recorded servant and room.'},context:{roomCode:f.deps.roomCode},castingContext:{worldTime:100}}),before=structuredClone(original);
 assert.equal(original.guided.mode,undefined);assert.equal(original.environmentCleanup,undefined);const active=decideGuidedSpellCast(original,{commandId:'original-manual-force',byUid:'dm',outcome:'ongoing',summary:'The originally recorded invisible servant continues its actual task.',reviewedRules:true,atMillis:1000}).record,ended=decideGuidedSpellCast(active,{commandId:'original-manual-ending',byUid:'dm',outcome:'end',summary:'Removed that original servant manually and preserved its completed world changes.',reviewedRules:true,atMillis:2000}).record;assert.deepEqual(original,before);assert.equal(ended.guided.status,'completed');assert.deepEqual(ended.guided.resourceSelection,original.guided.resourceSelection);assert.equal(ended.environmentCleanup,undefined);
});

test('an independent servant can finish an ordered task or be destroyed after its caster token is removed, while new commands still need the actual caster',async()=>{
 const f=await active();f.store.delete('rooms/PROJECTILES/tokens/caster-token');await control(f,{commandId:'continuing-original-task',operation:'task-progress',companionReview:undefined});await assert.rejects(control(f,{commandId:'missing-caster-command'}),/actual mapped caster/);f.read().initiativeState.combatActive=false;await assert.rejects(control(f,{commandId:'missing-exploring-caster',contextReview:'The source is no longer present.'}),/actual mapped caster/);f.read('tokens',f.bodyId).currentHp=0;await control(f,{commandId:'independent-original-destruction',operation:'destroyed-end',companionReview:undefined});assert(needsGuidedEnvironmentCleanup(saved(f)));await cleanup(f,{contextReview:'The casting token was removed; the DM removed only this original independent force on its recorded map.'});assert.equal(f.read('tokens',f.bodyId),undefined);
});

test('a real caster changing floor or map can issue a reviewed command without moving the original capture or avoiding its bonus cost',async()=>{
 const f=await active(),originalFloor=saved(f).floorId;f.read('tokens','caster-token').floorId='second-floor';f.read().currentMap.id='another-map';const before=structuredClone([...f.store]);await assert.rejects(control(f),/context review/);assert.deepEqual([...f.store],before);await control(f,{contextReview:'The DM checked the actual caster upstairs and original servant route, verified the bounded distances and applied only that actual task change.'});assert.equal(f.read('combatTurns','caster-token').bonusActionsRemaining,0);assert.equal(saved(f).floorId,originalFloor);assert.equal(saved(f).mapId,'map');assert.match(f.read().controlledCantripEvents[0].summary,/actual caster upstairs/);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);
});
