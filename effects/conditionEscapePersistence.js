import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../combat/actionEconomy.js';
import {getCombatActionBlockReason} from './combatRules.js';
import {readCombatEffectContext} from './combatEffects.js';
import {conditionActorKey} from './conditionSourceRules.js';
import {normalizeEffectInstance} from './effectModel.js';
import {prepareConditionMutation} from './conditionPersistence.js';
import {captureConditionEscapeReview,assertConditionEscapeReview} from './conditionEscape.js';
const validId=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');

// A DM records the real ability-check total, including situational modifiers.
// The action and both successful/failed attempts are committed with that result.
export async function resolveConditionEscape(deps){
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,effectId,targetActorKey,attemptId,review,total,confirmed=false,getCurrentScope=()=>({roomCode,userUid})}=deps;
 if(!validId(effectId)||!validId(attemptId)||!/^(characters|monsters):[^/]{1,180}$/.test(targetActorKey||'')||!Number.isInteger(total)||Math.abs(total)>100||confirmed!==true)throw Error('Confirm the actual escape ability-check total and the action used.');
 const split=targetActorKey.indexOf(':'),kind=targetActorKey.slice(0,split),id=targetActorKey.slice(split+1),stateKey=kind==='characters'?'combat':'spellcasting';
 return runActorTransaction({...deps,sourceKind:kind,sourceActorId:id},async(tx,capture)=>{
  const scope=()=>{const now=getCurrentScope();if(now.roomCode!==roomCode||now.userUid!==userUid)throw Error('The room or account changed.');};scope();
  const roomRef=doc(db,'rooms',roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw Error('Only the current room DM can resolve escape checks.');
  const room=roomSnap.data(),history=room.conditionEscapeReceipts??[];
  if(!Array.isArray(history)||history.length>64||history.some(row=>!validId(row?.id)||!validId(row.effectId)||typeof row.passed!=='boolean'))throw Error('The saved escape-check history needs DM review.');
  const previous=history.find(row=>row.id===attemptId);if(previous){if(previous.effectId!==effectId||previous.targetActorKey!==targetActorKey)throw Error('This escape attempt belongs to another condition.');return {alreadyResolved:true,passed:previous.passed,receipt:previous};}
  const actorRef=doc(db,'rooms',roomCode,kind,id),effectRef=doc(db,'rooms',roomCode,'effects',effectId),[actorSnap,effectSnap]=await Promise.all([tx.get(actorRef),tx.get(effectRef)]);
  if(!actorSnap.exists()||actorSnap.data().visibility==='dm')throw Error('Choose the actual public affected creature.');capture(actorSnap);
  const record=effectSnap.exists()?normalizeEffectInstance({...effectSnap.data(),id:effectId}):null,current=captureConditionEscapeReview(record,room);assertConditionEscapeReview(review,current);if(current.targetActorKey!==targetActorKey)throw Error('This condition affects another creature.');
  const tokenRef=doc(db,'rooms',roomCode,'tokens',record.targetTokenId),tokenSnap=await tx.get(tokenRef);if(!tokenSnap.exists()||tokenSnap.data().visibility==='dm'||conditionActorKey(tokenSnap.data())!==targetActorKey||tokenSnap.data().spellForm)throw Error('The affected creature changed body or token. Resolve the actual escape with the DM.');
  const token={...tokenSnap.data(),id:record.targetTokenId},actor=cloneFirestoreData(actorSnap.data()),context={worldTime:Number(room.worldTime)||0,initiative:room.initiativeState||{},spellTurns:room.spellTurns},effectContext=await readCombatEffectContext(tx,{db,doc,roomCode,token,context}),effects=effectContext.effects;
  if(!effects.some(row=>row.id===effectId))throw Error('The restraint expired or concentration ended before this check.');
  const blocked=getCombatActionBlockReason({actor,token,effects,inactiveEffectIds:effectContext.inactiveEffectIds,resource:'action'});if(blocked)throw Error(blocked);
  let paid=null,turnRef=null;
  if(current.combatActive){
   if(current.currentCombatantId!==token.id)throw Error('Wait for the affected creature’s turn to use its escape action.');
   turnRef=doc(db,'rooms',roomCode,'combatTurns',token.id);const snap=await tx.get(turnRef),economy=hydrateActorSpellTurnState(synchronizeActionEconomy(snap.exists()?snap.data():{},room.initiativeState,token.id),actor[stateKey]?.spellTurnState);
   paid=applyActionEconomyCommand(economy,{type:'condition-escape',resource:'action',actorUid:userUid});
  }
  const passed=total>=current.dc,prepared=passed?await prepareConditionMutation(tx,{db,doc,roomCode,userUid,record,remove:true,serverTimestamp,captureActorRevision:capture}):null,nextActor=prepared?.character||prepared?.monster||actor,state=(nextActor[stateKey]||={});
  const receipt={version:1,id:attemptId,effectId,targetActorKey,targetTokenId:token.id,targetName:String(token.name||actor.identity?.name||actor.name||token.id).slice(0,200),conditionName:record.name,spellId:record.spell.id,castId:current.castId,ability:current.ability,dc:current.dc,total,passed,mode:'external',actionSpent:paid?true:'dm-reviewed',turnKey:paid?.turnKey||null,review:current,resolvedByUid:userUid,createdAtMillis:Date.now()};
  const actorHistory=state.conditionEscapeHistory??[];if(!Array.isArray(actorHistory))throw Error('The creature escape history needs DM review.');state.conditionEscapeHistory=[...actorHistory,receipt].slice(-64);if(paid)state.spellTurnState=toActorSpellTurnState(paid);
  scope();if(passed){tx.delete(effectRef);prepared.write();}
  tx.update(actorRef,{[stateKey]:state,revision:(Number(actorSnap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  if(paid)tx.set(turnRef,toCombatTurnDocument(paid));
  tx.update(roomRef,{conditionEscapeReceipts:[...history,receipt].slice(-64),updatedAt:serverTimestamp()});
  return {alreadyResolved:false,passed,receipt};
 });
}
