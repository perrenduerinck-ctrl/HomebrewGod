import {validStandingRequest,getStandingActorKey} from './standingRequests.js';
// The saved request is the queue. A reconnecting DM rescans it; the transaction
// owns completion and payment, so separate DM clients may reconcile safely.
export function createStandingController({getRoomCode,getUserUid,getIsDm,getActors,getTokens,getReceipts=()=>[],resolve,onResolved=()=>{},onError=()=>{}}){
 let identity='',generation=0,busy=false,again=false,retryTimer=null;const ownPending=new Set(),faults=new Set();
 const scope=()=>JSON.stringify([getRoomCode()||'',getUserUid()||'',getIsDm()===true]);
 const sync=()=>{const next=scope();if(next!==identity){identity=next;generation++;ownPending.clear();faults.clear();clearTimeout(retryTimer);retryTimer=null;}return generation;};
 const rows=actor=>Array.isArray(actor.value?.combat?.standRequests)?actor.value.combat.standRequests:[];
 async function reconcile(){
  const current=sync(),actors=getActors()||[];
  for(const actor of actors.filter(a=>a.kind==='characters'&&a.value?.ownerUid===getUserUid()))for(const request of rows(actor)){
   const id=actor.id+':'+request?.id;if(request?.status==='pending'&&request.requesterUid===getUserUid())ownPending.add(id);
   else if(ownPending.has(id)&&request){const receipt=(Array.isArray(getReceipts())?getReceipts():[]).find(r=>r.id===request.id&&r.sourceTokenId===request.sourceTokenId&&r.sourceActorKey==='characters:'+actor.id);if(request.status==='applied'&&!receipt)continue;ownPending.delete(id);onResolved({request:receipt||request,ownerCompletion:true},actor);}
  }
  if(!getRoomCode()||!getUserUid()||!getIsDm())return;if(busy){again=true;return;}busy=true;
  try{for(const actor of actors.filter(a=>a.kind==='characters')){const pending=rows(actor).filter(r=>r?.status==='pending');if(pending.length>8){const key=actor.id+':overflow:'+(actor.value.revision||0);if(!faults.has(key)){faults.add(key);onError(new Error('Too many standing requests. Cancel extras before retrying.'),actor);}continue;}for(const request of pending){
   if(current!==generation||scope()!==identity)return;const fingerprint=actor.id+':'+request.id+':'+(actor.value.revision||0);if(faults.has(fingerprint))continue;
   if(!validStandingRequest(request)||request.sourceActorKey!=='characters:'+actor.id){faults.add(fingerprint);onError(new Error('A standing request needs DM review. Cancel it and submit again.'),actor);continue;}
   try{const result=await resolve({sourceKind:'characters',sourceActorId:actor.id,requestId:request.id,aliasTokenIds:(getTokens()||[]).filter(t=>t.visibility!=='dm'&&getStandingActorKey(t)===request.sourceActorKey).map(t=>t.id)});if(current===generation&&scope()===identity&&!result.alreadyResolved)onResolved(result,actor);}
   catch(error){if(current!==generation||scope()!==identity)return;onError(error,actor);if(/unavailable|deadline-exceeded|aborted|resource-exhausted/.test(String(error.code||''))){if(!retryTimer)retryTimer=setTimeout(()=>{retryTimer=null;reconcile();},2000);return;}faults.add(fingerprint);}
  }}}finally{busy=false;if(again){again=false;queueMicrotask(reconcile);}}
 }
 function stop(){identity='';generation++;clearTimeout(retryTimer);retryTimer=null;ownPending.clear();faults.clear();}
 return {reconcile,retry(){faults.clear();return reconcile();},stop};
}
