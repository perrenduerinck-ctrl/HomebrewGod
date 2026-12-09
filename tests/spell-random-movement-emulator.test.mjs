import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,runTransaction,serverTimestamp} from 'firebase/firestore';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {reviewRandomSpellMovement} from '../spells/spellRandomMovement.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {normalizeMapObject} from '../battleMap/objectModel.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {spellAuraEffects,spellAreaActive} from '../spells/spellAreas.js';
const ROOM='RANDOM-MOVEMENT',DM='random-dm',OWNER='random-owner';
const profile={version:2,direction:'random-cardinal',when:'failed-save',distanceFeet:5,minimumSpeedFeet:5,blocked:'stay',opportunityAttacks:false};
const spell=()=>({...structuredClone(getDefaultSpellById('infestation')),behavior:{version:1,presets:['save-damage'],params:{maxTargets:1,forcedMovement:profile}}});
let environment;
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);environment=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>environment?.cleanup());beforeEach(async()=>environment.clearFirestore());
const client=(uid=DM)=>environment.authenticatedContext(uid).firestore();
const read=async(path=[],db=client())=>(await getDoc(doc(db,'rooms',ROOM,...path))).data();
const deps=(db=client(),userUid=DM)=>({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid,sourceKind:'characters',sourceActorId:'caster',requestId:'random-cast'});
async function patch(path,value){const actor=['characters','monsters'].includes(path[0])?await read(path):null;return updateDoc(doc(client(),'rooms',ROOM,...path),{...value,...(actor?{revision:actor.revision+1}:{})});}
async function seed({hp=40,targetPatch={},patientPatch={},objects=[]}={}){
 objects=objects.map(object=>normalizeMapObject({...object,roomCode:ROOM,createdByUid:DM,updatedByUid:DM,createdAtMillis:1,updatedAtMillis:1},object.id));
 const actor={id:'caster',roomCode:ROOM,ownerUid:OWNER,visibility:'shared',revision:1,level:17,abilities:{scores:{wis:18,int:18}},combat:{currentHp:40,maxHp:40,proficiencyBonus:6},magic:{spellSourceModelVersion:3,spellSources:[{sourceId:'wizard-main',sourceType:'class',classId:'wizard',sourceName:'Wizard',spellcastingAbility:'int',selectedSpellIds:['infestation'],spellStates:{infestation:{known:true,prepared:true}}}]}},caster={id:'caster-token',ownerUid:OWNER,visibility:'shared',linkedCharacterId:'caster',x:40,y:50,elevation:0,sizeCategory:'medium'},target={id:'target',ownerUid:OWNER,visibility:'shared',linkedCharacterId:'patient',x:50,y:50,elevation:0,sizeCategory:'medium',movementSpeed:30,currentHp:hp,maxHp:40,...targetPatch},patient={id:'patient',roomCode:ROOM,ownerUid:OWNER,visibility:'shared',revision:1,combat:{currentHp:hp,maxHp:40},...patientPatch};
 const option=getCharacterSpellSlotOptions(actor,spell()).find(row=>row.level===0);assert(option,'actual cantrip source must be available');
 const request=createSpellOutcomeRequest({id:'random-cast',spell:spell(),slot:option,casterToken:caster,tokens:[target],target:{affectedTokens:[target]},areaMetrics:{width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5},mapId:'map',characterLevel:17,castingContext:{worldTime:100},random:()=>0}),source=applyConfirmedSpellCast(actor,spell(),{...option,outcomeRequest:request});
 await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,value]of [[[],{roomCode:ROOM,dmUid:DM,worldTime:100,currentMap:{id:'map'}}],[['members',OWNER],{uid:OWNER,role:'player',status:'active',displayName:'Player'}],[['members',DM],{uid:DM,role:'dm',status:'active',displayName:'DM'}],[['characters','caster'],source],[['characters','patient'],patient],[['tokens','caster-token'],caster],[['tokens','target'],target],...objects.map(object=>[['objects',object.id],object])])await setDoc(doc(db,'rooms',ROOM,...path),value);});
 const randomReview=reviewRandomSpellMovement({profile,origin:request.forcedMovement.origin,target,actor:patient,scale:request.forcedMovement.scale,objects,context:{mapId:'map'}}),choice={outcome:'failed-save',forcedMoveAction:'move',forcedMoveConfirmed:true,forcedMoveSnapshot:{from:{x:50,y:50,elevation:0},formId:'',linkKey:'characters:patient',objectRefs:objects.map(object=>({collection:'objects',id:object.id,revision:object.revision||1})),randomReview}};
 return {request,choice,target,source};
}

