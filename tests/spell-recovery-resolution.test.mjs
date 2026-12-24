import test from 'node:test';
import assert from 'node:assert/strict';
import {Timestamp,GeoPoint,Bytes} from 'firebase/firestore';
import {cloneFirestoreData as clone} from '../shared/firestoreData.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {previewSpellTargetRecovery} from '../spells/spellRecoveryResolution.js';
import {grantSpellMaximumHp} from '../spells/spellMaximumHp.js';
import {summarizeHealingBlock} from '../effects/healingRules.js';
import {applyConfirmedSpellCast,getCharacterSpellSlotOptions} from '../combat/characterCombatCommands.js';
const base='rooms/RECOVERY';
function fixture({id='heal',kind='characters',hp=40,reduction=30,self=false,retry=false,tracked=true}={}){
 const spell=clone(getDefaultSpellById(id)),choose=id==='lesser-restoration',pool=id==='mass-heal';
 const actorId=self?'source':'patient',target={id:'target',name:'Patient',...(kind==='characters'?{linkedCharacterId:actorId}:{linkedMonsterId:actorId}),visibility:'shared',currentHp:hp,maxHp:100,hp:{current:hp,maximum:100},conditions:['blinded','deafened','poisoned']};
 const patient={id:actorId,roomCode:'RECOVERY',ownerUid:'player',creatureType:'humanoid',revision:1,[kind==='characters'?'combat':'spellcasting']:{currentHp:hp,maxHp:100,temporaryHp:5,conditions:kind==='characters'?['blinded','deafened','poisoned']:[]}};
 if(tracked){const state=kind==='characters'?patient.combat:target;grantSpellMaximumHp(state,{id:'harm-loss',castId:'harm-cast',spellId:'harm',sourceActorKey:'monsters:enemy',kind:'reduction',amount:reduction,startsAtWorldTime:100,expiresAtWorldTime:3700,removalTags:['disease-removal','maximum-hp-restoration']},{ownerKey:kind==='characters'?kind+':'+actorId:'tokens:target',...(kind==='characters'?{}:{bodyKey:'monsters:'+actorId}),worldTime:100});target.currentHp=state.currentHp;target.maxHp=state.maxHp;target.hp={current:state.currentHp,maximum:state.maxHp};}
 const casterToken={id:'caster-token',linkedCharacterId:'source'},source={id:'source',roomCode:'RECOVERY',ownerUid:'player',creatureType:'humanoid',revision:1,level:20,combat:{currentHp:40,maxHp:40},magic:{knownSpellIds:[id],preparedSpellIds:[id],slots:{2:1,6:1,9:1}}},selection=getCharacterSpellSlotOptions(source,spell).find(row=>row.level===spell.level);
 const request=createSpellOutcomeRequest({id:'recovery-cast',spell,slot:selection,casterToken,tokens:[target],target:{affectedTokens:[{id:'target'}]},castingContext:{worldTime:100},random:()=>.5});
 const paid=applyConfirmedSpellCast(source,spell,{...selection,outcomeRequest:request});if(self)paid.combat={...paid.combat,...patient.combat};
 const store=new Map([[base,{dmUid:'dm',worldTime:110}],[base+'/characters/source',paid],[base+'/tokens/caster-token',casterToken],[base+'/tokens/target',target],[base+'/tokens/alias',{...clone(target),id:'alias',...(kind==='characters'?{}:{spellMaximumHp:undefined}),currentHp:1,maxHp:100,hp:{current:1,maximum:100}}]]);
 if(!self)store.set(base+'/'+kind+'/'+actorId,patient);
 const getActor=()=>store.get(base+'/'+kind+'/'+actorId),getToken=()=>store.get(base+'/tokens/target');
 const decision=()=>({outcome:'automatic',...(choose?{removeCondition:'recovery'}:{}),...(pool?{healingAllocation:70}:{}),recoveryExpected:previewSpellTargetRecovery(request,'target',getActor(),getToken(),{worldTime:store.get(base).worldTime},choose?{removeCondition:'recovery'}:{}).expected,recoveryAliasTokenIds:['alias',...(self?['caster-token']:[])]});
 const runTransaction=async(_db,body)=>{const run=async commit=>{const writes=[];let writing=false;const tx={get:async path=>{assert.equal(writing,false,'all recovery reads precede every write');return {exists:()=>store.has(path),data:()=>clone(store.get(path))};},update:(path,patch)=>{writing=true;writes.push(()=>store.set(path,{...store.get(path),...clone(patch)}));},set:(path,data)=>{writing=true;writes.push(()=>store.set(path,clone(data)));},delete:path=>{writing=true;writes.push(()=>store.delete(path));}};const result=await body(tx);if(commit)for(const write of writes)write();return result;};if(retry)await run(false);return run(true);};
 const apply=(choices={},other={})=>applySpellOutcome({db:{},doc:(_db,...path)=>path.join('/'),runTransaction,serverTimestamp:()=>0,roomCode:'RECOVERY',userUid:'dm',sourceKind:'characters',sourceActorId:'source',requestId:request.id,context:{worldTime:110},decisions:{target:{...(Object.hasOwn(choices,'recoveryExpected')?{}:decision()),...choices}},...other});
 const block=()=>{const actor=getActor(),state=actor[kind==='characters'?'combat':'spellcasting'],effect={id:'healing-block',definitionId:'spell-rider',type:'debuff',name:'Chill Touch',sourceId:'caster-token',targetTokenId:'target',modifiers:[{kind:'healing-restriction',mode:'restricted'}],duration:{mode:'world-time',expiresAtWorldTime:200},spell:{id:'chill-touch',targetActorKey:kind+':'+actorId}};state.effectConditions={'healing-block':'spell-rider'};state.spellHealingBlocks={'healing-block':summarizeHealingBlock(effect)};getToken().effectConditions={'healing-block':'spell-rider'};store.set(base+'/effects/healing-block',effect);};
 return {store,request,decision,apply,getActor,getToken,block,actorId,kind};
}

