import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {summarizeHealingBlock} from '../effects/healingRules.js';
import {advanceSpellTurns,prepareSpellTurnTransition} from '../combat/spellTurnClock.js';
import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,deleteDoc,runTransaction,serverTimestamp,Timestamp} from 'firebase/firestore';
import {grantSpellMaximumHp} from '../spells/spellMaximumHp.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {preparePeriodicHealingCastingGuard} from '../spells/periodicHealingCapture.js';
import {periodicHealingOpportunity} from '../spells/periodicHealing.js';
import {resolvePeriodicHealing,periodicHealingIdentity,periodicHealingEventIdentity,periodicHealingLifeFacts} from '../spells/periodicHealingPersistence.js';
import {recordSpellFollowUp} from '../spells/spellFollowUpPersistence.js';
const ROOM='PERIODIC-HEALING',profile={version:1,amount:1,intervalSeconds:6,trigger:'target-start',stacking:'same-spell-highest'};
const followUps={version:2,tasks:[{id:'limb-recovery',label:'Limb recovery',instructions:'Restore missing members after two minutes; held parts may reattach now.',prompts:['Review severed members and any part held to its stump.'],scope:'cast-targets',delaySeconds:120,earlyResolution:true}]};
const spell=()=>({...structuredClone(getDefaultSpellById('regenerate')),known:true,behavior:{version:1,presets:['healing'],params:{maxTargets:1,periodicHealing:profile,followUps}}});
let environment;
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);environment=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>{await environment?.cleanup();});beforeEach(async()=>environment.clearFirestore());
const client=(uid='healing-dm')=>environment.authenticatedContext(uid).firestore();
const read=async(path=[],db=client())=>(await getDoc(doc(db,'rooms',ROOM,...path))).data();
const patch=async(path,value)=>{const actor=['characters','monsters'].includes(path[0])?await read(path):null;return updateDoc(doc(client(),'rooms',ROOM,...path),{...value,...(actor?{revision:actor.revision+1}:{})});};
const casting={sourceKind:'characters',sourceActorId:'source',requestId:'regeneration'};

test('two physical copies of the same monster receive independent recurring ticks',async()=>{
 await seed({monster:true});await apply();
 const room=await read(),first=room.spellHealingSchedules[0],second={...first,id:'second-healing',castId:'second-cast',targetTokenId:'alias',createdAtMillis:first.createdAtMillis+1};
 await patch(['tokens','patient-token'],{currentHp:10,hp:{current:10,maximum:60}});await patch(['tokens','alias'],{currentHp:20,hp:{current:20,maximum:60}});
 await patch([],{worldTime:106,spellHealingSchedules:[first,second]});
 const results=await Promise.all([resolvePeriodicHealing({...deps(),scheduleId:first.id,expectedSchedule:periodicHealingIdentity(first),aliasTokenIds:['alias']}),resolvePeriodicHealing({...deps(),scheduleId:second.id,expectedSchedule:periodicHealingIdentity(second),aliasTokenIds:['patient-token']})]);
 assert.deepEqual(results.map(row=>row.receipt.healing),[1,1]);assert.equal((await read(['tokens','patient-token'])).currentHp,11);assert.equal((await read(['tokens','alias'])).currentHp,21);
 assert.equal((await read()).spellHealingHistory.length,2);assert.ok((await read()).spellHealingHistory.every(row=>row.suppressedScheduleIds.length===0));
});

test('a recurring monster tick restores its expired maximum and leaves another copy’s HP untouched',async()=>{
 await seed({monster:true,hp:100,maxHp:100});await apply();
 await environment.withSecurityRulesDisabled(async context=>{
  const db=context.firestore(),ref=doc(db,'rooms',ROOM,'tokens','patient-token'),token=(await getDoc(ref)).data();
  grantSpellMaximumHp(token,{id:'harm-effect',castId:'harm-cast',spellId:'harm',sourceActorKey:'characters:source',kind:'reduction',amount:56,startsAtWorldTime:100,expiresAtWorldTime:106,removalTags:['disease-removal']},{ownerKey:'tokens:patient-token',bodyKey:'monsters:patient',worldTime:100});
  token.hp={current:token.currentHp,maximum:token.maxHp};await setDoc(ref,token);
  await updateDoc(doc(db,'rooms',ROOM,'monsters','patient'),{'spellcasting.legacySavedAt':Timestamp.fromMillis(123000)});
 });
 await patch(['tokens','alias'],{currentHp:10,hp:{current:10,maximum:100}});await patch([],{worldTime:106});
 const result=await tick(),token=await read(['tokens','patient-token']);
 assert.equal(result.receipt.healing,1);assert.equal(token.currentHp,45);assert.equal(token.maxHp,100);assert.equal(token.hp.maximum,100);assert.equal(token.spellMaximumHp.entries.length,0);
 assert.equal((await read(['tokens','alias'])).currentHp,10);assert.equal((await read(['monsters','patient'])).spellcasting.legacySavedAt.toMillis(),123000);
});

