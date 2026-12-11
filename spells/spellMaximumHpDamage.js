import {SPELL_MAXIMUM_HP_LIMITS,validSpellMaximumHpEntry} from './spellMaximumHp.js';
import {spellDiceRange} from './spellDice.js';

const record=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const exact=(value,keys)=>record(value)&&Object.keys(value).length===keys.length&&Object.keys(value).every(key=>keys.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&value===value.trim()&&!/[\u0000-\u001f/]/.test(value);
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):/.test(value)&&id(value.slice(value.indexOf(':')+1));
const clock=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1000000000000;
const whole=(value,min,max)=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=min&&value<=max;
const damageTypes=new Set(['acid','bludgeoning','cold','fire','force','lightning','necrotic','piercing','poison','psychic','radiant','slashing','thunder']);
const removalTags=new Set(['disease-removal','maximum-hp-restoration','spell-ending']);
const profileKeys=['version','kind','amountSource','when','damageType','durationSeconds','minimumCurrentHp','minimumMaximumHp','diseaseImmunity','removalTags'];
const captureKeys=['version','profile','castId','spellId','sourceActorKey','startedAtWorldTime','expiresAtWorldTime'];
const empty=value=>value===undefined||Array.isArray(value)&&value.length===0;
const noCharacterScaling=value=>value===undefined||record(value)&&Object.keys(value).length===0;
const sameTable=(one,two)=>record(one)&&record(two)&&Object.keys(one).length===Object.keys(two).length&&Object.keys(one).every(key=>one[key]===two[key]);

// Version 1 is an explicit damage/reduction rule with a 1-HP floor. A lethal maximum
// reduction, current/max increase, or permanent effect needs another profile.
export function validMaximumHpDamageProfile(profile){
  return exact(profile,profileKeys)&&profile.version===1&&profile.kind==='reduction'&&
    profile.amountSource==='damage-taken'&&profile.when==='failed-save'&&
    damageTypes.has(profile.damageType)&&whole(profile.durationSeconds,1,86400)&&
    profile.minimumCurrentHp===1&&profile.minimumMaximumHp===1&&
    ['prevents-spell','not-applicable'].includes(profile.diseaseImmunity)&&
    Array.isArray(profile.removalTags)&&profile.removalTags.length<=removalTags.size&&
    new Set(profile.removalTags).size===profile.removalTags.length&&profile.removalTags.every(tag=>removalTags.has(tag));
}

export function validMaximumHpDamageDefinition(spell,profile){
  if(!record(spell)||!validMaximumHpDamageProfile(profile)||!whole(spell.level,1,9)||
    spell.concentration||spell.targeting?.duration?.concentration||spell.attack||spell.attackType||spell.targeting?.attack||
    spell.targeting?.target?.type!=='creature'||spell.targeting.area||spell.targeting.duration?.type!=='instantaneous'||
    spell.duration!==undefined&&!/^instantaneous$/i.test(String(spell.duration))||
    !['str','dex','con','int','wis','cha'].includes(spell.targeting.save?.ability)||!['none','half'].includes(spell.targeting.save?.success)||
    !['touch','distance'].includes(spell.targeting.range?.type)||
    spell.targeting.range.type==='distance'&&!(typeof spell.targeting.range.feet==='number'&&Number.isFinite(spell.targeting.range.feet)&&spell.targeting.range.feet>0)||
    !Array.isArray(spell.damage)||spell.damage.length!==1||!empty(spell.healing)||!empty(spell.conditions))return false;
  const component=spell.damage[0],table=component?.atSlotLevel;
  if(component?.damageType!==profile.damageType||!noCharacterScaling(component.atCharacterLevel)||!record(table)||
    !Object.hasOwn(table,String(spell.level))||Object.entries(table).some(([key,formula])=>{
      const range=spellDiceRange(formula);
      // A vulnerability can double the roll; retain room within the shared
      // adjustment bound rather than creating an unresolvable paid result.
      return !/^[1-9]$/.test(key)||Number(key)<spell.level||!range||range.minimum<0||range.maximum>SPELL_MAXIMUM_HP_LIMITS.adjustment/2;
    }))return false;
  if(spell.effects!==undefined&&(!Array.isArray(spell.effects)||spell.effects.filter(row=>row?.type==='damage').length>1||spell.effects.some(row=>{
    if(row?.type==='saving-throw')return row.ability!==spell.targeting.save.ability||row.success!==spell.targeting.save.success;
    return row?.type!=='damage'||row.damageType!==component.damageType||!sameTable(row.atSlotLevel,table)||!noCharacterScaling(row.atCharacterLevel);
  })))return false;
  return true;
}

