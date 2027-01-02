import test from 'node:test';
import assert from 'node:assert/strict';
import {commandCastingMemory} from './fixtures/command-casting.mjs';
import {approveCommandDeclaration} from '../spells/spellCommandDeclarationPersistence.js';
import {commandDeclarationSignature,declaredCommandChoice} from '../spells/spellCommandDeclaration.js';
import {resolveCommandSave,commandEffectSignature} from '../spells/spellCommandSavePersistence.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {optionalRollSignature} from '../combat/optionalRollBonuses.js';
import {createRollDiceRecorder} from '../combat/rollDiceModifiers.js';
const root='rooms/PROJECTILES/';
const effects=f=>[...f.store].filter(([key])=>key.startsWith(root+'effects/')).map(([key,value])=>normalizeEffectInstance({...value,id:key.split('/').at(-1)}));
const choices={targetCreatureType:'humanoid',casterSight:true,understandsLanguage:true,directlyHarmful:false,note:'The DM reviewed the actual original word, visible humanoid, understood language and absence of direct harm.'};
async function setup(options={}){const f=commandCastingMemory(options);f.read('characters','enemy').abilities={scores:{wis:14}};await f.pay();const request=f.actor()[f.field].spellOutcomes[0];await approveCommandDeclaration({...f.deps,sourceKind:f.sourceKind,sourceActorId:'caster',requestId:request.id,expectedDeclaration:commandDeclarationSignature(request),reviewedRules:true,note:'Confirm original paid word and recipients.'});return f;}
function save(f,extra={}){const effect=effects(f).find(e=>e.definitionId==='spell-command-control');return resolveCommandSave({...f.deps,effectId:effect.id,decisionId:'original-save',expectedEffect:commandEffectSignature(effect),reviewedRules:true,choices,...extra});}

for(const sourceKind of ['characters','monsters'])test(sourceKind+' actual WIS save reads the confirmed world word after owner proposal edits and persists only a next-turn directive',async()=>{
 const f=await setup({sourceKind}),proposed=f.actor()[f.field].spellOutcomes[0];proposed.command.choice.word='Grovel';proposed.command.choice.command='grovel';
 const result=await save(f,{random:()=>0});assert.equal(result.receipt.word,'Halt');assert.equal(result.receipt.save.roll.ability,'wis');assert.equal(result.receipt.save.roll.bonus,2);assert.equal(result.receipt.save.roll.outcome,'failed-save');assert.equal(result.receipt.ended,false);const effect=effects(f)[0];assert.equal(effect.spell.commandState,'awaiting-turn');assert.equal(declaredCommandChoice(effect).command,'halt');assert.equal(normalizeEffectInstance(serializeEffectInstance(effect)).spell.commandSave.roll.total,3);assert.deepEqual(effect.modifiers,[]);assert.equal(effects(f).some(e=>e.definitionId==='prone'),false);assert.equal(f.actor()[f.field].concentration.spellId,'bless');
});

test('a successful Command save cleans only its own effect and aliases, retains the actual result, and replays once',async()=>{
 const f=await setup(),original=effects(f)[0],target=f.read('characters','enemy'),token=f.read('tokens',f.target.id);target.combat.effectConditions.otherFear='frightened';token.effectConditions.otherFear='frightened';const alias={...structuredClone(token),id:'other-body',effectConditions:{...token.effectConditions}};f.store.set(root+'tokens/'+alias.id,alias);
 const params={...f.deps,effectId:original.id,decisionId:'passed-save',expectedEffect:commandEffectSignature(original),reviewedRules:true,choices,aliasTokenIds:[alias.id],random:()=>.99};const result=await resolveCommandSave(params);assert.equal(result.receipt.save.roll.outcome,'saved');assert.equal(effects(f).length,0);assert.deepEqual(f.read('characters','enemy').combat.effectConditions,{otherFear:'frightened'});assert.deepEqual(f.read('tokens',alias.id).effectConditions,{otherFear:'frightened'});assert.equal((await resolveCommandSave(params)).alreadyResolved,true);assert.equal(f.read().commandEvents.length,2);await assert.rejects(resolveCommandSave({...params,choices:{...choices,note:'Different'}}),/different/);
});

test('actual undead, unavailable sight, misunderstood language and directly harmful orders have no save or behavior',async()=>{
 for(const change of [{targetCreatureType:'undead'},{casterSight:false},{understandsLanguage:false},{directlyHarmful:true}]){const f=await setup();const result=await save(f,{choices:{...choices,...change},random:()=>{throw Error('An ineligible creature must not roll.');}});assert.equal(result.receipt.save.eligible,false);assert.equal(result.receipt.save.roll,null);assert.equal(result.receipt.ended,true);assert.equal(effects(f).length,0);assert.equal(f.actor()[f.field].concentration.spellId,'bless');}
});

