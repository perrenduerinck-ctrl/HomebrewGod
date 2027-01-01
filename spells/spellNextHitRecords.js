import {validNextHitCapture,validNextHitTrigger} from './spellNextHitCapture.js';
import {validExternalHitResolution} from '../combat/externalHitResolution.js';
import {hitTurnSignature} from './spellHitTurnTiming.js';
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
export const nextHitResolutionIntent=d=>hitTurnSignature({effectId:d.effectId,trigger:d.trigger,externalResolution:d.externalResolution,saveBonus:d.saveBonus??null,sourceCreatureType:d.sourceCreatureType||'',sourceReviewNote:d.sourceReviewNote||'',initialSaveOptionalChoice:d.initialSaveOptionalChoice??null});
export function readNextHitEvents(room={}){
 const rows=room.nextHitSpellEvents??[];
 if(!Array.isArray(rows)||rows.length>64||new Set(rows.map(r=>r?.commandId)).size!==rows.length||new Set(rows.map(r=>r?.capture?.sourceActorKey+':'+r?.capture?.castId)).size!==rows.length||rows.some(r=>r?.version!==1||!id(r.commandId)||!id(r.effectId)||!id(r.byUid)||!validNextHitCapture(r.capture)||!validNextHitTrigger(r.trigger,r.capture)||!validExternalHitResolution(r.externalResolution)||typeof r.intent!=='string'||!Number.isSafeInteger(r.atMillis)||typeof r.ended!=='boolean'||typeof r.immune!=='boolean'||typeof r.wardPrevented!=='boolean'||typeof r.passed!=='boolean'||!r.roll))throw Error('Review the original next-hit spell decision history.');
 return rows;
}
export function appendNextHitEvent(room,row){
 const rows=readNextHitEvents(room);
 if(rows.some(r=>r.commandId===row.commandId||r.capture.sourceActorKey===row.capture.sourceActorKey&&(r.capture.castId===row.capture.castId||r.capture.spellId===row.capture.spellId&&(r.trigger.opportunityId===row.trigger.opportunityId||row.trigger.requestId&&r.trigger.requestId===row.trigger.requestId&&r.trigger.targetTokenId===row.trigger.targetTokenId))))throw Error('This original next-hit spell or melee hit was already recorded.');
 const next=[...rows,row];readNextHitEvents({nextHitSpellEvents:next});if(new TextEncoder().encode(JSON.stringify(next)).length>200000)throw Error('Archive the next-hit decision history before recording another hit.');return next;
}
