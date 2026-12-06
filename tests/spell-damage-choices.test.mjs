import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior,validateSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {createIndependentSpellCopy,mergeSpellCreatorDraft} from '../spells/spellCreator.js';
import {normalizeHomebrewSpell,homebrewSpellToCharacterCopy,validateHomebrewSpell} from '../spells/spellModel.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {validSpellOutcomeProtocol} from '../spells/spellOutcomeProtocol.js';
import {validSpellDamageChoices,validSpellDamageChoiceDefinition,spellWithDamageChoiceDefaults,getSpellDamageChoiceSelections} from '../spells/spellDamageChoices.js';
import {createCastInterruption,validCastInterruption} from '../combat/castInterruptions.js';
const profile=()=>({version:1,components:[{index:1,types:['radiant','necrotic'],label:'Secondary damage'}]});
function wave(){const spell=createIndependentSpellCopy(getDefaultSpellById('destructive-wave'));spell.id='independent-wave';spell.behavior={version:1,presets:['save-damage','condition-on-save'],params:{damageChoices:profile(),conditions:[{id:'prone',when:'failed-save',duration:'until-removed'}],maxTargets:24,targets:{baseCount:24,baseLevel:5,perSlot:0}}};return spell;}
const cast=(spell=wave())=>createSpellOutcomeRequest({id:'chosen-damage',spell,slot:{level:5,spellSaveDc:16},casterToken:{id:'caster'},target:{affectedTokens:[{id:'target'}]},tokens:[{id:'target',linkedCharacterId:'ally'}],random:()=>.5});
const decisions=(type='necrotic',outcome='failed-save')=>({$spell:{damageChoice1:type},target:{outcome}});

test('choice recipes capture a versioned capability and one set of rolls that remains interruptible',()=>{
 const spell=wave(),before=structuredClone(spell);assert.deepEqual(validateSpellBehavior(spell),[]);const request=cast(spell);assert.equal(request.schemaVersion,4);assert.deepEqual(request.capabilities,['damage-type-choice-v1']);assert.deepEqual(request.damage.map(row=>row.total),[20,20]);assert.equal(isSpellOutcomeRequest(request),true);assert.equal(validCastInterruption(createCastInterruption({id:'choice-interruption',sourceKind:'characters',sourceActorId:'hero',sourceToken:{id:'caster',linkedCharacterId:'hero'},request})),true);assert.deepEqual(spell,before);
 const copy=homebrewSpellToCharacterCopy(normalizeHomebrewSpell(spell));assert.deepEqual(validateHomebrewSpell(copy),[]);assert.deepEqual(copy.behavior.params.damageChoices,profile());assert.equal(isSpellOutcomeRequest(cast(copy)),true);
});

test('base component choice uses its own defenses, save halves and failed-save condition',()=>{
 const request=cast(),resolve=(actor={},type='necrotic',outcome='failed-save')=>getSpellTargetAmounts(request,'target',decisions(type,outcome),actor);
 assert.equal(resolve().damage,40);assert.equal(resolve({damageImmunities:['necrotic']}).damage,20);assert.equal(resolve({damageResistances:['necrotic']}).damage,30);assert.equal(resolve({damageVulnerabilities:['necrotic']}).damage,60);assert.equal(resolve({damageResistances:['necrotic']},'necrotic','saved').damage,15);assert.equal(resolve({damageImmunities:['necrotic']},'radiant').damage,40);assert.deepEqual(resolve().conditions,['prone']);assert.deepEqual(resolve({},'necrotic','saved').conditions,[]);assert.match(resolve().notes,/Secondary damage: necrotic/);
 assert.throws(()=>getSpellTargetAmounts(request,'target',{target:{outcome:'failed-save'}}),/Choose secondary damage/);assert.throws(()=>getSpellTargetAmounts(request,'target',decisions('fire')),/Choose secondary damage/);assert.equal(getSpellTargetAmounts(request,'target',{target:{outcome:'skip'}}).damage,0);
});

test('unknown capabilities, downgrades and corrupt choice captures are rejected',()=>{
 const request=cast();for(const patch of [{schemaVersion:1},{schemaVersion:3},{capabilities:[]},{capabilities:['future-feature']},{capabilities:['damage-type-choice-v1','damage-type-choice-v1']},{damageChoices:undefined},{damageChoices:{...profile(),version:2}},{damageChoices:{...profile(),components:[{...profile().components[0],index:7}]}},{damageChoiceSelections:{1:'necrotic'}},{damage:[{...request.damage[0],total:999},request.damage[1]]}])assert.equal(isSpellOutcomeRequest({...request,...patch}),false,JSON.stringify(patch));
 assert.equal(validSpellOutcomeProtocol({schemaVersion:1}),true);assert.equal(validSpellOutcomeProtocol({schemaVersion:4,capabilities:['future-feature']}),false);
 const completed={...request,status:'applied',damageChoiceSelections:{1:'necrotic'}};assert.equal(isSpellOutcomeRequest(completed),true);assert.deepEqual(getSpellDamageChoiceSelections(completed),{1:'necrotic'});assert.equal(isSpellOutcomeRequest({...completed,damageChoiceSelections:{1:'fire'}}),false);
});

test('profiles reject invalid indices, duplicate types and incompatible damage definitions',()=>{
 for(const change of [p=>p.components[0].types=['radiant'],p=>p.components[0].types=['radiant','radiant'],p=>p.components[0].index=-1,p=>p.components.push(p.components[0]),p=>p.components[0].label='',p=>p.future=true]){const bad=profile();change(bad);assert.equal(validSpellDamageChoices(bad),false);}
 assert.equal(validSpellDamageChoiceDefinition({...wave(),damage:[{dice:'1d6',damageType:'cold'}]},profile()),false);assert.equal(getSpellBehavior({...wave(),behavior:{...wave().behavior,params:{...wave().behavior.params,healingPool:{version:1}}}}).supported,false);
 const source=wave(),copy=spellWithDamageChoiceDefaults(source,profile());assert.equal(copy.damage[1].damageType,'radiant');assert.equal(source.damage[1].damageType,'radiant or necrotic');
});

