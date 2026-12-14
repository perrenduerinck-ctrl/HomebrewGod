import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,runTransaction,serverTimestamp,Timestamp,Bytes,GeoPoint} from 'firebase/firestore';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {mutateActorDocument} from '../combat/actorDocumentMutation.js';
import {prepareMaximumHpDamageCastingGuard} from '../spells/spellMaximumHpDamageCapture.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {changeSpellMaximumHp} from '../spells/spellMaximumHpPersistence.js';

const ROOM='MAXIMUM-HP',DM='maximum-dm',PLAYER='maximum-player';let environment;
before(async()=>{
  assert(process.env.FIRESTORE_EMULATOR_HOST);
  environment=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});
});
after(async()=>environment?.cleanup());beforeEach(async()=>environment.clearFirestore());
const client=(uid=DM)=>environment.authenticatedContext(uid).firestore();
const read=async(path,db=client())=>(await getDoc(doc(db,'rooms',ROOM,...path))).data();
const definition=()=>getDefaultSpellById('harm');
async function seed({monster=false,unlinked=false,self=false,temporaryHp=0,currentHp=30,payment=false,immune=false}={}){
  const source={roomCode:ROOM,ownerUid:PLAYER,revision:1,level:11,magic:{knownSpellIds:['harm'],preparedSpellIds:['harm'],slots:{6:1}},combat:{currentHp,maxHp:100,temporaryHp,concentration:{spellId:'bless',spellName:'Bless',startedAtMillis:1}}};
  const targetId=self?'caster':'target',token={id:targetId,ownerUid:'other-owner',visibility:'shared',currentHp,maxHp:100,temporaryHp,...(self?{ownerUid:PLAYER,linkedCharacterId:'source'}:monster?{linkedMonsterId:'ogre'}:unlinked?{}:{linkedCharacterId:'victim'})};
  const caster=self?token:{id:'caster',ownerUid:PLAYER,visibility:'shared',linkedCharacterId:'source',currentHp,maxHp:100};
  const spell=definition(),selection=getCharacterSpellSlotOptions(source,spell)[0],request=createSpellOutcomeRequest({id:'harm-cast',spell,slot:selection,casterToken:caster,tokens:[token],target:{affectedTokens:[{id:targetId}]},castingContext:{worldTime:100},random:()=>.5});
  source.combat.spellOutcomes=payment?[]:[request];
  const victim={roomCode:ROOM,ownerUid:'other-owner',revision:1,combat:{currentHp,maxHp:100,temporaryHp,concentration:{spellId:'bless',spellName:'Bless',startedAtMillis:1}}};
  if(immune){victim.classProgression={classes:[{entryId:'paladin',classId:'paladin',level:19}]};victim.classMechanics={passiveEffects:[{type:'diseaseImmunity',version:1,minimumClassLevel:3,classEntryId:'paladin',classId:'paladin',classLevel:19,featureId:'divine-health'}]};}
  await environment.withSecurityRulesDisabled(async context=>{
    const db=context.firestore(),records=[
      [[],{roomCode:ROOM,dmUid:DM,worldTime:100}],
      [['players',PLAYER],{uid:PLAYER,role:'player'}],
      [['characters','source'],source],
      [['tokens','caster'],caster]
    ];
    if(!self)records.push([['tokens','target'],token]);
    if(!self&&!monster&&!unlinked)records.push([['characters','victim'],victim]);
    if(monster)records.push([['monsters','ogre'],{roomCode:ROOM,ownerUid:DM,revision:1,currentHp:500,maxHp:500,spellcasting:{concentration:{spellId:'bless',spellName:'Bless',startedAtMillis:1}}}],[['tokens','other-ogre'],{...token,id:'other-ogre',currentHp:100}]);
    for(const [path,value] of records)await setDoc(doc(db,'rooms',ROOM,...path),value);
  });
  return {spell,selection,request,token,caster,targetId};
}
const apply=(overrides={})=>applySpellOutcome({db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:DM,sourceKind:'characters',sourceActorId:'source',requestId:'harm-cast',decisions:{target:{outcome:'failed-save',diseaseImmunity:'susceptible'}},...overrides});

test('DM applies primary damage, 1-HP floor, concentration and failed-save reduction atomically',async()=>{
  await seed();const result=await apply(),target=await read(['characters','victim']),token=await read(['tokens','target']);
  assert.equal(result.results[0].damage,56);assert.equal(target.combat.currentHp,1);assert.equal(target.combat.maxHp,44);assert.equal(target.combat.pendingConcentrationCheck.dc,28);assert.equal(target.combat.concentration.spellName,'Bless');
  assert.equal(target.combat.spellMaximumHp.entries[0].expiresAtWorldTime,3700);assert.equal(token.hp.maximum,44);
  assert.equal(target.combat.spellMaximumHpDisplay.spells[target.combat.spellMaximumHp.entries[0].id].name,'Harm');
  assert.equal((await read(['characters','source'])).combat.spellOutcomes[0].status,'applied');
});

