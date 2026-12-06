// Firestore can reject an otherwise authorized stale revision as permission-denied
// before returning an optimistic-conflict retry. Retry only when a fresh read
// proves an actor written by this command changed, the same DM still owns the room, and scope is intact.
// An unchanged revision or a genuine permission failure is never retried.
export async function runActorTransaction({db,doc,runTransaction,roomCode,userUid,sourceKind,sourceActorId,getCurrentScope=()=>({roomCode,userUid})},operation){
 for(let attempt=0;;attempt++){
  const captured=new Map();
  try{return await runTransaction(db,tx=>{captured.clear();return operation(tx,(snapshot,identity={})=>{const actorKind=identity.sourceKind||sourceKind,actorId=identity.sourceActorId||sourceActorId;captured.set(actorKind+':'+actorId,{actorKind,actorId,revision:snapshot.exists()?Number(snapshot.data().revision)||0:null});});});}
  catch(error){
   if(attempt>=2||!captured.size||[...captured.values()].some(({actorKind,actorId,revision})=>revision===null||!['characters','monsters'].includes(actorKind)||typeof actorId!=='string'||!actorId||actorId.length>180||actorId.includes('/'))||!/(^|\/)permission-denied$/i.test(String(error.code||'')))throw error;
   const scope=getCurrentScope();if(scope.roomCode!==roomCode||scope.userUid!==userUid)throw error;
   const changed=await runTransaction(db,async tx=>{
    const room=await tx.get(doc(db,'rooms',roomCode)),rows=[...captured.values()],actors=await Promise.all(rows.map(({actorKind,actorId})=>tx.get(doc(db,'rooms',roomCode,actorKind,actorId)))),current=getCurrentScope();
    return current.roomCode===roomCode&&current.userUid===userUid&&room.exists()&&room.data().dmUid===userUid&&actors.some((actor,index)=>actor.exists()&&(Number(actor.data().revision)||0)!==rows[index].revision);
   });
   if(!changed)throw error;
  }
 }
}
