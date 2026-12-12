import test from 'node:test';
import assert from 'node:assert/strict';
import {Timestamp,GeoPoint,Bytes} from 'firebase/firestore';
import {grantSpellMaximumHp} from '../spells/spellMaximumHp.js';
import {previewMaximumHpRecoveryTarget,applyMaximumHpRecoveryTarget} from '../spells/spellMaximumHpRecoveryTarget.js';
const profile={version:1,removalTag:'disease-removal',selection:'all-eligible'};
const row={id:'loss',castId:'cast-loss',spellId:'harm',sourceActorKey:'characters:caster',kind:'reduction',amount:30,startsAtWorldTime:100,expiresAtWorldTime:200,removalTags:['disease-removal','maximum-hp-restoration']};
const copy=value=>structuredClone(value);
function character(){
 const actor={id:'hero',ownerUid:'player',combat:{currentHp:40,maxHp:100,temporaryHp:12,pendingSpellOutcomes:[{id:'pending',status:'pending'}]},custom:{keep:true}};
 grantSpellMaximumHp(actor.combat,row,{ownerKey:'characters:hero',worldTime:100});
 return {profile,actor,actorKey:'characters:hero',target:{tokenId:'body',characterId:'hero',monsterId:''},token:{id:'body',linkedCharacterId:'hero',currentHp:1,maxHp:1,hp:{current:1,maximum:1,note:'keep'}},tokenId:'body',worldTime:110,aliases:[{tokenId:'alias',token:{id:'alias',linkedCharacterId:'hero',currentHp:8,maxHp:8,hp:{current:8,maximum:8,custom:'alias'}}}]};
}
function monster(linked=true){
 const token={id:'body',...(linked?{linkedMonsterId:'wolf'}:{}),currentHp:40,maxHp:100,temporaryHp:12,hp:{current:40,maximum:100,note:'keep'}};
 const context={ownerKey:'tokens:body',bodyKey:linked?'monsters:wolf':'unlinked',worldTime:100};
 grantSpellMaximumHp(token,row,context);token.hp={...token.hp,current:token.currentHp,maximum:token.maxHp};
 return {profile,actor:linked?{id:'wolf',spellcasting:{currentHp:999,concentration:{id:'focus'}}}:null,actorKey:linked?'monsters:wolf':'',target:{tokenId:'body',characterId:'',monsterId:linked?'wolf':''},token,tokenId:'body',worldTime:110};
}
const apply=options=>applyMaximumHpRecoveryTarget({...options,choice:{expected:previewMaximumHpRecoveryTarget(options).facts}});

test('character recovery uses the authoritative actor and updates every verified HP mirror',()=>{
 const options=character(),before=copy(options);const preview=previewMaximumHpRecoveryTarget(options);assert.equal(preview.currentHp,40);assert.equal(preview.maximum,70);assert.deepEqual(options,before);
 const combat=options.actor.combat,pending=combat.pendingSpellOutcomes,entry=pending[0],result=apply(options);
 assert.equal(options.actor.combat,combat);assert.equal(combat.pendingSpellOutcomes,pending);assert.equal(pending[0],entry);assert.equal(result.maximum,100);assert.equal(result.currentHp,40);assert.deepEqual(result.mirroredTokenIds,['body','alias']);
 assert.equal(options.actor.maxHp,100);assert.equal(options.actor.currentHp,40);assert.equal(combat.temporaryHp,12);assert.deepEqual(options.actor.custom,{keep:true});
 for(const token of [options.token,options.aliases[0].token]){assert.equal(token.maxHp,100);assert.equal(token.currentHp,40);assert.equal(token.hp.maximum,100);assert.equal(token.hp.current,40);assert.equal(token.spellMaximumHp,undefined);}
 assert.equal(options.token.hp.note,'keep');assert.equal(options.aliases[0].token.hp.custom,'alias');
});

test('monster recovery changes only this physical body, preserving the shared library actor',()=>{
 const options=monster(),library=copy(options.actor),other={...copy(options.token),id:'other'},otherBefore=copy(other);
 const result=apply(options);assert.equal(result.maximum,100);assert.equal(options.token.maxHp,100);assert.equal(options.token.hp.maximum,100);assert.equal(options.token.currentHp,40);assert.equal(options.token.temporaryHp,12);assert.equal(options.token.hp.note,'keep');assert.deepEqual(options.actor,library);assert.deepEqual(other,otherBefore);assert.deepEqual(result.mirroredTokenIds,['body']);
});

test('an explicitly unlinked public physical pool retains its own ownership and body binding',()=>{
 const options=monster(false);apply(options);assert.equal(options.token.spellMaximumHp.ownerKey,'tokens:body');assert.equal(options.token.spellMaximumHp.bodyKey,'unlinked');assert.equal(options.token.maxHp,100);assert.equal(options.actor,null);
});

