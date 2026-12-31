import {validExternalHitResolution} from '../combat/externalHitResolution.js';
import {validWeaponHitSpellTrigger} from './spellWeaponHitSpellProfile.js';
import {LEVEL_ONE_WEAPON_HIT_PROFILES} from '../data/levelOneWeaponHitProfiles.js';
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const actor=v=>typeof v==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(v);
const signature=v=>JSON.stringify(v,(_key,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const scope=r=>({castId:r.id??r.castId,spellId:r.spellId,sourceActorKey:r.sourceActorKey,sourceTokenId:r.sourceTokenId,targetActorKey:r.weaponHitSpell?.trigger.targetActorKey??r.targetActorKey,targetTokenId:r.weaponHitSpell?.trigger.targetTokenId??r.targetTokenId,slotLevel:r.slotLevel,startedAtWorldTime:r.castingContext?.worldTime??r.startedAtWorldTime,trigger:r.weaponHitSpell?.trigger??r.trigger});
export const externalHitResolutionIntent=(request,resolution)=>signature({...scope(request),externalResolution:resolution});
const fields=['version','commandId','castId','spellId','sourceActorKey','sourceTokenId','targetActorKey','targetTokenId','slotLevel','startedAtWorldTime','trigger','externalResolution','byUid','atMillis','intent'];
export function readExternalHitResolutions(room={}){
 const rows=room.afterHitExternalResolutions??[];
 if(!Array.isArray(rows)||rows.length>64||new Set(rows.map(r=>r?.commandId)).size!==rows.length||new Set(rows.map(r=>[r?.sourceActorKey,r?.castId].join(':'))).size!==rows.length)throw Error('Review the external after-hit resolution history.');
 for(const r of rows)if(!r||Object.keys(r).length!==fields.length||!fields.every(k=>Object.hasOwn(r,k))||r.version!==1||!id(r.commandId)||!id(r.castId)||!id(r.byUid)||!actor(r.sourceActorKey)||!actor(r.targetActorKey)||!id(r.sourceTokenId)||!id(r.targetTokenId)||!Number.isInteger(r.slotLevel)||r.slotLevel<1||r.slotLevel>9||!Number.isFinite(r.startedAtWorldTime)||r.startedAtWorldTime<0||!Number.isSafeInteger(r.atMillis)||r.atMillis<0||r.trigger?.method!=='dm-reviewed-hit'||!validWeaponHitSpellTrigger(r.trigger,LEVEL_ONE_WEAPON_HIT_PROFILES[r.spellId])||r.trigger.sourceActorKey!==r.sourceActorKey||r.trigger.sourceTokenId!==r.sourceTokenId||r.trigger.targetActorKey!==r.targetActorKey||r.trigger.targetTokenId!==r.targetTokenId||!validExternalHitResolution(r.externalResolution)||r.intent!==externalHitResolutionIntent(r,r.externalResolution))throw Error('The original external hit ruling needs DM review.');
 return rows;
}
export function createExternalHitResolution(room,request,{resolution,commandId,userUid,atMillis=Date.now()}={}){
 if(!validExternalHitResolution(resolution)||!id(commandId)||!id(userUid))throw Error('Record the actual full original hit, initial spell damage, defenses and single combined concentration outcome. No HP or save will be applied again.');
 const rows=assertExternalHitOpportunityUnused(room,request);if(rows.some(r=>r.commandId===commandId))throw Error('This external hit command was already used.');
 const row={version:1,commandId,...scope(request),externalResolution:structuredClone(resolution),byUid:userUid,atMillis,intent:externalHitResolutionIntent(request,resolution)},next=[...rows,row];readExternalHitResolutions({afterHitExternalResolutions:next});if(new TextEncoder().encode(JSON.stringify(next)).length>200000)throw Error('Archive the external after-hit history before recording another hit.');return{row,rows:next};
}
export function assertExternalHitOpportunityUnused(room,request){
 const rows=readExternalHitResolutions(room),trigger=request.weaponHitSpell.trigger;
 if(rows.some(r=>r.sourceActorKey===request.sourceActorKey&&(r.castId===request.id||r.spellId===request.spellId&&(r.trigger.opportunityId===trigger.opportunityId||trigger.requestId&&r.trigger.requestId===trigger.requestId&&r.targetTokenId===trigger.targetTokenId))))throw Error('This actual hit already has its original after-hit spell ruling. Retain it and record a correction separately.');
 return rows;
}
export function assertExternalHitResolutionReplay(room,request,d){
 if(request.weaponHitSpell?.trigger?.method!=='dm-reviewed-hit'||d.outcome!=='ongoing')return;
 const row=readExternalHitResolutions(room).find(r=>r.sourceActorKey===request.sourceActorKey&&r.castId===request.id&&r.commandId===d.commandId);
 if(!row||row.intent!==externalHitResolutionIntent(request,d.hitSpellExternalResolution))throw Error('This command already records a different external hit ruling.');
}
export function assertExternalHitEffectReceipt(room,cap){
 const row=readExternalHitResolutions(room).find(r=>r.castId===cap.castId&&r.sourceActorKey===cap.sourceActorKey);
 if(!row||row.intent!==externalHitResolutionIntent(cap,cap.externalResolution))throw Error('Review the original protected external hit ruling before resolving later damage.');
 return row;
}
