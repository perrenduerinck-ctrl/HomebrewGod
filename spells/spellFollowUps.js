import {hasUnresolvedGuidedEnvironmentCleanup} from './guidedEnvironmentCleanup.js';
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
 if(profile?.version===3)return validPhasedAreaProfile(profile);
 if(profile?.version===2)return validTargetFollowUpProfile(profile);
 return plain(profile)&&profile.version===1&&keys(profile,['version','tasks'])&&Array.isArray(profile.tasks)&&profile.tasks.length>0&&profile.tasks.length<=4&&new Set(profile.tasks.map(row=>row?.id)).size===profile.tasks.length&&profile.tasks.every(row=>plain(row)&&keys(row,['id','label','instructions','prompts','scope'])&&id(row.id)&&text(row.label,100)&&text(row.instructions,3000)&&row.scope==='cast-area'&&Array.isArray(row.prompts)&&row.prompts.length>0&&row.prompts.length<=6&&row.prompts.every(prompt=>text(prompt,300)));
}
// An area captures percentages and vertical bounds, never a mutable DOM node.
export function validSpellFollowUpArea(area){
 const placed=area?.shape==='cone'||area?.shape==='oriented-box';
 return plain(area)&&keys(area,['shape','x','y','radiusX','radiusY','halfTokenX','halfTokenY','verticalBounds',...(placed?['directionRadians','angleDegrees','lengthFeet']:[])])&&['ellipse','box','cone','oriented-box'].includes(area.shape)&&(!placed||Number.isFinite(area.directionRadians)&&Math.abs(area.directionRadians)<=Math.PI&&Number.isFinite(area.lengthFeet)&&area.lengthFeet>0&&area.lengthFeet<=1000&&(area.shape==='cone'?Number.isFinite(area.angleDegrees)&&area.angleDegrees>0&&area.angleDegrees<=360:area.angleDegrees===0))&&['x','y','radiusX','radiusY','halfTokenX','halfTokenY'].every(key=>Number.isFinite(area[key]))&&area.x>=-1000&&area.x<=1100&&area.y>=-1000&&area.y<=1100&&area.radiusX>0&&area.radiusX<=10000&&area.radiusY>0&&area.radiusY<=10000&&area.halfTokenX>=0&&area.halfTokenY>=0&&(area.verticalBounds===null||plain(area.verticalBounds)&&keys(area.verticalBounds,['minFeet','maxFeet'])&&Number.isFinite(area.verticalBounds.minFeet)&&Number.isFinite(area.verticalBounds.maxFeet)&&area.verticalBounds.minFeet<=area.verticalBounds.maxFeet);
}
export function captureSpellFollowUps(profile,area,{targets=[],worldTime}={}){
 if(profile?.version===3){if(!validPhasedAreaProfile(profile)||!validSpellFollowUpArea(area)||!validWorldTime(worldTime))throw Error('Place the actual area and confirm campaign time before recording its light and cleanup.');return {...copy(profile),area:copy(area),capturedAtWorldTime:worldTime};}
 if(profile?.version===2)return captureTargetFollowUps(profile,targets,worldTime);
 const captured=area&&{...area,verticalBounds:area.verticalBounds?{minFeet:area.verticalBounds.minFeet,maxFeet:area.verticalBounds.maxFeet}:null};
 if(!validSpellFollowUps(profile)||!validSpellFollowUpArea(captured))throw Error('Place the spell area before capturing its secondary effects.');
 return {...copy(profile),area:copy(captured)};
}
export function assertSpellFollowUpPayment(request,spellId,profile,sourceVisibility){
 if(!request||request.kind==='guided')return;
 if(!profile&&request.followUps===undefined)return;
 const captured=request.followUps&&{version:request.followUps.version,tasks:request.followUps.tasks,...(request.followUps.version===3?{durationSeconds:request.followUps.durationSeconds,concentration:request.followUps.concentration}:{})};
 if(sourceVisibility==='dm'||request.sourceCollection!=='tokens'||request.spellId!==spellId||!validSpellFollowUps(profile)||!validSpellFollowUpCapture(request)||spellFollowUpSignature(captured)!==spellFollowUpSignature(profile))throw Error('The spell secondary rules changed. Review the original spell before spending its resource.');
}
function validReceipt(receipt){
 return plain(receipt)&&keys(receipt,['commandId','byUid','outcome','summary','reviewedRules','contextReview','atMillis'])&&text(receipt.commandId,180)&&!receipt.commandId.includes('/')&&text(receipt.byUid,180)&&['resolved','not-applicable'].includes(receipt.outcome)&&text(receipt.summary,1000)&&receipt.reviewedRules===true&&typeof receipt.contextReview==='string'&&receipt.contextReview.length<=500&&Number.isSafeInteger(receipt.atMillis)&&receipt.atMillis>=0;
}
export function validSpellFollowUpCapture(request){
 if(request?.followUps===undefined)return request?.followUpDecisions===undefined;
 if(request.followUps?.version===3)return validPhasedAreaCapture(request);
 if(request.followUps?.version===2)return validTargetFollowUpCapture(request);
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
 const active=row=>row?.status==='pending'||row?.kind==='guided'&&row.guided?.status==='active'||hasUnresolvedSpellFollowUps(row)||hasUnresolvedGuidedEnvironmentCleanup(row);
 const history=rows.filter(row=>!active(row)),keep=new Set(history.slice(-Math.max(0,limit-rows.filter(active).length)));
 // slice(-0) would retain every history row when live results fill the limit.
 if(rows.filter(active).length>=limit)keep.clear();
 return rows.filter(row=>active(row)||keep.has(row));
}
export function decideSpellFollowUp(request,{taskId,commandId,byUid,outcome,summary,reviewedRules,contextReview='',atMillis=Date.now(),method,worldTime,concentration}={}){
 if(request?.followUps?.version===3)return decidePhasedAreaFollowUp(request,{taskId,commandId,byUid,outcome,summary,reviewedRules,contextReview,atMillis,worldTime,concentration});
 if(request?.followUps?.version===2)return decideTargetFollowUp(request,{taskId,commandId,byUid,outcome,summary,reviewedRules,contextReview,atMillis,method,worldTime});
 if(request?.status!=='applied'||!validSpellFollowUpCapture(request)||!request.followUps?.tasks.some(task=>task.id===taskId))throw Error('Resolve the original spell results before recording a secondary effect.');
 const receipt={commandId,byUid,outcome,summary:typeof summary==='string'?summary.trim():summary,reviewedRules,contextReview:typeof contextReview==='string'?contextReview.trim():contextReview,atMillis};
 if(!validReceipt(receipt))throw Error('Review every secondary rule and describe the outcome (up to 1000 characters).');
 const previous=spellFollowUpReceipt(request,taskId);
 if(previous){if(previous.commandId===commandId&&spellFollowUpSignature({...receipt,atMillis:previous.atMillis})===spellFollowUpSignature(previous))return {alreadyRecorded:true,record:copy(request)};throw Error('This secondary effect already has a DM decision. Refresh the result history.');}
 if(Object.values(request.followUpDecisions||{}).some(row=>row.commandId===commandId))throw Error('This command already records another secondary effect.');
 const record=copy(request);record.followUpDecisions={...(record.followUpDecisions||{}),[taskId]:receipt};return {alreadyRecorded:false,record};
}