test('a recurring monster tick persists maximum expiry when no healing fits',async()=>{
 await seed({monster:true,hp:100,maxHp:100});await apply();
 await environment.withSecurityRulesDisabled(async context=>{
  const db=context.firestore(),ref=doc(db,'rooms',ROOM,'tokens','patient-token'),token=(await getDoc(ref)).data();
  grantSpellMaximumHp(token,{id:'aid-effect',castId:'aid-cast',spellId:'aid',sourceActorKey:'characters:source',kind:'increase',amount:10,startsAtWorldTime:100,expiresAtWorldTime:106,removalTags:['spell-ending']},{ownerKey:'tokens:patient-token',bodyKey:'monsters:patient',worldTime:100});
  token.currentHp=105;token.hp={current:105,maximum:110};await setDoc(ref,token);
 });
 await patch([],{worldTime:106});const result=await tick(),token=await read(['tokens','patient-token']);
 assert.equal(result.receipt.healing,0);assert.equal(result.receipt.maximumHpChanged,true);assert.equal(token.currentHp,100);assert.equal(token.maxHp,100);assert.equal(token.spellMaximumHp.history[0].reason,'expired');
});
function deps(db=client(),userUid='healing-dm'){return {db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid,...casting};}
async function seed({hp=5,maxHp=60,monster=false,combat=false,queued=true}={}){
 const key=(monster?'monsters:':'characters:')+'patient',caster={id:'caster',ownerUid:'healing-owner',visibility:'shared',linkedCharacterId:'source',sceneId:'',floorId:''},target={id:'patient-token',name:'Patient',visibility:'shared',...(monster?{linkedMonsterId:'patient'}:{linkedCharacterId:'patient'}),currentHp:hp,maxHp},room={roomCode:ROOM,dmUid:'healing-dm',worldTime:100,initiativeState:{combatActive:combat},spellTurns:{schemaVersion:1,combatSerial:3,revision:1,activeKey:'characters:source',tokens:{[key]:{starts:0,ends:0}}}};
 if(monster&&combat){room.initiativeState={combatActive:true,currentCombatantId:'caster',turnCounter:0,initiativeOrder:['caster','patient-token','alias'].map(tokenId=>({tokenId}))};room.spellTurns=advanceSpellTurns(undefined,{combatActive:false},room.initiativeState,{toToken:caster,participants:{caster:'characters:source','patient-token':key,alias:key}});}
  const request=createSpellOutcomeRequest({id:'regeneration',spell:spell(),slot:{kind:'normal',level:7,spellcastingModifier:4},casterToken:caster,tokens:[target],target:{affectedTokens:[target]},castingContext:{worldTime:100,initiative:room.initiativeState,spellTurns:room.spellTurns},random:()=>0});
 await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,value]of [[[],room],[['players','healing-owner'],{uid:'healing-owner',role:'player'}],[['characters','source'],{roomCode:ROOM,ownerUid:'healing-owner',revision:1,magic:{knownSpellIds:['regenerate'],slots:{7:2}},combat:{currentHp:40,maxHp:40,spellOutcomes:queued?[request]:[]}}],[[monster?'monsters':'characters','patient'],{roomCode:ROOM,revision:1,visibility:'shared',creatureType:'humanoid',...(monster?{ownerUid:'healing-dm',spellcasting:{}}:{ownerUid:'other-owner',combat:{currentHp:hp,maxHp}})}],[['tokens','caster'],caster],[['tokens','patient-token'],target],[['tokens','alias'],{...target,id:'alias'}]])await setDoc(doc(db,'rooms',ROOM,...path),value);});
 return request;
}
const apply=async extra=>applySpellOutcome({...deps(),context:{worldTime:100},decisions:{'patient-token':{}},...extra});
async function tick(extra={}){const room=await read(),row=room.spellHealingSchedules[0];return resolvePeriodicHealing({...deps(),scheduleId:row.id,expectedSchedule:periodicHealingIdentity(row),aliasTokenIds:['alias'],...extra});}
async function review(extra={}){const room=await read(),row=room.spellHealingSchedules[0],event=periodicHealingOpportunity(row,room);return tick({mode:'resolve',reason:'Checked current life, restrictions, overlapping sources and the eligible missed interval.',reviewedRules:true,reviewedTicks:event.ticks,expectedEvent:periodicHealingEventIdentity(row,event),...extra});}
test('real owner payment refreshes completion time and target counters while preserving one slot payment',async()=>{
 const request=await seed({queued:false,combat:true});await patch([],{worldTime:160,'spellTurns.revision':2,'spellTurns.tokens.characters:patient.starts':1});const db=client('healing-owner');await runTransaction(db,async tx=>{const ref=doc(db,'rooms',ROOM,'characters','source'),actor=(await tx.get(ref)).data(),room=(await tx.get(doc(db,'rooms',ROOM))).data(),token={...(await tx.get(doc(db,'rooms',ROOM,'tokens','caster'))).data(),id:'caster'},next=applyConfirmedSpellCast(actor,spell(),{kind:'normal',level:7,outcomeRequest:request});await preparePeriodicHealingCastingGuard(tx,{db,doc,roomCode:ROOM,before:actor,after:next,sourceActorId:'source',token,room});tx.update(ref,{magic:next.magic,combat:next.combat,revision:actor.revision+1});});const source=await read(['characters','source']),r=source.combat.spellOutcomes[0];assert.equal(source.magic.slotUsage.normal[7],1);assert.equal(r.periodicHealing.startedAtWorldTime,160);assert.equal(r.periodicHealing.targets[0].turn.starts,1);assert.equal(r.followUps.capturedAtWorldTime,160);
});
test('initial HP, completion and schedule commit once under two independent DM clients',async()=>{
 await seed();const results=await Promise.allSettled([apply({db:client()}),apply({db:client()})]);assert.equal(results.filter(r=>r.status==='fulfilled'&&!r.value.alreadyApplied).length,1);for(const r of results)if(r.status==='rejected')assert.match(r.reason.message,/ABORTED|contention|PERMISSION_DENIED/i);assert.equal((await read(['characters','patient'])).combat.currentHp,24);assert.equal((await read()).spellHealingSchedules.length,1);assert.equal((await read(['characters','source'])).combat.spellOutcomes[0].status,'applied');
});
test('competing turn-independent ticks and a replay heal once and synchronize public aliases',async()=>{
 await seed();await apply();await patch([],{worldTime:106});const results=await Promise.allSettled([tick({commandId:'tick-one'}),tick({commandId:'tick-two'})]);assert.equal(results.filter(r=>r.status==='fulfilled'&&r.value.receipt?.healing===1).length,1);assert.equal((await read(['characters','patient'])).combat.currentHp,25);assert.equal((await read(['tokens','alias'])).currentHp,25);assert.equal((await read()).spellHealingHistory.length,1);assert.equal((await tick()).alreadyResolved,true);
});
test('a full-HP target still activates the effect, and later ticks cap at its real maximum',async()=>{
 await seed({hp:60});await apply();assert.equal((await read()).spellHealingSchedules.length,1);await patch([],{worldTime:106});assert.equal((await tick()).receipt.healing,0);await patch(['characters','patient'],{'combat.currentHp':59});await patch(['tokens','patient-token'],{currentHp:59});await patch([],{worldTime:112});assert.equal((await tick()).receipt.healing,1);assert.equal((await read(['characters','patient'])).combat.currentHp,60);
});
test('fresh healing restrictions block their interval and expiration permits the next tick',async()=>{
 await seed();await apply();await patch(['characters','patient'],{'combat.spellHealingBlocks':{touch:{id:'touch',name:'Chill Touch',duration:{mode:'world-time',expiresAtWorldTime:112},modifiers:[{kind:'healing-restriction',mode:'restricted'}]}}});await patch([],{worldTime:106});assert.equal((await tick()).receipt.status,'blocked');assert.equal((await read(['characters','patient'])).combat.currentHp,24);await patch([],{worldTime:112});assert.equal((await tick()).receipt.healing,1);assert.equal((await read(['characters','patient'])).combat.currentHp,25);
});
test('actual target-start counters heal once even with a renamed or replacement token alias',async()=>{
 await seed({combat:true});await apply();await patch([],{worldTime:106,'spellTurns.activeKey':'characters:patient','spellTurns.revision':2,'spellTurns.tokens.characters:patient.starts':1});assert.equal((await tick()).receipt.healing,1);assert.equal((await tick()).alreadyResolved,true);await patch([],{worldTime:112,'spellTurns.revision':3,'spellTurns.tokens.characters:patient.starts':2});assert.equal((await tick()).receipt.healing,1);assert.equal((await read(['characters','patient'])).combat.currentHp,26);
});
test('missed intervals require a bounded fresh approval and record actual recovery',async()=>{
 await seed();await apply();await patch([],{worldTime:124});assert.equal((await tick()).needsReview,true);await assert.rejects(review({reviewedTicks:5}),/how many/);const room=await read(),row=room.spellHealingSchedules[0],oldEvent=periodicHealingEventIdentity(row,periodicHealingOpportunity(row,room));await patch([],{worldTime:130});await assert.rejects(review({expectedEvent:oldEvent,reviewedTicks:2}),/interval changed/);const result=await review({reviewedTicks:2});assert.equal(result.receipt.confirmedTicks,2);assert.equal(result.receipt.healing,2);assert.equal((await read(['characters','patient'])).combat.currentHp,26);
});
test('same-spell copies suppress the duplicate tick and advance both cursors atomically',async()=>{
 await seed();await apply();const room=await read(),older=room.spellHealingSchedules[0],newer={...structuredClone(older),id:'healing-newer',castId:'newer',createdAtMillis:older.createdAtMillis+1};await patch([],{worldTime:106,spellHealingSchedules:[older,newer]});assert.equal((await tick()).suppressed,true);const result=await resolvePeriodicHealing({...deps(),scheduleId:newer.id,expectedSchedule:periodicHealingIdentity(newer),aliasTokenIds:['alias']});assert.equal(result.receipt.healing,1);assert.deepEqual(result.receipt.suppressedScheduleIds,[older.id]);assert((await read()).spellHealingSchedules.every(row=>row.cursor.lastPulseWorldTime===106));
});
test('players cannot apply healing, impersonate a DM or write recurring schedules and history',async()=>{
 await seed();await apply();await patch([],{worldTime:106});const db=client('healing-owner');await assert.rejects(tick({db,userUid:'healing-owner'}),/Only the current room DM/);await assert.rejects(tick({db,userUid:'healing-dm'}),/permission|PERMISSION_DENIED/i);await assertFails(updateDoc(doc(db,'rooms',ROOM),{spellHealingHistory:[],spellHealingSchedules:[]}));assert.equal((await read(['characters','patient'])).combat.currentHp,24);
});
test('a private or relinked target aborts without HP or cursor writes; repair accepts only the same public creature',async()=>{
 await seed();await apply();await patch([],{worldTime:106});await patch(['tokens','patient-token'],{linkedCharacterId:'other'});await assert.rejects(tick(),/relinked/);assert.equal((await read()).spellHealingHistory,undefined);await tick({mode:'rebind',newTargetTokenId:'alias',reason:'The public alias is the current creature token.'});assert.equal((await read()).spellHealingSchedules[0].targetTokenId,'alias');assert.equal((await tick()).receipt.healing,1);assert.equal((await read(['tokens','patient-token'])).currentHp,24);
});
test('known death never receives initial or recurring healing and a zero-HP monster needs fresh life facts',async()=>{
 await seed({hp:0});await patch(['characters','patient'],{'combat.deathSaves':{successes:0,failures:3}});await apply();assert.equal((await read()).spellHealingSchedules,undefined);assert.equal((await read(['characters','patient'])).combat.currentHp,0);
 await environment.clearFirestore();await seed({monster:true});await apply();await patch(['tokens','patient-token'],{currentHp:0});await patch([],{worldTime:106});assert.equal((await tick()).needsReview,true);const actor=await read(['monsters','patient']),token=await read(['tokens','patient-token']),expectedLifeFacts=periodicHealingLifeFacts(actor,token);await patch(['monsters','patient'],{revision:2});await assert.rejects(review({targetLiving:'living',expectedLifeFacts}),/zero-HP state changed/);assert.equal((await review({targetLiving:'living',expectedLifeFacts:periodicHealingLifeFacts(await read(['monsters','patient']),token)})).receipt.healing,1);
});
test('a transformed target heals its current form and waits for a depleted form to revert',async()=>{
 await seed();await apply();const form={id:'wolf',originalActorKind:'characters',originalActorId:'patient'};await environment.withSecurityRulesDisabled(async context=>{const db=context.firestore();await setDoc(doc(db,'rooms',ROOM,'monsters','wolf'),{roomCode:ROOM,revision:1,spellcasting:{}});await updateDoc(doc(db,'rooms',ROOM,'characters','patient'),{'combat.activeSpellForm':form});await setDoc(doc(db,'rooms',ROOM,'tokens','patient-token'),{id:'patient-token',visibility:'shared',linkedMonsterId:'wolf',spellForm:form,currentHp:3,maxHp:11});});await patch([],{worldTime:106});assert.equal((await tick()).receipt.healing,1);assert.equal((await read(['tokens','patient-token'])).currentHp,4);assert.equal((await read(['characters','patient'])).combat.currentHp,24);await patch(['tokens','patient-token'],{currentHp:0});await patch([],{worldTime:112});assert.equal((await tick()).needsReview,true);assert.equal((await read(['tokens','patient-token'])).currentHp,0);
});
test('timed target follow-ups use the room deadline, retain scope and never change HP or resources',async()=>{
 const request=await seed();await apply();const args={...deps(),expectedFollowUps:request.followUps,taskId:'limb-recovery',commandId:'limb-decision',outcome:'resolved',summary:'The missing hand has regrown.',reviewedRules:true,method:'scheduled',worldTime:99999};await assert.rejects(recordSpellFollowUp(args),/scheduled time/);await patch([],{worldTime:220});const before=await read(['characters','patient']);await recordSpellFollowUp(args);assert.deepEqual(await read(['characters','patient']),before);assert.equal((await read(['characters','source'])).combat.spellOutcomes[0].followUpDecisions['limb-recovery'].worldTime,220);assert.equal((await recordSpellFollowUp(args)).changed,false);
});
test('expired recovery requires a DM decision then frees its schedule slot while retaining history',async()=>{
 await seed();await apply();await patch([],{worldTime:3700});assert.equal((await tick()).needsReview,true);const result=await review({reviewedTicks:0});assert.equal(result.receipt.healing,0);assert.equal((await read()).spellHealingSchedules.length,0);assert.equal((await read()).spellHealingHistory.length,1);
});
test('an owner cannot pay for recurring healing through a stale base-body alias after transformation',async()=>{
 const request=await seed({queued:false});await environment.withSecurityRulesDisabled(async context=>{await updateDoc(doc(context.firestore(),'rooms',ROOM,'characters','patient'),{'combat.activeSpellForm':{id:'wolf',originalActorKind:'characters',originalActorId:'patient'}});});const db=client('healing-owner');await assert.rejects(runTransaction(db,async tx=>{const ref=doc(db,'rooms',ROOM,'characters','source'),actor=(await tx.get(ref)).data(),room=(await tx.get(doc(db,'rooms',ROOM))).data(),token={...(await tx.get(doc(db,'rooms',ROOM,'tokens','caster'))).data(),id:'caster'},next=applyConfirmedSpellCast(actor,spell(),{kind:'normal',level:7,outcomeRequest:request});await preparePeriodicHealingCastingGuard(tx,{db,doc,roomCode:ROOM,before:actor,after:next,sourceActorId:'source',token,room});tx.update(ref,{magic:next.magic,combat:next.combat,revision:actor.revision+1});}),/changed body/);const source=await read(['characters','source']);assert.equal(source.magic.slotUsage,undefined);assert.deepEqual(source.combat.spellOutcomes,[]);
});

