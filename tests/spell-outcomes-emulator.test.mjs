import test,{before,after,beforeEach} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,deleteDoc,updateDoc,runTransaction,serverTimestamp} from 'firebase/firestore';
import {getDefaultSpellById as spell} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';import {prepareConditionMutation} from '../effects/conditionPersistence.js';
import {getSpellcasterBlockReason} from '../spells/spellCastingRules.js';
let environment;const ROOM='SPELL-OUTCOMES';
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);environment=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>{await environment?.cleanup();});beforeEach(async()=>{await environment.clearFirestore();});
const client=(uid='outcome-dm')=>environment.authenticatedContext(uid).firestore();
const read=async(path,db=client())=>(await getDoc(doc(db,'rooms',ROOM,...path))).data();
async function seed(id='fireball'){
 const request=createSpellOutcomeRequest({id:'outcome-test',spell:spell(id),slot:{level:Math.max(1,spell(id).level),spellcastingModifier:4,spellSaveDc:15,spellAttackBonus:7},target:{affectedTokens:[{id:'target'}]},casterToken:{id:'caster'},tokens:[{id:'target',name:'Target',linkedCharacterId:'victim'}],castingContext:{worldTime:100},random:()=>.5});
 request.concentrationStartedAtMillis=request.concentration?1:0;
 await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,value] of [
  [[],{roomCode:ROOM,dmUid:'outcome-dm'}],
  [['players','outcome-player'],{uid:'outcome-player',role:'player'}],
  [['characters','source'],{roomCode:ROOM,ownerUid:'outcome-player',revision:1,magic:{knownSpellIds:[id],slots:{3:1}},combat:{currentHp:40,maxHp:40,spellOutcomes:[request],concentration:request.concentration?{spellId:id,startedAtMillis:1}:null}}],
  [['characters','victim'],{creatureType:'humanoid',roomCode:ROOM,ownerUid:'other-owner',revision:1,combat:{currentHp:40,maxHp:40,temporaryHp:5,concentration:{spellId:'bless',spellName:'Bless',startedAtMillis:2}}}],
  [['tokens','caster'],{id:'caster',ownerUid:'outcome-player',linkedCharacterId:'source',visibility:'shared',currentHp:40,maxHp:40}],
  [['tokens','target'],{id:'target',name:'Target',ownerUid:'other-owner',linkedCharacterId:'victim',visibility:'shared',currentHp:40,maxHp:40}]
 ])await setDoc(doc(db,'rooms',ROOM,...path),value);});
 return request;
}
const apply=(db=client(),overrides={})=>applySpellOutcome({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'outcome-dm',sourceKind:'characters',sourceActorId:'source',requestId:'outcome-test',decisions:{target:{outcome:'failed-save'}},context:{worldTime:100},...overrides});

test('two independent DM clients apply a spell once, atomically with its durable completion record',async()=>{
 await seed();const results=await Promise.allSettled([apply(client()),apply(client())]);assert.equal(results.filter(r=>r.status==='fulfilled'&&!r.value.alreadyApplied).length,1);for(const result of results)if(result.status==='rejected')assert.match(result.reason.message,/PERMISSION_DENIED|contention|ABORTED/i);assert.equal((await read(['characters','victim'])).combat.currentHp,13);assert.equal((await read(['tokens','target'])).currentHp,13);assert.equal((await read(['characters','victim'])).combat.pendingConcentrationCheck.dc,16);assert.equal((await read(['characters','source'])).combat.spellOutcomes[0].status,'applied');
 await apply(client(),{decisions:{target:{outcome:'saved'}}});assert.equal((await read(['characters','victim'])).combat.currentHp,13);
});

test('players cannot apply another actor HP or create spell conditions',async()=>{
 await seed('hold-person');const db=client('outcome-player');await assert.rejects(apply(db,{userUid:'outcome-player'}),/Only the current room DM/);
 await assertFails(updateDoc(doc(db,'rooms',ROOM,'characters','victim'),{combat:{currentHp:0,maxHp:40},revision:2}));
 await assertFails(updateDoc(doc(db,'rooms',ROOM,'tokens','target'),{currentHp:0}));
 await apply();const condition=(await read(['tokens','target'])).effectConditions;const id=Object.keys(condition)[0],effect=await read(['effects',id]);assert.equal(effect.timing.spell.repeatSave,'wis');assert.equal(effect.timing.spell.saveDc,15);
 await assertFails(setDoc(doc(db,'rooms',ROOM,'effects','forged'),{...effect,id:'forged',createdByUid:'outcome-player'}));
 await assertFails(setDoc(doc(client(),'rooms',ROOM,'effects','invalid-spell'),{...effect,id:'invalid-spell',spell:{unsupported:true}}));
});

test('conditions update both target and actor; removal clears the actor even if its token was deleted',async()=>{
 await seed('hold-person');await apply();let target=await read(['characters','victim']);assert.equal(target.combat.concentration,null);assert.match(getSpellcasterBlockReason(target),/incapacitated/);
 const token=await read(['tokens','target']),id=Object.keys(token.effectConditions)[0],record=await read(['effects',id]);
 const db=client();await deleteDoc(doc(db,'rooms',ROOM,'tokens','target'));
 await runTransaction(db,async transaction=>{const prepared=await prepareConditionMutation(transaction,{db,doc,roomCode:ROOM,userUid:'outcome-dm',record,remove:true,serverTimestamp});transaction.delete(doc(db,'rooms',ROOM,'effects',id));prepared.write();});
 target=await read(['characters','victim']);assert.deepEqual(target.combat.effectConditions,{});assert.equal(getSpellcasterBlockReason(target),'');assert.equal(await read(['effects',id]),undefined);
});

test('a removed or relinked target aborts the entire spell and leaves the request pending',async()=>{
 await seed();await updateDoc(doc(client(),'rooms',ROOM,'tokens','target'),{linkedCharacterId:'someone-else'});await assert.rejects(apply(),/changed map/);assert.equal((await read(['characters','victim'])).combat.currentHp,40);assert.equal((await read(['characters','source'])).combat.spellOutcomes[0].status,'pending');
});

test('a player cast saves the pending request in the same character write that spends the slot',async()=>{
 const request=await seed();await environment.withSecurityRulesDisabled(async context=>{await updateDoc(doc(context.firestore(),'rooms',ROOM,'characters','source'),{'combat.spellOutcomes':[]});});
 const db=client('outcome-player'),ref=doc(db,'rooms',ROOM,'characters','source');
 await runTransaction(db,async transaction=>{const actor=(await transaction.get(ref)).data();const next=applyConfirmedSpellCast(actor,{...spell('fireball'),known:true},{kind:'normal',level:3,outcomeRequest:request});transaction.update(ref,{magic:next.magic,combat:next.combat,revision:actor.revision+1});});
 const actor=await read(['characters','source']);assert.equal(actor.magic.slotUsage.normal[3],1);assert.equal(actor.combat.spellOutcomes[0].id,request.id);assert.equal(actor.combat.spellOutcomes[0].status,'pending');
 await apply();assert.equal((await read(['characters','source'])).magic.slotUsage.normal[3],1);
});

