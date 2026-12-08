import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {recordSpellFollowUp} from '../spells/spellFollowUpPersistence.js';
import {validSpellFollowUps,validSpellFollowUpCapture,decideSpellFollowUp,hasUnresolvedSpellFollowUps,refreshTargetFollowUpAnchor} from '../spells/spellFollowUps.js';
import {castInterruptionSignature} from '../combat/castInterruptions.js';
const copy=structuredClone;
const periodicHealing={version:1,amount:1,intervalSeconds:6,trigger:'target-start',stacking:'same-spell-highest'};
const followUps={version:2,tasks:[{id:'limb-recovery',label:'Limb recovery',instructions:'After two minutes restore severed members. A held part can reattach immediately.',prompts:['Check severed members and any part held to its stump.'],scope:'cast-targets',delaySeconds:120,earlyResolution:true}]};
const spell=()=>({...copy(getDefaultSpellById('regenerate')),behavior:{version:1,presets:['healing'],params:{maxTargets:1,periodicHealing,followUps}}});
const caster={id:'caster',linkedCharacterId:'source',sceneId:'scene',floorId:'floor'},target={id:'target',name:'Patient',linkedCharacterId:'patient',sceneId:'scene',floorId:'floor'};
const make=()=>createSpellOutcomeRequest({id:'regeneration',spell:spell(),slot:{level:7,spellcastingModifier:4},casterToken:caster,tokens:[target],target:{affectedTokens:[target]},mapId:'map',castingContext:{worldTime:100},random:()=>0});
const decision={taskId:'limb-recovery',commandId:'decision',byUid:'dm',outcome:'resolved',summary:'The missing hand has regrown.',reviewedRules:true,atMillis:500,method:'scheduled',worldTime:220};
function fixture({hp=1,now=100}={}){
 const request=make(),store=new Map(Object.entries({'rooms/TEST':{dmUid:'dm',worldTime:now,currentMap:{id:'map'}},'rooms/TEST/characters/source':{roomCode:'TEST',ownerUid:'owner',revision:1,combat:{spellOutcomes:[request]},magic:{slotUsage:{normal:{7:1}}}},'rooms/TEST/characters/patient':{roomCode:'TEST',revision:1,creatureType:'humanoid',combat:{currentHp:hp,maxHp:40}},'rooms/TEST/tokens/caster':caster,'rooms/TEST/tokens/target':{...target,currentHp:hp,maxHp:40}}));
 const deps={db:{},doc:(_,...path)=>path.join('/'),serverTimestamp:()=>0,roomCode:'TEST',userUid:'dm',sourceKind:'characters',sourceActorId:'source',requestId:request.id,runTransaction:async(_db,fn)=>{let writing=false;const writes=[],result=await fn({get:async ref=>{assert.equal(writing,false,'transaction must read before writes');return {exists:()=>store.has(ref),data:()=>copy(store.get(ref))};},update:(ref,patch)=>{writing=true;writes.push(()=>store.set(ref,{...store.get(ref),...copy(patch)}));},set:(ref,value)=>{writing=true;writes.push(()=>store.set(ref,copy(value)));},delete:ref=>{writing=true;writes.push(()=>store.delete(ref));}});writes.forEach(write=>write());return result;}};
 const saved=()=>store.get('rooms/TEST/characters/source').combat.spellOutcomes[0];
 return {request,store,deps,saved,apply:()=>applySpellOutcome({...deps,context:{worldTime:now},decisions:{target:{}}}),record:extra=>recordSpellFollowUp({...deps,...decision,expectedFollowUps:request.followUps,...extra})};
}
test('target tasks preserve the paid target, clock and independent capabilities',()=>{
 const r=make();assert(isSpellOutcomeRequest(r));assert(validSpellFollowUpCapture(r));assert.deepEqual(r.capabilities,['secondary-effects-v1','target-follow-ups-v1','periodic-healing-v1']);assert.equal(r.followUps.targets[0].characterId,'patient');assert.equal(r.followUps.capturedAtWorldTime,100);
 for(const change of [r=>r.capabilities=r.capabilities.filter(cap=>cap!=='target-follow-ups-v1'),r=>r.followUps.targets[0].characterId='other',r=>r.followUps.capturedAtWorldTime=0,r=>r.followUps.tasks[0].delaySeconds=-1,r=>r.followUps.tasks[0].extra=true]){const bad=make();change(bad);assert.equal(isSpellOutcomeRequest(bad),false);}
 const bad=copy(followUps);bad.tasks[0].earlyResolution='yes';assert.equal(validSpellFollowUps(bad),false);
});
test('scheduled recovery waits for the saved deadline while immediate reattachment requires actual facts',()=>{
 const request={...make(),status:'applied'};assert.throws(()=>decideSpellFollowUp(request,{...decision,worldTime:219}),/scheduled time/);assert.throws(()=>decideSpellFollowUp(request,{...decision,worldTime:101,method:'early-exception'}),/actual facts/);
 const early=decideSpellFollowUp(request,{...decision,worldTime:101,method:'early-exception',contextReview:'The original severed hand was held to the stump.'}).record;assert(validSpellFollowUpCapture(early));assert.equal(early.followUpDecisions['limb-recovery'].worldTime,101);
 const done=decideSpellFollowUp(request,decision).record;assert.equal(hasUnresolvedSpellFollowUps(done),false);assert.equal(decideSpellFollowUp(done,{...decision,worldTime:300}).alreadyRecorded,true);assert.throws(()=>decideSpellFollowUp(done,{...decision,summary:'Different ruling'}),/already has/);assert.equal(castInterruptionSignature(done),castInterruptionSignature(request));
 const notApplicable=decideSpellFollowUp(request,{...decision,worldTime:100,outcome:'not-applicable',summary:'No severed members.'}).record;assert.equal(notApplicable.followUpDecisions['limb-recovery'].method,'not-applicable');
});
test('fresh payment anchors both recurring recovery and target deadlines without altering older saved casts',()=>{
 const before={combat:{spellOutcomes:[make()]}},after=copy(before),fresh=make();fresh.id='fresh';after.combat.spellOutcomes.push(fresh);refreshTargetFollowUpAnchor(before,after,{worldTime:160});assert.equal(after.combat.spellOutcomes[0].followUps.capturedAtWorldTime,100);assert.equal(fresh.followUps.capturedAtWorldTime,160);assert.equal(fresh.castingContext.worldTime,160);
});
test('initial healing and recurring activation commit once, including a full-HP patient',async()=>{
 for(const hp of [1,40]){const f=fixture({hp});await f.apply();assert.equal(f.store.get('rooms/TEST/characters/patient').combat.currentHp,Math.min(40,hp+19));assert.equal(f.store.get('rooms/TEST').spellHealingSchedules.length,1);assert.equal(f.saved().periodicHealingResult.status,'active');assert.equal(f.saved().results[0].healingApplied,Math.min(19,40-hp));assert.equal(hasUnresolvedSpellFollowUps(f.saved()),true);assert.equal((await f.apply()).alreadyApplied,true);assert.equal(f.store.get('rooms/TEST').spellHealingSchedules.length,1);}
});
test('healing prevention blocks initial HP but retains future recovery, while known death prevents activation',async()=>{
 const f=fixture();f.store.get('rooms/TEST/characters/patient').combat.spellHealingBlocks={block:{id:'block',name:'Chill Touch',duration:{mode:'world-time',expiresAtWorldTime:112},modifiers:[{kind:'healing-restriction',mode:'restricted'}]}};await f.apply();assert.equal(f.store.get('rooms/TEST/characters/patient').combat.currentHp,1);assert.equal(f.store.get('rooms/TEST').spellHealingSchedules.length,1);
 const dead=fixture({hp:0});dead.store.get('rooms/TEST/characters/patient').combat.deathSaves={successes:0,failures:3};await dead.apply();assert.equal((dead.store.get('rooms/TEST').spellHealingSchedules||[]).length,0);assert.equal(dead.saved().periodicHealingResult.status,'not-applied');
});
test('persistence uses fresh campaign time, checks original target facts and changes no HP or resource',async()=>{
 const f=fixture();await f.apply();const hp=copy(f.store.get('rooms/TEST/characters/patient'));await assert.rejects(f.record({worldTime:99999}),/scheduled time/);f.store.get('rooms/TEST').worldTime=220;f.store.get('rooms/TEST/tokens/target').linkedCharacterId='other';await assert.rejects(f.record(),/target or body changed/);await f.record({contextReview:'Reviewed the original affected creature after its token was relinked.'});assert.equal(f.saved().followUpDecisions['limb-recovery'].worldTime,220);assert.deepEqual(f.store.get('rooms/TEST/characters/patient'),hp);assert.equal(f.store.get('rooms/TEST/characters/source').magic.slotUsage.normal[7],1);assert.equal((await f.record({contextReview:'Reviewed the original affected creature after its token was relinked.'})).changed,false);
});
test('invalid schedules abort initial healing and preserve a pending cast',async()=>{
 const f=fixture();f.store.get('rooms/TEST').spellHealingSchedules=[{version:999}];const before=copy([...f.store]);await assert.rejects(f.apply(),/schedules need DM review/);assert.deepEqual([...f.store],before);
});
test('a delayed initial result reports expired recovery honestly and retains its unresolved interval',async()=>{
 const f=fixture({now:3700});await f.apply();assert.equal(f.saved().periodicHealingResult.status,'expired-pending-review');assert.match(f.saved().results[0].notes,/duration has ended/);assert.equal(f.store.get('rooms/TEST').spellHealingSchedules[0].startedAtWorldTime,100);
});
