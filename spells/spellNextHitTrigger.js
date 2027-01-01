import {validNextHitTrigger} from './spellNextHitCapture.js';
import {assertWeaponHitReceipt} from '../combat/weaponHitDamage.js';
export {validNextHitTrigger} from './spellNextHitCapture.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {assertPublicWeaponHitBodies,assertRecordedExternalWeaponHit} from './spellExternalWeaponHit.js';
export function captureNextHitTrigger({capture,sourceToken,targetToken,opportunityId,requestId='',hitKind,attackKind,attackType,firstEligibleHitReviewed,precastOrderReviewed,originalCostReviewed,note,room={},requests=[]}={}){
 assertPublicWeaponHitBodies(sourceToken,targetToken);
 const trigger={version:1,method:'dm-reviewed-next-hit',opportunityId:typeof opportunityId==='string'?opportunityId.trim():opportunityId,requestId,sourceActorKey:conditionActorKey(sourceToken),sourceTokenId:sourceToken.id,targetActorKey:conditionActorKey(targetToken),targetTokenId:targetToken.id,hitKind,attackKind,attackType,firstEligibleHitReviewed,precastOrderReviewed,originalCostReviewed,note:typeof note==='string'?note.trim():note};
 if(!validNextHitTrigger(trigger,capture))throw Error('Review the first eligible melee weapon hit after the original spell was cast, its actual victim and original attack cost. Ranged or unarmed hits do not trigger this spell.');
 const original=assertRecordedExternalWeaponHit({room,requests,requestId,sourceToken,targetToken,sourceActorKey:trigger.sourceActorKey,hitKind,attackType,spellId:capture.spellId,notBeforeMillis:capture.concentrationStartedAtMillis});
 const time=original?.attackRolls?.[targetToken.id]?.recordedAtMillis;
 if(Number.isSafeInteger(time))for(const row of requests){if(row.id===requestId||row.status!=='applied'||row.attackCategory!=='weapon'||row.attack?.type!=='melee'||row.sourceActorKey!==capture.sourceActorKey||!Object.values(row.attackRolls||{}).some(roll=>['hit','critical'].includes(roll.outcome)&&Number.isSafeInteger(roll.recordedAtMillis)&&roll.recordedAtMillis>=capture.concentrationStartedAtMillis&&roll.recordedAtMillis<time))continue;assertWeaponHitReceipt(room,row,{sourceActorKey:capture.sourceActorKey});throw Error('An earlier known melee weapon hit already used this original next-hit opportunity.');}
 return trigger;
}