test('fear and charm immunity do not negate Command and an external save honestly records no app-generated dice',async()=>{
 const f=await setup();f.read('characters','enemy').conditionImmunities=['charmed','frightened'];const result=await save(f,{external:{outcome:'failed-save',acknowledgeModifiers:true,acknowledgeOptionalBonus:true}});assert.equal(result.receipt.ended,false);assert.equal(result.receipt.save.roll.external,true);assert.equal(result.receipt.save.roll.total,null);assert.deepEqual(result.receipt.save.roll.dice,[]);assert.equal(effects(f)[0].spell.commandState,'awaiting-turn');
});

test('uncertain or changed recipient facts, false authority, scope and bonus claims reject without partial writes',async()=>{
 for(const [index,adjust] of [(_f,opts)=>{delete opts.choices.understandsLanguage;},(_f,opts)=>{opts.userUid='owner';},(f)=>{f.read('tokens',f.target.id).linkedCharacterId='ally';},(_f,opts)=>{opts.bonus=99;},(_f,opts)=>{opts.getCurrentScope=()=>({roomCode:'OTHER',userUid:'dm'});},(_f,opts)=>{opts.choices.targetCreatureType='banana';}].entries()){const f=await setup(),effect=effects(f)[0],opts={...f.deps,effectId:effect.id,decisionId:'invalid-save',expectedEffect:commandEffectSignature(effect),reviewedRules:true,choices:{...choices}};adjust(f,opts);const before=structuredClone([...f.store]);await assert.rejects(resolveCommandSave(opts),undefined,'case '+index);assert.deepEqual([...f.store],before);}
});

test('malformed recorded Command saves require review rather than granting obedience',async()=>{
 const f=await setup();await save(f,{random:()=>0});const saved=serializeEffectInstance(effects(f)[0]);saved.timing.spell.commandSave.roll.total=999;const normalized=normalizeEffectInstance(saved);assert.equal(normalized.spell.commandNeedsReview,true);assert.throws(()=>declaredCommandChoice(normalized));
});

test('Command uses and consumes an explicitly chosen Resistance bonus in the same recorded save without ending the original caster’s Bless',async()=>{
 const f=await setup(),target=f.read('characters','enemy'),token=f.read('tokens',f.target.id),ally=f.read('characters','ally');ally.combat.concentration={spellId:'resistance',spellName:'Resistance',startedAtMillis:1000};
 const resistance=normalizeEffectInstance({id:'actual-resistance',definitionId:'spell-buff',name:'Resistance',type:'buff',roomCode:'PROJECTILES',sourceId:f.ally.id,targetTokenId:token.id,targetCharacterId:'enemy',createdAtMillis:1000,modifiers:[],duration:{mode:'world-time',expiresAtWorldTime:160},spell:{id:'resistance',castId:'older-resistance',targetActorKey:'characters:enemy',concentrationActorKey:'characters:ally',concentrationStartedAtMillis:1000,optionalBonus:{version:1,kind:'saving-throw',die:4}}});f.store.set(root+'effects/'+resistance.id,serializeEffectInstance(resistance));target.combat.effectConditions[resistance.id]='spell-buff';token.effectConditions[resistance.id]='spell-buff';
 let preview;const before=structuredClone([...f.store]);await assert.rejects(save(f),error=>{assert.equal(error.code,'optional-roll-choice-required');preview=error.optionalRollPreview;return true;});assert.deepEqual([...f.store],before);
 const optionalChoice={version:1,context:optionalRollSignature(preview),timing:'after-roll',usedEffectIds:preview.optionalBonuses.map(row=>row.effectId),dice:[10,15],extraDice:createRollDiceRecorder(()=>.5)([...preview.bonusDice,...preview.optionalBonuses])};const result=await save(f,{optionalChoice});assert.equal(result.receipt.save.roll.total,15);assert.equal(result.receipt.save.roll.outcome,'saved');assert.deepEqual(result.receipt.save.roll.consumedEffectIds,['actual-resistance']);assert.equal(f.read('characters','ally').combat.concentration,null);assert.equal(f.actor().combat.concentration.spellId,'bless');assert.equal(effects(f).length,0);
});

test('missing imported Wisdom statistics require an actual reviewed bonus before rolling',async()=>{
 const f=await setup();delete f.read('characters','enemy').abilities;const before=structuredClone([...f.store]);await assert.rejects(save(f),/saving throw bonus/);assert.deepEqual([...f.store],before);const result=await save(f,{bonus:2,random:()=>0,choices:{...choices,note:'The DM reviewed the actual imported creature’s Wisdom saving throw as +2; its saved score was missing.'}});assert.equal(result.receipt.save.roll.bonus,2);assert.equal(result.receipt.save.roll.total,3);
});