function validTargetFollowUpProfile(profile){
 return plain(profile)&&profile.version===2&&keys(profile,['version','tasks'])&&Array.isArray(profile.tasks)&&profile.tasks.length>0&&profile.tasks.length<=4&&new Set(profile.tasks.map(task=>task?.id)).size===profile.tasks.length&&profile.tasks.every(task=>plain(task)&&keys(task,['id','label','instructions','prompts','scope','delaySeconds','earlyResolution'])&&id(task.id)&&text(task.label,100)&&text(task.instructions,3000)&&task.scope==='cast-targets'&&Number.isSafeInteger(task.delaySeconds)&&task.delaySeconds>=0&&task.delaySeconds<=86400&&typeof task.earlyResolution==='boolean'&&Array.isArray(task.prompts)&&task.prompts.length>0&&task.prompts.length<=6&&task.prompts.every(prompt=>text(prompt,300)));
}
const targetSnapshot=target=>({tokenId:target.tokenId,collection:target.collection,name:String(target.name||'Target').slice(0,300),characterId:target.characterId||'',monsterId:target.monsterId||'',sceneId:target.sceneId||'',floorId:target.floorId||''});
const identifier=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
function validTargetSnapshot(target){return plain(target)&&keys(target,['tokenId','collection','name','characterId','monsterId','sceneId','floorId'])&&identifier(target.tokenId)&&target.collection==='tokens'&&text(target.name,300)&&['characterId','monsterId','sceneId','floorId'].every(key=>typeof target[key]==='string'&&target[key].length<=180&&!target[key].includes('/'))&&!(target.characterId&&target.monsterId);}
function captureTargetFollowUps(profile,targets,worldTime){
 const captured=targets.map(targetSnapshot);if(!validTargetFollowUpProfile(profile)||!Number.isFinite(worldTime)||!captured.length||captured.length>24||captured.some(target=>!validTargetSnapshot(target))||new Set(captured.map(target=>target.tokenId)).size!==captured.length)throw Error('Choose public cast targets and known campaign time for the secondary rules.');
 return {...copy(profile),targets:captured,capturedAtWorldTime:worldTime};
}
function validTargetReceipt(receipt,task,capturedAtWorldTime){
 if(!plain(receipt))return false;const {method,worldTime,...base}=receipt;if(!validReceipt(base)||!Number.isFinite(worldTime)||worldTime<capturedAtWorldTime)return false;
 return receipt.outcome==='not-applicable'?method==='not-applicable':method==='scheduled'?worldTime>=capturedAtWorldTime+task.delaySeconds:method==='early-exception'&&task.earlyResolution&&Boolean(receipt.contextReview.trim());
}
function validTargetFollowUpCapture(request){
 const {targets,capturedAtWorldTime,...profile}=request.followUps;if(!validTargetFollowUpProfile(profile)||!Number.isFinite(capturedAtWorldTime)||capturedAtWorldTime!==request.castingContext?.worldTime||!Array.isArray(targets)||!targets.length||targets.length>24||targets.some(target=>!validTargetSnapshot(target))||!Array.isArray(request.targets)||spellFollowUpSignature(targets)!==spellFollowUpSignature(request.targets.map(targetSnapshot)))return false;
 const decisions=request.followUpDecisions;return decisions===undefined||request.status==='applied'&&plain(decisions)&&Object.entries(decisions).every(([taskId,receipt])=>{const task=profile.tasks.find(task=>task.id===taskId);return task&&validTargetReceipt(receipt,task,capturedAtWorldTime);})&&new Set(Object.values(decisions).map(receipt=>receipt.commandId)).size===Object.keys(decisions).length;
}
export function refreshTargetFollowUpAnchor(before,after,{actorKind='characters',worldTime}={}){
 const field=actorKind==='characters'?'combat':'spellcasting',prior=new Set((before[field]?.spellOutcomes||[]).map(row=>row?.id));
 for(const request of after[field]?.spellOutcomes||[]){if(!request||prior.has(request.id)||request.followUps?.version!==2)continue;if(!validTargetFollowUpCapture(request)||!Number.isFinite(worldTime))throw Error('Review the saved target follow-up and campaign time before payment.');request.castingContext={...request.castingContext,worldTime};request.followUps={...request.followUps,capturedAtWorldTime:worldTime};}
}
function decideTargetFollowUp(request,decision){
 if(request.status!=='applied'||!validTargetFollowUpCapture(request))throw Error('Resolve the original spell results before recording its secondary effect.');
 const task=request.followUps.tasks.find(task=>task.id===decision.taskId);if(!task)throw Error('Choose an original secondary task.');
 const receipt={commandId:decision.commandId,byUid:decision.byUid,outcome:decision.outcome,summary:typeof decision.summary==='string'?decision.summary.trim():decision.summary,reviewedRules:decision.reviewedRules,contextReview:typeof decision.contextReview==='string'?decision.contextReview.trim():decision.contextReview,atMillis:decision.atMillis,method:decision.outcome==='not-applicable'?'not-applicable':decision.method,worldTime:decision.worldTime};
 if(!validTargetReceipt(receipt,task,request.followUps.capturedAtWorldTime))throw Error('Review every target rule. Wait until its scheduled time, or record the allowed early exception with the actual facts.');
 const previous=spellFollowUpReceipt(request,task.id);if(previous){if(previous.commandId===receipt.commandId&&spellFollowUpSignature({...receipt,atMillis:previous.atMillis,worldTime:previous.worldTime})===spellFollowUpSignature(previous))return {alreadyRecorded:true,record:copy(request)};throw Error('This secondary effect already has a DM decision.');}
 if(Object.values(request.followUpDecisions||{}).some(row=>row.commandId===receipt.commandId))throw Error('This command already records another secondary effect.');
 const record=copy(request);record.followUpDecisions={...(record.followUpDecisions||{}),[task.id]:receipt};return {alreadyRecorded:false,record};
}

