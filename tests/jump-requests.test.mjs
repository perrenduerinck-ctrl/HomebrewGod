import test from 'node:test';
import assert from 'node:assert/strict';
import {mobilityMemory} from './fixtures/mobility-spells.mjs';
import {captureJumpIntent} from '../combat/jumpMovement.js';
import {synchronizeMovementState,toRoomMovementFields} from '../combat/movementSystem.js';
import {validJumpRequest,readJumpRequests,queueJumpRequest,jumpRequestContextChanged} from '../combat/jumpRequests.js';
import {submitJumpRequest,cancelJumpRequest,resolveJumpRequest,readJumpReceipts} from '../combat/jumpPersistence.js';

const measurement={viewportWidth:1000,viewportHeight:1000,pixelsPerSquare:50,feetPerSquare:5};
const review={routeReviewed:true,landingReviewed:true,note:'The DM confirmed the actual clear route, support and legal landing. No separate falling damage is needed for this horizontal landing.'};
async function fixture(){
 const f=mobilityMemory();await f.pay();await f.apply();f.nextTurn(f.target.id);const room=f.read(),token=f.read('tokens',f.target.id),actor=f.read('characters','enemy');token.ownerUid=actor.ownerUid='hero-owner';
 const movement=synchronizeMovementState(room,room.initiativeState,{activeToken:token,baseSpeed:30,recalculateSpeed:true});Object.assign(room,toRoomMovementFields(movement));
 const intent=captureJumpIntent({actor,token,effects:f.effects(),worldTime:room.worldTime,movement,start:{x:token.x,y:token.y,elevation:token.elevation},landing:{x:token.x+15,y:token.y,elevation:token.elevation},horizontalFeet:15});
 const submit={...f.deps,userUid:'hero-owner',tokenId:token.id,requestId:'jump-one',measurement,intent},resolve={...f.deps,sourceKind:'characters',sourceActorId:'enemy',requestId:'jump-one',review};
 return {...f,room,token,actor,intent,submit,resolve};
}

test('owner jump declarations spend nothing and the actual DM approval moves and charges once',async()=>{
 const f=await fixture(),submitted=await submitJumpRequest(f.submit);assert.equal(submitted.direct,false);assert(validJumpRequest(submitted.request));assert.equal(f.read().movementState.movementSpent,0);assert.equal(f.read('tokens',f.target.id).x,30);assert.equal(readJumpRequests(f.read('characters','enemy').combat).length,1);
 const first=await resolveJumpRequest(f.resolve);assert.equal(first.alreadyResolved,false);assert.equal(first.receipt.result.costFeet,15);assert.equal(f.read().movementState.movementSpent,15);assert.equal(f.read().movementState.movementRemaining,15);assert.equal(f.read('tokens',f.target.id).x,45);assert.equal(f.read('characters','enemy').combat.jumpRequests[0].status,'applied');assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);assert.equal((await resolveJumpRequest(f.resolve)).alreadyResolved,true);assert.equal(f.read().movementState.movementSpent,15);assert.equal(readJumpReceipts(f.read()).length,1);
});

test('owner cancellation and DM rejection retain the declaration and spend no movement',async()=>{
 const f=await fixture();await submitJumpRequest(f.submit);await cancelJumpRequest({...f.deps,userUid:'hero-owner',sourceActorId:'enemy',requestId:'jump-one'});assert.equal(f.read('characters','enemy').combat.jumpRequests[0].status,'cancelled');assert.equal(f.read().movementState.movementSpent,0);assert.equal(readJumpReceipts(f.read()).length,0);
 const g=await fixture();await submitJumpRequest(g.submit);await resolveJumpRequest({...g.resolve,reject:true,review:{note:'The actual proposed landing has no support; the DM rejected this route.'}});assert.equal(g.read('characters','enemy').combat.jumpRequests[0].status,'rejected');assert.equal(readJumpReceipts(g.read())[0].status,'rejected');assert.equal(g.read().movementState.movementSpent,0);
});