test('a full 24-target area resolves atomically under real room permissions',async()=>{
 const request=await seed();request.targets=Array.from({length:24},(_,i)=>({tokenId:'area-'+i,name:'Area target '+i,collection:'tokens',characterId:'',monsterId:'',sceneId:'',floorId:''}));
 await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();await updateDoc(doc(db,'rooms',ROOM,'characters','source'),{'combat.spellOutcomes':[request]});for(const target of request.targets)await setDoc(doc(db,'rooms',ROOM,'tokens',target.tokenId),{id:target.tokenId,visibility:'shared',name:target.name,currentHp:100,maxHp:100});});
 const decisions=Object.fromEntries(request.targets.map(t=>[t.tokenId,{outcome:'failed-save'}]));await apply(client(),{decisions});
 for(const target of request.targets)assert.equal((await read(['tokens',target.tokenId])).currentHp,68);assert.equal((await read(['characters','source'])).combat.spellOutcomes[0].status,'applied');
});

test('a monster spell result keeps its completion marker through self damage and concentration checks',async()=>{
 const request=await seed();request.sourceTokenId='monster-caster';request.targets=[{tokenId:'monster-caster',name:'Monster caster',collection:'tokens',characterId:'',monsterId:'mage',sceneId:'',floorId:''}];
 await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();await setDoc(doc(db,'rooms',ROOM,'monsters','mage'),{roomCode:ROOM,ownerUid:'outcome-dm',revision:1,name:'Mage',spellcasting:{spellOutcomes:[request],concentration:{spellId:'bless',spellName:'Bless',startedAtMillis:2}}});await setDoc(doc(db,'rooms',ROOM,'tokens','monster-caster'),{id:'monster-caster',name:'Mage',visibility:'shared',linkedMonsterId:'mage',currentHp:40,maxHp:40});});
 const result=await apply(client(),{sourceKind:'monsters',sourceActorId:'mage',decisions:{'monster-caster':{outcome:'failed-save'}}});assert.equal(result.alreadyApplied,false);assert.equal((await read(['tokens','monster-caster'])).currentHp,8);let mage=await read(['monsters','mage']);assert.equal(mage.spellcasting.pendingConcentrationCheck.dc,16);assert.equal(mage.spellcasting.spellOutcomes[0].status,'applied');
 const again=await apply(client(),{sourceKind:'monsters',sourceActorId:'mage',decisions:{'monster-caster':{outcome:'failed-save'}}});assert.equal(again.alreadyApplied,true);assert.equal((await read(['tokens','monster-caster'])).currentHp,8);
});

import {advanceSpellArea} from '../spells/spellAreaPersistence.js';
async function seedArea(id='moonbeam'){
 await seed();const db=client();
 const request=createSpellOutcomeRequest({id:'area-cast',spell:spell(id),slot:{level:3,spellSaveDc:15},target:{geometry:{shape:id==='moonbeam'?'cylinder':'sphere',anchor:{x:500,y:300},sizePixels:50},affectedTokens:[]},areaMetrics:{width:1000,height:600,tokenPixels:50},casterToken:{id:'caster'},tokens:[{id:'caster',linkedCharacterId:'source'}],castingContext:{worldTime:100,initiative:{combatActive:true,turnCounter:1,currentCombatantId:'caster',initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]}}});request.concentrationStartedAtMillis=1;
 await updateDoc(doc(db,'rooms',ROOM),{initiativeState:{combatActive:true,turnCounter:1,currentCombatantId:'caster',initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]}});
 await updateDoc(doc(db,'rooms',ROOM,'tokens','caster'),{x:10,y:50});await updateDoc(doc(db,'rooms',ROOM,'tokens','target'),{x:50,y:50});
 const source=await read(['characters','source']);await updateDoc(doc(db,'rooms',ROOM,'characters','source'),{combat:{...source.combat,concentration:{spellId:id,startedAtMillis:1},spellOutcomes:[request]},revision:source.revision+1});
 await apply(db,{requestId:'area-cast'});
 const advance=(overrides={})=>advanceSpellArea({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'outcome-dm',sourceKind:'characters',sourceActorId:'source',areaId:'area-cast',context:{worldTime:100},random:()=>.5,...overrides});
 return {db,advance};
}
test('real permissions: two DM clients queue one area trigger and the saved damage applies once',async()=>{
 const {db,advance}=await seedArea();await updateDoc(doc(db,'rooms',ROOM),{'initiativeState.turnCounter':2,'initiativeState.currentCombatantId':'target'});
 const results=await Promise.allSettled([advance(),advance({db:client()})]);assert.equal(results.filter(r=>r.status==='fulfilled').flatMap(r=>r.value).length,1);
 const source=await read(['characters','source']),pending=source.combat.spellOutcomes.filter(r=>r.status==='pending');assert.equal(pending.length,1);assert.equal(pending[0].damage[0].total,18);assert.equal((await read(['characters','victim'])).combat.currentHp,40);
 await apply(db,{requestId:pending[0].id});await apply(db,{requestId:pending[0].id});assert.equal((await read(['characters','victim'])).combat.currentHp,27);assert.deepEqual(await advance(),[]);
});
test('real permissions: Hunger of Hadar queues separate turn phases and players cannot trigger or move areas',async()=>{
 const {db,advance}=await seedArea('hunger-of-hadar');await assert.rejects(advance({db:client('outcome-player'),userUid:'outcome-player'}),/Only the room DM/);
 await updateDoc(doc(db,'rooms',ROOM),{'initiativeState.turnCounter':2,'initiativeState.currentCombatantId':'target'});const [start]=await advance();let request=(await read(['characters','source'])).combat.spellOutcomes.find(r=>r.id===start);assert.equal(request.save,null);assert.equal(request.damage[0].damageType,'cold');
 await updateDoc(doc(db,'rooms',ROOM),{'initiativeState.turnCounter':3,'initiativeState.currentCombatantId':'caster'});const [end]=await advance();request=(await read(['characters','source'])).combat.spellOutcomes.find(r=>r.id===end);assert.equal(request.save.ability,'dex');assert.equal(request.damage[0].damageType,'acid');assert.equal((await read(['characters','victim'])).combat.currentHp,40);
});

