import {previewSpellTargetRecovery} from '../spells/spellRecoveryResolution.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_SPELLS,getDefaultSpellById as spell} from '../data/defaultSpells.js';
import {SPELL_BEHAVIOR_FAMILIES,SPELL_FAMILY_BY_ID} from '../data/spellBehaviorCatalog.js';
import {getSpellBehavior,getSpellBehaviorSpec,validateSpellBehavior,getPresetProjectileProfile} from '../spells/spellBehaviorPresets.js';
import {buildSpellPresetInventory} from '../spells/spellPresetInventory.js';
import {normalizeHomebrewSpell,homebrewSpellToCharacterCopy,validateHomebrewSpell} from '../spells/spellModel.js';
import {createIndependentSpellCopy,mergeSpellCreatorDraft} from '../spells/spellCreator.js';
import {createSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {spellAreaTrigger,spellAreaEventKey} from '../spells/spellAreas.js';
const spec=(...presets)=>({version:1,presets,params:{}});
const cast=(s,extra={})=>createSpellOutcomeRequest({id:'test-cast',spell:s,slot:{level:Math.max(1,s.level),spellSaveDc:15,spellAttackBonus:7,spellcastingModifier:4},target:{affectedTokens:[{id:'target'}],linkedPrimaryTargetId:'target'},areaMetrics:{width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5},casterToken:{id:'caster',linkedCharacterId:'source',x:40,y:50},tokens:[{id:'target',linkedCharacterId:'victim',x:50,y:50}],castingContext:{worldTime:100},random:()=>.5,...extra});

test('every catalog spell belongs to exactly one of 20 primary families; manual is distinct from supported results',()=>{
 const ids=Object.values(SPELL_BEHAVIOR_FAMILIES).flatMap(f=>f.spells.split(/\s+/));assert.equal(ids.length,new Set(ids).size);assert.equal(ids.length,368);assert.deepEqual([...ids].sort(),DEFAULT_SPELLS.map(s=>s.id).sort());
 const inventory=buildSpellPresetInventory(DEFAULT_SPELLS);assert.equal(inventory.groups.length,20);assert.equal(inventory.total,368);assert.equal(inventory.supportedResults,99);assert.equal(inventory.manual,269);assert.equal(inventory.spells.find(s=>s.id==='feather-fall').coverage,'supported-results');assert.equal(inventory.groups.reduce((n,g)=>n+g.total,0),368);
 assert.equal(SPELL_FAMILY_BY_ID['armor-of-agathys'],'temporary-hp');assert.equal(SPELL_FAMILY_BY_ID['acid-arrow'],'recurring-action');assert.equal(SPELL_FAMILY_BY_ID['summon-elemental'],'summon');assert.equal(inventory.spells.find(s=>s.id==='mass-heal').coverage,'supported-results');assert.equal(inventory.spells.find(s=>s.id==='acid-arrow').coverage,'supported-results');assert.match(inventory.spells.find(s=>s.id==='spirit-guardians').remaining,/Follows the caster/);
});

test('all configured catalog spells satisfy shared contracts and report geometry gaps separately',()=>{
 for(const s of DEFAULT_SPELLS)assert.deepEqual(validateSpellBehavior(s),[],s.id);
 const row=buildSpellPresetInventory(DEFAULT_SPELLS).spells.find(s=>s.id==='hypnotic-pattern');assert.equal(row.coverage,'supported-results');assert.deepEqual(row.warnings,[]);
});

test('an independently named Fireball template retains its recipe, scaling, and save behavior',()=>{
 const copied=createIndependentSpellCopy(spell('fireball'));copied.id='cinder-globe';copied.name='Cinder Globe';const normalized=normalizeHomebrewSpell(copied);
 assert.deepEqual(validateHomebrewSpell(normalized),[]);assert(getSpellBehavior(normalized).supported);
 const r=cast(normalized,{slot:{level:4,spellSaveDc:15}});assert.equal(r.damage[0].formula,'9d6');assert.equal(r.damage[0].damageType,'fire');assert.equal(r.save.ability,'dex');assert.equal(getSpellTargetAmounts(r,'target',{target:{outcome:'saved'}}).damage,18);
 const copy=homebrewSpellToCharacterCopy(normalized,{idFactory:()=> 'character-spell'});assert(getSpellBehavior(copy).supported);assert.deepEqual(copy.behavior,normalized.behavior);assert.equal(copy.id,'character-spell');
});

test('new custom presets execute with independent IDs and normalized damage types',()=>{
 const s=normalizeHomebrewSpell({id:'custom-cold-cone',name:'Cold Cone',level:1,range:'60 feet',duration:'Instantaneous',saveAbility:'dex',saveSuccess:'half',damageDice:'2d6',damageType:'Cold',behavior:spec('save-damage')});assert.deepEqual(validateHomebrewSpell(s),[]);
 const r=cast(s);assert.equal(r.damage[0].damageType,'cold');assert.equal(getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save'}}).damage,8);assert.equal(getSpellTargetAmounts(r,'target',{target:{outcome:'saved'}}).damage,4);
});

test('projectile recipes control count and shared rolls without matching spell names',()=>{
 const s={...spell('magic-missile'),id:'silver-darts',behavior:getSpellBehaviorSpec(spell('magic-missile'))};assert.equal(getPresetProjectileProfile(s,4,1).count,6);
 let rolls=0;const r=cast(s,{slot:{level:1},target:{affectedTokens:[{id:'target'}],projectiles:[{targetId:'target',damage:'1d4 + 1 force'},{targetId:'target',damage:'1d4 + 1 force'},{targetId:'target',damage:'1d4 + 1 force'}]},random:()=>{rolls++;return .5;}});assert.equal(rolls,1);assert.equal(getSpellTargetAmounts(r,'target').damage,12);
 const beam={...spell('eldritch-blast'),id:'starlight-beam',behavior:getSpellBehaviorSpec(spell('eldritch-blast'))};assert.equal(getPresetProjectileProfile(beam,0,17).count,4);
});

test('custom conditions and restoration follow their preset trigger and selection rules',()=>{
 const s=normalizeHomebrewSpell({id:'custom-snare',name:'Snare',duration:'1 minute',range:'60 feet',saveAbility:'wis',saveSuccess:'none',effects:[{type:'condition',condition:'restrained'}],behavior:spec('condition-on-save')});assert.deepEqual(validateHomebrewSpell(s),[]);const r=cast(s);assert.deepEqual(getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save'}}).conditions,['restrained']);assert.deepEqual(getSpellTargetAmounts(r,'target',{target:{outcome:'saved'}}).conditions,[]);
 const rest={...spell('lesser-restoration'),id:'custom-cleanse',behavior:getSpellBehaviorSpec(spell('lesser-restoration'))};assert.deepEqual(getSpellTargetAmounts(cast(rest),'target',{target:{removeCondition:'poisoned'}},{},{id:'target',linkedCharacterId:'victim'},{context:{worldTime:100}}).removesConditions,['poisoned']);
});

test('area recipes carry slot scaling, separate phases, and receipt rules to independent copies',()=>{
 const moon=getSpellBehaviorSpec(spell('moonbeam')).params.area,hadar=getSpellBehaviorSpec(spell('hunger-of-hadar')).params.area;
 const zone={spellId:'silver-moon',areaBehavior:moon,slotLevel:4,saveDc:16};assert.equal(spellAreaTrigger(zone,'start').formula,'4d10');assert.equal(spellAreaEventKey(zone,{id:'victim'},'enter',2),spellAreaEventKey(zone,{id:'victim'},'start',2));
 const dark={spellId:'void-area',areaBehavior:hadar,slotLevel:9,saveDc:16};assert.equal(spellAreaTrigger(dark,'start').damageType,'cold');assert.equal(spellAreaTrigger(dark,'end').damageType,'acid');assert.equal(spellAreaTrigger(dark,'end').save.success,'none');
});

test('preset restrictions are saved rules and do not depend on the original spell ID',()=>{
 const heal={...spell('cure-wounds'),id:'custom-cure',behavior:getSpellBehaviorSpec(spell('cure-wounds'))};const r=cast(heal);assert.equal(getSpellTargetAmounts(r,'target',{}, {type:'undead'}).healing,0);
 const hold={...spell('hold-person'),id:'custom-hold',behavior:getSpellBehaviorSpec(spell('hold-person'))};assert.deepEqual(getSpellTargetAmounts(cast(hold),'target',{target:{outcome:'failed-save'}},{type:'dragon'}).conditions,[]);
});

test('invalid or incompatible presets cannot silently enable results',()=>{
 const base={id:'custom',name:'Custom',level:1,range:'60 feet',duration:'Instantaneous',damageDice:'2d6',damageType:'fire',saveAbility:'dex',saveSuccess:'half'};
 for(const behavior of [{version:999,presets:['save-damage']},spec('not-a-preset'),spec('save-damage','attack-damage'),{version:1,presets:['save-damage'],params:{typo:true}}, {version:1,presets:['restoration'],params:{removesConditions:['not-a-condition']}}, {version:1,presets:['condition-on-save'],params:{conditions:[null]}}, {version:1,presets:['save-damage'],params:{maxTargets:25}}]){assert(validateSpellBehavior({...base,behavior}).length);assert.equal(getSpellBehavior({...base,behavior}).supported,false);}
 assert(validateSpellBehavior({...base,damageType:'',behavior:spec('save-damage')}).length);assert(validateSpellBehavior({...base,saveAbility:'',behavior:spec('save-damage')}).length);assert(validateSpellBehavior({...base,duration:'1 minute',behavior:spec('save-damage')}).length);
 assert.equal(getSpellBehavior({id:'constructor'}).supported,false);assert.equal(getSpellBehavior({...base,behavior:spec('manual')}).supported,false);
});

test('recipe reads are independent and legacy pending results still use the same restrictions',()=>{
 const specA=getSpellBehaviorSpec(spell('hold-person'));specA.params.allowedCreatureTypes.push('dragon');assert.deepEqual(getSpellBehaviorSpec(spell('hold-person')).params.allowedCreatureTypes,['humanoid']);
 const legacy=cast(spell('hold-person'));delete legacy.rules;assert.deepEqual(getSpellTargetAmounts(legacy,'target',{target:{outcome:'failed-save'}},{type:'dragon'}).conditions,[]);
});

test('editing a copied area duration updates its shared recipe without changing the source',()=>{
 const source={...spell('moonbeam'),behavior:getSpellBehaviorSpec(spell('moonbeam'))};
 const merged=mergeSpellCreatorDraft(source,{duration:'Up to 2 minutes',concentration:true},{duration:source.duration,concentration:true});
 assert.equal(merged.behavior.params.area.durationSeconds,120);assert.equal(source.behavior.params.area.durationSeconds,60);assert.deepEqual(validateSpellBehavior(merged),[]);
});

test('shared damage presets support mixed dice and criticals without doubling flat modifiers',()=>{
 const s=normalizeHomebrewSpell({id:'mixed-bolt',name:'Mixed Bolt',level:1,duration:'Instantaneous',range:'60 feet',attackType:'ranged',damageDice:'2d6 + 1d4 + 4',damageType:'Force',behavior:spec('attack-damage')});
 assert.deepEqual(validateHomebrewSpell(s),[]);const request=cast(s);assert.equal(request.damage[0].total,15);assert.equal(request.damage[0].criticalBonus,11);assert.equal(getSpellTargetAmounts(request,'target',{target:{outcome:'critical'}}).damage,26);
 assert(validateSpellBehavior({...s,damage:[],damageDice:'101d6'}).length);
});

test('hit-effect presets validate compatible modifiers, trigger and duration and survive copies',()=>{
 const s=spell('ray-of-frost'),b=getSpellBehaviorSpec(s);assert.equal(b.params.riders[0].modifiers[0].value,10);assert.deepEqual(validateSpellBehavior(s),[]);
 for(const rider of [{...b.params.riders[0],when:'failed-save'},{...b.params.riders[0],duration:'permanent'},{...b.params.riders[0],modifiers:[{kind:'ac',mode:'bonus',value:100}]}])assert(validateSpellBehavior({...s,behavior:{...b,params:{riders:[rider]}}}).length);
 const copy=createIndependentSpellCopy(s);assert.equal(getSpellBehavior(copy).riders[0].duration,'until-start-source-turn');
});

test('manual secondary-rule guidance travels with renamed spell copies and rejects invalid payloads',()=>{
 const original=spell('fire-bolt'),copy=createIndependentSpellCopy(original);copy.name='Dawn Spear';const request=cast(copy);assert.match(request.notes,/Ignition/);assert.equal(getSpellBehavior(copy).manualRules.length,1);const behavior=getSpellBehaviorSpec(original);assert(validateSpellBehavior({...original,behavior:{...behavior,params:{...behavior.params,manualRules:[{}]}}}).length>0);
});


test('roll-die presets preserve renamed copies and reject incompatible dice and trigger combinations',()=>{
 const source=spell('bless'),copy=createIndependentSpellCopy(source);copy.name='Song of Courage';assert.deepEqual(validateSpellBehavior(copy),[]);assert.equal(getSpellBehavior(copy).modifiers.length,2);assert.deepEqual(getSpellBehavior(copy).targets,{baseCount:3,baseLevel:1,perSlot:1});
 for(const modifier of [{kind:'attack-roll-die',mode:'set',value:4},{kind:'saving-throw-die',mode:'bonus',value:1},{kind:'saving-throw-die',mode:'bonus',value:4.5},{kind:'attack-roll-die',mode:'bonus',value:4,attackCategory:'unknown'}]){const bad={...copy,behavior:{...copy.behavior,params:{...copy.behavior.params,modifiers:[modifier]}}};assert(validateSpellBehavior(bad).length);}
 const bane=createIndependentSpellCopy(spell('bane'));bane.name='Sour Note';const request=cast(bane);assert.equal(request.rules.modifierWhen,'failed-save');assert.deepEqual(getSpellTargetAmounts(request,'target',{target:{outcome:'saved'}}).modifiers,[]);assert.equal(getSpellTargetAmounts(request,'target',{target:{outcome:'failed-save'}}).modifiers.length,2);
});

test('defense presets survive independent copies, reject incompatible casting rules and retain edited profile fields',async()=>{
 const {getReactionDefenseProfile}=await import('../combat/reactionDefenses.js'),source=spell('shield'),copy=createIndependentSpellCopy(source);copy.name='Silver Aegis';assert.deepEqual(validateHomebrewSpell(copy),[]);assert.equal(getReactionDefenseProfile(copy).armorClassBonus,5);assert.equal(cast(copy),null);const profile=getSpellBehavior(copy).reactionDefense;
 for(const patch of [{damageDice:'1d6'},{saveAbility:'dex'},{behavior:{...copy.behavior,params:{...copy.behavior.params,maxTargets:3}}},{duration:'1 minute',targeting:{...copy.targeting,duration:{type:'timed',amount:1,unit:'minutes'}}}, {range:'60 feet'},{castingTime:'1 action'},{concentration:true},{behavior:{...copy.behavior,presets:['reaction-defense','buff']}},{behavior:{...copy.behavior,params:{reactionDefense:{...profile,armorClassBonus:0}}}}]){const bad={...copy,...patch};assert(validateSpellBehavior(bad).length);assert.equal(getReactionDefenseProfile(bad),null);}
 const base={...copy,defenseAcBonus:5,defenseWard:true},edited={...copy,defenseAcBonus:3,defenseWard:false};const saved=mergeSpellCreatorDraft(copy,edited,base);assert.equal(saved.behavior.params.reactionDefense.armorClassBonus,3);assert.equal(saved.behavior.params.reactionDefense.wardTag,undefined);assert.equal(saved.defenseAcBonus,undefined);assert.equal(getSpellBehavior(source).reactionDefense.armorClassBonus,5);
});


test('interruption presets retain independent identities and reject silently ignored spell effects',async()=>{
 const {COUNTERSPELL_2014_PROFILE:profile}=await import('../data/spellInterruptionProfiles.js'),{getCounterspellProfile}=await import('../combat/counterspellOptions.js');
 const source={...spell('counterspell'),behavior:{version:1,presets:['spell-interruption'],params:{interruption:structuredClone(profile)}}},copy=createIndependentSpellCopy(source);copy.id='silver-interruption';copy.name='Silver Interruption';
 assert.deepEqual(validateHomebrewSpell(copy),[]);assert.deepEqual(getCounterspellProfile(copy),profile);assert.deepEqual(getSpellBehavior(copy).interruption,profile);assert.equal(cast(copy),null);const characterCopy=homebrewSpellToCharacterCopy(copy,{idFactory:()=> 'owned-interruption'});assert.deepEqual(getCounterspellProfile(characterCopy),profile);
 for(const patch of [{level:2},{rulesEdition:'2024'},{mechanicsEdition:'2024'},{range:'120 feet'},{castingTime:'1 action'},{duration:'1 minute'},{damageDice:'1d6'},{temporaryHp:5},{temporaryHpBySlotLevel:{3:'1d6'}},{effects:[{type:'condition',condition:'poisoned'}]},{conditions:{}},{conditions:['poisoned']},{targetType:'object'},{areaShape:'sphere'},{healingDice:'1d4'},{concentration:true},{behavior:{...copy.behavior,params:{...copy.behavior.params,maxTargets:2}}}]){const bad={...copy,...patch};assert(validateSpellBehavior(bad).length,JSON.stringify(patch));assert.equal(getCounterspellProfile(bad),null);}
 assert.deepEqual(getCounterspellProfile(source),profile);
});

test('renamed condition presets retain exclusions, dependencies and movement rules through library and character copies',()=>{
 for(const id of ['hold-monster','hypnotic-pattern','hideous-laughter']){
  const independent=createIndependentSpellCopy(spell(id));independent.id='custom-'+id;independent.name='Independent '+spell(id).name;const library=normalizeHomebrewSpell(independent);assert.deepEqual(validateHomebrewSpell(library),[]);const character=homebrewSpellToCharacterCopy(library,{idFactory:()=> 'character-'+id});assert.deepEqual(character.behavior,library.behavior);const request=cast(character);
  if(id==='hold-monster'){assert.deepEqual(request.rules.excludedCreatureTypes,['undead']);assert.deepEqual(getSpellTargetAmounts(request,'target',{}, {creatureType:'undead'}).conditions,[]);}
  else if(id==='hypnotic-pattern'){const condition=request.conditions.find(row=>row.id==='incapacitated');assert.equal(condition.requiresCondition,'charmed');assert.deepEqual(condition.modifiers,[{kind:'speed',mode:'maximum',value:0}]);}
  else {assert.deepEqual(request.conditions.find(row=>row.id==='incapacitated').modifiers,[{kind:'standing-restriction',mode:'restricted'}]);assert.deepEqual(request.rules.abilityScoreLimit,{ability:'int',minimum:5});}
 }
});

test('damage-triggered save profiles survive independently renamed library and character spell copies',()=>{
 const copy=createIndependentSpellCopy(spell('hideous-laughter'));copy.name='Independent Laughter';const library=normalizeHomebrewSpell({...copy,id:'independent-laughter'}),character=homebrewSpellToCharacterCopy(library);for(const value of [copy,library,character])assert.deepEqual(getSpellBehavior(value).conditions.find(condition=>condition.id==='incapacitated').damageSave,{ability:'wis',rollMode:'advantage'});
});


test('conditional damage is a portable validated preset, while unapproved dice choices stay manual',()=>{
 const original=spell('toll-the-dead'),copy=createIndependentSpellCopy(original);copy.id='grave-chime';copy.name='Grave Chime';
 const normalized=normalizeHomebrewSpell(copy);assert.deepEqual(validateHomebrewSpell(normalized),[]);assert(getSpellBehavior(normalized).supported);
 const request=cast(normalized);assert.equal(request.conditionalDamage.alternateDie,12);assert.equal(request.damage[0].formula,'1d8');assert.equal(request.conditionalDamage.damage[0].formula,'1d12');assert.match(original.damage[0].atCharacterLevel[1],/or/);
 for(const profile of [null,{when:'unknown',alternateDie:12},{when:'target-missing-hp',alternateDie:1},{when:'target-missing-hp',alternateDie:101},{when:'target-missing-hp',alternateDie:12,extra:true}]){
  const bad=structuredClone(normalized);bad.behavior.params.conditionalDamage=profile;assert(validateSpellBehavior(bad).length);assert.equal(getSpellBehavior(bad).supported,false);
 }
 const unmatched=structuredClone(normalized);unmatched.damage[0].dice='1d8 or 1d10';assert(validateSpellBehavior(unmatched).length);
 const unapproved=structuredClone(normalized);delete unapproved.behavior.params.conditionalDamage;assert(validateSpellBehavior(unapproved).length);
 const combined=structuredClone(normalized);combined.damage.push({...combined.damage[0]});assert(validateSpellBehavior(combined).length);
 const arms=createIndependentSpellCopy(spell('arms-of-hadar'));arms.id='shadow-arms';arms.name='Shadow Arms';assert.equal(cast(arms).riders[0].duration,'until-start-target-turn');
});

test('conditional saved damage rejects malformed alternative metadata without enabling arbitrary formulas',async()=>{
 const {isSpellOutcomeRequest}=await import('../spells/spellOutcomes.js');const r=cast(spell('toll-the-dead'));assert(isSpellOutcomeRequest(JSON.parse(JSON.stringify(r))));
 for(const mutate of [r=>r.conditionalDamage.damage[0].total=Infinity,r=>r.conditionalDamage.damage[0].formula='1d100',r=>r.conditionalDamage.damage[0].damageType='fire',r=>r.conditionalDamage.damage[0].rolls=[0],r=>r.conditionalDamage.extra=true,r=>r.conditionalDamage.damage.push({...r.conditionalDamage.damage[0]}),r=>r.units=[{id:'unit',targetId:'target',damage:r.damage}],r=>r.conditionalDamage.when='unknown']){
  const bad=structuredClone(r);mutate(bad);assert.equal(isSpellOutcomeRequest(bad),false);assert.throws(()=>getSpellTargetAmounts(bad,'target',{target:{outcome:'failed-save'}},{combat:{currentHp:1,maxHp:2}}),/Invalid stored/);
 }
});


test('stabilization copies retain strict target rules and reject combined or malformed saved automation',async()=>{
 const copy=createIndependentSpellCopy(spell('spare-the-dying'));copy.id='steady-soul';copy.name='Steady Soul';assert.deepEqual(validateHomebrewSpell(normalizeHomebrewSpell(copy)),[]);const r=cast(copy);assert.equal(r.stabilization,true);
 const {isSpellOutcomeRequest}=await import('../spells/spellOutcomes.js');assert(isSpellOutcomeRequest(r));
 for(const mutate of [r=>r.stabilization='true',r=>r.stabilization=false,r=>r.damage=[{formula:'1d8',total:5,damageType:'fire'}],r=>r.conditions=[{id:'unconscious',when:'always'}],r=>r.modifiers=[{kind:'speed',mode:'bonus',value:5}]]){const bad=structuredClone(r);mutate(bad);assert.equal(isSpellOutcomeRequest(bad),false);assert.throws(()=>getSpellTargetAmounts(bad,'target'),/Invalid stored/);}
 for(const mutate of [s=>s.behavior.presets.push('healing'),s=>s.behavior.params.excludedCreatureTypes=['undead'],s=>s.duration='1 hour',s=>s.concentration=true,s=>s.targeting.duration.concentration=true,s=>s.damageDice='1d8',s=>s.healingDice='1d8',s=>s.damage=[{dice:'1d8',damageType:'fire'}]]){const bad=structuredClone(copy);mutate(bad);assert(validateSpellBehavior(bad).length);assert.equal(getSpellBehavior(bad).supported,false);}
});

test('temporary HP recipes retain renamed library and character scaling and remain interruptible',async()=>{
 const {isSpellOutcomeRequest}=await import('../spells/spellOutcomes.js'),{createCastInterruption,validCastInterruption}=await import('../combat/castInterruptions.js');
 const original=spell('false-life');assert.deepEqual(original.healing,[]);assert.equal(original.temporaryHpBySlotLevel[9],'1d4 + 44');
 const copy=createIndependentSpellCopy(original);copy.id='borrowed-vigor';copy.name='Borrowed Vigor';const character=homebrewSpellToCharacterCopy(normalizeHomebrewSpell(copy));assert.equal(getSpellBehavior(character).supported,true);assert.deepEqual(character.temporaryHpBySlotLevel,original.temporaryHpBySlotLevel);
 for(const level of [1,2,9]){const request=cast(character,{slot:{level},casterToken:{id:'caster',linkedCharacterId:'hero'},tokens:[{id:'caster',linkedCharacterId:'hero'}],target:{affectedTokens:[{id:'caster'}]},castingContext:{worldTime:100}});assert.equal(request.schemaVersion,2);assert.equal(request.temporaryHp,7+5*(level-1));assert.deepEqual(request.healing,[]);assert.equal(isSpellOutcomeRequest(request),true);const interruption=createCastInterruption({id:'pool-interruption-'+level,sourceKind:'characters',sourceActorId:'hero',sourceToken:{id:'caster',linkedCharacterId:'hero'},request});assert.equal(validCastInterruption(interruption),true);}
 const manual={...copy,behavior:{version:1,presets:['manual'],params:{manualRules:['Resolve with DM.']}}};assert.equal(getSpellBehavior(manual).supported,false);
});

test('shared healing pools retain their budget and restoration rule through independent character copies',async()=>{
 const {isSpellOutcomeRequest}=await import('../spells/spellOutcomes.js'),original=spell('mass-heal'),renamed=createIndependentSpellCopy(original);renamed.id='shared-recovery';renamed.name='Shared Recovery';const copy=homebrewSpellToCharacterCopy(normalizeHomebrewSpell(renamed));assert.deepEqual(validateHomebrewSpell(copy),[]);assert.equal(getSpellBehavior(copy).supported,true);assert.deepEqual(copy.behavior.params.healingPool,{version:1,allocation:'per-target',restoration:'healed-targets'});
 const r=cast(copy);assert.equal(isSpellOutcomeRequest(r),true);const {createCastInterruption,validCastInterruption}=await import('../combat/castInterruptions.js');assert.equal(validCastInterruption(createCastInterruption({id:'shared-healing-interruption',sourceKind:'characters',sourceActorId:'hero',sourceToken:{id:'caster',linkedCharacterId:'hero'},request:r})),true);assert.equal(r.schemaVersion,4);assert(r.capabilities.includes('disease-recovery-v1'));assert.deepEqual(r.recovery.profile,copy.behavior.params.recovery);assert.equal(r.healing[0].total,700);const actor={creatureType:'humanoid',combat:{currentHp:0,maxHp:1000}},token={id:'target',linkedCharacterId:'victim'},context={worldTime:100},recoveryExpected=previewSpellTargetRecovery(r,'target',actor,token,context).expected;const amount=getSpellTargetAmounts(r,'target',{target:{healingAllocation:250,recoveryExpected}},actor,token,{context});assert.equal(amount.healing,250);assert.deepEqual(amount.removesConditions,['blinded','deafened']);assert.throws(()=>getSpellTargetAmounts(r,'target',{target:{healingAllocation:701}},{creatureType:'humanoid',combat:{currentHp:0,maxHp:1000}},{linkedCharacterId:'victim'}),/exceeds/);
 const manual={...copy,behavior:{version:1,presets:['manual'],params:{manualRules:['Resolve with DM.']}}};assert.equal(getSpellBehavior(manual).supported,false);
});

test('instant healing pools reject hidden repeat timing without altering existing custom spell data',()=>{
 const original=spell('mass-heal');for(const healingTiming of ['At the start of each turn',null,{},true]){const copy={...createIndependentSpellCopy(original),healingTiming},before=structuredClone(copy);assert.equal(getSpellBehavior(copy).supported,false);assert(validateSpellBehavior(copy).length);assert.equal(cast(copy),null);assert.deepEqual(copy,before);}assert.equal(getSpellBehavior({...original,healingTiming:''}).supported,true);
});

test('Ice Storm separates cold from slot-scaled bludgeoning in copied preset damage and defenses',()=>{
 const original=spell('ice-storm');assert.deepEqual(original.damage.map(row=>row.damageType),['bludgeoning','cold']);
 assert.equal(getSpellBehavior(original).supported,true);assert.equal(getSpellBehavior(original).terrain.kind,'difficult-ground');
 const copy=createIndependentSpellCopy(original);copy.id='independent-hail';copy.behavior={version:1,presets:['save-damage'],params:{manualRules:['The DM handles the remaining difficult terrain.']}};
 const character=homebrewSpellToCharacterCopy(normalizeHomebrewSpell(copy));
 for(let level=4;level<=9;level++){
  const request=cast(character,{slot:{level,spellSaveDc:16}}),bludgeoning=(level-2)*5;assert.deepEqual(request.damage.map(row=>[row.formula,row.damageType]),[[(level-2)+'d8','bludgeoning'],['4d6','cold']]);
  const decide=actor=>getSpellTargetAmounts(request,'target',{target:{outcome:'failed-save'}},actor).damage;assert.equal(decide({}),bludgeoning+16);assert.equal(decide({damageImmunities:['cold']}),bludgeoning);assert.equal(decide({damageResistances:['cold']}),bludgeoning+8);assert.equal(getSpellTargetAmounts(request,'target',{target:{outcome:'saved'}}).damage,Math.floor(bludgeoning/2)+8);
 }
 assert.deepEqual(original.damage.map(row=>row.damageType),['bludgeoning','cold']);
});
