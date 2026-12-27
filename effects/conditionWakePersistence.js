import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../combat/actionEconomy.js';
import {conditionActorKey} from './conditionSourceRules.js';
import {readCombatEffectContext} from './combatEffects.js';
import {getCombatActionBlockReason} from './combatRules.js';
import {normalizeEffectInstance} from './effectModel.js';
import {captureConditionWakeReview,assertConditionWakeReview} from './conditionWake.js';
import {prepareConditionMutation} from './conditionPersistence.js';
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
export async function wakeSleepingCreature(deps){
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,effectId,wakerTokenId,commandId,review,note,confirmed=false,getCurrentScope=()=>({roomCode,userUid})}=deps;
 if(!id(effectId)||!id(wakerTokenId)||!id(commandId)||confirmed!==true||typeof note!=='string'||!note.trim()||note.length>600)throw Error('Choose who uses an action and confirm how they reach and wake this creature.');
 return runActorTransaction(deps,async(tx,capture)=>{
  const scope=()=>{const now=getCurrentScope();if(now.roomCode!==roomCode||now.userUid!==userUid)throw Error('The room or account changed.');};scope();
  const roomRef=doc(db,'rooms',roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw Error('Only the current room DM can record wake actions.');
  const room=roomSnap.data(),history=room.conditionWakeReceipts??[];if(!Array.isArray(history)||history.length>64||history.some(row=>row?.version!==1||!id(row.id)||!id(row.effectId)||!id(row.wakerTokenId)))throw Error('The wake-action history needs DM review.');
  const prior=history.find(row=>row.id===commandId);if(prior){if(prior.effectId!==effectId||prior.wakerTokenId!==wakerTokenId)throw Error('This command belongs to another wake action.');return {alreadyResolved:true,receipt:prior};}
  const effectRef=doc(db,'rooms',roomCode,'effects',effectId),effectSnap=await tx.get(effectRef);if(!effectSnap.exists())return {alreadyResolved:true};
  const record=normalizeEffectInstance({...effectSnap.data(),id:effectId}),current=captureConditionWakeReview(record,room);assertConditionWakeReview(review,current);
  const wakerRef=doc(db,'rooms',roomCode,'tokens',wakerTokenId),targetRef=doc(db,'rooms',roomCode,'tokens',record.targetTokenId),[wakerSnap,targetSnap]=await Promise.all([tx.get(wakerRef),tx.get(targetRef)]);
  if(!wakerSnap.exists()||!targetSnap.exists())throw Error('Choose two actual public creatures on this map.');
  const waker={...wakerSnap.data(),id:wakerTokenId},target={...targetSnap.data(),id:record.targetTokenId},key=conditionActorKey(waker),targetKey=conditionActorKey(target);
  if(waker.visibility==='dm'||target.visibility==='dm'||waker.spellForm||target.spellForm||!/^((characters|monsters):[^/]{1,180})$/.test(key)||targetKey!==record.spell.targetActorKey||wakerTokenId===record.targetTokenId||key.startsWith('characters:')&&key===targetKey||String(waker.sceneId||'')!==String(target.sceneId||'')||String(waker.floorId||'')!==String(target.floorId||''))throw Error('Choose another public creature on the same scene and floor, in its current body.');
  const split=key.indexOf(':'),kind=key.slice(0,split),actorId=key.slice(split+1),stateKey=kind==='characters'?'combat':'spellcasting',actorRef=doc(db,'rooms',roomCode,kind,actorId),actorSnap=await tx.get(actorRef);
  if(!actorSnap.exists()||actorSnap.data().visibility==='dm')throw Error('The waking creature requires private DM resolution.');capture(actorSnap,{sourceKind:kind,sourceActorId:actorId});
  const actor=cloneFirestoreData(actorSnap.data()),context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns},effectContext=await readCombatEffectContext(tx,{db,doc,roomCode,token:waker,context}),targetEffects=await readCombatEffectContext(tx,{db,doc,roomCode,token:target,context});
  if(!targetEffects.effects.some(effect=>effect.id===effectId))throw Error('The original sleep condition already ended or expired.');
  const blocked=getCombatActionBlockReason({actor,token:waker,effects:effectContext.effects,inactiveEffectIds:effectContext.inactiveEffectIds,resource:'action'});if(blocked)throw Error(blocked);
  let paid=null,turnRef=null;if(current.combatActive){if(current.currentCombatantId!==wakerTokenId)throw Error('Use the wake action on the waking creature’s own turn.');turnRef=doc(db,'rooms',roomCode,'combatTurns',wakerTokenId);const snap=await tx.get(turnRef),economy=hydrateActorSpellTurnState(synchronizeActionEconomy(snap.exists()?snap.data():{},room.initiativeState,wakerTokenId),actor[stateKey]?.spellTurnState);paid=applyActionEconomyCommand(economy,{type:'condition-wake',resource:'action',actorUid:userUid});}
  const prepared=await prepareConditionMutation(tx,{db,doc,roomCode,userUid,record,remove:true,serverTimestamp,captureActorRevision:capture}),payer=key===targetKey?(prepared.character||prepared.monster||actor):actor,state=(payer[stateKey]||={});
  if(paid)state.spellTurnState=toActorSpellTurnState(paid);const receipt={version:1,id:commandId,effectId,castId:record.spell.castId,spellId:record.spell.id,targetTokenId:target.id,targetName:String(target.name||target.id).slice(0,200),targetActorKey:targetKey,wakerTokenId,wakerName:String(waker.name||waker.id).slice(0,200),wakerActorKey:key,actionSpent:paid?true:'dm-reviewed',turnKey:paid?.turnKey||null,note:note.trim(),byUid:userUid,atMillis:Date.now()};state.conditionWakeHistory=[...(Array.isArray(state.conditionWakeHistory)?state.conditionWakeHistory:[]),receipt].slice(-64);
  scope();tx.delete(effectRef);prepared.write();tx.update(actorRef,{[stateKey]:state,revision:(Number(actorSnap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});if(paid)tx.set(turnRef,toCombatTurnDocument(paid));tx.update(roomRef,{conditionWakeReceipts:[...history,receipt].slice(-64),updatedAt:serverTimestamp()});return {alreadyResolved:false,receipt};
 });
}
