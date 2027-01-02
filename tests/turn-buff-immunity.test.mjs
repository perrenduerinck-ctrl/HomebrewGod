import {projectCommandEffects} from '../spells/spellCommandCombat.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {chargedProjectileMemory} from './fixtures/charged-projectiles.mjs';
import {LEVEL_ONE_TURN_BUFF_PROFILES} from '../data/levelOneTurnBuffProfiles.js';
import {captureTurnBuff} from '../spells/spellTurnBuffProfile.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {CORE_CONDITION_DEFINITIONS} from '../effects/effectRegistry.js';
import {conditionEffects,activeCombatEffects,getCombatActionBlockReason} from '../effects/combatRules.js';
import {collectConditionSources,reviewFearMovement} from '../effects/conditionSourceRules.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {getAttackRollContext} from '../combat/attackRolls.js';
import {getSavingThrowContext} from '../combat/savingThrows.js';
import {getAbilityCheckEffectContext} from '../effects/effectModifiers.js';
import {reviewCreatureWardCondition} from '../spells/spellCreatureWard.js';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';
import {readFile} from 'node:fs/promises';
import {conditionActorKey,conditionEffectMatchesToken} from '../effects/conditionSourceRules.js';
import {turnBuffMemory as setup} from './fixtures/turn-buffs.mjs';

