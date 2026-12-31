import {assertWeaponBuffBinding,validWeaponBuffCapture,rollWeaponBuffHit,validWeaponBuffHitDamage} from './spellWeaponBuff.js';
import {conditionEffectMatchesToken} from '../effects/conditionSourceRules.js';
import {validWeaponMarkCapture,weaponMarkActive,weaponMarkMatchesTarget,rollWeaponMarkHit} from './spellWeaponMark.js';
import {assertWeaponMarkEffect} from './spellWeaponMarkEffect.js';
import {validWeaponHitBonusDice} from './spellWeaponHitBonusDice.js';
import {validAfterHitBonusCapture,validAfterHitBonusEntry} from './spellAfterHitBonus.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const exact=(value,keys)=>plain(value)&&Object.keys(value).length===keys.length&&Object.keys(value).every(key=>keys.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
export function captureWeaponAttackBonuses(request,{actor,token,effects,targetEffects=[],targetToken,worldTime,recordedAtMillis,random=Math.random}){
 if(request.weaponHitBonuses!==undefined)throw Error('Preview this attack again; its hit bonuses cannot be declared before the recorded attack.');
 if(!request.weaponDamage&&!request.weaponCantrip)return;
 const sourceActorKey='characters:'+actor.id,state=actor.combat||{},entries=[],seen=new Set();
 for(const effect of effects){if(!conditionEffectMatchesToken(effect,token))continue;const spell=effect.spell||effect.timing?.spell||{};if(spell.weaponBuff===undefined&&!spell.weaponBuffNeedsReview)continue;
  const capture=assertWeaponBuffBinding(effect,{sourceActorKey,sourceTokenId:token.id,concentration:state.concentration,worldTime});if(seen.has(spell.id))continue;seen.add(spell.id);
  entries.push({effectId:effect.id,spellId:spell.id,spellName:effect.name,castId:spell.castId,concentrationStartedAtMillis:spell.concentrationStartedAtMillis,capture:structuredClone(capture),damage:rollWeaponBuffHit(capture,{hitKind:'critical',attackCategory:'weapon',random})});
 }
 for(const effect of targetEffects){const spell=effect.spell||effect.timing?.spell||{};if(spell.sourceActorKey!==sourceActorKey||spell.weaponMark===undefined&&!spell.weaponMarkNeedsReview||!conditionEffectMatchesToken(effect,targetToken))continue;
  const capture=assertWeaponMarkEffect(effect);if(!Number.isFinite(worldTime)||worldTime<capture.startedAtWorldTime)throw Error('Review the actual quarry clock before this weapon hit.');if(!weaponMarkActive(capture,{worldTime,concentration:state.concentration})||seen.has(spell.id))continue;seen.add(spell.id);
  entries.push({effectId:effect.id,spellId:spell.id,spellName:effect.name,castId:spell.castId,concentrationStartedAtMillis:spell.concentrationStartedAtMillis,capture:structuredClone(capture),damage:rollWeaponMarkHit(capture,{sourceToken:token,targetToken,worldTime,concentration:state.concentration,attackCategory:'weapon',hitKind:'critical',weaponDamageType:request.weaponDamage?.damageType||request.weaponCantrip?.weapon?.damageType,random})});
 }
 if(!entries.length)return;if(entries.length>8)throw Error('Review the active weapon bonuses before rolling this attack.');
 if(request.sourceActorKey&&request.sourceActorKey!==sourceActorKey)throw Error('The original weapon attacker changed.');request.sourceActorKey=sourceActorKey;
 request.weaponHitBonuses={version:1,sourceActorKey,worldTime,recordedAtMillis,entries};request.capabilities.push('weapon-hit-bonuses-v1');const roll=request.attackRolls?.[request.targets[0].tokenId];if(roll?.notes)roll.notes=roll.notes.map(note=>note.replace('Additional riders remain separate.','Other uncaptured riders need a separate review.'));
 request.notes+=' Spell bonuses on this hit: '+entries.map(row=>row.spellName+' '+(row.capture.profile.damage?.dice||row.capture.profile.damageDice)+' '+row.damage.damageType).join('; ')+'. They apply with this weapon hit.';
}
function validCapturedBonus(row,request,value){
 if(validAfterHitBonusCapture(row.capture))return validAfterHitBonusEntry(row,request,value);
 if(validWeaponBuffCapture(row.capture))return validWeaponBuffHitDamage(row.damage,row.capture,'critical');
 const capture=row.capture,target=request.targets[0];return validWeaponMarkCapture(capture)&&capture.spellId===row.spellId&&capture.castId===row.castId&&capture.sourceActorKey===value.sourceActorKey&&capture.concentrationStartedAtMillis===row.concentrationStartedAtMillis&&value.worldTime>=capture.startedAtWorldTime&&value.worldTime<capture.expiresAtWorldTime&&weaponMarkMatchesTarget(capture,{id:target.tokenId,linkedCharacterId:target.characterId,linkedMonsterId:target.monsterId})&&validWeaponHitBonusDice(row.damage,{formula:capture.profile.damageDice,damageType:request.weaponDamage?.damageType||request.weaponCantrip?.weapon?.damageType,hitKind:'critical'});
}
export function validWeaponAttackBonuses(request={}){
 const value=request.weaponHitBonuses;if(value===undefined)return true;
 return exact(value,['version','sourceActorKey','worldTime','recordedAtMillis','entries'])&&value.version===1&&request.schemaVersion===4&&/^characters:[^/]{1,180}$/.test(value.sourceActorKey||'')&&request.sourceActorKey===value.sourceActorKey&&request.attackCategory==='weapon'&&Boolean(request.weaponDamage||request.weaponCantrip)&&request.targets?.length===1&&request.units?.length===0&&request.attack&&!request.save&&Number.isFinite(value.worldTime)&&value.worldTime>=0&&Number.isSafeInteger(value.recordedAtMillis)&&value.recordedAtMillis>=0&&request.attackRolls?.[request.targets[0].tokenId]?.recordedAtMillis===value.recordedAtMillis&&Array.isArray(request.capabilities)&&request.capabilities.includes('weapon-hit-bonuses-v1')&&Array.isArray(value.entries)&&value.entries.length>0&&value.entries.length<=8&&new Set(value.entries.map(row=>row?.effectId)).size===value.entries.length&&new Set(value.entries.map(row=>row?.spellId)).size===value.entries.length&&value.entries.every(row=>exact(row,['effectId','spellId','spellName','castId','concentrationStartedAtMillis','capture','damage'])&&id(row.effectId)&&id(row.spellId)&&id(row.castId)&&typeof row.spellName==='string'&&row.spellName.length<=300&&Number.isSafeInteger(row.concentrationStartedAtMillis)&&row.concentrationStartedAtMillis>=0&&row.concentrationStartedAtMillis<=value.recordedAtMillis&&validCapturedBonus(row,request,value));
}
export function weaponAttackBonusComponents(request){if(!validWeaponAttackBonuses(request))throw Error('Review the original captured weapon-hit spell bonuses.');return request.weaponHitBonuses?.entries.map(row=>({...structuredClone(row.damage),effectId:row.effectId,spellId:row.spellId,spellName:row.spellName,...(validWeaponMarkCapture(row.capture)?{sourceCategory:'weapon'}:{})}))||[];}
