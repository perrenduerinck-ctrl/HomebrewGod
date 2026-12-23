import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,getDocs,collection,setDoc,updateDoc,runTransaction,serverTimestamp,Timestamp,GeoPoint,Bytes,refEqual} from 'firebase/firestore';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {recordOptionalCheck} from '../combat/optionalCheckPersistence.js';
import {recordSavingThrow} from '../combat/savingThrowPersistence.js';
import {resolveConcentrationSave,concentrationSaveSnapshot} from '../combat/concentrationSavePersistence.js';
import {resolveConditionRepeatSave} from '../effects/conditionRepeatSavePersistence.js';
import {resolveConditionDamageSave} from '../effects/conditionSavingThrowPersistence.js';
import {conditionRepeatOpportunity} from '../effects/conditionRepeatSaves.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {pendingConditionDamageEvents} from '../effects/conditionDamageEvents.js';
import {resolveConditionDamageEvent} from '../effects/conditionDamagePersistence.js';
import {createRollDiceRecorder} from '../combat/rollDiceModifiers.js';
import {optionalRollSignature} from '../combat/optionalRollBonuses.js';
let environment;const ROOM='OPTIONAL-BONUSES';
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);environment=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>environment?.cleanup());beforeEach(async()=>environment.clearFirestore());
const client=(uid='bonus-dm')=>environment.authenticatedContext(uid).firestore();
const read=async(path,db=client())=>(await getDoc(doc(db,'rooms',ROOM,...path))).data();
const deps=(db=client(),extra={})=>({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:'bonus-dm',...extra});
const checkDeps=(db=client(),extra={})=>deps(db,{targetActorKey:'characters:hero',targetTokenId:'hero-token',effectId:'spell-bonus-cast-0-buff',commandId:'check-1',check:{kind:'ability-check',ability:'wis',bonus:2,dc:15,description:'The actual declared check.'},...extra});
async function preview(fn){try{await fn();assert.fail('Expected a choice before writing the roll.');}catch(error){assert.equal(error.code,'optional-roll-choice-required',error.stack);return error.optionalRollPreview;}}
const choice=(context,{use=true,timing='after-roll',dice=[10,15]}={})=>({version:1,context:optionalRollSignature(context),timing:use?timing:'declined',usedEffectIds:use?context.optionalBonuses.map(row=>row.effectId):[],dice,extraDice:createRollDiceRecorder(()=>.5)([...context.bonusDice,...(use?context.optionalBonuses:[])])});
const casterToken={id:'caster',linkedCharacterId:'mage',ownerUid:'bonus-owner',visibility:'shared',x:40,y:50,sizeCategory:'medium'};
const targetToken={id:'hero-token',linkedCharacterId:'hero',ownerUid:'bonus-owner',visibility:'shared',x:45,y:50,sizeCategory:'medium'};