test('a real DM atomically records damage, the d4, movement and the protected room revision',async()=>{
 const f=await seed(),result=await applySpellOutcome({...deps(),decisions:{target:f.choice},random:()=>.5});assert.equal(result.results[0].forcedMovement.direction,'east');assert.deepEqual(result.results[0].forcedMovement.roll,{die:4,total:3});assert.equal((await read(['tokens','target'])).x,55);assert.equal((await read(['characters','patient'])).combat.currentHp,36);assert.equal((await read()).spellRandomMovementRevision,1);assert.equal((await read(['characters','caster'])).magic.slotUsage,undefined);
});
test('two DM clients cannot apply the same direction or damage twice',async()=>{
 const f=await seed();await Promise.all([applySpellOutcome({...deps(),decisions:{target:f.choice},random:()=>0}),applySpellOutcome({...deps(client()),decisions:{target:f.choice},random:()=>.5})]);assert.equal((await read(['characters','patient'])).combat.currentHp,36);assert.equal((await read()).spellRandomMovementRevision,1);const result=(await read(['characters','caster'])).combat.spellOutcomes[0].results[0];assert.equal(result.forcedMovement.distanceFeet,5);
});
test('an owner cannot spoof the DM even when both actors and tokens are theirs',async()=>{
 const f=await seed();await assertFails(applySpellOutcome({...deps(client(OWNER),DM),decisions:{target:f.choice},random:()=>0}));assert.equal((await read(['characters','patient'])).combat.currentHp,40);assert.equal((await read(['tokens','target'])).y,50);assert.equal((await read()).spellRandomMovementRevision,undefined);
});
test('ordinary owner and outsider clients cannot resolve spell movement',async()=>{
 const f=await seed();for(const uid of [OWNER,'outsider'])await assertFails(applySpellOutcome({...deps(client(uid),uid),decisions:{target:f.choice},random:()=>0}));assert.equal((await read(['characters','patient'])).combat.currentHp,40);
});
test('a newly blocked or changed route rejects stale review before HP is committed',async()=>{
 const wall={id:'wall',roomCode:ROOM,revision:1,visibility:'shared',type:'furniture',stateId:'intact',mapId:'map',blocksMovement:false,transform:{x:55,y:50,width:1,height:10,rotation:0}},f=await seed({objects:[wall]});await patch(['objects','wall'],{revision:2,blocksMovement:true});await assert.rejects(applySpellOutcome({...deps(),decisions:{target:f.choice},random:()=>.5}),/route object changed/);assert.equal((await read(['characters','patient'])).combat.currentHp,40);
});
test('a reviewed blocked direction leaves the creature in place and still deals damage',async()=>{
 const wall={id:'wall',roomCode:ROOM,revision:1,visibility:'shared',type:'furniture',stateId:'intact',mapId:'map',blocksMovement:true,transform:{x:54,y:50,width:1,height:10,rotation:0}},f=await seed({objects:[wall]}),result=await applySpellOutcome({...deps(),decisions:{target:f.choice},random:()=>.5});assert.equal(result.results[0].forcedMovement.status,'blocked');assert.equal((await read(['tokens','target'])).x,50);assert.equal((await read(['characters','patient'])).combat.currentHp,36);
});
test('freshly changed speed or position invalidates the four-route review',async()=>{
 for(const delta of [{movementSpeed:4},{x:51}]){await environment.clearFirestore();const f=await seed();await patch(['tokens','target'],delta);await assert.rejects(applySpellOutcome({...deps(),decisions:{target:f.choice},random:()=>0}),/routes|target moved/i);assert.equal((await read(['characters','patient'])).combat.currentHp,40);}
});
test('current speed-zero conditions prevent movement despite an exhausted or unused turn budget',async()=>{
 const f=await seed({patientPatch:{combat:{currentHp:40,maxHp:40,conditions:['restrained']}}}),result=await applySpellOutcome({...deps(),decisions:{target:f.choice},random:()=>0});assert.equal(result.results[0].forcedMovement.status,'ineligible');assert.equal((await read(['tokens','target'])).y,50);assert.equal((await read(['characters','patient'])).combat.currentHp,36);
});
test('known expired effect mirrors do not preserve an old speed restriction',async()=>{
 const f=await seed();const effect=normalizeEffectInstance({id:'old-restraint',definitionId:'restrained',name:'Old restraint',type:'condition',roomCode:ROOM,sourceId:'caster-token',targetTokenId:'target',targetCharacterId:'patient',createdByUid:DM,createdAtMillis:1,modifiers:[{kind:'speed',mode:'set',value:0}],duration:{mode:'world-time',value:1,unit:'seconds',expiresAtWorldTime:99},spell:{targetActorKey:'characters:patient'}});
 await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();await setDoc(doc(db,'rooms',ROOM,'effects',effect.id),serializeEffectInstance(effect));});await patch(['characters','patient'],{'combat.effectConditions':{[effect.id]:'restrained'}});await patch(['tokens','target'],{effectConditions:{[effect.id]:'restrained'}});
 const result=await applySpellOutcome({...deps(),decisions:{target:f.choice},random:()=>0});assert.equal(result.results[0].forcedMovement.status,'moved');assert.equal((await read(['tokens','target'])).y,45);
});
test('private targets, changed actor links and scope changes cannot partially apply a result',async()=>{
 for(const delta of [{visibility:'dm'},{linkedCharacterId:'caster'}]){await environment.clearFirestore();const f=await seed();if(delta.visibility==='dm'){const db=client();await runTransaction(db,async tx=>{const ref=doc(db,'rooms',ROOM,'tokens','target'),token=(await tx.get(ref)).data();tx.set(doc(db,'rooms',ROOM,'dmTokens','target'),{...token,visibility:'dm'});tx.delete(ref);});}else await patch(['tokens','target'],delta);await assert.rejects(applySpellOutcome({...deps(),decisions:{target:f.choice},random:()=>0}));assert.equal((await read(['characters','patient'])).combat.currentHp,40);}
 await environment.clearFirestore();const f=await seed();await assert.rejects(applySpellOutcome({...deps(),decisions:{target:f.choice},getCurrentScope:()=>({roomCode:'OTHER',userUid:DM})}),/room or account/);
});
test('zero HP from this damage prevents subsequent movement while preserving the result receipt',async()=>{
 const f=await seed({hp:3}),result=await applySpellOutcome({...deps(),decisions:{target:f.choice},random:()=>0});assert.equal(result.results[0].forcedMovement.status,'ineligible');assert.equal((await read(['characters','patient'])).combat.currentHp,0);assert.equal((await read(['tokens','target'])).y,50);
});
test('manual exceptions retain an explicit DM decision and consume no additional spell resource',async()=>{
 await seed();const result=await applySpellOutcome({...deps(),decisions:{target:{outcome:'failed-save',forcedMoveAction:'manual',forcedMoveReason:'I rolled and resolved the climbing route and its support.'}}});assert.equal(result.results[0].forcedMovement.status,'manual');assert.equal((await read(['characters','patient'])).combat.currentHp,36);assert.equal((await read()).spellRandomMovementRevision,1);
});

