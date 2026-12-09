import {submitRepeatSpellAttackRequest,closeRepeatSpellAttackRequest} from '../spells/spellRepeatAttackRequestPersistence.js';
import {approveRepeatAttackRequestDeclaration,settleRepeatAttackRequest} from '../spells/spellRepeatAttackRequests.js';
import {activateRepeatSpellAttack} from '../spells/spellRepeatAttackPersistence.js';
import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,runTransaction,serverTimestamp} from 'firebase/firestore';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {prepareRepeatAttackCastingGuard} from '../spells/spellRepeatAttackCapture.js';
import {repeatAttackReviewFacts} from '../spells/spellRepeatAttackResults.js';
import {openCastInterruption,cancelInterruptedCast} from '../combat/castInterruptionPersistence.js';
const ROOM='REPEAT-ATTACKS',OWNER='repeat-owner',DM='repeat-dm';
const profile={version:1,action:'bonus-action',moveFeet:20,reachFeet:5,placementRequiresSight:false,moveRequiresSight:false,recast:'same-spell-replaces'};
const spell=()=>({...structuredClone(getDefaultSpellById('spiritual-weapon')),behavior:{version:1,presets:['attack-damage'],params:{maxTargets:1,initialDamage:true,repeatAttack:profile}}});
let environment;
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);environment=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>environment?.cleanup());beforeEach(async()=>environment.clearFirestore());
const client=(uid=DM)=>environment.authenticatedContext(uid).firestore();
const read=async(path=[],db=client())=>(await getDoc(doc(db,'rooms',ROOM,...path))).data();
async function patch(path,value){const actor=['characters','monsters'].includes(path[0])?await read(path):null;return updateDoc(doc(client(),'rooms',ROOM,...path),{...value,...(actor?{revision:actor.revision+1}:{})});}
async function makePrivate(path){if(path[0]!=='tokens')return patch(path,{visibility:'dm',name:'Hidden current name'});const db=client();return runTransaction(db,async tx=>{const from=doc(db,'rooms',ROOM,...path),token=(await tx.get(from)).data();tx.set(doc(db,'rooms',ROOM,'dmTokens',path[1]),{...token,visibility:'dm',name:'Hidden current name'});tx.delete(from);});}
const deps=(db=client(),userUid=DM)=>({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid,sourceKind:'characters',sourceActorId:'caster',requestId:'weapon-cast'});
async function seed({empty=false,queued=true}={}){
 const s=spell(),actor={id:'caster',roomCode:ROOM,ownerUid:OWNER,visibility:'shared',revision:1,level:12,abilities:{scores:{wis:18,cha:14}},combat:{currentHp:40,maxHp:40,proficiencyBonus:4,spellOutcomes:[]},magic:{spellSourceModelVersion:3,slots:{2:2},spellSources:[{sourceId:'cleric-main',sourceType:'class',classId:'cleric',sourceName:'Cleric',spellcastingAbility:'wis',selectedSpellIds:[s.id],spellStates:{[s.id]:{prepared:true,known:true}}}]}},caster={id:'caster-token',ownerUid:OWNER,visibility:'shared',linkedCharacterId:'caster',x:50,y:50,elevation:0,sceneId:'scene',floorId:'floor'},target={id:'target',ownerUid:'other-owner',visibility:'shared',name:'Patient',linkedCharacterId:'patient',x:57,y:50,elevation:0,sceneId:'scene',floorId:'floor',currentHp:40,maxHp:40},option=getCharacterSpellSlotOptions(actor,s).find(option=>option.kind==='normal'&&option.level===2),request=createSpellOutcomeRequest({id:'weapon-cast',spell:s,slot:option,casterToken:caster,tokens:[target],target:{affectedTokens:empty?[]:[target],repeatAttackPoint:{x:55,y:50,elevation:0}},areaMetrics:{width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5},mapId:'map',castingContext:{worldTime:100},random:()=>.5}),source=queued?applyConfirmedSpellCast(actor,s,{...option,outcomeRequest:request}):actor;
 await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,value]of [[[],{roomCode:ROOM,dmUid:DM,worldTime:100,currentMap:{id:'map'}}],[['players',OWNER],{uid:OWNER,role:'player'}],[['characters','caster'],source],[['characters','patient'],{roomCode:ROOM,ownerUid:'other-owner',visibility:'shared',revision:1,combat:{currentHp:40,maxHp:40}}],[['tokens','caster-token'],caster],[['tokens','target'],target]])await setDoc(doc(db,'rooms',ROOM,...path),value);});return {s,option,request};
}
const apply=extra=>applySpellOutcome({...deps(),decisions:{target:{outcome:'hit'}},context:{worldTime:100},...extra});
test('real owner payment registers a pending weapon with fresh completion time and exactly one selected slot',async()=>{
 const {s,request}=await seed({queued:false});await patch([],{worldTime:150});const db=client(OWNER);await runTransaction(db,async tx=>{const ref=doc(db,'rooms',ROOM,'characters','caster'),actor=(await tx.get(ref)).data(),room=(await tx.get(doc(db,'rooms',ROOM))).data(),token=(await tx.get(doc(db,'rooms',ROOM,'tokens','caster-token'))).data(),actual=getCharacterSpellSlotOptions(actor,s).find(option=>option.kind==='normal'&&option.level===2),next=applyConfirmedSpellCast(actor,s,{...actual,outcomeRequest:request});await prepareRepeatAttackCastingGuard(tx,{db,doc,roomCode:ROOM,before:actor,after:next,sourceActorId:'caster',token,room});tx.update(ref,{magic:next.magic,combat:next.combat,revision:actor.revision+1});});const source=await read(['characters','caster']);assert.equal(source.magic.slotUsage.normal[2],1);assert.equal(source.combat.spellRepeatAttacks[0].status,'pending');assert.equal(source.combat.spellRepeatAttacks[0].startedAtWorldTime,150);assert.equal(source.combat.spellOutcomes[0].repeatAttack.state.expiresAtWorldTime,210);
});
test('two independent DMs commit initial damage, weapon activation and room authority once',async()=>{
 await seed();const results=await Promise.allSettled([apply({db:client()}),apply({db:client()})]);assert.equal(results.filter(result=>result.status==='fulfilled'&&!result.value.alreadyApplied).length,1);for(const result of results)if(result.status==='rejected')assert.match(result.reason.message,/contention|ABORTED|PERMISSION_DENIED/i);assert.equal((await read(['characters','patient'])).combat.currentHp,31);const source=await read(['characters','caster']);assert.equal(source.combat.spellRepeatAttacks[0].status,'active');assert.equal(source.magic.slotUsage.normal[2],1);assert.equal((await read()).spellRepeatAttackRevision,1);assert.equal((await apply()).alreadyApplied,true);assert.equal((await read()).spellRepeatAttackRevision,1);
});
test('a zero-target cast requires real DM authority even when the player owns every written actor',async()=>{
 await seed({empty:true});const db=client(OWNER);await assert.rejects(apply({...deps(db,OWNER)}),/Only the current room DM/);await assert.rejects(apply({...deps(db,DM)}),/permission|PERMISSION_DENIED/i);await assertFails(updateDoc(doc(db,'rooms',ROOM),{spellRepeatAttackRevision:1}));assert.equal((await read(['characters','caster'])).combat.spellRepeatAttacks[0].status,'pending');assert.equal((await read()).spellRepeatAttackRevision,undefined);await apply();assert.equal((await read(['characters','caster'])).combat.spellRepeatAttacks[0].status,'active');assert.equal((await read(['characters','patient'])).combat.currentHp,40);
});
test('privacy changes after payment refuse public results while preserving the original pending cast for dismissal',async()=>{
 for(const path of [['tokens','target'],['characters','patient'],['tokens','caster-token'],['characters','caster']]){await environment.clearFirestore();await seed();await makePrivate(path);const before=await read(['characters','caster']);await assert.rejects(apply(),/private|caster token|target no longer exists/i);assert.deepEqual(await read(['characters','caster']),before);assert.equal((await read(['characters','patient'])).combat.currentHp,40);assert.equal((await read()).spellRepeatAttackRevision,undefined);assert(!JSON.stringify((await read(['characters','caster'])).combat.spellOutcomes).includes('Hidden current name'));await apply({dismiss:true});assert.equal((await read(['characters','caster'])).combat.spellRepeatAttacks[0].status,'ended');}
});
test('missing or unfamiliar effect mirrors roll back HP and remain dismissible without erasing the saved payload',async()=>{
 await seed();const unknown=[{version:99,id:'unfamiliar'}];await patch(['characters','caster'],{'combat.spellRepeatAttacks':unknown});await assert.rejects(apply(),/weapon list needs DM review/);assert.equal((await read(['characters','patient'])).combat.currentHp,40);await apply({dismiss:true});const source=await read(['characters','caster']);assert.deepEqual(source.combat.spellRepeatAttacks,unknown);assert.equal(source.combat.spellOutcomes[0].repeatAttackResult.status,'dismissed-needs-state-review');assert.equal((await read()).spellRepeatAttackRevision,1);
});
test('initial position reviews are bound to the current creature facts under real permissions',async()=>{
 await seed();await patch(['tokens','target'],{x:58});await assert.rejects(apply(),/target moved or changed/);const decision={repeatChangedTargetReviewed:true,repeatContextReview:'The DM checked the attack at its original moment.',repeatTargetFacts:[]};await assert.rejects(apply({decisions:{target:{outcome:'hit'},$spell:decision}}),/fresh DM context/);const facts=repeatAttackReviewFacts([{...(await read(['tokens','target'])),id:'target'}]);await apply({decisions:{target:{outcome:'hit'},$spell:{...decision,repeatTargetFacts:facts}}});assert.equal((await read(['characters','patient'])).combat.currentHp,31);assert.equal((await read()).spellRepeatAttackRevision,1);
});
test('a moved initial target aborts owner payment before spending the chosen slot',async()=>{
 const {s,request}=await seed({queued:false});await patch(['tokens','target'],{x:90});const db=client(OWNER);await assert.rejects(runTransaction(db,async tx=>{const ref=doc(db,'rooms',ROOM,'characters','caster'),actor=(await tx.get(ref)).data(),room=(await tx.get(doc(db,'rooms',ROOM))).data(),token=(await tx.get(doc(db,'rooms',ROOM,'tokens','caster-token'))).data(),actual=getCharacterSpellSlotOptions(actor,s).find(option=>option.kind==='normal'&&option.level===2),next=applyConfirmedSpellCast(actor,s,{...actual,outcomeRequest:request});await prepareRepeatAttackCastingGuard(tx,{db,doc,roomCode:ROOM,before:actor,after:next,sourceActorId:'caster',token,room});tx.update(ref,{magic:next.magic,combat:next.combat,revision:actor.revision+1});}),/initial weapon target changed/);assert.equal((await read(['characters','caster'])).magic.slotUsage,undefined);assert.deepEqual((await read(['characters','caster'])).combat.spellOutcomes,[]);
});
test('actual interruption cancellation ends the pending weapon and records DM-only room authority without HP',async()=>{
 await seed();await openCastInterruption({...deps(),stackId:'weapon-stack'});await cancelInterruptedCast({...deps(),stackId:'weapon-stack',reason:'The DM cancels the original weapon casting.'});const source=await read(['characters','caster']);assert.equal(source.combat.spellOutcomes[0].status,'dismissed');assert.equal(source.combat.spellRepeatAttacks[0].status,'ended');assert.equal((await read(['characters','patient'])).combat.currentHp,40);assert.equal((await read()).spellRepeatAttackRevision,1);
});

