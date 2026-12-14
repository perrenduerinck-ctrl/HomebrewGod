import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {readCharacterMaximumHp} from './spellMaximumHpCharacter.js';
import {readSpellMaximumHp,validSpellMaximumHpEntry,expireSpellMaximumHp,endSpellMaximumHp} from './spellMaximumHp.js';
import {maximumHpTokenContext,readMaximumHpToken,writeMaximumHpToken} from './spellMaximumHpToken.js';
import {readMaximumHpSpellNames} from './spellMaximumHpDisplay.js';

const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&value===value.trim()&&!/[\u0000-\u001f/]/.test(value);
const identity=entry=>JSON.stringify(Object.fromEntries(Object.entries(entry).sort(([a],[b])=>a.localeCompare(b))));

export async function changeSpellMaximumHp({db,doc,runTransaction,serverTimestamp,roomCode,userUid,ownerKey,action='expire',expectedEntry,reason='manual',aliasTokenIds=[],getCurrentScope=()=>({roomCode,userUid})}={}){
  const key=typeof ownerKey==='string'?ownerKey:'',split=key.indexOf(':'),kind=key.slice(0,split),targetId=key.slice(split+1);
  if(!['characters','tokens'].includes(kind)||!id(targetId)||!['expire','end'].includes(action)||
    !Array.isArray(aliasTokenIds)||aliasTokenIds.length>64||aliasTokenIds.some(value=>!id(value))||new Set(aliasTokenIds).size!==aliasTokenIds.length||
    action==='end'&&!validSpellMaximumHpEntry(expectedEntry))throw Error('Review the exact maximum-HP pool and effect before changing it.');
  const assertScope=()=>{const current=getCurrentScope();if(current.roomCode!==roomCode||current.userUid!==userUid)throw Error('The room or account changed.');};
  let result;
  await runActorTransaction({db,doc,runTransaction,roomCode,userUid,getCurrentScope},async(transaction,capture)=>{
    assertScope();const roomRef=doc(db,'rooms',roomCode),targetRef=doc(db,'rooms',roomCode,kind,targetId);
    const [room,snapshot]=await Promise.all([transaction.get(roomRef),transaction.get(targetRef)]);
    if(!room.exists()||room.data().dmUid!==userUid)throw Error('Only the current room DM can change maximum-HP spell effects.');
    if(!snapshot.exists())throw Error('The maximum-HP target no longer exists.');
    const value=cloneFirestoreData(snapshot.data()),worldTime=room.data().worldTime;
    if(value.visibility==='dm'||value.spellForm||kind==='characters'&&value.combat?.activeSpellForm)throw Error('Review this private or transformed HP pool with the DM.');
    if(kind==='characters')capture(snapshot,{sourceKind:'characters',sourceActorId:targetId});
    const context=kind==='characters'?{ownerKey,worldTime}:maximumHpTokenContext(value,{tokenId:targetId,worldTime});
    const state=kind==='characters'?value.combat:readMaximumHpToken(value,context);
    const names=readMaximumHpSpellNames(kind==='characters'?state:value);
    const current=kind==='characters'?readCharacterMaximumHp(value,{characterId:targetId}):readSpellMaximumHp(state,context);
    if(current.needsReview)throw Error(current.reason);
    if(state?.spellMaximumHp===undefined){result={changed:false,alreadyEnded:true};return;}
    if(kind==='tokens'&&context.bodyKey!=='unlinked'){
      const monster=await transaction.get(doc(db,'rooms',roomCode,'monsters',context.bodyKey.slice(9)));
      if(!monster.exists()||monster.data().visibility==='dm'||monster.data().spellcasting?.activeSpellForm)throw Error('Review the creature occupying this physical HP pool.');
    }
    if(action==='end'){
      const retained=[...state.spellMaximumHp.entries,...state.spellMaximumHp.history.map(row=>row.entry)],entry=retained.find(row=>row.id===expectedEntry.id);
      if(!entry||identity(entry)!==identity(expectedEntry))throw Error('This maximum-HP effect changed. Review its current spell and amount before ending it.');
    }
    const aliases=[];
    if(kind==='characters')for(const tokenId of aliasTokenIds){
      const ref=doc(db,'rooms',roomCode,'tokens',tokenId),token=await transaction.get(ref);
      if(token.exists()&&token.data().visibility!=='dm'&&token.data().linkedCharacterId===targetId&&!token.data().spellForm&&!token.data().linkedMonsterId&&!token.data().linkedMonster?.id&&token.data().type!=='object'&&token.data().sourceType!=='object'&&!token.data().linkedObjectId&&(token.data().id===undefined||token.data().id===tokenId)&&token.data().collection!=='dmTokens')aliases.push({ref,value:token.data()});
    }
    const changed=action==='end'?endSpellMaximumHp(state,{effectId:expectedEntry.id,castId:expectedEntry.castId,reason},context):expireSpellMaximumHp(state,context);
    const mirrorChanged=kind==='characters'&&(value.maxHp!==state.maxHp||value.currentHp!==state.currentHp)||kind==='tokens'&&(value.maxHp!==state.maxHp||value.currentHp!==state.currentHp||value.hp?.maximum!==state.maxHp||value.hp?.current!==state.currentHp);
    const changedAliases=aliases.filter(row=>row.value.currentHp!==state.currentHp||row.value.maxHp!==state.maxHp||row.value.hp?.current!==state.currentHp||row.value.hp?.maximum!==state.maxHp);
    assertScope();
    if(changed.changed||mirrorChanged){
      if(kind==='characters')transaction.update(targetRef,{combat:state,currentHp:state.currentHp,maxHp:state.maxHp,revision:(Number(value.revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
      else{writeMaximumHpToken(value,state);transaction.update(targetRef,{currentHp:value.currentHp,maxHp:value.maxHp,hp:value.hp,spellMaximumHp:value.spellMaximumHp,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});}
    }
    for(const row of changedAliases)transaction.update(row.ref,{currentHp:state.currentHp,maxHp:state.maxHp,hp:{...(row.value.hp||{}),current:state.currentHp,maximum:state.maxHp},updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
    result={...changed,changed:changed.changed||mirrorChanged||changedAliases.length>0,ownerKey,aliasCount:changedAliases.length,
      ...(action==='end'?{spellName:names[expectedEntry.id]?.name||'Spell',reason}:{}),currentHp:state.currentHp,maximum:state.maxHp};
  });
  return result;
}
