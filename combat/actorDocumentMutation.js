import {reconcileChargedProjectiles} from '../spells/chargedProjectiles.js';
import {reconcileHeldWeaponEnchantments} from '../spells/heldWeaponEnchantments.js';
import {cloneFirestoreData,retainFirestoreData} from '../shared/firestoreData.js';
// Document IDs are supplied by the transaction. Saved actor payloads need not
// duplicate that ID, but casting guards still need it while preparing changes.
export function mutateActorDocument(before,{actorId,mutate,context}={}){
  if(typeof actorId!=='string'||!actorId||actorId.length>180||actorId!==actorId.trim()||/[\u0000-\u001f/]/.test(actorId)||
    before?.id!==undefined&&before.id!==actorId||typeof mutate!=='function')throw Error('Review the linked creature’s current document identity.');
  const next=mutate({...cloneFirestoreData(before),id:actorId},context);
  if(!next||typeof next!=='object'||Array.isArray(next)||next.id!==undefined&&next.id!==actorId)throw Error('This change returned a different creature identity.');
  reconcileHeldWeaponEnchantments(before,next,{worldTime:context?.room?.worldTime,characterId:actorId});
  reconcileChargedProjectiles(before,next,{worldTime:context?.room?.worldTime,characterId:actorId});
  if(!Object.hasOwn(before,'id'))delete next.id;
  return retainFirestoreData(before,next);
}
