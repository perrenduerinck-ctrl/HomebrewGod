import {restoreOpaqueCharacterValues} from '../characterSheet/persistence.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {endChargedProjectilesOnCopy} from '../spells/chargedProjectiles.js';
import {endHeldWeaponEnchantmentsOnCopy} from '../spells/heldWeaponEnchantments.js';

// Copy only the draft's declared fields. Saved SDK metadata comes from the
// exact source character; source IDs and omitted gameplay state are not added.
export async function prepareCharacterDraftCopy({db,doc,getDoc,roomCode,userUid,sourceCharacterId,character,getCurrentScope}={}){
 const valid=value=>typeof value==='string'&&value.length>0&&value.length<=180&&value===value.trim()&&!/[\u0000-\u001f/]/.test(value);
 if(![roomCode,userUid,sourceCharacterId].every(valid))throw Error('Identify the saved source before copying this character.');
 const assertScope=()=>{const current=getCurrentScope();if(current.roomCode!==roomCode||current.userUid!==userUid)throw Error('The room or account changed before copying the character.');};
 assertScope();const snapshot=await getDoc(doc(db,'rooms',roomCode,'characters',sourceCharacterId));assertScope();
 if(!snapshot.exists())throw Error('The saved source no longer exists. Reload the character before copying this draft.');
 const source=snapshot.data();if(source.roomCode!==roomCode||source.id!==undefined&&source.id!==sourceCharacterId)throw Error('The saved source identity changed. Reload before copying this draft.');
 const copy=cloneFirestoreData(restoreOpaqueCharacterValues(source,character));endChargedProjectilesOnCopy(copy);endHeldWeaponEnchantmentsOnCopy(copy);return copy;
}