async function activeFixture(){
 await seed({empty:true});await apply();await patch([],{worldTime:106,initiativeState:{combatActive:true,currentCombatantId:'caster-token',turnCounter:1,roundNumber:1,initiativeOrder:[{tokenId:'caster-token'}]}});
 return {effectId:'repeat-weapon-cast',commandId:'later-command',expectedRevision:1,destination:{x:60,y:50,elevation:0},targetTokenId:'target'};
}
const activate=(declaration,extra={})=>activateRepeatSpellAttack({...deps(),declaration,random:()=>.5,...extra});

test('two actual DM clients save one later attack and spend one bonus action with no second slot payment',async()=>{
 const declaration=await activeFixture(),results=await Promise.allSettled([activate(declaration,{db:client()}),activate(declaration,{db:client()})]);assert.equal(results.filter(result=>result.status==='fulfilled'&&!result.value.alreadyApplied).length,1);for(const result of results)if(result.status==='rejected')assert.match(result.reason.message,/contention|ABORTED|PERMISSION_DENIED/i);
 const source=await read(['characters','caster']);assert.equal(source.combat.spellRepeatAttacks[0].commands.length,1);assert.equal(source.combat.spellRepeatAttacks[0].point.x,60);assert.equal(source.magic.slotUsage.normal[2],1);assert.equal(source.combat.spellOutcomes.filter(row=>row.repeatAction).length,1);assert.equal(source.combat.spellOutcomes.find(row=>row.repeatAction).damage[0].total,9);assert.equal(source.combat.spellTurnState.spellCastCount,0);assert.equal((await read(['combatTurns','caster-token'])).bonusActionsRemaining,0);assert.equal((await read(['characters','patient'])).combat.currentHp,40);assert.equal((await read()).spellRepeatAttackRevision,2);
 await patch(['tokens','target'],{x:90});await patch([],{worldTime:200});const replay=await activate(declaration,{random:()=>{throw Error('committed replay cannot roll');}});assert.deepEqual(replay,{alreadyApplied:true,requestId:'attack-later-command'});assert.equal((await read()).spellRepeatAttackRevision,2);
});

