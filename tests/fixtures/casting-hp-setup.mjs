import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,getDoc,updateDoc} from 'firebase/firestore';
import {grantSpellMaximumHp} from '../../spells/spellMaximumHp.js';
import {reactionSdkValues} from './spell-reaction-sdk-values.mjs';
// Test setup only: seed an expired adjustment while the actual DM browser is
// disconnected. Casting and subsequent repair still use real client permissions.
export async function seedOfflineCastingHp({projectId,roomCode,actorId,tokenId,aliasId}){
 if(!process.env.FIRESTORE_EMULATOR_HOST)throw Error('Casting fixtures require the local test database.');
 const env=await initializeTestEnvironment({projectId,firestore:{rules:await readFile(new URL('../../firestore.rules',import.meta.url),'utf8')}});
 let result;try{await env.withSecurityRulesDisabled(async context=>{
  const db=context.firestore(),ref=doc(db,'rooms',roomCode,'characters',actorId),actor=(await getDoc(ref)).data(),room=(await getDoc(doc(db,'rooms',roomCode))).data(),base=actor.combat.maxHp;
  if(!Number.isSafeInteger(base)||base<1)throw Error('Use a real saved caster with calculated HP.');
  Object.assign(actor.combat,reactionSdkValues(db,roomCode));
  grantSpellMaximumHp(actor.combat,{id:'casting-bonus',castId:'older-grant',spellId:'adjustment',sourceActorKey:'characters:'+actorId,kind:'increase',amount:20,startsAtWorldTime:100,expiresAtWorldTime:200,removalTags:[]},{ownerKey:'characters:'+actorId,worldTime:100});
  actor.combat.currentHp=base+15;actor.combat.temporaryHp=7;actor.currentHp=base+15;actor.maxHp=base+20;
  await updateDoc(ref,{combat:actor.combat,currentHp:actor.currentHp,maxHp:actor.maxHp,revision:actor.revision+1});
  for(const id of [tokenId,aliasId])await updateDoc(doc(db,'rooms',roomCode,'tokens',id),{currentHp:base+15,maxHp:base+20,hp:{current:base+15,maximum:base+20,...reactionSdkValues(db,roomCode)},...(id===aliasId?{ownerUid:room.dmUid}:{}),linkedCharacterRevision:actor.revision});
  await updateDoc(doc(db,'rooms',roomCode),{worldTime:200});result={base,adjusted:base+20,currentHp:base+15};
 });return result;}finally{await env.cleanup();}
}
