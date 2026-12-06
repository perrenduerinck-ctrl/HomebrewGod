import test from 'node:test';
import assert from 'node:assert/strict';
import {validHealingPoolProfile,validHealingPoolCapture,getHealingPoolAllocation,getHealingPoolTargetAmount,healingPoolTargetRecovery} from '../spells/spellHealingPool.js';
const profile={version:1,allocation:'per-target',restoration:'healed-targets'};
const request=(extra={})=>({schemaVersion:3,healingPool:profile,spellDuration:'Instantaneous',damage:[],healing:[{formula:'700',total:700,rolls:[]}],units:[],conditions:[],targets:[{tokenId:'one'},{tokenId:'two'}],...extra});

test('a shared healing pool distributes one bounded budget and permits unused points',()=>{
 const r=request(),choices={one:{healingAllocation:400},two:{healingAllocation:250}};
 assert.deepEqual(getHealingPoolAllocation(r,choices),{total:700,allocated:650,remaining:50,allocations:{one:400,two:250}});assert.equal(getHealingPoolTargetAmount(r,'one',choices),400);assert.equal(getHealingPoolTargetAmount(r,'two',choices),250);assert.deepEqual(r.healing,[{formula:'700',total:700,rolls:[]}]);
 assert.throws(()=>getHealingPoolAllocation(r,{one:{healingAllocation:700},two:{healingAllocation:700}}),/exceeds/);
});

test('allocations require explicit whole numbers, unique targets and the saved pool protocol',()=>{
 for(const value of [undefined,null,'12',-1,1.5,Infinity,100001])assert.throws(()=>getHealingPoolAllocation(request(),{one:{healingAllocation:value},two:{healingAllocation:0}}),/whole-number/);
 assert.throws(()=>getHealingPoolAllocation(request(),{one:{healingAllocation:0},two:{healingAllocation:0},other:{healingAllocation:1}}),/saved targets/);
 assert.throws(()=>getHealingPoolAllocation(request({targets:[{tokenId:'one'},{tokenId:'one'}]}),{}),/unique/);
 for(const extra of [{schemaVersion:1},{schemaVersion:2},{schemaVersion:4},{healing:[{total:100000},{total:1}]},{damage:[{total:5}]},{conditions:[{id:'blinded'}]},{concentration:true},{temporaryHp:5}])assert.equal(validHealingPoolCapture(request(extra)),false);
 assert.equal(validHealingPoolCapture(request()),true);assert.equal(validHealingPoolCapture({schemaVersion:1}),true);assert.equal(validHealingPoolCapture({schemaVersion:3}),false);
 for(const value of [undefined,null,{...profile,version:2},{...profile,extra:true},{...profile,restoration:'all-targets'}])assert.equal(validHealingPoolProfile(value),false);
});

test('skipped or zero allocations never reassign unused healing to another creature',()=>{
 const r=request(),result=getHealingPoolAllocation(r,{one:{outcome:'skip',healingAllocation:700},two:{healingAllocation:0}});assert.deepEqual(result,{total:700,allocated:0,remaining:700,allocations:{one:0,two:0}});
 assert.throws(()=>getHealingPoolTargetAmount(r,'other',{one:{healingAllocation:0},two:{healingAllocation:0}}),/saved healing-pool target/);
});