test('buff results persist modifiers and actor sources under deployed permissions, then remove cleanly',async()=>{
 await seed('shield-of-faith');await apply(client(),{decisions:{target:{outcome:'automatic'}}});
 const ids=Object.keys((await read(['tokens','target'])).effectConditions);assert.equal(ids.length,1);const effect=await read(['effects',ids[0]]);assert.equal(effect.type,'buff');assert.equal(effect.modifiers[0].value,2);assert((await read(['characters','victim'])).combat.effectConditions[ids[0]]);
 const db=client();await runTransaction(db,async tx=>{const mutation=await prepareConditionMutation(tx,{db,doc,roomCode:ROOM,userUid:'outcome-dm',record:{...effect,spell:effect.timing.spell},remove:true,serverTimestamp});tx.delete(doc(db,'rooms',ROOM,'effects',effect.id));mutation.write();});assert.equal(Object.keys((await read(['characters','victim'])).combat.effectConditions).length,0);
});

import {endSpellEntity} from '../spells/spellEntities.js';
test('Conjure Animals creates independent chosen beasts once and removes their tokens, records and initiative on dismissal',async()=>{
 await seed();const db=client();const request=createSpellOutcomeRequest({id:'beast-cast',spell:spell('conjure-animals'),slot:{level:3},casterToken:{id:'caster'},tokens:[{id:'caster',linkedCharacterId:'source'}],target:{geometry:{anchor:{x:50,y:50}},affectedTokens:[]},areaMetrics:{width:100,height:100,tokenPixels:10},castingContext:{worldTime:100},random:()=>.5});request.concentrationStartedAtMillis=1;
 await setDoc(doc(db,'rooms',ROOM,'monsters','wolf-template'),{id:'wolf-template',roomCode:ROOM,ownerUid:'outcome-dm',revision:1,name:'Wolf',type:'beast',cr:.25,hp:11,ac:13,abilities:{dex:15},speed:'40 ft.'});
 const caster=await read(['characters','source']);await updateDoc(doc(db,'rooms',ROOM,'characters','source'),{combat:{...caster.combat,concentration:{spellId:'conjure-animals',startedAtMillis:1},spellOutcomes:[request]},revision:caster.revision+1});
 await updateDoc(doc(db,'rooms',ROOM),{initiativeState:{combatActive:true,currentCombatantId:'caster',turnCounter:1,roundNumber:1,initiativeOrder:[{tokenId:'caster',name:'Caster',initiativeRoll:15,initiativeBonus:0}]}});
 const decision={$spell:{formId:'wolf-template',count:'4'}};await apply(db,{requestId:request.id,decisions:decision});await apply(db,{requestId:request.id,decisions:decision});const entities=(await read(['characters','source'])).combat.spellEntities;assert.equal(entities.length,4);
 assert.equal((await read(['tokens',entities[0].tokenId])).currentHp,11);assert.equal((await read(['monsters',entities[0].monsterId])).hp,11);assert.equal((await read([])).initiativeState.initiativeOrder.length,5);
 for(const entity of entities)await endSpellEntity({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'outcome-dm',sourceKind:'characters',sourceActorId:'source',entityId:entity.id,dismiss:true,context:{worldTime:100}});
 assert.equal(await read(['tokens',entities[0].tokenId]),undefined);assert.equal(await read(['monsters',entities[0].monsterId]),undefined);assert.equal((await read([])).initiativeState.initiativeOrder.length,1);assert.equal((await read(['monsters','wolf-template'])).hp,11);
});

