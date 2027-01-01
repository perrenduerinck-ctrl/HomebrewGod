import {LEVEL_ONE_WEAPON_HIT_PROFILES} from '../data/levelOneWeaponHitProfiles.js';
const canonical=v=>JSON.stringify(v,(_key,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const exact=(value,fields)=>Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===fields.length&&fields.every(field=>Object.hasOwn(value,field)));
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const triggerFields=['version','method','requestId','sourceActorKey','sourceTokenId','targetActorKey','targetTokenId','hitKind','attackType','recordedAtMillis','immediateHitReviewed','originalCostReviewed'];
const externalFields=['version','method','requestId','opportunityId','sourceActorKey','sourceTokenId','targetActorKey','targetTokenId','hitKind','attackType','attackKind','immediateHitReviewed','originalCostReviewed','note'];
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

export function validWeaponHitSpellTrigger(value,profile){
 if(!validWeaponHitSpellProfile(profile)||profile.kind!=='after-hit-spell'||!value||!actorKey(value.sourceActorKey)||!id(value.sourceTokenId)||!(value.targetActorKey===''||actorKey(value.targetActorKey))||!id(value.targetTokenId)||!['hit','critical'].includes(value.hitKind)||!['melee','ranged'].includes(value.attackType)||profile.eligibleAttack==='melee-weapon-or-unarmed'&&value.attackType!=='melee'||value.immediateHitReviewed!==true||value.originalCostReviewed!==true)return false;
 if(value.version===1)return exact(value,triggerFields)&&value.method==='protected-weapon-hit'&&id(value.requestId)&&Number.isSafeInteger(value.recordedAtMillis)&&value.recordedAtMillis>=0;
 return exact(value,externalFields)&&value.version===2&&value.method==='dm-reviewed-hit'&&(value.requestId===''||id(value.requestId))&&id(value.opportunityId)&&value.opportunityId===value.opportunityId.trim()&&actorKey(value.targetActorKey)&&['weapon','unarmed'].includes(value.attackKind)&&(value.attackKind==='weapon'||profile.eligibleAttack==='melee-weapon-or-unarmed'&&value.attackType==='melee')&&typeof value.note==='string'&&value.note.trim().length>=10&&value.note.length<=1000;
}