// Version 3 retains an environmental change until its original timed spell ends.
// Earlier area/target profiles and their saved signatures are unchanged.
const validWorldTime=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1e12;
function validPhasedAreaProfile(profile){
 if(!plain(profile)||!keys(profile,['version','tasks','durationSeconds','concentration'])||profile.version!==3||profile.concentration!==true||!Number.isSafeInteger(profile.durationSeconds)||profile.durationSeconds<1||profile.durationSeconds>86400||!Array.isArray(profile.tasks)||profile.tasks.length!==2)return false;
 if(profile.tasks.some(task=>!plain(task)))return false;
 const base={version:1,tasks:profile.tasks.map(({phase,...task})=>task)};
 return validSpellFollowUps(base)&&profile.tasks[0].phase==='active'&&profile.tasks[1].phase==='ended';
}
export function spellFollowUpPhase(request,{worldTime,concentration}={}){
 const value=request?.followUps;
 if(value?.version!==3)return null;
 if(!validWorldTime(worldTime)||!validWorldTime(value.capturedAtWorldTime)||worldTime<value.capturedAtWorldTime)return {known:false,ended:false,reason:'Campaign time needs review.'};
 if(worldTime>=value.capturedAtWorldTime+value.durationSeconds)return {known:true,ended:true,reason:'duration'};
 if(!Number.isSafeInteger(request.concentrationStartedAtMillis)||request.concentrationStartedAtMillis<=0||concentration===undefined)return {known:false,ended:false,reason:'The original concentration needs review.'};
 const ended=!concentration||concentration.spellId!==request.spellId||concentration.startedAtMillis!==request.concentrationStartedAtMillis;
 return {known:true,ended,reason:ended?'concentration':''};
}
function validPhasedReceipt(receipt,task,anchor,duration){
 if(!plain(receipt))return false;
 const {worldTime,spellPhase,endReason,...base}=receipt;
 return validReceipt(base)&&validWorldTime(worldTime)&&worldTime>=anchor&&['active','ended'].includes(spellPhase)&&['','duration','concentration'].includes(endReason)&&(spellPhase==='active'?endReason==='':endReason==='concentration'||endReason==='duration'&&worldTime>=anchor+duration)&&(task.phase!=='ended'||spellPhase==='ended')&&(task.phase!=='active'||spellPhase!=='ended'||Boolean(receipt.contextReview.trim()));
}
function validPhasedAreaCapture(request){
 const {area,capturedAtWorldTime,...profile}=request.followUps;
 if(!validPhasedAreaProfile(profile)||!validSpellFollowUpArea(area)||!validWorldTime(capturedAtWorldTime)||capturedAtWorldTime!==request.castingContext?.worldTime||request.concentration!==true)return false;
 const decisions=request.followUpDecisions;
 if(decisions===undefined)return true;
 if(request.status!=='applied'||!plain(decisions)||!Object.entries(decisions).every(([taskId,receipt])=>{const task=profile.tasks.find(task=>task.id===taskId);return task&&validPhasedReceipt(receipt,task,capturedAtWorldTime,profile.durationSeconds);})||new Set(Object.values(decisions).map(receipt=>receipt.commandId)).size!==Object.keys(decisions).length)return false;
 const first=spellFollowUpReceipt(request,profile.tasks[0].id),last=spellFollowUpReceipt(request,profile.tasks[1].id);
 return !last||Boolean(first)&&last.worldTime>=first.worldTime;
}
function decidePhasedAreaFollowUp(request,decision){
 if(request.status!=='applied'||!validPhasedAreaCapture(request))throw Error('Resolve the original spell before recording its environmental effects.');
 const task=request.followUps.tasks.find(task=>task.id===decision.taskId);if(!task)throw Error('Choose an original environmental task.');
 const previous=spellFollowUpReceipt(request,task.id);
 // Replays retain the original time and phase, even after concentration changes.
 const phase=previous?{known:true,ended:previous.spellPhase==='ended',reason:previous.endReason}:spellFollowUpPhase(request,decision);
 if(!phase.known)throw Error(phase.reason);
 const receipt={commandId:decision.commandId,byUid:decision.byUid,outcome:decision.outcome,summary:typeof decision.summary==='string'?decision.summary.trim():decision.summary,reviewedRules:decision.reviewedRules,contextReview:typeof decision.contextReview==='string'?decision.contextReview.trim():decision.contextReview,atMillis:previous?.atMillis??decision.atMillis,worldTime:previous?.worldTime??decision.worldTime,spellPhase:phase.ended?'ended':'active',endReason:phase.reason};
 if(!validPhasedReceipt(receipt,task,request.followUps.capturedAtWorldTime,request.followUps.durationSeconds))throw Error(task.phase==='ended'?'Wait until the original spell expires or its original concentration ends before recording actual cleanup.':'Review every rule and describe the actual outcome. If the spell already ended, record the historical facts in a context review.');
 if(previous){if(spellFollowUpSignature(receipt)===spellFollowUpSignature(previous))return {alreadyRecorded:true,record:copy(request)};throw Error('This environmental task already has a DM decision.');}
 if(task.phase==='ended'&&!spellFollowUpReceipt(request,request.followUps.tasks[0].id))throw Error('Record the original objects and lighting, or why none applied, before recording cleanup.');
 if(Object.values(request.followUpDecisions||{}).some(row=>row.commandId===receipt.commandId))throw Error('This command already records another secondary effect.');
 const record=copy(request);record.followUpDecisions={...(record.followUpDecisions||{}),[task.id]:receipt};
 if(!validPhasedAreaCapture(record))throw Error('The environmental decision has inconsistent timing. Refresh campaign time.');
 return {alreadyRecorded:false,record};
}
