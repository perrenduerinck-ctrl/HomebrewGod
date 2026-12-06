import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createIndependentSpellCopy,mergeSpellCreatorDraft} from '../spells/spellCreator.js';
import {normalizeHomebrewSpell,homebrewSpellToCharacterCopy} from '../spells/spellModel.js';
import {getSpellBehavior,validateSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {validSpellTargetTypeEffects,getSpellTargetTypeState} from '../spells/spellTargetTypeEffects.js';
import {getSavingThrowContext,resolveSavingThrow} from '../combat/savingThrows.js';
import {rollSpellDice} from '../spells/spellDice.js';
const profile=()=>({version:1,rules:[{creatureTypes:['plant'],saveMode:'disadvantage',maximizeDamage:true}]});
function recipe(){return {...createIndependentSpellCopy(getDefaultSpellById('blight')),id:'type-damage-copy',behavior:{version:1,presets:['save-damage'],params:{targetTypeEffects:profile(),excludedCreatureTypes:['undead','construct'],maxTargets:1}}};}
const cast=(slotLevel=4)=>createSpellOutcomeRequest({id:'type-cast',spell:recipe(),slot:{level:slotLevel,spellSaveDc:16},casterToken:{id:'caster'},target:{affectedTokens:[{id:'target'}]},tokens:[{id:'target',linkedCharacterId:'victim'}],random:()=>0});
const decisions=(outcome='failed-save',extra={})=>({target:{outcome,acknowledgeTargetTypeSave:true,...extra}});

test('a copied immediate damage recipe preserves type rules and explicit capability without modifying the catalog',()=>{
 const spell=recipe();assert.deepEqual(validateSpellBehavior(spell),[]);const request=cast();assert.equal(isSpellOutcomeRequest(request),true);assert.equal(request.schemaVersion,4);assert.deepEqual(request.capabilities,['target-type-effects-v1']);assert.equal(request.damage[0].total,8);
 const copy=homebrewSpellToCharacterCopy(normalizeHomebrewSpell(spell));assert.deepEqual(copy.behavior.params.targetTypeEffects,profile());assert.equal(getSpellBehavior(copy).supported,true);assert.equal(getSpellBehavior(getDefaultSpellById('blight')).guidedAlternatives.alternatives[0].id,'plant-object');
});

test('maximum damage uses the captured slot formula before save halves and creature defenses',()=>{
 const request=cast(),actor={creatureType:'plant'},resolve=(who=actor,outcome='failed-save')=>getSpellTargetAmounts(request,'target',decisions(outcome),who);
 assert.equal(resolve().damage,64);assert.equal(resolve(actor,'saved').damage,32);assert.equal(resolve({...actor,damageResistances:['necrotic']},'saved').damage,16);assert.equal(resolve({...actor,damageImmunities:['necrotic']}).damage,0);assert.equal(resolve({...actor,damageVulnerabilities:['necrotic']}).damage,128);assert.equal(resolve({creatureType:'humanoid'}).damage,8);
 assert.equal(getSpellTargetAmounts(cast(9),'target',decisions(),actor).damage,104);assert.match(resolve().notes,/maximum damage before save and defenses/);assert.equal(request.damage[0].total,8);
 for(const creatureType of ['construct','undead'])assert.equal(resolve({creatureType}).damage,0);
});

test('unknown and stale creature types require review, while skipped targets do not',()=>{
 const request=cast();assert.throws(()=>getSpellTargetAmounts(request,'target',decisions(),{}),/Confirm the target creature type/);assert.throws(()=>getSpellTargetAmounts(request,'target',decisions('failed-save',{targetCreatureType:'plant'}),{creatureType:'beast'}),/type changed/);
 assert.equal(getSpellTargetAmounts(request,'target',decisions('failed-save',{targetCreatureType:'plant'}),{}).damage,64);assert.equal(getSpellTargetAmounts(request,'target',{target:{outcome:'skip'}},{}).damage,0);
 assert.throws(()=>getSpellTargetAmounts(request,'target',decisions(),{creatureType:''},{creatureType:'plant'}),/Confirm the target creature type/);
 assert.equal(getSpellTargetAmounts(request,'target',decisions(),{type:'character',species:{creatureType:'plant'}}).damage,64);
});

test('type disadvantage combines with advantage and conditions using the normal saving throw engine',()=>{
 const state=getSpellTargetTypeState(cast(),{creatureType:'plant'}),context=getSavingThrowContext({ability:'con',bonus:0,effects:state.effects});assert.equal(context.rollMode,'disadvantage');assert.equal(resolveSavingThrow({dice:[18,2],dc:16,context}).outcome,'failed-save');
 const advantage={id:'other-effect',modifiers:[{kind:'saving-throw',mode:'advantage'}]};assert.equal(getSavingThrowContext({ability:'con',bonus:0,effects:[...state.effects,advantage]}).rollMode,'normal');assert.equal(getSavingThrowContext({ability:'con',bonus:0,effects:[...state.effects,...state.effects,advantage]}).rollMode,'normal');
 const request=cast();request.targetTypeEffects.rules=[{creatureTypes:['undead','ooze'],saveMode:'disadvantage'}];request.rules.excludedCreatureTypes=[];assert.equal(getSpellTargetTypeState(request,{creatureType:'ooze'}).saveMode,'disadvantage');assert.equal(getSpellTargetTypeState(request,{creatureType:'plant'}).saveMode,'normal');
});

test('external and stale recorded saves require an explicit current type-rule acknowledgement',()=>{
 const request=cast();assert.throws(()=>getSpellTargetAmounts(request,'target',{target:{outcome:'failed-save'}},{creatureType:'plant'}),/external saving throw/);
 const context=getSavingThrowContext({ability:'con',bonus:0,effects:getSpellTargetTypeState(request,{creatureType:'plant'}).effects}),roll={...resolveSavingThrow({dice:[18,2],dc:16,context}),targetCreatureType:'plant'};request.saveRolls={target:roll};assert.equal(isSpellOutcomeRequest(request),true);
 assert.equal(getSpellTargetAmounts(request,'target',{}, {creatureType:'plant'}).damage,64);assert.throws(()=>getSpellTargetAmounts(request,'target',{}, {creatureType:'beast'}),/changed since its recorded save/);assert.equal(getSpellTargetAmounts(request,'target',decisions('saved'),{creatureType:'beast'}).damage,4);
});

test('malformed, downgraded and incompatible captures are rejected rather than guessing',()=>{
 for(const change of [p=>p.version=2,p=>p.rules=[],p=>p.extra=true,p=>p.rules[0].saveMode='auto',p=>p.rules[0].maximizeDamage=false,p=>p.rules[0].creatureTypes=['object'],p=>p.rules.push({...p.rules[0]})]){const value=profile();change(value);assert.equal(validSpellTargetTypeEffects(value),false);}
 const request=cast();for(const patch of [{schemaVersion:1},{capabilities:[]},{targetTypeEffects:undefined},{targetTypeEffects:{...profile(),version:2}},{damage:[{...request.damage[0],total:999}]},{saveRolls:{target:{targetCreatureType:'object'}}},{conditionalDamage:{when:'target-missing-hp',alternateDie:12}},{units:[{id:'extra',targetId:'target',damage:request.damage}]}])assert.equal(isSpellOutcomeRequest({...request,...patch}),false,JSON.stringify(patch));
 const incompatible=recipe();incompatible.behavior.params.damagePool={baseLevel:4,die:6,dicePerSlot:1,choices:['necrotic']};assert.equal(getSpellBehavior(incompatible).supported,false);
});

test('creator edits retain independent type rules, reject incomplete rows and can remove the profile',()=>{
 const spell=recipe(),before=structuredClone(spell),baseline={targetTypeRules:profile().rules};
 const edited=mergeSpellCreatorDraft(spell,{targetTypeRules:[{creatureTypes:['ooze','undead'],saveMode:'advantage'}]},baseline);assert.deepEqual(edited.behavior.params.targetTypeEffects.rules,[{creatureTypes:['ooze','undead'],saveMode:'advantage'}]);assert.deepEqual(spell,before);assert.equal(getSpellBehavior({...edited,behavior:{...edited.behavior,params:{...edited.behavior.params,excludedCreatureTypes:[]}}}).supported,true);
 const bad=mergeSpellCreatorDraft(spell,{targetTypeRules:[{creatureTypes:[],maximizeDamage:true}]},baseline);assert.equal(getSpellBehavior(bad).supported,false);assert.deepEqual(bad.behavior.params.targetTypeEffects.rules[0].creatureTypes,[]);
 const removed=mergeSpellCreatorDraft(spell,{targetTypeRules:[]},baseline);assert.equal(removed.behavior.params.targetTypeEffects,undefined);assert.equal(removed.targetTypeRules,undefined);
});

test('maximum damage respects mixed component defenses and cannot create negative damage',()=>{
 const request=cast();request.damage.push({...rollSpellDice('2d6',()=>0),damageType:'fire',criticalBonus:0});assert.equal(isSpellOutcomeRequest(request),true);assert.equal(getSpellTargetAmounts(request,'target',decisions(),{creatureType:'plant',damageImmunities:['necrotic'],damageResistances:['fire']}).damage,6);
 request.damage=[{...rollSpellDice('-1'),damageType:'necrotic',criticalBonus:0}];assert.equal(isSpellOutcomeRequest(request),true);assert.equal(getSpellTargetAmounts(request,'target',decisions(),{creatureType:'plant'}).damage,0);
});

test('automatic condition failures need no external-save acknowledgement and retain explained DM overrides',()=>{
 const request=cast();request.save={...request.save,ability:'dex'};const actor={creatureType:'plant',combat:{conditions:['Stunned']}};assert.equal(getSpellTargetAmounts(request,'target',{},actor).damage,64);assert.throws(()=>getSpellTargetAmounts(request,'target',{target:{outcome:'saved'}},actor),/override reason/);assert.equal(getSpellTargetAmounts(request,'target',{target:{outcome:'saved',overrideAutomaticFailure:true,overrideReason:'Specific table ruling'}},actor).damage,32);
});