async function seed(spellId='guidance'){
 const source={id:'mage',roomCode:ROOM,ownerUid:'bonus-owner',revision:1,level:1,magic:{knownSpellIds:[spellId,'frostbite','mind-sliver']},combat:{currentHp:20,maxHp:20}};
 const definition=getDefaultSpellById(spellId),slot=getCharacterSpellSlotOptions(source,definition)[0];
 const request=createSpellOutcomeRequest({id:'bonus-cast',spell:definition,slot,casterToken,tokens:[targetToken],target:{affectedTokens:[targetToken]},castingContext:{worldTime:100},mapId:'bonus-map'});
 const paid=applyConfirmedSpellCast(source,definition,{...slot,outcomeRequest:request});
 await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,value]of [
  [[],{roomCode:ROOM,dmUid:'bonus-dm',worldTime:100,currentMap:{id:'bonus-map'}}],
  [['players','bonus-owner'],{uid:'bonus-owner',role:'player'}],
  [['characters','mage'],paid],
  [['characters','hero'],{id:'hero',roomCode:ROOM,ownerUid:'bonus-owner',revision:1,level:1,creatureType:'humanoid',abilities:{scores:{wis:14,con:14,int:14,dex:14}},equipment:{items:[]},combat:{currentHp:20,maxHp:20}}],
  [['tokens','caster'],casterToken],[['tokens','hero-token'],targetToken]
 ])await setDoc(doc(db,'rooms',ROOM,...path),value);});
 return request;
}
async function applyBonus(){return applySpellOutcome(deps(client(),{sourceKind:'characters',sourceActorId:'mage',requestId:'bonus-cast',decisions:{'hero-token':{optionalBonusWilling:true,optionalBonusTouch:true}},context:{worldTime:100}}));}
async function currentBonus(db=client()){return normalizeEffectInstance({...await read(['effects','spell-bonus-cast-0-buff'],db),id:'spell-bonus-cast-0-buff'});}
async function seedAndApply(id='guidance'){await seed(id);await applyBonus();return currentBonus();}
async function queueSave({spellId='frostbite',requestId='incoming-save',target=targetToken}={}){
 const db=client(),actor=await read(['characters','mage'],db),spell=getDefaultSpellById(spellId),slot=getCharacterSpellSlotOptions(actor,spell)[0];
 const request=createSpellOutcomeRequest({id:requestId,spell,slot:{...slot,spellSaveDc:15},casterToken,tokens:[target],target:{affectedTokens:[target]},castingContext:{worldTime:100},mapId:'bonus-map'});
 const next=applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:request});
 await environment.withSecurityRulesDisabled(context=>setDoc(doc(context.firestore(),'rooms',ROOM,'characters','mage'),next));
 return deps(db,{sourceKind:'characters',sourceActorId:'mage',requestId,targetId:target.id,options:{bonus:2}});
}

async function applyOtherCondition(spellId){
 const db=client(),spell=getDefaultSpellById(spellId),source={id:'controller',roomCode:ROOM,ownerUid:'bonus-dm',level:5,revision:1,magic:{knownSpellIds:[spellId],slots:{1:3,2:3}},combat:{currentHp:20,maxHp:20}},token={id:'controller-token',linkedCharacterId:'controller',visibility:'shared',x:35,y:50};
 const slot=getCharacterSpellSlotOptions(source,spell).find(row=>row.kind==='normal'&&row.level===spell.level);
 const request=createSpellOutcomeRequest({id:'other-condition',spell,slot:{...slot,spellSaveDc:15},casterToken:token,tokens:[targetToken],target:{affectedTokens:[targetToken]},castingContext:{worldTime:100},mapId:'bonus-map'}),paid=applyConfirmedSpellCast(source,spell,{...slot,outcomeRequest:request});
 await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();await setDoc(doc(db,'rooms',ROOM,'characters','controller'),paid);await setDoc(doc(db,'rooms',ROOM,'tokens',token.id),token);});
 await applySpellOutcome(deps(db,{sourceKind:'characters',sourceActorId:'controller',requestId:request.id,decisions:{'hero-token':{outcome:'failed-save',targetAbilityScore:14,acknowledgeOptionalBonus:true}},context:{worldTime:100}}));
 const all=await getDocs(collection(db,'rooms',ROOM,'effects'));
 return all.docs.map(row=>normalizeEffectInstance({...row.data(),id:row.id})).find(row=>row.spell?.id===spellId&&row.spell.repeatSave);
}

