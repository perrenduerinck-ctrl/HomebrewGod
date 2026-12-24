import {getSpellBehaviorSpec} from '../spells/spellBehaviorPresets.js';
import {clearEndedEffectReferences} from '../effects/conditionSourceRules.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {validSpellOutcomeProtocol} from '../spells/spellOutcomeProtocol.js';
import {validSpellOutcomeProtocol as publishedProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';
import {castInterruptionSignature} from '../combat/castInterruptions.js';
import {applySpellTargetHealing} from '../spells/spellTargetHealing.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {getHealingBlockReason,getHealingBlockState,summarizeHealingBlock} from '../effects/healingRules.js';
const first={id:'first',linkedMonsterId:'ogre',currentHp:5,maxHp:20},second={...first,id:'second'};
const block={id:'touch',name:'Chill Touch',sourceId:'caster',targetTokenId:'first',duration:{mode:'world-time',expiresAtWorldTime:106},spell:{id:'chill-touch',targetActorKey:'monsters:ogre'},modifiers:[{kind:'healing-restriction',mode:'restricted'}]};
const actor=summary=>({spellcasting:{spellHealingBlocks:{touch:summary}}});

test('new healing summaries retain the physical affected token',()=>{
 assert.equal(summarizeHealingBlock(block).targetTokenId,'first');
});
test('a scoped monster summary blocks its own copy without blocking a different copy',()=>{
 const value=actor({...summarizeHealingBlock(block),targetTokenId:'first'});
 assert.match(getHealingBlockReason(value,{token:first,context:{worldTime:100}}),/Chill Touch/);
 assert.equal(getHealingBlockReason(value,{token:second,context:{worldTime:100}}),'');
});
test('a legacy summary is resolved from its real source effect rather than a copied token mirror',()=>{
 const summary={...summarizeHealingBlock(block)};delete summary.targetTokenId;
 assert.equal(getHealingBlockReason(actor(summary),{token:{...second,effectConditions:{touch:'spell-rider'}},context:{worldTime:100},knownEffects:[block]}),'');
 assert.match(getHealingBlockReason(actor(summary),{token:first,context:{worldTime:100},knownEffects:[block]}),/Chill Touch/);
});
test('foreign effect records do not block another physical creature',()=>{
 assert.equal(getHealingBlockReason({}, {token:second,context:{worldTime:100},effects:[block]}),'');
});
test('an unexpired legacy monster summary without verifiable scope needs review instead of a definite block',()=>{
 const summary={...summarizeHealingBlock(block)};delete summary.targetTokenId;
 assert.match(getHealingBlockReason(actor(summary),{token:first,context:{worldTime:100}}),/review/i);
 assert.equal(getHealingBlockReason(actor(summary),{token:first,context:{worldTime:106}}),'');
});
test('ordinary character healing keeps actor protection across aliases and without a supplied token',()=>{
 const summary={...summarizeHealingBlock(block),spell:{id:'chill-touch',targetActorKey:'characters:hero'}},character={combat:{spellHealingBlocks:{touch:summary}}};
 assert.match(getHealingBlockReason(character,{context:{worldTime:100}}),/Chill Touch/);
 assert.match(getHealingBlockReason(character,{token:{id:'alias',linkedCharacterId:'hero'},context:{worldTime:100}}),/Chill Touch/);
 assert.equal(getHealingBlockReason(character,{context:{worldTime:106}}),'');
});

test('uncertain block scope is a review state and cannot heal or consume an event as a definite block',()=>{
 const summary={...summarizeHealingBlock(block)};delete summary.targetTokenId;const value=actor(summary),token={...first},before=structuredClone({value,token});
 const review=getHealingBlockState(value,{token,context:{worldTime:100}});assert.equal(review.blocked,false);assert.equal(review.needsReview,true);
 assert.throws(()=>applySpellTargetHealing({actor:value,actorKind:'monsters',token,context:{worldTime:100,tokenId:'first'}},3),error=>error.code==='healing-review-required');assert.deepEqual({value,token},before);
 const definite=getHealingBlockState(value,{token,knownEffects:[block],context:{worldTime:100}});assert.equal(definite.blocked,true);assert.equal(definite.needsReview,false);
});

test('fresh inactive proof and current source edits override a stale physical summary',()=>{
 const value=actor(summarizeHealingBlock(block));assert.equal(getHealingBlockState(value,{token:first,inactiveEffectIds:['touch'],context:{worldTime:100}}).reason,'');
 assert.equal(getHealingBlockState(value,{token:first,knownEffects:[{...block,modifiers:[]}],context:{worldTime:100}}).reason,'');
 const ambiguous={...summarizeHealingBlock(block)};delete ambiguous.targetTokenId;value.spellcasting.spellHealingBlocks.older={...ambiguous,id:'older'};assert.equal(getHealingBlockState(value,{token:first,context:{worldTime:100}}).blocked,true);
});

test('missing or malformed physical identities cannot bypass a scoped healing block',()=>{
 const value=actor(summarizeHealingBlock(block)),token={linkedMonsterId:'ogre',currentHp:5,maxHp:20};assert(getHealingBlockState(value,{token,context:{worldTime:100}}).needsReview);
 assert.throws(()=>applySpellTargetHealing({actor:value,actorKind:'monsters',token,context:{worldTime:100,tokenId:7}},3),error=>error.code==='healing-review-required');
 const malformed=actor({...summarizeHealingBlock(block),targetTokenId:7});assert(getHealingBlockState(malformed,{token:first,context:{worldTime:100}}).needsReview);
});

test('actual document metadata supplies the physical binding without adding an ID to saved token data',()=>{
 const value=actor(summarizeHealingBlock(block)),token={linkedMonsterId:'ogre',currentHp:5,maxHp:20};
 const result=applySpellTargetHealing({actor:value,actorKind:'monsters',token,context:{worldTime:100,tokenId:'second'},knownEffects:[block]},3);assert.equal(result.healing,3);assert.equal(token.currentHp,8);assert.equal(token.id,undefined);
});

test('character-owned blocks follow their original creature into a new physical form',()=>{
 const value={combat:{spellHealingBlocks:{touch:{...summarizeHealingBlock(block),spell:{id:'chill-touch',targetActorKey:'characters:hero'}}}}},form={id:'new-form',linkedMonsterId:'wolf',spellForm:{id:'wolf',originalActorKind:'characters',originalActorId:'hero'}};
 assert.equal(getHealingBlockState(value,{token:form,context:{worldTime:100}}).blocked,true);
});

for(const [spellId,schema]of [['cure-wounds',1],['false-life',2],['mass-heal',3],['mind-sliver',4]])test('physical scope negotiates '+(['mass-heal','mind-sliver'].includes(spellId)?'legacy '+spellId:spellId)+' without changing its existing result shape',()=>{
 const original=getDefaultSpellById(spellId),previous=spellId==='mind-sliver'?{...original,behavior:getSpellBehaviorSpec(original)}:original;if(previous!==original)delete previous.behavior.params.targetLimit;
 const spell=spellId==='mass-heal'?{...original,behavior:{version:1,presets:['healing-pool','restoration'],params:{maxTargets:24,healingPool:{version:1,allocation:'per-target',restoration:'healed-targets'},removesConditions:['blinded','deafened'],healingExcludedCreatureTypes:['undead','construct']}}}:previous,caster=spellId==='false-life'?first:{id:'caster',linkedCharacterId:'healer'},request=createSpellOutcomeRequest({id:'scope-'+spellId,spell,slot:{level:spell.level,spellcastingModifier:0,spellSaveDc:15},casterToken:caster,tokens:[first],target:{affectedTokens:[first]},castingContext:{worldTime:100},random:()=>0});
 assert(request);assert.equal(request.schemaVersion,schema);assert.equal(request.targetScopeVersion,1);assert(request.capabilities.includes('physical-target-scope-v1'));assert(isSpellOutcomeRequest(request));assert(validSpellOutcomeProtocol(request));assert.equal(publishedProtocol(request),false);
 const legacy=structuredClone(request);if(spellId==='false-life'){delete legacy.selfOnlyVersion;legacy.capabilities=legacy.capabilities.filter(cap=>cap!=='self-only-v1');}delete legacy.targetScopeVersion;legacy.capabilities=legacy.capabilities.filter(cap=>cap!=='physical-target-scope-v1');if(spellId==='mind-sliver'){delete legacy.turnTimingVersion;legacy.capabilities=legacy.capabilities.filter(cap=>cap!=='rider-turn-timing-v1');}if(!legacy.capabilities.length)delete legacy.capabilities;assert(publishedProtocol(legacy));assert(validSpellOutcomeProtocol(legacy));assert(isSpellOutcomeRequest(legacy));assert.notEqual(castInterruptionSignature(request),castInterruptionSignature(legacy));
 for(const change of [row=>row.targetScopeVersion=99,row=>row.capabilities=row.capabilities.filter(cap=>cap!=='physical-target-scope-v1'),row=>delete row.targetScopeVersion]){const invalid=structuredClone(request);change(invalid);assert.equal(validSpellOutcomeProtocol(invalid),false);}
});

test('legacy combat-state restrictions are retained alongside the current monster state',()=>{
 const value={combat:{spellHealingBlocks:{touch:summarizeHealingBlock(block)}},spellcasting:{}};assert(getHealingBlockState(value,{token:first,context:{worldTime:100}}).blocked);assert.equal(getHealingBlockState(value,{token:second,context:{worldTime:100}}).reason,'');
});

test('a unique saved binding resolves duplicate legacy summaries while conflicting bindings need review',()=>{
 const legacy={...summarizeHealingBlock(block)};delete legacy.targetTokenId;const value={combat:{spellHealingBlocks:{touch:legacy}},spellcasting:{spellHealingBlocks:{touch:summarizeHealingBlock(block)}}};
 assert.equal(getHealingBlockState(value,{token:second,context:{worldTime:100}}).reason,'');assert(getHealingBlockState(value,{token:first,context:{worldTime:100}}).blocked);
 value.combat.spellHealingBlocks.touch.targetTokenId='second';assert(getHealingBlockState(value,{token:second,context:{worldTime:100}}).needsReview);assert.equal(getHealingBlockState(value,{token:second,knownEffects:[block],context:{worldTime:100}}).reason,'');
});

test('ending one effect clears its references in both states and preserves unrelated legacy data',()=>{
 const value={combat:{legacyDetails:{kept:true},conditions:['poisoned'],effectConditions:{touch:'spell-rider',other:'poisoned'},spellHealingBlocks:{touch:summarizeHealingBlock(block)}},spellcasting:{effectConditions:{touch:'spell-rider',keep:'blinded'},spellHealingBlocks:{touch:summarizeHealingBlock(block)}}};
 assert.deepEqual(clearEndedEffectReferences(value,['touch']),['combat','spellcasting']);assert.deepEqual(value.combat.effectConditions,{other:'poisoned'});assert.deepEqual(value.spellcasting.effectConditions,{keep:'blinded'});assert.deepEqual(value.combat.spellHealingBlocks,{});assert.deepEqual(value.spellcasting.spellHealingBlocks,{});assert.deepEqual(value.combat.conditions,['poisoned']);assert.deepEqual(value.combat.legacyDetails,{kept:true});
});

test('canonical Mass Heal negotiates both physical scope and complete disease recovery',()=>{
 const request=createSpellOutcomeRequest({id:'new-recovery-scope',spell:getDefaultSpellById('mass-heal'),slot:{level:9},casterToken:{id:'caster',linkedCharacterId:'healer'},tokens:[first],target:{affectedTokens:[first]},castingContext:{worldTime:100}});
 assert.equal(request.schemaVersion,4);assert(request.capabilities.includes('physical-target-scope-v1'));assert(request.capabilities.includes('disease-recovery-v1'));assert(isSpellOutcomeRequest(request));assert.equal(publishedProtocol(request),false);const withoutScope=structuredClone(request);delete withoutScope.targetScopeVersion;withoutScope.capabilities=withoutScope.capabilities.filter(cap=>cap!=='physical-target-scope-v1');assert(isSpellOutcomeRequest(withoutScope));assert.equal(publishedProtocol(withoutScope),false);
});

test('new target-count contracts are rejected by the published protocol even without physical-scope extensions',()=>{
 const target={id:'patient',linkedCharacterId:'patient'},request=createSpellOutcomeRequest({id:'count-protocol',spell:getDefaultSpellById('fire-bolt'),slot:{kind:'cantrip',level:0,spellAttackBonus:5},casterToken:{id:'caster',linkedCharacterId:'healer'},tokens:[target],target:{affectedTokens:[target]},random:()=>0});assert.deepEqual(request.capabilities,['target-limit-v1']);assert.equal(request.targetScopeVersion,undefined);assert(isSpellOutcomeRequest(request));assert(validSpellOutcomeProtocol(request));assert.equal(publishedProtocol(request),false);
});