async function seedPolymorph({self=false,kind='characters',originalSpeedModes=null}={}){
 await seed('polymorph');const db=client();await setDoc(doc(db,'rooms',ROOM,'monsters','wolf-template'),{id:'wolf-template',roomCode:ROOM,ownerUid:'outcome-dm',revision:1,name:'Wolf',type:'beast',cr:.25,hp:11,ac:13,speed:'40 ft.',abilities:{dex:15}});
 await updateDoc(doc(db,'rooms',ROOM,'characters',self?'source':'victim'),{level:8,revision:2});
 if(self){const caster=await read(['characters','source']);caster.combat.spellOutcomes[0].targets=[{tokenId:'caster',name:'Caster',collection:'tokens',characterId:'source',monsterId:'',sceneId:'',floorId:''}];await updateDoc(doc(db,'rooms',ROOM,'characters','source'),{combat:caster.combat,revision:3});}
 if(kind==='monsters'){await setDoc(doc(db,'rooms',ROOM,'monsters','original-beast'),{id:'original-beast',roomCode:ROOM,ownerUid:'outcome-dm',revision:1,name:'Original',type:'beast',cr:2,hp:40,ac:15,spellcasting:{concentration:{spellId:'bless',spellName:'Bless',startedAtMillis:2}}});const caster=await read(['characters','source']);caster.combat.spellOutcomes[0].targets[0].characterId='';caster.combat.spellOutcomes[0].targets[0].monsterId='original-beast';await updateDoc(doc(db,'rooms',ROOM,'characters','source'),{combat:caster.combat,revision:2});await updateDoc(doc(db,'rooms',ROOM,'tokens','target'),{linkedCharacterId:null,linkedMonsterId:'original-beast'});}
 const id=self?'caster':'target';if(originalSpeedModes)await updateDoc(doc(db,'rooms',ROOM,'tokens',id),{movementSpeeds:originalSpeedModes});await apply(db,{decisions:{[id]:{outcome:'failed-save'},$spell:{formId:'wolf-template'}}});return {db,id,entity:(await read(['characters','source'])).combat.spellEntities[0]};
}
async function damageForm({db,id,amount=20}){
 const token=await read(['tokens',id]);const request=createSpellOutcomeRequest({id:'form-damage',spell:spell('fireball'),slot:{level:3,spellSaveDc:15},casterToken:{id:'caster'},tokens:[{id,...token}],target:{affectedTokens:[{id}]},castingContext:{worldTime:100},random:()=>.5});request.damage[0].total=amount;
 // A separate caster keeps the self-transformed original out of spellcasting.
 await setDoc(doc(db,'rooms',ROOM,'characters','attacker'),{roomCode:ROOM,ownerUid:'outcome-dm',revision:1,combat:{currentHp:40,maxHp:40,spellOutcomes:[request]}});await setDoc(doc(db,'rooms',ROOM,'tokens','caster-damage'),{id:'caster-damage',visibility:'shared',linkedCharacterId:'attacker',currentHp:40,maxHp:40});request.sourceTokenId='caster-damage';await updateDoc(doc(db,'rooms',ROOM,'characters','attacker'),{'combat.spellOutcomes':[request],revision:2});await apply(db,{sourceActorId:'attacker',requestId:'form-damage',decisions:{[id]:{outcome:'failed-save'}}});
}
const revert=(db,entity,overrides={})=>endSpellEntity({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'outcome-dm',sourceKind:'characters',sourceActorId:'source',entityId:entity.id,context:{worldTime:100},...overrides});
test('Polymorph uses independent form HP, carries overflow and concentration back, and restores current position',async()=>{
 const {db,id,entity}=await seedPolymorph();let token=await read(['tokens',id]);assert.equal(token.currentHp,11);assert.equal(token.linkedCharacterId,null);assert.equal((await read(['characters','victim'])).combat.currentHp,40);assert.match(getSpellcasterBlockReason(await read(['characters','victim'])),/transformed/);
 await updateDoc(doc(db,'rooms',ROOM,'tokens',id),{x:71,y:38});await damageForm({db,id});let original=await read(['characters','victim']);assert.equal(original.combat.currentHp,36);assert.equal(original.combat.temporaryHp,0);assert.equal(original.combat.pendingConcentrationChecks.length,1);assert.equal(original.combat.pendingConcentrationCheck.damage,20);assert.equal((await read(['tokens',id])).currentHp,0);
 assert.equal(await revert(db,entity),true);assert.equal(await revert(db,entity),false);token=await read(['tokens',id]);assert.equal(token.linkedCharacterId,'victim');assert.equal(token.currentHp,36);assert.equal(token.x,71);assert.equal(token.y,38);assert.equal(token.spellForm,null);assert.equal((await read(['characters','victim'])).combat.activeSpellForm,null);assert.equal(await read(['monsters',entity.monsterId]),undefined);assert.equal((await read(['monsters','wolf-template'])).hp,11);
});
test('form damage without overflow still queues the original concentration check and does not end the form',async()=>{
 const {db,id,entity}=await seedPolymorph();await damageForm({db,id,amount:4});const original=await read(['characters','victim']);assert.equal(original.combat.currentHp,40);assert.equal(original.combat.pendingConcentrationCheck.damage,4);assert.equal((await read(['tokens',id])).currentHp,7);assert.equal(await revert(db,entity),false);assert.equal(await revert(db,entity,{dismiss:true}),true);assert.equal((await read(['tokens',id])).currentHp,40);
});
test('a self-transformation preserves its source receipts and concentration when reverting',async()=>{
 const {db,id,entity}=await seedPolymorph({self:true});await damageForm({db,id,amount:12});await revert(db,entity);const actor=await read(['characters','source']);assert.equal(actor.combat.currentHp,39);assert.equal(actor.combat.spellOutcomes[0].status,'applied');assert.equal(actor.combat.spellEntities[0].status,'ended');assert.equal(actor.combat.activeSpellForm,null);assert.equal(actor.combat.pendingConcentrationChecks.length,1);
});
test('monster transformations keep original body HP separate from form HP and revert with overflow',async()=>{
 const {db,id,entity}=await seedPolymorph({kind:'monsters'});await damageForm({db,id,amount:20});const original=await read(['monsters','original-beast']);assert.equal(original.spellcasting.activeSpellForm.bodyHp,31);assert.equal(original.spellcasting.pendingConcentrationCheck.damage,20);await revert(db,entity);assert.equal((await read(['tokens',id])).currentHp,31);assert.equal((await read(['tokens',id])).linkedMonsterId,'original-beast');assert.equal((await read(['monsters','original-beast'])).spellcasting.activeSpellForm,null);
});
test('Polymorph successful saves create no form; invalid CR, dead targets and player mutation are rejected',async()=>{
 await seed('polymorph');const db=client();await setDoc(doc(db,'rooms',ROOM,'monsters','wolf-template'),{roomCode:ROOM,ownerUid:'outcome-dm',revision:1,name:'Wolf',type:'beast',cr:2,hp:11,ac:13});await updateDoc(doc(db,'rooms',ROOM,'characters','victim'),{level:1,revision:2});await assert.rejects(apply(db,{decisions:{target:{outcome:'failed-save'},$spell:{formId:'wolf-template'}}}),/exceeds/);assert.equal((await read(['characters','source'])).combat.spellOutcomes[0].status,'pending');await updateDoc(doc(db,'rooms',ROOM,'characters','victim'),{level:8,'combat.currentHp':0,revision:3});await assert.rejects(apply(db,{decisions:{target:{outcome:'failed-save'},$spell:{formId:'wolf-template'}}}),/0 HP/);await apply(db,{decisions:{target:{outcome:'saved'},$spell:{formId:'wolf-template'}}});assert.equal((await read(['tokens','target'])).linkedCharacterId,'victim');assert.deepEqual((await read(['characters','source'])).combat.spellEntities||[],[]);
 await environment.clearFirestore();await seedPolymorph();await assert.rejects(revert(client('outcome-player'),{id:'spell-outcome-test-0'},{userUid:'outcome-player',dismiss:true}),/Only the current DM/);
});

test('transformation expiration or a deleted token clears the original form marker and independent record',async()=>{
 const {db,id,entity}=await seedPolymorph();await deleteDoc(doc(db,'rooms',ROOM,'tokens',id));assert.equal(await revert(db,entity),true);assert.equal((await read(['characters','victim'])).combat.activeSpellForm,null);assert.equal(await read(['monsters',entity.monsterId]),undefined);
 await environment.clearFirestore();const again=await seedPolymorph();await updateDoc(doc(again.db,'rooms',ROOM),{worldTime:3700});assert.equal(await revert(again.db,again.entity),true);assert.equal((await read(['tokens',again.id])).linkedCharacterId,'victim');assert.equal((await read(['tokens',again.id])).maxHp,40);
});
test('ninth-level Conjure Animals creates its full upcast group under real room permissions',async()=>{
 await seed();const db=client(),request=createSpellOutcomeRequest({id:'upcast-beasts',spell:spell('conjure-animals'),slot:{level:9},casterToken:{id:'caster'},tokens:[{id:'caster',linkedCharacterId:'source'}],target:{geometry:{anchor:{x:10,y:10}},affectedTokens:[]},areaMetrics:{width:100,height:100,tokenPixels:10},castingContext:{worldTime:100},random:()=>.5});request.concentrationStartedAtMillis=1;assert.deepEqual(request.entity.countCr,{4:2,8:1,16:.5,32:.25});await setDoc(doc(db,'rooms',ROOM,'monsters','wolf-template'),{roomCode:ROOM,ownerUid:'outcome-dm',revision:1,name:'Wolf',type:'beast',cr:.25,hp:11,ac:13});const source=await read(['characters','source']);await updateDoc(doc(db,'rooms',ROOM,'characters','source'),{combat:{...source.combat,spellOutcomes:[request],concentration:{spellId:'conjure-animals',startedAtMillis:1}},revision:2});await apply(db,{requestId:request.id,decisions:{$spell:{formId:'wolf-template',count:'32'}}});const entities=(await read(['characters','source'])).combat.spellEntities;assert.equal(entities.length,32);assert.equal((await read(['tokens',entities[31].tokenId])).currentHp,11);assert.equal((await read(['tokens',entities[31].tokenId])).y,80);
});

test('Polymorph replaces original flight and swimming modes and restores them when the form ends',async()=>{
 const original={walk:30,fly:60,swim:20},form=await seedPolymorph({originalSpeedModes:original});assert.deepEqual((await read(['tokens',form.id])).movementSpeeds,{walk:40});assert.equal((await read(['tokens',form.id])).walkingSpeed,40);await revert(form.db,form.entity,{dismiss:true});assert.deepEqual((await read(['tokens',form.id])).movementSpeeds,original);assert.equal((await read(['tokens',form.id])).walkingSpeed,null);
});

