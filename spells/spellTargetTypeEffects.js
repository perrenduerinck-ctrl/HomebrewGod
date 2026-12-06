import {SPELL_CREATURE_TYPES,getSpellTargetEligibility} from './spellConditionRules.js';
import {spellDiceRange,validSavedSpellDiceRoll} from './spellDice.js';

const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
export function validSpellTargetTypeEffects(profile){
 if(!plain(profile)||profile.version!==1||Object.keys(profile).some(key=>!['version','rules'].includes(key))||!Array.isArray(profile.rules)||!profile.rules.length||profile.rules.length>4)return false;
 const seen=new Set();return profile.rules.every(row=>{
  if(!plain(row)||Object.keys(row).some(key=>!['creatureTypes','saveMode','maximizeDamage'].includes(key))||!Array.isArray(row.creatureTypes)||!row.creatureTypes.length||row.creatureTypes.length>14||row.saveMode!==undefined&&!['advantage','disadvantage'].includes(row.saveMode)||row.maximizeDamage!==undefined&&row.maximizeDamage!==true||!row.saveMode&&!row.maximizeDamage)return false;
  for(const type of row.creatureTypes){if(!SPELL_CREATURE_TYPES.includes(type)||seen.has(type))return false;seen.add(type);}return true;
 });
}
export function spellTargetTypeRules(request={}){
 const rules=request.rules||{};
 return request.targetTypeEffects&&!rules.allowedCreatureTypes?.length?{...rules,allowedCreatureTypes:SPELL_CREATURE_TYPES.filter(type=>!rules.excludedCreatureTypes?.includes(type))}:rules;
}
export function getSpellTargetTypeState(request,actor={},token={},choice=''){
 if(!request.targetTypeEffects)return {needsReview:false,effects:[],maximizeDamage:false,reason:''};
 if(!validSpellTargetTypeEffects(request.targetTypeEffects))throw Error('Review the saved creature-type spell rules.');
 const eligibility=getSpellTargetEligibility({rules:spellTargetTypeRules(request),actor,token,choice});
 if(eligibility.needsReview||eligibility.eligible===false)return {...eligibility,effects:[],maximizeDamage:false};
 const row=request.targetTypeEffects.rules.find(row=>row.creatureTypes.includes(eligibility.creatureType));
 return {...eligibility,saveMode:row?.saveMode||'normal',maximizeDamage:row?.maximizeDamage===true,effects:row?.saveMode?[{id:'spell-target-type',modifiers:[{kind:'saving-throw',mode:row.saveMode}]}]:[],reason:row?'Target type '+eligibility.creatureType+': '+[row.saveMode?row.saveMode+' on this saving throw':'',row.maximizeDamage?'maximum damage before save and defenses':''].filter(Boolean).join('; ')+'.':''};
}
export function validSpellTargetTypeCapture(request={}){
 if(request.targetTypeEffects===undefined)return !Object.values(request.saveRolls||{}).some(roll=>roll?.targetCreatureType!==undefined);
 return request.schemaVersion===4&&validSpellTargetTypeEffects(request.targetTypeEffects)&&Boolean(request.save)&&!request.attack&&!request.areaPlacement&&!request.entity&&!request.damagePool&&!request.conditionalDamage&&!request.damageChoices&&!request.healing?.length&&!request.temporaryHp&&!request.units?.length&&Array.isArray(request.damage)&&request.damage.length>0&&request.damage.length<=8&&request.damage.every(row=>validSavedSpellDiceRoll(row)&&spellDiceRange(row.formula)?.maximum<=100000)&&Object.values(request.saveRolls||{}).every(roll=>SPELL_CREATURE_TYPES.includes(roll?.targetCreatureType));
}