test('casting requires willing touch; applying and consuming Guidance retains the paid cast and native saved content',async()=>{
 await seed();const db=client(),args=deps(db,{sourceKind:'characters',sourceActorId:'mage',requestId:'bonus-cast',context:{worldTime:100}});
 await assert.rejects(applySpellOutcome(args),/willing.*touch/);assert.equal((await read(['characters','mage'],db)).combat.spellOutcomes[0].status,'pending');
 await applyBonus();const effect=await currentBonus(db);assert.equal(effect.type,'buff');assert.deepEqual(effect.modifiers,[]);assert.equal(effect.spell.optionalBonus.kind,'ability-check');
 await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const id of ['mage','hero'])await updateDoc(doc(db,'rooms',ROOM,'characters',id),{'combat.nativeTime':Timestamp.fromMillis(123),'combat.nativePoint':new GeoPoint(20,30),'combat.nativeBytes':Bytes.fromUint8Array(new Uint8Array([1,2,3])),'combat.nativeRef':doc(db,'rooms',ROOM)});});
 const sourceBefore=await read(['characters','mage'],db),heroBefore=await read(['characters','hero'],db),context=await preview(()=>recordOptionalCheck(checkDeps(db)));
 assert.equal((await read(['characters','mage'],db)).combat.concentration.spellId,'guidance');
 const saved=await recordOptionalCheck(checkDeps(db,{optionalChoice:choice(context)}));assert.equal(saved.roll.total,15);assert.equal(saved.roll.outcome,'success');
 assert.equal((await getDoc(doc(db,'rooms',ROOM,'effects',effect.id))).exists(),false);
 const source=await read(['characters','mage'],db),hero=await read(['characters','hero'],db);
 assert.equal(source.combat.concentration,null);assert.equal(hero.combat.effectConditions[effect.id],undefined);assert.equal((await read(['tokens','hero-token'],db)).effectConditions[effect.id],undefined);
 assert.equal(source.combat.spellOutcomes[0].status,'applied');assert.equal(hero.combat.currentHp,20);
 for(const [after,before]of [[source,sourceBefore],[hero,heroBefore]]){for(const key of ['nativeTime','nativePoint','nativeBytes'])assert(after.combat[key].isEqual(before.combat[key]),key);assert(refEqual(after.combat.nativeRef,before.combat.nativeRef));}
 assert.equal((await recordOptionalCheck(checkDeps(db,{optionalChoice:choice(context)}))).alreadyRecorded,true);
 assert.equal((await read([],db)).optionalRollEvents.length,1);
});

test('declining a one-use bonus retains the effect and original concentration',async()=>{
 const effect=await seedAndApply(),db=client(),context=await preview(()=>recordOptionalCheck(checkDeps(db)));
 const saved=await recordOptionalCheck(checkDeps(db,{optionalChoice:choice(context,{use:false})}));assert.equal(saved.roll.total,12);assert.deepEqual(saved.roll.consumedEffectIds,[]);
 assert((await getDoc(doc(db,'rooms',ROOM,'effects',effect.id))).exists());assert.equal((await read(['characters','mage'],db)).combat.concentration.spellId,'guidance');
});

test('two DM clients cannot spend Guidance on two different checks; owners cannot impersonate the DM',async()=>{
 await seedAndApply();const db=client(),context=await preview(()=>recordOptionalCheck(checkDeps(db))),selected=choice(context);
 await assert.rejects(recordOptionalCheck(checkDeps(client('bonus-owner'),{userUid:'bonus-owner',optionalChoice:selected})),/Only the current room DM/);
 const results=await Promise.allSettled([recordOptionalCheck(checkDeps(db,{optionalChoice:selected})),recordOptionalCheck(checkDeps(client(),{commandId:'different-check',optionalChoice:selected}))]);
 assert.equal(results.filter(row=>row.status==='fulfilled').length,1);assert.equal((await read([],db)).optionalRollEvents.length,1);
 assert.equal((await read(['characters','mage'],db)).combat.concentration,null);
});

test('expiry and replaced concentration prevent a bonus without clearing a newer spell',async()=>{
 await seedAndApply();const db=client(),context=await preview(()=>recordOptionalCheck(checkDeps(db)));
 await environment.withSecurityRulesDisabled(context=>updateDoc(doc(context.firestore(),'rooms',ROOM,'characters','mage'),{'combat.concentration':{spellId:'blur',startedAtMillis:999999}}));
 await assert.rejects(recordOptionalCheck(checkDeps(db,{optionalChoice:choice(context)})),/expired|consumed/);
 assert.equal((await read(['characters','mage'],db)).combat.concentration.spellId,'blur');assert.equal((await read([],db)).optionalRollEvents,undefined);
 await environment.clearFirestore();await seedAndApply();await updateDoc(doc(db,'rooms',ROOM),{worldTime:161});await assert.rejects(recordOptionalCheck(checkDeps(db)),/expired|consumed/);
});