async function advanceMonsterTurn(tokenId){
 const db=client();return runTransaction(db,async tx=>{const ref=doc(db,'rooms',ROOM),old=(await tx.get(ref)).data(),previous=old.initiativeState,next={...previous,currentCombatantId:tokenId,turnCounter:previous.turnCounter+1},clock=await prepareSpellTurnTransition(tx,{db,doc,roomCode:ROOM,clock:old.spellTurns,previous,next});tx.update(ref,{initiativeState:next,spellTurns:clock});return clock;});
}

test('actual public monster turns heal only the corresponding physical target across two independent DM clients',async()=>{
 await seed({monster:true,combat:true});await apply();
 const old=await read(),source=await read(['characters','source']),caster=await read(['tokens','caster']),alias=await read(['tokens','alias']);
 const second=createSpellOutcomeRequest({id:'second-regeneration',spell:spell(),slot:{kind:'normal',level:7,spellcastingModifier:4},casterToken:caster,tokens:[alias],target:{affectedTokens:[alias]},castingContext:{worldTime:old.worldTime,initiative:old.initiativeState,spellTurns:old.spellTurns},random:()=>0});
 await patch(['characters','source'],{'combat.spellOutcomes':[...source.combat.spellOutcomes,second]});
 await apply({requestId:second.id,decisions:{alias:{}}});
 await patch(['tokens','patient-token'],{currentHp:10,hp:{current:10,maximum:60}});await patch(['tokens','alias'],{currentHp:20,hp:{current:20,maximum:60}});
 const firstRows=(await read()).spellHealingSchedules;assert(firstRows.every(row=>row.version===2));
 const resolve=row=>resolvePeriodicHealing({...deps(client()),scheduleId:row.id,expectedSchedule:periodicHealingIdentity(row)});
 await advanceMonsterTurn('patient-token');await Promise.all(firstRows.map(resolve));
 assert.equal((await read(['tokens','patient-token'])).currentHp,11);assert.equal((await read(['tokens','alias'])).currentHp,20);assert.equal((await read()).spellHealingHistory.length,1);
 await Promise.all(firstRows.map(resolve));assert.equal((await read()).spellHealingHistory.length,1);
 const clock=await advanceMonsterTurn('alias');await Promise.all(firstRows.map(resolve));
 assert.equal((await read(['tokens','patient-token'])).currentHp,11);assert.equal((await read(['tokens','alias'])).currentHp,21);assert.equal((await read()).spellHealingHistory.length,2);
 assert.equal(clock.tokens['monsters:patient'].starts,2);assert.equal(clock.physicalTurns.tokens['token:patient-token'].starts,1);assert.equal(clock.physicalTurns.tokens['token:alias'].starts,1);
 await assertFails(updateDoc(doc(client('healing-owner'),'rooms',ROOM),{spellTurns:clock}));
});

