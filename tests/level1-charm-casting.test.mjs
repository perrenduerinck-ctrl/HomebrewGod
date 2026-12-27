import test from 'node:test';
import assert from 'node:assert/strict';
import {levelOneMemory} from './fixtures/level1-playability.mjs';
import {createSpellOutcomeRequest,isSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {getSpellBehavior,getSpellBehaviorSpec} from '../spells/spellBehaviorPresets.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
const metrics={width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5};
function fixture(id='charm-person',slotLevel=1){const f=levelOneMemory(id,{slotLevel});return {...f,create:(extra={})=>f.create({target:{affectedTokens:[f.target],linkedPrimaryTargetId:f.target.id},areaMetrics:metrics,...extra})};}
for(const id of ['charm-person','animal-friendship'])for(const level of [1,2])test(id+' actual canonical level '+level+' casting captures its rules and pays only one class slot/action',async()=>{
 const f=fixture(id,level),r=f.create();assert.deepEqual(getSpellBehavior(f.spell).errors,[]);assert(isSpellOutcomeRequest(r));assert.equal(r.charm.profile.durationSeconds,id==='charm-person'?3600:86400);assert.equal(r.targetLimit.maximum,level);assert.equal(r.maxTargets,level);assert.equal(r.linkedTargets.version,id==='charm-person'?3:2);assert.equal(f.slot.castingSourceId,id==='animal-friendship'?'druid':'wizard');await f.pay(r);assert.equal(f.read('characters','caster').magic.slotUsage.normal[level],1);assert.equal(f.read('combatTurns','caster-token').actionsRemaining,0);assert.equal(f.read('characters','caster').combat.concentration||null,null);await assert.rejects(f.pay(r),/already|Action/);assert.equal(f.read('characters','caster').magic.slotUsage.normal[level],1);
});
test('the original charm duration starts at actual payment, without mutating its earlier preview',async()=>{
 const f=fixture(),r=f.create();assert.equal(r.castingContext.worldTime,100);f.read().worldTime=150;await f.pay(r);assert.equal(f.read('characters','caster').combat.spellOutcomes[0].castingContext.worldTime,150);assert.equal(r.castingContext.worldTime,100);
});
test('dropped profiles, changed target limits and duration cannot spend a canonical charm resource',async()=>{
 for(const mutate of [r=>delete r.charm,r=>r.charm.version=99,r=>r.charm.profile.awarenessOnEnd=false,r=>r.targetLimit.maximum=9,r=>r.conditions[0].duration.value=2]){const f=fixture(),r=f.create();mutate(r);await assert.rejects(f.pay(r),/charm|target|duration|results request/i);assert.equal(f.read('characters','caster').magic.slotUsage,undefined);assert.equal(f.read('characters','caster').combat.spellOutcomes.length,0);}
});
test('fresh linked-target reads reject a moved target before paying or writing the actual cast',async()=>{
 const f=fixture(),r=f.create();f.read('tokens','target-token').x+=1;await assert.rejects(f.pay(r),/moved|elevation/);assert.equal(f.read('characters','caster').magic.slotUsage,undefined);assert.equal(f.read('characters','caster').combat.spellOutcomes.length,0);
});
test('a new charm cannot apply its condition without a reviewed creature/sensory/fighting result',()=>{
 const f=fixture(),r=f.create();assert.throws(()=>getSpellTargetAmounts(r,f.target.id,{[f.target.id]:{outcome:'failed-save'}},f.read('characters','enemy'),f.target),/Review the actual charm/);
});
test('named custom copies retain the isolated charm profile through normal canonical payment',()=>{
 const f=fixture(),spec=getSpellBehaviorSpec(f.spell),copy={...f.spell,id:'custom-acquaintance',name:'Custom acquaintance',behavior:spec},actor=structuredClone(f.read('characters','caster')),source=actor.magic.spellSources[0];source.selectedSpellIds=[copy.id];source.spellStates={[copy.id]:{known:true,prepared:true}};const slot=getCharacterSpellSlotOptions(actor,copy).find(row=>row.kind==='normal'&&row.level===1);assert(slot);const r=createSpellOutcomeRequest({id:'custom-cast',spell:copy,slot,casterToken:f.caster,tokens:[f.caster,f.target],target:{affectedTokens:[f.target],linkedPrimaryTargetId:f.target.id},areaMetrics:metrics,castingContext:{worldTime:100,initiative:f.read().initiativeState}}),paid=applyConfirmedSpellCast(actor,copy,{...slot,outcomeRequest:r},{worldTime:100});assert.equal(paid.combat.spellOutcomes[0].spellId,copy.id);assert.deepEqual(paid.combat.spellOutcomes[0].charm.profile,spec.params.charm);assert.equal(paid.magic.slotUsage.normal[1],1);
});
test('already-paid untyped charm declarations stay readable without reconstructing the new rules',()=>{
 const f=fixture(),old={...f.spell,behavior:{version:1,presets:['condition-on-save'],params:{conditions:[{id:'charmed',when:'failed-save'}],allowedCreatureTypes:['humanoid']}}},r=createSpellOutcomeRequest({id:'old-cast',spell:old,slot:f.slot,casterToken:f.caster,tokens:[f.caster,f.target],target:{affectedTokens:[f.target]},castingContext:{worldTime:100,initiative:f.read().initiativeState}});assert(isSpellOutcomeRequest(r));assert.equal(r.charm,undefined);const result=getSpellTargetAmounts(r,f.target.id,{[f.target.id]:{outcome:'failed-save'}},f.read('characters','enemy'),f.target);assert.deepEqual(result.conditions,['charmed']);assert.equal(r.linkedTargets,undefined);
});
test('the preset rejects mixed or altered charm rules instead of silently compiling incomplete semantics',()=>{
 const f=fixture(),base=getSpellBehaviorSpec(f.spell);for(const patch of [{modifiers:[{kind:'ac',mode:'bonus',value:2}]},{allowedCreatureTypes:['beast']},{targets:{baseCount:2,baseLevel:1,perSlot:1}},{linkedTargets:{...base.params.linkedTargets,allPairsWithinRange:false}}]){const spec={...base,params:{...base.params,...patch}};assert(getSpellBehavior({...f.spell,behavior:spec}).errors.length>0);}
});