test('fresh original/body conditions and expired body-only mirrors survive real transformed-target resolution',async()=>{
 for(const mode of ['original-restrained','body-paralyzed','expired-body-effect']){
  await environment.clearFirestore();const f=await seed(),bodyId='beast-body',form={id:bodyId,sourceKind:'characters',sourceActorId:'caster',originalActorKind:'characters',originalActorId:'patient'},patient=await read(['characters','patient']),body={id:bodyId,name:'Beast body',hp:30,ac:12,roomCode:ROOM,ownerUid:DM,visibility:'shared',revision:1,type:'beast',size:'Medium',speed:'40 ft.',spellcasting:{conditions:mode==='body-paralyzed'?['paralyzed']:[],...(mode==='expired-body-effect'?{effectConditions:{'old-body-restraint':'restrained'}}:{})}},token={...f.target,linkedCharacterId:null,linkedMonsterId:bodyId,spellForm:form,movementSpeed:40,currentHp:30,maxHp:30};
  patient.combat.activeSpellForm={...form,bodyHp:40,bodyMaxHp:40};patient.combat.conditions=mode==='original-restrained'?['restrained']:[];
  const request=createSpellOutcomeRequest({id:'random-cast',spell:spell(),slot:{level:0,spellSaveDc:15},casterToken:{id:'caster-token',linkedCharacterId:'caster',x:40,y:50},tokens:[token],target:{affectedTokens:[token]},areaMetrics:{width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5},mapId:'map',characterLevel:17,castingContext:{worldTime:100},random:()=>0});
  await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();await setDoc(doc(db,'rooms',ROOM,'characters','patient'),patient);await setDoc(doc(db,'rooms',ROOM,'monsters',bodyId),body);await setDoc(doc(db,'rooms',ROOM,'tokens','target'),token);await updateDoc(doc(db,'rooms',ROOM,'characters','caster'),{'combat.spellOutcomes':[request]});if(mode==='expired-body-effect'){const record=normalizeEffectInstance({id:'old-body-restraint',definitionId:'restrained',name:'Old body restraint',type:'condition',roomCode:ROOM,sourceId:'caster-token',targetTokenId:'old-body-alias',createdByUid:DM,createdAtMillis:1,modifiers:[{kind:'speed',mode:'set',value:0}],duration:{mode:'world-time',value:1,unit:'seconds',expiresAtWorldTime:99},spell:{targetActorKey:'monsters:'+bodyId}});await setDoc(doc(db,'rooms',ROOM,'effects',record.id),serializeEffectInstance(record));}});
  const randomReview=reviewRandomSpellMovement({profile,origin:request.forcedMovement.origin,target:token,actor:body,logicalActor:patient,inactiveEffectIds:mode==='expired-body-effect'?['old-body-restraint']:[],scale:request.forcedMovement.scale,context:{mapId:'map'}}),choice={...f.choice,forcedMoveSnapshot:{...f.choice.forcedMoveSnapshot,formId:bodyId,linkKey:'monsters:'+bodyId,randomReview}};
  const result=await applySpellOutcome({...deps(),decisions:{target:choice},random:()=>0});assert.equal(result.results[0].forcedMovement.status,mode==='expired-body-effect'?'moved':'ineligible');assert.equal((await read(['tokens','target'])).currentHp,26);assert.equal((await read(['characters','patient'])).combat.currentHp,40);
 }
});