// Model an optimistic transaction reading the pending source just before another
// DM commits, then observing that DM's newer target facts before its own write.
function mixedRecoveryRead(f,staleSource,{afterFailure=()=>{}}={}){
 let sourceReads=0,writes=0;
 const runTransaction=async(_db,body)=>{
  const tx={get:async path=>{const value=path===base+'/characters/source'&&++sourceReads===1?staleSource:f.store.get(path);return {exists:()=>value!==undefined,data:()=>clone(value)};},update:()=>{writes++;throw Error('A settled recovery must not write again.');},set:()=>{writes++;throw Error('A settled recovery must not write again.');},delete:()=>{writes++;throw Error('A settled recovery must not write again.');}};
  try{return await body(tx);}catch(error){afterFailure(error);throw error;}
 };
 return {runTransaction,sourceReads:()=>sourceReads,writes:()=>writes};
}

test('a mixed-read recovery race returns the already committed result without bypassing review or writing twice',async()=>{
 const f=fixture(),choice=f.decision(),stale=clone(f.store.get(base+'/characters/source'));await f.apply(choice);const before=clone([...f.store]),mixed=mixedRecoveryRead(f,stale),result=await f.apply(choice,{runTransaction:mixed.runTransaction});assert.equal(result.alreadyApplied,true);assert.equal(result.results[0].healingApplied,60);assert(mixed.sourceReads()>=2);assert.equal(mixed.writes(),0);assert.deepEqual([...f.store],before);
});

