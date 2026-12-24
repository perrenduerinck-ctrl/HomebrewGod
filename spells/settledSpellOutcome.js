import {isSpellOutcomeRequest} from './spellOutcomes.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';

// An optimistic callback can see newer target facts before it reaches a write
// that would otherwise trigger a conflict retry. This read-only recovery returns
// an existing settlement; it never approves changed facts for a pending cast.
export async function readSettledSpellOutcome({db,doc,runTransaction,roomCode,userUid,sourceKind,sourceActorId,requestId,expectedRevision,getCurrentScope=()=>({roomCode,userUid})}){
 if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0)return null;
 const inScope=()=>{const scope=getCurrentScope();return scope.roomCode===roomCode&&scope.userUid===userUid;};
 if(!inScope())return null;
 return runTransaction(db,async tx=>{
  const [room,source]=await Promise.all([tx.get(doc(db,'rooms',roomCode)),tx.get(doc(db,'rooms',roomCode,sourceKind,sourceActorId))]);
  if(!inScope()||!room.exists()||room.data().dmUid!==userUid||!source.exists()||(Number(source.data().revision)||0)===expectedRevision)return null;
  const state=sourceKind==='characters'?source.data().combat:source.data().spellcasting,request=state?.spellOutcomes?.find(row=>row?.id===requestId);
  if(!isSpellOutcomeRequest(request)||request.kind==='guided'||request.status==='pending'||request.sourceActorKey!==undefined&&request.sourceActorKey!==sourceKind+':'+sourceActorId)return null;
  return {alreadyApplied:true,actors:[],results:cloneFirestoreData(request.results||[])};
 });
}
