import test from 'node:test';
import assert from 'node:assert/strict';
import {createRepeatAttackState} from '../spells/spellRepeatAttacks.js';
import {addRepeatAttackMarker} from '../spells/spellRepeatAttackMarkers.js';
import {settleRepeatAttackRequest,approveRepeatAttackRequestDeclaration} from '../spells/spellRepeatAttackRequests.js';
import {submitRepeatSpellAttackRequest,closeRepeatSpellAttackRequest} from '../spells/spellRepeatAttackRequestPersistence.js';
import {activateRepeatSpellAttack} from '../spells/spellRepeatAttackPersistence.js';
const copy=structuredClone;
async function fixture(){
 const weapon=createRepeatAttackState({id:'weapon',castId:'paid',spellId:'spiritual-weapon',spellName:'Spiritual Weapon',slotLevel:2,sourceActorKey:'characters:cleric',sourceTokenId:'caster',mapId:'map',sceneId:'scene',floorId:'floor',profile:{version:1,action:'bonus-action',moveFeet:20,reachFeet:5,placementRequiresSight:true,moveRequiresSight:true,recast:'same-spell-replaces'},placement:{x:50,y:50,elevation:0},metrics:{width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5},stats:{castingSourceId:'cleric-class',ability:'wis',abilityModifier:4,attackBonus:8},damage:{formula:'1d8 + 4',damageType:'force'},worldTime:100,durationSeconds:60}),room={dmUid:'dm',worldTime:106,currentMap:{id:'map'},initiativeState:{combatActive:true,currentCombatantId:'caster',turnCounter:1,roundNumber:1},spellRepeatAttackMarkers:await addRepeatAttackMarker({},weapon)};
 const store=new Map([['rooms/ROOM',room],['rooms/ROOM/characters/cleric',{ownerUid:'owner',revision:1,combat:{spellRepeatAttacks:[weapon]},magic:{slotUsage:{normal:{2:1}}}}],['rooms/ROOM/characters/patient',{ownerUid:'patient-owner',revision:1,combat:{currentHp:40,maxHp:40}}],['rooms/ROOM/tokens/caster',{ownerUid:'owner',linkedCharacterId:'cleric',x:50,y:50,elevation:0,sceneId:'scene',floorId:'floor'}],['rooms/ROOM/tokens/target',{ownerUid:'patient-owner',linkedCharacterId:'patient',x:57,y:50,elevation:10,sceneId:'scene',floorId:'floor'}]]),writes=[],reads=[];
 const d={db:{},doc:(_,...path)=>path.join('/'),serverTimestamp:()=>0,roomCode:'ROOM',sourceKind:'characters',sourceActorId:'cleric',userUid:'owner',declaration:{effectId:'weapon',commandId:'owner-command',expectedRevision:0,destination:{x:55,y:50,elevation:0},targetTokenId:'target'},runTransaction:async(_db,operation)=>{let writing=false;const pending=[],result=await operation({get:async ref=>{assert.equal(writing,false,'all reads precede writes');reads.push(ref);return {exists:()=>store.has(ref),data:()=>copy(store.get(ref))};},update:(ref,patch)=>{writing=true;pending.push(()=>{writes.push(ref);store.set(ref,{...store.get(ref),...copy(patch)});});},set:(ref,value)=>{writing=true;pending.push(()=>{writes.push(ref);store.set(ref,copy(value));});}});pending.forEach(write=>write());return result;}};
 const approve=extra=>{const {declaration,...deps}=d;return activateRepeatSpellAttack({...deps,userUid:'dm',ownerRequestId:declaration.commandId,dmReview:{moveSight:'visible',reviewedElevation:true,reviewNote:'The DM checked current sight and vertical reach.'},random:()=>.5,...extra});};
 return {store,d,writes,reads,approve,source:()=>store.get('rooms/ROOM/characters/cleric'),room:()=>store.get('rooms/ROOM'),target:()=>store.get('rooms/ROOM/tokens/target')};
}

test('owner submission and duplicate delivery save one pending request without touching the weapon, room, action or slots',async()=>{
 const f=await fixture(),first=await submitRepeatSpellAttackRequest(f.d);assert.equal(first.alreadyQueued,false);assert.equal(first.request.status,'pending');assert.equal(f.source().combat.spellRepeatAttackRequests.length,1);assert.equal(f.source().combat.spellRepeatAttacks[0].point.x,50);assert.equal(f.source().magic.slotUsage.normal[2],1);assert.equal(f.store.get('rooms/ROOM/combatTurns/caster'),undefined);assert.equal(f.room().spellRepeatAttackRevision,undefined);assert.deepEqual(f.writes,['rooms/ROOM/characters/cleric']);f.target().visibility='dm';f.room().worldTime=200;f.writes.length=0;assert.equal((await submitRepeatSpellAttackRequest(f.d)).alreadyQueued,true);assert.deepEqual(f.writes,[]);
});

