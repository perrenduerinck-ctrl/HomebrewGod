import {LEVEL_ONE_WEAPON_HIT_PROFILES} from '../data/levelOneWeaponHitProfiles.js';
import {assertWeaponHitReceipt} from '../combat/weaponHitDamage.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {assertReactionWindowsResolved} from '../combat/reactionWindows.js';
const canonical=v=>JSON.stringify(v,(_key,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const exact=(value,fields)=>Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===fields.length&&fields.every(field=>Object.hasOwn(value,field)));
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
export function validWeaponHitSpellProfile(value){return Boolean(value&&Object.values(LEVEL_ONE_WEAPON_HIT_PROFILES).some(profile=>canonical(value)===canonical(profile)));}
export function validWeaponHitSpellDefinition(spell,profile){
 if(!validWeaponHitSpellProfile(profile)||canonical(LEVEL_ONE_WEAPON_HIT_PROFILES[spell?.id])!==canonical(profile)||spell.level!==1||!/^1 bonus action$/i.test(spell.castingTime||'')||spell.attackType||spell.ritual||spell.concentration!==profile.concentration||spell.targeting?.range?.type!=='self'||spell.targeting?.target?.type!=='self'||spell.targeting.area!==null||spell.targeting.duration?.type!=='timed'||spell.targeting.duration.amount!==1||spell.targeting.duration.unit!=='minute'||spell.targeting.duration.concentration!==profile.concentration||spell.healing?.length||spell.summonForms?.length||spell.healingDice||spell.temporaryHp)return false;
 if((spell.castingTrigger||'')!==(spell.id==='ensnaring-strike'?'immediately after you hit a creature with a weapon':spell.id==='searing-smite'?'immediately after you hit a target with a melee weapon or an unarmed strike':''))return false;
 if((spell.saveAbility||'')!==(profile.initialSave?.ability||'')||(spell.followupSaveAbility||'')!==(profile.periodic?.save?.ability||'')||(spell.followupSaveTiming||'')!==(profile.periodic?.save?'after start-turn fire damage':''))return false;
 const conditions=spell.conditions||[];if(profile.condition?conditions.length!==1||conditions[0].id!==profile.condition||conditions[0].when!=='failed-save'||conditions[0].duration!=='concentration':conditions.length!==0)return false;
 const damage=spell.damage;if(!Array.isArray(damage)||damage.length!==1||damage[0].damageType!==(profile.initialDamage?.damageType||profile.periodic.damageType)||Object.keys(damage[0].atCharacterLevel||{}).length)return false;
 const slots=damage[0].atSlotLevel||{},expected=profile.initialDamage?.dice?{1:profile.initialDamage.dice}:Object.fromEntries(Array.from({length:9},(_,i)=>[i+1,(i+1)+'d6']));return canonical(slots)===canonical(expected);
}
export function getWeaponHitSpellProfile(spell){const profile=LEVEL_ONE_WEAPON_HIT_PROFILES[spell?.id];return profile&&validWeaponHitSpellDefinition(spell,profile)?structuredClone(profile):null;}
export function weaponHitSpellDice(profile,slotLevel,{periodic=false}={}){
 if(!validWeaponHitSpellProfile(profile)||!Number.isInteger(slotLevel)||slotLevel<1||slotLevel>9)throw Error('Review the original hit spell and selected slot.');const damage=periodic?profile.periodic:profile.initialDamage;if(!damage)return null;return{formula:damage.dice||slotLevel+'d6',damageType:damage.damageType,critical:!periodic&&damage.critical==='double-dice'};
}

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
const triggerFields=['version','method','requestId','sourceActorKey','sourceTokenId','targetActorKey','targetTokenId','hitKind','attackType','recordedAtMillis','immediateHitReviewed','originalCostReviewed'];
export function validWeaponHitSpellTrigger(value,profile){return validWeaponHitSpellProfile(profile)&&profile.kind==='after-hit-spell'&&exact(value,triggerFields)&&value.version===1&&value.method==='protected-weapon-hit'&&id(value.requestId)&&actorKey(value.sourceActorKey)&&id(value.sourceTokenId)&&(value.targetActorKey===''||actorKey(value.targetActorKey))&&id(value.targetTokenId)&&['hit','critical'].includes(value.hitKind)&&['melee','ranged'].includes(value.attackType)&&(profile.eligibleAttack!=='melee-weapon-or-unarmed'||value.attackType==='melee')&&Number.isSafeInteger(value.recordedAtMillis)&&value.recordedAtMillis>=0&&value.immediateHitReviewed===true&&value.originalCostReviewed===true;}
export function declareWeaponHitSpell(profile,trigger){if(!validWeaponHitSpellTrigger(trigger,profile))throw Error('Choose the actual eligible recorded hit and review its original attack before casting this spell.');return{version:1,profile:structuredClone(profile),trigger:structuredClone(trigger)};}
export function validWeaponHitSpellDeclaration(event){
 const value=event?.weaponHitSpell;if(value===undefined)return true;
 if(!exact(value,['version','profile','trigger'])||value.version!==1||!validWeaponHitSpellTrigger(value.trigger,value.profile)||canonical(LEVEL_ONE_WEAPON_HIT_PROFILES[event.spellId])!==canonical(value.profile))return false;
 const target=event.targets?.[0],key=target?.characterId?'characters:'+target.characterId:target?.monsterId?'monsters:'+target.monsterId:'';
 return event.kind==='guided'&&event.guided?.schemaVersion===2&&event.guided.duration?.kind==='timed'&&event.guided.duration.seconds===value.profile.durationSeconds&&event.concentration===value.profile.concentration&&Number.isInteger(event.slotLevel)&&event.slotLevel>=1&&event.slotLevel<=9&&event.sourceCollection==='tokens'&&event.sourceActorKey===value.trigger.sourceActorKey&&event.sourceTokenId===value.trigger.sourceTokenId&&event.targets?.length===1&&target.tokenId===value.trigger.targetTokenId&&key===value.trigger.targetActorKey&&!(event.guided.decisions||[]).some(row=>row.outcome==='resolved');
}