async function seedHazard(id='create-bonfire',level=0,{count=1,characterLevel=11}={}){
 await seed();const db=client();const targets=Array.from({length:count},(_,i)=>({id:i?'hazard-'+i:'target',name:'Hazard target '+i,...(i?{}:{linkedCharacterId:'victim'})}));
 const request=createSpellOutcomeRequest({id:'hazard-cast',spell:spell(id),slot:{level,spellSaveDc:15},casterToken:{id:'caster'},tokens:[{id:'caster',linkedCharacterId:'source'},...targets],target:{geometry:{shape:id==='create-bonfire'?'cube':'sphere',anchor:{x:50,y:50},sizePixels:10,sizeFeet:id==='flaming-sphere'?2.5:id==='create-bonfire'?5:20,verticalBounds:{minFeet:0,maxFeet:40}},affectedTokens:id==='flaming-sphere'?[]:targets},areaMetrics:{width:100,height:100,tokenPixels:2},characterLevel,castingContext:{worldTime:100,initiative:{combatActive:true,roundNumber:1,currentCombatantId:'caster',turnCounter:1,initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]}},random:()=>.5});request.concentrationStartedAtMillis=1;
 await updateDoc(doc(db,'rooms',ROOM),{worldTime:100,initiativeState:{combatActive:true,roundNumber:1,currentCombatantId:'caster',turnCounter:1,initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]}});
 const source=await read(['characters','source']);await updateDoc(doc(db,'rooms',ROOM,'characters','source'),{combat:{...source.combat,spellOutcomes:[request],concentration:{spellId:id,startedAtMillis:1}},revision:source.revision+1});
 await updateDoc(doc(db,'rooms',ROOM,'tokens','caster'),{x:20,y:50});await updateDoc(doc(db,'rooms',ROOM,'tokens','target'),{x:50,y:50});for(const target of targets.slice(1))await setDoc(doc(db,'rooms',ROOM,'tokens',target.id),{id:target.id,name:target.name,ownerUid:'outcome-dm',visibility:'shared',currentHp:40,maxHp:40,x:50,y:50});
 const advance=extra=>advanceSpellArea({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'outcome-dm',sourceKind:'characters',sourceActorId:'source',areaId:request.id,context:{worldTime:100},random:()=>.5,...extra});
 return {db,request,advance};
}
test('appearance hazards atomically queue saved shared damage under real permissions and only apply HP after saves',async()=>{
 const {db,request}=await seedHazard('insect-plague',6,{count:2});await apply(db,{requestId:request.id,decisions:{}});await apply(db,{requestId:request.id,decisions:{}});const actor=await read(['characters','source']),pending=actor.combat.spellOutcomes.filter(r=>r.status==='pending');assert.equal(pending.length,1);assert.equal(pending[0].targets.length,2);assert.deepEqual(pending[0].damage,request.areaInitialDamage);assert.equal(pending[0].damage[0].formula,'5d10');assert.equal((await read(['tokens','target'])).currentHp,40);for(const r of pending)await apply(db,{requestId:r.id,decisions:Object.fromEntries(r.targets.map(t=>[t.tokenId,{outcome:'saved'}]))});assert.equal((await read(['characters','victim'])).combat.currentHp,30);assert.equal((await read(['tokens','hazard-1'])).currentHp,25);
});
test('Flaming Sphere movement and ram share one authoritative bonus action and do not duplicate after retry',async()=>{
 const {db,request,advance}=await seedHazard('flaming-sphere',3);await apply(db,{requestId:request.id,decisions:{}});const operation={movePoint:{x:50,y:50},ramTokenId:'target',moveCommandId:'sphere-move'};const [id]=await advance(operation);assert(id);assert.deepEqual(await advance(operation),[id]);assert.equal((await read(['combatTurns','caster'])).bonusActionsRemaining,0);assert.equal((await read(['combatTurns','caster'])).schemaVersion,1);await assert.rejects(advance({movePoint:{x:52,y:50}}),/No Bonus Action/);assert.equal((await read(['characters','source'])).combat.spellOutcomes.filter(r=>r.status==='pending').length,1);await assert.rejects(advance({db:client('outcome-player'),userUid:'outcome-player',movePoint:{x:52,y:50}}),/Only the room DM/);await apply(db,{requestId:id,decisions:{target:{outcome:'failed-save'}}});assert.equal((await read(['characters','victim'])).combat.currentHp,33);
});
test('a 24-creature appearance saves one grouped result atomically without retaining the placement as pending',async()=>{
 const {db,request}=await seedHazard('create-bonfire',0,{count:24,characterLevel:17});await apply(db,{requestId:request.id,decisions:{}});const source=await read(['characters','source']),pending=source.combat.spellOutcomes.filter(r=>r.status==='pending');assert.equal(pending.length,1);assert.equal(pending[0].targets.length,24);assert.equal(source.combat.spellOutcomes.find(r=>r.id===request.id).status,'applied');assert(pending.every(r=>r.damage[0].formula==='4d8'&&r.damage[0].total===20));assert.equal((await read(['characters','victim'])).combat.currentHp,40);
});

test('two DM clients cannot spend the same sphere bonus action twice or queue two rams',async()=>{
 const {db,request,advance}=await seedHazard('flaming-sphere',2);await apply(db,{requestId:request.id,decisions:{}});const operation={movePoint:{x:50,y:50},ramTokenId:'target',moveCommandId:'shared-move'};const results=await Promise.allSettled([advance(operation),advance({...operation,db:client()})]);assert(results.some(r=>r.status==='fulfilled'));for(const r of results)if(r.status==='rejected')assert.match(r.reason.message,/contention|ABORTED|PERMISSION_DENIED/i);const source=await read(['characters','source']);assert.equal(source.combat.spellOutcomes.filter(r=>r.status==='pending').length,1);assert.equal(source.combat.spellAreas[0].moveReceipts.length,1);assert.equal((await read(['combatTurns','caster'])).bonusActionsRemaining,0);
});

test('timed hit effects persist through real rules, cannot be forged by players, and follow linked actor aliases',async()=>{
 const {readCombatEffects}=await import('../effects/combatEffects.js');await seed('shocking-grasp');await apply(client(),{decisions:{target:{outcome:'hit'}}});const target=await read(['tokens','target']),id=Object.keys(target.effectConditions)[0],effect=await read(['effects',id]);assert.equal(effect.type,'debuff');assert.equal(effect.timing.spell.riderId,'no-reactions');
 await assertFails(setDoc(doc(client('outcome-player'),'rooms',ROOM,'effects','forged-rider'),{...effect,id:'forged-rider',createdByUid:'outcome-player'}));
 const effectsDb=client();let effects;await runTransaction(effectsDb,async tx=>{effects=await readCombatEffects(tx,{db:effectsDb,doc,roomCode:ROOM,token:{id:'alias',linkedCharacterId:'victim'},context:{worldTime:100}});});assert.equal(effects.length,1);
 await apply(client(),{decisions:{target:{outcome:'hit'}}});assert.equal(Object.keys((await read(['tokens','target'])).effectConditions).length,1);
});

