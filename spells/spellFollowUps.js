// Secondary rules keep their original cast and payment. Definitions are immutable;
// DM receipts live separately so recording a ruling cannot change a reaction signature.
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const text=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max;
const id=value=>typeof value==='string'&&/^[a-z][a-z0-9-]{0,79}$/.test(value);
const keys=(value,allowed)=>Object.keys(value).every(key=>allowed.includes(key));
const copy=value=>structuredClone(value);
export const spellFollowUpSignature=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
export const spellFollowUpReceipt=(request,taskId)=>Object.hasOwn(request.followUpDecisions||{},taskId)?request.followUpDecisions[taskId]:null;
export function validSpellFollowUps(profile){
 return plain(profile)&&profile.version===1&&keys(profile,['version','tasks'])&&Array.isArray(profile.tasks)&&profile.tasks.length>0&&profile.tasks.length<=4&&new Set(profile.tasks.map(row=>row?.id)).size===profile.tasks.length&&profile.tasks.every(row=>plain(row)&&keys(row,['id','label','instructions','prompts','scope'])&&id(row.id)&&text(row.label,100)&&text(row.instructions,3000)&&row.scope==='cast-area'&&Array.isArray(row.prompts)&&row.prompts.length>0&&row.prompts.length<=6&&row.prompts.every(prompt=>text(prompt,300)));
}
// An area captures percentages and vertical bounds, never a mutable DOM node.
export function validSpellFollowUpArea(area){
 return plain(area)&&keys(area,['shape','x','y','radiusX','radiusY','halfTokenX','halfTokenY','verticalBounds'])&&['ellipse','box'].includes(area.shape)&&['x','y','radiusX','radiusY','halfTokenX','halfTokenY'].every(key=>Number.isFinite(area[key]))&&area.x>=-1000&&area.x<=1100&&area.y>=-1000&&area.y<=1100&&area.radiusX>0&&area.radiusX<=10000&&area.radiusY>0&&area.radiusY<=10000&&area.halfTokenX>=0&&area.halfTokenY>=0&&(area.verticalBounds===null||plain(area.verticalBounds)&&keys(area.verticalBounds,['minFeet','maxFeet'])&&Number.isFinite(area.verticalBounds.minFeet)&&Number.isFinite(area.verticalBounds.maxFeet)&&area.verticalBounds.minFeet<=area.verticalBounds.maxFeet);
}
export function captureSpellFollowUps(profile,area){
 const captured=area&&{...area,verticalBounds:area.verticalBounds?{minFeet:area.verticalBounds.minFeet,maxFeet:area.verticalBounds.maxFeet}:null};
 if(!validSpellFollowUps(profile)||!validSpellFollowUpArea(captured))throw Error('Place the spell area before capturing its secondary effects.');
 return {...copy(profile),area:copy(captured)};
}
export function assertSpellFollowUpPayment(request,spellId,profile,sourceVisibility){
 if(!request||request.kind==='guided')return;
 if(!profile&&request.followUps===undefined)return;
 const captured=request.followUps&&{version:request.followUps.version,tasks:request.followUps.tasks};
 if(sourceVisibility==='dm'||request.sourceCollection!=='tokens'||request.spellId!==spellId||!validSpellFollowUps(profile)||!validSpellFollowUpCapture(request)||spellFollowUpSignature(captured)!==spellFollowUpSignature(profile))throw Error('The spell secondary rules changed. Review the original spell before spending its resource.');
}
function validReceipt(receipt){
 return plain(receipt)&&keys(receipt,['commandId','byUid','outcome','summary','reviewedRules','contextReview','atMillis'])&&text(receipt.commandId,180)&&!receipt.commandId.includes('/')&&text(receipt.byUid,180)&&['resolved','not-applicable'].includes(receipt.outcome)&&text(receipt.summary,1000)&&receipt.reviewedRules===true&&typeof receipt.contextReview==='string'&&receipt.contextReview.length<=500&&Number.isSafeInteger(receipt.atMillis)&&receipt.atMillis>=0;
}
export function validSpellFollowUpCapture(request){
 if(request?.followUps===undefined)return request?.followUpDecisions===undefined;
 const value=request.followUps;if(!plain(value))return false;
 const {area,...profile}=value;
 if(!validSpellFollowUps(profile)||!validSpellFollowUpArea(area))return false;
 const decisions=request.followUpDecisions;
 return decisions===undefined||request.status==='applied'&&plain(decisions)&&Object.entries(decisions).every(([taskId,receipt])=>profile.tasks.some(row=>row.id===taskId)&&validReceipt(receipt))&&new Set(Object.values(decisions).map(receipt=>receipt.commandId)).size===Object.keys(decisions).length;
}
export function hasUnresolvedSpellFollowUps(request){
 if(request?.status!=='applied'||request.followUps===undefined)return false;
 // Never discard an unfamiliar/corrupt saved secondary rule during history trimming.
 return !validSpellFollowUpCapture(request)||request.followUps.tasks.some(task=>!spellFollowUpReceipt(request,task.id));
}
export function retainActiveSpellOutcomes(rows,limit=32){
 const active=row=>row?.status==='pending'||row?.kind==='guided'&&row.guided?.status==='active'||hasUnresolvedSpellFollowUps(row);
 const history=rows.filter(row=>!active(row)),keep=new Set(history.slice(-Math.max(0,limit-rows.filter(active).length)));
 // slice(-0) would retain every history row when live results fill the limit.
 if(rows.filter(active).length>=limit)keep.clear();
 return rows.filter(row=>active(row)||keep.has(row));
}
export function decideSpellFollowUp(request,{taskId,commandId,byUid,outcome,summary,reviewedRules,contextReview='',atMillis=Date.now()}={}){
 if(request?.status!=='applied'||!validSpellFollowUpCapture(request)||!request.followUps?.tasks.some(task=>task.id===taskId))throw Error('Resolve the original spell results before recording a secondary effect.');
 const receipt={commandId,byUid,outcome,summary:typeof summary==='string'?summary.trim():summary,reviewedRules,contextReview:typeof contextReview==='string'?contextReview.trim():contextReview,atMillis};
 if(!validReceipt(receipt))throw Error('Review every secondary rule and describe the outcome (up to 1000 characters).');
 const previous=spellFollowUpReceipt(request,taskId);
 if(previous){if(previous.commandId===commandId&&spellFollowUpSignature({...receipt,atMillis:previous.atMillis})===spellFollowUpSignature(previous))return {alreadyRecorded:true,record:copy(request)};throw Error('This secondary effect already has a DM decision. Refresh the result history.');}
 if(Object.values(request.followUpDecisions||{}).some(row=>row.commandId===commandId))throw Error('This command already records another secondary effect.');
 const record=copy(request);record.followUpDecisions={...(record.followUpDecisions||{}),[taskId]:receipt};return {alreadyRecorded:false,record};
}
