import test from 'node:test';
import assert from 'node:assert/strict';
import {captureConditionBinding,collectConditionSources,reviewCharmedHarm} from '../effects/conditionSourceRules.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {createEffectPersistence} from '../effects/effectPersistence.js';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {createEffectRuntime} from '../effects/effectRuntime.js';
import {createEffectRegistry} from '../effects/effectRegistry.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
const copy=value=>structuredClone(value),doc=(_, ...parts)=>parts.join('/');
const sourceToken={id:'origin',linkedCharacterId:'charmer',visibility:'shared'},targetToken={id:'affected-token',linkedCharacterId:'affected',visibility:'shared'};
const raw=()=>({id:'manual-charm',definitionId:'charmed',name:'Charmed',type:'condition',roomCode:'ROOM',createdByUid:'dm',sourceId:'origin',targetTokenId:'affected-token',duration:{mode:'until-removed'},modifiers:[]});
function fixture({userUid='dm',betweenRetries=null}={}){
 const store=new Map([
  ['rooms/ROOM',{dmUid:'dm'}],
  ['rooms/ROOM/tokens/origin',copy(sourceToken)],
  ['rooms/ROOM/tokens/affected-token',copy(targetToken)],
  ['rooms/ROOM/characters/charmer',{id:'charmer',revision:1,combat:{currentHp:20,maxHp:20}}],
  ['rooms/ROOM/characters/affected',{id:'affected',revision:1,combat:{currentHp:20,maxHp:20}}],
  ['rooms/ROOM/characters/other',{id:'other',revision:1,combat:{effectConditions:{other:'poisoned'}}}]
 ]);
 const transact=async(_,fn)=>{
  const run=async commit=>{let writing=false;const writes=[];const tx={get:async ref=>{assert.equal(writing,false,'reads must precede every write');return {exists:()=>store.has(ref),data:()=>copy(store.get(ref))};},set:(ref,value)=>{writing=true;writes.push(()=>store.set(ref,copy(value)));},update:(ref,value)=>{writing=true;writes.push(()=>store.set(ref,{...store.get(ref),...copy(value)}));},delete:ref=>{writing=true;writes.push(()=>store.delete(ref));}};const result=await fn(tx);if(commit)writes.forEach(write=>write());return result;};
  if(betweenRetries){await run(false);betweenRetries(store);}return run(true);
 };
 const persistence=createEffectPersistence({db:{},doc,runTransaction:transact,serverTimestamp:()=>0,getRoomId:()=> 'ROOM',getUserId:()=>userUid,getIsDm:()=>true,prepareTargetMutation:(tx,record,remove,captureActorRevision)=>prepareConditionMutation(tx,{captureActorRevision,db:{},doc,roomCode:'ROOM',userUid,record,remove,serverTimestamp:()=>0})});
 return {store,persistence,read:async token=>readCombatEffectContext({get:async ref=>({exists:()=>store.has(ref),data:()=>copy(store.get(ref))})},{db:{},doc,roomCode:'ROOM',token,context:{worldTime:100}})};
}