test('DM approval atomically settles the owner request, public marker, bonus action and ordinary attack without another slot',async()=>{
 const f=await fixture();await submitRepeatSpellAttackRequest(f.d);const approved=await f.approve();assert.equal(approved.requestId,'attack-owner-command');assert.equal(f.source().combat.spellRepeatAttackRequests[0].status,'applied');assert.equal(f.source().combat.spellRepeatAttacks[0].point.x,55);assert.equal(f.source().combat.spellOutcomes[0].damage[0].total,9);assert.equal(f.store.get('rooms/ROOM/combatTurns/caster').bonusActionsRemaining,0);assert.equal(f.source().magic.slotUsage.normal[2],1);assert.equal(f.room().spellRepeatAttackMarkers[0].point.x,55);assert.equal(f.room().spellRepeatAttackMarkers[0].commands[0].requestId,'attack-owner-command');assert.equal(f.room().spellRepeatAttackRevision,1);assert.equal(f.store.get('rooms/ROOM/characters/patient').combat.currentHp,40);
 f.writes.length=0;f.reads.length=0;f.target().x=99;f.room().worldTime=200;assert.deepEqual(await f.approve({dmReview:{}}),{alreadyApplied:true,requestId:'attack-owner-command'});assert.deepEqual(f.writes,[]);assert.deepEqual(new Set(f.reads),new Set(['rooms/ROOM','rooms/ROOM/characters/cleric']));
});

test('DM review is required and cannot replace the player’s declared destination or target',async()=>{
 const f=await fixture();await submitRepeatSpellAttackRequest(f.d);const before=copy([...f.store]);await assert.rejects(f.approve({dmReview:{}}),/visible destination/);await assert.rejects(f.approve({declaration:f.d.declaration}),/without replacing/);await assert.rejects(f.approve({dmReview:{moveSight:'visible',reviewedElevation:true,reviewNote:'Checked.',destination:{x:70,y:50,elevation:0}}}),/pending weapon request/);assert.deepEqual([...f.store],before);
});

test('moved creatures and changed turns require a fresh request before any action is charged',async()=>{
 for(const change of [f=>f.target().x=58,f=>f.room().initiativeState.turnCounter=2,f=>f.store.get('rooms/ROOM/tokens/caster').x=51]){const f=await fixture();await submitRepeatSpellAttackRequest(f.d);change(f);const before=copy([...f.store]);await assert.rejects(f.approve(),/facts changed/);assert.deepEqual([...f.store],before);assert.equal(f.source().combat.spellRepeatAttackRequests[0].status,'pending');}
});

test('an owner can cancel after expiry and the DM can reject with a reason, without paying or moving',async()=>{
 const f=await fixture();await submitRepeatSpellAttackRequest(f.d);f.room().worldTime=200;const cancelled=await closeRepeatSpellAttackRequest({...f.d,requestId:'owner-command',status:'cancelled',reason:'I withdraw this request.'});assert.equal(cancelled.request.status,'cancelled');assert.equal(f.source().combat.spellRepeatAttacks[0].point.x,50);assert.equal(f.room().spellRepeatAttackRevision,undefined);assert.equal(f.source().magic.slotUsage.normal[2],1);
 const g=await fixture();await submitRepeatSpellAttackRequest(g.d);await assert.rejects(closeRepeatSpellAttackRequest({...g.d,requestId:'owner-command',status:'rejected',reason:'Owner pretends to reject as DM.'}),/only the DM/);await closeRepeatSpellAttackRequest({...g.d,userUid:'dm',requestId:'owner-command',status:'rejected',reason:'The proposed activation is not allowed.'});assert.equal(g.source().combat.spellRepeatAttackRequests[0].status,'rejected');assert.equal(g.room().spellRepeatAttackRevision,1);assert.equal(g.store.get('rooms/ROOM/combatTurns/caster'),undefined);
});

test('forged applied status cannot substitute for a real room-authorized activation',async()=>{
 const f=await fixture();await submitRepeatSpellAttackRequest(f.d);const request=f.source().combat.spellRepeatAttackRequests[0],approved=approveRepeatAttackRequestDeclaration(request,{moveSight:'visible',reviewedElevation:true,reviewNote:'Forged owner approval.'});f.source().combat.spellRepeatAttackRequests[0]=settleRepeatAttackRequest(request,{status:'applied',byUid:'dm',requestId:'attack-owner-command',weaponRevision:1,approvedDeclaration:approved});const before=copy([...f.store]);await assert.rejects(f.approve(),/no matching DM-approved/);assert.deepEqual([...f.store],before);
});

test('public privacy, ownership, marker definition integrity and changed account are checked before submission',async()=>{
 for(const change of [f=>f.source().visibility='dm',f=>f.source().ownerUid='other',f=>f.store.get('rooms/ROOM/tokens/caster').ownerUid='other',f=>f.target().visibility='dm',f=>f.store.get('rooms/ROOM/characters/patient').visibility='dm',f=>f.source().combat.spellRepeatAttacks[0].stats.attackBonus=99]){const f=await fixture();change(f);const before=copy([...f.store]);await assert.rejects(submitRepeatSpellAttackRequest(f.d));assert.deepEqual([...f.store],before);}
 const f=await fixture();await assert.rejects(submitRepeatSpellAttackRequest({...f.d,getCurrentScope:()=>({roomCode:'OTHER',userUid:'owner'})}),/room or account changed/);assert.equal(f.writes.length,0);
});
