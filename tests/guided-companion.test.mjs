import test from 'node:test';
import assert from 'node:assert/strict';
import {UNSEEN_SERVANT_BODY, validGuidedCompanion, guidedCompanionIdentity, guidedCompanionTokenId, createGuidedCompanionToken, isOriginalGuidedCompanion} from '../spells/guidedCompanion.js';
import {getTokenMovementMode} from '../combat/movementSystem.js';

const request = () => ({kind:'guided', id:'original-force', spellName:'Unseen Servant', sourceActorKey:'characters:caster', mapId:'original-map', sourceTokenId:'original-caster', sourceCollection:'tokens', sceneId:'original-scene', floorId:'upper-floor', guided:{mode:{version:3, mode:{companion:{...UNSEEN_SERVANT_BODY}}}, context:{roomCode:'ROOM'}, source:{kind:'characters', id:'caster'}, declaration:{point:{x:60, y:35, elevation:10}}}});

test('the portable force profile retains original fixed rules and rejects partial, combined or edited mechanics', () => {
  assert(validGuidedCompanion(UNSEEN_SERVANT_BODY));
  for (const patch of [{hitPoints:2}, {armorClass:11}, {strength:3}, {commandMovementFeet:30}, {taskRangeFeet:100}, {canAttack:true}, {damage:'1d6'}, {version:2}]) assert(!validGuidedCompanion({...UNSEEN_SERVANT_BODY, ...patch}));
  for (const key of Object.keys(UNSEEN_SERVANT_BODY)) {const changed={...UNSEEN_SERVANT_BODY}; delete changed[key]; assert(!validGuidedCompanion(changed));}
});

test('companion identifiers are stable per original cast, room and public source without a caller-selected token ID', async () => {
  const r=request(), id=await guidedCompanionTokenId(r);
  assert.match(id,/^companion-[a-f0-9]{64}$/);
  assert.equal(await guidedCompanionTokenId(structuredClone(r)),id);
  for (const mutate of [r=>r.id='another-cast', r=>r.guided.context.roomCode='OTHER', r=>{r.guided.source.id='other'; r.sourceActorKey='characters:other';}]) {const changed=request();mutate(changed);assert.notEqual(await guidedCompanionTokenId(changed),id);}
});

test('the original marker retains position and body statistics without assigning an attacking creature or extra movement turn', () => {
  const r=request(), before=structuredClone(r), token=createGuidedCompanionToken(r,{ownerUid:'player'});
  assert.deepEqual(r,before); assert.equal(token.x,60); assert.equal(token.y,35); assert.equal(token.elevation,10); assert.equal(token.floorId,'upper-floor');
  assert.equal(token.armorClass,10); assert.equal(token.currentHp,1); assert.equal(token.maxHp,1); assert.equal(token.guidedCompanion.profile.strength,2); assert.equal(token.movementSpeed,0); assert(isOriginalGuidedCompanion(token,r));
  assert.equal(token.linkedMonsterId,undefined); assert.equal(token.linkedCharacterId,undefined); assert.equal(token.attacks,undefined);
});

test('another cast, room, linked body, private marker or changed identity never qualifies for automatic original cleanup', () => {
  const r=request(), token=createGuidedCompanionToken(r,{ownerUid:'player'});
  for (const mutate of [t=>t.guidedCompanion.castId='other', t=>t.guidedCompanion.roomCode='OTHER', t=>t.guidedCompanion.sourceActorId='other', t=>t.guidedCompanion.profile.hitPoints=5, t=>t.guidedCompanion.extra=true, t=>t.linkedCharacterId='real-character', t=>t.linkedMonster={id:'real-monster'}, t=>t.spellForm={id:'another-body'}, t=>t.visibility='dm', t=>t.sourceType='monster']) {const changed=structuredClone(token);mutate(changed);assert(!isOriginalGuidedCompanion(changed,r));}
  const moved=structuredClone(token);moved.x=90;moved.currentHp=0;assert(isOriginalGuidedCompanion(moved,r),'actual movement and damage do not erase the original binding');
});

test('missing placement, mismatched source and malformed owner reject without altering the original request', () => {
  for (const mutate of [r=>r.guided.declaration.point=null, r=>r.guided.declaration.point.x=101, r=>r.guided.source.id='another', r=>r.guided.mode.version=2, r=>r.guided.context.roomCode='bad/room']) {const changed=request();mutate(changed);assert.throws(()=>guidedCompanionIdentity(changed),/original companion/);}
  assert.throws(()=>createGuidedCompanionToken(request(),{ownerUid:'bad/owner'}),/actual public owner/);
});

test('a DM can place the actual force during the caster turn without creating a second creature movement budget', () => {
  const token={id:'force',...createGuidedCompanionToken(request(),{ownerUid:'player'})},initiative={combatActive:true,currentCombatantId:'original-caster'};
  assert.equal(getTokenMovementMode(token,initiative,{isDm:true,userUid:'dm'}),'free');
  assert.equal(getTokenMovementMode(token,initiative,{isDm:false,userUid:'player'}),'blocked');
  for(const patch of [{linkedCharacterId:'real-character'},{linkedMonsterId:'real-monster'},{visibility:'dm'},{type:'player'},{guidedCompanion:{version:1,profile:{...UNSEEN_SERVANT_BODY,canAttack:true}}}]) assert.equal(getTokenMovementMode({...token,...patch},initiative,{isDm:true,userUid:'dm'}),'blocked');
});
