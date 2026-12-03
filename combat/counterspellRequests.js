import {castInterruptionRows,validCastInterruption,activeCastFrame} from './castInterruptions.js';
import {counterspellChoices,validCounterspellChoice,compactCounterspellChoices} from './counterspellChoices.js';
import {getCounterspellOptions} from './counterspellOptions.js';
import {readCombatEffects} from '../effects/combatEffects.js';
import {synchronizeReactionEconomy,hydrateActorSpellTurnState} from './actionEconomy.js';
const identifier=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const checkScope=d=>{const current=d.getCurrentScope?.()||d;if(current.roomCode!==d.roomCode||current.userUid!==d.userUid)throw new Error('The room or account changed.');};
export async function submitCounterspellChoice(d){
 d={...d};
 const choiceId=d.choiceId||globalThis.crypto.randomUUID(),decision=d.decision||'counterspell';
 if(!identifier(choiceId)||!identifier(d.reactorActorId)||!identifier(d.reactorTokenId)||!['pass','counterspell'].includes(decision))throw new Error('Choose a valid Counterspell response.');
 return d.runTransaction(d.db,async tx=>{
  checkScope(d);const roomSnap=await tx.get(d.doc(d.db,'rooms',d.roomCode)),room=roomSnap.data();
  const stack=castInterruptionRows(room).find(row=>row.id===d.stackId);
  if(!roomSnap.exists()||!validCastInterruption(stack)||stack.status!=='open')throw new Error('This spell is no longer waiting for a reaction.');
  const frame=activeCastFrame(stack);if(frame.id!==d.frameId)throw new Error('The current interrupted spell changed. Choose its current reaction.');
  const participant=frame.participants?.find(p=>p.kind==='characters'&&p.id===d.reactorActorId&&p.tokenId===d.reactorTokenId);
  if(!participant||participant.ownerUid!==d.userUid)throw new Error('This creature is not an owned participant in this reaction.');
  const actorRef=d.doc(d.db,'rooms',d.roomCode,'characters',d.reactorActorId),actorSnap=await tx.get(actorRef),tokenSnap=await tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',d.reactorTokenId));
  const actor=actorSnap.data(),token={...tokenSnap.data(),id:d.reactorTokenId};
  if(!actorSnap.exists()||!tokenSnap.exists()||actor.ownerUid!==d.userUid||token.ownerUid!==d.userUid||token.visibility==='dm'||token.linkedCharacterId!==d.reactorActorId||String(token.sceneId||'')!==stack.context.sceneId||String(token.floorId||'')!==stack.context.floorId)throw new Error('The character ownership, token or floor changed.');
  const optionKey=decision==='pass'?'':d.optionKey;
  const choice={schemaVersion:1,id:choiceId,status:'pending',decision,stackId:stack.id,frameId:frame.id,sourceKind:stack.sourceKind,sourceActorId:stack.sourceActorId,requestId:stack.requestId,reactorActorId:d.reactorActorId,reactorTokenId:d.reactorTokenId,requesterUid:d.userUid,optionKey,createdAtMillis:Date.now()};
  if(!validCounterspellChoice(choice))throw new Error('Choose a valid spell resource or pass this reaction.');
  const existing=counterspellChoices(actor),prior=existing.find(row=>row.id===choiceId);
  if(prior){if(!validCounterspellChoice(prior)||['stackId','frameId','decision','reactorActorId','reactorTokenId','requesterUid','optionKey'].some(key=>prior[key]!==choice[key]))throw new Error('This response belongs to a different reaction.');return {alreadySubmitted:true,choice:prior};}
  if(existing.some(row=>validCounterspellChoice(row)&&row.stackId===stack.id&&row.frameId===frame.id&&row.status==='pending'))throw new Error('Withdraw the pending response before choosing another reaction.');
  if(decision==='counterspell'){
   const initiative=room.initiativeState||{},economySnap=await tx.get(d.doc(d.db,'rooms',d.roomCode,'combatTurns',token.id));
   const turnKey=[initiative.roundNumber,initiative.turnCounter,initiative.currentCombatantId].join(':');
   const economy=hydrateActorSpellTurnState(synchronizeReactionEconomy(economySnap.exists()?economySnap.data():{},initiative,token.id),actor.combat?.spellTurnState,turnKey);
   if(!economy.combatActive||!economy.reactionAvailable)throw new Error('This creature has no available tracked reaction.');
   const effects=await readCombatEffects(tx,{db:d.db,doc:d.doc,roomCode:d.roomCode,token,context:{initiative,spellTurns:room.spellTurns,worldTime:Number(room.worldTime)||0}});
   if(!getCounterspellOptions({actor,kind:'characters',token,effects}).some(option=>option.key===optionKey))throw new Error('That Counterspell or selected resource is no longer available.');
  }
  const combat={...actor.combat,counterspellChoices:compactCounterspellChoices([...existing,choice])};checkScope(d);
  tx.update(actorRef,{combat,revision:(Number(actor.revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:d.serverTimestamp()});return {alreadySubmitted:false,choice};
 });
}
export async function withdrawCounterspellChoice(d){
 d={...d};
 if(!identifier(d.reactorActorId)||!identifier(d.choiceId))throw new Error('Choose an owned Counterspell response.');
 return d.runTransaction(d.db,async tx=>{
  checkScope(d);const ref=d.doc(d.db,'rooms',d.roomCode,'characters',d.reactorActorId),snap=await tx.get(ref),actor=snap.data();
  if(!snap.exists()||actor.ownerUid!==d.userUid)throw new Error('Only the character owner can withdraw this response.');
  const choices=structuredClone(counterspellChoices(actor)),choice=choices.find(row=>row.id===d.choiceId);
  if(!validCounterspellChoice(choice)||choice.requesterUid!==d.userUid||choice.reactorActorId!==d.reactorActorId)throw new Error('The owned response is unavailable.');
  if(choice.status!=='pending')return {alreadySettled:true,choice};
  choice.status='cancelled';choice.resolutionReason='The owner withdrew this reaction.';choice.resolvedAtMillis=Date.now();checkScope(d);
  tx.update(ref,{combat:{...actor.combat,counterspellChoices:compactCounterspellChoices(choices)},revision:(Number(actor.revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:d.serverTimestamp()});return {alreadySettled:false,choice};
 });
}
export async function declineCounterspellChoice(d){
 d={...d};
 if(!identifier(d.reactorActorId)||!identifier(d.choiceId)||typeof d.reason!=='string'||!d.reason.trim()||d.reason.length>500)throw new Error('Choose the response and record why the DM declines it.');
 return d.runTransaction(d.db,async tx=>{
  checkScope(d);const roomRef=d.doc(d.db,'rooms',d.roomCode),roomSnap=await tx.get(roomRef),room=roomSnap.data();
  if(!roomSnap.exists()||room.dmUid!==d.userUid)throw new Error('Only the current room DM can decline this response.');
  const ref=d.doc(d.db,'rooms',d.roomCode,'characters',d.reactorActorId),snap=await tx.get(ref),actor=snap.data();
  const choices=structuredClone(counterspellChoices(actor)),choice=choices.find(row=>row.id===d.choiceId);
  if(!snap.exists()||!validCounterspellChoice(choice)||choice.reactorActorId!==d.reactorActorId)throw new Error('This response is unavailable.');
  if(choice.status!=='pending')return {alreadySettled:true,choice};
  const rows=structuredClone(castInterruptionRows(room)),stack=rows.find(row=>row.id===choice.stackId);
  if(!validCastInterruption(stack))throw new Error('The saved spell interruption needs DM review.');
  choice.status='declined';choice.resolutionReason=d.reason.trim();choice.resolvedAtMillis=Date.now();
  // A changed DM-only room value makes the authority check enforceable even
  // when the requester also owns the character record being updated.
  stack.responseRevision=(Number(stack.responseRevision)||0)+1;checkScope(d);
  tx.update(ref,{combat:{...actor.combat,counterspellChoices:compactCounterspellChoices(choices)},revision:(Number(actor.revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:d.serverTimestamp()});
  tx.update(roomRef,{castInterruptions:rows,updatedAt:d.serverTimestamp()});return {alreadySettled:false,choice};
 });
}
