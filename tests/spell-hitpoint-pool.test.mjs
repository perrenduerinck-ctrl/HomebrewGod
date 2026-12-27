import test from 'node:test';
import assert from 'node:assert/strict';
import {LEVEL_ONE_HIT_POINT_PROFILES as profiles} from '../data/levelOneHitPointProfiles.js';
import {validHitPointPoolProfile,captureHitPointPool,validHitPointPoolCapture,hitPointPoolFormula,hitPointPoolEligibility,allocateHitPointPool} from '../spells/spellHitPointPool.js';
const sleepFacts={creatureType:'humanoid',unconscious:false,charmImmune:false,magicalSleepImmune:false};
const yes=()=>hitPointPoolEligibility(profiles.sleep,sleepFacts);
const target=(id,hp,extra={})=>({tokenId:id,characterId:id,currentHp:hp,eligibility:yes(),...extra});
const capture=(total=10)=>{const value=captureHitPointPool(profiles.sleep,1,{random:()=>0});value.roll.rolls=[total-4,1,1,1,1];value.roll.total=total;assert(validHitPointPoolCapture(value));return value;};
test('Sleep and Color Spray retain their distinct base dice and shared two-die upcasting',()=>{
 assert(validHitPointPoolProfile(profiles.sleep));assert.equal(hitPointPoolFormula(profiles.sleep,1),'5d8');assert.equal(hitPointPoolFormula(profiles.sleep,9),'21d8');assert.equal(hitPointPoolFormula(profiles['color-spray'],1),'6d10');assert.equal(hitPointPoolFormula(profiles['color-spray'],4),'12d10');assert.throws(()=>hitPointPoolFormula(profiles.sleep,0),/selected slot/);
});
test('pool rolls are saved rather than damage and validate every die, total, formula and profile version',()=>{
 const saved=captureHitPointPool(profiles.sleep,3,{random:()=>.5});assert.equal(saved.roll.formula,'9d8');assert.equal(saved.roll.total,45);assert.equal(saved.damage,undefined);assert(validHitPointPoolCapture(saved));for(const change of [v=>v.roll.total++,v=>v.roll.rolls[0]=9,v=>v.slotLevel=2,v=>v.profile.version=99,v=>v.extra=true]){const bad=structuredClone(saved);change(bad);assert.equal(validHitPointPoolCapture(bad),false);}assert.throws(()=>captureHitPointPool(profiles.sleep,1,{random:()=>1}),/dice source/);
});
test('Sleep excludes unconscious, undead, charm-immune and magical-sleep-immune creatures without spending the pool',()=>{
 for(const changed of [{unconscious:true},{creatureType:'undead'},{charmImmune:true},{magicalSleepImmune:true}])assert.equal(hitPointPoolEligibility(profiles.sleep,{...sleepFacts,...changed}).eligible,false);const plan=allocateHitPointPool(capture(),[target('immune',1,{eligibility:hitPointPoolEligibility(profiles.sleep,{...sleepFacts,charmImmune:true})}),target('other',8)]);assert.equal(plan.spent,8);assert.equal(plan.allocations.find(row=>row.tokenId==='immune').spent,0);
});
test('unknown relevant facts require a DM ruling while an established exclusion needs no invented extra facts',()=>{
 assert.equal(hitPointPoolEligibility(profiles.sleep,{unconscious:false}).needsReview,true);assert.equal(hitPointPoolEligibility(profiles.sleep,{creatureType:'undead'}).eligible,false);assert.throws(()=>allocateHitPointPool(capture(),[target('unknown',3,{eligibility:hitPointPoolEligibility(profiles.sleep,{unconscious:false})})]),/eligibility facts/);
});
test('Color Spray checks unconsciousness and actual sight without borrowing Sleep immunities',()=>{
 const profile=profiles['color-spray'];assert.equal(hitPointPoolEligibility(profile,{unconscious:false,canSee:true,charmImmune:true,creatureType:'undead'}).eligible,true);assert.equal(hitPointPoolEligibility(profile,{unconscious:false,canSee:false}).eligible,false);assert.equal(hitPointPoolEligibility(profile,{unconscious:false}).needsReview,true);
});
test('the whole current-HP roster is sorted before allocation and no creature receives partial HP treatment',()=>{
 const rows=[target('large',9),target('small',3),target('middle',5)],before=structuredClone(rows),plan=allocateHitPointPool(capture(),rows);assert.deepEqual(rows,before);assert.deepEqual(plan.allocations.map(row=>[row.tokenId,row.status,row.spent]),[['small','affected',3],['middle','affected',5],['large','insufficient-pool',0]]);assert.equal(plan.remaining,2);assert.equal(plan.spent,8);
});
test('a boundary tie requires an explicit DM order; lexical IDs cannot secretly choose the victim',()=>{
 const rows=[target('a',6),target('b',6)];assert.throws(()=>allocateHitPointPool(capture(),rows),/tie order/);const plan=allocateHitPointPool(capture(),rows,{tieOrder:['characters:b','characters:a']});assert.equal(plan.allocations[0].tokenId,'b');assert.equal(plan.allocations[0].status,'affected');assert.equal(plan.allocations[1].status,'insufficient-pool');assert.equal(plan.remaining,4);assert.throws(()=>allocateHitPointPool(capture(),rows,{tieOrder:['characters:b']}),/every eligible creature/);
});
test('ties that cannot change who is affected do not demand unnecessary DM input',()=>{
 const all=allocateHitPointPool(capture(),[target('a',4),target('b',4)]);assert.equal(all.spent,8);const none=allocateHitPointPool(capture(),[target('a',20),target('b',20)]);assert.equal(none.spent,0);assert(none.allocations.every(row=>row.status==='insufficient-pool'));
});
test('character aliases are one creature and inconsistent current snapshots stop the entire plan',()=>{
 const rows=[target('a',6),target('alias',6,{characterId:'a'})],plan=allocateHitPointPool(capture(),rows);assert.equal(plan.allocations.length,1);assert.equal(plan.spent,6);assert.deepEqual(plan.allocations[0].aliasTokenIds,['a','alias']);assert.throws(()=>allocateHitPointPool(capture(),[rows[0],{...rows[1],currentHp:5}]),/disagree/);
});
test('two physical monsters sharing a library template remain independently eligible and wounded',()=>{
 const rows=[target('wolf-a',3,{characterId:'',monsterId:'wolf'}),target('wolf-b',6,{characterId:'',monsterId:'wolf'})],plan=allocateHitPointPool(capture(),rows);assert.equal(plan.allocations.length,2);assert.equal(plan.spent,9);assert.deepEqual(plan.allocations.map(row=>row.targetKey),['token:wolf-a','token:wolf-b']);
});
test('bad HP, duplicate tokens, mixed actor roles and oversize groups reject before an outcome exists',()=>{
 for(const rows of [[target('a',NaN)],[target('a',-1)],[target('a',2.5)],[target('a',1),target('a',1)],[target('a',2,{monsterId:'also-monster'})],[target('a',2,{characterId:'invalid/id',monsterId:''})],[target('a',2,{characterId:'',monsterId:'invalid/id'})],Array.from({length:25},(_,i)=>target('actor-'+i,i))])assert.throws(()=>allocateHitPointPool(capture(),rows),/Review|Confirm/);
});
test('a conscious zero-HP creature can cost zero; excluded unknown HP never guesses a numeric value',()=>{
 const plan=allocateHitPointPool(capture(),[target('zero',0),target('other',7),target('excluded',null,{eligibility:{eligible:false,needsReview:false,reason:'DM confirmed magical-sleep immunity.'}})]);assert.equal(plan.allocations[0].status,'affected');assert.equal(plan.spent,7);assert.equal(plan.remaining,3);
});
