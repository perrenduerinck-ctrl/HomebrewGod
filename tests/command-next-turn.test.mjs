import test from 'node:test';
import assert from 'node:assert/strict';
import {commandCastingMemory} from './fixtures/command-casting.mjs';
import {approveCommandDeclaration} from '../spells/spellCommandDeclarationPersistence.js';
import {commandDeclarationSignature} from '../spells/spellCommandDeclaration.js';
import {resolveCommandSave,commandEffectSignature} from '../spells/spellCommandSavePersistence.js';
import {resolveCommandTurn,commandEffectOpportunity,commandTurnEventIdentity} from '../spells/spellCommandTurnPersistence.js';
import {projectCommandEffects} from '../spells/spellCommandCombat.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {getCombatActionBlockReason,activeCombatEffects} from '../effects/combatRules.js';
import {calculateEffectModifiers} from '../effects/effectModifiers.js';
import {getSavingThrowContext} from '../combat/savingThrows.js';
const path='rooms/PROJECTILES/';
const effects=f=>[...f.store].filter(([key])=>key.startsWith(path+'effects/')).map(([key,value])=>normalizeEffectInstance({...value,id:key.split('/').at(-1)}));
const effect=f=>effects(f).find(e=>e.definitionId==='spell-command-control');
async function setup(command='halt'){
 const f=commandCastingMemory(),choice={word:command==='custom'?'Listen':command,command,...(command==='custom'?{customInstructions:'Listen quietly to the next sentence, if able; the DM judges the actual behavior.'}:{})};await f.pay(f.create({choice}));const request=f.actor().combat.spellOutcomes[0];await approveCommandDeclaration({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:request.id,expectedDeclaration:commandDeclarationSignature(request),reviewedRules:true,note:'Confirm original word, actual recipients, paid slot and Action.'});
 await resolveCommandSave({...f.deps,effectId:effect(f).id,expectedEffect:commandEffectSignature(effect(f)),reviewedRules:true,choices:{targetCreatureType:'humanoid',casterSight:true,understandsLanguage:true,directlyHarmful:false,note:'Actual original facts verified.'},external:{outcome:'failed-save',acknowledgeModifiers:true,acknowledgeOptionalBonus:true}});return f;
}
const resolve=(f,extra={})=>resolveCommandTurn({...f.deps,effectId:effect(f).id,expectedEvent:commandTurnEventIdentity(effect(f),f.read()),reviewedRules:true,summary:'The DM records the actual original commanded behavior and ends this recipient’s turn.',...extra});
const projected=f=>projectCommandEffects(effects(f),f.read());

test('Halt affects only the original next physical turn, blocks free/action/bonus/reaction and movement, and preserves concentration and WIS saves',async()=>{
 const f=await setup();assert.equal(commandEffectOpportunity(effect(f),f.read()).kind,'waiting');assert.equal(getCombatActionBlockReason({effects:projected(f),resource:'action'}),'');assert.equal(calculateEffectModifiers({base:{speed:30},effects:projected(f)}).speed,30);await assert.rejects(resolve(f),/original due/);f.read().worldTime+=6;assert.equal(commandEffectOpportunity(effect(f),f.read()).kind,'waiting');f.nextTurn(f.target.id);
 for(const resource of ['free','action','bonus','reaction'])assert.match(getCombatActionBlockReason({effects:projected(f),resource}),/Command/);assert.equal(calculateEffectModifiers({base:{speed:30},effects:projected(f)}).speed,0);assert.equal(getSavingThrowContext({ability:'wis',effects:projected(f),bonus:2}).automaticFailure,false);assert.equal(f.actor().combat.concentration.spellId,'bless');
 const first=await resolve(f,{decisionId:'halt-turn'});assert.equal(first.receipt.word,'halt');assert.equal(first.receipt.ended,false);assert.equal(effect(f).spell.commandState,'turn-finished');assert.match(getCombatActionBlockReason({effects:projected(f),resource:'free'}),/Command/);await assert.rejects(resolve(f),/original due/);f.nextTurn(f.ally.id);assert.equal(commandEffectOpportunity(effect(f),f.read()).kind,'ended');assert.equal(getCombatActionBlockReason({effects:projected(f),resource:'action'}),'');await resolve(f,{operation:'cleanup'});assert.equal(effect(f),undefined);assert.equal(f.actor().combat.concentration.spellId,'bless');
});

