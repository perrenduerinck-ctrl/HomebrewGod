import {createCastResolution} from '../battleMap/castingSession.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById as spell} from '../data/defaultSpells.js';
import {getPresetSpellDuration,getSpellBehaviorSpec,validateSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {createIndependentSpellCopy,mergeSpellCreatorDraft} from '../spells/spellCreator.js';
import {normalizeHomebrewSpell,validateHomebrewSpell} from '../spells/spellModel.js';
import {createGuidedSpellCast,isGuidedSpellCast,guidedSpellCastEnding,guidedDurationNeedsReview} from '../spells/guidedSpellCasts.js';
import {castInterruptionSignature} from '../combat/castInterruptions.js';
import {applyConfirmedSpellCast,getCharacterSpellSlotOptions} from '../combat/characterCombatCommands.js';
import {applyConfirmedMonsterSpellCast,resolveMonsterSpellcastingStats} from '../combat/monsterSpellcasting.js';
const day=86400;
// Independent slot-by-slot expectations include unchanged levels between thresholds.
const cases=[
 ['hunters-mark',1,[3600,3600,28800,28800,86400,86400,86400,86400,86400],[1,1,1,1,1,1,1,1,1]],
 ['animal-messenger',2,[1,3,5,7,9,11,13,15].map(n=>n*day),[]],
 ['bestow-curse',3,[60,600,28800,28800,86400,86400,null],[1,1]],
 ['magic-circle',3,[1,2,3,4,5,6,7].map(n=>n*3600),[]],
 ['major-image',3,[600,600,600,null,null,null,null],[1,1,1]],
 ['dominate-beast',4,[60,600,3600,28800,28800,28800],[1,1,1,1,1,1]],
 ['dominate-person',5,[60,600,3600,28800,28800],[1,1,1,1,1]],
 ['geas',5,[30*day,30*day,365*day,365*day,null],[]],
 ['planar-binding',5,[1,10,30,180,366].map(n=>n*day),[]],
 ['mass-suggestion',6,[1,10,30,366].map(n=>n*day),[]],
 ['dominate-monster',8,[3600,28800],[1,1]]
];
for(const [id,base,seconds,concentrations] of cases)test(id+' uses its actual slot duration, including independent saved copies',()=>{
 const source=spell(id),copy=normalizeHomebrewSpell({...createIndependentSpellCopy(source),id:'custom-'+id});
 assert.deepEqual(validateSpellBehavior(source),[]);assert.deepEqual(validateHomebrewSpell(copy),[]);
 for(let level=base;level<=9;level++){
  const expected={seconds:seconds[level-base],concentration:Boolean(concentrations[level-base])};
  for(const definition of [source,copy,normalizeHomebrewSpell(JSON.parse(JSON.stringify(copy)))]){
   const result=getPresetSpellDuration(definition,level);assert.equal(result.seconds,expected.seconds,'slot '+level);assert.equal(result.concentration,expected.concentration,'slot '+level);assert.equal(result.kind,expected.seconds===null?'special':'timed');
  }
 }
 assert.throws(()=>getPresetSpellDuration(source,base-1),/slot level/);assert.throws(()=>getPresetSpellDuration(source,10),/slot level/);
});
const actor=()=>({id:'mage',level:20,abilities:{scores:{int:18}},combat:{proficiencyBonus:6,currentHp:40,concentration:{spellId:'blur',spellName:'Blur',startedAtMillis:10}},magic:{spellSourceModelVersion:3,slots:{3:3,6:2},spellSources:[{sourceId:'wizard-main',sourceType:'class',classId:'wizard',spellcastingAbility:'int',sourceName:'Wizard',selectedSpellIds:['major-image'],spellStates:{'major-image':{prepared:true}}}]}});
function cast(definition,option,extra={}){return createGuidedSpellCast({id:'duration-cast',spell:definition,source:{kind:'characters',id:'mage'},requesterUid:'owner',resourceSelection:option,castingStats:{ability:option.spellcastingAbility,modifier:option.spellcastingModifier,saveDc:option.spellSaveDc,attackBonus:option.spellAttackBonus},declaration:{intent:'Create the declared effect.'},castingContext:{worldTime:100},...extra});}
test('a level 6 Major Image pays once, retains existing character concentration and never expires as a base-level image',()=>{
 const source=actor(),definition=spell('major-image'),option=getCharacterSpellSlotOptions(source,definition).find(row=>row.kind==='normal'&&row.level===6),request=cast(definition,option);
 assert.equal(createCastResolution({spell:definition,slotLevel:6}).concentration,false);assert.equal(createCastResolution({spell:definition,slotLevel:3}).concentration,true);
 assert.equal(request.guided.schemaVersion,2);assert.match(request.guided.spell.rules,/At higher levels:/);assert.equal(request.spellDuration,'Until dispelled');
 const paid=applyConfirmedSpellCast(source,definition,{...option,outcomeRequest:request}),saved=paid.combat.spellOutcomes[0];
 assert.deepEqual(paid.combat.concentration,source.combat.concentration);assert.equal(paid.magic.slotUsage.normal[6],1);assert.equal(saved.concentrationStartedAtMillis,0);assert(isGuidedSpellCast(saved));
 assert.equal(guidedSpellCastEnding(JSON.parse(JSON.stringify(saved)),{concentration:null},{worldTime:100000000}),null);assert.equal(source.magic.slotUsage,undefined);
 const base=getCharacterSpellSlotOptions(source,definition).find(row=>row.level===3),basePaid=applyConfirmedSpellCast(source,definition,{...base,outcomeRequest:cast(definition,base)});
 assert.equal(basePaid.combat.concentration.spellId,'major-image');assert.equal(basePaid.combat.concentration.replacedSpellName,'Blur');
 const altered=structuredClone(request);altered.guided.duration.seconds=600;altered.guided.duration.kind='timed';assert.throws(()=>applyConfirmedSpellCast(source,definition,{...option,outcomeRequest:altered}),/definition changed/);
});
test('a monster uses its paid slot for the same concentration rule',()=>{
 const definition=spell('major-image'),source={id:'mage',abilities:{int:18},spellcasting:{enabled:true,ability:'int',slotPools:{6:{maximum:2,used:0}},concentration:{spellId:'blur',spellName:'Blur',startedAtMillis:10},spells:[{id:'image',source:'library',sourceId:definition.id,name:definition.name,level:3,usage:'slot'}]}},stats=resolveMonsterSpellcastingStats(source),option={kind:'slot',level:6,sourceId:'image'};
 const request=cast(definition,option,{source:{kind:'monsters',id:'mage'},castingStats:{ability:'int',modifier:stats.spellcastingModifier,saveDc:stats.spellSaveDc,attackBonus:stats.spellAttackBonus}}),paid=applyConfirmedMonsterSpellCast(source,{id:'image',sourceId:definition.id},definition,{...option,outcomeRequest:request});
 assert.deepEqual(paid.spellcasting.concentration,{...source.spellcasting.concentration,replacedSpellName:''});assert.equal(paid.spellcasting.slotPools[6].used,1);assert.equal(paid.spellcasting.spellOutcomes[0].concentration,false);
});
test('year-and-day casts survive reloads and expire at their recorded boundary, without shortening the duration',()=>{
 for(const id of ['planar-binding','mass-suggestion']){
  const record=cast(spell(id),{kind:'normal',level:9}),reloaded=JSON.parse(JSON.stringify(record));assert(isGuidedSpellCast(reloaded));assert.equal(reloaded.guided.duration.seconds,366*day);
  assert.equal(guidedSpellCastEnding(reloaded,{}, {worldTime:100+366*day-1}),null);assert.equal(guidedSpellCastEnding(reloaded,{}, {worldTime:100+366*day}).outcome,'expired');
 }
});
test('legacy paid upcasts keep their exact declaration and signature and require explicit DM duration review',()=>{
 const definition=spell('major-image'),option=getCharacterSpellSlotOptions(actor(),definition).find(row=>row.level===6),legacy=cast(definition,option);legacy.guided.schemaVersion=1;legacy.guided.duration={kind:'timed',seconds:600,concentration:true};legacy.concentration=true;legacy.spellDuration='Up to 10 minutes';legacy.concentrationStartedAtMillis=20;
 const before=JSON.stringify(legacy),signature=castInterruptionSignature(legacy);assert(isGuidedSpellCast(legacy));assert(guidedDurationNeedsReview(legacy.guided));assert.equal(guidedSpellCastEnding(legacy,{concentration:null},{worldTime:99999999}),null);assert.equal(JSON.stringify(legacy),before);assert.equal(castInterruptionSignature(legacy),signature);
 assert.throws(()=>applyConfirmedSpellCast(actor(),definition,{...option,outcomeRequest:legacy}),/older duration rules/);
});
test('duration profiles reject silently ignored settings, invalid thresholds, incompatible recipes and mismatched editions',()=>{
 const base=spell('major-image');
 for(const mutate of [p=>p.version=2,p=>p.hidden=true,p=>p.levels[0].seconds=5,p=>p.levels[0].concentration=false,p=>p.levels[1].slotLevel=3,p=>p.levels[1].seconds=Infinity,p=>p.levels[1].hidden=true,p=>p.levels[1].concentration='false',p=>p.levels[1].ending='forever']){const s=structuredClone(base);s.behavior=getSpellBehaviorSpec(base);mutate(s.behavior.params.duration);assert(validateSpellBehavior(s).length);assert.throws(()=>getPresetSpellDuration(s,6));}
 for(const duration of [false,0,'',[],{version:99}]){const invalid={...base,behavior:getSpellBehaviorSpec(base)};invalid.behavior.params.duration=duration;assert(validateSpellBehavior(invalid).length);assert.throws(()=>getPresetSpellDuration(invalid,6));}
 const different={...base,rulesEdition:'2024',mechanicsEdition:'2024',behavior:getSpellBehaviorSpec(base)};assert.match(validateSpellBehavior(different).join(' '),/edition/);
 const unknown={...base,behavior:{version:1,presets:['manual'],params:{typoDuration:{}}}};assert.match(validateSpellBehavior(unknown).join(' '),/Unknown manual/);
 const automatic={...spell('bless'),behavior:getSpellBehaviorSpec(spell('bless'))};automatic.behavior.params.duration=getSpellBehaviorSpec(base).params.duration;assert.match(validateSpellBehavior(automatic).join(' '),/guided DM/);
});
test('homebrew duration editing, removal and serialized copies preserve the original definition',()=>{
 const original=normalizeHomebrewSpell({...createIndependentSpellCopy(spell('major-image')),id:'own-image'}),before=JSON.stringify(original),edited=mergeSpellCreatorDraft(original,{behavior:getSpellBehaviorSpec(original),durationProfile:{enabled:true,rulesEdition:'homebrew',steps:[{slotLevel:5,seconds:7200,concentration:false,ending:'timed'}]}});
 const normalized=normalizeHomebrewSpell(edited);assert.deepEqual(validateHomebrewSpell(normalized),[]);assert.equal(getPresetSpellDuration(normalized,5).seconds,7200);assert.equal(getPresetSpellDuration(normalized,5).concentration,false);assert.equal(JSON.stringify(original),before);assert.equal(normalized.durationProfile,undefined);
 const removed=normalizeHomebrewSpell(mergeSpellCreatorDraft(normalized,{durationProfile:{enabled:false}}));assert.equal(getPresetSpellDuration(removed,9).seconds,600);assert.equal(getPresetSpellDuration(removed,9).concentration,true);
});
