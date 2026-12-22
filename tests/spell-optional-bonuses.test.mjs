import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior,validateSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {optionalRollBonuses,resolveOptionalRollChoice,optionalRollSignature,validOptionalRollMetadata} from '../combat/optionalRollBonuses.js';
import {getSavingThrowContext,resolveSavingThrow,validSavedSavingThrows,createExternalSavingThrow} from '../combat/savingThrows.js';
import {getAbilityCheckContext,resolveAbilityCheck,validAbilityCheck} from '../combat/abilityChecks.js';
import {createRollDiceRecorder} from '../combat/rollDiceModifiers.js';
import {createIndependentSpellCopy} from '../spells/spellCreator.js';
import {validSpellOutcomeProtocol as publishedProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';
import {resolveExternalOptionalCheck,validExternalOptionalCheck,getExternalDeathSaveContext} from '../combat/externalOptionalChecks.js';
import {castInterruptionSignature} from '../combat/castInterruptions.js';
import {createGuidedSpellCast,decideGuidedSpellCast,isGuidedSpellCast} from '../spells/guidedSpellCasts.js';

export const bonusEffect=(spellId='resistance',patch={})=>normalizeEffectInstance({id:'bonus-'+spellId,definitionId:'spell-buff',name:spellId,roomCode:'ROOM',sourceId:'caster',targetTokenId:'hero-token',targetCharacterId:'hero',type:'buff',createdAtMillis:1000,modifiers:[],duration:{mode:'world-time',expiresAtWorldTime:160},spell:{id:spellId,castId:'cast-'+spellId,targetActorKey:'characters:hero',concentrationActorKey:'characters:mage',concentrationStartedAtMillis:1000,optionalBonus:{version:1,kind:spellId==='guidance'?'ability-check':'saving-throw',die:4}},...patch});
export function choose(preview,{use=true,timing='after-roll',dice=[10,15],random=()=>.5}={}){
 const used=use?preview.optionalBonuses:[];
 return {version:1,context:optionalRollSignature(preview),timing:used.length?timing:'declined',usedEffectIds:used.map(row=>row.effectId),dice,extraDice:createRollDiceRecorder(random)([...preview.bonusDice,...used])};
}
export function previewError(fn){try{fn();assert.fail('A bonus must require a choice.');}catch(error){assert.equal(error.code,'optional-roll-choice-required');return error.optionalRollPreview;}}

for(const id of ['guidance','resistance'])test(id+' uses a portable one-target concentration recipe and immutable payment capture',()=>{
 const spell=getDefaultSpellById(id),actor={id:'mage',level:1,magic:{knownSpellIds:[id]},combat:{currentHp:20,maxHp:20}},slot=getCharacterSpellSlotOptions(actor,spell)[0];
 assert.deepEqual(validateSpellBehavior(spell),[]);assert.equal(getSpellBehavior(spell).supported,true);
 const target={id:'hero-token',linkedCharacterId:'hero'},request=createSpellOutcomeRequest({id:'request',spell,slot,casterToken:{id:'caster',linkedCharacterId:'mage'},tokens:[target],target:{affectedTokens:[target]},castingContext:{worldTime:100}});
 assert(isSpellOutcomeRequest(request));assert.equal(request.optionalBonus.die,4);assert.deepEqual(request.modifiers,[]);assert.equal(publishedProtocol(request),false);
 assert.throws(()=>getSpellTargetAmounts(request,target.id,{},actor,target),/willing.*touch/);
 const result=getSpellTargetAmounts(request,target.id,{[target.id]:{optionalBonusWilling:true,optionalBonusTouch:true}},actor,target);
 assert.equal(result.optionalBonus.kind,id==='guidance'?'ability-check':'saving-throw');assert.equal(result.damage,0);assert.deepEqual(result.modifiers,[]);
 const paid=applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:request});assert.equal(paid.combat.spellOutcomes[0].optionalBonus.die,4);assert.equal(actor.combat.spellOutcomes,undefined);
 const changed=structuredClone(request);delete changed.optionalBonus;changed.capabilities=changed.capabilities.filter(value=>value!=='optional-bonus-v1');
 assert.throws(()=>applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:changed}),/one-use spell bonus/);
 const altered=structuredClone(request);altered.optionalBonus.die=6;assert.notEqual(castInterruptionSignature(altered),castInterruptionSignature(request));
 const copy=createIndependentSpellCopy(spell);copy.id='renamed-'+id;copy.name='Other '+id;assert.equal(getSpellBehavior(copy).optionalBonus.kind,result.optionalBonus.kind);
});

