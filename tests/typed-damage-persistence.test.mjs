import test from 'node:test';
import assert from 'node:assert/strict';
import {applyTypedCharacterDamage} from '../combat/typedDamagePersistence.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
const copy=structuredClone;
function fixture(){
 const ward=normalizeEffectInstance({id:'ward',definitionId:'spell-rider',name:'Blade Ward',type:'buff',roomCode:'TYPED',sourceId:'source',targetTokenId:'old-alias',duration:{mode:'world-time',expiresAtWorldTime:106},modifiers:['bludgeoning','piercing','slashing'].map(damageType=>({kind:'scoped-damage-resistance',mode:'set',attackCategory:'weapon',damageType})),spell:{id:'blade-ward',targetActorKey:'characters:hero',sourceActorKey:'characters:hero'}});
 const store=new Map([['rooms/TYPED',{dmUid:'dm',worldTime:100}],['rooms/TYPED/characters/hero',{ownerUid:'owner',revision:1,name:'Saved name',customData:{retain:true},combat:{currentHp:40,maxHp:40,temporaryHp:3,effectConditions:{ward:'spell-rider'},concentration:{spellId:'bless',spellName:'Bless',startedAtMillis:1}}}],['rooms/TYPED/effects/ward',serializeEffectInstance(ward)]]);
 const deps={db:{},doc:(_,...parts)=>parts.join('/'),serverTimestamp:()=>0,roomCode:'TYPED',userUid:'owner',characterId:'hero',commandId:'damage-one',amount:11,damageType:'slashing',category:'weapon',runTransaction:async(_,fn)=>{const writes=[];let writing=false;const result=await fn({get:async path=>{assert.equal(writing,false,'reads precede writes');return {exists:()=>store.has(path),data:()=>copy(store.get(path))};},update:(path,value)=>{writing=true;writes.push(()=>store.set(path,{...store.get(path),...copy(value)}));}});writes.forEach(write=>write());return result;}};
 return {store,deps,actor:()=>store.get('rooms/TYPED/characters/hero'),room:()=>store.get('rooms/TYPED'),apply:extra=>applyTypedCharacterDamage({...deps,...extra})};
}
test('actual character damage uses current actor defenses before temporary HP, concentration and damage triggers',async()=>{
 const f=fixture(),result=await f.apply();assert.equal(result.receipt.damage,5);assert.equal(result.receipt.before.currentHp,40);assert.equal(f.actor().combat.currentHp,38);assert.equal(f.actor().combat.temporaryHp,0);assert.equal(f.actor().combat.pendingConcentrationCheck.damage,5);assert.equal(f.actor().name,'Saved name');assert.deepEqual(f.actor().customData,{retain:true});assert.equal(f.actor().revision,2);
});
test('weapon resistance never halves spell damage and expired defenses are ignored without deleting history',async()=>{
 const f=fixture();assert.equal((await f.apply({category:'spell'})).receipt.damage,11);assert.equal(f.actor().combat.currentHp,32);
 const expired=fixture();expired.room().worldTime=106;assert.equal((await expired.apply()).receipt.damage,11);assert.equal(expired.store.has('rooms/TYPED/effects/ward'),true);
});
test('a retried command returns its saved result without another HP change; changing its intent is rejected',async()=>{
 const f=fixture(),first=await f.apply(),saved=copy(f.actor());const again=await f.apply();assert(again.alreadyApplied);assert.deepEqual(again.receipt,first.receipt);assert.deepEqual(f.actor(),saved);await assert.rejects(f.apply({amount:12}),/different result/);assert.deepEqual(f.actor(),saved);
});
test('ordinary immunity and vulnerability apply once and zero damage creates no concentration event',async()=>{
 const f=fixture();f.actor().damageImmunities=['slashing'];const result=await f.apply();assert.equal(result.receipt.damage,0);assert.equal(f.actor().combat.currentHp,40);assert.equal(f.actor().combat.temporaryHp,3);assert.equal(f.actor().combat.pendingConcentrationCheck,undefined);
 const vulnerable=fixture();vulnerable.actor().damageVulnerabilities='slashing';assert.equal((await vulnerable.apply()).receipt.damage,10);
});
test('rounding a resisted hit to zero does not call it immunity or create damage events; unknown timed context needs review',async()=>{
 const f=fixture(),result=await f.apply({amount:1});assert.equal(result.receipt.damage,0);assert.equal(result.receipt.immune,false);assert.match(result.receipt.message,/reduced.*zero/);assert.equal(f.actor().combat.pendingConcentrationCheck,undefined);
 const unknown=fixture();delete unknown.room().worldTime;await assert.rejects(unknown.apply(),/campaign time/);assert.equal(unknown.actor().combat.currentHp,40);
});
test('unauthorized callers, private creatures, transformed bodies and unknown HP cannot enter this public path',async()=>{
 for(const change of [f=>f.deps.userUid='intruder',f=>f.actor().visibility='dm',f=>f.actor().combat.activeSpellForm={id:'form'},f=>delete f.actor().combat.currentHp]){const f=fixture();change(f);const before=copy(f.actor());await assert.rejects(f.apply());assert.deepEqual(f.actor(),before);}
});
test('unknown sources, types and malformed amount/history never write damage',async()=>{
 for(const extra of [{category:''},{damageType:''},{amount:0},{amount:1.5},{userUid:''},{roomCode:''}]){const f=fixture();await assert.rejects(f.apply(extra));assert.equal(f.actor().revision,1);}
 const f=fixture();f.actor().combat.typedDamageEvents={broken:true};await assert.rejects(f.apply(),/history/);assert.equal(f.actor().revision,1);
});
test('a changed room or account stops the write and full history is retained rather than truncated',async()=>{
 const f=fixture();await assert.rejects(f.apply({getCurrentScope:()=>({roomCode:'OTHER',userUid:'owner'})}),/changed/);assert.equal(f.actor().revision,1);
 f.actor().combat.typedDamageEvents=Array.from({length:128},(_,i)=>({version:1,id:'old-'+i,intent:'old'}));await assert.rejects(f.apply(),/history is full/);assert.equal(f.actor().combat.typedDamageEvents.length,128);assert.equal(f.actor().combat.currentHp,40);
});
