import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {assertWeaponHitReceipt} from '../combat/weaponHitDamage.js';
import {assertReactionWindowsResolved} from '../combat/reactionWindows.js';
const publicCreature=t=>t&&t.visibility!=='dm'&&t.collection!=='dmTokens'&&!t.spellForm&&t.type!=='object'&&t.sourceType!=='object'&&!t.linkedObjectId&&!t.guidedCompanion;
export function assertPublicWeaponHitBodies(sourceToken,targetToken){
 if(!publicCreature(sourceToken)||!publicCreature(targetToken)||String(sourceToken.sceneId||'')!==String(targetToken.sceneId||'')||String(sourceToken.floorId||'')!==String(targetToken.floorId||''))throw Error('Choose the actual public attacker and victim on the same map and floor.');
}
// Named engine attacks keep their known facts even when a later operation is
// recorded as already resolved. An external review never turns a miss into a hit.
export function assertRecordedExternalWeaponHit({room={},requests=[],requestId='',sourceToken,targetToken,sourceActorKey,hitKind,attackType,spellId,notBeforeMillis=null}={}){
 if(!requestId)return null;
 const original=requests.find(row=>row.id===requestId),target=original?.targets?.find(row=>row.tokenId===targetToken.id),key=target?.characterId?'characters:'+target.characterId:target?.monsterId?'monsters:'+target.monsterId:'',result=original?.results?.find(row=>row.tokenId===targetToken.id),unit=result?.results?.find(row=>row.unitId===targetToken.id),roll=original?.attackRolls?.[targetToken.id];
 if(!original||original.status!=='applied'||original.attackCategory!=='weapon'||original.sourceTokenId!==sourceToken.id||original.sourceActorKey&&original.sourceActorKey!==sourceActorKey||!target||key!==conditionActorKey(targetToken)||original.attack?.type!==attackType||unit?.outcome&&unit.outcome!==hitKind||roll?.outcome&&roll.outcome!==hitKind||original.weaponHitBonuses?.entries?.some(row=>row.spellId===spellId))throw Error('Choose the actual already-applied weapon hit and its unchanged victim and final outcome. Pending hits use the saved-hit path; already captured spell bonuses cannot be applied again.');
 if(notBeforeMillis!==null&&Number.isSafeInteger(roll?.recordedAtMillis)&&roll.recordedAtMillis<notBeforeMillis)throw Error('This known weapon hit happened before the original next-hit spell was cast.');
 const at=sourceActorKey.indexOf(':');assertReactionWindowsResolved(room,sourceActorKey.slice(0,at),sourceActorKey.slice(at+1),original);assertWeaponHitReceipt(room,original,{sourceActorKey});return original;
}
