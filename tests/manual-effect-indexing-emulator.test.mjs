import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,deleteDoc,runTransaction,serverTimestamp,Timestamp} from 'firebase/firestore';
import {createEffectPersistence} from '../effects/effectPersistence.js';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {calculateEffectModifiers} from '../effects/effectModifiers.js';
import {getCombatActionBlockReason} from '../effects/combatRules.js';
import {getHealingBlockState} from '../effects/healingRules.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {recordAttackRoll} from '../combat/attackRollPersistence.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';

const ROOM='MANUAL-EFFECTS',DM='manual-dm',PLAYER='manual-player';
let environment;
const client=(uid=DM)=>environment.authenticatedContext(uid).firestore();
const read=async(kind,id)=>(await getDoc(doc(client(),'rooms',ROOM,kind,id))).data();
before(async()=>{
 assert(process.env.FIRESTORE_EMULATOR_HOST);
 environment=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});
});
after(async()=>environment?.cleanup());
beforeEach(async()=>{
 await environment.clearFirestore();
 await environment.withSecurityRulesDisabled(async context=>{
  const db=context.firestore();
  for(const [path,value] of [
   [[],{roomCode:ROOM,dmUid:DM,worldTime:100}],
   [['players',PLAYER],{uid:PLAYER,role:'player'}],
   [['characters','caster'],{id:'caster',roomCode:ROOM,ownerUid:DM,revision:1,combat:{currentHp:20,maxHp:20}}],
   [['characters','hero'],{id:'hero',roomCode:ROOM,ownerUid:PLAYER,revision:1,armorClass:14,combat:{currentHp:20,maxHp:20,concentration:{spellId:'existing-spell',startedAtMillis:7},savedAt:Timestamp.fromMillis(123000),savedReference:doc(db,'rooms',ROOM,'characters','hero')}}],
   [['characters','other'],{id:'other',roomCode:ROOM,ownerUid:PLAYER,revision:1,combat:{currentHp:20,maxHp:20}}],
   [['monsters','ogre'],{id:'ogre',roomCode:ROOM,ownerUid:DM,revision:1,armorClass:14,spellcasting:{legacySavedAt:Timestamp.fromMillis(456000),legacyReference:doc(db,'rooms',ROOM,'monsters','ogre')}}],
   ...[
    ['caster',{linkedCharacterId:'caster'}],['hero',{linkedCharacterId:'hero',ownerUid:PLAYER}],['hero-alias',{linkedCharacterId:'hero',ownerUid:PLAYER}],
    ['ogre-first',{linkedMonsterId:'ogre'}],['ogre-second',{linkedMonsterId:'ogre'}]
   ].map(([id,link])=>[['tokens',id],{...link,visibility:'shared',x:50,y:50,currentHp:20,maxHp:20}])
  ])await setDoc(doc(db,'rooms',ROOM,...path),value);
 });
});
const armor=(extra={})=>({id:'manual-armor',roomCode:ROOM,definitionId:'custom-armor',type:'buff',name:'DM armor bonus',sourceId:'caster',targetTokenId:'hero',duration:{mode:'until-removed'},modifiers:[{kind:'ac',mode:'bonus',value:3}],...extra});
function persistence(uid=DM){
 const db=client(uid);
 return createEffectPersistence({db,doc,setDoc,deleteDoc,runTransaction,serverTimestamp,getRoomId:()=>ROOM,getUserId:()=>uid,getIsDm:()=>true,
  prepareTargetMutation:(tx,record,remove,captureActorRevision)=>prepareConditionMutation(tx,{db,doc,roomCode:ROOM,userUid:uid,record,remove,captureActorRevision,serverTimestamp})});
}
async function effectContext(tokenId){
 const db=client(),token=await read('tokens',tokenId);
 return runTransaction(db,tx=>readCombatEffectContext(tx,{db,doc,roomCode:ROOM,token:{...token,id:tokenId},context:{worldTime:100}}));
}
async function fireBolt(){
 const db=client(),casterToken={...await read('tokens','caster'),id:'caster'},target={...await read('tokens','hero'),id:'hero'};
 const request=createSpellOutcomeRequest({id:'attack-'+crypto.randomUUID(),spell:getDefaultSpellById('fire-bolt'),slot:{level:0,spellAttackBonus:7},casterToken,tokens:[target],target:{affectedTokens:[target]},castingContext:{worldTime:100},random:()=>.5});
 assert(request);
 const actor=await read('characters','caster');
 await updateDoc(doc(db,'rooms',ROOM,'characters','caster'),{combat:{...actor.combat,spellOutcomes:[request]},revision:actor.revision+1});
 return request;
}
const attack=request=>recordAttackRoll({db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:DM,sourceKind:'characters',sourceActorId:'caster',requestId:request.id,unitId:'hero',options:{withinFiveFeet:false,attackerCanSeeTarget:true,targetCanSeeAttacker:true,nearbyThreat:false},random:()=>.35});
const apply=(request,outcome)=>applySpellOutcome({db:client(),doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:DM,sourceKind:'characters',sourceActorId:'caster',requestId:request.id,decisions:{hero:{outcome}},context:{worldTime:100}});

