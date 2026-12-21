import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {doc,refEqual,getDoc,setDoc,updateDoc,runTransaction,serverTimestamp,Timestamp,GeoPoint,Bytes} from 'firebase/firestore';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createGuidedSpellCast,isGuidedSpellCast} from '../spells/guidedSpellCasts.js';
import {recordGuidedSpellDecision} from '../spells/guidedSpellPersistence.js';
import {applyConfirmedSpellCast,getCharacterSpellSlotOptions} from '../combat/characterCombatCommands.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {openCastInterruption,continueCastInterruption} from '../combat/castInterruptionPersistence.js';
import {castCounterspell} from '../combat/counterspellPersistence.js';
import {getCounterspellOptions} from '../combat/counterspellOptions.js';
let environment;const roomCode='GUIDED-CASTS';
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);environment=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>environment?.cleanup());beforeEach(async()=>environment.clearFirestore());
const client=(uid='guided-dm')=>environment.authenticatedContext(uid).firestore();
const deps=(db=client(),extra={})=>({db,doc,runTransaction,serverTimestamp,roomCode,userUid:'guided-dm',sourceKind:'characters',sourceActorId:'mage',requestId:'guided-cast',stackId:'guided-window',commandId:'decision-1',outcome:'ongoing',summary:'The declared illusion remains in the doorway.',reviewedRules:true,...extra});
const read=async(path=[],db=client())=>(await getDoc(doc(db,'rooms',roomCode,...path))).data();
const caster=async()=>(await read(['characters','mage']));
const saved=async()=>(await caster()).combat.spellOutcomes[0];

async function queueAnotherMode(id,modeId){
 const actor=await caster(),definition=getDefaultSpellById('shape-water'),option=getCharacterSpellSlotOptions(actor,definition).find(row=>row.kind==='cantrip');
 const request=createGuidedSpellCast({id,spell:definition,source:{kind:'characters',id:'mage'},sourceToken:{id:'caster',linkedCharacterId:'mage'},requesterUid:'guided-owner',resourceSelection:option,castingStats:{ability:option.spellcastingAbility,modifier:option.spellcastingModifier,saveDc:option.spellSaveDc,attackBonus:option.spellAttackBonus},declaration:{intent:'Use this water effect.',targets:'The marked water in the courtyard.',modeId},context:{roomCode,mapId:'map'},castingContext:{worldTime:100}});
 const paid=applyConfirmedSpellCast(actor,definition,{...option,outcomeRequest:request});
 await environment.withSecurityRulesDisabled(context=>setDoc(doc(context.firestore(),'rooms',roomCode,'characters','mage'),paid));
}

test('two DM clients cannot activate more than the named mode cap; rejecting one preserves its paid declaration',async()=>{
 await seed({spellId:'shape-water',slotLevel:0,modeId:'freeze'});
 await queueAnotherMode('second-water','shape');await queueAnotherMode('third-water','appearance');
 await recordGuidedSpellDecision(deps());
 const results=await Promise.allSettled([
  recordGuidedSpellDecision(deps(client(),{requestId:'second-water',commandId:'second-decision'})),
  recordGuidedSpellDecision(deps(client(),{requestId:'third-water',commandId:'third-decision'}))
 ]);
 assert.equal(results.filter(result=>result.status==='fulfilled').length,1);
 assert.match(results.find(result=>result.status==='rejected').reason.message,/already has 2 lasting effects/);
 const actor=await caster(),rows=actor.combat.spellOutcomes;
 assert.equal(rows.filter(row=>row.guided.status==='active').length,2);
 assert.equal(rows.filter(row=>row.guided.status==='awaiting-dm').length,1);
 assert.equal(actor.magic.slotUsage?.normal?.[0],undefined);
});

