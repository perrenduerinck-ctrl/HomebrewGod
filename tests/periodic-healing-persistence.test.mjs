import test from 'node:test';
import assert from 'node:assert/strict';
import {createPeriodicHealingSchedule,periodicHealingOpportunity} from '../spells/periodicHealing.js';
import {resolvePeriodicHealing,periodicHealingIdentity,periodicHealingEventIdentity,periodicHealingLifeFacts} from '../spells/periodicHealingPersistence.js';
import {grantSpellMaximumHp} from '../spells/spellMaximumHp.js';
const profile={version:1,amount:1,intervalSeconds:6,trigger:'target-start',stacking:'same-spell-highest'};
const make=(extra={})=>createPeriodicHealingSchedule({id:'healing-cast',castId:'cast',spellId:'regenerate',spellName:'Regenerate',sourceActorKey:'characters:healer',targetActorKey:'characters:patient',targetTokenId:'patient-token',profile,worldTime:100,durationSeconds:3600,createdAtMillis:1,...extra});

test('a recurring physical-token tick restores an expired cap and leaves another monster copy untouched',async()=>{
 const token={linkedMonsterId:'patient',currentHp:100,maxHp:100,temporaryHp:9};
 grantSpellMaximumHp(token,{id:'harm-effect',castId:'harm-cast',spellId:'harm',sourceActorKey:'characters:healer',kind:'reduction',amount:56,startsAtWorldTime:100,expiresAtWorldTime:106,removalTags:['disease-removal']},{ownerKey:'tokens:patient-token',bodyKey:'monsters:patient',worldTime:100});
 const f=fixture({row:make({targetActorKey:'monsters:patient'}),token});
 f.store.set('rooms/ROOM/monsters/patient',{revision:1,currentHp:500,maxHp:500,spellcasting:{}});
 const other={linkedMonsterId:'patient',currentHp:10,maxHp:100};f.store.set('rooms/ROOM/tokens/alias',other);
 const result=await f.resolve(),actual=f.store.get('rooms/ROOM/tokens/patient-token');
 assert.equal(result.receipt.healing,1);assert.equal(actual.currentHp,45);assert.equal(actual.maxHp,100);assert.equal(actual.hp.maximum,100);
 assert.equal(actual.spellMaximumHp.entries.length,0);assert.equal(actual.spellMaximumHp.history[0].reason,'expired');assert.equal(actual.temporaryHp,9);
 assert.deepEqual(f.store.get('rooms/ROOM/tokens/alias'),other);assert.equal(f.store.get('rooms/ROOM/monsters/patient').currentHp,500);
});

test('a full physical pool persists expiry even when its recurring tick restores zero HP',async()=>{
 const token={linkedMonsterId:'patient',currentHp:100,maxHp:100};
 grantSpellMaximumHp(token,{id:'bonus',castId:'bonus-cast',spellId:'aid',sourceActorKey:'characters:healer',kind:'increase',amount:10,startsAtWorldTime:100,expiresAtWorldTime:106,removalTags:['spell-ending']},{ownerKey:'tokens:patient-token',bodyKey:'monsters:patient',worldTime:100});
 token.currentHp=105;
 const f=fixture({row:make({targetActorKey:'monsters:patient'}),token});f.store.set('rooms/ROOM/monsters/patient',{revision:1,spellcasting:{}});
 const result=await f.resolve(),actual=f.store.get('rooms/ROOM/tokens/patient-token');
 assert.equal(result.receipt.healing,0);assert.equal(result.receipt.maximumHpChanged,true);assert.equal(actual.currentHp,100);assert.equal(actual.maxHp,100);assert.equal(actual.spellMaximumHp.entries.length,0);
});
function fixture({row=make(),worldTime=106,actor={revision:1,combat:{currentHp:5,maxHp:20}},token={linkedCharacterId:'patient',currentHp:5,maxHp:20},others=[]}={}){
 const store=new Map([['rooms/ROOM',{dmUid:'dm',worldTime,spellHealingSchedules:[row,...others]}],['rooms/ROOM/characters/patient',structuredClone(actor)],['rooms/ROOM/tokens/patient-token',structuredClone(token)],['rooms/ROOM/tokens/alias',{...structuredClone(token),name:'Alias'}]]),writes=[];
 const d={db:{},doc:(_,...parts)=>parts.join('/'),serverTimestamp:()=>0,roomCode:'ROOM',userUid:'dm',scheduleId:row.id,expectedSchedule:periodicHealingIdentity(row),aliasTokenIds:['alias'],runTransaction:async(_,fn)=>{const pending=[];let writing=false;const result=await fn({get:async ref=>{assert.equal(writing,false,'all event reads precede every write');return {exists:()=>store.has(ref),data:()=>structuredClone(store.get(ref))};},update:(ref,patch)=>{writing=true;pending.push([ref,structuredClone(patch)]);}});for(const [ref,patch]of pending){writes.push([ref,patch]);store.set(ref,{...store.get(ref),...patch});}return result;}};
 const room=()=>store.get('rooms/ROOM'),current=()=>room().spellHealingSchedules.find(item=>item.id===row.id),event=()=>periodicHealingOpportunity(current(),room());
 return {store,writes,d,room,current,event,resolve:extra=>resolvePeriodicHealing({...d,...extra}),review:extra=>resolvePeriodicHealing({...d,mode:'resolve',reason:'The DM checked eligible missed ticks, life, restrictions and overlapping copies.',reviewedRules:true,expectedEvent:periodicHealingEventIdentity(current(),event()),...extra})};
}

