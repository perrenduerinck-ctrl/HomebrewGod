import test from 'node:test';
import assert from 'node:assert/strict';
import {createRepeatAttackState,planRepeatAttackUse} from '../spells/spellRepeatAttacks.js';
import {createRepeatAttackRequest,validRepeatAttackRequest,queueRepeatAttackRequest,readRepeatAttackRequests,findRepeatAttackRequestReplay,assertRepeatAttackRequestCurrent,approveRepeatAttackRequestDeclaration,settleRepeatAttackRequest} from '../spells/spellRepeatAttackRequests.js';
const copy=structuredClone;
function fixture(extra={}){
 const state=createRepeatAttackState({id:'weapon',castId:'paid-cast',spellId:'spiritual-weapon',spellName:'Spiritual Weapon',slotLevel:2,sourceActorKey:'characters:cleric',sourceTokenId:'caster',mapId:'map',sceneId:'scene',floorId:'floor',profile:{version:1,action:'bonus-action',moveFeet:20,reachFeet:5,placementRequiresSight:true,moveRequiresSight:true,recast:'same-spell-replaces'},placement:{x:50,y:50,elevation:0},metrics:{width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5},stats:{castingSourceId:'cleric-class',ability:'wis',abilityModifier:4,attackBonus:8},damage:{formula:'1d8 + 4',damageType:'force'},worldTime:100,durationSeconds:60});
 return {state,actorState:{spellRepeatAttacks:[state]},sourceToken:{id:'caster',linkedCharacterId:'cleric',ownerUid:'owner',x:50,y:50,elevation:0,sceneId:'scene',floorId:'floor'},target:{id:'target',linkedCharacterId:'patient',x:57,y:50,elevation:10,sceneId:'scene',floorId:'floor'},room:{worldTime:106,currentMap:{id:'map'},initiativeState:{combatActive:true,currentCombatantId:'caster',turnCounter:1},spellTurns:{combatSerial:1}},userUid:'owner',createdAtMillis:1000,declaration:{effectId:'weapon',commandId:'command',expectedRevision:0,destination:{x:55,y:50,elevation:0},targetTokenId:'target'},...extra};
}

test('owner requests capture original weapon identity, turn and public creature facts without spending an action or moving',()=>{
 const f=fixture(),before=copy(f.actorState),request=createRepeatAttackRequest(f);assert(validRepeatAttackRequest(request));assert.equal(request.status,'pending');assert.equal(request.declaration.moveSight,'unknown');assert.equal(request.declaration.reviewedElevation,false);assert.equal(request.targetFacts.formId,'');assert.equal(request.targetFacts.elevation,10);assert.deepEqual(f.actorState,before);queueRepeatAttackRequest(f.actorState,request);assert.equal(f.actorState.spellRepeatAttackRequests.length,1);assert.deepEqual(f.actorState.spellRepeatAttacks,before.spellRepeatAttacks);assert.equal(f.actorState.spellTurnState,undefined);assert.equal(f.actorState.spellOutcomes,undefined);
});

test('owner input cannot preapprove DM sight, vertical reach, arbitrary rules or a different action command',()=>{
 for(const patch of [{moveSight:'visible'},{reviewedElevation:true},{reviewNote:'Owner claims that a DM approved.'},{extra:'rule'}]){const f=fixture();assert.throws(()=>createRepeatAttackRequest({...f,declaration:{...f.declaration,...patch}}),/DM must supply|weapon position/);}
 const request=createRepeatAttackRequest(fixture());for(const change of [r=>r.schemaVersion=2,r=>r.declaration.reviewedElevation=true,r=>r.context.sourcePoint.x=NaN,r=>r.effectIdentity='{}',r=>{r.targetFacts.characterId='other';r.targetFacts.monsterId='both';},r=>r.id='another-command',r=>r.resolution={byUid:'owner'}]){const bad=copy(request);change(bad);assert.equal(validRepeatAttackRequest(bad),false);}
});

test('the owner may ask for unresolved sight and vertical reach but the DM must supply those facts before an action plan',()=>{
 const f=fixture(),request=createRepeatAttackRequest(f),pending=approveRepeatAttackRequestDeclaration(request);assert.throws(()=>planRepeatAttackUse(f.state,{...pending,requestId:'attack-command',target:f.target,context:{worldTime:106,activeActorKey:'characters:cleric',initiative:f.room.initiativeState}}),/visible destination/);
 const approved=approveRepeatAttackRequestDeclaration(request,{moveSight:'visible',reviewedElevation:true,reviewNote:'The DM checked sight and actual vertical reach.'}),plan=planRepeatAttackUse(f.state,{...approved,requestId:'attack-command',target:f.target,context:{worldTime:106,activeActorKey:'characters:cleric',initiative:f.room.initiativeState}});assert.equal(plan.cost.resource,'bonus');const applied=settleRepeatAttackRequest(request,{status:'applied',byUid:'dm',requestId:'attack-command',weaponRevision:1,approvedDeclaration:approved,atMillis:2000});assert(validRepeatAttackRequest(applied));assert.equal(request.status,'pending');assert.throws(()=>approveRepeatAttackRequestDeclaration(request,{destination:{x:70,y:50,elevation:0}}),/pending weapon request/);
});

