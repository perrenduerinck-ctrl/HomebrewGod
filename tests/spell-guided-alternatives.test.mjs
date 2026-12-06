import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createIndependentSpellCopy} from '../spells/spellCreator.js';
import {normalizeHomebrewSpell,homebrewSpellToCharacterCopy} from '../spells/spellModel.js';
import {getSpellBehavior,validateSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {validSpellGuidedAlternatives,getSpellGuidedAlternative,isHarmfulGuidedAlternative} from '../spells/spellGuidedAlternatives.js';
import {canDeclareGuidedSpell,createGuidedSpellCast,isGuidedSpellCast,assertGuidedSpellPayment,decideGuidedSpellCast} from '../spells/guidedSpellCasts.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {createCastInterruption,resolveCastFrame,assertCastInterruptionReleased} from '../combat/castInterruptions.js';
import {applyConfirmedSpellCast,getCharacterSpellSlotOptions} from '../combat/characterCombatCommands.js';
import {applyConfirmedMonsterSpellCast,resolveMonsterSpellcastingStats} from '../combat/monsterSpellcasting.js';
const profile=()=>({version:1,alternatives:[{id:'plant-object',label:'Plant object (DM)',targetKind:'object',instructions:'The DM checks magical or nonmagical plant rules and records its result.',prompts:['Which plant object is targeted?','Is it magical, and which save or damage rules apply?']}]});
function definition(){return {...createIndependentSpellCopy(getDefaultSpellById('blight')),id:'copied-blight',name:'Copied Blight',behavior:{version:1,presets:['save-damage'],params:{excludedCreatureTypes:['undead','construct'],maxTargets:1,targetTypeEffects:{version:1,rules:[{creatureTypes:['plant'],saveMode:'disadvantage',maximizeDamage:true}]},guidedAlternatives:profile()}}};}
const option=()=>({kind:'normal',level:4,sourceId:'',castingSourceId:'wizard-main'});
const args=()=>({id:'plant-cast',spell:definition(),alternativeId:'plant-object',source:{kind:'characters',id:'wizard'},sourceToken:{id:'caster',linkedCharacterId:'wizard',sceneId:'scene',floorId:'ground'},resourceSelection:option(),castingStats:{ability:'int',modifier:4,saveDc:16,attackBonus:8},requesterUid:'player',declaration:{intent:'Wither the declared plant under the listed rules.',targets:'The tree at the doorway.'},context:{roomCode:'ROOM',sceneId:'scene',floorId:'ground'},targets:[{id:'tree',name:'Tree',sceneId:'scene',floorId:'ground'}],castingContext:{worldTime:100}});
const cast=()=>createGuidedSpellCast(args());

test('supported damage keeps its original recipe and requires an explicit declared alternative',()=>{
 const spell=definition(),before=structuredClone(spell);assert.deepEqual(validateSpellBehavior(spell),[]);assert.equal(getSpellBehavior(spell).supported,true);assert.equal(canDeclareGuidedSpell(spell),false);assert.equal(canDeclareGuidedSpell(spell,'plant-object'),true);assert.equal(canDeclareGuidedSpell(spell,'invented'),false);assert.throws(()=>createGuidedSpellCast({...args(),alternativeId:''}),/explicit valid manual/);
 const event=cast();assert.equal(isGuidedSpellCast(event),true);assert.equal(isSpellOutcomeRequest(event),true);assert.equal(event.guided.schemaVersion,3);assert.equal(isHarmfulGuidedAlternative(event),true);assert.equal(event.guided.spell.id,spell.id);assert.equal(event.guided.spell.rules.includes('8d8'),true);assert.deepEqual(event.damage,[]);assert.deepEqual(event.conditions,[]);assert.throws(()=>getSpellTargetAmounts(event,'tree'),/DM decision/);assert.deepEqual(spell,before);
 assert.deepEqual(event.guided.targets[0],{tokenId:'tree',collection:'tokens',name:'Tree',characterId:'',monsterId:'',sceneId:'scene',floorId:'ground'});
});

test('payment rechecks the original class resource, spell rules and the exact alternative snapshot',()=>{
 const event=cast(),spell=definition(),stats={sourceKind:'characters',sourceActorId:'wizard',ability:'int',modifier:4,saveDc:16,attackBonus:8};assert.doesNotThrow(()=>assertGuidedSpellPayment(event,spell,option(),stats));
 for(const mutate of [r=>r.guided.alternative.instructions='Different handling.',r=>r.guided.alternative.id='another-mode',r=>r.guided.castingStats.saveDc=12,r=>r.guided.resourceSelection.level=5,r=>r.guided.spell.rules='Changed spell rules.']){const bad=structuredClone(event);mutate(bad);assert.throws(()=>assertGuidedSpellPayment(bad,spell,option(),stats));}
 const renamed=definition();renamed.behavior.params.guidedAlternatives.alternatives[0].prompts=['Changed checklist'];assert.throws(()=>assertGuidedSpellPayment(event,renamed,option(),stats),/definition changed/);
});

test('new alternative semantics reject downgrades, injected fields and private targets',()=>{
 const event=cast();for(const mutate of [r=>r.guided.schemaVersion=2,r=>delete r.guided.alternative,r=>r.guided.alternative.extra=true,r=>delete r.guided.targets[0].sceneId,r=>r.guided.targets[0].collection='dmTokens']){const bad=structuredClone(event);mutate(bad);assert.equal(isGuidedSpellCast(bad),false);}
 for(const patch of [{sourceToken:{id:'caster',linkedCharacterId:'wizard',visibility:'dm'}},{targets:[{id:'secret',visibility:'dm'}]},{alternativeId:'invented'}])assert.throws(()=>createGuidedSpellCast({...args(),...patch}));
});

test('alternative instructions, selected public targets and class statistics remain bound through reactions',()=>{
 const event=cast(),stack=createCastInterruption({id:'root',sourceKind:'characters',sourceActorId:'wizard',request:event,sourceToken:{id:'caster',linkedCharacterId:'wizard',sceneId:'scene',floorId:'ground'}}),released=resolveCastFrame(stack,{frameId:'root'}).stack;assert.doesNotThrow(()=>assertCastInterruptionReleased([released],'characters','wizard',event));
 for(const mutate of [r=>r.guided.alternative.instructions='Different handling.',r=>{r.guided.targets[0].floorId='upper';r.targets[0].floorId='upper';},r=>r.guided.castingStats.saveDc=12]){const bad=structuredClone(event);mutate(bad);assert.equal(isGuidedSpellCast(bad),true);assert.throws(()=>assertCastInterruptionReleased([released],'characters','wizard',bad),/spell changed/);}
});

test('DM review records a single outcome without inventing HP changes or a second payment',()=>{
 const event=cast(),decision={commandId:'plant-decision',byUid:'dm',outcome:'resolved',summary:'The nonmagical tree withers. It makes no save.',reviewedRules:true,atMillis:200};assert.throws(()=>decideGuidedSpellCast(event,{...decision,reviewedRules:false}),/review/);const result=decideGuidedSpellCast(event,decision).record;assert.equal(result.status,'applied');assert.equal(result.guided.status,'completed');assert.equal(result.guided.decisions.length,1);assert.deepEqual(result.guided.resourceSelection,event.guided.resourceSelection);assert.deepEqual(result.damage,[]);assert.deepEqual(result.conditions,[]);assert.equal(decideGuidedSpellCast(result,decision).alreadyRecorded,true);
});

test('profiles reject malformed modes and incompatible recipes while independent copies preserve instructions',()=>{
 for(const mutate of [p=>p.version=2,p=>p.alternatives=[],p=>p.alternatives.push(p.alternatives[0]),p=>p.alternatives[0].id='bad id',p=>p.alternatives[0].prompts=[],p=>p.alternatives[0].targetKind='creature',p=>p.extra=true]){const value=profile();mutate(value);assert.equal(validSpellGuidedAlternatives(value),false);}
 const spell=definition(),independent=homebrewSpellToCharacterCopy(normalizeHomebrewSpell(spell));assert.deepEqual(independent.behavior.params.guidedAlternatives,profile());const row=getSpellGuidedAlternative(profile(),'plant-object');row.prompts.push('Extra');assert.equal(profile().alternatives[0].prompts.length,2);
 const bad=definition();bad.behavior.presets=['healing'];assert.equal(getSpellBehavior(bad).supported,false);assert.equal(canDeclareGuidedSpell(bad,'plant-object'),false);
});

test('canonical Blight shares creature exclusions, plant save/max rules and a declared object workflow across copies',()=>{
 const spell=getDefaultSpellById('blight'),behavior=getSpellBehavior(spell);assert.equal(behavior.supported,true);assert.deepEqual(behavior.rules.excludedCreatureTypes,['undead','construct']);assert.equal(canDeclareGuidedSpell(spell,'plant-object'),true);
 const request=createSpellOutcomeRequest({id:'blight-creature',spell,slot:{level:9,spellSaveDc:16},casterToken:{id:'caster'},target:{affectedTokens:[{id:'target'}]},tokens:[{id:'target',linkedMonsterId:'plant'}],random:()=>0}),decisions={target:{outcome:'saved',acknowledgeTargetTypeSave:true}};
 assert.equal(getSpellTargetAmounts(request,'target',decisions,{creatureType:'plant',damageResistances:['necrotic']}).damage,26);assert.equal(getSpellTargetAmounts(request,'target',decisions,{creatureType:'undead'}).damage,0);assert.equal(getSpellTargetAmounts(request,'target',decisions,{creatureType:'construct'}).damage,0);
 const copy=homebrewSpellToCharacterCopy(normalizeHomebrewSpell(createIndependentSpellCopy(spell)));assert.deepEqual(copy.behavior.params.guidedAlternatives,behavior.guidedAlternatives);assert.equal(canDeclareGuidedSpell(copy,'plant-object'),true);
});

test('canonical class payment spends one original Blight slot for the alternative and rejects a stale checklist',()=>{
 const spell=getDefaultSpellById('blight'),actor={id:'wizard',level:10,abilities:{scores:{int:18}},combat:{proficiencyBonus:4},magic:{spellSourceModelVersion:3,slots:{4:2},spellSources:[{sourceId:'wizard-main',sourceType:'class',classId:'wizard',sourceName:'Wizard',spellcastingAbility:'int',selectedSpellIds:['blight'],spellStates:{blight:{prepared:true}}}]}},selected=getCharacterSpellSlotOptions(actor,spell).find(row=>row.kind==='normal'),event=createGuidedSpellCast({...args(),spell,resourceSelection:selected,castingStats:{ability:selected.spellcastingAbility,modifier:selected.spellcastingModifier,saveDc:selected.spellSaveDc,attackBonus:selected.spellAttackBonus}}),before=structuredClone(actor);
 const paid=applyConfirmedSpellCast(actor,spell,{...selected,outcomeRequest:event});assert.equal(paid.magic.slotUsage.normal[4],1);assert.equal(paid.combat.spellOutcomes[0].spellId,'blight');assert.equal(paid.combat.spellOutcomes[0].guided.alternative.id,'plant-object');assert.deepEqual(actor,before);assert.throws(()=>applyConfirmedSpellCast(paid,spell,{...selected,outcomeRequest:event}),/already recorded/);assert.equal(paid.magic.slotUsage.normal[4],1);
 const changed=structuredClone(event);changed.guided.alternative.prompts=['Skip review'];assert.throws(()=>applyConfirmedSpellCast(actor,spell,{...selected,outcomeRequest:changed}),/definition changed/);assert.deepEqual(actor,before);
});

test('alternative casts require an actual public mapped caster and corrupt imported profiles remain reviewable',async()=>{
 const {classifySpellPreset}=await import('../spells/spellPresetInventory.js');assert.throws(()=>createGuidedSpellCast({...args(),sourceToken:null}),/actual public mapped caster/);const event=cast();event.sourceTokenId=event.guided.context.sourceTokenId='';event.sourceCollection=event.guided.context.sourceCollection='';assert.equal(isGuidedSpellCast(event),false);
 for(const guidedAlternatives of [{version:1,alternatives:null},{version:1,alternatives:[null]},{version:7,alternatives:[]}]){const spell=definition();spell.behavior.params.guidedAlternatives=guidedAlternatives;assert.doesNotThrow(()=>classifySpellPreset(spell));assert.equal(classifySpellPreset(spell).coverage,'manual');}
});

test('the canonical payment refuses a private actor even when the caller supplied a public declaration',()=>{
 const spell=getDefaultSpellById('blight'),actor={id:'wizard',visibility:'dm',level:10,abilities:{scores:{int:18}},combat:{proficiencyBonus:4},magic:{spellSourceModelVersion:3,slots:{4:2},spellSources:[{sourceId:'wizard-main',sourceType:'class',classId:'wizard',sourceName:'Wizard',spellcastingAbility:'int',selectedSpellIds:['blight'],spellStates:{blight:{prepared:true}}}]}},selected=getCharacterSpellSlotOptions(actor,spell).find(row=>row.kind==='normal'),event=createGuidedSpellCast({...args(),spell,resourceSelection:selected,castingStats:{ability:selected.spellcastingAbility,modifier:selected.spellcastingModifier,saveDc:selected.spellSaveDc,attackBonus:selected.spellAttackBonus}}),before=structuredClone(actor);assert.throws(()=>applyConfirmedSpellCast(actor,spell,{...selected,outcomeRequest:event}),/Private casts require private storage/);assert.deepEqual(actor,before);
});

test('monster alternatives retain slot, daily and at-will reference payments and exclude private actors',()=>{
 const spell=getDefaultSpellById('blight');for(const usage of ['slot','daily','atWill']){
  const reference={id:'blight-reference',sourceId:'blight'},actor={id:'mage',abilities:{int:18},spellcasting:{enabled:true,ability:'int',saveDc:16,attackBonus:8,slotPools:{4:{maximum:2,used:0}},spells:[{...reference,source:'library',name:'Blight',level:4,usage,uses:2}]}},stats=resolveMonsterSpellcastingStats(actor),selected={kind:usage==='slot'?'slot':'special',level:4,sourceId:reference.id},event=createGuidedSpellCast({...args(),spell,source:{kind:'monsters',id:'mage'},sourceToken:{id:'monster-caster',linkedMonsterId:'mage'},resourceSelection:selected,castingStats:{ability:'int',modifier:stats.spellcastingModifier,saveDc:stats.spellSaveDc,attackBonus:stats.spellAttackBonus}}),before=structuredClone(actor),paid=applyConfirmedMonsterSpellCast(actor,reference,spell,{...selected,outcomeRequest:event});
  assert.equal(paid.spellcasting.slotPools[4].used,usage==='slot'?1:0);assert.equal(paid.spellcasting.spells[0].usesUsed||0,usage==='daily'?1:0);assert.equal(paid.spellcasting.spellOutcomes[0].guided.resourceSelection.sourceId,reference.id);assert.deepEqual(actor,before);assert.throws(()=>applyConfirmedMonsterSpellCast({...actor,visibility:'dm'},reference,spell,{...selected,outcomeRequest:event}),/Private casts require private storage/);
 }
});
