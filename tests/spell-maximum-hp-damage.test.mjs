import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {grantSpellMaximumHp,expireSpellMaximumHp,endSpellMaximumHp} from '../spells/spellMaximumHp.js';
import {validMaximumHpDamageProfile,validMaximumHpDamageDefinition,captureMaximumHpDamage,validMaximumHpDamageCapture,maximumHpDamageImpact,maximumHpDamageEntry} from '../spells/spellMaximumHpDamage.js';
import {MAXIMUM_HP_DAMAGE_CAPABILITY,validMaximumHpDamageRequest,captureMaximumHpDamageRequest,assertMaximumHpDamagePayment} from '../spells/spellMaximumHpDamageCapture.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {validSpellOutcomeProtocol} from '../spells/spellOutcomeProtocol.js';
import {validSpellOutcomeProtocol as publishedProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';

const profile=()=>({version:1,kind:'reduction',amountSource:'damage-taken',when:'failed-save',damageType:'necrotic',durationSeconds:3600,minimumCurrentHp:1,minimumMaximumHp:1,diseaseImmunity:'prevents-spell',removalTags:['disease-removal','maximum-hp-restoration']});
const capture=()=>captureMaximumHpDamage(profile(),{castId:'harm-cast',spellId:'harm',sourceActorKey:'characters:cleric',worldTime:100});
const impact=(extra={})=>maximumHpDamageImpact(profile(),{damageTaken:56,damageType:'necrotic',outcome:'failed-save',currentHp:30,maxHp:100,temporaryHp:0,diseaseImmune:false,...extra});

function packetFixture(targetPatch={}){
  const casterToken={id:'caster',linkedCharacterId:'cleric'},token={id:'target',linkedCharacterId:'victim',...targetPatch};
  // An isolated save-damage fixture supplies ordinary dice; the canonical Harm
  // recipe stays manual until the complete gameplay/payment lifecycle exists.
  const spell={...getDefaultSpellById('harm'),behavior:{version:1,presets:['save-damage'],params:{maxTargets:1}}};
  const request={...createSpellOutcomeRequest({id:'harm-cast',spell,slot:{level:6,spellSaveDc:17},casterToken,tokens:[token],target:{affectedTokens:[{id:'target'}]},castingContext:{worldTime:100},random:()=>.5}),sourceActorKey:'characters:cleric'};
  const context={worldTime:100,casterToken,tokens:[token]};
  const saved=captureMaximumHpDamageRequest(request,profile(),context);
  return {request,context,packet:{...request,schemaVersion:4,capabilities:[...(request.capabilities||[]),MAXIMUM_HP_DAMAGE_CAPABILITY],maximumHpDamage:saved}};
}

test('a saved packet binds source, spell, clock, dice and target while remaining outside older resolvers',()=>{
  const {request,context,packet}=packetFixture(),before=structuredClone(request);
  assert.equal(validMaximumHpDamageRequest(packet),true);assert.equal(validSpellOutcomeProtocol(packet),true);assert.equal(publishedProtocol(packet),false);
  assert.equal(packet.maximumHpDamage.expiresAtWorldTime,3700);assert.equal(packet.damage[0].total,56);
  captureMaximumHpDamageRequest(request,profile(),context);assert.deepEqual(request,before);
});

test('the packet can describe a public monster or unlinked physical token without borrowing character HP',()=>{
  for(const patch of [{linkedCharacterId:'',linkedMonsterId:'ogre'},{linkedCharacterId:''}])assert.equal(validMaximumHpDamageRequest(packetFixture(patch).packet),true);
});

test('missing capabilities and changed cast/source/time/dice cannot pass the maximum-HP packet validator',()=>{
  const {packet}=packetFixture();
  for(const change of [row=>delete row.maximumHpDamage,row=>delete row.capabilities,row=>row.capabilities.push(MAXIMUM_HP_DAMAGE_CAPABILITY),row=>row.schemaVersion=1,row=>row.id='other',row=>row.spellId='other',row=>row.sourceActorKey='characters:other',row=>row.castingContext.worldTime=101,row=>row.damage[0].total++,row=>row.damage[0].rolls[0]=7,row=>row.damage[0].damageType='fire',row=>row.targets[0].characterId='bad/id',row=>row.targets[0].monsterId='another']){
    const bad=structuredClone(packet);change(bad);assert.equal(validMaximumHpDamageRequest(bad),false);
  }
});

test('the first maximum-HP damage preset rejects combined effects and extra targets',()=>{
  const {packet}=packetFixture();
  for(const patch of [{attack:{type:'ranged'}},{concentration:true},{healing:[{total:1}]},{temporaryHp:1},{modifiers:[{kind:'armor-class',value:1}]},{conditions:[{id:'poisoned'}]},{riders:[{}]},{forcedMovement:{}},{followUps:{}},{areaPlacement:{}},{targets:[...packet.targets,...packet.targets]},{maxTargets:2},{save:{ability:'con',dc:17,success:'custom'}}])assert.equal(validMaximumHpDamageRequest({...packet,...patch}),false);
});

test('capture rejects private, stale, object and transformed bodies before any request mutation',()=>{
  const {request,context}=packetFixture(),before=structuredClone(request);
  for(const patch of [{worldTime:undefined},{worldTime:'100'},{worldTime:101},{casterToken:{...context.casterToken,visibility:'dm'}},{casterToken:{...context.casterToken,linkedCharacterId:'another'}},{casterToken:{...context.casterToken,spellForm:{id:'form'}}},{tokens:[]},{tokens:[{...context.tokens[0],visibility:'dm'}]},{tokens:[{...context.tokens[0],spellForm:{id:'form'}}]},{tokens:[{...context.tokens[0],type:'object'}]},{tokens:[{...context.tokens[0],linkedCharacterId:'other'}]}])assert.throws(()=>captureMaximumHpDamageRequest(request,profile(),{...context,...patch}));
  assert.deepEqual(request,before);
});

test('payment binds the actual source option, spell rules, DC and room clock before resources change',()=>{
  const {packet}=packetFixture(),spell=getDefaultSpellById('harm'),selection={level:6,spellSaveDc:17,spellcastingModifier:4},context={sourceActorKey:'characters:cleric',worldTime:100};
  assert.doesNotThrow(()=>assertMaximumHpDamagePayment(packet,spell,profile(),selection,context));
  const before=structuredClone(packet);
  for(const [option,ctx] of [[{...selection,level:7},context],[{...selection,spellSaveDc:18},context],[null,context],[selection,{...context,worldTime:101}],[selection,{...context,worldTime:null}],[selection,{...context,sourceActorKey:'characters:other'}],[selection,{...context,visibility:'dm'}]])assert.throws(()=>assertMaximumHpDamagePayment(packet,spell,profile(),option,ctx));
  assert.throws(()=>assertMaximumHpDamagePayment(packet,spell,undefined,selection,context));
  assert.throws(()=>assertMaximumHpDamagePayment(packet,spell,{...profile(),durationSeconds:7200},selection,context));
  assert.deepEqual(packet,before);
});

test('valid-looking saved dice cannot replace the damage formula selected by the actual spell',()=>{
  const {packet}=packetFixture(),spell=getDefaultSpellById('harm'),selection={level:6,spellSaveDc:17},context={sourceActorKey:'characters:cleric',worldTime:100};
  packet.damage[0]={formula:'56',total:56,rolls:[],damageType:'necrotic',criticalBonus:0};
  assert.equal(validMaximumHpDamageRequest(packet),true);
  assert.throws(()=>assertMaximumHpDamagePayment(packet,spell,profile(),selection,context),/damage or saving throw changed/);
});

test('unknown save DC stays unknown and renamed independent copies keep the same damage mechanics',()=>{
  const {packet}=packetFixture(),spell={...getDefaultSpellById('harm'),id:'renamed-drain',name:'Renamed Drain'},selection={level:6,spellSaveDc:null};
  packet.spellId=spell.id;packet.maximumHpDamage.spellId=spell.id;packet.save={...packet.save,dc:null};
  assert.doesNotThrow(()=>assertMaximumHpDamagePayment(packet,spell,profile(),selection,{sourceActorKey:'characters:cleric',worldTime:100}));
  const manual={...spell,behavior:{version:1,presets:['manual'],params:{}}};
  assert.throws(()=>assertMaximumHpDamagePayment(packet,manual,undefined,selection,{sourceActorKey:'characters:cleric',worldTime:100}));
});

test('the shared 1-HP-floor reduction profile fits the existing legacy Harm data with the canonical Harm recipe',()=>{
  const harm=getDefaultSpellById('harm');
  assert.equal(harm.level,6);assert.equal(harm.damage[0].atSlotLevel[6],'14d6');assert.equal(harm.damage[0].damageType,'necrotic');
  assert.equal(harm.targeting.save.success,'half');assert.equal(validMaximumHpDamageProfile(profile()),true);
  assert.equal(getSpellBehavior(harm).supported,true);
  assert.equal(validMaximumHpDamageDefinition(harm,profile()),true);
});

test('the preset accepts an independent renamed definition while rejecting contradictory or mixed mechanics',()=>{
  const harm=structuredClone(getDefaultSpellById('harm')),copy={...harm,id:'custom-drain',name:'A new name',custom:{keep:'original'}};
  assert.equal(validMaximumHpDamageDefinition(copy,profile()),true);assert.equal(copy.custom.keep,'original');
  for(const change of [row=>row.level=0,row=>row.healing=[{atSlotLevel:{6:'1d6'}}],row=>row.conditions=['poisoned'],row=>row.concentration=true,row=>row.targeting.area={shape:'sphere'},row=>row.targeting.duration.type='timed',row=>row.targeting.attack={type:'ranged'},row=>row.targeting.save.success='custom',row=>row.targeting.range.feet=-1,row=>row.damage[0].atCharacterLevel={1:'1d6'},row=>{row.damage[0]=structuredClone(row.damage[0]);row.damage[0].atSlotLevel[6]='2d6';},row=>row.damage[0].atSlotLevel[10]='14d6',row=>row.effects.push({type:'healing',amount:10}),row=>row.effects[1].ability='wis']){
    const bad=structuredClone(harm);change(bad);assert.equal(validMaximumHpDamageDefinition(bad,profile()),false,change.toString());
  }
  for(const formula of ['50001','1d6 + MOD','-1d6']){
    const bad=structuredClone(harm);bad.damage[0].atSlotLevel[6]=formula;bad.effects[0].atSlotLevel[6]=formula;assert.equal(validMaximumHpDamageDefinition(bad,profile()),false);
  }
});

test('the 1-HP floor preserves full damage taken for concentration and the secondary reduction',()=>{
  assert.deepEqual(impact(),{damageTaken:56,absorbed:0,damageToHp:56,hitPointLoss:29,nextHp:1,temporaryHp:0,unappliedHpDamage:27,maximumReduction:56});
});

test('temporary HP absorbs damage first and never substitutes HP loss for damage taken',()=>{
  const result=impact({temporaryHp:40});assert.equal(result.absorbed,40);assert.equal(result.temporaryHp,0);assert.equal(result.damageToHp,16);assert.equal(result.hitPointLoss,16);assert.equal(result.nextHp,14);assert.equal(result.maximumReduction,56);
  const buffered=impact({temporaryHp:80});assert.equal(buffered.nextHp,30);assert.equal(buffered.temporaryHp,24);assert.equal(buffered.maximumReduction,56);
});

test('a successful save still keeps the current-HP floor but creates no maximum reduction',()=>{
  const result=impact({damageTaken:28,outcome:'saved',currentHp:10});assert.equal(result.nextHp,1);assert.equal(result.unappliedHpDamage,19);assert.equal(result.maximumReduction,0);
  assert.equal(maximumHpDamageEntry(capture(),{effectId:'harm-effect',damageTaken:28,damageType:'necrotic',outcome:'saved'}),null);
});

test('explicit disease immunity prevents all Harm damage without spending temporary HP or creating a reduction',()=>{
  const value=impact({diseaseImmune:true,temporaryHp:40});
  assert.deepEqual(value,{damageTaken:0,absorbed:0,damageToHp:0,hitPointLoss:0,nextHp:30,temporaryHp:40,unappliedHpDamage:0,maximumReduction:0});
  assert.equal(maximumHpDamageEntry(capture(),{effectId:'immune-effect',damageTaken:value.damageTaken,damageType:'necrotic',outcome:'failed-save'}),null);
  assert.equal(impact({diseaseImmune:true,currentHp:0}).nextHp,0);
});

test('missing or ambiguous disease immunity requires a DM choice before this profile resolves',()=>{
  for(const diseaseImmune of [undefined,null,'false',0,{},[]])assert.throws(()=>impact({diseaseImmune}),/DM must review/);
  const unrelated={...profile(),diseaseImmunity:'not-applicable'};
  assert.equal(maximumHpDamageImpact(unrelated,{damageTaken:56,damageType:'necrotic',outcome:'failed-save',currentHp:30,maxHp:100}).maximumReduction,56);
  for(const diseaseImmunity of [undefined,null,true,'resistance','reduction-only'])assert.equal(validMaximumHpDamageProfile({...profile(),diseaseImmunity}),false);
});

test('disease-immunity behavior is immutable within the paid profile capture',()=>{
  const {packet}=packetFixture(),spell=getDefaultSpellById('harm');
  assert.throws(()=>assertMaximumHpDamagePayment(packet,spell,{...profile(),diseaseImmunity:'not-applicable'},{level:6,spellSaveDc:17},{sourceActorKey:'characters:cleric',worldTime:100}),/rules, source, time/);
});

test('immunity and a skipped target cannot accidentally produce a zero-valued maximum effect',()=>{
  for(const outcome of ['failed-save','saved','skip']){
    const result=impact({damageTaken:0,outcome,temporaryHp:7});assert.equal(result.nextHp,30);assert.equal(result.temporaryHp,7);assert.equal(result.maximumReduction,0);
    assert.equal(maximumHpDamageEntry(capture(),{effectId:'harm-effect',damageTaken:0,damageType:'necrotic',outcome}),null);
  }
  assert.throws(()=>impact({damageTaken:1,outcome:'skip'}));
});

test('a damage floor never raises a creature already at zero HP or restores an already missing pool',()=>{
  for(const damageTaken of [0,10,56]){const result=impact({damageTaken,currentHp:0});assert.equal(result.nextHp,0);assert.equal(result.hitPointLoss,0);assert.equal(result.damageTaken,damageTaken);}
});

test('post-resistance damage remains the input instead of silently applying a second multiplier',()=>{
  assert.equal(impact({damageTaken:28}).maximumReduction,28);assert.equal(impact({damageTaken:112}).maximumReduction,112);
});

test('capture is immutable, supports a fractional campaign clock, and retains the original one-hour deadline',()=>{
  const p=profile(),saved=captureMaximumHpDamage(p,{castId:'cast',spellId:'custom-drain',sourceActorKey:'monsters:priest',worldTime:100.5});
  p.durationSeconds=1;p.removalTags.length=0;
  assert.equal(validMaximumHpDamageCapture(saved),true);assert.equal(saved.expiresAtWorldTime,3700.5);assert.equal(saved.profile.durationSeconds,3600);assert.deepEqual(saved.profile.removalTags,['disease-removal','maximum-hp-restoration']);
  assert.deepEqual(JSON.parse(JSON.stringify(saved)),saved);
});

test('late application keeps its captured end time and cannot supply a fresh hour',()=>{
  const row=maximumHpDamageEntry(capture(),{effectId:'harm-effect',damageTaken:56,damageType:'necrotic',outcome:'failed-save'}),state={currentHp:30,maxHp:100};
  assert.equal(row.expiresAtWorldTime,3700);
  assert.equal(grantSpellMaximumHp(state,row,{ownerKey:'characters:target',worldTime:3800}).status,'expired-before-application');
  assert.equal(state.maxHp,100);assert.equal(state.currentHp,30);assert.equal(state.spellMaximumHp.entries.length,0);
});

test('maximum reduction, expiration and disease recovery use the shared baseline without healing',()=>{
  const saved=capture(),row=maximumHpDamageEntry(saved,{effectId:'harm-effect',damageTaken:56,damageType:'necrotic',outcome:'failed-save'});
  for(const ending of ['expiry','disease-removal','maximum-hp-restoration']){
    const state={currentHp:1,maxHp:100,temporaryHp:7};grantSpellMaximumHp(state,row,{ownerKey:'characters:target',worldTime:100});assert.equal(state.maxHp,44);
    if(ending==='expiry')expireSpellMaximumHp(state,{ownerKey:'characters:target',worldTime:3700});
    else endSpellMaximumHp(state,{effectId:row.id,castId:row.castId,reason:ending},{ownerKey:'characters:target',worldTime:200});
    assert.equal(state.maxHp,100);assert.equal(state.currentHp,1);assert.equal(state.temporaryHp,7);
  }
});

test('the maximum floor clamps a severely reduced pool without resurrecting it',()=>{
  const row=maximumHpDamageEntry(capture(),{effectId:'harm-effect',damageTaken:112,damageType:'necrotic',outcome:'failed-save'});
  for(const currentHp of [0,1]){const state={currentHp,maxHp:100};grantSpellMaximumHp(state,row,{ownerKey:'characters:target',worldTime:100});assert.equal(state.maxHp,1);assert.equal(state.currentHp,currentHp);}
});

test('invalid profiles and captures reject unsupported combinations and clock fallbacks',()=>{
  for(const patch of [{version:2},{kind:'increase'},{when:'hit'},{amountSource:'hp-lost'},{minimumCurrentHp:0},{minimumMaximumHp:0},{durationSeconds:0},{durationSeconds:86401},{durationSeconds:1.5},{damageType:'untyped'},{removalTags:['rest']},{removalTags:['disease-removal','disease-removal']},{extra:'unknown'}])assert.equal(validMaximumHpDamageProfile({...profile(),...patch}),false);
  for(const worldTime of [undefined,null,NaN,Infinity,-1,'100',1000000000000])assert.throws(()=>captureMaximumHpDamage(profile(),{castId:'cast',spellId:'harm',sourceActorKey:'characters:caster',worldTime}));
  for(const patch of [{expiresAtWorldTime:3701},{startedAtWorldTime:99},{castId:'bad/id'},{sourceActorKey:'tokens:caster'},{profile:{...profile(),minimumCurrentHp:0}},{extra:true}])assert.equal(validMaximumHpDamageCapture({...capture(),...patch}),false);
});

test('invalid physical HP, amounts, damage types and outcomes never mutate supplied state',()=>{
  const state={damageTaken:56,damageType:'necrotic',outcome:'failed-save',currentHp:30,maxHp:100,temporaryHp:7};
  for(const patch of [{damageTaken:-1},{damageTaken:1.5},{damageTaken:100001},{damageTaken:NaN},{damageType:'fire'},{outcome:'hit'},{currentHp:101},{currentHp:1.5},{maxHp:0},{temporaryHp:-1},{temporaryHp:1000001}]){const input={...state,...patch},before=structuredClone(input);assert.throws(()=>maximumHpDamageImpact(profile(),input));assert.deepEqual(input,before);}
  for(const patch of [{effectId:'bad/id'},{damageTaken:-1},{damageType:'fire'},{outcome:'skip',damageTaken:10}])assert.throws(()=>maximumHpDamageEntry(capture(),{effectId:'harm-effect',damageTaken:56,damageType:'necrotic',outcome:'failed-save',...patch}));
});

test('physical ownership negotiation composes with maximum-HP damage but not unrelated effects',()=>{
 const {packet}=packetFixture({linkedCharacterId:'',linkedMonsterId:'ogre'});assert(validMaximumHpDamageRequest(packet));assert(validSpellOutcomeProtocol(packet));assert.equal(publishedProtocol(packet),false);assert(packet.capabilities.includes('physical-target-scope-v1'));assert(packet.capabilities.includes(MAXIMUM_HP_DAMAGE_CAPABILITY));
 assert.equal(validMaximumHpDamageRequest({...packet,capabilities:[...packet.capabilities,'unrelated-effect']}),false);assert.equal(validMaximumHpDamageRequest({...packet,capabilities:packet.capabilities.filter(cap=>cap!=='physical-target-scope-v1')}),false);
});
