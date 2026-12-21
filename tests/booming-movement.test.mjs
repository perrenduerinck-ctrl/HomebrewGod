import test from 'node:test';
import assert from 'node:assert/strict';
import {initialBoomMemory,boomEvent,measurement} from './fixtures/booming-movement.mjs';
import {readSpellMovementJournal,recordSpellMovement,validSpellMovementReceipt} from '../combat/spellMovementJournal.js';
import {reconcileWeaponCantripBoom} from '../spells/weaponCantripBoomMovementPersistence.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {createBoomMovementObserver} from '../spells/weaponCantripBoomObserver.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {advanceBoomMovement} from '../spells/weaponCantripBoomMovement.js';
import {chargedProjectilePosition} from '../spells/chargedProjectiles.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
const reconcile=(m,extra={})=>reconcileWeaponCantripBoom({...m.deps,sourceActorId:'caster',eventId:boomEvent(m).id,...extra});
const nextCaster=m=>{m.read().spellTurns.tokens['characters:caster'].starts++;m.read().spellTurns.revision++;m.read().initiativeState.currentCombatantId='caster-token';};
const journal=m=>readSpellMovementJournal(m.read('characters','enemy'));
const settle=()=>new Promise(resolve=>setImmediate(resolve));

test('the actual owner movement command journals two short out-and-back moves and queues one thunder result without a new action',async()=>{
 const m=await initialBoomMemory(),paid=structuredClone(m.read('characters','caster').combat.spellTurnState);assert.equal(boomEvent(m).version,2);await m.move(16.5);assert.equal(journal(m).receipts[0].distanceFeet,2.5);await m.move(14);assert.equal(journal(m).receipts.length,2);assert.equal(m.read('tokens','target-token').x,14);
 const result=await reconcile(m);assert.equal(result.status,'queued');assert.match(boomEvent(m).decision.note,/Automatic/);assert.equal(m.read('characters','enemy').combat.currentHp,20);await applySpellOutcome({...m.applyDeps,requestId:result.requestId});assert.equal(m.read('characters','enemy').combat.currentHp,10);assert.deepEqual(m.read('characters','caster').combat.spellTurnState,paid);assert.equal((await reconcile(m)).changed,false);
});
test('partial paths are checkpointed and acknowledged receipts may be pruned without losing cumulative travel',async()=>{
 const m=await initialBoomMemory();await m.move(16);await reconcile(m);assert.equal(boomEvent(m).movement.feet,2);assert.equal(boomEvent(m).movement.lastSequence,1);await m.move(19);assert.equal(journal(m).receipts.length,1);assert.equal(journal(m).receipts[0].sequence,2);await reconcile(m);assert.equal(boomEvent(m).status,'queued');
});
test('doubled crawling cost does not become doubled willing distance',async()=>{
 const m=await initialBoomMemory({prone:true});await m.move(16.5);assert.equal(m.read().movementState.movementSpent,5);await reconcile(m);assert.equal(boomEvent(m).status,'pending');assert.equal(boomEvent(m).movement.feet,2.5);await m.move(19);assert.equal(m.read().movementState.movementSpent,10);await reconcile(m);assert.equal(boomEvent(m).status,'queued');
});
test('the DM movement-budget override is a review case and never mislabeled as a physical spell push',async()=>{
 const m=await initialBoomMemory();await m.move(20,{dm:true,force:true});assert.equal(journal(m).receipts[0].kind,'review');await reconcile(m);assert.equal(boomEvent(m).status,'pending');assert.match(boomEvent(m).movement.needsReview,/willing-movement/);
});
test('known forced movement advances the position chain without contributing willing distance',async()=>{
 const m=await initialBoomMemory(),token=m.read('tokens','target-token'),from={x:token.x,y:token.y,elevation:0},to={...from,x:34};recordSpellMovement(m.read('characters','enemy'),{room:m.read(),token,from,to,kind:'forced',commandId:'known-push'});token.x=34;await reconcile(m);assert.equal(boomEvent(m).movement.feet,0);assert.equal(boomEvent(m).movement.lastSequence,1);await m.move(39);await reconcile(m);assert.equal(boomEvent(m).status,'queued');
});
test('the real Gust result handler journals its push atomically as forced movement and leaves willing distance at zero',async()=>{
 const m=await initialBoomMemory(),token=m.read('tokens','target-token');token.sizeCategory='medium';const caster=m.read('tokens','caster-token'),request=createSpellOutcomeRequest({id:'gust-push',spell:getDefaultSpellById('gust'),slot:{kind:'cantrip',level:0,spellSaveDc:13},casterToken:caster,tokens:[token],target:{affectedTokens:[token]},castingContext:{worldTime:100},mapId:'map',areaMetrics:{width:1000,height:500,pixelsPerSquare:50,feetPerSquare:5}});request.sourceActorKey='characters:caster';m.read('characters','caster').combat.spellOutcomes.push(request);
 await applySpellOutcome({...m.applyDeps,requestId:request.id,decisions:{'target-token':{outcome:'failed-save',forcedMoveAction:'move',forcedMoveConfirmed:true,forcedMoveSnapshot:{from:{x:14,y:10,elevation:0},to:{x:19,y:10,elevation:0},formId:'',linkKey:'characters:enemy',objectRefs:[]}}}});assert.equal(m.read('tokens','target-token').x,19);assert.equal(journal(m).receipts[0].kind,'forced');await reconcile(m);assert.equal(boomEvent(m).movement.feet,0);assert.equal(boomEvent(m).status,'pending');await m.move(24);await reconcile(m);assert.equal(boomEvent(m).status,'queued');
});
test('unrecorded teleport/free movement and even an out-and-back stamp change produce a review without thunder',async()=>{
 for(const change of [token=>{token.x+=10;},token=>{token.movedAtMillis=12345;}]){const m=await initialBoomMemory();change(m.read('tokens','target-token'));await reconcile(m);assert.equal(boomEvent(m).status,'pending');assert.match(boomEvent(m).movement.needsReview,/without a matching receipt/);assert.equal(m.read('characters','enemy').combat.currentHp,20);}
});
test('a connected DM can recover earned movement after the caster’s next turn, but travel after expiry never triggers',async()=>{
 const earned=await initialBoomMemory();await earned.move(19);nextCaster(earned);await reconcile(earned);assert.equal(boomEvent(earned).status,'queued');
 const late=await initialBoomMemory();nextCaster(late);late.read().initiativeState.currentCombatantId='target-token';await late.move(19);await reconcile(late);assert.equal(boomEvent(late).status,'expired');assert.equal(late.read('characters','enemy').combat.currentHp,20);
 const quiet=await initialBoomMemory();nextCaster(quiet);await reconcile(quiet);assert.equal(boomEvent(quiet).status,'expired');assert.match(boomEvent(quiet).decision.note,/Automatic/);
});
test('missing, rewound, invalid and overflowing movement journals remain visible review cases',async()=>{
 for(const change of [m=>{m.read('characters','enemy').combat.spellMovementJournal.receipts=[];},m=>{m.read('characters','enemy').combat.spellMovementJournal.sequence=0;},m=>{m.read('characters','enemy').combat.spellMovementJournal.receipts[0].distanceFeet=99;}]){const m=await initialBoomMemory();await m.move(16);change(m);await reconcile(m);assert.equal(boomEvent(m).status,'pending');assert(boomEvent(m).movement.needsReview);}
 const overflow=await initialBoomMemory();for(let i=0;i<100;i++){const token=overflow.read('tokens','target-token'),x=i%2?14:14.01;recordSpellMovement(overflow.read('characters','enemy'),{room:overflow.read(),token,from:{x:token.x,y:token.y,elevation:0},to:{x,y:token.y,elevation:0},measurement,kind:'willing',commandId:'tiny-'+i});token.x=x;}assert.equal(journal(overflow).receipts.length,96);assert.equal(journal(overflow).overflowFrom,97);await reconcile(overflow);assert.match(boomEvent(overflow).movement.needsReview,/overflowed/);
});
test('aliases and overlapping copies require review and do not produce duplicate automatic damage',async()=>{
 const alias=await initialBoomMemory(),token={...alias.read('tokens','target-token'),id:'enemy-alias'};recordSpellMovement(alias.read('characters','enemy'),{room:alias.read(),token,from:{x:14,y:10,elevation:0},to:{x:19,y:10,elevation:0},measurement,kind:'willing',commandId:'alias-move'});await reconcile(alias);assert.match(boomEvent(alias).movement.needsReview,/alias/);
 const overlap=await initialBoomMemory(),other={...structuredClone(boomEvent(overlap)),id:'boom-other',castId:'other'};overlap.read().spellWeaponCantripBooms.push(other);await overlap.move(19);await reconcile(overlap);assert.match(boomEvent(overlap).movement.needsReview,/Overlapping/);assert.equal(overlap.read('characters','enemy').combat.currentHp,20);
});
test('earlier paid version-three casts remain manual and do not acquire automatic movement semantics',async()=>{
 const old=await initialBoomMemory({legacy:true});assert.equal(boomEvent(old).version,1);await old.move(19);assert.equal(old.read('characters','enemy').combat.spellMovementJournal,undefined);assert.equal((await reconcile(old)).changed,false);
});
test('malformed movement data cannot block ordinary movement, and only the current DM can drain receipts',async()=>{
 const m=await initialBoomMemory();m.read('characters','enemy').combat.spellMovementJournal={broken:true};await m.move(19);assert.equal(m.read('tokens','target-token').x,19);await assert.rejects(reconcile(m,{userUid:'target-owner'}),/Only the current room DM/);await reconcile(m);assert.match(boomEvent(m).movement.needsReview,/receipts need DM review/);
});
test('a forged distance cannot pass receipt validation without matching the actual segment and saved scale',async()=>{
 const m=await initialBoomMemory();await m.move(16);const receipt=structuredClone(journal(m).receipts[0]);assert(validSpellMovementReceipt(receipt));receipt.distanceFeet=5;assert.equal(validSpellMovementReceipt(receipt),false);
});
test('separate monster bodies sharing one template retain each other’s unprocessed receipts without sharing travelled distance',async()=>{
 const m=await initialBoomMemory(),base=boomEvent(m),first={id:'first-body',linkedMonsterId:'goblin',x:14,y:10,elevation:0,sceneId:'scene',floorId:'floor'},second={...first,id:'second-body',x:40},actor={spellcasting:{}};
 const make=(token,castId)=>({...structuredClone(base),id:'boom-'+castId,castId,primary:{...base.primary,tokenId:token.id,characterId:'',monsterId:'goblin',position:chargedProjectilePosition(token)},movement:{...base.movement,lastPosition:chargedProjectilePosition(token)}}),a=make(first,'first'),b=make(second,'second');m.read().spellWeaponCantripBooms=[a,b];
 recordSpellMovement(actor,{room:m.read(),token:first,from:{x:14,y:10,elevation:0},to:{x:16,y:10,elevation:0},measurement,kind:'willing',commandId:'first-walk'});first.x=16;recordSpellMovement(actor,{room:m.read(),token:second,from:{x:40,y:10,elevation:0},to:{x:60,y:10,elevation:0},kind:'forced',commandId:'second-push'});second.x=60;assert.equal(readSpellMovementJournal(actor,'monsters').receipts.length,2);const one=advanceBoomMovement(a,actor,first,m.read()),two=advanceBoomMovement(b,actor,second,m.read());assert.equal(one.operation,'none');assert.equal(one.cursor.feet,2);assert.equal(two.operation,'none');assert.equal(two.cursor.feet,0);
});
test('the movement observer coalesces unchanged snapshots, waits for live work, retries failures explicitly and ignores stopped scopes',async()=>{
 const m=await initialBoomMemory();let calls=0,resolve,fail=false,notice='';const observer=createBoomMovementObserver({getRoomData:()=>m.read(),getActors:()=>[],getTokens:()=>[],getIsDm:()=>true,getDependencies:()=>m.deps,onNotice:value=>{notice=value;},reconcile:async()=>{calls++;if(fail)throw Error('Temporary connection failure.');return new Promise(done=>{resolve=done;});}}),events=[boomEvent(m)];observer.refresh(events);observer.refresh(events);await settle();assert.equal(calls,1);observer.refresh(events);assert.equal(calls,1);resolve({changed:false});await settle();observer.refresh(events);await settle();assert.equal(calls,1);fail=true;observer.retry(events[0].id,events);await settle();assert.equal(calls,2);assert.match(notice,/Temporary/);assert.match(observer.error(events[0].id),/Temporary/);fail=false;observer.retry(events[0].id,events);await settle();observer.stop();resolve({changed:true});await settle();assert.equal(observer.error(events[0].id),'');
});
test('owner revision recovery requires explicit opt-in, fresh ownership, the same scope and a genuinely changed character revision',async()=>{
 for(const variation of ['allowed','no-opt-in','other-owner','unchanged','monster','scope']){
  let calls=0,scopeChanged=false;const kind=variation==='monster'?'monsters':'characters',permission=Object.assign(Error('Actual permission rejection.'),{code:'permission-denied'}),snap=(revision,ownerUid='owner')=>({exists:()=>true,data:()=>({revision,ownerUid})});
  const options={db:{},doc:(_,...parts)=>parts.join('/'),roomCode:'ROOM',userUid:'owner',sourceKind:kind,sourceActorId:'actor',allowOwnedCharacterRetry:variation!=='no-opt-in',getCurrentScope:()=>({roomCode:scopeChanged?'OTHER':'ROOM',userUid:'owner'}),runTransaction:async(_db,fn)=>{calls++;return fn({get:async ref=>ref==='rooms/ROOM'?{exists:()=>true,data:()=>({dmUid:'dm'})}:snap(variation==='unchanged'?1:2,variation==='other-owner'?'other':'owner')});}};
  let attempted=0;const result=runActorTransaction(options,async(_tx,capture)=>{attempted++;capture(snap(1));if(attempted===1){if(variation==='scope')scopeChanged=true;throw permission;}return 'recovered';});
  if(variation==='allowed'){assert.equal(await result,'recovered');assert.equal(attempted,2);assert.equal(calls,3);}else{await assert.rejects(result,/Actual permission rejection/);assert.equal(attempted,1);}
 }
});
test('a movement observation arriving during an in-flight drain is picked up after that exact operation finishes',async()=>{
 const m=await initialBoomMemory();let calls=0,finish;const observer=createBoomMovementObserver({getRoomData:()=>m.read(),getActors:()=>[],getTokens:()=>[],getIsDm:()=>true,getDependencies:()=>m.deps,reconcile:async()=>{calls++;return new Promise(resolve=>{finish=resolve;});}});observer.refresh([boomEvent(m)]);await settle();m.read().worldTime++;observer.refresh([boomEvent(m)]);assert.equal(calls,1);finish({changed:false});await settle();await settle();assert.equal(calls,2);observer.stop();finish({changed:false});await settle();
});