test('one-use metadata survives the current effect storage format and rejects incompatible recipes',()=>{
 const effect=bonusEffect();assert.deepEqual(normalizeEffectInstance(serializeEffectInstance(effect)).spell.optionalBonus,effect.spell.optionalBonus);
 const bad=normalizeEffectInstance({...effect,spell:{...effect.spell,optionalBonus:{version:2}}});assert(bad.spell.optionalBonusNeedsReview);assert.throws(()=>optionalRollBonuses([bad],'saving-throw'),/needs DM review/);
 for(const patch of [{concentration:false,targeting:{...getDefaultSpellById('guidance').targeting,duration:{type:'instantaneous',concentration:false}}},{damage:[{dice:'1d6',damageType:'fire'}]}])assert(validateSpellBehavior({...getDefaultSpellById('guidance'),...patch}).length>0);
});

for(const timing of ['before-roll','after-roll'])test('Resistance is optional '+timing+' and adds exactly one d4 to a recorded save',()=>{
 const effect=bonusEffect(),context=getSavingThrowContext({ability:'wis',bonus:2,effects:[effect]});assert.deepEqual(context.bonusDice,[]);
 const args={context,dc:15,dice:[1,1]},preview=previewError(()=>resolveSavingThrow(args)),choice=choose(preview,{timing});
 const roll=resolveSavingThrow({...args,optionalChoice:choice});assert.equal(roll.total,15);assert.equal(roll.outcome,'saved');assert.equal(roll.optionalBonus.timing,timing);assert.equal(roll.extraDice[0].roll,3);assert(validSavedSavingThrows({target:roll},['target']));
 assert.deepEqual(roll.dice,[10,15]);assert.equal(effect.spell.optionalBonus.die,4);
});

test('declining Resistance records the same d20 without spending or automatically adding its die',()=>{
 const context=getSavingThrowContext({ability:'wis',bonus:2,effects:[bonusEffect()]}),args={context,dc:15,dice:[1,1]},preview=previewError(()=>resolveSavingThrow(args));
 const roll=resolveSavingThrow({...args,optionalChoice:choose(preview,{use:false})});assert.equal(roll.total,12);assert.equal(roll.outcome,'failed-save');assert.deepEqual(roll.optionalBonus.usedEffectIds,[]);assert.equal(roll.extraDice,undefined);
});

test('Guidance applies to a selected ability check, respects fear modes and leaves saving throws alone',()=>{
 const effect=bonusEffect('guidance'),fear={id:'fear',type:'condition',definitionId:'frightened',modifiers:[{kind:'ability-check',mode:'disadvantage'}]};
 assert.equal(getSavingThrowContext({ability:'wis',bonus:2,effects:[effect]}).optionalBonuses,undefined);
 assert.throws(()=>getAbilityCheckContext({ability:'wis',bonus:2,effects:[effect,fear]}),/fear source/);
 const context=getAbilityCheckContext({ability:'wis',bonus:2,effects:[effect,fear],fearSourceVisible:true}),args={context,dc:12,dice:[1,1]},preview=previewError(()=>resolveAbilityCheck(args));
 const roll=resolveAbilityCheck({...args,optionalChoice:choose(preview,{dice:[15,4]})});assert.equal(roll.mode,'disadvantage');assert.equal(roll.total,9);assert.equal(roll.outcome,'failure');assert(validAbilityCheck(roll));
});