test('an older client removing physical counters pauses healing without reusing aggregate turns',async()=>{
 await seed({monster:true,combat:true});await apply();await advanceMonsterTurn('patient-token');await tick();
 const before=await read(),hp=(await read(['tokens','patient-token'])).currentHp,legacy={...before.spellTurns};delete legacy.physicalTurns;
 await patch([],{spellTurns:legacy});let result=await tick();assert.equal(result.needsReview,true);assert.equal(result.opportunity.reason,'unknown-target-turn');
 await advanceMonsterTurn('alias');result=await tick();assert.equal(result.needsReview,true);assert.equal(result.opportunity.reason,'physical-turn-history-restarted');
 assert.equal((await read(['tokens','patient-token'])).currentHp,hp);assert.equal((await read()).spellHealingHistory.length,1);
});

test('a DM cannot redirect recurring healing to another physical copy of a monster library entry',async()=>{
 await seed({monster:true});await apply();const before=await read();
 await assert.rejects(tick({mode:'rebind',newTargetTokenId:'alias',reason:'Same monster library entry.'}),/separate creatures/);
 assert.deepEqual((await read()).spellHealingSchedules,before.spellHealingSchedules);assert.equal((await read()).spellHealingHistory,undefined);
 assert.equal((await read(['tokens','alias'])).currentHp,5);
});