test('temporary-HP absorption does not reduce the secondary damage-taken amount',async()=>{
  await seed({temporaryHp:80});await apply();const target=await read(['characters','victim']);
  assert.equal(target.combat.currentHp,30);assert.equal(target.combat.temporaryHp,24);assert.equal(target.combat.maxHp,44);assert.equal(target.combat.spellMaximumHp.entries[0].amount,56);
});

test('successful save retains the current-HP floor without a maximum reduction',async()=>{
  await seed({currentHp:10});await apply({decisions:{target:{outcome:'saved',diseaseImmunity:'susceptible'}}});const target=await read(['characters','victim']);
  assert.equal(target.combat.currentHp,1);assert.equal(target.combat.maxHp,100);assert.equal(target.combat.spellMaximumHp,undefined);assert.equal(target.combat.pendingConcentrationCheck.dc,14);
});

test('actual Paladin immunity overrides an older susceptible choice without consuming temporary HP',async()=>{
  await seed({immune:true,temporaryHp:80});await apply();const target=await read(['characters','victim']);
  assert.equal(target.combat.currentHp,30);assert.equal(target.combat.maxHp,100);assert.equal(target.combat.temporaryHp,80);assert.equal(target.combat.pendingConcentrationCheck,undefined);assert.equal(target.combat.spellMaximumHp,undefined);
});

test('two DMs resolving the same pending event apply damage and the secondary effect once',async()=>{
  await seed();const results=await Promise.all([apply(),apply()]),target=await read(['characters','victim']);
  assert.equal(results.filter(row=>row.alreadyApplied).length,1);assert.equal(target.combat.spellMaximumHp.entries.length,1);
  assert.equal(target.combat.pendingConcentrationChecks.length,1);assert.equal(target.combat.currentHp,1);
});

test('self-target damage retains the pending result’s completion and original caster resources',async()=>{
  await seed({self:true});await apply({decisions:{caster:{outcome:'failed-save',diseaseImmunity:'susceptible'}}});const source=await read(['characters','source']);
  assert.equal(source.combat.spellOutcomes[0].status,'applied');assert.equal(source.combat.maxHp,44);assert.equal(source.combat.spellMaximumHp.entries.length,1);assert.equal(source.magic.slots[6],1);
  assert.equal((await apply()).alreadyApplied,true);
});

test('separate monster tokens keep independent physical maxima and library HP remains intact',async()=>{
  await seed({monster:true});await apply();const token=await read(['tokens','target']),other=await read(['tokens','other-ogre']),monster=await read(['monsters','ogre']);
  assert.equal(token.maxHp,44);assert.equal(token.spellMaximumHp.ownerKey,'tokens:target');assert.equal(token.spellMaximumHp.bodyKey,'monsters:ogre');assert.equal(other.maxHp,100);assert.equal(other.currentHp,100);
  assert.equal(monster.maxHp,500);assert.equal(monster.currentHp,500);assert.equal(monster.spellcasting.pendingConcentrationCheck.dc,28);
});

test('an unlinked physical token resolves without creating a shared creature record',async()=>{
  await seed({unlinked:true});await apply();const token=await read(['tokens','target']);assert.equal(token.currentHp,1);assert.equal(token.maxHp,44);assert.equal(token.spellMaximumHp.bodyKey,'unlinked');
});

test('a player cannot apply DM results or mutate another creature’s maximum HP',async()=>{
  await seed();const before=await read(['characters','victim']),db=client(PLAYER);
  await assert.rejects(apply({db,userUid:PLAYER}),/current room DM/);
  await assertFails(updateDoc(doc(db,'rooms',ROOM,'characters','victim'),{combat:{...before.combat,currentHp:1,maxHp:44},revision:2}));
  assert.deepEqual(await read(['characters','victim']),before);assert.equal((await read(['characters','source'])).combat.spellOutcomes[0].status,'pending');
});

test('unknown disease facts and backward campaign time reject without partial writes',async()=>{
  await seed();const before=await read(['characters','victim']);await assert.rejects(apply({decisions:{target:{outcome:'failed-save'}}}),/disease immunity/i);assert.deepEqual(await read(['characters','victim']),before);
  await updateDoc(doc(client(),'rooms',ROOM),{worldTime:99});await assert.rejects(apply(),/campaign time/);assert.deepEqual(await read(['characters','victim']),before);
});