test('the later movement authority write rejects an owner forging DM identity even when all other writes are owned',async()=>{
 const declaration={...await activeFixture(),targetTokenId:''},db=client(OWNER);await assert.rejects(activate(declaration,{db,userUid:OWNER}),/Only the room DM/);await assert.rejects(activate(declaration,{db,userUid:DM}),/permission|PERMISSION_DENIED/i);const source=await read(['characters','caster']);assert.equal(source.combat.spellRepeatAttacks[0].commands.length,0);assert.equal(source.combat.spellRepeatAttacks[0].point.x,55);assert.equal(source.magic.slotUsage.normal[2],1);assert.equal((await read(['combatTurns','caster-token'])),undefined);assert.equal((await read()).spellRepeatAttackRevision,1);
});

test('a different second activation cannot move or queue another attack after the turn bonus action was spent',async()=>{
 const declaration=await activeFixture();await activate(declaration);const before=await read(['characters','caster']);await assert.rejects(activate({...declaration,commandId:'second',expectedRevision:2,destination:{x:55,y:50,elevation:0}}),/No Bonus Action remains/);assert.deepEqual(await read(['characters','caster']),before);assert.equal((await read()).spellRepeatAttackRevision,2);
});

test('later public automation refuses a target or its linked actor becoming private and preserves the pending action',async()=>{
 for(const path of [['tokens','target'],['characters','patient']]){await environment.clearFirestore();const declaration=await activeFixture();await makePrivate(path);const before=await read(['characters','caster']);await assert.rejects(activate(declaration),/private/);assert.deepEqual(await read(['characters','caster']),before);assert.equal((await read(['combatTurns','caster-token'])),undefined);assert.equal((await read()).spellRepeatAttackRevision,1);}
});