test('real owner payment captures a fresh physical turn and activation cannot grant that turn twice',async()=>{
 const request=await seed({queued:false,monster:true,combat:true});await advanceMonsterTurn('patient-token');
 const db=client('healing-owner');await runTransaction(db,async tx=>{
  const ref=doc(db,'rooms',ROOM,'characters','source'),actor=(await tx.get(ref)).data(),room=(await tx.get(doc(db,'rooms',ROOM))).data(),token={...(await tx.get(doc(db,'rooms',ROOM,'tokens','caster'))).data(),id:'caster'},next=applyConfirmedSpellCast(actor,spell(),{kind:'normal',level:7,outcomeRequest:request});
  await preparePeriodicHealingCastingGuard(tx,{db,doc,roomCode:ROOM,before:actor,after:next,sourceActorId:'source',token,room});tx.update(ref,{magic:next.magic,combat:next.combat,revision:actor.revision+1});
 });
 const source=await read(['characters','source']),saved=source.combat.spellOutcomes[0];assert.equal(source.magic.slotUsage.normal[7],1);assert.equal(saved.periodicHealing.version,2);assert.equal(saved.periodicHealing.targets[0].turn.starts,1);assert(saved.capabilities.includes('periodic-healing-v2'));
 await apply();const hp=(await read(['tokens','patient-token'])).currentHp;const result=await tick();assert.equal(result.waiting,true);assert.equal((await read(['tokens','patient-token'])).currentHp,hp);assert.equal((await read()).spellHealingHistory,undefined);
});