test('condition bindings use the existing timing map and survive normalization and serialization',()=>{
 const binding=captureConditionBinding({sourceToken,targetToken,sourceTokenId:'origin',targetTokenId:'affected-token'}),record=normalizeEffectInstance({...raw(),timing:{conditionBinding:binding}});
 assert(record);assert.deepEqual(record.timing.conditionBinding,{version:1,sourceTokenId:'origin',sourceActorKey:'characters:charmer',sourceVerified:true,targetTokenId:'affected-token',targetActorKey:'characters:affected'});assert.deepEqual(normalizeEffectInstance(JSON.parse(JSON.stringify(serializeEffectInstance(record)))).timing.conditionBinding,binding);assert.equal(normalizeEffectInstance(raw()).timing.conditionBinding,undefined);
});
test('unknown versions, endpoint mismatches and unverified actor claims cannot silently become valid origins',()=>{
 for(const mutate of [b=>b.version=2,b=>b.sourceActorKey='users:secret',b=>b.targetActorKey='characters:bad/path',b=>b.sourceTokenId='other',b=>b.targetTokenId='another',b=>b.sourceVerified=false,b=>b.privateNotes='not allowed']){const binding=copy(captureConditionBinding({sourceToken,targetToken,sourceTokenId:'origin',targetTokenId:'affected-token'}));mutate(binding);assert.equal(normalizeEffectInstance({...raw(),timing:{conditionBinding:binding}}),null);}
});
test('new condition save captures fresh source and target identities atomically with generated actor mirrors',async()=>{
 const f=fixture(),before=copy(f.store.get('rooms/ROOM/tokens/origin')),saved=await f.persistence.save(raw());assert.equal(saved.timing.conditionBinding.sourceActorKey,'characters:charmer');assert.equal(saved.timing.conditionBinding.targetActorKey,'characters:affected');assert.equal(f.store.get('rooms/ROOM/effects/manual-charm').timing.conditionBinding.sourceVerified,true);assert.equal(f.store.get('rooms/ROOM/characters/affected').combat.effectConditions['manual-charm'],'charmed');assert.deepEqual(f.store.get('rooms/ROOM/tokens/origin'),before);
});
test('manual conditions remain discoverable on another token for the same affected creature',async()=>{
 const f=fixture();await f.persistence.save(raw());const alias={id:'affected-alias',linkedCharacterId:'affected'},context=await f.read(alias);assert.equal(context.conditionSources.length,1);assert.equal(context.conditionSources[0].sourceActorKey,'characters:charmer');assert(reviewCharmedHarm({conditions:context.conditionSources,target:{id:'origin-alias',linkedCharacterId:'charmer'}}).blocked);
});
test('local effect indexing follows a saved binding without replaying a condition application',async()=>{
 const f=fixture(),record=await f.persistence.save(raw()),runtime=createEffectRuntime({registry:createEffectRegistry()});runtime.hydrate([record]);assert.equal(runtime.getForActor('characters:affected').length,1);assert.equal(runtime.getForActor('characters:other').length,0);runtime.hydrate([record],{replace:false});assert.equal(runtime.getForActor('characters:affected').length,1);
});
test('saved source identity survives reload and token relinking instead of transferring the charm',async()=>{
 const f=fixture(),saved=await f.persistence.save(raw());f.store.get('rooms/ROOM/tokens/origin').linkedCharacterId='other';const resaved=await f.persistence.save(JSON.parse(JSON.stringify(saved)));assert.equal(resaved.timing.conditionBinding.sourceActorKey,'characters:charmer');const rows=collectConditionSources({effects:[resaved]});assert(reviewCharmedHarm({conditions:rows,target:{id:'new-charmer-alias',linkedCharacterId:'charmer'}}).blocked);assert.equal(reviewCharmedHarm({conditions:rows,target:{id:'origin',linkedCharacterId:'other'}}).blocked,false);
});
test('a fresh UI source or target that was relinked before confirmation is rejected without partial writes',async()=>{
 for(const endpoint of ['origin','affected-token']){const f=fixture(),binding=captureConditionBinding({sourceToken,targetToken,sourceTokenId:'origin',targetTokenId:'affected-token'});f.store.get('rooms/ROOM/tokens/'+endpoint).linkedCharacterId='other';const before=copy([...f.store]);await assert.rejects(f.persistence.save({...raw(),timing:{conditionBinding:binding}}),/source or target changed/);assert.deepEqual([...f.store],before);}
});
test('transaction retries recheck the selected identities before any condition is committed',async()=>{
 const f=fixture({betweenRetries:store=>{store.get('rooms/ROOM/tokens/origin').linkedCharacterId='other';}}),binding=captureConditionBinding({sourceToken,targetToken,sourceTokenId:'origin',targetTokenId:'affected-token'});await assert.rejects(f.persistence.save({...raw(),timing:{conditionBinding:binding}}),/source or target changed/);assert.equal(f.store.has('rooms/ROOM/effects/manual-charm'),false);assert.equal(f.store.get('rooms/ROOM/characters/affected').combat.effectConditions,undefined);
});
test('removal cleans the original affected actor after a token was relinked, without altering the new actor',async()=>{
 const f=fixture(),saved=await f.persistence.save(raw());f.store.get('rooms/ROOM/tokens/affected-token').linkedCharacterId='other';const other=copy(f.store.get('rooms/ROOM/characters/other'));await f.persistence.remove(saved);assert.equal(f.store.has('rooms/ROOM/effects/manual-charm'),false);assert.equal(f.store.get('rooms/ROOM/characters/affected').combat.effectConditions['manual-charm'],undefined);assert.deepEqual(f.store.get('rooms/ROOM/characters/other'),other);
});
test('an existing binding is not silently reassigned to another target or source',async()=>{
 const f=fixture(),saved=await f.persistence.save(raw()),before=copy([...f.store]);await assert.rejects(f.persistence.save({...saved,sourceId:'new-source',timing:{...saved.timing,conditionBinding:undefined}}),/Create a new condition/);assert.deepEqual([...f.store],before);
});
test('old saved effects remain unverified instead of acquiring the current token owner as a guessed source',async()=>{
 const f=fixture();f.store.set('rooms/ROOM/effects/manual-charm',serializeEffectInstance(normalizeEffectInstance(raw())));const saved=await f.persistence.save(raw());assert.equal(saved.timing.conditionBinding,undefined);assert(reviewCharmedHarm({conditions:collectConditionSources({effects:[saved]}),target:{id:'origin-alias',linkedCharacterId:'charmer'},tokens:[sourceToken]}).needsReview);
});
test('missing linked creatures and a forged DM identity are rejected before condition data changes',async()=>{
 for(const id of ['charmer','affected']){const f=fixture();f.store.delete('rooms/ROOM/characters/'+id);const before=copy([...f.store]);await assert.rejects(f.persistence.save(raw()),/no longer exists/);assert.deepEqual([...f.store],before);}
 const f=fixture({userUid:'player'}),before=copy([...f.store]);await assert.rejects(f.persistence.save(raw()),/Only the current room DM/);assert.deepEqual([...f.store],before);
});
test('private or missing source data is never converted into a public actor identity',()=>{
 for(const token of [{...sourceToken,visibility:'dm'},{...sourceToken,collection:'dmTokens'},null]){const binding=captureConditionBinding({sourceToken:token,targetToken,sourceTokenId:'origin',targetTokenId:'affected-token'});assert.equal(binding.sourceVerified,false);assert.equal(binding.sourceActorKey,'');}
});