test('Resistance can change one actual spell save after preview, joins its DM receipt and is consumed once',async()=>{
 const effect=await seedAndApply('resistance'),args=await queueSave(),context=await preview(()=>recordSavingThrow(args)),selected=choice(context);
 const results=await Promise.all([recordSavingThrow({...args,options:{...args.options,optionalChoice:selected}}),recordSavingThrow({...args,db:client(),options:{...args.options,optionalChoice:selected}})]);
 assert.equal(results.filter(row=>!row.alreadyRolled).length,1);assert.equal(results[0].roll.total,15);assert.equal(results[0].roll.outcome,'saved');assert.deepEqual(results[0].roll.consumedEffectIds,[effect.id]);
 const db=args.db;assert.equal((await read(['characters','mage'],db)).combat.concentration,null);
 await applySpellOutcome(deps(db,{sourceKind:'characters',sourceActorId:'mage',requestId:'incoming-save',decisions:{},context:{worldTime:100}}));
 assert.equal((await read(['characters','hero'],db)).combat.currentHp,20);
 assert.equal((await read([],db)).savingThrowEvents[0].status,'applied');
});

test('a concentration save offers Resistance before settling; consuming it ends only its original caster spell',async()=>{
 await seedAndApply('resistance');const db=client();
 await environment.withSecurityRulesDisabled(context=>updateDoc(doc(context.firestore(),'rooms',ROOM,'characters','hero'),{'combat.concentration':{spellId:'blur',startedAtMillis:2000},'combat.pendingConcentrationChecks':[{id:'damage-check',dc:15,damage:30,createdAtMillis:3000}]}));
 const hero=await read(['characters','hero'],db),expected=concentrationSaveSnapshot(hero.combat),args=deps(db,{sourceKind:'characters',sourceActorId:'hero',targetTokenId:'hero-token',expected,reviewedDamage:true});
 const context=await preview(()=>resolveConcentrationSave(args)),result=await resolveConcentrationSave({...args,optionalChoice:choice(context,{timing:'before-roll'})});
 assert(result.passed);assert.equal((await read(['characters','hero'],db)).combat.concentration.spellId,'blur');assert.equal((await read(['characters','mage'],db)).combat.concentration,null);
 assert.equal((await read([],db)).concentrationSaveReceipts.length,1);
});

test('private or relinked creatures and account changes cannot spend a shared one-use bonus',async()=>{
 await seedAndApply();const db=client(),context=await preview(()=>recordOptionalCheck(checkDeps(db))),selected=choice(context);
 await assert.rejects(recordOptionalCheck(checkDeps(db,{optionalChoice:selected,getCurrentScope:()=>({roomCode:'OTHER',userUid:'bonus-dm'})})),/room or account changed/);
 await environment.withSecurityRulesDisabled(context=>updateDoc(doc(context.firestore(),'rooms',ROOM,'tokens','hero-token'),{linkedCharacterId:'someone-else'}));
 await assert.rejects(recordOptionalCheck(checkDeps(db,{optionalChoice:selected})),/public creature still linked/);
 await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();await updateDoc(doc(db,'rooms',ROOM,'tokens','hero-token'),{linkedCharacterId:'hero'});await updateDoc(doc(db,'rooms',ROOM,'characters','hero'),{visibility:'dm'});});
 await assert.rejects(recordOptionalCheck(checkDeps(db,{optionalChoice:selected})),/public creature still linked/);
 assert.equal((await read(['characters','mage'],db)).combat.concentration.spellId,'guidance');assert.equal((await read([],db)).optionalRollEvents,undefined);
});

test('a character alias can use Resistance while the original and selected token indexes are both cleaned',async()=>{
 await seedAndApply('resistance');const db=client(),original=await read(['tokens','hero-token'],db),alias={...original,id:'hero-alias'};
 await environment.withSecurityRulesDisabled(context=>setDoc(doc(context.firestore(),'rooms',ROOM,'tokens',alias.id),alias));
 const args=await queueSave({target:alias}),context=await preview(()=>recordSavingThrow(args));
 await recordSavingThrow({...args,options:{...args.options,optionalChoice:choice(context)}});
 for(const id of ['hero-token','hero-alias'])assert.equal((await read(['tokens',id],db)).effectConditions['spell-bonus-cast-0-buff'],undefined);
 assert.equal((await read(['characters','hero'],db)).combat.effectConditions['spell-bonus-cast-0-buff'],undefined);
});