test('manual mechanical effects change a real recorded attack and ending them restores the ordinary defense',async()=>{
 const p=persistence(),saved=await p.save(armor()),first=await fireBolt(),rolled=await attack(first);
 assert.equal(rolled.roll.armorClass,17);assert.equal(rolled.roll.total,15);assert.equal(rolled.roll.outcome,'miss');
 await apply(first,'miss');assert.equal((await read('characters','hero')).combat.currentHp,20);
 await p.remove(saved);const second=await fireBolt(),normal=await attack(second);
 assert.equal(normal.roll.armorClass,14);assert.equal(normal.roll.outcome,'hit');await apply(second,'hit');
 assert.equal((await read('characters','hero')).combat.currentHp,14);assert.equal(await read('effects',saved.id),undefined);
});

test('manual mechanical effects follow character aliases using authoritative typed provenance',async()=>{
 const saved=await persistence().save(armor()),context=await effectContext('hero-alias');
 assert.equal(calculateEffectModifiers({base:{ac:14},effects:context.effects}).ac,17);
 assert.equal(saved.timing.conditionBinding.targetActorKey,'characters:hero');
 assert.equal((await read('characters','hero')).combat.effectConditions[saved.id],'spell-buff');
 assert.equal((await read('tokens','hero')).id,undefined);assert.equal((await read('tokens','hero-alias')).effectConditions,undefined);
 const actor=await read('characters','hero');assert.equal(actor.combat.savedAt.toMillis(),123000);assert.equal(actor.combat.savedReference.path,'rooms/'+ROOM+'/characters/hero');
});

test('manual mechanical effects stay on their actual monster and removal retains the original owner after relinking',async()=>{
 const p=persistence(),saved=await p.save(armor({targetTokenId:'ogre-first'}));
 const first=await effectContext('ogre-first'),second=await effectContext('ogre-second');
 assert.equal(calculateEffectModifiers({base:{ac:14},effects:first.effects}).ac,17);
 assert.equal(calculateEffectModifiers({base:{ac:14},effects:second.effects}).ac,14);
 assert.equal(saved.timing.conditionBinding.targetActorKey,'monsters:ogre');
 await updateDoc(doc(client(),'rooms',ROOM,'tokens','ogre-first'),{linkedMonsterId:'',linkedCharacterId:'other'});
 const other=await read('characters','other');await p.remove(saved);
 assert.deepEqual(await read('characters','other'),other);const ogre=await read('monsters','ogre');assert.deepEqual(ogre.spellcasting.effectConditions,{});
 assert.equal(ogre.spellcasting.legacySavedAt.toMillis(),456000);assert.equal(ogre.spellcasting.legacyReference.path,'rooms/'+ROOM+'/monsters/ogre');
});