test('unknown or expired jump benefits, changed turns and changed physical positions cannot move the token',async()=>{
 for(const change of [f=>f.read().worldTime=160,f=>f.read().initiativeState.turnCounter++,f=>f.read('tokens',f.target.id).x++,f=>f.read('characters','enemy').abilities.scores.str=12]){const f=await fixture();await submitJumpRequest(f.submit);change(f);const before=structuredClone(f.read('tokens',f.target.id));await assert.rejects(resolveJumpRequest(f.resolve),/changed|before.*approved/);assert.deepEqual(f.read('tokens',f.target.id),before);assert.equal(f.read().movementState.movementSpent,0);assert.equal(readJumpReceipts(f.read()).length,0);}
});

test('a forged owner approval or different declaration under an old ID cannot acquire DM authority',async()=>{
 const f=await fixture();await submitJumpRequest(f.submit);await assert.rejects(resolveJumpRequest({...f.resolve,userUid:'hero-owner'}),/Only the current room DM/);await resolveJumpRequest(f.resolve);const row=f.read('characters','enemy').combat.jumpRequests[0];row.intent.landing.x++;row.intent.horizontalFeet++;await assert.rejects(resolveJumpRequest(f.resolve),/different recorded declaration/);assert.equal(f.read('tokens',f.target.id).x,45);assert.equal(f.read().movementState.movementSpent,15);
});

test('direct DM requests preserve the same review, history and movement safeguards',async()=>{
 const f=await fixture(),submitted=await submitJumpRequest({...f.submit,userUid:'dm'});assert.equal(submitted.direct,true);assert.equal(readJumpRequests(f.read('characters','enemy').combat).length,0);const applied=await resolveJumpRequest({...f.resolve,directRequest:submitted.request});assert.equal(applied.receipt.status,'applied');assert.equal(f.read().movementState.movementSpent,15);assert.equal(f.read('characters','enemy').combat.jumpRequests[0].status,'applied');
});

test('high jumps retain their actual peak and supported landing, with fractional normal movement cost',async()=>{
 const f=await fixture();f.intent.kind='high';f.intent.horizontalFeet=0;f.intent.peakHeightFeet=4.5;f.intent.landing={...f.intent.start,elevation:f.intent.start.elevation+4.5};await submitJumpRequest(f.submit);await resolveJumpRequest({...f.resolve,review:{...review,note:'The DM checked the actual supported ledge 4.5 feet above this standing jump origin; no falling damage is implied.'}});assert.equal(f.read('tokens',f.target.id).elevation,4.5);assert.equal(f.read().movementState.movementSpent,4.5);assert.equal(f.read().movementState.movementRemaining,25.5);assert.equal(readJumpReceipts(f.read())[0].result.distanceFeet,4.5);
});

test('prone, zero-speed, changed owner and malformed declarations cannot be proposed as a legal jump',async()=>{
 for(const change of [f=>f.actor.conditions=['prone'],f=>f.token.movementSpeed=0,f=>f.token.ownerUid='different-owner',f=>f.intent.version=9]){const f=await fixture();change(f);await assert.rejects(submitJumpRequest(f.submit),/Stand up|nonzero|control|pending|current-turn|jump/);assert.equal(readJumpRequests(f.read('characters','enemy').combat).length,0);assert.equal(f.read().movementState.movementSpent,0);}
});

test('one creature cannot queue different pending jumps and malformed queue history is retained for review',async()=>{
 const f=await fixture();await submitJumpRequest(f.submit);await assert.rejects(submitJumpRequest({...f.submit,requestId:'another-jump'}),/pending jump/);const request=f.read('characters','enemy').combat.jumpRequests[0],before=structuredClone(request);assert.equal(jumpRequestContextChanged(request,f.token,f.read()),false);const duplicate=structuredClone(request);duplicate.id='other';assert.throws(()=>queueJumpRequest(f.read('characters','enemy').combat,duplicate),/pending jump/);request.version=99;assert.throws(()=>readJumpRequests(f.read('characters','enemy').combat),/saved jump requests/);assert.equal(request.version,99);assert.equal(before.version,1);
});