export function captureMaximumHpDamage(profile,{castId,spellId,sourceActorKey,worldTime}={}){
  if(!validMaximumHpDamageProfile(profile)||!id(castId)||!id(spellId)||!actorKey(sourceActorKey)||!clock(worldTime)||!clock(worldTime+profile.durationSeconds)){
    throw Error('Maximum-HP damage needs supported saved rules, a linked caster and the actual campaign time.');
  }
  return {version:1,profile:structuredClone(profile),castId,spellId,sourceActorKey,startedAtWorldTime:worldTime,expiresAtWorldTime:worldTime+profile.durationSeconds};
}

export function validMaximumHpDamageCapture(value){
  return exact(value,captureKeys)&&value.version===1&&validMaximumHpDamageProfile(value.profile)&&
    id(value.castId)&&id(value.spellId)&&actorKey(value.sourceActorKey)&&clock(value.startedAtWorldTime)&&
    clock(value.expiresAtWorldTime)&&value.expiresAtWorldTime===value.startedAtWorldTime+value.profile.durationSeconds;
}

// damageTaken is after the save and resistance/immunity/vulnerability, before
// temporary HP. The caller retains that amount for concentration and damage
// triggers. Prevented HP loss never becomes healing and never changes that roll.
export function maximumHpDamageImpact(profile,{damageTaken,damageType,outcome,currentHp,maxHp,temporaryHp=0,diseaseImmune}={}){
  if(!validMaximumHpDamageProfile(profile)||damageType!==profile.damageType||
    !['failed-save','saved','skip'].includes(outcome)||
    !whole(damageTaken,0,SPELL_MAXIMUM_HP_LIMITS.adjustment)||
    !whole(maxHp,1,SPELL_MAXIMUM_HP_LIMITS.maximum)||!whole(currentHp,0,maxHp)||
    !whole(temporaryHp,0,SPELL_MAXIMUM_HP_LIMITS.maximum)||outcome==='skip'&&damageTaken!==0){
    throw Error('Review the saved maximum-HP damage, save outcome and current physical HP pool.');
  }
  // A disease-removal recovery tag does not itself mean disease immunity blocks
  // a spell. This rule is explicit in the saved profile, independently of its name.
  if(profile.diseaseImmunity==='prevents-spell'){
    if(typeof diseaseImmune!=='boolean')throw Error('The DM must review this target’s disease immunity before resolving the spell.');
    if(diseaseImmune)damageTaken=0;
  }
  const absorbed=Math.min(temporaryHp,damageTaken);
  const damageToHp=damageTaken-absorbed;
  const nextHp=currentHp===0?0:Math.max(profile.minimumCurrentHp,currentHp-damageToHp);
  const hitPointLoss=currentHp-nextHp;
  return {damageTaken,absorbed,damageToHp,hitPointLoss,nextHp,temporaryHp:temporaryHp-absorbed,
    unappliedHpDamage:damageToHp-hitPointLoss,
    maximumReduction:outcome==='failed-save'?damageTaken:0};
}

export function maximumHpDamageEntry(capture,{effectId,damageTaken,outcome,damageType}={}){
  if(!validMaximumHpDamageCapture(capture)||!id(effectId)||damageType!==capture.profile.damageType||
    !['failed-save','saved','skip'].includes(outcome)||!whole(damageTaken,0,SPELL_MAXIMUM_HP_LIMITS.adjustment)||
    outcome==='skip'&&damageTaken!==0){
    throw Error('Review this cast’s exact maximum-HP reduction before applying it.');
  }
  if(outcome!=='failed-save'||damageTaken===0)return null;
  const entry={id:effectId,castId:capture.castId,spellId:capture.spellId,sourceActorKey:capture.sourceActorKey,
    kind:'reduction',amount:damageTaken,startsAtWorldTime:capture.startedAtWorldTime,
    expiresAtWorldTime:capture.expiresAtWorldTime,removalTags:structuredClone(capture.profile.removalTags)};
  if(!validSpellMaximumHpEntry(entry))throw Error('The maximum-HP reduction needs DM review.');
  return entry;
}