test('manual mechanical effects with a condition-like ID do not apply that condition or end concentration',async()=>{
 await persistence().save(armor({definitionId:'incapacitated'}));const actor=await read('characters','hero'),token={...await read('tokens','hero'),id:'hero'},context=await effectContext('hero');
 assert.equal(calculateEffectModifiers({base:{ac:14},effects:context.effects}).ac,17);
 assert.equal(getCombatActionBlockReason({actor,token,effects:context.effects,resource:'action'}),'');
 assert.equal(actor.combat.concentration.spellId,'existing-spell');assert(!context.effects.some(row=>row.type==='condition'));
});

test('manual mechanical effects can remove a healing restriction without leaving stale current or legacy caches',async()=>{
 const p=persistence(),saved=await p.save(armor({type:'debuff',modifiers:[{kind:'healing-restriction',mode:'restricted'}]}));
 const actor=await read('characters','hero');assert.equal(getHealingBlockState(actor).blocked,true);
 await updateDoc(doc(client(),'rooms',ROOM,'characters','hero'),{spellcasting:{spellHealingBlocks:{[saved.id]:actor.combat.spellHealingBlocks[saved.id]},unrelated:8},revision:actor.revision+1});
 await p.save({...saved,modifiers:[{kind:'ac',mode:'bonus',value:3}]});const cleared=await read('characters','hero');
 assert.equal(getHealingBlockState(cleared).blocked,false);assert.equal(cleared.spellcasting.spellHealingBlocks[saved.id],undefined);assert.equal(cleared.spellcasting.unrelated,8);
});

test('manual mechanical effects reject changing a saved source or target and a relinked target leaves all data unchanged',async()=>{
 const p=persistence(),saved=await p.save(armor()),before=await read('characters','hero');
 await assert.rejects(p.save({...saved,targetTokenId:'hero-alias',timing:{...saved.timing,conditionBinding:undefined}}),/Create a new/);
 await assert.rejects(p.save({...saved,sourceId:'hero-alias',timing:{...saved.timing,conditionBinding:undefined}}),/Create a new/);
 await updateDoc(doc(client(),'rooms',ROOM,'tokens','hero'),{linkedCharacterId:'other'});
 await assert.rejects(p.save(saved),/relinked/);const unchanged=await read('characters','hero'),comparable=value=>({...value,combat:{...value.combat,savedReference:value.combat.savedReference.path}});assert.deepEqual(comparable(unchanged),comparable(before));assert.equal(unchanged.combat.savedAt.toMillis(),123000);
 assert.equal((await read('effects',saved.id)).targetTokenId,'hero');
});

test('manual mechanical effects cannot be saved through a forged DM flag by a player',async()=>{
 await assert.rejects(persistence(PLAYER).save(armor()),/Only the current room DM|permission.denied|PERMISSION_DENIED/i);
 assert.equal(await read('effects','manual-armor'),undefined);assert.equal((await read('characters','hero')).revision,1);
});

test('manual mechanical effects retain one binding across competing DM saves and expire in fresh combat reads',async()=>{
 const results=await Promise.all([persistence().save(armor({duration:{mode:'world-time',expiresAtWorldTime:110}})),persistence().save(armor({duration:{mode:'world-time',expiresAtWorldTime:110}}))]);
 assert(results.every(row=>row.timing.conditionBinding.targetActorKey==='characters:hero'));
 assert.deepEqual((await read('characters','hero')).combat.effectConditions,{'manual-armor':'spell-buff'});
 const db=client(),token={...await read('tokens','hero'),id:'hero'},ended=await runTransaction(db,tx=>readCombatEffectContext(tx,{db,doc,roomCode:ROOM,token,context:{worldTime:110}}));
 assert.equal(calculateEffectModifiers({base:{ac:14},effects:ended.effects}).ac,14);assert(ended.inactiveEffectIds.includes('manual-armor'));
});