test('a recurring tick expires a maximum bonus and persists all HP mirrors even when no healing fits',async()=>{
 const actor={revision:1,combat:{currentHp:5,maxHp:20}};
 grantSpellMaximumHp(actor.combat,{id:'bonus',castId:'bonus-cast',spellId:'aid',sourceActorKey:'characters:healer',kind:'increase',amount:10,startsAtWorldTime:100,expiresAtWorldTime:106,removalTags:['spell-ending']},{worldTime:100,ownerKey:'characters:patient'});actor.combat.currentHp=25;
 const f=fixture({actor,token:{linkedCharacterId:'patient',currentHp:25,maxHp:30,hp:{current:25,maximum:30}}}),result=await f.resolve();
 assert.equal(result.receipt.healing,0);assert.equal(result.receipt.maximumHpChanged,true);assert.equal(result.receipt.previousHp,20);assert.equal(result.receipt.nextHp,20);
 const saved=f.store.get('rooms/ROOM/characters/patient');assert.equal(saved.combat.maxHp,20);assert.equal(saved.maxHp,20);assert.equal(saved.currentHp,20);assert.equal(saved.combat.spellMaximumHp.entries.length,0);
 for(const id of ['patient-token','alias']){const token=f.store.get('rooms/ROOM/tokens/'+id);assert.equal(token.maxHp,20);assert.equal(token.currentHp,20);assert.deepEqual(token.hp,{current:20,maximum:20});}
 const writes=f.writes.length;assert.equal((await f.resolve()).alreadyResolved,true);assert.equal(f.writes.length,writes);
});

test('a recurring tick uses a restored maximum after reduction expiry without restoring extra HP',async()=>{
 const actor={revision:1,combat:{currentHp:5,maxHp:20}};
 grantSpellMaximumHp(actor.combat,{id:'reduction',castId:'harm-cast',spellId:'harm',sourceActorKey:'characters:healer',kind:'reduction',amount:10,startsAtWorldTime:100,expiresAtWorldTime:106,removalTags:['disease-removal']},{worldTime:100,ownerKey:'characters:patient'});
 const f=fixture({actor,token:{linkedCharacterId:'patient',currentHp:5,maxHp:10,hp:{current:5,maximum:10}}}),result=await f.resolve();
 assert.equal(result.receipt.healing,1);assert.equal(result.receipt.nextHp,6);assert.equal(f.store.get('rooms/ROOM/characters/patient').combat.maxHp,20);assert.equal(f.store.get('rooms/ROOM/tokens/alias').maxHp,20);assert.equal(f.store.get('rooms/ROOM/tokens/alias').currentHp,6);
});