test('DM speed synchronization preserves spent distance and restores movement when a hit effect expires',async()=>{
 const {synchronizeEffectMovement}=await import('../effects/movementEffectPersistence.js'),{synchronizeMovementState}=await import('../combat/movementSystem.js');await seed('ray-of-frost');const db=client();await apply(db,{decisions:{target:{outcome:'hit'}}});
 const initiative={combatActive:true,roundNumber:1,turnCounter:1,currentCombatantId:'target',initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]},movement={...synchronizeMovementState({},initiative,{activeToken:{id:'target',movementSpeed:30}}),movementSpent:15,movementRemaining:15};await updateDoc(doc(db,'rooms',ROOM),{worldTime:100,initiativeState:initiative,movementState:movement});await updateDoc(doc(db,'rooms',ROOM,'tokens','target'),{movementSpeed:30});
 const args={db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'outcome-dm'};await synchronizeEffectMovement(args);let saved=(await read([])).movementState;assert.equal(saved.baseSpeed,20);assert.equal(saved.movementSpent,15);assert.equal(saved.movementRemaining,5);
 await updateDoc(doc(db,'rooms',ROOM),{worldTime:106});await synchronizeEffectMovement(args);saved=(await read([])).movementState;assert.equal(saved.baseSpeed,30);assert.equal(saved.movementSpent,15);assert.equal(saved.movementRemaining,15);
 assert.equal(await synchronizeEffectMovement({...args,db:client('outcome-player'),userUid:'outcome-player'}),null);
});

test('players move within the DM-adjusted speed allowance using unchanged production permissions',async()=>{
 const {synchronizeEffectMovement}=await import('../effects/movementEffectPersistence.js'),{synchronizeMovementState,createPendingMovement,confirmPendingMovement,toRoomMovementFields}=await import('../combat/movementSystem.js');await seed('ray-of-frost');const dm=client();await apply(dm,{decisions:{target:{outcome:'hit'}}});
 await environment.withSecurityRulesDisabled(async context=>{await setDoc(doc(context.firestore(),'rooms',ROOM,'players','other-owner'),{uid:'other-owner',role:'player'});});
 const initiative={combatActive:true,roundNumber:1,turnCounter:1,currentCombatantId:'target',initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]};await updateDoc(doc(dm,'rooms',ROOM,'tokens','target'),{x:50,y:50,movementSpeed:30});await updateDoc(doc(dm,'rooms',ROOM),{worldTime:100,initiativeState:initiative,movementState:synchronizeMovementState({},initiative,{activeToken:{id:'target',x:50,y:50,movementSpeed:30}})});await synchronizeEffectMovement({db:dm,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'outcome-dm'});
 const player=client('other-owner'),ref=doc(player,'rooms',ROOM),token=doc(player,'rooms',ROOM,'tokens','target');await runTransaction(player,async tx=>{const room=await tx.get(ref);const moved=confirmPendingMovement(createPendingMovement(room.data(),{tokenId:'target',startPosition:{x:50,y:50},endPosition:{x:55,y:50},distanceFeet:5}));tx.update(ref,{...toRoomMovementFields(moved),updatedAt:serverTimestamp()});tx.update(token,{x:55,y:50,movedAtMillis:Date.now(),updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});});
 const saved=(await read([])).movementState;assert.equal(saved.baseSpeed,20);assert.equal(saved.movementRemaining,15);assert.equal(saved.movementSpent,5);assert.equal((await read(['tokens','target'])).x,55);
});

test('Chill Touch healing prevention persists under real rules and ends without removing unrelated effects',async()=>{
 const {applyGameplayAction}=await import('../characterSheet/gameplayState.js');await seed('chill-touch');const db=client();await updateDoc(doc(db,'rooms',ROOM,'characters','victim'),{'combat.currentHp':20,revision:2});await apply(db,{decisions:{target:{outcome:'hit'}}});let victim=await read(['characters','victim']),token=await read(['tokens','target']),id=Object.keys(token.effectConditions)[0],record=await read(['effects',id]);assert.equal(Object.keys(victim.combat.spellHealingBlocks).length,1);assert.equal(applyGameplayAction(victim,{type:'heal',amount:10}).changed,false);
 const heal=createSpellOutcomeRequest({id:'heal-test',spell:spell('cure-wounds'),slot:{level:1,spellcastingModifier:4},target:{affectedTokens:[{id:'target'}]},casterToken:{id:'caster'},tokens:[{id:'target',linkedCharacterId:'victim'}],castingContext:{worldTime:100},random:()=>.5});const source=await read(['characters','source']);await updateDoc(doc(db,'rooms',ROOM,'characters','source'),{'combat.spellOutcomes':[...source.combat.spellOutcomes,heal],revision:source.revision+1});const hp=victim.combat.currentHp;await apply(db,{requestId:heal.id,decisions:{}});assert.equal((await read(['characters','victim'])).combat.currentHp,hp);assert.equal((await read(['characters','source'])).combat.spellOutcomes.find(r=>r.id===heal.id).results[0].healing,0);
 await runTransaction(db,async tx=>{const mutation=await prepareConditionMutation(tx,{db,doc,roomCode:ROOM,userUid:'outcome-dm',record,remove:true,serverTimestamp});tx.delete(doc(db,'rooms',ROOM,'effects',id));mutation.write();});victim=await read(['characters','victim']);assert.equal(Object.keys(victim.combat.spellHealingBlocks).length,0);assert.equal(applyGameplayAction(victim,{type:'heal',amount:10}).changed,true);
});

