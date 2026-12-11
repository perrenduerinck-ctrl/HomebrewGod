import test from 'node:test';
import assert from 'node:assert/strict';
import {applyMaximumHpDamageTarget as apply} from '../spells/spellMaximumHpDamageTarget.js';
import {settleTokenMaximumHpTarget,maximumHpTokenContext,readMaximumHpToken} from '../spells/spellMaximumHpToken.js';
import {grantSpellMaximumHp,expireSpellMaximumHp,readSpellMaximumHp} from '../spells/spellMaximumHp.js';
import {captureMaximumHpDamage} from '../spells/spellMaximumHpDamage.js';
import {captureMaximumHpDamageRequest} from '../spells/spellMaximumHpDamageCapture.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {Timestamp} from 'firebase/firestore';

const profile=()=>({version:1,kind:'reduction',amountSource:'damage-taken',when:'failed-save',damageType:'necrotic',durationSeconds:3600,minimumCurrentHp:1,minimumMaximumHp:1,diseaseImmunity:'prevents-spell',removalTags:['disease-removal','maximum-hp-restoration']});
function fixture(kind='characters',extra={}){
  const casterToken={id:'caster',linkedCharacterId:'cleric'},token={id:'body',currentHp:30,maxHp:100,temporaryHp:0,...(kind==='characters'?{linkedCharacterId:'hero'}:kind==='monsters'?{linkedMonsterId:'ogre'}:{}),...extra};
  const spell={...getDefaultSpellById('harm'),behavior:{version:1,presets:['save-damage'],params:{maxTargets:1}}};
  const base={...createSpellOutcomeRequest({id:'harm-cast',spell,slot:{level:6,spellSaveDc:17},casterToken,tokens:[token],target:{affectedTokens:[{id:'body'}]},castingContext:{worldTime:100},random:()=>.5}),sourceActorKey:'characters:cleric'};
  const saved=captureMaximumHpDamageRequest(base,profile(),{worldTime:100,casterToken,tokens:[token]});
  const actor=kind==='characters'?{id:'hero',combat:{currentHp:30,maxHp:100,temporaryHp:0,concentration:{spellId:'bless',spellName:'Bless',startedAtMillis:1}},classMechanics:{passiveEffects:[]}}:kind==='monsters'?{id:'ogre',currentHp:500,maxHp:500,spellcasting:{concentration:{spellId:'bless',spellName:'Bless',startedAtMillis:1}}}:null;
  return {request:{...base,schemaVersion:4,capabilities:[...(base.capabilities||[]),'maximum-hp-damage-v1'],maximumHpDamage:saved},actor,actorKey:kind?kind+':'+(kind==='characters'?'hero':'ogre'):'',token,tokenId:'body',damageTaken:56,outcome:'failed-save',effectId:'harm-effect',worldTime:100,decision:{diseaseImmunity:'susceptible'}};
}

test('character damage stays above zero before concentration, then the same event reduces maximum HP',()=>{
  const value=fixture(),result=apply(value);
  assert.equal(result.damageTaken,56);assert.equal(result.nextHp,1);assert.equal(result.maximum,44);
  assert.equal(value.actor.combat.currentHp,1);assert.equal(value.actor.combat.concentration.spellName,'Bless');
  assert.equal(value.actor.combat.pendingConcentrationCheck.dc,28);
  assert.equal(value.actor.combat.spellMaximumHp.entries[0].amount,56);
  assert.equal(value.actor.maxHp,44);assert.equal(value.token.hp.maximum,44);assert.equal(value.token.currentHp,1);
});

test('temporary HP absorbs primary damage without hiding damage taken from the maximum reduction',()=>{
  const value=fixture();value.actor.combat.temporaryHp=80;
  const result=apply(value);
  assert.equal(result.nextHp,30);assert.equal(result.maximum,44);assert.equal(result.maximumReduction,56);
  assert.equal(value.actor.combat.temporaryHp,24);assert.equal(value.token.temporaryHp,24);
  assert.equal(value.actor.combat.pendingConcentrationCheck.damage,56);
});