test('editing a primary component choice updates its summary and all copied mechanics together',()=>{
 const source=normalizeHomebrewSpell({...createIndependentSpellCopy(getDefaultSpellById('fire-bolt')),name:'Elemental Spark',behavior:{version:1,presets:['attack-damage'],params:{damageChoices:{version:1,components:[{index:0,types:['fire','cold'],label:'Spark damage'}]}}}}),before=structuredClone(source);
 const edited=mergeSpellCreatorDraft(source,{damageChoiceTypes:{0:'acid, lightning'}},{damageChoiceTypes:{0:'fire, cold'}});assert.equal(edited.damageType,'acid or lightning');assert.equal(edited.damage[0].damageType,'acid or lightning');assert.deepEqual(edited.behavior.params.damageChoices.components[0].types,['acid','lightning']);assert.deepEqual(validateHomebrewSpell(edited),[]);assert.deepEqual(source,before);
});

test('an imported malformed choice row is kept for review without crashing edits or mutating the source',()=>{
 const source=wave();source.behavior.params.damageChoices.components.push(null);const before=structuredClone(source);const edited=mergeSpellCreatorDraft(source,{damageChoiceTypes:{1:'cold, fire'}},{damageChoiceTypes:{1:'radiant, necrotic'}});assert.equal(getSpellBehavior(edited).supported,false);assert.deepEqual(source,before);assert.deepEqual(edited.behavior.params.damageChoices.components[0].types,['cold','fire']);assert.equal(edited.behavior.params.damageChoices.components[1],null);
});

test('a caster must declare each type before payment and the declaration survives targeting updates and confirmation',async()=>{
 const {createSpellCastingSession}=await import('../battleMap/castingSession.js');let payments=0,payload;
 const session=createSpellCastingSession({onConfirm:args=>{payments++;payload=args;return true;}}),config={spell:wave(),casterToken:{id:'caster'},slotOptions:[{kind:'normal',level:5,remaining:1}]},target={locked:true,validRange:true,affectedTokens:[{id:'target',name:'Target'}],availableTokens:[{id:'target',name:'Target'}]};session.begin(config);session.updateTarget(target);assert.equal(session.getState().canConfirm,false);assert.equal((await session.confirm()).ok,false);assert.equal(payments,0);assert.throws(()=>session.setDamageChoice(1,'fire'),/supported spell damage/);session.setDamageChoice(1,'necrotic');session.updateTarget(target);assert.equal(session.getState().canConfirm,true);assert.match(session.preview().damage[1],/5d6 necrotic/);assert.equal((await session.confirm()).ok,true);assert.equal(payments,1);assert.deepEqual(payload.target.declaredDamageChoices,{1:'necrotic'});assert.deepEqual(session.getState().resolution.declaredDamageChoices,{1:'necrotic'});session.reset();session.begin(config);session.updateTarget(target);assert.equal(session.getState().canConfirm,false);
});

test('declared types are validated, defaulted during review and retained separately from a recorded DM change',()=>{
 const args={id:'declared-choice',spell:wave(),slot:{level:5,spellSaveDc:16},casterToken:{id:'caster'},tokens:[{id:'target',linkedCharacterId:'ally'}],target:{affectedTokens:[{id:'target'}],declaredDamageChoices:{1:'necrotic'}},random:()=>.5};const request=createSpellOutcomeRequest(args);assert.equal(isSpellOutcomeRequest(request),true);assert.equal(getSpellTargetAmounts(request,'target',{target:{outcome:'failed-save'}},{damageImmunities:['necrotic']}).damage,20);const changed=getSpellTargetAmounts(request,'target',decisions('radiant'));assert.equal(changed.damage,40);assert.match(changed.notes,/DM changed the declared necrotic choice/);assert.equal(isSpellOutcomeRequest({...request,declaredDamageChoices:{1:'fire'}}),false);assert.throws(()=>createSpellOutcomeRequest({...args,target:{...args.target,declaredDamageChoices:{}}}),/Choose a supported damage type/);
});

test('selective self-area presets start empty and cannot spend until recipients are explicitly chosen',async()=>{
 const {createSpellCastingSession}=await import('../battleMap/castingSession.js');let paid=0;const source=getDefaultSpellById('destructive-wave'),session=createSpellCastingSession({onConfirm:()=>{paid++;return true;}});session.begin({spell:source,casterToken:{id:'caster'},slotOptions:[{kind:'normal',level:5,remaining:1}]});session.updateTarget({locked:true,validRange:true,affectedTokens:[{id:'caster'},{id:'friend'},{id:'enemy'}],availableTokens:[{id:'caster'},{id:'friend'},{id:'enemy'}]});session.setDamageChoice(1,'radiant');assert.deepEqual(session.preview().targetSelection.ids,[]);assert.equal(session.preview().targetSelection.valid,false);assert.equal((await session.confirm()).ok,false);assert.equal(paid,0);session.setCreatureTargets(['enemy']);assert.equal(session.preview().targetSelection.valid,true);assert.equal((await session.confirm()).ok,true);assert.equal(paid,1);const copy=homebrewSpellToCharacterCopy(normalizeHomebrewSpell(createIndependentSpellCopy(source)));assert.equal(copy.behavior.params.targets.initialSelection,'empty');
});