test('two DM clients record one saved attack roll and players cannot roll or consume target effects',async()=>{
 const {recordAttackRoll}=await import('../combat/attackRollPersistence.js'),{normalizeEffectInstance,serializeEffectInstance}=await import('../effects/effectModel.js');await seed('guiding-bolt');const db=client();const effect=normalizeEffectInstance({id:'one-use-advantage',definitionId:'spell-rider',name:'Guiding Bolt',type:'debuff',roomCode:ROOM,sourceId:'caster',targetTokenId:'target',targetCharacterId:'victim',createdByUid:'outcome-dm',duration:{mode:'until-removed'},modifiers:[{kind:'incoming-attack-roll',mode:'advantage'}],spell:{id:'guiding-bolt',castId:'prior-cast',riderId:'next-attack',consumeOn:'attack-against-target',targetActorKey:'characters:victim'}});await setDoc(doc(db,'rooms',ROOM,'effects',effect.id),{...serializeEffectInstance(effect),updatedAt:serverTimestamp()});await updateDoc(doc(db,'rooms',ROOM,'tokens','target'),{armorClass:12,effectConditions:{[effect.id]:'spell-rider'}});await updateDoc(doc(db,'rooms',ROOM,'characters','victim'),{'combat.effectConditions':{[effect.id]:'spell-rider'},revision:2});
 const args={doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'outcome-dm',sourceKind:'characters',sourceActorId:'source',requestId:'outcome-test',unitId:'target',options:{nearbyThreat:false},random:()=>.5};await assert.rejects(recordAttackRoll({...args,db:client('outcome-player'),userUid:'outcome-player'}),/Only the current room DM/);const results=await Promise.allSettled([recordAttackRoll({...args,db}),recordAttackRoll({...args,db:client()})]);assert(results.some(r=>r.status==='fulfilled'));for(const r of results)if(r.status==='rejected')assert.match(r.reason.message,/contention|ABORTED|PERMISSION_DENIED/i);const request=(await read(['characters','source'])).combat.spellOutcomes[0];assert.equal(request.attackRolls.target.mode,'advantage');assert.equal(request.attackRolls.target.total,18);assert.equal(await read(['effects',effect.id]),undefined);assert.equal(Object.keys((await read(['characters','victim'])).combat.effectConditions).length,0);await apply(db,{decisions:{}});assert.equal((await read(['characters','source'])).combat.spellOutcomes[0].results[0].results[0].outcome,'hit');
});

test('a real Guiding Bolt recipe and external miss consume together once across two DM clients',async()=>{
 await seed('guiding-bolt');const db=client();await apply(db,{decisions:{target:{outcome:'hit'}}});const target=await read(['tokens','target']),effectId=Object.keys(target.effectConditions)[0];assert(effectId);const source=await read(['characters','source']);
 const request=createSpellOutcomeRequest({id:'external-attack',spell:spell('fire-bolt'),slot:{level:0,spellAttackBonus:7},casterToken:{id:'caster'},tokens:[{id:'target',linkedCharacterId:'victim'}],target:{affectedTokens:[{id:'target'}]},castingContext:{worldTime:100},random:()=>.5});await updateDoc(doc(db,'rooms',ROOM,'characters','source'),{'combat.spellOutcomes':[...source.combat.spellOutcomes,request],revision:source.revision+1});
 await assert.rejects(apply(db,{requestId:request.id,decisions:{target:{outcome:'miss'}}}),/Confirm.*next-attack/);assert(await read(['effects',effectId]));const before=(await read(['characters','victim'])).combat.currentHp;
 const overrides={requestId:request.id,decisions:{target:{outcome:'miss',acknowledgeModifiers:true}}},results=await Promise.allSettled([apply(db,overrides),apply(client(),overrides)]);assert.equal(results.filter(r=>r.status==='fulfilled'&&!r.value.alreadyApplied).length,1);for(const r of results)if(r.status==='rejected')assert.match(r.reason.message,/contention|ABORTED|PERMISSION_DENIED/i);
 assert.equal(await read(['effects',effectId]),undefined);assert.equal((await read(['characters','victim'])).combat.currentHp,before);const saved=(await read(['characters','source'])).combat.spellOutcomes.find(r=>r.id===request.id);assert.equal(saved.attackRolls.target.external,true);assert.deepEqual(saved.attackRolls.target.consumedEffectIds,[effectId]);assert.equal(saved.status,'applied');
});

test('room turn phase counters migrate from public initiative and persist atomically under existing permissions',async()=>{
 const {prepareSpellTurnTransition,captureSpellTurnAnchor}=await import('../combat/spellTurnClock.js');await seed('guiding-bolt');const db=client(),ref=doc(db,'rooms',ROOM),initial={combatActive:true,turnCounter:1,currentCombatantId:'caster',initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]};
 await runTransaction(db,async tx=>{const room=(await tx.get(ref)).data(),spellTurns=await prepareSpellTurnTransition(tx,{db,doc,roomCode:ROOM,clock:room.spellTurns,previous:room.initiativeState||{},next:initial});tx.update(ref,{initiativeState:initial,spellTurns});});
 const room=await read([]);assert.equal(room.spellTurns.tokens['characters:source'].starts,1);await assertFails(updateDoc(doc(client('outcome-player'),'rooms',ROOM),{spellTurns:{schemaVersion:1}}));const source=await read(['characters','source']),anchored=captureSpellTurnAnchor(source.combat.spellOutcomes[0],room,'characters:source');await updateDoc(doc(db,'rooms',ROOM,'characters','source'),{'combat.spellOutcomes':[anchored],revision:source.revision+1});
 for(const [counter,id] of [[2,'target'],[3,'caster'],[4,'target']])await runTransaction(db,async tx=>{const value=(await tx.get(ref)).data(),next={...initial,turnCounter:counter,currentCombatantId:id},spellTurns=await prepareSpellTurnTransition(tx,{db,doc,roomCode:ROOM,clock:value.spellTurns,previous:value.initiativeState,next});tx.update(ref,{initiativeState:next,spellTurns});});
 await apply(db,{decisions:{target:{outcome:'hit'}}});assert.equal(Object.keys((await read(['tokens','target'])).effectConditions).length,0);assert.equal((await read([])).spellTurns.tokens['characters:source'].ends,2);
});

test('two DM clients record one saving throw, retain unknown bonus choices and cannot let a player roll it',async()=>{
 const {recordSavingThrow}=await import('../combat/savingThrowPersistence.js');await seed();const args={doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'outcome-dm',sourceKind:'characters',sourceActorId:'source',requestId:'outcome-test',targetId:'target',options:{bonus:2},random:()=>.5};await assert.rejects(recordSavingThrow({...args,db:client('outcome-player'),userUid:'outcome-player'}),/Only the current room DM/);
 const results=await Promise.allSettled([recordSavingThrow({...args,db:client()}),recordSavingThrow({...args,db:client()})]);assert.equal(results.filter(r=>r.status==='fulfilled'&&!r.value.alreadyRolled).length,1);for(const r of results)if(r.status==='rejected')assert.match(r.reason.message,/contention|ABORTED|PERMISSION_DENIED/i);const request=(await read(['characters','source'])).combat.spellOutcomes[0];assert.equal(request.saveRolls.target.total,13);assert.equal(request.saveRolls.target.outcome,'failed-save');assert.match(request.saveRolls.target.notes.join(' '),/DM supplied/);assert.equal((await read(['characters','victim'])).combat.currentHp,40);await apply(client(),{decisions:{}});assert.equal((await read(['characters','victim'])).combat.currentHp,13);
});

