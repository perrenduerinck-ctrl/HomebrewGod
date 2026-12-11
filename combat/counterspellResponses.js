import {cloneFirestoreData} from '../shared/firestoreData.js';
import {counterspellChoices,validCounterspellChoice} from './counterspellChoices.js';
const reason=value=>typeof value==='string'&&value.trim().length>0&&value.length<=500;
export async function prepareCounterspellResponses(tx,d,event,frame){
 const writes=[],responses=[];
 for(const participant of frame.participants??[]){
  const actorKey=participant.kind+':'+participant.id;
  if(participant.kind!=='characters'||!participant.ownerUid){responses.push({actorKey,status:'dm-controlled'});continue;}
  const same=actorKey===d.sourceKind+':'+d.sourceActorId,ref=same?event.sourceRef:d.doc(d.db,'rooms',d.roomCode,'characters',participant.id);
  const snap=same?event.sourceSnap:await tx.get(ref),tokenSnap=await tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',participant.tokenId));
  const actor=same?event.actor:snap.exists()?cloneFirestoreData(snap.data()):null,token=tokenSnap.data();
  const ownershipCurrent=actor&&tokenSnap.exists()&&actor.ownerUid===participant.ownerUid&&token.ownerUid===participant.ownerUid&&token.linkedCharacterId===participant.id&&token.visibility!=='dm';
  const choices=actor?counterspellChoices(actor):[];
  const matching=choices.filter(choice=>validCounterspellChoice(choice)&&choice.stackId===event.stack.id&&choice.frameId===frame.id&&choice.reactorActorId===participant.id&&choice.reactorTokenId===participant.tokenId&&choice.requesterUid===participant.ownerUid&&choice.sourceKind===d.sourceKind&&choice.sourceActorId===d.sourceActorId&&choice.requestId===d.requestId);
  const pending=matching.filter(choice=>choice.status==='pending');
  if(pending.length>1)throw new Error('This creature has conflicting saved responses. Withdraw the extra requests or record a DM adjudication.');
  if(pending.length&&ownershipCurrent){
   const choice=pending[0];
   if(choice.decision==='counterspell'){
    const explanation=d.declineReasons?.[choice.id];if(!reason(explanation))throw new Error('Approve or explicitly decline the pending Counterspell request before continuing.');
    choice.status='declined';choice.resolutionReason=explanation.trim();
   }else{choice.status='resolved';choice.resolutionReason='The owner passed this reaction.';}
   choice.resolvedAtMillis=Date.now();responses.push({actorKey,choiceId:choice.id,status:choice.decision==='pass'?'passed':'declined',resolutionReason:choice.resolutionReason});
   if(!same)writes.push({ref,actor,revision:Number(snap.data().revision)||0});
   continue;
  }
  const alreadyReacted=event.stack.frames.some(row=>row.kind==='counterspell'&&row.actorKey===actorKey);
  const answered=ownershipCurrent&&matching.some(choice=>choice.status==='resolved'||choice.status==='declined');
  if(alreadyReacted||answered){const settled=matching.findLast(choice=>choice.status==='resolved'||choice.status==='declined');responses.push({actorKey,status:alreadyReacted?'already-reacted':'answered',...(settled?{choiceId:settled.id,resolutionReason:settled.resolutionReason||'Owner response resolved.'}:{})});continue;}
  if(ownershipCurrent&&participant.ownerUid===d.userUid){responses.push({actorKey,status:'dm-controlled'});continue;}
  if(!reason(d.unansweredReason))throw new Error(ownershipCurrent?'Wait for the player response, or record why the DM continues without it.':'A participant ownership or token changed. Record the DM review before continuing.');
  if(pending.length){pending[0].status='declined';pending[0].resolutionReason=d.unansweredReason.trim();pending[0].resolvedAtMillis=Date.now();if(!same)writes.push({ref,actor,revision:Number(snap.data().revision)||0});}
  responses.push({actorKey,status:'dm-override',resolutionReason:d.unansweredReason.trim()});
 }
 return {responses,write(){for(const entry of writes)tx.update(entry.ref,{combat:entry.actor.combat,revision:entry.revision+1,updatedAtMillis:Date.now(),updatedAt:d.serverTimestamp()});}};
}