test('restoration eligibility follows actual missing HP and fresh character HP takes precedence',()=>{
 assert.deepEqual(healingPoolTargetRecovery({combat:{currentHp:10,maxHp:40}},{linkedCharacterId:'hero',currentHp:1,maxHp:100},700),{needsReview:false,recovered:30,missing:30});
 assert.equal(healingPoolTargetRecovery({combat:{currentHp:40,maxHp:40}},{linkedCharacterId:'hero'},700).recovered,0);
 assert.equal(healingPoolTargetRecovery({combat:{currentHp:0,maxHp:40}},{linkedCharacterId:'hero'},0).recovered,0);
 assert.equal(healingPoolTargetRecovery({combat:{currentHp:0,maxHp:40}},{linkedCharacterId:'hero'},1).recovered,1);
 assert.equal(healingPoolTargetRecovery({combat:{currentHp:30,maxHp:40}},{linkedCharacterId:'hero',spellForm:{id:'form'},currentHp:5,maxHp:11},10).recovered,6);
 for(const state of [{},{currentHp:null,maxHp:40},{currentHp:41,maxHp:40},{currentHp:'10 HP',maxHp:40}])assert.equal(healingPoolTargetRecovery({combat:state},{linkedCharacterId:'hero'},10).needsReview,true);
});

test('ordinary healing rejects known death across canonical states and unknown zero-HP creatures need DM facts',async()=>{
 const {isKnownDeadCreature:dead,getHealingEligibility:eligible}=await import('../spells/spellHealingEligibility.js'),{applyGameplayAction}=await import('../characterSheet/gameplayState.js');
 for(const actor of [{dead:true},{combat:{dead:true}},{spellcasting:{dead:true},combat:{}},{combat:{deathSaves:{failures:3}}},{conditions:['Dead']},{combat:{conditions:['dead']}},{combat:{conditions:['  Dead  ']}}]){assert.equal(dead(actor),true);assert.equal(eligible(actor,{currentHp:0},{targetLiving:'living'}).eligible,false);}
 assert.equal(eligible({spellcasting:{}},{linkedMonsterId:'m',currentHp:0}).needsLivingReview,true);assert.equal(eligible({spellcasting:{}},{linkedMonsterId:'m',currentHp:0},{targetLiving:'dead'}).eligible,false);assert.equal(eligible({spellcasting:{}},{linkedMonsterId:'m',currentHp:0},{targetLiving:'living'}).eligible,true);
 assert.equal(eligible({type:'undead'},{linkedMonsterId:'m',currentHp:0},{},{healingExcludedCreatureTypes:['undead']}).needsReview,false);assert.equal(eligible({type:' undead '},{linkedMonsterId:'m',currentHp:10},{},{healingExcludedCreatureTypes:['undead']}).eligible,false);
 const character={combat:{currentHp:0,maxHp:40,deathSaves:{successes:0,failures:3}}},result=applyGameplayAction(character,{type:'heal',amount:10});assert.equal(result.changed,false);assert.match(result.message,/dead creature/);assert.equal(character.combat.currentHp,0);assert.equal(character.combat.deathSaves.failures,3);
});

test('pool validation also checks complete signed dice and avoids prototype-shaped target collisions',()=>{
 const r=request({targets:[{tokenId:'__proto__'},{tokenId:'constructor'}]}),decisions=JSON.parse('{"__proto__":{"healingAllocation":100},"constructor":{"healingAllocation":200}}'),allocation=getHealingPoolAllocation(r,decisions);assert.equal(allocation.allocations.__proto__,100);assert.equal(allocation.allocations.constructor,200);assert.equal(allocation.remaining,400);
 for(const healing of [[{formula:'1d4 + 4',total:7,rolls:[4]}],[{formula:'100000 + 1',total:100001,rolls:[]}],[{formula:'1d4',total:3,rolls:[3,1]}]])assert.equal(validHealingPoolCapture(request({healing})),false);
 assert.equal(validHealingPoolCapture(request({healing:[{formula:'2d4 - 9',total:0,rolls:[1,4]}]})),true);
});

