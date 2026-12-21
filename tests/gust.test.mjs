import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior,validateSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {proposeSpellForcedMovement} from '../spells/spellForcedMovement.js';
import {createGuidedSpellCast,decideGuidedSpellCast} from '../spells/guidedSpellCasts.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {createIndependentSpellCopy} from '../spells/spellCreator.js';
import {normalizeHomebrewSpell,homebrewSpellToCharacterCopy} from '../spells/spellModel.js';

const spell=getDefaultSpellById('gust'),caster={id:'caster',linkedCharacterId:'mage',x:40,y:50,sizeCategory:'medium'},target={id:'target',linkedCharacterId:'victim',x:50,y:50,sizeCategory:'medium'};
const make=(targets=[target])=>createSpellOutcomeRequest({id:'gust',spell,slot:{kind:'cantrip',level:0,spellSaveDc:13},casterToken:caster,tokens:targets,target:{affectedTokens:targets},areaMetrics:{width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5},random:()=>{throw Error('A push cannot roll damage.');}});
test('Gust uses one saved Strength save and a five-foot size-limited push with zero damage',()=>{
 const behavior=getSpellBehavior(spell),request=make();assert.equal(behavior.supported,true);assert.deepEqual(behavior.errors,[]);
 assert(isSpellOutcomeRequest(request));assert.equal(request.save.ability,'str');assert.deepEqual(request.damage,[]);
 for(const outcome of ['failed-save','saved'])assert.equal(getSpellTargetAmounts(request,'target',{target:{outcome}}).damage,0);
 assert.equal(request.forcedMovement.profile.maximumSize,'medium');assert.equal(request.forcedMovement.profile.distanceFeet,5);
 assert.throws(()=>make([target,{...target,id:'another',linkedCharacterId:'someone'}]),/target|creature|one/i);
});

for(const size of ['tiny','small','medium','large','huge','gargantuan'])test('Gust shares the movement engine size check for '+size,()=>{
 const request=make(),plan=proposeSpellForcedMovement({profile:request.forcedMovement.profile,origin:request.forcedMovement.origin,target:{...target,sizeCategory:size},scale:request.forcedMovement.scale,context:{mapId:'',sceneId:'',floorId:''}});
 assert.equal(plan.status,['tiny','small','medium'].includes(size)?'ready':'ineligible');
 if(plan.status==='ready'){assert.equal(plan.distanceFeet,5);assert.equal(plan.to.x,55);}
});

test('save-and-move refuses incompatible damage, concentration, side effects and missing movement rules',()=>{
 for(const patch of [{damage:[{dice:'1d6',damageType:'force'}]},{concentration:true},{effects:[{type:'condition',id:'prone'}]}])assert(validateSpellBehavior({...spell,...patch}).some(error=>error.includes('Save-and-move')));
 const bad={...spell,behavior:{version:1,presets:['save-movement'],params:{maxTargets:1}}};assert(validateSpellBehavior(bad).some(error=>error.includes('Save-and-move')));
});

test('renamed homebrew and character copies retain the shared push and guided alternatives without modifying the original',()=>{
 const copy=createIndependentSpellCopy(spell);copy.id='custom-air-push';copy.name='Custom Air Push';
 const normalized=normalizeHomebrewSpell(copy),characterCopy=homebrewSpellToCharacterCopy(normalized);
 for(const entry of [normalized,characterCopy]){const behavior=getSpellBehavior(entry);assert.equal(behavior.supported,true);assert.equal(behavior.forcedMovement.maximumSize,'medium');assert.equal(behavior.forcedMovement.distanceFeet,5);assert.equal(behavior.guidedAlternatives.alternatives.length,2);}
 assert.equal(spell.id,'gust');assert.equal(spell.name,'Gust');
});

test('Gust object and harmless-air alternatives retain a paid reviewed decision with no creature results',()=>{
 const actor={id:'mage',level:1,magic:{knownSpellIds:[spell.id]},combat:{currentHp:20,maxHp:20}},slot=getCharacterSpellSlotOptions(actor,spell)[0];
 for(const alternativeId of ['unattended-object','harmless-air']){
  const event=createGuidedSpellCast({id:alternativeId,spell,alternativeId,source:{kind:'characters',id:'mage'},sourceToken:caster,requesterUid:'owner',resourceSelection:slot,castingStats:{ability:slot.spellcastingAbility||'',modifier:slot.spellcastingModifier??null,saveDc:slot.spellSaveDc??null,attackBonus:slot.spellAttackBonus??null},declaration:{intent:'Use the chosen Gust alternative.',targets:'The marked courtyard location.'},context:{roomCode:'ROOM'},castingContext:{worldTime:100}});
  const paid=applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:event});assert.equal(paid.combat.spellOutcomes[0].guided.alternative.id,alternativeId);
  const decision=decideGuidedSpellCast(event,{commandId:'decision',byUid:'dm',outcome:'resolved',summary:'The DM checked and applied the declared harmless change.',reviewedRules:true}).record;
  assert.equal(decision.guided.status,'completed');assert.deepEqual(decision.damage,[]);assert.deepEqual(decision.targets,[]);
 }
 const paid=applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:make()});assert.equal(paid.combat.spellOutcomes[0].save.ability,'str');assert.equal(actor.combat.spellOutcomes,undefined);
});