test('a public moving aura uses its current source, concentration and speed multiplier',async()=>{
 const f=await seed({targetPatch:{movementSpeed:8}}),zone={id:'aura',status:'active',usesWorldClock:true,spellId:'spirit-guardians',spellName:'Spirit Guardians',sourceTokenId:'caster-token',sourceCollection:'tokens',sceneId:'',floorId:'',mapId:'map',sourceElevation:0,area:{shape:'ellipse',x:40,y:50,radiusX:20,radiusY:20,halfTokenX:0,halfTokenY:0,verticalBounds:{minFeet:0,maxFeet:15}},areaBehavior:getSpellBehavior(getDefaultSpellById('spirit-guardians')).area,concentrationStartedAtMillis:10,expiresAtWorldTime:160,createdAtMillis:1},source=await read(['characters','caster']);source.combat.concentration={spellId:zone.spellId,startedAtMillis:10};source.combat.spellAreas=[zone];
 assert.equal(spellAreaActive(zone,source.combat,{worldTime:100}),true);await patch(['characters','caster'],{combat:source.combat});const effects=spellAuraEffects([zone],f.target);assert.equal(effects.length,1);
 f.choice.forcedMoveSnapshot.randomReview=reviewRandomSpellMovement({profile,origin:f.request.forcedMovement.origin,target:f.target,actor:await read(['characters','patient']),effects,scale:f.request.forcedMovement.scale,context:{mapId:'map'}});assert.equal(f.choice.forcedMoveSnapshot.randomReview.speed.speed,4);
 const result=await applySpellOutcome({...deps(),decisions:{target:f.choice},context:{randomMovementAreaSources:[{kind:'characters',id:'caster'}]},random:()=>0});assert.equal(result.results[0].forcedMovement.status,'ineligible');assert.equal((await read(['tokens','target'])).y,50);assert.equal((await read(['characters','patient'])).combat.currentHp,36);
});