test('fresh approval checks reject changed source, target, map, turn, form, revision or original statistics',()=>{
 const f=fixture(),request=createRepeatAttackRequest(f);assert.doesNotThrow(()=>assertRepeatAttackRequestCurrent(request,f));
 const variants=[g=>g.target.x=58,g=>g.target.linkedCharacterId='other',g=>g.target.visibility='dm',g=>g.sourceToken.x=51,g=>g.sourceToken.floorId='other',g=>g.sourceToken.spellForm={id:'form',originalActorKind:'characters',originalActorId:'cleric'},g=>g.room.currentMap.id='other',g=>g.room.initiativeState.turnCounter=2,g=>g.room.initiativeState.roundNumber=2,g=>g.room.spellTurns.combatSerial=2,g=>g.state.revision=1,g=>g.state.stats.attackBonus=9];
 for(const change of variants){const fresh=copy(f);change(fresh);assert.throws(()=>assertRepeatAttackRequestCurrent(request,fresh),/facts changed/);}
});

test('unchanged facts remain valid across elapsed campaign time and object key reordering',()=>{
 const f=fixture(),request=createRepeatAttackRequest(f);request.targetFacts=Object.fromEntries(Object.entries(request.targetFacts).reverse());request.context=Object.fromEntries(Object.entries(request.context).reverse());f.room.worldTime=110;assert(validRepeatAttackRequest(request));assert.doesNotThrow(()=>assertRepeatAttackRequestCurrent(request,f));
});

test('a committed owner declaration returns its saved request without duplicate records or changing its facts',()=>{
 const f=fixture(),request=createRepeatAttackRequest(f);queueRepeatAttackRequest(f.actorState,request);const replay=createRepeatAttackRequest({...f,createdAtMillis:2000});assert.equal(queueRepeatAttackRequest(f.actorState,replay).alreadyQueued,true);assert.equal(f.actorState.spellRepeatAttackRequests.length,1);assert.equal(findRepeatAttackRequestReplay(f.actorState,f.declaration,'owner').createdAtMillis,1000);assert.throws(()=>findRepeatAttackRequestReplay(f.actorState,{...f.declaration,targetTokenId:'other'},'owner'),/different declaration/);assert.throws(()=>findRepeatAttackRequestReplay(f.actorState,f.declaration,'other-owner'),/different declaration/);
});

test('stale/expired/pending weapons, invalid movement and private or object targets cannot generate requests',()=>{
 for(const change of [f=>f.room.worldTime=160,f=>f.state.status='pending',f=>f.state.status='ended',f=>f.state.revision=1,f=>f.declaration.destination.x=80,f=>f.sourceToken.visibility='dm',f=>f.target.visibility='dm',f=>f.target.linkedObjectId='statue',f=>f.target.x=99,f=>f.room.initiativeState.currentCombatantId='other']){const f=fixture();change(f);assert.throws(()=>createRepeatAttackRequest(f));}
});

test('movement-only requests retain the cost declaration but contain no target or damage event',()=>{
 const f=fixture();f.target=null;f.declaration.targetTokenId='';const request=createRepeatAttackRequest(f);assert(validRepeatAttackRequest(request));assert.equal(request.targetFacts,null);assert.equal(request.damage,undefined);assert.equal(request.requestId,undefined);
});

test('cancellation and rejection record reasons without pretending an activation was applied',()=>{
 const request=createRepeatAttackRequest(fixture());for(const status of ['cancelled','rejected']){const done=settleRepeatAttackRequest(request,{status,byUid:status==='cancelled'?'owner':'dm',reason:'The requested action is withdrawn.',atMillis:2000});assert(validRepeatAttackRequest(done));assert.equal(done.resolution.requestId,'');assert.equal(done.resolution.approvedDeclaration,null);assert.equal(done.resolution.weaponRevision,0);assert.throws(()=>settleRepeatAttackRequest(done,{status:'applied'}),/no longer pending/);}
 assert.throws(()=>settleRepeatAttackRequest(request,{status:'applied',byUid:'owner',atMillis:2000}),/resolution/);
});

test('request limits preserve all pending input and unfamiliar saved data instead of dropping it',()=>{
 const f=fixture();for(let i=0;i<8;i++)queueRepeatAttackRequest(f.actorState,createRepeatAttackRequest({...f,declaration:{...f.declaration,commandId:'command-'+i}}));const before=copy(f.actorState);assert.throws(()=>queueRepeatAttackRequest(f.actorState,createRepeatAttackRequest({...f,declaration:{...f.declaration,commandId:'ninth'}})),/Resolve or cancel/);assert.deepEqual(f.actorState,before);const unknown={spellRepeatAttackRequests:[{schemaVersion:99}]};assert.throws(()=>readRepeatAttackRequests(unknown),/need DM review/);assert.deepEqual(unknown,{spellRepeatAttackRequests:[{schemaVersion:99}]});
});

test('only terminal requests from ended or removed weapons are compacted; current effect receipts remain available',()=>{
 const f=fixture(),rows=[];for(let i=0;i<60;i++)rows.push(settleRepeatAttackRequest(createRepeatAttackRequest({...f,declaration:{...f.declaration,commandId:'closed-'+i}}),{status:'cancelled',byUid:'owner',reason:'Cancelled.',atMillis:2000}));f.actorState.spellRepeatAttackRequests=rows;f.state.status='ended';const fresh=fixture();fresh.state.id='new-weapon';fresh.state.castId='new-paid-cast';fresh.declaration.effectId='new-weapon';fresh.declaration.commandId='new-action';f.actorState.spellRepeatAttacks.push(fresh.state);queueRepeatAttackRequest(f.actorState,createRepeatAttackRequest(fresh));assert.equal(f.actorState.spellRepeatAttackRequests.length,17);assert.equal(f.actorState.spellRepeatAttackRequests[0].id,'closed-44');assert.equal(f.actorState.spellRepeatAttackRequests[16].id,'new-action');
});