test('mode expiration is recorded through the real permission path and retains native saved values',async()=>{
 await seed({spellId:'shape-water',slotLevel:0,modeId:'freeze'});
 await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();await updateDoc(doc(db,'rooms',roomCode,'characters','mage'),{nativeTime:Timestamp.fromMillis(1500),nativePoint:new GeoPoint(20,30),nativeBytes:Bytes.fromUint8Array(new Uint8Array([1,2,3])),nativeRef:doc(db,'rooms',roomCode)});});
 await recordGuidedSpellDecision(deps());
 const reading=client(),before=await read(['characters','mage'],reading);
 await environment.withSecurityRulesDisabled(context=>updateDoc(doc(context.firestore(),'rooms',roomCode),{worldTime:3700}));
 await recordGuidedSpellDecision(deps(client(),{sync:true,commandId:'mode-expiry'}));
 const after=await read(['characters','mage'],reading);assert.equal(after.combat.spellOutcomes[0].guided.status,'expired');
 for(const key of ['nativeTime','nativePoint','nativeBytes'])assert(after[key].isEqual(before[key]),key);assert(refEqual(after.nativeRef,before.nativeRef));
 assert.equal(after.combat.spellOutcomes[0].guided.decisions.length,2);
});
async function seed({withToken=true,slotLevel=3,spellId='major-image',alternativeId='',modeId=''}={}){
 const definition=getDefaultSpellById(spellId),actor={id:'mage',roomCode,ownerUid:'guided-owner',revision:1,level:10,abilities:{scores:{int:18}},combat:{currentHp:40,maxHp:40,proficiencyBonus:4,...(slotLevel>=6?{concentration:{spellId:'blur',spellName:'Blur',startedAtMillis:1}}:{})},magic:{spellSourceModelVersion:3,slots:{[slotLevel]:3},spellSources:[{sourceId:'wizard-main',sourceType:'class',classId:'wizard',sourceName:'Wizard',spellcastingAbility:'int',selectedSpellIds:[definition.id],spellStates:{[definition.id]:{prepared:true}}}]}};
 const option=getCharacterSpellSlotOptions(actor,definition).find(row=>row.kind===(slotLevel===0?'cantrip':'normal')),token={id:'caster',ownerUid:'guided-owner',visibility:'shared',linkedCharacterId:'mage',x:40,y:50,elevation:0};
 const request=createGuidedSpellCast({id:'guided-cast',spell:definition,alternativeId,source:{kind:'characters',id:'mage'},sourceToken:withToken?token:null,requesterUid:'guided-owner',resourceSelection:option,castingStats:{ability:option.spellcastingAbility,modifier:option.spellcastingModifier,saveDc:option.spellSaveDc,attackBonus:option.spellAttackBonus},declaration:{...(modeId?{modeId}:{}),intent:'An illusion of a locked iron door.',targets:'The eastern doorway'},context:{roomCode,mapId:'map'},castingContext:{worldTime:100}});
 const paid=applyConfirmedSpellCast(actor,definition,{...option,outcomeRequest:request});
 await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,value] of [
  [[],{roomCode,dmUid:'guided-dm',worldTime:100,currentMap:{id:'map'},initiativeState:{combatActive:true,roundNumber:1,turnCounter:1,currentCombatantId:'caster',initiativeOrder:[{tokenId:'caster'},{tokenId:'reactor'}]}}],
  [['players','guided-owner'],{uid:'guided-owner',role:'player'}],
  [['characters','mage'],paid],
  [['characters','victim'],{roomCode,ownerUid:'guided-owner',revision:1,combat:{currentHp:50,maxHp:50}}],
  ...(withToken?[[['tokens','caster'],token]]:[])
 ])await setDoc(doc(db,'rooms',roomCode,...path),value);});
 return request;
}

test('two real DM clients record one paid zero-target story decision, which survives a fresh read without HP effects',async()=>{
 await seed({withToken:false});const results=await Promise.all([recordGuidedSpellDecision(deps()),recordGuidedSpellDecision(deps(client()))]);assert.equal(results.filter(r=>r.changed).length,1);
 const record=await saved();assert(isGuidedSpellCast(record));assert.equal(record.guided.status,'active');assert.equal(record.guided.decisions.length,1);assert.equal(record.targets.length,0);assert.equal(record.guided.resourceSelection.castingSourceId,'wizard-main');assert.equal((await caster()).magic.slotUsage.normal[3],1);assert.equal((await caster()).combat.currentHp,40);assert.equal((await read(['characters','victim'])).combat.currentHp,50);assert.equal((await read()).guidedSpellDecisionRevision,1);
 const replay=await recordGuidedSpellDecision(deps());assert.equal(replay.changed,false);assert.equal((await read()).guidedSpellDecisionRevision,1);
 await assert.rejects(recordGuidedSpellDecision(deps(client(),{summary:'A different decision.'})),/another command/);
});

test('an actual owner cannot impersonate the DM to record a decision on their own otherwise writable actor',async()=>{
 await seed();const before=await caster();await assertFails(recordGuidedSpellDecision(deps(client('guided-owner'))));assert.deepEqual(await caster(),before);assert.equal((await read()).guidedSpellDecisionRevision,undefined);
 await assert.rejects(recordGuidedSpellDecision(deps(client('guided-owner'),{userUid:'guided-owner'})),/Only the current room DM/);
});

