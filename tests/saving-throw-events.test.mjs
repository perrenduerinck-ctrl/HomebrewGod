import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {recordSavingThrow} from '../combat/savingThrowPersistence.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {savingThrowRequestFingerprint,captureSavingThrowEvent,assertSavingThrowEvent,assertRequestSavingThrowEvents,settleSavingThrowEvents,savingThrowEventRows} from '../combat/savingThrowEvents.js';
import {savingThrowConsumedEffectIds} from '../combat/savingThrowConsumption.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {getSavingThrowContext,resolveSavingThrow,createExternalSavingThrow,validSavedSavingThrows} from '../combat/savingThrows.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
const clone=value=>structuredClone(value);
const source={id:'caster',linkedCharacterId:'source'},target={id:'target',linkedCharacterId:'victim'};
const cast=()=>createSpellOutcomeRequest({id:'cast',spell:getDefaultSpellById('fireball'),slot:{level:3,spellSaveDc:15},casterToken:source,target:{affectedTokens:[{id:'target'}]},tokens:[target],castingContext:{worldTime:100},random:()=>0});
const identity={sourceKind:'characters',sourceActorId:'source',requestId:'cast',targetId:'target'};
const ordinaryRoll=()=>resolveSavingThrow({dice:[10,5],dc:15,context:getSavingThrowContext({ability:'dex',bonus:2})});
const effect=(id='sliver',extra={})=>serializeEffectInstance(normalizeEffectInstance({id,definitionId:'spell-buff',name:'Mind Sliver test effect',type:'debuff',roomCode:'TEST',targetTokenId:'original',targetCharacterId:'victim',duration:{mode:'until-removed'},spell:{id:'mind-sliver',targetActorKey:'characters:victim',consumeOn:'saving-throw-made',saveConsumptionVersion:1},modifiers:[{kind:'saving-throw-die',mode:'penalty',value:4}],...extra}));
function fixture({effects=[effect()],retry=false}={}){
 const index=Object.fromEntries(effects.map(e=>[e.id,'spell-buff'])),request=cast(),store=new Map(Object.entries(clone({'rooms/TEST':{dmUid:'dm',worldTime:100},'rooms/TEST/characters/source':{roomCode:'TEST',ownerUid:'player',revision:1,combat:{spellOutcomes:[request]}},'rooms/TEST/characters/victim':{roomCode:'TEST',ownerUid:'other',revision:1,combat:{currentHp:100,maxHp:100,effectConditions:index}},'rooms/TEST/tokens/caster':source,'rooms/TEST/tokens/target':{...target,effectConditions:index,currentHp:100,maxHp:100},'rooms/TEST/tokens/original':{id:'original',linkedCharacterId:'victim',effectConditions:index}})));
 for(const row of effects)store.set('rooms/TEST/effects/'+row.id,clone(row));let randomCalls=0;
 const deps={db:{},doc:(_db,...p)=>p.join('/'),serverTimestamp:()=>0,roomCode:'TEST',userUid:'dm',...identity,options:{bonus:2},random:()=>{randomCalls++;return 0;},runTransaction:async(_db,fn)=>{async function run(commit){let writing=false;const writes=[];const result=await fn({get:async ref=>{assert.equal(writing,false,'All reads precede all writes');return {exists:()=>store.has(ref),data:()=>clone(store.get(ref))};},update:(ref,value)=>{writing=true;writes.push(()=>store.set(ref,{...store.get(ref),...clone(value)}));},delete:ref=>{writing=true;writes.push(()=>store.delete(ref));}});if(commit)writes.forEach(fn=>fn());return result;}if(retry)await run(false);return run(true);}};
 return {store,deps,randomCalls:()=>randomCalls,room:()=>store.get('rooms/TEST'),source:()=>store.get('rooms/TEST/characters/source'),victim:()=>store.get('rooms/TEST/characters/victim')};
}
test('saving throw receipts bind the immutable declaration while adding a roll leaves its fingerprint stable',async()=>{
 const request=cast(),fingerprint=await savingThrowRequestFingerprint(request),event=captureSavingThrowEvent({},identity,ordinaryRoll(),{actorKey:'characters:victim',requestFingerprint:fingerprint,recordedByUid:'dm',atMillis:1});request.saveRolls={target:event.roll};assert.equal(await savingThrowRequestFingerprint(request),fingerprint);await assertRequestSavingThrowEvents({savingThrowEvents:event.rows},'characters','source',request);
 for(const change of [r=>r.saveRolls.target.total++,r=>delete r.saveRolls,r=>r.damage[0].total++,r=>r.targets[0].characterId='other']){const changed=clone(request);change(changed);await assert.rejects(assertRequestSavingThrowEvents({savingThrowEvents:event.rows},'characters','source',changed),/changed|original result/);}
 assert.throws(()=>assertSavingThrowEvent({},identity,event.roll,fingerprint),/no matching DM receipt/);
 assert.equal(assertSavingThrowEvent({},identity,ordinaryRoll(),fingerprint),null);
});
test('receipt history keeps pending events, rejects duplicate identities and prevents settled cast replay',async()=>{
 const fingerprint=await savingThrowRequestFingerprint(cast());let room={};
 for(let i=0;i<40;i++){const id={...identity,requestId:'cast-'+i};room.savingThrowEvents=captureSavingThrowEvent(room,id,ordinaryRoll(),{actorKey:'characters:victim',requestFingerprint:fingerprint,recordedByUid:'dm',atMillis:i}).rows;if(i>0)room.savingThrowEvents=settleSavingThrowEvents(room,id,'dismissed');}
 assert.equal(room.savingThrowEvents.filter(e=>e.status==='pending').length,1);assert.equal(room.savingThrowEvents.filter(e=>e.status==='dismissed').length,32);const original=room.savingThrowEvents.find(e=>e.status==='pending');assert.throws(()=>savingThrowEventRows({savingThrowEvents:[original,original]}),/DM review/);const settled=settleSavingThrowEvents(room,original);assert.throws(()=>assertSavingThrowEvent({savingThrowEvents:settled},original,original.roll,fingerprint),/already settled/);
});
test('all overlapping one-save copies expire together while ordinary buffs and another ability stay active',()=>{
 const first=normalizeEffectInstance(effect()),second=normalizeEffectInstance(effect('sliver-2')),bless=normalizeEffectInstance(effect('bless',{spell:{id:'bless'},modifiers:[{kind:'saving-throw-die',mode:'bonus',value:4}]})),strength=normalizeEffectInstance(effect('strength',{modifiers:[{kind:'saving-throw-die',mode:'penalty',value:4,ability:'str'}]}));
 assert.deepEqual(savingThrowConsumedEffectIds([first,second,first,bless,strength],'dex'),['sliver','sliver-2']);assert.equal(getSavingThrowContext({ability:'dex',bonus:2,effects:[first,second]}).bonusDice.length,1);
 const unknown=normalizeEffectInstance(effect('unknown',{spell:{id:'custom',consumeOn:'saving-throw-made'}}));assert.equal(unknown.spell.saveConsumptionNeedsReview,true);assert.throws(()=>savingThrowConsumedEffectIds([unknown],'dex'),/needs DM review/);
});
test('one-use effects, both token aliases, actor indexes and the DM receipt commit once with the roll',async()=>{
 const f=fixture({effects:[effect(),effect('sliver-2')],retry:true}),result=await recordSavingThrow(f.deps);assert.equal(result.roll.total,2);assert.equal(result.roll.extraDice.length,1);assert.deepEqual(result.roll.consumedEffectIds,['sliver','sliver-2']);assert.equal(f.randomCalls(),3);assert.equal(f.store.has('rooms/TEST/effects/sliver'),false);assert.deepEqual(f.victim().combat.effectConditions,{});for(const id of ['target','original'])assert.deepEqual(f.store.get('rooms/TEST/tokens/'+id).effectConditions,{});assert.equal(f.room().savingThrowEvents.length,1);assert.equal(f.victim().combat.currentHp,100);
 const again=await recordSavingThrow(f.deps);assert.equal(again.alreadyRolled,true);assert.deepEqual(again.roll,result.roll);assert.equal(f.room().savingThrowEvents.length,1);
});
test('an automatically failed save consumes the effect without rolling an unused penalty die',async()=>{
 const f=fixture();f.victim().combat.conditions=['stunned'];const result=await recordSavingThrow(f.deps);assert.equal(result.roll.mode,'automatic-failure');assert.deepEqual(result.roll.consumedEffectIds,['sliver']);assert.equal(f.randomCalls(),2);assert.equal(f.store.has('rooms/TEST/effects/sliver'),false);
});
test('a self-targeted save retains the caster queue and removes its one-use effect in one actor revision',async()=>{
 const f=fixture();Object.assign(f.source().combat,{currentHp:100,maxHp:100,effectConditions:{sliver:'spell-buff'}});f.source().combat.spellOutcomes[0].targets[0].characterId='source';for(const id of ['target','original'])f.store.get('rooms/TEST/tokens/'+id).linkedCharacterId='source';const saved=f.store.get('rooms/TEST/effects/sliver');saved.targetCharacterId='source';saved.timing.spell.targetActorKey='characters:source';const result=await recordSavingThrow(f.deps);assert.equal(f.source().revision,2);assert.deepEqual(f.source().combat.effectConditions,{});assert.deepEqual(f.source().combat.spellOutcomes[0].saveRolls.target,result.roll);assert.equal(f.source().combat.currentHp,100);assert.equal(f.store.has('rooms/TEST/effects/sliver'),false);
});
test('expired one-use effects and persistent Bless are not removed by the saving throw',async()=>{
 const f=fixture({effects:[effect('expired',{duration:{mode:'world-time',expiresAtWorldTime:90}}),effect('bless',{spell:{id:'bless'},modifiers:[{kind:'saving-throw-die',mode:'bonus',value:4}]})]});const result=await recordSavingThrow(f.deps);assert.deepEqual(result.roll.consumedEffectIds,[]);assert.equal(result.roll.total,4);assert.equal(f.store.has('rooms/TEST/effects/expired'),true);assert.equal(f.store.has('rooms/TEST/effects/bless'),true);
});
test('invalid saves roll back consumption and removed or modified attested rolls cannot reroll',async()=>{
 const bad=fixture(),before=clone([...bad.store]);await assert.rejects(recordSavingThrow({...bad.deps,options:{dc:0}}),/DC/);assert.deepEqual([...bad.store],before);
 for(const change of [r=>r.saveRolls.target.total++,r=>delete r.saveRolls,r=>r.damage[0].total++]){const f=fixture();await recordSavingThrow(f.deps);change(f.source().combat.spellOutcomes[0]);const prior=clone([...f.store]);await assert.rejects(recordSavingThrow(f.deps),/changed|removed|no longer awaiting/);assert.deepEqual([...f.store],prior);}
});
test('application settles the receipt and a caster resetting a pending event cannot apply its damage twice',async()=>{
 const f=fixture();await recordSavingThrow(f.deps);const original=clone(f.source().combat.spellOutcomes[0]);await applySpellOutcome({...f.deps,decisions:{}});assert.equal(f.room().savingThrowEvents[0].status,'applied');const hp=f.victim().combat.currentHp;assert.equal(hp,92);f.source().combat.spellOutcomes=[original];await assert.rejects(applySpellOutcome({...f.deps,decisions:{}}),/already settled/);assert.equal(f.victim().combat.currentHp,hp);
});
test('removing the save rule cannot bypass the original DM receipt at application',async()=>{
 const f=fixture();await recordSavingThrow(f.deps);delete f.source().combat.spellOutcomes[0].save;await assert.rejects(applySpellOutcome({...f.deps,decisions:{}}),/changed|needs manual resolution/);assert.equal(f.victim().combat.currentHp,100);
});
test('saving throw history refuses overflow without discarding any unresolved events',async()=>{
 const fingerprint=await savingThrowRequestFingerprint(cast());let room={};for(let i=0;i<256;i++)room.savingThrowEvents=captureSavingThrowEvent(room,{...identity,requestId:'pending-'+i},ordinaryRoll(),{actorKey:'characters:victim',requestFingerprint:fingerprint,recordedByUid:'dm',atMillis:i}).rows;const original=clone(room);assert.throws(()=>captureSavingThrowEvent(room,{...identity,requestId:'overflow'},ordinaryRoll(),{actorKey:'characters:victim',requestFingerprint:fingerprint,recordedByUid:'dm'}),/Resolve pending/);assert.deepEqual(room,original);
});
test('multi-actor consumption retries a demonstrated target revision race but never an unchanged permission failure',async()=>{
 let targetRevision=1,operations=0,attempts=0;const snapshot=value=>({exists:()=>true,data:()=>value}),denied=()=>Object.assign(Error('denied'),{code:'permission-denied'}),deps={db:{},doc:(_db,...p)=>p.join('/'),roomCode:'TEST',userUid:'dm',sourceKind:'characters',sourceActorId:'source',runTransaction:async(_db,fn)=>{attempts++;return fn({get:async ref=>snapshot(ref==='rooms/TEST'?{dmUid:'dm'}:{revision:ref.endsWith('victim')?targetRevision:1}),update:()=>{if(attempts===1){targetRevision++;throw denied();}}});}},operation=async(tx,capture)=>{operations++;for(const id of ['source','victim'])capture(await tx.get('rooms/TEST/characters/'+id),{sourceKind:'characters',sourceActorId:id});tx.update('target',{});return 'saved';};
 assert.equal(await runActorTransaction(deps,operation),'saved');assert.equal(operations,2);assert.equal(attempts,3);
 operations=0;await assert.rejects(runActorTransaction({...deps,runTransaction:async(_db,fn)=>fn({get:async ref=>snapshot(ref==='rooms/TEST'?{dmUid:'dm'}:{revision:1}),update:()=>{throw denied();}})},operation),/denied/);assert.equal(operations,1);
});
test('external saves retain a DM outcome and unknown DC without inventing dice or a total',()=>{
 const context=getSavingThrowContext({ability:'dex'}),roll=createExternalSavingThrow({ability:'dex',dc:null,outcome:'saved',context});assert.equal(validSavedSavingThrows({target:roll},['target']),true);assert.equal(roll.total,null);assert.equal(roll.bonus,null);assert.equal(roll.natural,null);assert.deepEqual(roll.dice,[]);const request=clone(cast());request.save.dc=null;request.saveRolls={target:roll};assert.equal(isSpellOutcomeRequest(request),true);
 for(const change of [r=>r.externalVersion=2,r=>delete r.externalVersion,r=>r.dice=[20],r=>r.total=20,r=>r.bonus=0,r=>r.mode='normal',r=>r.extraDice=[{effectId:'fake',spellId:'x',name:'Fake die',kind:'saving-throw-die',sides:4,sign:-1,roll:1}]]){const bad=clone(roll);change(bad);assert.equal(validSavedSavingThrows({target:bad},['target']),false);}
});
test('an unacknowledged external save cannot consume a next-save penalty or change HP',async()=>{
 const f=fixture(),before=clone([...f.store]);await assert.rejects(applySpellOutcome({...f.deps,decisions:{target:{outcome:'failed-save'}}}),/external saving throw/);assert.deepEqual([...f.store],before);
});
test('external save, one-use consumption, alias cleanup, HP and settled DM receipt commit together once',async()=>{
 const f=fixture({retry:true}),args={...f.deps,decisions:{target:{outcome:'failed-save',acknowledgeSaveModifiers:true}}};await applySpellOutcome(args);const request=f.source().combat.spellOutcomes[0],roll=request.saveRolls.target;assert.equal(roll.external,true);assert.equal(roll.mode,'external');assert.equal(roll.total,null);assert.deepEqual(roll.dice,[]);assert.deepEqual(roll.consumedEffectIds,['sliver']);assert.equal(isSpellOutcomeRequest(request),true);assert.equal(f.victim().combat.currentHp,92);assert.equal(f.room().savingThrowEvents[0].status,'applied');assert.equal(f.store.has('rooms/TEST/effects/sliver'),false);assert.deepEqual(f.victim().combat.effectConditions,{});for(const id of ['target','original'])assert.deepEqual(f.store.get('rooms/TEST/tokens/'+id).effectConditions,{});assert.match(request.results[0].results[0].saveRuleNote,/supplied by the DM/);assert.equal((await applySpellOutcome(args)).alreadyApplied,true);assert.equal(f.victim().combat.currentHp,92);
});
test('a later HP validation failure rolls back the external receipt and consumed effects',async()=>{
 const f=fixture();delete f.victim().combat.currentHp;delete f.store.get('rooms/TEST/tokens/target').currentHp;const before=clone([...f.store]);await assert.rejects(applySpellOutcome({...f.deps,decisions:{target:{outcome:'failed-save',acknowledgeSaveModifiers:true}}}),/HP|hit points/i);assert.deepEqual([...f.store],before);
});
test('an automatically failed external save consumes without an extra-die acknowledgment or invented roll',async()=>{
 const f=fixture();f.victim().combat.conditions=['paralyzed'];await applySpellOutcome({...f.deps,decisions:{}});const roll=f.source().combat.spellOutcomes[0].saveRolls.target;assert.equal(roll.outcome,'failed-save');assert.equal(roll.total,null);assert.deepEqual(roll.dice,[]);assert.deepEqual(roll.consumedEffectIds,['sliver']);assert.match(roll.notes.join(' '),/automatically failed/);assert.equal(f.randomCalls(),0);
});
test('overriding automatic failure still requires the next-save effects to be acknowledged',async()=>{
 const f=fixture();f.victim().combat.conditions=['paralyzed'];const choice={outcome:'saved',overrideAutomaticFailure:true,overrideReason:'Campaign exception'};await assert.rejects(applySpellOutcome({...f.deps,decisions:{target:choice}}),/external saving throw/);assert.equal(f.victim().combat.currentHp,100);await applySpellOutcome({...f.deps,decisions:{target:{...choice,acknowledgeSaveModifiers:true}}});assert.equal(f.victim().combat.currentHp,96);assert.match(f.source().combat.spellOutcomes[0].saveRolls.target.notes.join(' '),/Campaign exception/);
});
test('older recorded saves require review for preceding one-use effects and leave later effects active',async()=>{
 const f=fixture(),roll={...ordinaryRoll(),recordedAtMillis:2};f.source().combat.spellOutcomes[0].saveRolls={target:roll};f.store.get('rooms/TEST/effects/sliver').createdAtMillis=1;await assert.rejects(applySpellOutcome({...f.deps,decisions:{}}),/older saving throw/);assert.equal(f.victim().combat.currentHp,100);f.store.get('rooms/TEST/effects/sliver').createdAtMillis=3;await applySpellOutcome({...f.deps,decisions:{}});assert.equal(f.victim().combat.currentHp,92);assert.equal(f.store.has('rooms/TEST/effects/sliver'),true);assert.equal(f.room().savingThrowEvents[0].status,'applied');assert.deepEqual(f.source().combat.spellOutcomes[0].saveRolls.target.dice,roll.dice);
});
test('skipping a target does not consume its one-use effect or create a save receipt',async()=>{
 const f=fixture();await applySpellOutcome({...f.deps,decisions:{target:{outcome:'skip'}}});assert.equal(f.victim().combat.currentHp,100);assert.equal(f.store.has('rooms/TEST/effects/sliver'),true);assert.equal(f.room().savingThrowEvents,undefined);
});
test('private source or target facts cannot be copied into a shared external save receipt',async()=>{
 for(const path of ['rooms/TEST/tokens/caster','rooms/TEST/tokens/target','rooms/TEST/characters/source','rooms/TEST/characters/victim']){const f=fixture();f.store.get(path).visibility='dm';const before=clone([...f.store]);await assert.rejects(applySpellOutcome({...f.deps,decisions:{target:{outcome:'failed-save',acknowledgeSaveModifiers:true}}}),/Private saves/);assert.deepEqual([...f.store],before);}
});
test('a changed creature type cannot silently reuse an older roll while a new one-save effect is active',async()=>{
 const f=fixture({effects:[]});f.victim().creatureType='plant';f.source().combat.spellOutcomes=[createSpellOutcomeRequest({id:'cast',spell:getDefaultSpellById('blight'),slot:{level:4,spellSaveDc:15},casterToken:source,tokens:[target],target:{affectedTokens:[{id:'target'}]},castingContext:{worldTime:100},random:()=>0})];await recordSavingThrow(f.deps);f.victim().creatureType='humanoid';const late=effect('later-save');f.store.set('rooms/TEST/effects/later-save',late);f.victim().combat.effectConditions={'later-save':'spell-buff'};const before=clone([...f.store]);await assert.rejects(applySpellOutcome({...f.deps,decisions:{target:{outcome:'failed-save',acknowledgeTargetTypeSave:true,acknowledgeSaveModifiers:true}}}),/changed creature type/);assert.deepEqual([...f.store],before);assert.equal(f.victim().combat.currentHp,100);
});