test('a successful save applies its damage with the 1-HP floor and no new maximum effect',()=>{
  const value=fixture();value.damageTaken=28;value.outcome='saved';value.actor.combat.currentHp=10;
  const result=apply(value);assert.equal(result.nextHp,1);assert.equal(result.maximum,100);
  assert.equal(value.actor.combat.spellMaximumHp,undefined);assert.equal(value.actor.combat.pendingConcentrationCheck.dc,14);
});

test('known disease immunity defeats a stale susceptible choice and creates no HP, temporary-HP or concentration loss',()=>{
  const value=fixture();value.actor.combat.diseaseImmunity={version:1,immune:true};value.actor.combat.temporaryHp=80;
  const result=apply(value);assert.equal(result.damageTaken,0);assert.equal(result.nextHp,30);assert.equal(result.maximum,100);
  assert.equal(value.actor.combat.temporaryHp,80);assert.equal(value.actor.combat.pendingConcentrationCheck,undefined);assert.equal(value.actor.combat.spellMaximumHp,undefined);
});

test('unknown disease immunity, invalid HP, unsupported time and changed identities reject without mutation',()=>{
  for(const change of [v=>v.decision={},v=>v.actor.combat.maxHp=1.5,v=>v.actor.combat.currentHp=101,v=>v.worldTime=undefined,v=>v.worldTime='100',v=>v.worldTime=99,v=>v.actorKey='characters:other',v=>v.token.linkedCharacterId='other',v=>v.actor.id='other',v=>v.token.id='other',v=>v.token.visibility='dm',v=>v.token.spellForm={id:'wolf'},v=>v.actor.combat.activeSpellForm={id:'wolf'},v=>v.request.status='applied',v=>v.damageTaken=100001]){
    const value=fixture();change(value);const before=structuredClone(value);assert.throws(()=>apply(value));assert.deepEqual(value,before,change.toString());
  }
});

test('a full adjustment queue rejects before primary damage or concentration changes commit',()=>{
  const value=fixture();
  for(let i=0;i<64;i++)grantSpellMaximumHp(value.actor.combat,{id:'older-'+i,castId:'older-cast-'+i,spellId:'older-spell',sourceActorKey:'characters:cleric',kind:'increase',amount:1,startsAtWorldTime:100,expiresAtWorldTime:5000,removalTags:[]},{ownerKey:value.actorKey,worldTime:100});
  const before=structuredClone(value);assert.throws(()=>apply(value),/Resolve existing/);assert.deepEqual(value,before);
});

test('self-damage preserves the original pending cast and combat object references',()=>{
  const value=fixture(),pending={id:value.request.id,status:'pending'};value.actor.combat.spellOutcomes=[pending];
  const combat=value.actor.combat,casts=combat.spellOutcomes;
  apply(value);assert.equal(value.actor.combat,combat);assert.equal(value.actor.combat.spellOutcomes,casts);assert.equal(casts[0],pending);
  pending.status='applied';assert.equal(value.actor.combat.spellOutcomes[0].status,'applied');
});

test('saved timestamps and older queued checks retain their types and identities while a new check is appended',()=>{
  const value=fixture(),savedAt=Timestamp.fromMillis(123000),pending={id:'pending',status:'pending',savedAt};
  const older={id:'older-check',dc:10,damage:10,createdAtMillis:1,metadata:{savedAt}};
  value.actor.combat.custom={savedAt};value.actor.combat.spellOutcomes=[pending];
  value.actor.combat.pendingConcentrationChecks=[older];value.actor.combat.pendingConcentrationCheck=older;
  apply(value);
  assert.equal(value.actor.combat.custom.savedAt,savedAt);assert.equal(value.actor.combat.spellOutcomes[0],pending);
  assert.equal(value.actor.combat.pendingConcentrationChecks[0],older);assert.equal(value.actor.combat.pendingConcentrationCheck,older);
  assert.equal(value.actor.combat.pendingConcentrationChecks[0].metadata.savedAt.toMillis(),123000);
  assert.equal(value.actor.combat.pendingConcentrationChecks.length,2);
});

