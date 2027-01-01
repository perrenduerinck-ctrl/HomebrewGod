import {validAfterHitBonusCapture} from './spellAfterHitCapture.js';
export {validAfterHitBonusCapture} from './spellAfterHitCapture.js';
import {validWeaponHitSpellDeclaration,validWeaponHitSpellProfile,validWeaponHitSpellTrigger,weaponHitSpellDice} from './spellWeaponHitSpells.js';
import {validWeaponHitBonusDice,rollWeaponHitBonusDice} from './spellWeaponHitBonusDice.js';
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
export function captureOriginalHitSpellScope(request,{reviewedSaveDc=null}={}){
 if(!validWeaponHitSpellDeclaration(request)||!request.weaponHitSpell||request.guided.status!=='active')throw Error('Approve the actual original after-hit spell before attaching its damage.');
 const known=request.guided.castingStats.saveDc;if(reviewedSaveDc!==null&&(!Number.isInteger(reviewedSaveDc)||reviewedSaveDc<1||reviewedSaveDc>100||known!==null&&known!==reviewedSaveDc))throw Error('Review the original hit spell DC; a known original value cannot be replaced by current statistics.');
 const {profile,trigger}=request.weaponHitSpell,capture={version:1,profile:structuredClone(profile),spellId:request.spellId,castId:request.id,sourceActorKey:request.sourceActorKey,sourceTokenId:request.sourceTokenId,targetActorKey:trigger.targetActorKey,targetTokenId:trigger.targetTokenId,slotLevel:request.slotLevel,startedAtWorldTime:request.castingContext.worldTime,expiresAtWorldTime:request.castingContext.worldTime+profile.durationSeconds,saveDc:known??reviewedSaveDc,trigger:structuredClone(trigger)};
 return capture;
}
export function captureAfterHitSpellBonus(request,options={}){const capture=captureOriginalHitSpellScope(request,options);if(!validAfterHitBonusCapture(capture))throw Error('Review the original hit spell, paid slot, campaign time and captured save DC.');return capture;}
export function createAfterHitBonusEntry(request,{effectId,random=Math.random,reviewedSaveDc=null}={}){const capture=captureAfterHitSpellBonus(request,{reviewedSaveDc}),damage=weaponHitSpellDice(capture.profile,capture.slotLevel);if(!id(effectId))throw Error('Bind the original hit spell effect before capturing its damage.');return{effectId,spellId:capture.spellId,spellName:request.spellName,castId:capture.castId,concentrationStartedAtMillis:0,capture,damage:rollWeaponHitBonusDice({formula:damage.formula,damageType:damage.damageType,hitKind:'critical',random})};}
export function validAfterHitBonusEntry(row,request,header){
 const c=row.capture,target=request.targets?.[0],key=target?.characterId?'characters:'+target.characterId:target?.monsterId?'monsters:'+target.monsterId:'';if(!validAfterHitBonusCapture(c)||row.spellId!==c.spellId||row.castId!==c.castId||row.concentrationStartedAtMillis!==0||c.sourceActorKey!==header.sourceActorKey||c.sourceTokenId!==request.sourceTokenId||c.targetTokenId!==target?.tokenId||c.targetActorKey!==key||c.trigger.requestId!==request.id||c.trigger.recordedAtMillis!==header.recordedAtMillis||!request.weaponDamage&&!request.weaponCantrip||request.attack?.type!=='melee')return false;
 const damage=weaponHitSpellDice(c.profile,c.slotLevel);return validWeaponHitBonusDice(row.damage,{formula:damage.formula,damageType:damage.damageType,hitKind:'critical'});
}
