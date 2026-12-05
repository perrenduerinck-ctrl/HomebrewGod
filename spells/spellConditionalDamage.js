import {isSupportedSpellDice} from './spellDice.js';

export function validConditionalDamageProfile(value){
 return value===undefined||Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(key=>['when','alternateDie'].includes(key))&&value.when==='target-missing-hp'&&Number.isInteger(value.alternateDie)&&value.alternateDie>=2&&value.alternateDie<=100);
}
// Legacy catalog choices remain readable. They execute only when a validated
// preset explicitly declares the alternate die and the two formulas agree.
export function conditionalDamageFormulas(value,profile){
 if(!profile||!validConditionalDamageProfile(profile)||typeof value!=='string')return null;
 const choices=value.trim().split(/\s+or\s+/i);if(choices.length>2)return null;
 const base=choices[0];if(!/\d+d\d+/i.test(base)||!isSupportedSpellDice(base,{allowModifier:true}))return null;
 const alternative=base.replace(/(\d+)d\d+/gi,(_,count)=>count+'d'+profile.alternateDie),same=value=>value.replace(/\s+/g,'').toLowerCase();
 if(!isSupportedSpellDice(alternative,{allowModifier:true})||choices.length===2&&same(choices[1])!==same(alternative))return null;
 return {base,alternative};
}
export function conditionalDamageSpell(spell,profile){
 if(!profile)return spell;
 const copy=structuredClone(spell);
 copy.damage=(copy.damage||[]).map(component=>{
  const next={...component},base=value=>{const formulas=conditionalDamageFormulas(value,profile);if(!formulas)throw Error('Review the spell\'s conditional damage formulas before casting.');return formulas.base;};
  for(const key of ['dice','amount'])if(next[key]!=null)next[key]=base(String(next[key]));
  for(const key of ['atSlotLevel','atCharacterLevel'])if(next[key])next[key]=Object.fromEntries(Object.entries(next[key]).map(([level,value])=>[level,base(String(value))]));
  return next;
 });
 return copy;
}
export function validConditionalDamageCapture(request={}){
 const value=request.conditionalDamage;if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!['when','alternateDie','damage'].includes(key))||!validConditionalDamageProfile({when:value.when,alternateDie:value.alternateDie})||request.areaPlacement||request.damagePool||request.entity||request.forcedMovement||!Array.isArray(request.units)||request.units.length||!Array.isArray(request.damage)||request.damage.length!==1||!Array.isArray(value.damage)||value.damage.length!==1)return false;
 const base=request.damage[0],alternate=value.damage[0],formulas=conditionalDamageFormulas(base?.formula,{when:value.when,alternateDie:value.alternateDie}),same=value=>String(value).replace(/\s+/g,'').toLowerCase();
 return Boolean(formulas&&alternate&&same(alternate.formula)===same(formulas.alternative)&&alternate.damageType===base.damageType&&Number.isSafeInteger(alternate.total)&&alternate.total>=0&&alternate.total<=100000&&Number.isSafeInteger(alternate.criticalBonus??0)&&(alternate.criticalBonus??0)>=0&&(alternate.criticalBonus??0)<=100000&&Array.isArray(alternate.rolls)&&alternate.rolls.length<=100&&alternate.rolls.every(value=>Number.isInteger(value)&&value>=1&&value<=1000));
}
const hpValue=value=>typeof value==='number'&&Number.isSafeInteger(value)?value:typeof value==='string'&&/^\d+$/.test(value.trim())?Number(value.trim()):null;
export function getConditionalDamageState(request,actor={},token={}){
 if(!request.conditionalDamage)return null;
 if(!validConditionalDamageCapture(request))return {needsReview:true,reason:'This saved conditional damage needs DM review before resolving it.'};
 const useToken=Boolean(token.spellForm||token.linkedMonsterId||token.linkedMonster?.id),useCharacter=!useToken&&(Boolean(token.linkedCharacterId)||actor.combat!==undefined),state=useCharacter?actor.combat||{}:useToken?token:actor.currentHp!==undefined||actor.maxHp!==undefined?actor:token;
 const read=(key,legacy)=>Object.hasOwn(state,key)?state[key]:!useCharacter?state.hp?.[legacy]:undefined,current=hpValue(read('currentHp','current')),maximum=hpValue(read('maxHp','maximum'));
 if(current===null||maximum===null||current<0||maximum<1||maximum>1000000||current>maximum)return {needsReview:true,reason:'Set current and maximum target HP before resolving conditional damage.'};
 return {needsReview:false,alternative:current<maximum,reason:current<maximum?'Target is missing HP; use the saved alternate damage roll.':'Target is at full HP; use the saved base damage roll.'};
}