test('dismissing a cast leaves HP intact and creates no secondary effect',async()=>{
  await seed();const before=await read(['characters','victim']);await apply({dismiss:true});assert.deepEqual(await read(['characters','victim']),before);assert.equal((await read(['characters','source'])).combat.spellOutcomes[0].status,'dismissed');
});

test('actual player payment uses document identity and fresh time before its slot and pending result commit',async()=>{
  const value=await seed({payment:true}),db=client(PLAYER);
  await environment.withSecurityRulesDisabled(async context=>updateDoc(doc(context.firestore(),'rooms',ROOM,'characters','source'),{'combat.legacySavedAt':Timestamp.fromMillis(123000)}));
  const cast=()=>runTransaction(db,async tx=>{
    const roomRef=doc(db,'rooms',ROOM),sourceRef=doc(db,'rooms',ROOM,'characters','source');
    const [room,source,caster]=await Promise.all([tx.get(roomRef),tx.get(sourceRef),tx.get(doc(db,'rooms',ROOM,'tokens','caster'))]);
    const before=source.data(),next=mutateActorDocument(before,{actorId:'source',mutate:remote=>applyConfirmedSpellCast(remote,value.spell,{...value.selection,outcomeRequest:value.request})});
    await prepareMaximumHpDamageCastingGuard(tx,{db,doc,roomCode:ROOM,before,after:next,sourceActorId:'source',token:{...caster.data(),id:'caster'},room:room.data()});
    tx.update(sourceRef,{combat:next.combat,magic:next.magic,revision:before.revision+1});
  });
  await updateDoc(doc(client(),'rooms',ROOM),{worldTime:null});await assert.rejects(cast(),/campaign time/);assert.equal((await read(['characters','source'])).magic.slotUsage,undefined);
  await updateDoc(doc(client(),'rooms',ROOM),{worldTime:106});await cast();const source=await read(['characters','source']);assert.equal(source.magic.slotUsage.normal[6],1);assert.equal(source.combat.spellOutcomes.length,1);assert.equal(source.id,undefined);
  assert.equal(source.combat.spellOutcomes[0].maximumHpDamage.startedAtWorldTime,106);assert.equal(source.combat.spellOutcomes[0].maximumHpDamage.expiresAtWorldTime,3706);
  assert.equal(source.combat.legacySavedAt.toMillis(),123000);
  await assert.rejects(cast());assert.equal((await read(['characters','source'])).magic.slotUsage.normal[6],1);
});

const changeMaximum=(options={})=>changeSpellMaximumHp({db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:DM,ownerKey:'characters:victim',...options});

test('idle expiration uses fresh room time and repairs known character aliases without healing',async()=>{
  await seed();await apply();const db=client();
  await setDoc(doc(db,'rooms',ROOM,'tokens','alias'),{id:'alias',linkedCharacterId:'victim',visibility:'shared',currentHp:30,maxHp:100});
  await setDoc(doc(db,'rooms',ROOM,'tokens','unrelated'),{id:'unrelated',linkedCharacterId:'other',visibility:'shared',currentHp:30,maxHp:100});
  await changeMaximum({aliasTokenIds:['target','alias','unrelated']});assert.equal((await read(['tokens','alias'])).maxHp,44);assert.equal((await read(['tokens','alias'])).currentHp,1);
  await updateDoc(doc(db,'rooms',ROOM),{worldTime:3700});await changeMaximum({aliasTokenIds:['target','alias','unrelated']});
  const target=await read(['characters','victim']);assert.equal(target.combat.maxHp,100);assert.equal(target.combat.currentHp,1);assert.equal(target.combat.spellMaximumHp.entries.length,0);assert.equal(target.combat.spellMaximumHp.history[0].reason,'expired');
  assert.equal((await read(['tokens','alias'])).maxHp,100);assert.equal((await read(['tokens','target'])).hp.maximum,100);assert.equal((await read(['tokens','unrelated'])).currentHp,30);
});

test('confirmed disease removal ends the exact effect once and preserves lost HP',async()=>{
  await seed();await apply();const before=await read(['characters','victim']),entry=before.combat.spellMaximumHp.entries[0];
  await assert.rejects(changeMaximum({action:'end',expectedEntry:{...entry,amount:57},reason:'disease-removal'}),/effect changed/);assert.deepEqual(await read(['characters','victim']),before);
  await changeMaximum({action:'end',expectedEntry:entry,reason:'disease-removal',aliasTokenIds:['target']});const target=await read(['characters','victim']);
  assert.equal(target.combat.maxHp,100);assert.equal(target.combat.currentHp,1);assert.equal(target.combat.spellMaximumHp.history[0].reason,'disease-removal');
  assert.equal((await changeMaximum({action:'end',expectedEntry:entry,reason:'disease-removal'})).alreadyEnded,true);
  await assert.rejects(changeMaximum({db:client(PLAYER),userUid:PLAYER,action:'end',expectedEntry:entry,reason:'manual'}),/current room DM/);
});