test('optional Resistance and an existing Mind Sliver penalty share one save and consume their independent effects',async()=>{
 await seedAndApply('resistance');const db=client();await queueSave({spellId:'mind-sliver',requestId:'mind-save'});
 await applySpellOutcome(deps(db,{sourceKind:'characters',sourceActorId:'mage',requestId:'mind-save',decisions:{'hero-token':{outcome:'failed-save',acknowledgeOptionalBonus:true}},context:{worldTime:100}}));
 const before=await getDocs(collection(db,'rooms',ROOM,'effects'));const penalty=before.docs.find(row=>row.data().timing?.spell?.id==='mind-sliver');assert(penalty);
 const args=await queueSave(),context=await preview(()=>recordSavingThrow(args));assert.equal(context.bonusDice.length,1);
 const saved=await recordSavingThrow({...args,options:{...args.options,optionalChoice:choice(context)}});assert.equal(saved.roll.total,12);assert.equal(saved.roll.extraDice.length,2);
 assert.deepEqual(new Set(saved.roll.consumedEffectIds),new Set([penalty.id,'spell-bonus-cast-0-buff']));
 assert.equal((await getDoc(doc(db,'rooms',ROOM,'effects',penalty.id))).exists(),false);assert.equal((await read(['characters','mage'],db)).combat.concentration,null);
});

test('an external ability check records only its optional d4, the supplied base total and a retained decision',async()=>{
 await seedAndApply();const db=client(),args=checkDeps(db,{check:{kind:'ability-check',ability:'wis',bonus:0,dc:15,description:'Already-rolled Insight check.',externalTotal:12,externalContextAcknowledged:true},random:()=>{throw Error('Do not invent another base roll.');}});
 const context=await preview(()=>recordOptionalCheck(args)),saved=await recordOptionalCheck({...args,optionalChoice:choice(context,{dice:[]})});
 assert.equal(saved.roll.externalTotal,12);assert.equal(saved.roll.total,15);assert.deepEqual(saved.roll.dice,[]);assert.equal(saved.roll.extraDice.length,1);
 assert.equal((await read(['characters','mage'],db)).combat.concentration,null);assert.equal((await read([],db)).optionalRollEvents[0].description,'Already-rolled Insight check.');
});

test('a real Hold Person repeat save uses Resistance and removes both effect indexes without overwriting the condition transaction',async()=>{
 await seedAndApply('resistance');const db=client(),record=await applyOtherCondition('hold-person');assert(record);
 const opportunity=conditionRepeatOpportunity(record,{worldTime:100}),args=deps(db,{targetActorKey:'characters:hero',targetTokenId:'hero-token',effectId:record.id,opportunityId:opportunity.id,reviewedOpportunity:true});
 const context=await preview(()=>resolveConditionRepeatSave(args)),saved=await resolveConditionRepeatSave({...args,optionalChoice:choice(context)});
 assert(saved.passed);assert.equal((await getDoc(doc(db,'rooms',ROOM,'effects',record.id))).exists(),false);
 assert.equal((await getDoc(doc(db,'rooms',ROOM,'effects','spell-bonus-cast-0-buff'))).exists(),false);
 const hero=await read(['characters','hero'],db);assert.equal(hero.combat.effectConditions[record.id],undefined);assert.equal(hero.combat.effectConditions['spell-bonus-cast-0-buff'],undefined);
 assert.equal((await read(['characters','mage'],db)).combat.concentration,null);
 assert.equal((await read([],db)).conditionRepeatSaveReceipts[0].roll.optionalBonus.timing,'after-roll');
});

