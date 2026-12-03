// Presence is advisory. A rejected write can retry once only after a fresh
// server authorization check and while the same room/account remains current.
const retryable=new Set(['permission-denied','unavailable','aborted','deadline-exceeded','internal','unknown']);
export async function recoverRoomPresence({write,verify,isCurrent=()=>true}={}){
 if(typeof write!=='function'||typeof verify!=='function'||typeof isCurrent!=='function')throw new TypeError('Presence recovery requires write, verification and scope callbacks.');
 if(!isCurrent())return {status:'stale',committed:false};
 let originalError;
 try{await write();return {status:isCurrent()?'saved':'stale',recovered:false,committed:true};}
 catch(error){originalError=error;}
 if(!isCurrent())return {status:'stale',committed:false};
 if(!retryable.has(String(originalError?.code||'').replace(/^firestore\//,'')))return {status:'failed',error:originalError,committed:false};
 let permitted;
 try{permitted=await verify(originalError);}
 catch(verificationError){return {status:isCurrent()?'failed':'stale',error:originalError,verificationError,committed:false};}
 if(!isCurrent())return {status:'stale',committed:false};
 if(permitted!==true)return {status:'failed',error:originalError,committed:false};
 try{await write();return {status:isCurrent()?'saved':'stale',recovered:true,committed:true};}
 catch(error){return {status:isCurrent()?'failed':'stale',error,committed:false};}
}