test('two DMs ending the same reduction retain one recovery record',async()=>{
  await seed();await apply();const entry=(await read(['characters','victim'])).combat.spellMaximumHp.entries[0];
  const results=await Promise.all([changeMaximum({action:'end',expectedEntry:entry,reason:'maximum-hp-restoration'}),changeMaximum({action:'end',expectedEntry:entry,reason:'maximum-hp-restoration'})]);
  assert.equal(results.filter(row=>row.alreadyEnded).length,1);assert.equal((await read(['characters','victim'])).combat.spellMaximumHp.history.length,1);
});

test('idle monster-token expiration leaves other copies and library HP unchanged',async()=>{
  await seed({monster:true});await apply();await updateDoc(doc(client(),'rooms',ROOM),{worldTime:3700});
  await changeMaximum({ownerKey:'tokens:target'});
  const token=await read(['tokens','target']);assert.equal(token.maxHp,100);assert.equal(token.currentHp,1);assert.equal(token.spellMaximumHp.entries.length,0);assert.equal((await read(['tokens','other-ogre'])).currentHp,100);assert.equal((await read(['monsters','ogre'])).maxHp,500);
});

test('a relinked physical pool or missing campaign clock needs review and preserves the ledger',async()=>{
  await seed({monster:true});await apply();const db=client();await updateDoc(doc(db,'rooms',ROOM,'tokens','target'),{linkedMonsterId:'other'});
  const before=await read(['tokens','target']);await assert.rejects(changeMaximum({ownerKey:'tokens:target'}),/relinked/);assert.deepEqual(await read(['tokens','target']),before);
  await seed();await apply();await updateDoc(doc(db,'rooms',ROOM),{worldTime:null});const actor=await read(['characters','victim']);await assert.rejects(changeMaximum(),/campaign time/);assert.deepEqual(await read(['characters','victim']),actor);
});

test('damage and recovery preserve unrelated saved timestamps, references, bytes and geographic points',async()=>{
  await seed();await environment.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();await updateDoc(doc(db,'rooms',ROOM,'characters','victim'),{'combat.legacy':{
      savedAt:Timestamp.fromMillis(123000),reference:doc(db,'rooms',ROOM,'characters','source'),
      bytes:Bytes.fromUint8Array(new Uint8Array([1,2,255])),point:new GeoPoint(10,20)
    }});
  });
  const check=actor=>{
    assert.equal(actor.combat.legacy.savedAt.toMillis(),123000);assert.equal(actor.combat.legacy.reference.path,'rooms/'+ROOM+'/characters/source');
    assert.deepEqual([...actor.combat.legacy.bytes.toUint8Array()],[1,2,255]);assert.equal(actor.combat.legacy.point.latitude,10);assert.equal(actor.combat.legacy.point.longitude,20);
  };
  await apply();const target=await read(['characters','victim']);check(target);
  await changeMaximum({action:'end',expectedEntry:target.combat.spellMaximumHp.entries[0],reason:'disease-removal'});check(await read(['characters','victim']));
});


test('Harm commits known character aliases with the HP result before any later client refresh',async()=>{await seed({temporaryHp:80});await environment.withSecurityRulesDisabled(async c=>{const db=c.firestore(),target=(await getDoc(doc(db,'rooms',ROOM,'tokens','target'))).data();await setDoc(doc(db,'rooms',ROOM,'tokens','alias'),{...target,id:'alias'});});const result=await apply({decisions:{target:{outcome:'failed-save',diseaseImmunity:'susceptible',recoveryAliasTokenIds:['alias']}}});const alias=await read(['tokens','alias']);assert.equal(alias.currentHp,30);assert.equal(alias.maxHp,44);assert.equal(alias.hp.maximum,44);assert.equal(alias.temporaryHp,24);assert.equal(result.alreadyApplied,false);assert.equal((await apply()).alreadyApplied,true);});
for(const patch of [{linkedCharacterId:'different'},{linkedMonsterId:'different'},{spellForm:{id:'form'}},{sourceType:'object',linkedObjectId:'object'}])test('Harm preserves a changed alias body '+JSON.stringify(patch),async()=>{await seed();await environment.withSecurityRulesDisabled(async c=>{const db=c.firestore(),target=(await getDoc(doc(db,'rooms',ROOM,'tokens','target'))).data();await setDoc(doc(db,'rooms',ROOM,'tokens','alias'),{...target,id:'alias',...patch});});const before=await read(['tokens','alias']);await apply({decisions:{target:{outcome:'failed-save',diseaseImmunity:'susceptible',recoveryAliasTokenIds:['alias']}}});assert.deepEqual(await read(['tokens','alias']),before);});