const ownerSubmit=(declaration,extra={})=>submitRepeatSpellAttackRequest({...deps(client(OWNER),OWNER),declaration,...extra});
const ownerApprove=(declaration,extra={})=>activateRepeatSpellAttack({...deps(),ownerRequestId:declaration.commandId,...extra});

test('real owner submission changes only its request record and two DM clients approve one authoritative activation',async()=>{
 const declaration=await activeFixture(),before=await read(['characters','caster']);await ownerSubmit(declaration);const pending=await read(['characters','caster']);assert.equal(pending.combat.spellRepeatAttackRequests[0].status,'pending');assert.deepEqual(pending.combat.spellRepeatAttacks,before.combat.spellRepeatAttacks);assert.equal(pending.magic.slotUsage.normal[2],1);assert.equal((await read(['combatTurns','caster-token'])),undefined);assert.equal((await read()).spellRepeatAttackRevision,1);
 const results=await Promise.allSettled([ownerApprove(declaration,{db:client()}),ownerApprove(declaration,{db:client()})]);assert.equal(results.filter(result=>result.status==='fulfilled'&&!result.value.alreadyApplied).length,1);for(const result of results)if(result.status==='rejected')assert.match(result.reason.message,/contention|ABORTED|PERMISSION_DENIED/i);
 const source=await read(['characters','caster']),room=await read();assert.equal(source.combat.spellRepeatAttackRequests[0].status,'applied');assert.equal(source.combat.spellOutcomes.filter(row=>row.repeatAction).length,1);assert.equal(source.magic.slotUsage.normal[2],1);assert.equal(room.spellRepeatAttackMarkers[0].point.x,60);assert.equal(room.spellRepeatAttackMarkers[0].commands[0].id,declaration.commandId);assert.equal((await read(['combatTurns','caster-token'])).bonusActionsRemaining,0);assert.equal((await read(['characters','patient'])).combat.currentHp,40);assert.equal((await ownerApprove(declaration)).alreadyApplied,true);assert.equal((await read()).spellRepeatAttackRevision,2);
});

