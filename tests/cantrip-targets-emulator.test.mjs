import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,runTransaction,serverTimestamp,Timestamp,GeoPoint,Bytes} from 'firebase/firestore';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {mutateActorDocument} from '../combat/actorDocumentMutation.js';
import {prepareLinkedTargetCastingGuard} from '../spells/spellLinkedTargets.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
const ROOM='CANTRIP-TARGETS',DM='cantrip-dm',OWNER='cantrip-owner',metrics={width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5};
let environment;
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);environment=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>environment?.cleanup());beforeEach(async()=>environment.clearFirestore());
const client=(uid=DM)=>environment.authenticatedContext(uid).firestore();
const read=async(path=[],db=client())=>(await getDoc(doc(db,'rooms',ROOM,...path))).data();
const token=(id,x,hp)=>({id,name:id,roomCode:ROOM,ownerUid:DM,visibility:'shared',linkedMonsterId:'ogre',x,y:0,elevation:0,currentHp:hp,maxHp:20,hp:{current:hp,maximum:20}});
async function seed(id='acid-splash'){
 const caster={id:'caster',ownerUid:OWNER,visibility:'shared',linkedCharacterId:'mage',x:0,y:0,elevation:0,currentHp:20,maxHp:20},targets=[token('first',55,10),token('second',60,8)];
 await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();const actor={roomCode:ROOM,ownerUid:OWNER,revision:1,level:1,abilities:{scores:{int:16}},magic:{knownSpellIds:[id],slots:{1:2},slotUsage:{normal:{1:1}}},combat:{currentHp:20,maxHp:20,savedAt:Timestamp.fromMillis(123456),savedPoint:new GeoPoint(12,34),savedReference:doc(db,'rooms',ROOM,'characters','metadata'),savedBytes:Bytes.fromUint8Array(Uint8Array.from([1,2,3]))}};for(const [path,value]of [[[],{roomCode:ROOM,dmUid:DM,worldTime:100,currentMap:{id:'map'}}],[['players',OWNER],{uid:OWNER,role:'player'}],[['characters','mage'],actor],[['monsters','ogre'],{roomCode:ROOM,ownerUid:DM,revision:1,creatureType:'giant',currentHp:99,maxHp:99,combat:{currentHp:99,maxHp:99},spellcasting:{}}],[['tokens','caster'],caster],...targets.map(t=>[['tokens',t.id],t])])await setDoc(doc(db,'rooms',ROOM,...path),value);});
 const actor=await read(['characters','mage']),spell=getDefaultSpellById(id),slot=getCharacterSpellSlotOptions(actor,spell)[0];assert(slot);const selected=id==='acid-splash'?targets:[targets[0]],request=createSpellOutcomeRequest({id:'actual-cantrip',spell,slot,casterToken:caster,tokens:[caster,...targets],target:{affectedTokens:selected,linkedPrimaryTargetId:selected[0].id},mapId:'map',areaMetrics:metrics,castingContext:{worldTime:100},random:()=>.5});return {spell,request,caster,targets};
}
async function pay(f,{request=f.request,db=client(OWNER)}={}){
 return runTransaction(db,async transaction=>{const sourceRef=doc(db,'rooms',ROOM,'characters','mage'),roomRef=doc(db,'rooms',ROOM),[sourceSnap,roomSnap]=await Promise.all([transaction.get(sourceRef),transaction.get(roomRef)]),before=sourceSnap.data(),selection=getCharacterSpellSlotOptions(before,f.spell)[0],after=mutateActorDocument(before,{actorId:'mage',mutate:actor=>applyConfirmedSpellCast(actor,f.spell,{...selection,outcomeRequest:request})});await prepareLinkedTargetCastingGuard(transaction,{db,doc,roomCode:ROOM,before,after,actorKind:'characters',sourceActorId:'mage',sourceTokenId:'caster',room:roomSnap.data()});transaction.update(sourceRef,{combat:after.combat,magic:after.magic,revision:before.revision+1,updatedAt:serverTimestamp()});});
}
const apply=(extra={})=>applySpellOutcome({db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:DM,sourceKind:'characters',sourceActorId:'mage',requestId:'actual-cantrip',decisions:{$spell:{acknowledgeLinkedTargets:true},first:{outcome:'failed-save'},second:{outcome:'saved'}},context:{worldTime:100},random:()=>.5,...extra});
async function retained(){const actor=await read(['characters','mage']);assert.equal(actor.magic.slotUsage.normal[1],1);assert.equal(actor.combat.savedAt.toMillis(),123456);assert.equal(actor.combat.savedReference.path,'rooms/'+ROOM+'/characters/metadata');assert.deepEqual([actor.combat.savedPoint.latitude,actor.combat.savedPoint.longitude],[12,34]);assert.equal(actor.combat.savedBytes.toBase64(),'AQID');assert.equal(actor.id,undefined);return actor;}
test('two real DMs resolve one paid Acid Splash across two physical monsters from one template, with no slot or template-HP changes',async()=>{
 const f=await seed();await pay(f);await retained();const results=await Promise.all([apply(),apply({db:client()})]);assert.equal(results.filter(r=>r.alreadyApplied).length,1);assert.equal((await read(['tokens','first'])).currentHp,6);assert.equal((await read(['tokens','second'])).currentHp,8);const template=await read(['monsters','ogre']);assert.equal(template.currentHp,99);assert.equal(template.combat.currentHp,99);const actor=await retained();assert.equal(actor.combat.spellOutcomes.length,1);assert.equal(actor.combat.spellOutcomes[0].status,'applied');assert.equal(actor.combat.spellOutcomes[0].targetLimit.maximum,2);assert.equal(actor.combat.spellOutcomes[0].linkedTargetReview.primaryVisibilityRequired,false);assert.equal(actor.combat.spellOutcomes[0].linkedTargetReview.confirmedPrimaryVisibility,undefined);assert.equal((await apply({db:client()})).alreadyApplied,true);assert.equal((await read(['tokens','first'])).currentHp,6);
});
test('an actual owner cannot pay an expanded or missing single-target contract, and no actor fields or resources partly change',async()=>{
 const f=await seed('fire-bolt'),before=await read(['characters','mage']);for(const change of [r=>{r.targetLimit.maximum=2;r.maxTargets=2;},r=>delete r.targetLimit,r=>{r.targets.push({...r.targets[0],tokenId:'second'});r.targetLimit.maximum=2;r.maxTargets=2;}]){const request=structuredClone(f.request);change(request);await assert.rejects(pay(f,{request}),/target limit|Invalid spell/);const after=await read(['characters','mage']);assert.equal(after.revision,before.revision);assert.equal(after.combat.spellOutcomes,undefined);await retained();}assert.equal((await read(['tokens','first'])).currentHp,10);
});
test('fresh database positions, elevations, links and privacy prevent a stale two-target cantrip from spending or queueing',async()=>{
 for(const patch of [{x:64},{elevation:1},{linkedMonsterId:'another-template'},{visibility:'dm'}]){const f=await seed();await environment.withSecurityRulesDisabled(async context=>updateDoc(doc(context.firestore(),'rooms',ROOM,'tokens','second'),patch));await assert.rejects(pay(f),/moved|changed|private/);const actor=await retained();assert.equal(actor.revision,1);assert.equal(actor.combat.spellOutcomes,undefined);}
});
test('a malformed saved target contract cannot apply even with skipped extras; DM dismissal preserves the paid record and SDK values',async()=>{
 const f=await seed();await pay(f);const actor=await read(['characters','mage']),request=actor.combat.spellOutcomes[0];request.targets.push({...request.targets[1],tokenId:'third'});await environment.withSecurityRulesDisabled(async context=>updateDoc(doc(context.firestore(),'rooms',ROOM,'characters','mage'),{'combat.spellOutcomes':[request]}));await assert.rejects(apply({decisions:{$spell:{acknowledgeLinkedTargets:true},first:{outcome:'failed-save'},second:{outcome:'skip'},third:{outcome:'skip'}}}),/manual resolution|invalid targets/);assert.equal((await read(['tokens','first'])).currentHp,10);assert.equal((await read(['tokens','second'])).currentHp,8);await apply({dismiss:true});assert.equal((await retained()).combat.spellOutcomes[0].status,'dismissed');
});
test('an actual owner cannot impersonate the DM to resolve a paid cantrip',async()=>{
 const f=await seed();await pay(f);await assertFails(apply({db:client(OWNER)}));assert.equal((await read(['tokens','first'])).currentHp,10);assert.equal((await retained()).combat.spellOutcomes[0].status,'pending');
});
test('the DM must review captured geometry before damage, and cancellation never refunds or spends unrelated resources',async()=>{
 const f=await seed();await pay(f);await assert.rejects(apply({decisions:{$spell:{acknowledgeLinkedTargets:false},first:{outcome:'failed-save'},second:{outcome:'failed-save'}}}),/Confirm the declared target range/);assert.equal((await read(['tokens','first'])).currentHp,10);await apply({dismiss:true});const actor=await retained();assert.equal(actor.combat.spellOutcomes[0].status,'dismissed');assert.equal((await read(['tokens','first'])).currentHp,10);
});