async function addOtherMonsterHealingBlock({legacy=false,withoutIndexes=false,missing=false}={}){
 const record=normalizeEffectInstance({id:'other-copy-block',definitionId:'spell-rider',name:'Other creature healing prevention',type:'debuff',roomCode:ROOM,sourceId:'caster',targetTokenId:'alias',createdByUid:'healing-dm',createdAtMillis:1,updatedAtMillis:1,duration:{mode:'world-time',expiresAtWorldTime:112},modifiers:[{kind:'healing-restriction',mode:'restricted'}],spell:{id:'chill-touch',castId:'other-copy-block-cast',sourceActorKey:'characters:source',targetActorKey:'monsters:patient'}}),saved=serializeEffectInstance(record),summary=summarizeHealingBlock(record);
 if(legacy)delete summary.targetTokenId;
 await setDoc(doc(client(),'rooms',ROOM,'effects',record.id),saved);
 const actor=await read(['monsters','patient']);await patch(['monsters','patient'],{spellcasting:{...actor.spellcasting,effectConditions:withoutIndexes?{}:{[record.id]:'spell-rider'},spellHealingBlocks:{[record.id]:summary}}});
 for(const id of ['patient-token','alias']){const value=await read(['tokens',id]);delete value.id;value.effectConditions=withoutIndexes?{}:{[record.id]:'spell-rider'};await setDoc(doc(client(),'rooms',ROOM,'tokens',id),value);}
 if(missing)await deleteDoc(doc(client(),'rooms',ROOM,'effects',record.id));return {record,saved};
}

