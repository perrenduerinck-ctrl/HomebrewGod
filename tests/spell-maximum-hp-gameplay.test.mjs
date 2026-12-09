import test from 'node:test';
import assert from 'node:assert/strict';
import {grantSpellMaximumHp} from '../spells/spellMaximumHp.js';
import {expireCharacterMaximumHp} from '../spells/spellMaximumHpCharacter.js';
import {applyGameplayAction} from '../characterSheet/gameplayState.js';

const hero=(kind='increase')=>{
 const actor={id:'hero',combat:{maxHp:100,currentHp:40,temporaryHp:7,conditions:[],concentration:{spellId:'bless',spellName:'Bless'}},maxHp:100,currentHp:40};
 grantSpellMaximumHp(actor.combat,{id:'effect',castId:'cast',spellId:'maximum-spell',sourceActorKey:'characters:caster',kind,amount:20,startsAtWorldTime:100,expiresAtWorldTime:200,removalTags:['spell-ending']},{worldTime:100,ownerKey:'characters:hero'});
 return actor;
};
const action=(type,amount,worldTime=200)=>({type,amount,context:{worldTime}});

test('HP settlement preserves active combat and pending-cast object identities used by the transaction',()=>{
 const actor=hero(),combat=actor.combat,request={id:'pending-self-cast',status:'pending'};
 combat.spellOutcomes=[request];
 applyGameplayAction(actor,action('damage',10));
 assert.equal(actor.combat,combat);assert.equal(actor.combat.spellOutcomes[0],request);
 request.status='applied';assert.equal(actor.combat.spellOutcomes[0].status,'applied');
});

test('expired maximum bonuses settle before damage without counting clamping as incoming damage',()=>{
 const actor=hero();actor.combat.currentHp=115;
 const result=applyGameplayAction(actor,action('damage',20));
 assert.equal(result.changed,true);assert.equal(actor.combat.maxHp,100);assert.equal(actor.combat.currentHp,87);assert.equal(actor.combat.temporaryHp,0);assert.equal(actor.maxHp,100);assert.equal(actor.currentHp,87);assert.equal(actor.combat.pendingConcentrationCheck.damage,20);assert.equal(actor.combat.spellMaximumHp.entries.length,0);
});

test('active maximum bonuses remain usable until their exact duration ends',()=>{
 const actor=hero();actor.combat.currentHp=115;
 applyGameplayAction(actor,action('damage',20,199));
 assert.equal(actor.combat.maxHp,120);assert.equal(actor.combat.currentHp,102);assert.equal(actor.combat.spellMaximumHp.entries.length,1);assert.equal(actor.combat.spellMaximumHp.asOfWorldTime,100);
});

test('a heal cannot use an expired bonus and a pure expiration remains a persistable change',()=>{
 const actor=hero();actor.combat.currentHp=115;
 const result=applyGameplayAction(actor,action('heal',5));
 assert.equal(result.changed,true);assert.equal(result.maximumHp.changed,true);assert.equal(actor.combat.currentHp,100);assert.equal(actor.combat.maxHp,100);assert.equal(actor.combat.temporaryHp,7);
});

test('ending a reduction restores the healing cap without inventing current HP',()=>{
 const actor=hero('reduction');
 const result=applyGameplayAction(actor,action('heal',20));
 assert.equal(result.changed,true);assert.equal(actor.combat.maxHp,100);assert.equal(actor.combat.currentHp,60);assert.equal(actor.currentHp,60);assert.equal(actor.combat.spellMaximumHp.entries.length,0);
});

test('manual current-HP changes use the current cap and synchronize existing root mirrors',()=>{
 const actor=hero();applyGameplayAction(actor,action('set-current-hp',115));
 assert.equal(actor.combat.currentHp,100);assert.equal(actor.currentHp,100);assert.equal(actor.maxHp,100);
});

test('unknown clocks and invalid subsequent damage preserve the entire original gameplay state',()=>{
 for(const worldTime of [undefined,null,NaN,Infinity,-1,99,'200']){
  const actor=hero(),before=structuredClone(actor),event=action('heal',10);event.context.worldTime=worldTime;assert.throws(()=>applyGameplayAction(actor,event));assert.deepEqual(actor,before);
 }
 const actor=hero();actor.combat.temporaryHpGrant={version:999};const before=structuredClone(actor);
 assert.throws(()=>applyGameplayAction(actor,action('damage',10)));assert.deepEqual(actor,before);
});

test('fresh document identity can bind a raw actor snapshot without trusting a foreign stored ID',()=>{
 const actor=hero();delete actor.id;
 const settled=expireCharacterMaximumHp(actor,{characterId:'hero',worldTime:200});assert.equal(settled.needsReview,false);assert.equal(actor.combat.maxHp,100);
 const foreign=hero();foreign.id='other';const before=structuredClone(foreign);assert.equal(expireCharacterMaximumHp(foreign,{characterId:'hero',worldTime:200}).needsReview,true);assert.deepEqual(foreign,before);
});

test('repairing existing HP mirrors is persistable without revising or refreshing an active spell',()=>{
 const actor=hero(),before=structuredClone(actor.combat.spellMaximumHp);
 const result=expireCharacterMaximumHp(actor,{worldTime:150});
 assert.equal(result.changed,true);assert.deepEqual(result.expiredIds,[]);assert.equal(actor.maxHp,120);assert.equal(actor.currentHp,40);assert.deepEqual(actor.combat.spellMaximumHp,before);
});

test('rest cleanup expires adjustments but does not heal or replace actual rest resolution',()=>{
 const actor=hero('reduction'),result=applyGameplayAction(actor,action('long-rest-cleanup'));
 assert.equal(result.changed,true);assert.equal(actor.combat.maxHp,100);assert.equal(actor.combat.currentHp,40);assert.equal(actor.combat.concentration,null);
});

test('ordinary HP actions do not require invented identity or campaign clocks for legacy characters',()=>{
 const actor={combat:{maxHp:20,currentHp:10,temporaryHp:0}};
 assert.equal(applyGameplayAction(actor,{type:'heal',amount:5}).changed,true);assert.equal(actor.combat.currentHp,15);assert.equal(actor.combat.spellMaximumHp,undefined);
});
