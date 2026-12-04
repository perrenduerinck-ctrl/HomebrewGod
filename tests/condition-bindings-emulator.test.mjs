import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,deleteDoc,runTransaction,serverTimestamp} from 'firebase/firestore';
import {createEffectPersistence} from '../effects/effectPersistence.js';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';
import {captureConditionBinding} from '../effects/conditionSourceRules.js';
import {prepareConditionActionGuard} from '../combat/conditionActionGuard.js';
import {prepareConditionMovementGuard} from '../combat/conditionMovementGuard.js';

let environment;
const ROOM='CONDITION-BINDINGS',client=(uid='condition-dm')=>environment.authenticatedContext(uid).firestore();
const source={id:'origin',linkedCharacterId:'charmer',x:60,y:50,visibility:'shared'},target={id:'affected',linkedCharacterId:'affected',ownerUid:'condition-player',x:40,y:50,visibility:'shared'};
const raw=(definitionId='charmed')=>({id:'source-bound',roomCode:ROOM,definitionId,type:'condition',name:definitionId,sourceId:'origin',targetTokenId:'affected',duration:{mode:'until-removed'}});
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);environment=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>{await environment?.cleanup();});
beforeEach(async()=>{
 await environment.clearFirestore();await environment.withSecurityRulesDisabled(async context=>{
  const db=context.firestore();for(const [path,value] of [
   [[],{roomCode:ROOM,dmUid:'condition-dm',worldTime:100}],
   [['players','condition-player'],{uid:'condition-player',role:'player'}],
   [['tokens','origin'],source],[['tokens','affected'],target],
   [['characters','charmer'],{id:'charmer',roomCode:ROOM,ownerUid:'other-owner',revision:1,combat:{currentHp:20,maxHp:20}}],
   [['characters','affected'],{id:'affected',roomCode:ROOM,ownerUid:'condition-player',revision:1,combat:{currentHp:20,maxHp:20,slotsRemaining:2}}],
   [['characters','other'],{id:'other',roomCode:ROOM,ownerUid:'other-owner',revision:1,combat:{effectConditions:{unrelated:'poisoned'}}}]
  ])await setDoc(doc(db,'rooms',ROOM,...path),value);
 });
});
const read=async(...path)=>(await getDoc(doc(client(),'rooms',ROOM,...path))).data();
function persistence(uid='condition-dm',db=client(uid)){
 return createEffectPersistence({db,doc,setDoc,deleteDoc,runTransaction,serverTimestamp,getRoomId:()=>ROOM,getUserId:()=>uid,getIsDm:()=>true,prepareTargetMutation:(tx,record,remove,captureActorRevision)=>prepareConditionMutation(tx,{captureActorRevision,db,doc,roomCode:ROOM,userUid:uid,record,remove,serverTimestamp})});
}

test('a real DM transaction saves typed origins and target mirrors under unchanged deployed rules',async()=>{
 const saved=await persistence().save(raw()),record=await read('effects','source-bound');assert.equal(saved.timing.conditionBinding.sourceActorKey,'characters:charmer');assert.equal(record.timing.conditionBinding.targetActorKey,'characters:affected');assert.equal((await read('characters','affected')).combat.effectConditions['source-bound'],'charmed');assert.equal((await read('tokens','affected')).effectConditions['source-bound'],'charmed');assert.equal((await read('tokens','origin')).updatedAtMillis,undefined);
});
test('an owner cannot forge the DM when saving a source-bound condition or writing its public effect',async()=>{
 await assert.rejects(persistence('condition-player').save(raw()),/Only the current room DM/);assert.equal(await read('effects','source-bound'),undefined);await assertFails(setDoc(doc(client('condition-player'),'rooms',ROOM,'effects','source-bound'),{...raw(),createdByUid:'condition-player'}));
});
test('a source relink preserves the saved original creature and removal clears the original affected actor',async()=>{
 const p=persistence(),saved=await p.save(raw());await updateDoc(doc(client(),'rooms',ROOM,'tokens','origin'),{linkedCharacterId:'other'});const retained=await p.save(saved);assert.equal(retained.timing.conditionBinding.sourceActorKey,'characters:charmer');await updateDoc(doc(client(),'rooms',ROOM,'tokens','affected'),{linkedCharacterId:'other'});const other=await read('characters','other');await p.remove(retained);assert.deepEqual((await read('characters','affected')).combat.effectConditions,{});assert.deepEqual(await read('characters','other'),other);assert.equal(await read('effects','source-bound'),undefined);
});
test('a stale selection rejected by a real transaction leaves no partial condition or actor mutation',async()=>{
 const binding=captureConditionBinding({sourceToken:source,targetToken:target,sourceTokenId:'origin',targetTokenId:'affected'});await updateDoc(doc(client(),'rooms',ROOM,'tokens','origin'),{linkedCharacterId:'other'});await assert.rejects(persistence().save({...raw(),timing:{conditionBinding:binding}}),/source or target changed/);assert.equal(await read('effects','source-bound'),undefined);assert.equal((await read('characters','affected')).revision,1);
});
test('two independent DM clients retain one stable binding and both actor updates remain consistent',async()=>{
 const results=await Promise.all([persistence().save(raw()),persistence().save(raw())]);assert(results.every(row=>row.timing.conditionBinding.sourceActorKey==='characters:charmer'));assert.equal((await read('characters','affected')).revision,3);assert.deepEqual((await read('characters','affected')).combat.effectConditions,{'source-bound':'charmed'});
});
test('a player payment transaction can read the guard but cannot pay to attack its known charmer',async()=>{
 await persistence().save(raw());const db=client('condition-player'),ref=doc(db,'rooms',ROOM,'characters','affected');await assert.rejects(runTransaction(db,async tx=>{const before=(await tx.get(ref)).data(),after=structuredClone(before);after.combat.slotsRemaining--;after.combat.spellOutcomes=[{id:'attempt',sourceTokenId:'affected',sourceCollection:'tokens',attack:{type:'melee'},targets:[{tokenId:'origin',collection:'tokens',characterId:'charmer',sceneId:'',floorId:''}]}];await prepareConditionActionGuard(tx,{db,doc,roomCode:ROOM,token:target,before,after,context:{worldTime:100}});tx.update(ref,{combat:after.combat,revision:before.revision+1});}),/cannot attack/);assert.equal((await read('characters','affected')).combat.slotsRemaining,2);
});
test('fresh fear-source reads reject an approaching player movement without changing its token',async()=>{
 await persistence().save(raw('frightened'));const db=client('condition-player');await assert.rejects(runTransaction(db,async tx=>{await prepareConditionMovementGuard(tx,{db,doc,roomCode:ROOM,token:target,context:{worldTime:100},command:{startPosition:{x:40,y:50},endPosition:{x:50,y:50},measurement:{viewportWidth:1000,viewportHeight:500,pixelsPerSquare:50,feetPerSquare:5}}});tx.update(doc(db,'rooms',ROOM,'tokens','affected'),{x:50});}),/moves closer/);assert.equal((await read('tokens','affected')).x,40);
});