test('an owner cannot approve its movement request by passing a forged DM UID to the action API',async()=>{
 const declaration={...await activeFixture(),targetTokenId:''};await ownerSubmit(declaration);const source=await read(['characters','caster']),room=await read();await assert.rejects(ownerApprove(declaration,{db:client(OWNER),userUid:DM}),/permission|PERMISSION_DENIED/i);assert.deepEqual(await read(['characters','caster']),source);assert.deepEqual(await read(),room);assert.equal((await read(['combatTurns','caster-token'])),undefined);
});

test('a real owner-writable applied flag cannot pass as a DM room command receipt',async()=>{
 const declaration=await activeFixture();await ownerSubmit(declaration);const source=await read(['characters','caster']),request=source.combat.spellRepeatAttackRequests[0],approved=approveRepeatAttackRequestDeclaration(request),forged=settleRepeatAttackRequest(request,{status:'applied',byUid:DM,requestId:'attack-'+request.id,weaponRevision:declaration.expectedRevision+1,approvedDeclaration:approved});await updateDoc(doc(client(OWNER),'rooms',ROOM,'characters','caster'),{'combat.spellRepeatAttackRequests':[forged],revision:source.revision+1});const before=await read(['characters','caster']);await assert.rejects(ownerApprove(declaration),/no matching DM-approved/);assert.deepEqual(await read(['characters','caster']),before);assert.equal((await read()).spellRepeatAttackMarkers[0].commands.length,0);assert.equal((await read(['combatTurns','caster-token'])),undefined);
});

test('an owner can cancel a request but cannot forge DM rejection or modify the public marker',async()=>{
 const declaration=await activeFixture();await ownerSubmit(declaration);const args={...deps(client(OWNER),OWNER),requestId:declaration.commandId,reason:'This declaration is withdrawn.'};await assert.rejects(closeRepeatSpellAttackRequest({...args,status:'rejected'}),/only the DM/);await assert.rejects(closeRepeatSpellAttackRequest({...args,userUid:DM,status:'rejected'}),/permission|PERMISSION_DENIED/i);await closeRepeatSpellAttackRequest({...args,status:'cancelled'});assert.equal((await read(['characters','caster'])).combat.spellRepeatAttackRequests[0].status,'cancelled');assert.equal((await read()).spellRepeatAttackRevision,1);assert.equal((await read(['combatTurns','caster-token'])),undefined);await assertFails(updateDoc(doc(client(OWNER),'rooms',ROOM),{spellRepeatAttackMarkers:[]}));
});
