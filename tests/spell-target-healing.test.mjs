import test from 'node:test';
import assert from 'node:assert/strict';
import {applySpellTargetHealing} from '../spells/spellTargetHealing.js';
const character=()=>({combat:{currentHp:0,maxHp:20,stable:true,deathSaves:{successes:1,failures:1}}});
const hero=()=>({id:'hero',linkedCharacterId:'patient',currentHp:0,maxHp:20});
test('one healing path caps character HP, synchronizes its token and clears the prior zero-HP episode',()=>{
 const actor=character(),token=hero(),result=applySpellTargetHealing({actor,actorKind:'characters',token},25);assert.equal(result.healing,20);assert.equal(actor.combat.currentHp,20);assert.equal(token.currentHp,20);assert.equal(actor.combat.stable,false);assert.deepEqual(actor.combat.deathSaves,{successes:0,failures:0});assert.equal(applySpellTargetHealing({actor,actorKind:'characters',token},1).healing,0);
});
test('known death and active healing prevention cannot be bypassed by another healing source',()=>{
 const actor=character(),token=hero();actor.combat.deathSaves.failures=3;assert.equal(applySpellTargetHealing({actor,actorKind:'characters',token},1).status,'ineligible');actor.combat.deathSaves.failures=0;const block={id:'block',name:'Chill Touch',modifiers:[{kind:'healing-restriction',mode:'restricted'}],duration:{mode:'world-time',expiresAtWorldTime:106}};assert.equal(applySpellTargetHealing({actor,actorKind:'characters',token,effects:[block],context:{worldTime:100}},1).status,'blocked');assert.equal(actor.combat.currentHp,0);assert.equal(applySpellTargetHealing({actor,actorKind:'characters',token,effects:[block],context:{worldTime:106}},1).healing,1);
});
test('monster healing uses the live token pool and requires a living decision at zero HP',()=>{
 const actor={spellcasting:{stable:true,deathSaves:{successes:1,failures:1}}},token={linkedMonsterId:'patient',currentHp:0,maxHp:12};assert.throws(()=>applySpellTargetHealing({actor,actorKind:'monsters',token},1),error=>error.code==='healing-life-review-required');assert.equal(applySpellTargetHealing({actor,actorKind:'monsters',token,decision:{targetLiving:'dead'}},1).healing,0);assert.equal(applySpellTargetHealing({actor,actorKind:'monsters',token,decision:{targetLiving:'living'}},1).healing,1);assert.equal(actor.spellcasting.stable,false);assert.deepEqual(actor.spellcasting.deathSaves,{successes:0,failures:0});
});
test('a form heals its own HP without changing original-body HP, while a depleted form must revert first',()=>{
 const logicalActor=character(),actor={spellcasting:{}},token={linkedMonsterId:'form',spellForm:{id:'form'},currentHp:3,maxHp:11};logicalActor.combat.activeSpellForm={id:'form'};assert.equal(applySpellTargetHealing({actor,actorKind:'monsters',token,logicalActor},4).nextHp,7);assert.equal(logicalActor.combat.currentHp,0);token.currentHp=0;assert.throws(()=>applySpellTargetHealing({actor,actorKind:'monsters',token,logicalActor},1),error=>error.code==='healing-form-review-required');assert.throws(()=>applySpellTargetHealing({actor:logicalActor,actorKind:'characters',token:hero()},1),error=>error.code==='healing-form-review-required');
});
test('unknown and malformed HP or amounts are rejected before any mutation',()=>{
 const actor=character(),token=hero();for(const value of [-1,NaN,1.5,1440001])assert.throws(()=>applySpellTargetHealing({actor,actorKind:'characters',token},value),/target and amount/);actor.combat.currentHp=21;assert.throws(()=>applySpellTargetHealing({actor,actorKind:'characters',token},1),/known current/);assert.equal(token.currentHp,0);
});
test('ordinary healing still supports a public token with known HP and no linked actor',()=>{
 const token={currentHp:1,maxHp:12};assert.equal(applySpellTargetHealing({actorKind:'monsters',token},4).nextHp,5);assert.equal(token.currentHp,5);
});