test('resaving a condition preserves its original creation time and creator',async()=>{
 const f=fixture(),saved=await f.persistence.save({...raw(),createdAtMillis:100});const next=await f.persistence.save({...raw(),createdAtMillis:999});assert.equal(next.createdAtMillis,saved.createdAtMillis);assert.equal(next.createdByUid,saved.createdByUid);
});

test('dynamic actor revision guards retry only a proven concurrent change under the same DM and scope',async()=>{
 for(const scenario of ['changed','unchanged','dm-changed','scope-changed','invalid-identity']){
  let attempts=0,reads=0;const denied=Object.assign(Error('denied'),{code:'permission-denied'}),scope={roomCode:'ROOM',userUid:'dm'};
  const operation=async(tx,capture)=>{attempts++;capture({exists:()=>true,data:()=>({revision:1})},{sourceKind:scenario==='invalid-identity'?'users':'characters',sourceActorId:'affected'});if(attempts===1){if(scenario==='scope-changed')scope.roomCode='OTHER';throw denied;}return 'committed';};
  const runTransaction=async(_,fn)=>fn({get:async path=>{reads++;return {exists:()=>true,data:()=>path==='rooms/ROOM'?{dmUid:scenario==='dm-changed'?'other':'dm'}:{revision:scenario==='unchanged'?1:2}};}});
  const promise=runActorTransaction({db:{},doc,runTransaction,roomCode:'ROOM',userUid:'dm',getCurrentScope:()=>scope},operation);
  if(scenario==='changed'){assert.equal(await promise,'committed');assert.equal(attempts,2);assert.equal(reads,2);}else{await assert.rejects(promise,error=>error===denied);assert.equal(attempts,1);}
 }
});