test('settled-result recovery still requires a changed source revision, current DM and unchanged scope',async()=>{
 for(const variation of ['same-revision','authority','scope']){const f=fixture(),choice=f.decision(),stale=clone(f.store.get(base+'/characters/source'));await f.apply(choice);let moved=false;const mixed=mixedRecoveryRead(f,stale,{afterFailure(){if(variation==='same-revision')f.store.get(base+'/characters/source').revision=stale.revision;if(variation==='authority')f.store.get(base).dmUid='another-dm';if(variation==='scope')moved=true;}});await assert.rejects(f.apply(choice,{runTransaction:mixed.runTransaction,getCurrentScope:()=>({roomCode:moved?'OTHER':'RECOVERY',userUid:'dm'})}),/changed|review|account|DM/);assert.equal(mixed.writes(),0);assert.equal(f.getActor().combat.currentHp,100);assert.equal(f.getActor().combat.spellMaximumHp.history.length,1);}
});

test('Heal restores the maximum before healing, clears its conditions and mirrors actual HP',async()=>{
 const f=fixture({retry:true}),result=await f.apply();assert.equal(f.getActor().combat.maxHp,100);assert.equal(f.getActor().combat.currentHp,100);assert.equal(result.results[0].healingApplied,60);assert.equal(result.results[0].recovery.restoredMaximum,30);assert.equal(result.results[0].recovery.status,'applied');assert.deepEqual(f.getActor().combat.conditions,['poisoned']);assert.deepEqual(f.getToken().conditions,['poisoned']);assert.equal(f.store.get(base+'/tokens/alias').maxHp,100);assert.equal(f.store.get(base+'/tokens/alias').currentHp,100);assert.equal(f.store.get(base+'/characters/source').magic.slotUsage.normal[6],1);
 const again=await f.apply();assert.equal(again.alreadyApplied,true);assert.equal(f.getActor().combat.spellMaximumHp.history.length,1);
});

test('Lesser Restoration disease mode restores only the maximum and leaves other conditions and wounds',async()=>{
 const f=fixture({id:'lesser-restoration'}),result=await f.apply();assert.equal(f.getActor().combat.maxHp,100);assert.equal(f.getActor().combat.currentHp,40);assert.equal(result.results[0].healing,0);assert.deepEqual(f.getActor().combat.conditions,['blinded','deafened','poisoned']);assert.equal(f.store.get(base+'/tokens/alias').currentHp,40);
});

test('Lesser Restoration condition mode retains disease-linked reductions',async()=>{
 const f=fixture({id:'lesser-restoration'});await f.apply({removeCondition:'poisoned'});assert.equal(f.getActor().combat.maxHp,70);assert.equal(f.getActor().combat.spellMaximumHp.entries.length,1);assert.deepEqual(f.getActor().combat.conditions,['blinded','deafened']);
});

test('Mass Heal opens missing HP from eligible recovery and then heals from its one pool',async()=>{
 const f=fixture({id:'mass-heal',hp:70}),result=await f.apply({healingAllocation:20});assert.equal(f.getActor().combat.maxHp,100);assert.equal(f.getActor().combat.currentHp,90);assert.equal(result.results[0].healingApplied,20);assert.deepEqual(f.getActor().combat.conditions,['poisoned']);assert.equal(f.store.get(base+'/tokens/alias').currentHp,90);
});

for(const mode of ['zero','skip','blocked'])test('Mass Heal '+mode+' cannot remove a disease-linked reduction or listed conditions',async()=>{
 const f=fixture({id:'mass-heal',hp:70});if(mode==='blocked')f.block();const result=await f.apply(mode==='zero'?{healingAllocation:0}:mode==='skip'?{outcome:'skip'}:{});assert.equal(f.getActor().combat.maxHp,70);assert.equal(f.getActor().combat.currentHp,70);assert.equal(f.getActor().combat.spellMaximumHp.entries.length,1);assert.deepEqual(f.getActor().combat.conditions,['blinded','deafened','poisoned']);assert.equal(result.results[0].recovery,undefined);
});

test('Heal can remove tracked disease and listed conditions while ordinary healing is blocked',async()=>{
 const f=fixture();f.block();const result=await f.apply();assert.equal(f.getActor().combat.maxHp,100);assert.equal(f.getActor().combat.currentHp,40);assert.equal(result.results[0].healing,0);assert.deepEqual(f.getActor().combat.conditions,['poisoned']);assert.match(result.results[0].notes,/Chill Touch/);
});

