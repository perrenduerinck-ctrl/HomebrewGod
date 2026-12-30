// A completed DM-managed environment spell can still need actual map cleanup.
// The ending and the cleanup are separate receipts; neither invents map edits.
const plain=v=>Boolean(v&&typeof v==='object'&&!Array.isArray(v));
const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&Object.keys(v).every(k=>keys.includes(k));
const text=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const id=v=>text(v,180)&&!v.includes('/');
const signature=v=>JSON.stringify(v,(_k,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const activated=e=>e.guided?.decisions?.some(row=>row.outcome==='ongoing')===true;
const ended=e=>!['awaiting-dm','active'].includes(e.guided?.status)&&activated(e);
export function validGuidedEnvironmentCleanup(p){return exact(p,['version','label','instructions','prompts'])&&p.version===1&&text(p.label,120)&&text(p.instructions,2000)&&Array.isArray(p.prompts)&&p.prompts.length>0&&p.prompts.length<=6&&p.prompts.every(row=>text(row,500));}
export function captureGuidedEnvironmentCleanup(profile){if(!validGuidedEnvironmentCleanup(profile))throw Error('Review the original environmental cleanup rules.');return {version:1,profile:structuredClone(profile)};}
function validReceipt(r,e){return exact(r,['commandId','byUid','summary','contextReview','reviewedRules','endingCommandId','atMillis'])&&id(r.commandId)&&id(r.byUid)&&text(r.summary,3000)&&typeof r.contextReview==='string'&&r.contextReview.length<=500&&r.reviewedRules===true&&id(r.endingCommandId)&&r.endingCommandId===e.guided.decisions.at(-1)?.commandId&&Number.isSafeInteger(r.atMillis)&&r.atMillis>=0&&ended(e);}
export function validGuidedEnvironmentCleanupCapture(e){
 const original=[2,3].includes(e?.guided?.mode?.version)?e.guided.mode.cleanup:undefined,value=e?.environmentCleanup;
 if(original===undefined)return ![2,3].includes(e?.guided?.mode?.version)&&value===undefined;
 return e.kind==='guided'&&validGuidedEnvironmentCleanup(original)&&plain(value)&&Object.keys(value).every(k=>['version','profile','receipt'].includes(k))&&value.version===1&&validGuidedEnvironmentCleanup(value.profile)&&signature(value.profile)===signature(original)&&(value.receipt===undefined||validReceipt(value.receipt,e));
}
export function needsGuidedEnvironmentCleanup(e){return validGuidedEnvironmentCleanupCapture(e)&&e.environmentCleanup!==undefined&&ended(e)&&e.environmentCleanup.receipt===undefined;}
export function hasUnresolvedGuidedEnvironmentCleanup(e){return (e?.environmentCleanup!==undefined||[2,3].includes(e?.guided?.mode?.version))&&(!validGuidedEnvironmentCleanupCapture(e)||needsGuidedEnvironmentCleanup(e));}
export function decideGuidedEnvironmentCleanup(e,{commandId,byUid,summary,contextReview='',reviewedRules,atMillis=Date.now()}={}){
 if(!validGuidedEnvironmentCleanupCapture(e)||!e.environmentCleanup)throw Error('The original saved environmental cleanup needs review.');
 const receipt={commandId,byUid,summary:typeof summary==='string'?summary.trim():summary,contextReview:typeof contextReview==='string'?contextReview.trim():contextReview,reviewedRules,endingCommandId:e.guided.decisions.at(-1)?.commandId,atMillis},prior=e.environmentCleanup.receipt;
 if(prior){if(signature({...receipt,atMillis:prior.atMillis})!==signature(prior))throw Error('This environmental cleanup already has a recorded decision.');return {alreadyRecorded:true,record:structuredClone(e)};}
 if(!ended(e))throw Error('Wait until the original active spell has ended before recording its cleanup.');
 if(!validReceipt(receipt,e))throw Error('Review the cleanup rules and record the actual restoration or why no map changes needed removal.');
 const record=structuredClone(e);record.environmentCleanup.receipt=receipt;return {alreadyRecorded:false,record};
}
