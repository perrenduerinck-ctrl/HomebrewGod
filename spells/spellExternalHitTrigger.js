import {validWeaponHitSpellTrigger} from './spellWeaponHitSpellProfile.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {assertPublicWeaponHitBodies,assertRecordedExternalWeaponHit} from './spellExternalWeaponHit.js';

// External hits are explicitly reviewed facts, never fabricated saved attacks.
// If a saved attack is named, its known target/outcome/receipt still bind it.
export function captureExternalHitTrigger({profile,sourceToken,targetToken,opportunityId,requestId='',hitKind,attackType,attackKind,immediateHitReviewed,originalCostReviewed,note,room={},requests=[]}={}){
 assertPublicWeaponHitBodies(sourceToken,targetToken);
 const trigger={version:2,method:'dm-reviewed-hit',requestId,opportunityId:typeof opportunityId==='string'?opportunityId.trim():opportunityId,sourceActorKey:conditionActorKey(sourceToken),sourceTokenId:sourceToken.id,targetActorKey:conditionActorKey(targetToken),targetTokenId:targetToken.id,hitKind,attackType,attackKind,immediateHitReviewed,originalCostReviewed,note:typeof note==='string'?note.trim():note};
 if(!validWeaponHitSpellTrigger(trigger,profile))throw Error('Review the actual eligible hit, its label, victim, immediate timing and original attack cost. Ensnaring Strike requires a weapon; Searing requires a melee hit.');
 assertRecordedExternalWeaponHit({room,requests,requestId,sourceToken,targetToken,sourceActorKey:trigger.sourceActorKey,hitKind,attackType,spellId:profile.initialDamage?'searing-smite':'ensnaring-strike'});
 return trigger;
}