test('a guided cast requires rules review and rejects ordinary apply or dismiss controls without rewriting its payment or declaration',async()=>{
 await seed();await assert.rejects(recordGuidedSpellDecision(deps(client(),{reviewedRules:false})),/review/);
 await assert.rejects(applySpellOutcome({...deps(),dismiss:false}),/guided spell decision/);
 await assert.rejects(applySpellOutcome({...deps(),dismiss:true}),/guided spell decision/);
 assert.equal((await saved()).guided.decisions.length,0);assert.equal((await caster()).magic.slotUsage.normal[3],1);
});

test('the real Counterspell pause protects zero-target guided casts and archives its released receipt with the DM outcome',async()=>{
 await seed();await openCastInterruption(deps());await assert.rejects(recordGuidedSpellDecision(deps()),/paused for Counterspell/);
 await continueCastInterruption(deps(client(),{frameId:'guided-window'}));await recordGuidedSpellDecision(deps(client(),{outcome:'resolved',summary:'Resolved at the table.'}));
 const record=await saved();assert(isGuidedSpellCast(record));assert.equal(record.guided.status,'completed');assert.equal(record.interruption.status,'released');assert.equal((await read()).castInterruptions[0].archived,true);assert.equal((await caster()).magic.slotUsage.normal[3],1);assert.equal((await caster()).combat.concentration,null);
});

test('an actual paid Counterspell stops a guided declaration and retains both resources, reaction and cancellation history',async()=>{
 await seed();await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();await setDoc(doc(db,'rooms',roomCode,'tokens','reactor'),{ownerUid:'guided-owner',visibility:'shared',linkedCharacterId:'reactor',x:50,y:50,elevation:0});await setDoc(doc(db,'rooms',roomCode,'characters','reactor'),{roomCode,ownerUid:'guided-owner',revision:1,magic:{knownSpellIds:['counterspell'],slots:{3:2}},combat:{currentHp:30,maxHp:30}});});
 await openCastInterruption(deps(client(),{scale:{feetPerPercentX:1,feetPerPercentY:1}}));
 const option=getCounterspellOptions({actor:await read(['characters','reactor']),kind:'characters',token:await read(['tokens','reactor'])})[0];assert(option);
 await castCounterspell(deps(client(),{counterId:'counter',commandId:'counter-payment',parentFrameId:'guided-window',reactorKind:'characters',reactorActorId:'reactor',reactorTokenId:'reactor',optionKey:option.key,trigger:{canSeeCasting:true}}));
 await continueCastInterruption(deps(client(),{frameId:'counter'}));const record=await saved();assert(isGuidedSpellCast(record));assert.equal(record.guided.status,'countered');assert.equal(record.status,'dismissed');assert.equal(record.guided.decisions.length,1);assert.equal((await caster()).magic.slotUsage.normal[3],1);assert.equal((await read(['characters','reactor'])).magic.slotUsage.normal[3],1);assert.equal((await read(['combatTurns','reactor'])).reactionAvailable,false);assert.equal((await caster()).combat.concentration,null);assert.equal((await read(['characters','victim'])).combat.currentHp,50);
});

test('duration reconciliation after reload records one expiration and never clears a replacement concentration',async()=>{
 await seed();await recordGuidedSpellDecision(deps());await updateDoc(doc(client(),'rooms',roomCode),{worldTime:700});
 const result=await recordGuidedSpellDecision(deps(client(),{sync:true,commandId:'expiry'}));assert(result.changed);assert.equal((await saved()).guided.status,'expired');assert.equal((await saved()).guided.decisions.length,2);assert.equal((await recordGuidedSpellDecision(deps(client(),{sync:true,commandId:'expiry'}))).changed,false);
 await seed();const source=await caster();await updateDoc(doc(client(),'rooms',roomCode,'characters','mage'),{'combat.concentration':{spellId:'major-image',startedAtMillis:source.combat.concentration.startedAtMillis+1},revision:source.revision+1});
 await recordGuidedSpellDecision(deps(client(),{sync:true,commandId:'lost-concentration'}));assert.equal((await saved()).guided.status,'completed');assert.equal((await saved()).guided.decisions[0].outcome,'concentration-ended');assert.equal((await caster()).combat.concentration.startedAtMillis,source.combat.concentration.startedAtMillis+1);assert.equal((await caster()).magic.slotUsage.normal[3],1);
});

