import {validWeaponHitSpellProfile,validWeaponHitSpellDefinition,getWeaponHitSpellProfile,weaponHitSpellDice,validWeaponHitSpellTrigger} from './spellWeaponHitSpellProfile.js';
export {validWeaponHitSpellProfile,validWeaponHitSpellDefinition,getWeaponHitSpellProfile,weaponHitSpellDice,validWeaponHitSpellTrigger} from './spellWeaponHitSpellProfile.js';
import {LEVEL_ONE_WEAPON_HIT_PROFILES} from '../data/levelOneWeaponHitProfiles.js';
import {assertWeaponHitReceipt} from '../combat/weaponHitDamage.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {assertReactionWindowsResolved} from '../combat/reactionWindows.js';
const canonical=v=>JSON.stringify(v,(_key,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const exact=(value,fields)=>Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===fields.length&&fields.every(field=>Object.hasOwn(value,field)));
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);




// Capture a real protected attack, rather than creating a hit from selecting a
// creature on the map. Payment/UI/persistence will bind this reviewed trigger.
export function captureWeaponHitSpellTrigger({profile,room,request,sourceActorKey,sourceToken,targetToken,immediateHitReviewed,originalCostReviewed}={}){
 if(!validWeaponHitSpellProfile(profile)||profile.kind!=='after-hit-spell')throw Error('This spell is prepared before its next hit, not cast after one.');
 if(immediateHitReviewed!==true||originalCostReviewed!==true)throw Error('Review the actual immediately preceding hit and its original attack cost.');
 if(!request||request.status!=='pending'||request.attackCategory!=='weapon'||!['melee','ranged'].includes(request.attack?.type)||!request.weaponDamage&&!request.weaponCantrip)throw Error('Choose the actual recorded weapon hit before its damage is resolved. Already-resolved or unarmed hits need a separate recorded DM workflow.');
 if(profile.eligibleAttack==='melee-weapon-or-unarmed'&&request.attack.type!=='melee')throw Error('This spell requires the actual melee weapon or unarmed hit.');
 if(!id(sourceToken?.id)||!id(targetToken?.id)||[sourceToken,targetToken].some(t=>t.visibility==='dm'||t.collection==='dmTokens'||t.type==='object'||t.sourceType==='object'||t.linkedObjectId||t.guidedCompanion)||conditionActorKey(sourceToken)!==sourceActorKey||request.sourceTokenId!==sourceToken.id||request.sourceActorKey!==undefined&&request.sourceActorKey!==sourceActorKey)throw Error('Review the original public attacker and physical target.');
 const target=request.targets?.[0],key=target?.characterId?'characters:'+target.characterId:target?.monsterId?'monsters:'+target.monsterId:'';if(request.targets?.length!==1||target.tokenId!==targetToken.id||key!==conditionActorKey(targetToken))throw Error('This spell must affect the actual creature just hit.');
 const roll=request.attackRolls?.[targetToken.id];if(!['hit','critical'].includes(roll?.outcome))throw Error('A miss or unrolled attack cannot trigger this spell.');if(!Number.isSafeInteger(roll.recordedAtMillis)||roll.recordedAtMillis<0)throw Error('Review the actual recorded hit time; older attacks use the separate DM workflow.');const at=sourceActorKey.indexOf(':');assertReactionWindowsResolved(room,sourceActorKey.slice(0,at),sourceActorKey.slice(at+1),request);assertWeaponHitReceipt(room,request,{sourceActorKey});
 return{version:1,method:'protected-weapon-hit',requestId:request.id,sourceActorKey,sourceTokenId:sourceToken.id,targetActorKey:key,targetTokenId:targetToken.id,hitKind:roll.outcome,attackType:request.attack.type,recordedAtMillis:roll.recordedAtMillis,immediateHitReviewed:true,originalCostReviewed:true};
}

export function declareWeaponHitSpell(profile,trigger){if(!validWeaponHitSpellTrigger(trigger,profile))throw Error('Choose the actual eligible recorded hit and review its original attack before casting this spell.');return{version:1,profile:structuredClone(profile),trigger:structuredClone(trigger)};}
export function validWeaponHitSpellDeclaration(event){
 const value=event?.weaponHitSpell;if(value===undefined)return true;
 if(!exact(value,['version','profile','trigger'])||value.version!==1||!validWeaponHitSpellTrigger(value.trigger,value.profile)||canonical(LEVEL_ONE_WEAPON_HIT_PROFILES[event.spellId])!==canonical(value.profile))return false;
 const target=event.targets?.[0],key=target?.characterId?'characters:'+target.characterId:target?.monsterId?'monsters:'+target.monsterId:'';
 return event.kind==='guided'&&event.guided?.schemaVersion===2&&event.guided.duration?.kind==='timed'&&event.guided.duration.seconds===value.profile.durationSeconds&&event.concentration===value.profile.concentration&&Number.isInteger(event.slotLevel)&&event.slotLevel>=1&&event.slotLevel<=9&&event.sourceCollection==='tokens'&&event.sourceActorKey===value.trigger.sourceActorKey&&event.sourceTokenId===value.trigger.sourceTokenId&&event.targets?.length===1&&target.tokenId===value.trigger.targetTokenId&&key===value.trigger.targetActorKey&&!(event.guided.decisions||[]).some(row=>row.outcome==='resolved');
}