for(const type of ['undead','construct'])test('excluded '+type+' receives neither healing nor automatic disease recovery',async()=>{
 const f=fixture();f.getActor().creatureType=type;await f.apply();assert.equal(f.getActor().combat.maxHp,70);assert.equal(f.getActor().combat.currentHp,40);assert.equal(f.getActor().combat.spellMaximumHp.entries.length,1);assert.deepEqual(f.getActor().combat.conditions,['blinded','deafened','poisoned']);
});

test('physical monster recovery preserves the shared library HP and the other body',async()=>{
 const f=fixture({kind:'monsters'}),libraryBefore=clone(f.getActor().spellcasting),other=clone(f.store.get(base+'/tokens/alias'));await f.apply();assert.equal(f.getToken().maxHp,100);assert.equal(f.getToken().currentHp,100);assert.deepEqual(f.store.get(base+'/tokens/alias'),other);assert.equal(f.getActor().spellcasting.currentHp,libraryBefore.currentHp);assert.equal(f.getActor().spellcasting.maxHp,libraryBefore.maxHp);
});

test('stale review rejects the whole result without spending again or partly removing conditions',async()=>{
 const f=fixture(),saved=f.decision();f.getActor().combat.currentHp--;const before=clone([...f.store]);await assert.rejects(f.apply(saved),/changed|review/);assert.deepEqual([...f.store],before);assert.equal(f.store.get(base+'/characters/source').combat.spellOutcomes[0].status,'pending');
});

test('a reduction inserted after an untracked preview requires fresh review',async()=>{
 const f=fixture({tracked:false}),saved=f.decision();grantSpellMaximumHp(f.getActor().combat,{id:'new-loss',castId:'new-cast',spellId:'harm',sourceActorKey:'monsters:enemy',kind:'reduction',amount:10,startsAtWorldTime:110,expiresAtWorldTime:200,removalTags:['disease-removal']},{ownerKey:'characters:patient',worldTime:110});const before=clone([...f.store]);await assert.rejects(f.apply(saved),/changed|review/);assert.deepEqual([...f.store],before);
});

test('unknown or backward room time cannot settle recovery',async()=>{
 for(const worldTime of [undefined,null,'110',99]){const f=fixture(),saved=f.decision();f.store.get(base).worldTime=worldTime;const before=clone([...f.store]);await assert.rejects(f.apply(saved));assert.deepEqual([...f.store],before);}
});

test('a relinked alias is ignored without changing the foreign HP pool',async()=>{
 const f=fixture(),alias=f.store.get(base+'/tokens/alias');alias.linkedCharacterId='other';const before=clone(alias);await f.apply();assert.deepEqual(f.store.get(base+'/tokens/alias'),before);
});

test('untracked diseases stay an explicit DM task without inventing a maximum-HP ledger',async()=>{
 const f=fixture({id:'lesser-restoration',tracked:false});delete f.getActor().combat.currentHp;delete f.getActor().combat.maxHp;delete f.getToken().currentHp;delete f.getToken().maxHp;delete f.getToken().hp;
 const result=await f.apply();assert.equal(result.results[0].recovery.untrackedDisease,'dm-review');assert.equal(f.getActor().combat.spellMaximumHp,undefined);assert.equal(f.getActor().combat.currentHp,undefined);
});

test('a self-targeted recovery keeps its completion receipt and actual one-time payment',async()=>{
 const f=fixture({self:true,retry:true}),result=await f.apply();const source=f.store.get(base+'/characters/source');assert.equal(result.alreadyApplied,false);assert.equal(source.combat.currentHp,100);assert.equal(source.combat.spellOutcomes[0].status,'applied');assert.equal(source.magic.slotUsage.normal[6],1);assert.equal(f.store.get(base+'/tokens/caster-token').maxHp,100);
});