test('older whole-number HP strings remain usable but explicit unknown HP never borrows a stale mirror',async()=>{
 const {getHealingEligibility}=await import('../spells/spellHealingEligibility.js'),{applyGameplayAction}=await import('../characterSheet/gameplayState.js');assert.equal(healingPoolTargetRecovery({combat:{currentHp:'10',maxHp:'40'}},{linkedCharacterId:'hero',currentHp:1,maxHp:2},25).recovered,25);
 for(const actor of [{combat:{currentHp:null,maxHp:40}},{combat:{currentHp:10,maxHp:null}},{combat:{currentHp:'unknown',maxHp:40}}]){const before=structuredClone(actor);assert.equal(getHealingEligibility(actor).needsReview,true);const result=applyGameplayAction(actor,{type:'heal',amount:10});assert.equal(result.changed,false);assert.deepEqual(actor,before);}
 assert.equal(healingPoolTargetRecovery({}, {linkedMonsterId:'m',currentHp:null,maxHp:40,hp:{current:10,maximum:40}},10).needsReview,true);
 const actor={combat:{currentHp:'10',maxHp:'40'}};assert.equal(applyGameplayAction(actor,{type:'heal',amount:5}).changed,true);assert.equal(actor.combat.currentHp,15);
});

test('malformed saved healing restrictions require review instead of breaking result rendering',async()=>{
 const {getHealingEligibility}=await import('../spells/spellHealingEligibility.js'),{validSpellTargetRules}=await import('../spells/spellConditionRules.js');for(const value of ['undead',{},false]){assert.equal(validSpellTargetRules({healingExcludedCreatureTypes:value}),false);assert.equal(getHealingEligibility({creatureType:'humanoid'},{},{},{healingExcludedCreatureTypes:value}).needsReview,true);}assert.equal(validSpellTargetRules({healingExcludedCreatureTypes:['undead','construct']}),true);
});

test('healing exclusions require explicit unknown-type review and reject stale facts',async()=>{
 const {getHealingEligibility:eligible}=await import('../spells/spellHealingEligibility.js'),rules={healingExcludedCreatureTypes:['undead','construct']},actor={combat:{currentHp:5,maxHp:20}};
 assert.equal(eligible(actor,{linkedCharacterId:'hero'},{},rules).needsCreatureType,true);
 assert.equal(eligible(actor,{linkedCharacterId:'hero'},{targetCreatureType:'humanoid'},rules).eligible,true);
 assert.match(eligible(actor,{linkedCharacterId:'hero'},{targetCreatureType:'humanoid'},rules).reviewNote,/DM confirmed.*humanoid/);
 assert.equal(eligible(actor,{linkedCharacterId:'hero'},{targetCreatureType:'undead'},rules).eligible,false);
 assert.equal(eligible({...actor,creatureType:'construct'},{linkedCharacterId:'hero'},{targetCreatureType:'humanoid'},rules).needsCreatureType,true);
 assert.equal(eligible({...actor,creatureType:'construct'},{linkedCharacterId:'hero'},{},rules).eligible,false);
 assert.equal(eligible({...actor,species:{creatureType:' Fey '}},{linkedCharacterId:'hero'},{},rules).eligible,true);
 assert.equal(eligible(actor,{linkedCharacterId:'hero'},{},{}).eligible,true);
 assert.equal(eligible({...actor,type:'character',species:{creatureType:'construct'}},{linkedCharacterId:'hero'},{},rules).needsReview,false);
 assert.equal(eligible({...actor,type:'character',species:{creatureType:'construct'}},{linkedCharacterId:'hero'},{},rules).eligible,false);
 assert.equal(eligible({...actor,creatureType:null},{linkedCharacterId:'hero',creatureType:'humanoid'},{},rules).needsCreatureType,true);
 const monster={spellcasting:{}},token={linkedMonsterId:'m',currentHp:0,maxHp:20};
 assert.equal(eligible(monster,token,{targetCreatureType:'humanoid'},rules).needsLivingReview,true);
 assert.equal(eligible(monster,token,{targetCreatureType:'humanoid',targetLiving:'living'},rules).eligible,true);
 assert.match(eligible(monster,token,{targetCreatureType:'humanoid',targetLiving:'living'},rules).reviewNote,/humanoid.*0 HP/);
});
