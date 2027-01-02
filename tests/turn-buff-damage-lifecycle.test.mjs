import test from 'node:test';
import assert from 'node:assert/strict';
import {turnBuffCastingMemory} from './fixtures/turn-buff-casting.mjs';
import {recordGuidedSpellDecision} from '../spells/guidedSpellPersistence.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {turnBuffEventIdentity} from '../spells/spellTurnBuffTurns.js';
import {resolveTurnBuffTurn} from '../spells/spellTurnBuffPersistence.js';
import {temporaryHpPoolFacts,setManualTemporaryHp} from '../spells/spellTemporaryHp.js';
import {applyTypedCharacterDamage} from '../combat/typedDamagePersistence.js';
import {readOngoingDamageTarget,applyOngoingDamage,writeOngoingDamageTarget} from '../spells/spellOngoingDamageTarget.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
async function setup({monster=false}={}){
 const f=turnBuffCastingMemory();if(monster){delete f.target.linkedCharacterId;f.target.linkedMonsterId='orc';f.target.currentHp=30;f.target.maxHp=30;f.target.temporaryHp=0;f.store.set('rooms/PROJECTILES/monsters/orc',{ownerUid:'dm',revision:1,spellcasting:{}});}await f.pay();await recordGuidedSpellDecision({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'heroism-cast',commandId:'activate',outcome:'ongoing',summary:'The original willing touch and concentration are confirmed.',reviewedRules:true});const [path,raw]=[...f.store].find(([p])=>p.startsWith('rooms/PROJECTILES/effects/')),effect=normalizeEffectInstance({...raw,id:path.split('/').at(-1)});f.nextTurn('target-token');const state=()=>monster?f.read('tokens','target-token'):f.read('characters','enemy').combat;await resolveTurnBuffTurn({...f.deps,effectId:effect.id,commandId:'grant',expectedEvent:turnBuffEventIdentity(effect,f.read()),expectedPool:temporaryHpPoolFacts(state(),{worldTime:100}).facts,choice:'replace',reviewedRules:true});return{...f,effect,state};
}
const typed=(f,extra={})=>applyTypedCharacterDamage({...f.deps,characterId:'enemy',commandId:'incoming-damage',amount:5,damageType:'fire',category:'spell',...extra});
test('typed damage uses the current original concentration and deadline without waiting for the DM Effects panel to run cleanup',async()=>{
 for(const ending of ['active','concentration','time','removed']){const f=await setup();assert.equal(f.state().temporaryHpGrant.version,2);if(ending==='concentration')f.actor().combat.concentration={spellId:'newer',startedAtMillis:999};if(ending==='time')f.read().worldTime=160;if(ending==='removed')f.store.delete('rooms/PROJECTILES/effects/'+f.effect.id);const result=await typed(f);assert.equal(f.state().currentHp,ending==='active'?29:25);assert.equal(f.state().temporaryHp,0);if(ending!=='active'){assert.equal(result.receipt.temporaryHpCleanup.removed,4);assert.equal(result.receipt.temporaryHpCleanup.effectId,f.effect.id);}if(ending==='concentration')assert.equal(f.actor().combat.concentration.spellId,'newer');const before=structuredClone([...f.store]);assert.equal((await typed(f)).alreadyApplied,true);assert.deepEqual([...f.store],before);}
});
test('a later manual pool keeps its own absorption when the old Heroism concentration ends',async()=>{
 const f=await setup();setManualTemporaryHp(f.state(),4);f.actor().combat.concentration=null;const result=await typed(f);assert.equal(f.state().currentHp,29);assert.equal(result.receipt.temporaryHpCleanup,undefined);
});
test('recurring damage settles an ended concentration for both characters and physical monsters before HP absorption',async()=>{
 for(const monster of [false,true]){const f=await setup({monster});f.actor().combat.concentration=null;await f.deps.runTransaction(f.deps.db,async tx=>{const body=await readOngoingDamageTarget(tx,{d:f.deps,targetActorKey:monster?'monsters:orc':'characters:enemy',targetTokenId:'target-token',room:f.read(),capture:()=>{}}),result=applyOngoingDamage(body,5);assert.equal(result.absorbedTemporaryHp,0);assert.equal(result.nextHp,25);writeOngoingDamageTarget(tx,body,{d:f.deps,atMillis:1234});});assert.equal(f.state().currentHp,25);assert.equal(f.state().temporaryHp,0);}
});
test('ordinary spell results settle an ended Heroism before applying the original damage once',async()=>{
 const f=await setup();f.actor().combat.concentration=null;const spell=getDefaultSpellById('magic-missile'),source=f.read('characters','ally');source.magic={spellSourceModelVersion:3,slots:{1:4},spellSources:[{sourceId:'wizard',sourceType:'class',classId:'wizard',sourceName:'Wizard',spellcastingAbility:'int',selectedSpellIds:[spell.id],spellStates:{[spell.id]:{known:true,prepared:true}}}]};source.abilities.scores.int=16;const slot=getCharacterSpellSlotOptions(source,spell).find(o=>o.kind==='normal'&&o.level===1),request=createSpellOutcomeRequest({id:'incoming-missiles',spell,slot,casterToken:f.ally,tokens:[f.target],target:{affectedTokens:[f.target],projectiles:Array.from({length:3},()=>({targetId:f.target.id,damage:'1d4 + 1 force',label:'Dart'}))},castingContext:{worldTime:100},random:()=>0});assert(request);const paid=applyConfirmedSpellCast(source,spell,{...slot,outcomeRequest:request},{worldTime:100});f.store.set('rooms/PROJECTILES/characters/ally',paid);await applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'ally',requestId:request.id,decisions:{},context:{worldTime:100}});assert.equal(f.state().currentHp,24);assert.equal(f.state().temporaryHp,0);assert.equal(f.read('characters','ally').combat.spellOutcomes[0].status,'applied');
});