test('a retained failed-save receipt prevents duplicate primary damage and never refreshes its deadline',()=>{
  const value=fixture();apply(value);const checks=value.actor.combat.concentrationChecks?.length;
  value.worldTime=200;const result=apply(value);
  assert.equal(result.alreadyRecorded,true);assert.equal(result.damageTaken,0);assert.equal(value.actor.combat.currentHp,1);
  assert.equal(value.actor.combat.spellMaximumHp.entries[0].expiresAtWorldTime,3700);assert.equal(value.actor.combat.concentrationChecks?.length,checks);
  value.worldTime=3700;apply(value);assert.equal(value.actor.combat.maxHp,100);assert.equal(value.actor.combat.currentHp,1);
});

test('late application still damages once without inventing another hour of maximum reduction',()=>{
  const value=fixture();value.worldTime=4000;const result=apply(value);
  assert.equal(result.nextHp,1);assert.equal(result.maximum,100);assert.equal(result.maximumHp.status,'expired-before-application');
  assert.equal(value.actor.combat.spellMaximumHp.entries.length,0);
});

test('separate tokens of one monster keep distinct physical HP and preserve library maximum HP',()=>{
  const first=fixture('monsters'),second=fixture('monsters');second.token.id='other-body';
  const otherBefore=structuredClone(second.token),sourceState=first.actor.spellcasting,pending={id:'self-cast',status:'pending'};sourceState.spellOutcomes=[pending];
  const result=apply(first);
  assert.equal(result.nextHp,1);assert.equal(first.token.maxHp,44);assert.equal(first.actor.maxHp,500);assert.equal(first.actor.currentHp,500);
  assert.deepEqual(second.token,otherBefore);assert.equal(first.token.spellMaximumHp.ownerKey,'tokens:body');
  assert.equal(first.token.spellMaximumHp.bodyKey,'monsters:ogre');assert.equal(first.token.spellMaximumHp.version,2);
  assert.equal(first.actor.spellcasting,sourceState);assert.equal(first.actor.spellcasting.spellOutcomes[0],pending);
  assert.equal(first.actor.spellcasting.pendingConcentrationCheck.dc,28);
});

test('unlinked physical tokens can resolve with an explicit DM immunity fact',()=>{
  const value=fixture('');const result=apply(value);assert.equal(result.maximum,44);assert.equal(result.nextHp,1);
  assert.equal(value.token.spellMaximumHp.bodyKey,'unlinked');
});

test('token maximum effects expire without healing, and relinking or copying them needs review',()=>{
  const value=fixture('monsters');apply(value);
  const changed=structuredClone(value.token);changed.linkedMonsterId='troll';const before=structuredClone(changed);
  assert.equal(settleTokenMaximumHpTarget(changed,{tokenId:'body',worldTime:3700}).needsReview,true);assert.deepEqual(changed,before);
  const copied=structuredClone(value.token);copied.id='copy';assert.equal(settleTokenMaximumHpTarget(copied,{tokenId:'copy',worldTime:3700}).needsReview,true);
  const result=settleTokenMaximumHpTarget(value.token,{tokenId:'body',worldTime:3700});assert.equal(result.needsReview,false);assert.equal(value.token.maxHp,100);assert.equal(value.token.currentHp,1);assert.equal(value.token.hp.maximum,100);
});

test('token body bindings are required and source entries remain actual actors',()=>{
  const value=fixture('monsters');apply(value);
  assert.equal(readSpellMaximumHp(value.token,{ownerKey:'tokens:body'}).needsReview,true);
  assert.equal(readSpellMaximumHp(value.token,{ownerKey:'tokens:body',bodyKey:'unlinked'}).needsReview,true);
  const state={currentHp:30,maxHp:100};const entry={...value.token.spellMaximumHp.entries[0],sourceActorKey:'tokens:caster'};
  assert.throws(()=>grantSpellMaximumHp(state,entry,{ownerKey:'tokens:body',bodyKey:'unlinked',worldTime:100}));
  for(const patch of [{spellForm:{id:'wolf'}},{linkedCharacterId:'hero'},{type:'object'},{id:'other'}])assert.throws(()=>maximumHpTokenContext({...value.token,...patch},{tokenId:'body',worldTime:100}));
  assert.throws(()=>readMaximumHpToken({...value.token,hp:{current:50,maximum:44}},maximumHpTokenContext(value.token,{tokenId:'body',worldTime:100})));
});