test('area turn synchronization recovers a revision conflict rejected by existing permission rules',async()=>{
 const {db,advance}=await seedArea();await updateDoc(doc(db,'rooms',ROOM),{'initiativeState.turnCounter':2,'initiativeState.currentCombatantId':'target'});let injected=false;
 const competingRun=(database,fn)=>runTransaction(database,async tx=>{const result=await fn(tx);if(!injected){injected=true;await advance({db:client()});}return result;});
 const ids=await advance({runTransaction:competingRun});assert.equal(injected,true);assert.deepEqual(ids,[]);const actor=await read(['characters','source']);assert.equal(actor.combat.spellOutcomes.filter(r=>r.status==='pending').length,1);assert.equal(actor.combat.spellAreas[0].cursor.turnCounter,2);
});

test('players can confirm prone crawling at its verified doubled cost under unchanged movement permissions',async()=>{
 const {readCombatEffects}=await import('../effects/combatEffects.js'),{getMovementCostRules}=await import('../combat/movementCostRules.js'),{synchronizeMovementState,createPendingMovement,confirmPendingMovement,toRoomMovementFields}=await import('../combat/movementSystem.js');await seed('sapping-sting');const dm=client();await apply(dm,{decisions:{target:{outcome:'failed-save'}}});await updateDoc(doc(dm,'rooms',ROOM,'tokens','target'),{ownerUid:'outcome-player',x:50,y:50,movementSpeed:30});
 const initial={combatActive:true,roundNumber:1,turnCounter:1,currentCombatantId:'target',initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]};await updateDoc(doc(dm,'rooms',ROOM),{worldTime:100,initiativeState:initial,movementState:synchronizeMovementState({},initial,{activeToken:{id:'target',x:50,y:50,movementSpeed:30}})});const db=client('outcome-player');
 await runTransaction(db,async tx=>{const roomRef=doc(db,'rooms',ROOM),tokenRef=doc(db,'rooms',ROOM,'tokens','target'),room=(await tx.get(roomRef)).data(),token={...(await tx.get(tokenRef)).data(),id:'target'},effects=await readCombatEffects(tx,{db,doc,roomCode:ROOM,token,context:{worldTime:100,initiative:initial}}),cost=getMovementCostRules({effects});const pending=createPendingMovement(room,{tokenId:'target',startPosition:token,endPosition:{x:55,y:50},distanceFeet:5,...cost}),next=confirmPendingMovement(pending);assert.equal(next.movementSpent,10);tx.update(tokenRef,{x:55,y:50});tx.update(roomRef,{...toRoomMovementFields(next),updatedAt:serverTimestamp()});});
 assert.equal((await read([])).movementState.movementSpent,10);assert.equal((await read([])).movementState.movementRemaining,20);assert.equal((await read(['tokens','target'])).x,55);
});

async function seedStanding(){
 await seed('sapping-sting');const db=client();await apply(db,{decisions:{target:{outcome:'failed-save'}}});await environment.withSecurityRulesDisabled(async context=>{await updateDoc(doc(context.firestore(),'rooms',ROOM,'characters','victim'),{ownerUid:'outcome-player'});});await updateDoc(doc(db,'rooms',ROOM,'tokens','target'),{ownerUid:'outcome-player',x:50,y:50,movementSpeed:30});const {synchronizeMovementState}=await import('../combat/movementSystem.js'),initiative={combatActive:true,roundNumber:1,turnCounter:1,currentCombatantId:'target',initiativeOrder:[{tokenId:'target'}]};await updateDoc(doc(db,'rooms',ROOM),{worldTime:100,initiativeState:initiative,movementState:synchronizeMovementState({},initiative,{activeToken:{id:'target',x:50,y:50,movementSpeed:30}})});return db;
}
const standDeps=db=>({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'outcome-dm'});
test('a player standing request is paid and cleared once across two actual DM clients',async()=>{
 const {submitStandingRequest,resolveStandingRequest}=await import('../combat/standingPersistence.js');await seedStanding();const submitted=await submitStandingRequest({...standDeps(client('outcome-player')),userUid:'outcome-player',tokenId:'target',requestId:'stand-once'});assert.equal(submitted.direct,false);const args={sourceKind:'characters',sourceActorId:'victim',requestId:'stand-once'},results=await Promise.allSettled([resolveStandingRequest({...standDeps(client()),...args}),resolveStandingRequest({...standDeps(client()),...args})]);assert(results.every(r=>r.status==='fulfilled'));assert.equal(results.filter(r=>!r.value.alreadyResolved).length,1);const actor=await read(['characters','victim']),token=await read(['tokens','target']),room=await read([]);assert.equal(actor.combat.standRequests[0].status,'applied');assert.equal(actor.combat.standRequests[0].cost,15);assert.deepEqual(actor.combat.effectConditions,{});assert.deepEqual(token.effectConditions,{});assert.equal(room.movementState.movementSpent,15);assert.equal(room.movementState.movementRemaining,15);
});
test('actual player permissions reject resolving standing and a forged DM claim cannot control a reassigned token',async()=>{
 const {submitStandingRequest,resolveStandingRequest}=await import('../combat/standingPersistence.js');const dm=await seedStanding(),player=client('outcome-player');await submitStandingRequest({...standDeps(player),userUid:'outcome-player',tokenId:'target',requestId:'forged-standing'});const args={sourceKind:'characters',sourceActorId:'victim',requestId:'forged-standing'};await assert.rejects(resolveStandingRequest({...standDeps(player),...args}),/permission|PERMISSION_DENIED/i);assert.equal((await read([])).movementState.movementSpent,0);
 await updateDoc(doc(dm,'rooms',ROOM,'tokens','target'),{ownerUid:'outcome-dm'});const actor=await read(['characters','victim']);actor.combat.standRequests[0].requesterUid='outcome-dm';await updateDoc(doc(player,'rooms',ROOM,'characters','victim'),{combat:actor.combat,revision:actor.revision+1});const result=await resolveStandingRequest({...standDeps(dm),...args});assert.equal(result.rejected,true);assert.equal((await read([])).movementState.movementSpent,0);assert.equal(Object.keys((await read(['tokens','target'])).effectConditions).length,1);
});
test('owner cancellation racing a DM standing commit preserves prone and spends nothing',async()=>{
 const {submitStandingRequest,resolveStandingRequest,cancelStandingRequest}=await import('../combat/standingPersistence.js');const dm=await seedStanding(),player=client('outcome-player');await submitStandingRequest({...standDeps(player),userUid:'outcome-player',tokenId:'target',requestId:'cancel-standing'});let injected=false;const racing=(database,fn)=>runTransaction(database,async tx=>{const result=await fn(tx);if(!injected){injected=true;await cancelStandingRequest({...standDeps(player),userUid:'outcome-player',sourceActorId:'victim',requestId:'cancel-standing'});}return result;});await resolveStandingRequest({...standDeps(dm),runTransaction:racing,sourceKind:'characters',sourceActorId:'victim',requestId:'cancel-standing'});assert.equal((await read(['characters','victim'])).combat.standRequests[0].status,'cancelled');assert.equal((await read([])).movementState.movementSpent,0);assert.equal(Object.keys((await read(['tokens','target'])).effectConditions).length,1);
});
