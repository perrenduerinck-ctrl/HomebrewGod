import {validWeaponHitSpellTrigger} from './spellWeaponHitSpellProfile.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {assertWeaponHitReceipt} from '../combat/weaponHitDamage.js';
import {assertReactionWindowsResolved} from '../combat/reactionWindows.js';
const publicCreature=t=>t&&t.visibility!=='dm'&&t.collection!=='dmTokens'&&!t.spellForm&&t.type!=='object'&&t.sourceType!=='object'&&!t.linkedObjectId&&!t.guidedCompanion;

// External hits are explicitly reviewed facts, never fabricated saved attacks.
// If a saved attack is named, its known target/outcome/receipt still bind it.
export function captureExternalHitTrigger({profile,sourceToken,targetToken,opportunityId,requestId='',hitKind,attackType,attackKind,immediateHitReviewed,originalCostReviewed,note,room={},requests=[]}={}){
 if(!publicCreature(sourceToken)||!publicCreature(targetToken)||String(sourceToken.sceneId||'')!==String(targetToken.sceneId||'')||String(sourceToken.floorId||'')!==String(targetToken.floorId||''))throw Error('Choose the actual public attacker and victim on the same map and floor.');
 const trigger={version:2,method:'dm-reviewed-hit',requestId,opportunityId:typeof opportunityId==='string'?opportunityId.trim():opportunityId,sourceActorKey:conditionActorKey(sourceToken),sourceTokenId:sourceToken.id,targetActorKey:conditionActorKey(targetToken),targetTokenId:targetToken.id,hitKind,attackType,attackKind,immediateHitReviewed,originalCostReviewed,note:typeof note==='string'?note.trim():note};
 if(!validWeaponHitSpellTrigger(trigger,profile))throw Error('Review the actual eligible hit, its label, victim, immediate timing and original attack cost. Ensnaring Strike requires a weapon; Searing requires a melee hit.');
 if(requestId){
  const original=requests.find(row=>row.id===requestId),target=original?.targets?.find(row=>row.tokenId===targetToken.id),key=target?.characterId?'characters:'+target.characterId:target?.monsterId?'monsters:'+target.monsterId:'',result=original?.results?.find(row=>row.tokenId===targetToken.id),unit=result?.results?.find(row=>row.unitId===targetToken.id),roll=original?.attackRolls?.[targetToken.id];
  if(!original||original.status!=='applied'||original.attackCategory!=='weapon'||original.sourceTokenId!==sourceToken.id||original.sourceActorKey&&original.sourceActorKey!==trigger.sourceActorKey||!target||key!==trigger.targetActorKey||original.attack?.type!==attackType||unit?.outcome&&unit.outcome!==hitKind||roll?.outcome&&roll.outcome!==hitKind||original.weaponHitBonuses?.entries?.some(row=>row.spellId===(profile.initialDamage?'searing-smite':'ensnaring-strike')))throw Error('Choose the actual already-applied weapon hit and its unchanged victim and final outcome. Pending hits use the saved-hit path; already captured spell bonuses cannot be applied again.');
  const at=trigger.sourceActorKey.indexOf(':');assertReactionWindowsResolved(room,trigger.sourceActorKey.slice(0,at),trigger.sourceActorKey.slice(at+1),original);assertWeaponHitReceipt(room,original,{sourceActorKey:trigger.sourceActorKey});
 }
 return trigger;
}