test('a real damage-triggered Hideous Laughter save keeps advantage and consumes Resistance in the same condition update',async()=>{
 await seedAndApply('resistance');const db=client(),record=await applyOtherCondition('hideous-laughter');assert(record);
 await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();await updateDoc(doc(db,'rooms',ROOM,'characters','hero'),{'combat.nativeRef':doc(db,'rooms',ROOM),'combat.nativeTime':Timestamp.fromMillis(123)});});
 const nativeBefore=await read(['characters','hero'],db);
 const incoming=await queueSave();await applySpellOutcome(deps(db,{sourceKind:'characters',sourceActorId:'mage',requestId:'incoming-save',decisions:{'hero-token':{outcome:'failed-save',acknowledgeOptionalBonus:true}},context:{worldTime:100}}));
 const hero=await read(['characters','hero'],db),event=pendingConditionDamageEvents(hero.combat)[0];assert(event);
 await resolveConditionDamageEvent(deps(db,{sourceKind:'characters',sourceActorId:'hero',eventId:event.id,approveRecordedDamage:true,expectedEvent:event}));
 const updated=normalizeEffectInstance({...await read(['effects',record.id],db),id:record.id}),pending=updated.spell.pendingDamageSaves[0];assert(pending);
 const args=deps(db,{targetActorKey:'characters:hero',targetTokenId:'hero-token',effectId:record.id,damageEventId:pending.id}),context=await preview(()=>resolveConditionDamageSave(args));assert.equal(context.mode,'advantage');
 const saved=await resolveConditionDamageSave({...args,optionalChoice:choice(context,{dice:[10,5]})});assert(saved.passed);assert.equal(saved.roll.total,15);assert.equal(saved.roll.mode,'advantage');
 assert.equal((await getDoc(doc(db,'rooms',ROOM,'effects',record.id))).exists(),false);assert.equal((await getDoc(doc(db,'rooms',ROOM,'effects','spell-bonus-cast-0-buff'))).exists(),false);
 assert.equal((await read(['characters','hero'],db)).combat.effectConditions['spell-bonus-cast-0-buff'],undefined);
 const nativeAfter=await read(['characters','hero'],db);assert(refEqual(nativeBefore.combat.nativeRef,nativeAfter.combat.nativeRef));assert(nativeBefore.combat.nativeTime.isEqual(nativeAfter.combat.nativeTime));
 assert.equal((await read(['characters','mage'],db)).combat.concentration,null);
});

test('Resistance death-save receipt consumes once, survives reload and leaves HP/counters for the DM',async()=>{
 const effect=await seedAndApply('resistance'),db=client(),check={kind:'saving-throw',ability:'death',bonus:0,dc:null,description:'Death save using the actual external d20.',externalTotal:9,externalContextAcknowledged:true,deathRulesAcknowledged:true};
 const args=checkDeps(db,{check});await assert.rejects(recordOptionalCheck(args),/zero-HP/);
 await environment.withSecurityRulesDisabled(context=>updateDoc(doc(context.firestore(),'rooms',ROOM,'characters','hero'),{'combat.currentHp':0,'combat.deathSaves':{successes:0,failures:1}}));
 await assert.rejects(recordOptionalCheck({...args,check:{...check,deathRulesAcknowledged:false}}),/Death saves/);
 const context=await preview(()=>recordOptionalCheck(args)),selected=choice(context,{dice:[]});
 await assert.rejects(recordOptionalCheck({...args,userUid:'bonus-owner',db:client('bonus-owner'),optionalChoice:selected}),/Only the current room DM/);
 const results=await Promise.allSettled([recordOptionalCheck({...args,optionalChoice:selected}),recordOptionalCheck({...args,db:client(),commandId:'other-death-save',optionalChoice:selected})]);
 assert.equal(results.filter(row=>row.status==='fulfilled').length,1);const saved=results.find(row=>row.status==='fulfilled').value;
 assert.equal(saved.roll.total,12);assert.equal(saved.roll.outcome,'unresolved');assert.equal(saved.roll.ability,'death');assert.equal(saved.roll.externalVersion,3);
 const hero=await read(['characters','hero']);assert.equal(hero.combat.currentHp,0);assert.deepEqual(hero.combat.deathSaves,{successes:0,failures:1});assert.equal((await read(['characters','mage'])).combat.concentration,null);assert.equal((await getDoc(doc(db,'rooms',ROOM,'effects',effect.id))).exists(),false);
 const receipt=(await read([])).optionalRollEvents[0];assert.equal(receipt.roll.total,12);assert.equal(receipt.roll.deathRulesAcknowledged,true);
 const replay=await recordOptionalCheck({...args,commandId:receipt.id,optionalChoice:selected});assert.equal(replay.alreadyRecorded,true);assert.equal((await read([])).optionalRollEvents.length,1);
});