for(const [name,mutate] of [
 ['captured token changed',value=>value.target.tokenId='other'],
 ['current token id changed',value=>value.token.id='other'],
 ['current character changed',value=>value.token.linkedCharacterId='other'],
 ['actor identity changed',value=>value.actor.id='other'],
 ['actor record missing',value=>value.actor=null],
 ['actor key changed',value=>value.actorKey='characters:other'],
 ['private token',value=>value.token.visibility='dm'],
 ['private collection',value=>value.token.collection='dmTokens'],
 ['private actor',value=>value.actor.visibility='dm'],
 ['transformed token',value=>value.token.spellForm={id:'form'}],
 ['transformed actor',value=>value.actor.combat.activeSpellForm={id:'form'}],
 ['object target',value=>value.token.type='object'],
 ['object source',value=>value.token.sourceType='object'],
 ['object link',value=>value.token.linkedObjectId='object'],
 ['conflicting links',value=>value.token.linkedMonsterId='wolf'],
 ['conflicting captured links',value=>value.target.monsterId='wolf'],
 ['foreign physical ledger on character token',value=>value.token.spellMaximumHp={version:2}],
 ['alias linked elsewhere',value=>value.aliases[0].token.linkedCharacterId='other'],
 ['alias private',value=>value.aliases[0].token.visibility='dm'],
 ['alias transformed',value=>value.aliases[0].token.spellForm={id:'form'}],
 ['duplicate alias',value=>value.aliases.push(value.aliases[0])],
 ['alias reuses primary id',value=>{value.aliases[0].tokenId='body';value.aliases[0].token.id='body';}],
 ['malformed primary HP mirror',value=>value.token.hp='bad'],
 ['malformed alias HP mirror',value=>value.aliases[0].token.hp=[]],
 ['invalid alias collection',value=>value.aliases=null]
])test('target binding rejects '+name+' before changing any pool',()=>{
 const options=character();mutate(options);const before=copy(options);assert.throws(()=>previewMaximumHpRecoveryTarget(options));assert.deepEqual(options,before);
 assert.throws(()=>applyMaximumHpRecoveryTarget({...options,choice:{}}));assert.deepEqual(options,before);
});

test('a physical monster cannot mirror recovery into another body or a character alias',()=>{
 const options=monster();options.aliases=[{tokenId:'other',token:{id:'other',linkedMonsterId:'wolf'}}];const before=copy(options);assert.throws(()=>previewMaximumHpRecoveryTarget(options),/cannot share/);assert.deepEqual(options,before);
});

test('a conflicting monster library link is preserved for explicit review',()=>{
 const options=monster();options.token.linkedMonster={id:'other'};const before=copy(options);assert.throws(()=>previewMaximumHpRecoveryTarget(options),/conflicting/);assert.deepEqual(options,before);
});

test('stale review fails without partly mirroring HP or replacing pending cast objects',()=>{
 const options=character(),expected=previewMaximumHpRecoveryTarget(options).facts;options.actor.combat.currentHp=39;const before=copy(options),pending=options.actor.combat.pendingSpellOutcomes;
 assert.throws(()=>applyMaximumHpRecoveryTarget({...options,choice:{expected}}),/changed/);assert.deepEqual(options,before);assert.equal(options.actor.combat.pendingSpellOutcomes,pending);
});

test('real SDK values on actors, pending casts and HP mirrors keep their prototypes and identities',()=>{
 const options=character(),stamp=Timestamp.fromMillis(1234),point=new GeoPoint(1,2),bytes=Bytes.fromUint8Array(new Uint8Array([3,4]));
 options.actor.timestamp=stamp;options.actor.combat.pendingSpellOutcomes[0].timestamp=stamp;options.token.hp.point=point;options.aliases[0].token.bytes=bytes;
 apply(options);assert.equal(options.actor.timestamp,stamp);assert.equal(options.actor.combat.pendingSpellOutcomes[0].timestamp,stamp);assert.equal(options.token.hp.point,point);assert.equal(options.aliases[0].token.bytes,bytes);assert.equal(stamp.toMillis(),1234);assert.equal(point.latitude,1);assert.deepEqual([...bytes.toUint8Array()],[3,4]);
});

for(const field of ['characterId','monsterId'])test('captured '+field+' must be a real saved identifier',()=>{
 const options=character();options.target[field]={toString:'wrong'};const before=copy(options);assert.throws(()=>previewMaximumHpRecoveryTarget(options));assert.deepEqual(options,before);
});
for(const field of ['linkedCharacterId','linkedMonsterId'])test('current '+field+' cannot be coerced from another type',()=>{
 const options=character();options.token[field]=42;const before=copy(options);assert.throws(()=>previewMaximumHpRecoveryTarget(options));assert.deepEqual(options,before);
});

test('one exact recovery mirrors only its actual HP change and retains other reductions',()=>{
 const options=character();options.profile={version:1,removalTag:'maximum-hp-restoration',selection:'one-effect'};
 grantSpellMaximumHp(options.actor.combat,{...row,id:'other',castId:'cast-other',spellId:'other-spell',amount:10},{ownerKey:'characters:hero',worldTime:100});
 const expected=previewMaximumHpRecoveryTarget(options).facts,result=applyMaximumHpRecoveryTarget({...options,choice:{expected,effectId:'loss',castId:'cast-loss'}});
 assert.equal(result.maximum,90);assert.equal(options.actor.combat.currentHp,40);assert.deepEqual(options.actor.combat.spellMaximumHp.entries.map(entry=>entry.id),['other']);assert.equal(options.aliases[0].token.hp.maximum,90);
});