test('changed map or caster context requires a recorded DM review and cannot reuse a command for another declaration',async()=>{
 await seed();await updateDoc(doc(client(),'rooms',roomCode),{currentMap:{id:'another-map'}});await assert.rejects(recordGuidedSpellDecision(deps()),/context review/);
 const decision={contextReview:'The DM confirms the doorway remains relevant.'};await recordGuidedSpellDecision(deps(client(),decision));assert.match((await saved()).guided.decisions[0].summary,/DM context review/);assert.equal((await recordGuidedSpellDecision(deps(client(),decision))).changed,false);
 await assert.rejects(recordGuidedSpellDecision(deps(client(),{...decision,summary:'Change the effect.'})),/another command/);assert.equal((await saved()).guided.decisions.length,1);
});

test('a room or account change before commit leaves the declaration and resource receipt intact',async()=>{
 await seed();let reads=0,current={roomCode,userUid:'guided-dm'};const wrappedRun=(db,fn)=>runTransaction(db,tx=>fn({get:async ref=>{const snap=await tx.get(ref);if(++reads===3)current={roomCode:'OTHER',userUid:'guided-dm'};return snap;},update:tx.update.bind(tx)}));
 await assert.rejects(recordGuidedSpellDecision(deps(client(),{runTransaction:wrappedRun,getCurrentScope:()=>current})),/room or account changed/);assert.equal((await saved()).guided.decisions.length,0);assert.equal((await caster()).magic.slotUsage.normal[3],1);assert.equal((await read()).guidedSpellDecisionRevision,undefined);
});


test('a paid upcast keeps other concentration through two DM clients and a room-clock advance',async()=>{
 await seed({slotLevel:6});const first=await caster(),declaration=await saved();assert.equal(declaration.spellDuration,'Until dispelled');assert.equal(declaration.concentration,false);assert.equal(first.combat.concentration.spellId,'blur');
 const results=await Promise.all([recordGuidedSpellDecision(deps()),recordGuidedSpellDecision(deps(client()))]);assert.equal(results.filter(result=>result.changed).length,1);
 await updateDoc(doc(client(),'rooms',roomCode),{worldTime:100000000});const after=await caster();assert.equal(after.combat.concentration.spellId,'blur');assert.equal(after.combat.spellOutcomes[0].guided.status,'active');assert.equal(after.magic.slotUsage.normal[6],1);assert.equal(after.combat.currentHp,40);
 assert.equal((await recordGuidedSpellDecision(deps(client(),{sync:true,commandId:'wrong-expiry'}))).changed,false);
 await recordGuidedSpellDecision(deps(client(),{commandId:'end-image',outcome:'end',summary:'The DM dispelled the image.'}));const ended=await caster();assert.equal(ended.combat.concentration.spellId,'blur');assert.equal(ended.combat.spellOutcomes[0].guided.status,'completed');assert.equal(ended.magic.slotUsage.normal[6],1);
});


test('a year-and-day paid effect expires once at its saved boundary across two real DM clients',async()=>{
 await seed({slotLevel:9,spellId:'mass-suggestion'});await recordGuidedSpellDecision(deps());const before=await saved();assert.equal(before.guided.duration.seconds,31622400);
 await updateDoc(doc(client(),'rooms',roomCode),{worldTime:31622499});assert.equal((await recordGuidedSpellDecision(deps(client(),{sync:true,commandId:'early'}))).changed,false);
 await updateDoc(doc(client(),'rooms',roomCode),{worldTime:31622500});const results=await Promise.all([recordGuidedSpellDecision(deps(client(),{sync:true,commandId:'expiry'})),recordGuidedSpellDecision(deps(client(),{sync:true,commandId:'expiry'}))]);assert.equal(results.filter(result=>result.changed).length,1);
 const after=await caster();assert.equal(after.magic.slotUsage.normal[9],1);assert.equal(after.combat.spellOutcomes[0].guided.status,'expired');assert.equal(after.combat.spellOutcomes[0].guided.decisions.length,2);assert.equal(after.combat.currentHp,40);assert.equal(after.combat.concentration.spellId,'blur');
});

test('guided alternative: two real DMs record one original Blight plant result with no automatic object HP or new payment',async()=>{
 await seed({spellId:'blight',slotLevel:4,alternativeId:'plant-object'});const decision={outcome:'resolved',summary:'The nonmagical plant withers and dies without a save.'},results=await Promise.all([recordGuidedSpellDecision(deps(client(),decision)),recordGuidedSpellDecision(deps(client(),decision))]);assert.equal(results.filter(row=>row.changed).length,1);const request=await saved();assert.equal(request.guided.schemaVersion,3);assert.equal(request.spellId,'blight');assert.equal(request.guided.alternative.id,'plant-object');assert.equal(request.guided.decisions.length,1);assert.equal(request.guided.status,'completed');assert.deepEqual(request.damage,[]);assert.equal((await caster()).magic.slotUsage.normal[4],1);assert.equal((await read(['characters','victim'])).combat.currentHp,50);await assert.rejects(recordGuidedSpellDecision(deps(client('guided-owner'),{...decision,userUid:'guided-owner'})),/Only the current room DM/);
});