test('bonuses from the same spell do not stack; existing automatic saving throw dice remain independent',()=>{
 const effect=bonusEffect(),copy=bonusEffect('resistance',{id:'newer',createdAtMillis:2000}),bless={id:'bless',name:'Bless',type:'buff',spell:{id:'bless'},modifiers:[{kind:'saving-throw-die',mode:'bonus',value:4}]};
 const context=getSavingThrowContext({ability:'con',bonus:2,effects:[effect,copy,bless]});assert.equal(context.optionalBonuses.length,1);assert.equal(context.optionalBonuses[0].effectId,'newer');
 const args={context,dc:15,dice:[1,1]},preview=previewError(()=>resolveSavingThrow(args)),roll=resolveSavingThrow({...args,optionalChoice:choose(preview)});
 assert.equal(roll.total,18);assert.equal(roll.extraDice.length,2);assert.deepEqual(roll.optionalBonus.usedEffectIds,['newer']);
});

test('a stale preview, changed die or edited chosen effect cannot spend the original bonus',()=>{
 const context=getSavingThrowContext({ability:'wis',bonus:2,effects:[bonusEffect()]}),args={context,dc:15,dice:[1,1]},preview=previewError(()=>resolveSavingThrow(args)),choice=choose(preview);
 assert.throws(()=>resolveSavingThrow({...args,dc:16,optionalChoice:choice}),/context changed/);
 const edited=structuredClone(choice);edited.extraDice[0].roll=5;assert.throws(()=>resolveSavingThrow({...args,optionalChoice:edited}),/current extra-die effects/);
 edited.extraDice[0].roll=3;edited.usedEffectIds=['missing'];assert.throws(()=>resolveSavingThrow({...args,optionalChoice:edited}),/chosen optional bonus/);
 assert.throws(()=>resolveOptionalRollChoice({...preview,optionalBonuses:[]},choice),/ended.*context changed/);
});

test('optional die records retain only the defined roll fields instead of copying unrelated submitted data',()=>{
 const context=getSavingThrowContext({ability:'wis',bonus:2,effects:[bonusEffect()]}),args={context,dc:15,dice:[1,1]},preview=previewError(()=>resolveSavingThrow(args)),selected=choose(preview);
 selected.extraDice[0].unrelated={privateNote:'Do not copy this into the roll.'};
 const roll=resolveSavingThrow({...args,optionalChoice:selected});assert.equal(roll.extraDice[0].unrelated,undefined);assert.equal(JSON.stringify(roll).includes('privateNote'),false);
 assert(validSavedSavingThrows({target:roll},['target']));
});

test('automatic failures do not consume Resistance; external save outcomes require an explicit declined-bonus review',()=>{
 const context=getSavingThrowContext({ability:'dex',bonus:2,actor:{conditions:['paralyzed']},effects:[bonusEffect()]});
 assert.equal(resolveSavingThrow({context,dc:15,dice:[]}).mode,'automatic-failure');
 const normal=getSavingThrowContext({ability:'wis',bonus:2,effects:[bonusEffect()]});
 assert.throws(()=>createExternalSavingThrow({ability:'wis',dc:15,outcome:'saved',context:normal}),/external save declined/);
 assert.equal(createExternalSavingThrow({ability:'wis',dc:15,outcome:'saved',context:normal,acknowledgeOptionalBonus:true}).outcome,'saved');
});

test('unknown DC checks record their actual total without inventing success and forged optional roll metadata fails validation',()=>{
 const context=getSavingThrowContext({ability:'wis',bonus:2,effects:[bonusEffect()]}),args={context,dc:null,dice:[1,1],allowUnknownDc:true},preview=previewError(()=>resolveSavingThrow(args)),roll=resolveSavingThrow({...args,optionalChoice:choose(preview)});
 assert.equal(roll.outcome,'unresolved');assert.equal(roll.total,15);
 const forged=structuredClone(roll.optionalBonus);forged.used[0].roll=4;assert.equal(validOptionalRollMetadata(forged,roll.extraDice),false);
});