test('an aura moving after the review rejects stale speed facts without damage',async()=>{
 const f=await seed({targetPatch:{movementSpeed:8}}),zone={id:'aura',status:'active',usesWorldClock:true,spellId:'spirit-guardians',sourceTokenId:'caster-token',sourceCollection:'tokens',sceneId:'',floorId:'',mapId:'map',sourceElevation:0,area:{shape:'ellipse',x:40,y:50,radiusX:20,radiusY:20,halfTokenX:0,halfTokenY:0,verticalBounds:{minFeet:0,maxFeet:15}},areaBehavior:getSpellBehavior(getDefaultSpellById('spirit-guardians')).area,concentrationStartedAtMillis:10,expiresAtWorldTime:160},source=await read(['characters','caster']);source.combat.concentration={spellId:zone.spellId,startedAtMillis:10};source.combat.spellAreas=[zone];await patch(['characters','caster'],{combat:source.combat});f.choice.forcedMoveSnapshot.randomReview=reviewRandomSpellMovement({profile,origin:f.request.forcedMovement.origin,target:f.target,effects:spellAuraEffects([zone],f.target),scale:f.request.forcedMovement.scale,context:{mapId:'map'}});await patch(['tokens','caster-token'],{x:95});
 await assert.rejects(applySpellOutcome({...deps(),decisions:{target:f.choice},context:{randomMovementAreaSources:[{kind:'characters',id:'caster'}]},random:()=>0}),/speed changed/);assert.equal((await read(['characters','patient'])).combat.currentHp,40);
});

test('actual paid Hypnotic Pattern ends from damage before the reviewed random move resolves',async()=>{
 const f=await seed(),source=await read(['characters','caster']),hypno=getDefaultSpellById('hypnotic-pattern');source.magic.slots={3:1};source.magic.spellSources[0].selectedSpellIds.push(hypno.id);source.magic.spellSources[0].spellStates[hypno.id]={known:true,prepared:true};
 const option=getCharacterSpellSlotOptions(source,hypno).find(row=>row.kind==='normal'&&row.level===3);assert(option);
 const request=createSpellOutcomeRequest({id:'hypno-cast',spell:hypno,slot:option,casterToken:{id:'caster-token',linkedCharacterId:'caster',x:40,y:50},tokens:[f.target],target:{affectedTokens:[f.target]},castingContext:{worldTime:100},mapId:'map',random:()=>0}),paid=applyConfirmedSpellCast(source,hypno,{...option,outcomeRequest:request});await patch(['characters','caster'],{combat:paid.combat,magic:paid.magic});
 await applySpellOutcome({...deps(),requestId:request.id,decisions:{target:{outcome:'failed-save'}}});
 const patient=await read(['characters','patient']),token=await read(['tokens','target']),effects=await Promise.all(Object.keys(patient.combat.effectConditions).map(id=>read(['effects',id])));assert(effects.length>=2);
 f.choice.forcedMoveSnapshot.randomReview=reviewRandomSpellMovement({profile,origin:f.request.forcedMovement.origin,target:token,actor:patient,effects,scale:f.request.forcedMovement.scale,context:{mapId:'map'}});assert.equal(f.choice.forcedMoveSnapshot.randomReview.speed.speed,0);
 const result=await applySpellOutcome({...deps(),decisions:{target:f.choice},random:()=>.5});assert.equal(result.results[0].forcedMovement.status,'moved');assert.equal(result.results[0].forcedMovement.speedBeforeDamage,0);assert.equal(result.results[0].forcedMovement.speedAfterDamage,30);assert.equal((await read(['tokens','target'])).x,55);assert.equal((await read(['characters','patient'])).combat.currentHp,36);assert.equal((await read(['characters','caster'])).magic.slotUsage.normal[3],1);assert.equal(Object.keys((await read(['characters','patient'])).combat.effectConditions).length,0);
});
