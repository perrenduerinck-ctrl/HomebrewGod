import test from 'node:test';
import assert from 'node:assert/strict';
import {validPeriodicHealingProfile,createPeriodicHealingSchedule,validPeriodicHealingSchedule,periodicHealingOpportunity,advancePeriodicHealingSchedule,selectPeriodicHealingSources} from '../spells/periodicHealing.js';
const profile={version:1,amount:1,intervalSeconds:6,trigger:'target-start',stacking:'same-spell-highest'};
const key='characters:patient';
const room=(starts=0,active=true,worldTime=100,serial=1)=>({worldTime,initiativeState:{combatActive:true},spellTurns:{schemaVersion:1,combatSerial:serial,revision:starts,activeKey:active?key:'characters:other',tokens:{[key]:{starts,ends:0}}}});
const create=(extra={})=>createPeriodicHealingSchedule({id:'recovery',castId:'cast',spellId:'regenerate',spellName:'Regenerate',sourceActorKey:'characters:healer',targetActorKey:key,targetTokenId:'patient-token',profile,worldTime:100,durationSeconds:3600,createdAtMillis:1,room:room(),...extra});

test('same-spell healing stacks per character but per physical monster token',()=>{
 const first=create({targetActorKey:'monsters:ogre',targetTokenId:'first',room:{worldTime:100}}),second=create({id:'second',targetActorKey:'monsters:ogre',targetTokenId:'second',createdAtMillis:2,room:{worldTime:100}});
 assert.equal(selectPeriodicHealingSources([first,second]).length,2);
 assert.deepEqual(selectPeriodicHealingSources([first,{...second,targetTokenId:'first'}]).map(row=>row.id),['second']);
 const hero=create(),alias=create({id:'alias',targetTokenId:'other-character-alias',createdAtMillis:2});
 assert.deepEqual(selectPeriodicHealingSources([hero,alias]).map(row=>row.id),['alias']);
 const relinked={...second,targetTokenId:'first',targetActorKey:'monsters:other'};assert.equal(selectPeriodicHealingSources([first,relinked]).length,2);
});

test('recurring healing profiles and immutable source/target schedules reject unsupported rules',()=>{
 assert(validPeriodicHealingProfile(profile));assert(validPeriodicHealingSchedule(create()));for(const invalid of [{...profile,amount:0},{...profile,intervalSeconds:12},{...profile,trigger:'source-start'},{...profile,stacking:'sum'},{...profile,extra:true}])assert.equal(validPeriodicHealingProfile(invalid),false);assert.throws(()=>create({targetActorKey:'dmMonsters:secret'}),/declaration/);assert.throws(()=>create({room:{initiativeState:{combatActive:true}}}),/tracked target turn/);
});
test('a target start heals once and never adds an immediate extra tick to the initial spell healing',()=>{
 const row=create();assert.equal(periodicHealingOpportunity(row,room()).kind,'none');const event=periodicHealingOpportunity(row,room(1));assert.equal(event.kind,'heal');assert.equal(event.amount,1);const next=advancePeriodicHealingSchedule(row,event);assert.equal(next.offered,1);assert.equal(periodicHealingOpportunity(next.schedule,room(1)).kind,'none');assert.equal(periodicHealingOpportunity(next.schedule,room(2,true,106)).amount,1);
});
test('alias-independent actor counters ignore unrelated turns and require a decision for missed target starts',()=>{
 const row=create();assert.equal(periodicHealingOpportunity(row,room(0,false,106)).kind,'none');for(const current of [room(2),room(1,false)]){const event=periodicHealingOpportunity(row,current);assert.equal(event.kind,'review');assert.throws(()=>advancePeriodicHealingSchedule(row,event),/DM decision/);const next=advancePeriodicHealingSchedule(row,event,{reviewed:true,skip:true});assert.equal(next.offered,0);assert.equal(periodicHealingOpportunity(next.schedule,current).kind,'none');}
});
test('outside-combat ticks advance a saved cursor, with catch-up explicitly reviewed rather than inventing past healing eligibility',()=>{
 let row=create({room:{worldTime:100}});assert.equal(periodicHealingOpportunity(row,{worldTime:105}).kind,'none');let event=periodicHealingOpportunity(row,{worldTime:106});assert.equal(event.kind,'heal');row=advancePeriodicHealingSchedule(row,event).schedule;assert.equal(periodicHealingOpportunity(row,{worldTime:106}).kind,'none');event=periodicHealingOpportunity(row,{worldTime:124});assert.equal(event.kind,'review');assert.equal(event.ticks,3);assert.throws(()=>advancePeriodicHealingSchedule(row,event,{reviewed:true}),/how many/);assert.equal(advancePeriodicHealingSchedule(row,event,{reviewed:true,reviewedTicks:2}).offered,2);
});
test('expiration excludes a tick on the ending boundary and retains missed-interval review after reconnect',()=>{
 const row=create({durationSeconds:60,room:{worldTime:100}}),event=periodicHealingOpportunity(row,{worldTime:160});assert.equal(event.kind,'review');assert.equal(event.ticks,9);const next=advancePeriodicHealingSchedule(row,event,{reviewed:true,skip:true});assert.equal(next.schedule.status,'ended');assert.equal(periodicHealingOpportunity(next.schedule,{worldTime:160}).kind,'none');
});
test('clock rollbacks, unknown target counters and combat/world coincidence cannot invent a healing pulse',()=>{
 const row=create();assert.equal(periodicHealingOpportunity(row,room(0,true,99)).kind,'review');assert.equal(periodicHealingOpportunity(row,{worldTime:106,initiativeState:{combatActive:true}}).reason,'unknown-target-turn');const advanced=advancePeriodicHealingSchedule(row,periodicHealingOpportunity(row,room(2)),{reviewed:true,reviewedTicks:2}).schedule;assert.equal(periodicHealingOpportunity(advanced,room(1)).reason,'target-turn-moved-backward');let outside=create({room:{worldTime:100}});outside=advancePeriodicHealingSchedule(outside,periodicHealingOpportunity(outside,{worldTime:106})).schedule;assert.equal(periodicHealingOpportunity(outside,room(1,true,106)).reason,'combat-transition-at-world-tick');
});

test('a repeated or altered event cannot multiply offered healing, and a review cannot exceed the observed gap',()=>{
 const row=create(),event=periodicHealingOpportunity(row,room(1)),next=advancePeriodicHealingSchedule(row,{...event,amount:999});assert.equal(next.offered,1);assert.throws(()=>advancePeriodicHealingSchedule(next.schedule,event),/stale or changed/);const missed=periodicHealingOpportunity(row,room(2));assert.throws(()=>advancePeriodicHealingSchedule(row,missed,{reviewed:true,reviewedTicks:3}),/how many/);
});
test('same-spell healing selects the stronger or newer source without adding amounts and leaves different spells independent',()=>{
 const one=create(),two=create({id:'newer',createdAtMillis:2}),strong=create({id:'strong',profile:{...profile,amount:2}}),other=create({id:'other',spellId:'independent-healing'});assert.deepEqual(selectPeriodicHealingSources([one,two]).map(row=>row.id),['newer']);assert.deepEqual(selectPeriodicHealingSources([one,two,strong]).map(row=>row.id),['strong']);assert.equal(selectPeriodicHealingSources([one,other]).length,2);assert.equal(selectPeriodicHealingSources([{...one,status:'ended'}]).length,0);
});