test('Grovel becomes Prone on the actual next turn, ends that turn and remains Prone after original Command cleanup',async()=>{
 const f=await setup('grovel');assert.equal(effects(f).some(e=>e.definitionId==='prone'),false);f.nextTurn(f.target.id);const result=await resolve(f,{decisionId:'grovel-turn'});assert(result.receipt.proneEffectId);assert.equal(effects(f).filter(e=>e.definitionId==='prone').length,1);assert.equal(calculateEffectModifiers({base:{speed:30},effects:projected(f)}).speed,0);const actor=f.read('characters','enemy'),token=f.read('tokens',f.target.id);assert(activeCombatEffects({actor,token,effects:projected(f)}).some(e=>(e.definitionId||e.id)==='prone'));f.nextTurn(f.ally.id);await resolve(f,{operation:'cleanup'});assert.equal(effect(f),undefined);assert.equal(effects(f).filter(e=>e.definitionId==='prone').length,1);assert.equal(f.read('characters','enemy').combat.effectConditions[result.receipt.proneEffectId],'prone');
});

for(const command of ['approach','drop','flee','custom'])test(command+' records actual DM-resolved behavior, never invents a route or deletes possessions, and ends only the original turn',async()=>{
 const f=await setup(command);f.read('characters','enemy').equipment={items:[{id:'sword',name:'Sword'}]};const before=structuredClone(f.read('tokens',f.target.id));f.nextTurn(f.target.id);const result=await resolve(f,{summary:'The DM resolved the actual '+command+' instruction with normal map/inventory tools, verified the safe route or possessions, and recorded the exact result.'});assert.equal(result.receipt.command,command);assert.equal(result.receipt.operation,'resolve');assert.equal(result.receipt.ended,false);assert.equal(result.receipt.proneEffectId,'');assert.deepEqual(f.read('tokens',f.target.id),before);assert.equal(f.read('characters','enemy').equipment.items[0].id,'sword');assert.match(getCombatActionBlockReason({effects:projected(f),resource:'free'}),/Command/);f.nextTurn(f.ally.id);await resolve(f,{operation:'cleanup'});assert.equal(effects(f).length,0);
});

test('genuine inability ends the spell without Grovel Prone; replay retains one original decision',async()=>{
 const f=await setup('grovel');f.nextTurn(f.target.id);const opts={...f.deps,effectId:effect(f).id,expectedEvent:commandTurnEventIdentity(effect(f),f.read()),decisionId:'unable-original',outcome:'unable',summary:'This creature is physically unable to obey this actual order; the DM ends the spell.',reviewedRules:true};const result=await resolveCommandTurn(opts);assert.equal(result.receipt.proneEffectId,'');assert.equal(result.receipt.ended,true);assert.equal((await resolveCommandTurn(opts)).alreadyResolved,true);assert.equal(effects(f).length,0);assert.equal(f.read().commandEvents.filter(r=>r.kind==='turn').length,1);
});

test('missing or replaced turn history requires an explicit current/historical decision and never reapplies historical Grovel',async()=>{
 const f=await setup('grovel');delete f.read().spellTurns;await assert.rejects(resolve(f),/Explicitly distinguish/);await resolve(f,{timingDecision:'already-resolved',summary:'The actual commanded turn happened while offline; the DM records its historical resolution without applying it on a later turn.'});assert.equal(effects(f).length,0);assert.equal(f.read().commandEvents.at(-1).proneEffectId,'');
 const current=await setup('grovel');delete current.read().spellTurns;await resolve(current,{timingDecision:'current-next-turn',summary:'Outside initiative the DM confirms that this is the actual original next turn now, then applies Grovel and ends it.'});assert.equal(effects(current).filter(e=>e.definitionId==='prone').length,1);assert.equal(effect(current).spell.commandState,'turn-finished');await resolve(current,{operation:'cleanup',summary:'The DM confirms this untracked original turn has actually ended.'});assert.equal(effects(current).length,1);
});

test('relinked or removed original creatures allow recorded correction and no behavior, while changed turns or non-DMs reject atomically',async()=>{
 for(const change of [(f,opts)=>{opts.userUid='owner';},(f)=>{f.nextTurn(f.ally.id);},(f)=>{f.read('tokens',f.target.id).linkedCharacterId='ally';}]){const f=await setup();f.nextTurn(f.target.id);const opts={...f.deps,effectId:effect(f).id,expectedEvent:commandTurnEventIdentity(effect(f),f.read()),reviewedRules:true,summary:'Original behavior reviewed.'};change(f,opts);const before=structuredClone([...f.store]);await assert.rejects(resolveCommandTurn(opts));assert.deepEqual([...f.store],before);}
 const f=await setup('grovel');f.store.delete(path+'tokens/'+f.target.id);await resolve(f,{operation:'correction',summary:'The original recipient token was removed; clean only its original Command record and retain its paid cast and decision history.'});assert.equal(effects(f).length,0);assert.equal(f.read('characters','enemy').combat.effectConditions&&Object.keys(f.read('characters','enemy').combat.effectConditions).length,0);
});