test('the actual map getter suppresses fear on the real recipient, deduplicates indexes and visibly rejects malformed immunity',async()=>{
 const f=setup(),source=await readFile(new URL('../app.js',import.meta.url),'utf8'),body=source.slice(source.indexOf('function getGameplayEffectsForToken('),source.indexOf('\nfunction getEffectiveTokenStats(')),warnings=[],runtime={getForToken:()=>f.effects,getForActor:()=>f.effects};
 const getter=new Function('tokenSystem','conditionActorKey','conditionEffectMatchesToken','activeCombatEffects','spellOutcomePanelSystem','gameplayEffectRuntime','spellAuraEffects','combatActionBarSystem','projectCommandEffects','currentRoomData',body+';return getGameplayEffectsForToken;')({getRoomTokens:()=>[f.target]},conditionActorKey,conditionEffectMatchesToken,activeCombatEffects,{getActorForToken:()=>f.actor,getAreas:()=>[]},runtime,()=>[],{setStatus:message=>warnings.push(message)},projectCommandEffects,{});
 assert.deepEqual(getter(f.target.id).map(e=>e.id),['bravery']);assert.equal(warnings.length,0);f.effects=[f.fear];assert(getter(f.target.id).some(e=>(e.definitionId||e.id)==='frightened'));
 f.effects=[f.fear,f.bravery,{...f.bravery,id:'malformed-command',spell:{targetActorKey:f.bravery.spell.targetActorKey,commandNeedsReview:true}}];assert.deepEqual(getter(f.target.id).map(e=>e.id),['bravery']);assert.match(warnings.at(-1),/Command/);
 f.effects=[f.fear,normalizeEffectInstance({...f.bravery,spell:{...f.bravery.spell,turnBuff:{...f.bravery.spell.turnBuff,amount:99}}})];assert(getter(f.target.id).some(e=>(e.definitionId||e.id)==='frightened'));assert.match(warnings.at(-1),/review.*turn-buff/i);assert.equal(f.actor.combat.conditions[0],'frightened');
});
test('active Heroism suppresses old frightened records and legacy mirrors without changing the saved fear or permanent actor conditions',()=>{
 const f=setup(),before=structuredClone([...f.store]);assert.equal(conditionEffects(f.actor,f.target,{effects:f.effects}).some(e=>e.id==='frightened'),false);const active=activeCombatEffects({actor:f.actor,token:f.target,effects:f.effects});assert.equal(active.some(e=>(e.definitionId||e.id)==='frightened'),false);assert.equal(collectConditionSources({actor:f.actor,token:f.target,effects:f.effects}).some(e=>(e.definitionId||e.id)==='frightened'),false);assert.deepEqual([...f.store],before);assert.equal(activeCombatEffects({actor:f.actor,token:f.target,effects:[f.fear]}).some(e=>(e.definitionId||e.id)==='frightened'),true);assert.equal(activeCombatEffects({actor:f.actor,token:f.target,effects:f.effects,inactiveEffectIds:['bravery']}).some(e=>(e.definitionId||e.id)==='frightened'),true);
});
test('attack and ability-check projections lose only frightened disadvantage, while other creatures and conditions keep their rules',()=>{
 const f=setup(),base={attacker:f.actor,attackerToken:f.target,target:{combat:{armorClass:12}},targetToken:{id:'opponent',linkedCharacterId:'opponent'},attackerCanSeeTarget:true,targetCanSeeAttacker:true,withinFiveFeet:true,fearSourceVisible:true,category:'weapon'};assert.equal(getAttackRollContext({...base,attackerEffects:f.effects}).rollMode,'normal');assert.equal(getAttackRollContext({...base,attackerEffects:[f.fear]}).rollMode,'disadvantage');assert.equal(getAttackRollContext({...base,attackerEffects:[f.fear],targetEffects:[f.bravery]}).rollMode,'disadvantage');const own=activeCombatEffects({actor:f.actor,token:f.target,effects:f.effects});assert.equal(getAbilityCheckEffectContext({effects:own,ability:'wis',fearSourceVisible:null}).needsReview,false);assert.equal(getAbilityCheckEffectContext({effects:own,ability:'wis',fearSourceVisible:true}).rollMode,'normal');f.target.conditions.push('stunned');assert.match(getCombatActionBlockReason({actor:f.actor,token:f.target,effects:f.effects,resource:'action'}),/incapacitated/i);assert.equal(getSavingThrowContext({ability:'str',actor:f.actor,token:f.target,effects:f.effects,bonus:0}).automaticFailure,true);
});
test('physical monster immunity stays on the actual victim; another copy cannot borrow its suppression',()=>{
 const f=setup({monster:true}),other={...f.target,id:'other-orc'};assert.equal(activeCombatEffects({actor:f.actor,token:f.target,effects:f.effects}).some(e=>(e.definitionId||e.id)==='frightened'),false);assert.equal(activeCombatEffects({actor:f.actor,token:other,effects:[f.bravery]}).some(e=>(e.definitionId||e.id)==='frightened'),true);assert.equal(reviewCreatureWardCondition({targetActor:f.actor,targetToken:other,targetEffects:[f.bravery],conditionId:'frightened'}).prevented,false);
});
test('canonical fresh effect reads suppress fear only while the original immunity concentration and clock remain active',async()=>{
 for(const ending of ['time','concentration']){const f=setup(),before=structuredClone([...f.store]);let active;await f.deps.runTransaction(f.deps.db,async tx=>{active=await readCombatEffectContext(tx,{...f.deps,token:f.target,context:{worldTime:100}});});assert.equal(active.effects.some(e=>(e.definitionId||e.id)==='frightened'),false);assert.equal(active.conditionSources.some(e=>(e.definitionId||e.id)==='frightened'),false);assert.deepEqual([...f.store],before);if(ending==='concentration')f.read('characters','ally').combat.concentration={spellId:'newer',startedAtMillis:888};await f.deps.runTransaction(f.deps.db,async tx=>{active=await readCombatEffectContext(tx,{...f.deps,token:f.target,context:{worldTime:ending==='time'?160:100}});});assert.equal(active.effects.some(e=>e.id==='original-fear'),true);assert.equal(active.conditionSources.some(e=>e.id==='original-fear'),true);assert(f.read('effects','original-fear'));assert.equal(f.read('characters','caster').combat.concentration.spellId,'cause-fear');}
});
test('immunity removes the fear movement restriction while preserving its original source for later resumption',()=>{
 const f=setup(),options={tokens:[{id:'caster-token',linkedCharacterId:'caster',position:{x:0,y:0,z:0}}],path:[{x:20,y:0,z:0},{x:10,y:0,z:0}],sceneId:'',floorId:''},suppressed=collectConditionSources({actor:f.actor,token:f.target,effects:f.effects}),original=collectConditionSources({actor:f.actor,token:f.target,effects:[f.fear]});assert.equal(reviewFearMovement({...options,conditions:suppressed}).blocked,false);assert.equal(reviewFearMovement({...options,conditions:original}).blocked,true);assert.equal(f.fear.spell.sourceActorKey,'characters:caster');
});
test('automatic and manual new frightened conditions are prevented, including environmental sources, before any write',async()=>{
 const f=setup(),review=reviewCreatureWardCondition({targetActor:f.actor,targetToken:f.target,targetEffects:f.effects,conditionId:'frightened'});assert.equal(review.prevented,true);assert.match(review.notes.join(' '),/immune/);assert.equal(reviewCreatureWardCondition({targetActor:f.actor,targetToken:f.target,targetEffects:f.effects,conditionId:'charmed'}).prevented,false);const record=normalizeEffectInstance({id:'new-environmental-fear',name:'Environmental fright',type:'condition',definitionId:'frightened',roomCode:'PROJECTILES',sourceId:'',targetTokenId:f.target.id,duration:{mode:'until-removed'}}),before=structuredClone([...f.store]);await assert.rejects(f.deps.runTransaction(f.deps.db,async tx=>{const prepared=await prepareConditionMutation(tx,{...f.deps,record});prepared.write();}),error=>error.code==='condition-immunity');assert.deepEqual([...f.store],before);
});
