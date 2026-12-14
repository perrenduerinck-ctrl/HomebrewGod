import {collectCharacterSpells} from '../characterSheet/index.js';
import {homebrewSpellToCharacterCopy} from '../spells/spellModel.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior,validateSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {createIndependentSpellCopy} from '../spells/spellCreator.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {castInterruptionSignature} from '../combat/castInterruptions.js';
import {mutateActorDocument} from '../combat/actorDocumentMutation.js';
import {prepareMaximumHpDamageCastingGuard} from '../spells/spellMaximumHpDamageCapture.js';
import {validSpellOutcomeProtocol as oldProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';
import {applyConfirmedMonsterSpellCast,getMonsterSpellAvailability} from '../combat/monsterSpellcasting.js';

const profile=()=>({version:1,kind:'reduction',amountSource:'damage-taken',when:'failed-save',damageType:'necrotic',durationSeconds:3600,minimumCurrentHp:1,minimumMaximumHp:1,diseaseImmunity:'prevents-spell',removalTags:['disease-removal','maximum-hp-restoration']});
const definition=()=>({...getDefaultSpellById('harm'),behavior:{version:1,presets:['save-damage'],params:{maximumHpDamage:profile(),maxTargets:1}}});
const character=()=>({level:11,combat:{currentHp:40,maxHp:40},magic:{knownSpellIds:['harm'],preparedSpellIds:['harm'],slots:{6:1}}});
function fixture(){
  const spell=definition(),actor=character(),selection=getCharacterSpellSlotOptions(actor,spell)[0],casterToken={id:'caster',linkedCharacterId:'cleric'},token={id:'target',linkedCharacterId:'hero'};
  const request=createSpellOutcomeRequest({id:'cast',spell,slot:selection,casterToken,tokens:[token],target:{affectedTokens:[{id:'target'}]},castingContext:{worldTime:100},random:()=>.5});
  return {spell,actor,selection,request,casterToken,token};
}

test('the actual factory saves a complete versioned profile with the canonical Harm recipe',()=>{
  const value=fixture();assert.deepEqual(validateSpellBehavior(value.spell),[]);assert.equal(getSpellBehavior(value.spell).supported,true);
  assert.equal(isSpellOutcomeRequest(value.request),true);assert.equal(oldProtocol(value.request),false);
  assert.equal(value.request.maximumHpDamage.expiresAtWorldTime,3700);assert.equal(value.request.sourceActorKey,'characters:cleric');
  assert.equal(value.request.save.dc,null);assert.equal(value.request.damage[0].formula,'14d6');
  assert.equal(getSpellBehavior(getDefaultSpellById('harm')).supported,true);
});

test('independent renamed copies preserve the entire explicit preset and reject incompatible settings',()=>{
  const original=definition(),copy=createIndependentSpellCopy(original);copy.name='Withering Pulse';
  assert.deepEqual(copy.behavior,original.behavior);assert.equal(getSpellBehavior(copy).supported,true);
  for(const patch of [{maximumHpDamage:{...profile(),diseaseImmunity:undefined}},{maxTargets:2},{conditionalDamage:{version:1}},{riders:[]},{forcedMovement:{}},{healingPool:{}},{manualRules:[],unknown:true}]){
    const changed=structuredClone(original);Object.assign(changed.behavior.params,patch);assert.equal(getSpellBehavior(changed).supported,false);
  }
});

test('missing clocks, unlinked casters and changed physical targets cannot create payable packets',()=>{
  const value=fixture(),args={id:'cast',spell:value.spell,slot:value.selection,casterToken:value.casterToken,tokens:[value.token],target:{affectedTokens:[{id:'target'}]},castingContext:{worldTime:100}};
  for(const change of [v=>v.castingContext={},v=>v.castingContext.worldTime='100',v=>v.casterToken={id:'caster'},v=>v.casterToken.spellForm={id:'wolf'},v=>v.tokens[0].spellForm={id:'wolf'},v=>v.tokens[0].type='object']){
    const input=structuredClone(args);change(input);assert.throws(()=>createSpellOutcomeRequest(input));
  }
});

test('a metadata-only document ID authorizes the correct casting source without being added to the saved payload',()=>{
  const value=fixture(),before=structuredClone(value.actor),paid=mutateActorDocument(value.actor,{actorId:'cleric',mutate:remote=>applyConfirmedSpellCast(remote,value.spell,{...value.selection,outcomeRequest:value.request})});
  assert.equal(paid.id,undefined);assert.equal(paid.magic.slotUsage.normal[6],1);assert.equal(paid.combat.spellOutcomes.length,1);assert.deepEqual(value.actor,before);
  assert.throws(()=>mutateActorDocument({...value.actor,id:'other'},{actorId:'cleric',mutate:remote=>remote}),/identity/);
  assert.throws(()=>mutateActorDocument(value.actor,{actorId:'cleric',mutate:remote=>({...remote,id:'other'})}),/identity/);
});

test('changed source, damage formula or saved profile cannot spend a character slot',()=>{
  const value=fixture();
  for(const change of [v=>v.request.sourceActorKey='characters:other',v=>v.request.maximumHpDamage.profile.durationSeconds=7200,v=>delete v.request.maximumHpDamage,v=>v.request.damage[0]={formula:'56',rolls:[],modifier:56,total:56,damageType:'necrotic',criticalBonus:0}]){
    const input=structuredClone(value);change(input);const before=structuredClone(input.actor);
    assert.throws(()=>mutateActorDocument(input.actor,{actorId:'cleric',mutate:remote=>applyConfirmedSpellCast(remote,input.spell,{...input.selection,outcomeRequest:input.request})}));assert.deepEqual(input.actor,before);
  }
});

test('damage responses and independent disease review apply before damage reaches HP',()=>{
  const {request,token}=fixture(),base={target:{outcome:'failed-save',diseaseImmunity:'susceptible'}};
  assert.equal(getSpellTargetAmounts(request,'target',base,{damageResistances:['necrotic']},token).damage,28);
  assert.equal(getSpellTargetAmounts(request,'target',base,{damageVulnerabilities:['necrotic']},token).damage,112);
  assert.equal(getSpellTargetAmounts(request,'target',base,{combat:{diseaseImmunity:{version:1,immune:true}}},token).damage,0);
  assert.throws(()=>getSpellTargetAmounts(request,'target',{target:{outcome:'failed-save'}},{damageImmunities:['necrotic']},token),/disease immunity/i);
  assert.equal(getSpellTargetAmounts(request,'target',{target:{outcome:'skip'}},{},token).damage,0);
});

test('monster slots, daily uses and at-will casts validate actual caster statistics before payment',()=>{
  for(const usage of ['slot','daily','atWill','innate']){
    const spell=definition(),actor={spellcasting:{enabled:true,saveDc:17,attackBonus:7,spells:[{id:'reference',sourceId:'harm',name:'Harm',level:6,usage,slots:1,uses:1}]}};
    const request=createSpellOutcomeRequest({id:'monster-cast',spell,slot:{level:6,spellSaveDc:17},casterToken:{id:'caster',linkedMonsterId:'mage'},tokens:[{id:'target',linkedCharacterId:'hero'}],target:{affectedTokens:[{id:'target'}]},castingContext:{worldTime:100},random:()=>.5});
    const paid=mutateActorDocument(actor,{actorId:'mage',mutate:remote=>applyConfirmedMonsterSpellCast(remote,{id:'reference',sourceId:'harm'},spell,{level:6,outcomeRequest:request})});
    assert.equal(paid.id,undefined);assert.equal(paid.spellcasting.spellOutcomes.length,1);
    assert.equal(getMonsterSpellAvailability(paid,{id:'reference'}).remaining,usage==='atWill'?Infinity:0);
    const changed=structuredClone(request);changed.save.dc=99;
    assert.throws(()=>mutateActorDocument(actor,{actorId:'mage',mutate:remote=>applyConfirmedMonsterSpellCast(remote,{id:'reference',sourceId:'harm'},spell,{level:6,spellSaveDc:99,outcomeRequest:changed})}));
  }
});

test('Counterspell fingerprints include maximum-HP duration and disease policy',()=>{
  const {request}=fixture(),original=castInterruptionSignature(request);
  for(const patch of [{durationSeconds:7200},{diseaseImmunity:'not-applicable'}]){const changed=structuredClone(request);Object.assign(changed.maximumHpDamage.profile,patch);assert.notEqual(castInterruptionSignature(changed),original);}
});

function guardFixture(){
  const value=fixture(),records=new Map([['rooms/room/tokens/target',value.token],['rooms/room/characters/hero',{combat:{}}]]);
  const options={db:{},doc:(_db,...path)=>path.join('/'),roomCode:'room',before:{combat:{}},after:{combat:{spellOutcomes:[value.request]}},sourceActorId:'cleric',token:value.casterToken,room:{worldTime:100}};
  const tx={get:async path=>({exists:()=>records.has(path),data:()=>structuredClone(records.get(path))})};
  return {options,tx,records};
}

test('fresh transaction reads bind the actual room time, caster and public target before payment commits',async()=>{
  const good=guardFixture();await prepareMaximumHpDamageCastingGuard(good.tx,good.options);
  const advanced=guardFixture();advanced.options.room.worldTime=106.5;await prepareMaximumHpDamageCastingGuard(advanced.tx,advanced.options);
  assert.equal(advanced.options.after.combat.spellOutcomes[0].maximumHpDamage.startedAtWorldTime,106.5);assert.equal(advanced.options.after.combat.spellOutcomes[0].maximumHpDamage.expiresAtWorldTime,3706.5);
  for(const change of [v=>v.options.room.worldTime=99,v=>v.options.room.worldTime='100',v=>v.options.room.worldTime=null,v=>v.options.sourceActorId='other',v=>v.options.token.linkedCharacterId='other',v=>v.options.token.spellForm={id:'wolf'},v=>v.records.delete('rooms/room/tokens/target'),v=>v.records.get('rooms/room/tokens/target').linkedCharacterId='other',v=>v.records.get('rooms/room/tokens/target').floorId='new',v=>v.records.get('rooms/room/characters/hero').visibility='dm',v=>v.records.get('rooms/room/characters/hero').combat.activeSpellForm={id:'wolf'}]){
    const value=guardFixture();change(value);await assert.rejects(prepareMaximumHpDamageCastingGuard(value.tx,value.options));
  }
});


test('saved Harm catalog references adopt current rules without rewriting independent old homebrew',()=>{
 const legacy=structuredClone(getDefaultSpellById('harm'));legacy.behavior={version:1,presets:['manual'],params:{}};const independent=homebrewSpellToCharacterCopy({...legacy,name:'Independent old drain'},{idFactory:()=> 'old-homebrew-harm'}),actor={magic:{knownSpellIds:[legacy],preparedSpellIds:['harm'],customSpells:[independent]}},before=structuredClone(actor),entries=collectCharacterSpells(actor);
 assert.equal(getSpellBehavior(entries.find(row=>row.id==='harm')).supported,true);assert(getSpellBehavior(entries.find(row=>row.id==='harm')).maximumHpDamage);assert.equal(independent.sourceLibrarySpellId,'harm');assert.equal(getSpellBehavior(entries.find(row=>row.id===independent.id)).supported,false);assert.deepEqual(actor,before);
});