for(const kind of ['ability-check','saving-throw'])test(kind+' can use its optional bonus after an external roll without inventing another d20',()=>{
 const effects=[bonusEffect(kind==='ability-check'?'guidance':'resistance')],context=kind==='ability-check'?getAbilityCheckContext({ability:'wis',bonus:2,effects}):getSavingThrowContext({ability:'wis',bonus:2,effects});
 const args={kind,context,externalTotal:12,dc:15,acknowledgeContext:true};
 const preview=previewError(()=>resolveExternalOptionalCheck(args)),roll=resolveExternalOptionalCheck({...args,optionalChoice:choose(preview,{dice:[]})});
 assert.equal(roll.total,15);assert.deepEqual(roll.dice,[]);assert.equal(roll.externalTotal,12);assert.equal(roll.extraDice[0].roll,3);assert(validExternalOptionalCheck(roll,kind));
 assert.throws(()=>resolveExternalOptionalCheck({...args,acknowledgeContext:false}),/original external check total/);
});

test('explicit older manual copies and already-paid declarations retain their original recipe and outcome path',()=>{
 const spell={...getDefaultSpellById('guidance'),behavior:{version:1,family:'buff-defense',presets:['manual'],params:{manualRules:['Resolve this older independent copy with the DM.']}}};
 assert.equal(getSpellBehavior(spell).supported,false);
 const event=createGuidedSpellCast({id:'older-paid-guidance',spell,source:{kind:'characters',id:'mage'},sourceToken:{id:'caster',linkedCharacterId:'mage'},requesterUid:'owner',resourceSelection:{kind:'cantrip',level:0},declaration:{intent:'Use the older declared effect.',targets:'The original creature.'},context:{roomCode:'ROOM'},castingContext:{worldTime:100}});
 const saved=decideGuidedSpellCast(event,{commandId:'old-decision',byUid:'dm',outcome:'ongoing',summary:'The DM retained the original manual outcome.',reviewedRules:true}).record;
 assert(isGuidedSpellCast(saved));assert.equal(saved.guided.status,'active');assert.equal(saved.optionalBonus,undefined);assert.equal(event.guided.status,'awaiting-dm');
 assert.equal(getSpellBehavior(getDefaultSpellById('guidance')).supported,true);
});

for(const externalTotal of [1,9,20])test('Resistance adds a recorded d4 to death-save total '+externalTotal+' without inventing death outcomes',()=>{
 const context=getExternalDeathSaveContext([bonusEffect()]),args={kind:'saving-throw',context,externalTotal,acknowledgeContext:true,acknowledgeDeathRules:true};
 const preview=previewError(()=>resolveExternalOptionalCheck(args)),roll=resolveExternalOptionalCheck({...args,optionalChoice:choose(preview,{dice:[]})});
 assert.equal(roll.total,externalTotal+3);assert.equal(roll.outcome,'unresolved');assert.equal(roll.externalVersion,3);assert.equal(roll.ability,'death');assert.equal(roll.natural,null);assert.deepEqual(roll.dice,[]);assert(validExternalOptionalCheck(roll,'saving-throw'));
 assert(roll.notes.some(note=>note.includes('natural 1/20')));assert.equal(validExternalOptionalCheck({...roll,dc:10},'saving-throw'),false);assert.equal(validExternalOptionalCheck({...roll,outcome:'saved'},'saving-throw'),false);assert.equal(validExternalOptionalCheck({...roll,deathRulesAcknowledged:false},'saving-throw'),false);assert.equal(validExternalOptionalCheck(roll,'ability-check'),false);
});
test('death-save receipts require a reviewed external total, no ability DC, and DM natural-die handling',()=>{
 const args={kind:'saving-throw',context:getExternalDeathSaveContext([bonusEffect()]),externalTotal:9,acknowledgeContext:true};
 assert.throws(()=>resolveExternalOptionalCheck(args),/natural-1/);assert.throws(()=>resolveExternalOptionalCheck({...args,acknowledgeDeathRules:true,dc:10}),/leave the DC empty/);assert.throws(()=>resolveExternalOptionalCheck({...args,kind:'ability-check',acknowledgeDeathRules:true}),/death save/);
});