test('a recurring tick with future maximum-HP state waits for DM review without advancing or writing',async()=>{
 const actor={revision:1,combat:{currentHp:5,maxHp:20}};
 grantSpellMaximumHp(actor.combat,{id:'future',castId:'future-cast',spellId:'aid',sourceActorKey:'characters:healer',kind:'increase',amount:10,startsAtWorldTime:200,expiresAtWorldTime:300,removalTags:['spell-ending']},{worldTime:200,ownerKey:'characters:patient'});
 const f=fixture({actor,token:{linkedCharacterId:'patient',currentHp:5,maxHp:30}}),before=structuredClone([...f.store]);
 assert.equal((await f.resolve()).needsReview,true);assert.equal(f.writes.length,0);assert.deepEqual([...f.store],before);
});
test('a normal saved tick heals and synchronizes aliases once, recording actual HP and retaining the paid source',async()=>{
 const f=fixture(),result=await f.resolve();assert.equal(result.receipt.healing,1);assert.equal(result.receipt.previousHp,5);assert.equal(result.receipt.nextHp,6);assert.equal(f.store.get('rooms/ROOM/characters/patient').combat.currentHp,6);assert.equal(f.store.get('rooms/ROOM/tokens/alias').currentHp,6);assert.equal(f.current().sourceActorKey,'characters:healer');const writes=f.writes.length;assert.equal((await f.resolve()).alreadyResolved,true);assert.equal(f.writes.length,writes);assert.equal(f.room().spellHealingHistory.length,1);
});
test('an active healing restriction consumes the blocked interval without accumulating later healing',async()=>{
 const f=fixture();f.store.get('rooms/ROOM/characters/patient').combat.spellHealingBlocks={block:{id:'block',name:'Chill Touch',duration:{mode:'world-time',expiresAtWorldTime:112},modifiers:[{kind:'healing-restriction',mode:'restricted'}]}};assert.equal((await f.resolve()).receipt.status,'blocked');assert.equal(f.store.get('rooms/ROOM/characters/patient').combat.currentHp,5);f.room().worldTime=112;assert.equal((await f.resolve()).receipt.healing,1);assert.equal(f.store.get('rooms/ROOM/characters/patient').combat.currentHp,6);
});
test('missed intervals require a fresh explicit decision, enforce the observed bound and record only confirmed recovery',async()=>{
 const f=fixture({worldTime:124});assert.equal((await f.resolve()).needsReview,true);assert.equal(f.writes.length,0);await assert.rejects(f.review({reviewedTicks:5}),/how many/);assert.equal(f.writes.length,0);const result=await f.review({reviewedTicks:2});assert.equal(result.receipt.ticks,4);assert.equal(result.receipt.confirmedTicks,2);assert.equal(result.receipt.healing,2);assert.equal((await f.resolve()).alreadyResolved,true);assert.equal(f.room().spellHealingHistory.length,1);
});
test('time advancement invalidates an older recovery decision instead of silently increasing its approved interval',async()=>{
 const f=fixture({worldTime:124}),expectedEvent=periodicHealingEventIdentity(f.current(),f.event());f.room().worldTime=130;await assert.rejects(f.review({reviewedTicks:2,expectedEvent}),/interval changed/);assert.equal(f.writes.length,0);
});
test('same-spell sources do not add healing, and a manual click cannot bypass the chosen stronger or newer source',async()=>{
 const old=make(),latest=make({id:'healing-newer',castId:'newer',createdAtMillis:2}),f=fixture({row:old,others:[latest]});assert.equal((await f.resolve()).suppressed,true);await assert.rejects(f.review(),/stronger or newer/);const result=await f.resolve({scheduleId:latest.id,expectedSchedule:periodicHealingIdentity(latest)});assert.equal(result.receipt.healing,1);assert.deepEqual(result.receipt.suppressedScheduleIds,[old.id]);assert.equal(f.room().spellHealingSchedules.every(row=>row.cursor.lastPulseWorldTime===106),true);assert.equal(f.store.get('rooms/ROOM/characters/patient').combat.currentHp,6);
});
test('ending or skipping an effect is recorded and can be replayed without another HP change',async()=>{
 const f=fixture({worldTime:124}),skip={mode:'skip',commandId:'skip-one',reason:'No past healing was confirmed.',reviewedRules:true,expectedEvent:periodicHealingEventIdentity(f.current(),f.event())};assert.equal((await f.resolve(skip)).receipt.healing,0);assert.equal((await f.resolve(skip)).alreadyResolved,true);assert.equal((await f.resolve({mode:'end',commandId:'end-one',reason:'The DM dispels the effect.'})).receipt.status,'ended');assert.equal(f.room().spellHealingSchedules.length,0);assert.equal((await f.resolve({mode:'end',commandId:'end-one',reason:'The DM dispels the effect.'})).alreadyResolved,true);assert.equal(f.room().spellHealingHistory.length,2);
});
test('a relink, private target, changed declaration or different DM cannot cause partial healing',async()=>{
 for(const change of [f=>f.store.get('rooms/ROOM/tokens/patient-token').linkedCharacterId='other',f=>f.store.get('rooms/ROOM/tokens/patient-token').visibility='dm',f=>f.current().profile.amount=2]){const f=fixture();change(f);await assert.rejects(f.resolve(),/changed|relinked/);assert.equal(f.writes.length,0);assert.equal(f.store.get('rooms/ROOM/characters/patient').combat.currentHp,5);}const f=fixture();await assert.rejects(f.resolve({userUid:'player'}),/Only the current room DM/);assert.equal(f.writes.length,0);
});
test('a private or relinked alias stays untouched and contributes no new information to shared history',async()=>{
 const f=fixture();f.store.set('rooms/ROOM/tokens/alias',{name:'Secret alias',visibility:'dm',linkedCharacterId:'patient',currentHp:1,maxHp:20});await f.resolve();assert.equal(f.store.get('rooms/ROOM/tokens/alias').currentHp,1);assert(!JSON.stringify(f.room().spellHealingHistory).includes('Secret alias'));
});
test('a form heals its current body while the original pool and other-body aliases remain unchanged',async()=>{
 const form={id:'wolf',originalActorKind:'characters',originalActorId:'patient'},f=fixture({actor:{revision:1,combat:{currentHp:7,maxHp:20,activeSpellForm:form}},token:{linkedMonsterId:'wolf',spellForm:form,currentHp:3,maxHp:11}});f.store.set('rooms/ROOM/monsters/wolf',{revision:1,spellcasting:{}});f.store.set('rooms/ROOM/tokens/alias',{linkedCharacterId:'patient',currentHp:7,maxHp:20});assert.equal((await f.resolve()).receipt.healing,1);assert.equal(f.store.get('rooms/ROOM/tokens/patient-token').currentHp,4);assert.equal(f.store.get('rooms/ROOM/characters/patient').combat.currentHp,7);assert.equal(f.store.get('rooms/ROOM/tokens/alias').currentHp,7);
});
test('a depleted form waits for reversion and a zero-HP monster needs an explicit living decision',async()=>{
 const form={id:'wolf',originalActorKind:'characters',originalActorId:'patient'},f=fixture({actor:{revision:1,combat:{currentHp:7,maxHp:20,activeSpellForm:form}},token:{linkedMonsterId:'wolf',spellForm:form,currentHp:0,maxHp:11}});f.store.set('rooms/ROOM/monsters/wolf',{revision:1,spellcasting:{}});assert.equal((await f.resolve()).needsReview,true);assert.equal(f.writes.length,0);
 const row=make({targetActorKey:'monsters:patient'}),g=fixture({row,token:{linkedMonsterId:'patient',currentHp:0,maxHp:12}});g.store.set('rooms/ROOM/monsters/patient',{revision:1,spellcasting:{stable:true,deathSaves:{successes:1,failures:1}}});assert.equal((await g.resolve()).needsReview,true);assert.equal(g.writes.length,0);const expectedLifeFacts=periodicHealingLifeFacts(g.store.get('rooms/ROOM/monsters/patient'),g.store.get('rooms/ROOM/tokens/patient-token'));assert.equal((await g.review({targetLiving:'living',expectedLifeFacts})).receipt.healing,1);assert.equal(g.store.get('rooms/ROOM/tokens/patient-token').currentHp,1);assert.equal(g.store.get('rooms/ROOM/monsters/patient').spellcasting.stable,false);
});

test('repairing a missing token binds only the same public creature, records the choice and never changes HP',async()=>{
 const f=fixture();f.store.delete('rooms/ROOM/tokens/patient-token');const result=await f.resolve({mode:'rebind',reason:'This alias is now the visible body.',newTargetTokenId:'alias'});assert.equal(result.receipt.status,'rebound');assert.equal(f.current().targetTokenId,'alias');assert.equal(f.store.get('rooms/ROOM/characters/patient').combat.currentHp,5);const g=fixture();g.store.get('rooms/ROOM/tokens/alias').linkedCharacterId='someone';await assert.rejects(g.resolve({mode:'rebind',reason:'Wrong target.',newTargetTokenId:'alias'}),/same public creature/);assert.equal(g.writes.length,0);
});
