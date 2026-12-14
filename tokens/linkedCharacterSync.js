// Query results identify candidates only. Each write uses the current actor,
// room permissions and physical token link from the same transaction.
export async function synchronizeLinkedCharacterToken({db,doc,runTransaction,serverTimestamp,roomCode,userUid,characterId,tokenId,collectionName='tokens',getCurrentScope,buildPatch}={}){
 const validId=value=>typeof value==='string'&&value.length>0&&value.length<=180&&value===value.trim()&&!/[\u0000-\u001f/]/.test(value);
 if(![roomCode,userUid,characterId,tokenId].every(validId)||!['tokens','dmTokens'].includes(collectionName)||typeof buildPatch!=='function')throw Error('Review the linked character and token identities before synchronizing.');
 const assertScope=()=>{const current=getCurrentScope();if(current.roomCode!==roomCode||current.userUid!==userUid)throw Error('The room or account changed before linked-token synchronization.');};
 return runTransaction(db,async transaction=>{
  assertScope();const roomRef=doc(db,'rooms',roomCode),actorRef=doc(db,'rooms',roomCode,'characters',characterId),tokenRef=doc(db,'rooms',roomCode,collectionName,tokenId);
  const [roomSnapshot,actorSnapshot,tokenSnapshot]=await Promise.all([transaction.get(roomRef),transaction.get(actorRef),transaction.get(tokenRef)]);
  if(!roomSnapshot.exists()||!actorSnapshot.exists()||!tokenSnapshot.exists())return {updated:false};
  const room=roomSnapshot.data(),actor=actorSnapshot.data(),token=tokenSnapshot.data(),isDm=room.dmUid===userUid;
  if(actor.roomCode!==roomCode||actor.id!==undefined&&actor.id!==characterId||token.id!==undefined&&token.id!==tokenId||
   token.linkedCharacterId!==characterId||token.linkedMonsterId||token.linkedMonster?.id||token.spellForm||actor.combat?.activeSpellForm||
   token.type==='object'||token.sourceType==='object'||token.linkedObjectId||!isDm&&token.sourceType!=='character'||collectionName==='tokens'&&(token.visibility==='dm'||actor.visibility==='dm')||collectionName==='dmTokens'&&(!isDm||token.visibility!=='dm')||
   !isDm&&(actor.ownerUid!==userUid||token.ownerUid!==userUid||!Number.isSafeInteger(actor.revision)||actor.revision<=(Number(token.linkedCharacterRevision)||0)))return {updated:false};
  const patch=buildPatch({...actor,id:characterId},room);
  // Retain unrelated saved metadata in the two nested display mirrors.
  const map=value=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.getPrototypeOf(value)===Object.prototype?value:{};
  patch.hp={...map(token.hp),...patch.hp};patch.linkedCharacter={...map(token.linkedCharacter),...patch.linkedCharacter};
  assertScope();transaction.update(tokenRef,{...patch,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  return {updated:true,patch,token:{...token,id:tokenId},collectionName};
 });
}