test('real database SDK values survive recovery and healing result persistence',async()=>{
 const f=fixture(),stamp=Timestamp.fromMillis(1234),point=new GeoPoint(1,2),bytes=Bytes.fromUint8Array(new Uint8Array([3,4]));f.getActor().combat.timestamp=stamp;f.store.get(base+'/characters/source').combat.point=point;f.getToken().bytes=bytes;
 await f.apply();assert.equal(f.getActor().combat.timestamp.toMillis(),1234);assert.equal(f.store.get(base+'/characters/source').combat.point.latitude,1);assert.deepEqual([...f.getToken().bytes.toUint8Array()],[3,4]);
});

test('Mass Heal does not remove a suppressed disease effect when no HP is actually regained',async()=>{
 const f=fixture({id:'mass-heal',hp:70}),state=f.getActor().combat;
 grantSpellMaximumHp(state,{id:'strong-loss',castId:'strong-cast',spellId:'harm',sourceActorKey:'monsters:enemy',kind:'reduction',amount:50,startsAtWorldTime:110,expiresAtWorldTime:3700,removalTags:['maximum-hp-restoration']},{ownerKey:'characters:patient',worldTime:110});
 const result=await f.apply({healingAllocation:20});assert.equal(state.currentHp,50);assert.equal(f.getActor().combat.maxHp,50);assert.equal(f.getActor().combat.spellMaximumHp.entries.length,2);assert.equal(result.results[0].healing,0);assert.equal(result.results[0].recovery,undefined);assert.deepEqual(f.getActor().combat.conditions,['blinded','deafened','poisoned']);
});

test('expired reductions settle first without claiming a new recovery or healing twice',async()=>{
 const f=fixture({id:'lesser-restoration'});f.store.get(base).worldTime=3700;const result=await f.apply();assert.equal(f.getActor().combat.maxHp,100);assert.equal(f.getActor().combat.currentHp,40);assert.equal(f.getActor().combat.spellMaximumHp.history[0].reason,'expired');assert.deepEqual(result.results[0].recovery.recoveredEffectIds,[]);assert.equal(result.results[0].recovery.restoredMaximum,0);assert.equal(f.store.get(base+'/tokens/alias').maxHp,100);
});

test('character restoration clears matching legacy manual conditions and known aliases together',async()=>{
 const f=fixture();f.getActor().conditions=[' Blinded ','custom'];f.getActor().spellcasting={conditions:['deafened','poisoned'],savedAt:Timestamp.fromMillis(1234)};
 const result=await f.apply();assert.equal(result.results[0].healingApplied,60);assert.deepEqual(f.getActor().conditions,['custom']);assert.deepEqual(f.getActor().spellcasting.conditions,['poisoned']);assert.equal(f.getActor().spellcasting.savedAt.toMillis(),1234);assert.deepEqual(f.store.get(base+'/tokens/alias').conditions,['poisoned']);
});

test('one condition choice also clears its manual character aliases without removing disease metadata',async()=>{
 const f=fixture({id:'lesser-restoration'});f.getActor().conditions=['Poisoned','blinded'];await f.apply({removeCondition:'poisoned'});assert.deepEqual(f.getActor().conditions,['blinded']);assert.deepEqual(f.store.get(base+'/tokens/alias').conditions,['blinded','deafened']);assert.equal(f.getActor().combat.maxHp,70);
});

test('an unscoped monster-library condition needs review instead of curing every copy',async()=>{
 const f=fixture({kind:'monsters'}),saved=f.decision();f.getActor().spellcasting.conditions=['blinded'];const before=clone([...f.store]);await assert.rejects(f.apply(saved),/physical|library|scope|review/i);assert.deepEqual([...f.store],before);
});

test('Lesser Restoration disease mode can still restore physical HP without changing library conditions',async()=>{
 const f=fixture({id:'lesser-restoration',kind:'monsters'});f.getActor().spellcasting.conditions=['blinded'];await f.apply();assert.equal(f.getToken().maxHp,100);assert.equal(f.getToken().currentHp,40);assert.deepEqual(f.getActor().spellcasting.conditions,['blinded']);
});