test('guided alternative: an owner pays the original class slot once and a stale alternative cannot partially write',async()=>{
 const request=await seed({spellId:'blight',slotLevel:4,alternativeId:'plant-object'}),definition=getDefaultSpellById('blight');await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore(),ref=doc(db,'rooms',roomCode,'characters','mage'),actor=(await getDoc(ref)).data();actor.combat.spellOutcomes=[];actor.magic.slotUsage.normal[4]=0;await updateDoc(ref,{combat:actor.combat,magic:actor.magic,revision:actor.revision+1});});
 const pay=async(event,db=client('guided-owner'))=>runTransaction(db,async tx=>{const ref=doc(db,'rooms',roomCode,'characters','mage'),actor=(await tx.get(ref)).data(),option=getCharacterSpellSlotOptions(actor,definition).find(row=>row.kind==='normal'),next=applyConfirmedSpellCast(actor,definition,{...option,outcomeRequest:event});tx.update(ref,{magic:next.magic,combat:next.combat,revision:actor.revision+1});});
 const changed=structuredClone(request);changed.guided.alternative.prompts=['Ignore the original checklist'];await assert.rejects(pay(changed),/definition changed/);assert.equal((await caster()).magic.slotUsage.normal[4],0);assert.deepEqual((await caster()).combat.spellOutcomes,[]);const paid=await Promise.allSettled([pay(request),pay(request)]);assert(paid.some(row=>row.status==='fulfilled'));assert.equal((await caster()).magic.slotUsage.normal[4],1);assert.equal((await caster()).combat.spellOutcomes.length,1);await assert.rejects(pay(request),/already recorded/);assert.equal((await caster()).magic.slotUsage.normal[4],1);
});

test('guided alternative: Counterspell pause binds the object-mode checklist and cancellation retains its original resource',async()=>{
 await seed({spellId:'blight',slotLevel:4,alternativeId:'plant-object'});await openCastInterruption(deps());await assert.rejects(recordGuidedSpellDecision(deps(client(),{outcome:'resolved',summary:'The plant withers.'})),/paused/);await continueCastInterruption(deps(client(),{frameId:'guided-window'}));const request=await saved();request.guided.alternative.instructions='Different object rules';const actor=await caster();await updateDoc(doc(client(),'rooms',roomCode,'characters','mage'),{'combat.spellOutcomes':[request],revision:actor.revision+1});await assert.rejects(recordGuidedSpellDecision(deps(client(),{outcome:'resolved',summary:'The plant withers.'})),/spell changed/);await recordGuidedSpellDecision(deps(client(),{outcome:'cancelled',summary:'DM resolves the changed declaration manually; its slot remains spent.'}));assert.equal((await saved()).guided.status,'cancelled');assert.equal((await caster()).magic.slotUsage.normal[4],1);assert.equal((await read(['characters','victim'])).combat.currentHp,50);
});


test('a real guided decision, replay and expiration retain native actor metadata and the paid resource',async()=>{
 await seed();await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();await updateDoc(doc(db,'rooms',roomCode,'characters','mage'),{'combat.savedAt':Timestamp.fromMillis(123456),'combat.savedPoint':new GeoPoint(12,34),'combat.savedReference':doc(db,'rooms',roomCode,'characters','metadata-source'),'combat.savedBytes':Bytes.fromUint8Array(Uint8Array.from([1,2,3]))});});
 const check=async()=>{const actor=await caster(),state=actor.combat;assert.equal(state.savedAt.toMillis(),123456);assert.equal(state.savedReference.path,'rooms/'+roomCode+'/characters/metadata-source');assert.deepEqual([state.savedPoint.latitude,state.savedPoint.longitude],[12,34]);assert.equal(state.savedBytes.toBase64(),'AQID');assert.equal(actor.magic.slotUsage.normal[3],1);assert.equal(state.currentHp,40);};
 await recordGuidedSpellDecision(deps());await check();const replay=await recordGuidedSpellDecision(deps());assert.equal(replay.changed,false);await check();await updateDoc(doc(client(),'rooms',roomCode),{worldTime:700});await recordGuidedSpellDecision(deps(client(),{sync:true,commandId:'expiry'}));await check();assert.equal((await saved()).guided.status,'expired');assert.equal((await saved()).guided.decisions.length,2);
});