for(const mode of ['new','legacy','legacy-without-indexes'])test('periodic healing scope '+mode+' keeps another copy’s block out of a tick',async()=>{
 await seed({monster:true});await apply();await addOtherMonsterHealingBlock({legacy:mode!=='new',withoutIndexes:mode==='legacy-without-indexes'});await patch([],{worldTime:106});
 const aliasHp=(await read(['tokens','alias'])).currentHp,result=await tick();assert.equal(result.receipt.healing,1);assert.equal((await read(['tokens','patient-token'])).currentHp,25);assert.equal((await read(['tokens','alias'])).currentHp,aliasHp);assert.equal((await read(['tokens','patient-token'])).id,undefined);assert.equal((await read()).spellHealingHistory.length,1);assert.equal((await tick()).alreadyResolved,true);
});

test('periodic healing scope unknown legacy sources keep the cursor pending until verified repair',async()=>{
 await seed({monster:true});await apply();const {record,saved}=await addOtherMonsterHealingBlock({legacy:true,withoutIndexes:true,missing:true}),before=await read();await patch([],{worldTime:106});
 const pending=await tick();assert.equal(pending.needsReview,true);assert.match(pending.reason,/healing restriction.*review/);assert.equal((await read(['tokens','patient-token'])).currentHp,24);assert.deepEqual((await read()).spellHealingSchedules,before.spellHealingSchedules);assert.equal((await read()).spellHealingHistory,undefined);
 await setDoc(doc(client(),'rooms',ROOM,'effects',record.id),saved);const result=await tick();assert.equal(result.receipt.healing,1);assert.equal((await read(['tokens','patient-token'])).currentHp,25);assert.equal((await read()).spellHealingHistory.length,1);assert.equal((await tick()).alreadyResolved,true);
});
