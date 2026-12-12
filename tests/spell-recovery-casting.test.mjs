import {homebrewSpellToCharacterCopy} from '../spells/spellModel.js';
import {collectCharacterSpells} from '../characterSheet/index.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior,validateSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {validSpellRecoveryProfile,validSpellRecoveryDefinition,spellRecoverySelected} from '../spells/spellRecovery.js';
import {validSpellRecoveryRequest,prepareSpellRecoveryCastingGuard} from '../spells/spellRecoveryCapture.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {applyConfirmedMonsterSpellCast,getMonsterSpellAvailability} from '../combat/monsterSpellcasting.js';
import {mutateActorDocument} from '../combat/actorDocumentMutation.js';
import {castInterruptionSignature} from '../combat/castInterruptions.js';
import {createIndependentSpellCopy} from '../spells/spellCreator.js';
import {validSpellOutcomeProtocol as oldProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';
const copy=value=>structuredClone(value);
const profile=(choice='automatic',when='affected')=>({version:1,maximumHp:{version:1,removalTag:'disease-removal',selection:'all-eligible'},choice,when});
function definition(id='heal'){
 const spell=copy(getDefaultSpellById(id)),pool=id==='mass-heal',choose=id==='lesser-restoration';
 spell.behavior={version:1,presets:choose?['restoration']:pool?['healing-pool','restoration']:['healing','restoration'],params:{recovery:profile(choose?'condition-or-recovery':'automatic',pool?'healed':'affected'),maxTargets:pool?24:1,removesConditions:choose?['blinded','deafened','paralyzed','poisoned']:['blinded','deafened'],...(choose?{chooseRemoval:true}:{healingExcludedCreatureTypes:['undead','construct']}),...(pool?{healingPool:{version:1,allocation:'per-target',restoration:'healed-targets'}}:{})}};
 return spell;
}
function fixture(id='heal',monsterTarget=false){
 const spell=definition(id),actor={level:20,combat:{currentHp:40,maxHp:40},magic:{knownSpellIds:[id],preparedSpellIds:[id],slots:{2:1,6:1,9:1}}},selection=getCharacterSpellSlotOptions(actor,spell).find(row=>row.level===spell.level),casterToken={id:'caster',linkedCharacterId:'cleric'},token={id:'target',...(monsterTarget?{linkedMonsterId:'wolf'}:{linkedCharacterId:'hero'})};
 const request=createSpellOutcomeRequest({id:'cast',spell,slot:selection,casterToken,tokens:[token],target:{affectedTokens:[{id:'target'}]},castingContext:{worldTime:100},random:()=>.5});
 return {spell,actor,selection,casterToken,token,request};
}

for(const id of ['lesser-restoration','heal','mass-heal'])test(id+' declares one versioned recovery meaning and preserves independent copies',()=>{
 const {spell,request}=fixture(id);assert.deepEqual(validateSpellBehavior(spell),[]);assert.equal(getSpellBehavior(spell).supported,true);assert.deepEqual(getSpellBehavior(getDefaultSpellById(id)).recovery,spell.behavior.params.recovery);assert.equal(getSpellBehavior(getDefaultSpellById(id)).maxTargets,id==='mass-heal'?24:1);assert.equal(isSpellOutcomeRequest(request),true);assert.equal(validSpellRecoveryRequest(request),true);assert.equal(oldProtocol(request),false);
 assert.deepEqual(request.recovery.profile,spell.behavior.params.recovery);assert.equal(request.recovery.startedAtWorldTime,100);assert.equal(request.sourceActorKey,'characters:cleric');assert.equal(request.maxTargets,id==='mass-heal'?24:1);
 const independent=createIndependentSpellCopy(spell);independent.name='Custom Recovery';assert.deepEqual(independent.behavior,spell.behavior);assert.equal(getSpellBehavior(independent).supported,true);
 const paid=mutateActorDocument(fixture(id).actor,{actorId:'cleric',mutate:remote=>applyConfirmedSpellCast(remote,spell,{...fixture(id).selection,outcomeRequest:request})});assert.equal(paid.magic.slotUsage.normal[spell.level],1);assert.equal(paid.combat.spellOutcomes.length,1);
});

test('physical monster scope composes with recovery without a legacy partial interpretation',()=>{
 const {request}=fixture('heal',true);assert.equal(isSpellOutcomeRequest(request),true);assert.equal(request.targetScopeVersion,1);assert.deepEqual(new Set(request.capabilities),new Set(['disease-recovery-v1','physical-target-scope-v1']));assert.equal(oldProtocol(request),false);
});

test('profile selection is explicit and does not silently select disease recovery for a condition choice',()=>{
 const automatic=fixture().request,choose=fixture('lesser-restoration').request;
 assert.equal(spellRecoverySelected(automatic,{}),true);assert.equal(spellRecoverySelected(choose,{}),false);assert.equal(spellRecoverySelected(choose,{removeCondition:'blinded'}),false);assert.equal(spellRecoverySelected(choose,{removeCondition:'recovery'}),true);
 for(const value of [null,[],{},false,{...profile(),version:2},{...profile(),choice:'guess'},{...profile(),when:'later'},profile('condition-or-recovery','healed'),{...profile(),maximumHp:{version:1,removalTag:'maximum-hp-restoration',selection:'one-effect'}},{...profile(),extra:true}])assert.equal(validSpellRecoveryProfile(value),false);
});

for(const [name,mutate] of [
 ['a different caster',value=>value.request.sourceActorKey='characters:other'],
 ['a changed recovery profile',value=>value.request.recovery.profile.when='healed'],
 ['a missing declaration',value=>delete value.request.recovery],
 ['a missing capability',value=>value.request.capabilities=[]],
 ['an added capability',value=>value.request.capabilities.push('unknown-v99')],
 ['a duplicate capability',value=>value.request.capabilities.push('disease-recovery-v1')],
 ['another casting source',value=>value.request.recovery.sourceActorKey='characters:other'],
 ['a mismatched cast',value=>value.request.recovery.castId='other'],
 ['a changed slot',value=>value.request.slotLevel=7],
 ['a larger target limit',value=>value.request.maxTargets=24],
 ['a changed healing formula',value=>value.request.healing[0]={formula:'90',rolls:[],total:90}],
 ['a changed exclusion',value=>value.request.rules.healingExcludedCreatureTypes=[]],
 ['a changed condition removal',value=>value.request.removesConditions=['paralyzed']],
 ['a completed declaration',value=>value.request.status='applied'],
 ['an undeclared secondary effect',value=>value.request.forcedMovement={version:1}],
 ['a changed original clock',value=>value.request.castingContext.worldTime=101]
])test('actual payment rejects '+name+' without changing the actor',()=>{
 const value=fixture();mutate(value);const before=copy(value.actor);
 assert.throws(()=>mutateActorDocument(value.actor,{actorId:'cleric',mutate:remote=>applyConfirmedSpellCast(remote,value.spell,{...value.selection,outcomeRequest:value.request})}));assert.deepEqual(value.actor,before);
});

test('incompatible spell combinations cannot advertise supported recovery',()=>{
 for(const mutate of [s=>s.duration='1 hour',s=>s.targeting.save={ability:'con',success:'half'},s=>s.targeting.target.type='object',s=>s.damage=[{dice:'1d6',damageType:'fire'}],s=>s.concentration=true,s=>s.behavior.params.riders=[],s=>s.behavior.params.recovery.maximumHp.selection='one-effect',s=>s.behavior.params.maxTargets=0,s=>s.behavior.params.chooseRemoval=true,s=>s.effects.push({type:'condition',condition:'poisoned'})]){
  const spell=definition();mutate(spell);assert.equal(getSpellBehavior(spell).supported,false);
 }
 for(const bad of [null,[],false])assert.equal(validSpellRecoveryDefinition(definition(),profile(),bad,[]),false);
});

test('malformed saved packets reject safely instead of throwing during validation',()=>{
 const {request}=fixture();for(const mutate of [r=>r.rules=null,r=>r.targets=[null],r=>r.targets=null,r=>r.recovery=null,r=>r.healing=null,r=>r.removesConditions=null,r=>r.capabilities='bad',r=>r.recovery.profile=null]){
  const row=copy(request);mutate(row);assert.doesNotThrow(()=>validSpellRecoveryRequest(row));assert.equal(validSpellRecoveryRequest(row),false);
 }
});

test('a recovery packet cannot contain duplicate targets or an extra affected creature',()=>{
 for(const monster of [false,true]){const {request}=fixture('heal',monster);request.targets.push(copy(request.targets[0]));assert.equal(isSpellOutcomeRequest(request),false);}
});

test('fresh capture requires known current campaign time, a linked caster and an ordinary public body',()=>{
 for(const mutate of [args=>args.castingContext={},args=>args.castingContext.worldTime='100',args=>args.casterToken={id:'caster'},args=>args.casterToken.spellForm={id:'form'},args=>args.tokens[0].spellForm={id:'form'},args=>args.tokens[0].type='object']){
  const value=fixture(),args={id:'cast',spell:value.spell,slot:value.selection,casterToken:value.casterToken,tokens:[value.token],target:{affectedTokens:[{id:'target'}]},castingContext:{worldTime:100}};mutate(args);assert.throws(()=>createSpellOutcomeRequest(args));
 }
});

for(const usage of ['slot','daily','atWill','innate'])test('monster '+usage+' recovery pays only its current source',()=>{
 const spell=definition(),actor={spellcasting:{enabled:true,saveDc:17,attackBonus:7,spells:[{id:'reference',sourceId:'heal',name:'Heal',level:6,usage,slots:1,uses:1}]}};
 const request=createSpellOutcomeRequest({id:'monster-cast',spell,slot:{level:6},casterToken:{id:'caster',linkedMonsterId:'priest'},tokens:[{id:'target',linkedCharacterId:'hero'}],target:{affectedTokens:[{id:'target'}]},castingContext:{worldTime:100},random:()=>.5});
 const paid=mutateActorDocument(actor,{actorId:'priest',mutate:remote=>applyConfirmedMonsterSpellCast(remote,{id:'reference',sourceId:'heal'},spell,{level:6,outcomeRequest:request})});assert.equal(paid.spellcasting.spellOutcomes.length,1);assert.equal(getMonsterSpellAvailability(paid,{id:'reference'}).remaining,usage==='atWill'?Infinity:0);
 const changed=copy(request);changed.slotLevel=7;assert.throws(()=>mutateActorDocument(actor,{actorId:'priest',mutate:remote=>applyConfirmedMonsterSpellCast(remote,{id:'reference',sourceId:'heal'},spell,{level:6,outcomeRequest:changed})}));
});

test('Counterspell identity includes the recovery rules and original timing',()=>{
 const {request}=fixture(),signature=castInterruptionSignature(request);for(const mutate of [r=>r.recovery.profile.when='healed',r=>r.recovery.startedAtWorldTime=101]){const changed=copy(request);mutate(changed);assert.notEqual(castInterruptionSignature(changed),signature);}
});

function guardFixture(){
 const value=fixture(),records=new Map([['rooms/room/tokens/target',value.token],['rooms/room/characters/hero',{combat:{}}]]);
 const options={db:{},doc:(_db,...path)=>path.join('/'),roomCode:'room',before:{combat:{}},after:{combat:{spellOutcomes:[value.request]}},sourceActorId:'cleric',token:value.casterToken,room:{worldTime:100}};
 return {options,records,tx:{get:async path=>({exists:()=>records.has(path),data:()=>copy(records.get(path))})}};
}

test('transaction guard rechecks fresh creatures and binds the actual payment time',async()=>{
 const value=guardFixture();value.options.room.worldTime=106.5;await prepareSpellRecoveryCastingGuard(value.tx,value.options);const request=value.options.after.combat.spellOutcomes[0];assert.equal(request.recovery.startedAtWorldTime,106.5);assert.equal(request.castingContext.worldTime,106.5);assert.equal(validSpellRecoveryRequest(request),true);
 for(const mutate of [v=>v.options.room.worldTime=99,v=>v.options.room.worldTime='100',v=>v.options.sourceActorId='other',v=>v.options.token.linkedCharacterId='other',v=>v.options.token.spellForm={id:'form'},v=>v.records.delete('rooms/room/tokens/target'),v=>v.records.get('rooms/room/tokens/target').linkedCharacterId='other',v=>v.records.get('rooms/room/tokens/target').floorId='new',v=>v.records.get('rooms/room/tokens/target').visibility='dm',v=>v.records.get('rooms/room/characters/hero').combat.activeSpellForm={id:'form'}]){
  const changed=guardFixture();mutate(changed);await assert.rejects(prepareSpellRecoveryCastingGuard(changed.tx,changed.options));
 }
});

test('private recovery casters retain the separate manual route without a shared packet',()=>{
 const value=fixture();value.casterToken.visibility='dm';assert.equal(createSpellOutcomeRequest({id:'cast',spell:value.spell,slot:value.selection,casterToken:value.casterToken,tokens:[value.token],target:{affectedTokens:[{id:'target'}]},castingContext:{worldTime:100}}),null);
});

test('mixed, malformed, private-collection and object caster links cannot declare public recovery',()=>{
 for(const mutate of [token=>token.linkedMonsterId='other',token=>token.linkedCharacterId=42,token=>token.collection='dmTokens',token=>token.type='object']){
  const value=fixture();mutate(value.casterToken);assert.throws(()=>createSpellOutcomeRequest({id:'cast',spell:value.spell,slot:value.selection,casterToken:value.casterToken,tokens:[value.token],target:{affectedTokens:[value.token]},castingContext:{worldTime:100}}));
 }
});

test('a unique legacy casting source can retain the existing omitted-source command shape',()=>{
 const value=fixture(),selection={...value.selection};delete selection.castingSourceId;
 const paid=mutateActorDocument(value.actor,{actorId:'cleric',mutate:remote=>applyConfirmedSpellCast(remote,value.spell,{...selection,outcomeRequest:value.request})});assert.equal(paid.magic.slotUsage.normal[6],1);assert.equal(paid.combat.spellOutcomes.length,1);
 const before=copy(value.actor);assert.throws(()=>mutateActorDocument(value.actor,{actorId:'cleric',mutate:remote=>applyConfirmedSpellCast(remote,value.spell,{...selection,castingSourceId:'class:foreign',outcomeRequest:value.request})}),/source/i);assert.deepEqual(value.actor,before);
});

for(const id of ['lesser-restoration','heal','mass-heal'])test('saved '+id+' catalog references resolve current recovery without overwriting independent copies',()=>{
 const spell=getDefaultSpellById(id),legacy=copy(spell),choose=id==='lesser-restoration',pool=id==='mass-heal';legacy.behavior={version:1,presets:choose?['restoration']:pool?['healing-pool','restoration']:['healing','restoration'],params:{removesConditions:choose?['blinded','deafened','paralyzed','poisoned']:['blinded','deafened'],...(choose?{chooseRemoval:true}:{healingExcludedCreatureTypes:['undead','construct']}),...(pool?{maxTargets:24,healingPool:{version:1,allocation:'per-target',restoration:'healed-targets'}}:{})}};
 const independent=homebrewSpellToCharacterCopy({...copy(legacy),name:'Independent '+id},{idFactory:()=> 'independent-'+id});assert.equal(independent.sourceLibrarySpellId,id);
 const character={magic:{knownSpellIds:[legacy],preparedSpellIds:[id],customSpells:[independent]}},before=copy(character),entries=collectCharacterSpells(character),catalog=entries.find(row=>row.id===id),custom=entries.find(row=>row.id===independent.id);
 assert(catalog);assert(custom);assert.deepEqual(getSpellBehavior(catalog).recovery,getSpellBehavior(spell).recovery);assert.equal(getSpellBehavior(custom).recovery,null);assert.deepEqual(custom.behavior,independent.behavior);assert.deepEqual(character,before);
});

test('an already-saved legacy Mass Heal packet keeps its original allocation and restoration meaning',()=>{
 const value=fixture('mass-heal'),legacy=copy(value.spell);delete legacy.behavior.params.recovery;
 const request=createSpellOutcomeRequest({id:'older-paid-cast',spell:legacy,slot:value.selection,casterToken:value.casterToken,tokens:[value.token],target:{affectedTokens:[value.token]},castingContext:{worldTime:100}});
 assert.equal(request.schemaVersion,3);assert.equal(request.recovery,undefined);assert.equal(isSpellOutcomeRequest(request),true);const actor={creatureType:'humanoid',combat:{currentHp:40,maxHp:70}},amounts=getSpellTargetAmounts(request,'target',{target:{healingAllocation:70}},actor,value.token,{context:{worldTime:100}});assert.equal(amounts.healing,30);assert.equal(amounts.recovery,undefined);assert.deepEqual(actor.combat,{currentHp:40,maxHp:70});
});

for(const id of ['lesser-restoration','heal','mass-heal'])test('private '+id+' can pay through existing manual controls without a shared result',()=>{
 const value=fixture(id),actor={...value.actor,visibility:'dm'},before=copy(actor),paid=mutateActorDocument(actor,{actorId:'cleric',mutate:remote=>applyConfirmedSpellCast(remote,value.spell,value.selection)});
 assert.equal(paid.magic.slotUsage.normal[value.spell.level],1);assert.equal(paid.combat.spellOutcomes,undefined);assert.deepEqual(actor,before);
 assert.throws(()=>mutateActorDocument(actor,{actorId:'cleric',mutate:remote=>applyConfirmedSpellCast(remote,value.spell,{...value.selection,outcomeRequest:value.request})}));assert.deepEqual(actor,before);
});

for(const usage of ['slot','daily','atWill','innate'])test('private monster '+usage+' recovery spends its resource without queuing public targets',()=>{
 const spell=getDefaultSpellById('heal'),actor={visibility:'dm',spellcasting:{enabled:true,spells:[{id:'reference',sourceId:'heal',name:'Heal',level:6,usage,slots:1,uses:1}]}},before=copy(actor);
 const paid=mutateActorDocument(actor,{actorId:'priest',mutate:remote=>applyConfirmedMonsterSpellCast(remote,{id:'reference',sourceId:'heal'},spell,{level:6})});assert.equal(paid.spellcasting.spellOutcomes,undefined);assert.equal(getMonsterSpellAvailability(paid,{id:'reference'}).remaining,usage==='atWill'?Infinity:0);assert.deepEqual(actor,before);
});

test('a private target retains manual resource payment without recording its name or existence in shared results',()=>{
 const value=fixture(),hidden={...value.token,id:'secret-target',name:'Secret target',visibility:'dm'},request=createSpellOutcomeRequest({id:'private-target-cast',spell:value.spell,slot:value.selection,casterToken:value.casterToken,tokens:[hidden],target:{affectedTokens:[hidden]},castingContext:{worldTime:100}});assert.equal(request,null);
 const paid=mutateActorDocument(value.actor,{actorId:'cleric',mutate:remote=>applyConfirmedSpellCast(remote,value.spell,{...value.selection,outcomeRequest:request})});assert.equal(paid.magic.slotUsage.normal[6],1);assert.equal(paid.combat.spellOutcomes,undefined);assert(!JSON.stringify(paid).includes('secret-target'));assert(!JSON.stringify(paid).includes('Secret target'));
 for(const outcomeRequest of [false,0,'',[]])assert.throws(()=>mutateActorDocument(value.actor,{actorId:'cleric',mutate:remote=>applyConfirmedSpellCast(remote,value.spell,{...value.selection,outcomeRequest})}));
});
