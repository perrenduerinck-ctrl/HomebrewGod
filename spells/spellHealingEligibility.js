import {validSpellTargetRules,getSpellTargetEligibility} from './spellConditionRules.js';
const deadCondition=values=>Array.isArray(values)&&values.some(value=>String(typeof value==='string'?value:value?.definitionId||value?.id||'').trim().toLowerCase()==='dead');
const hpNumber=value=>typeof value==='number'&&Number.isSafeInteger(value)?value:typeof value==='string'&&/^\d+$/.test(value.trim())&&Number.isSafeInteger(Number(value.trim()))?Number(value.trim()):null;
export function getHealingTargetHp(actor={},token={}){
 const character=!token.spellForm&&(Boolean(token.linkedCharacterId)||!token.linkedMonsterId&&!token.linkedMonster?.id&&Boolean(actor.combat)),state=character?actor.combat||{}:token;
 const hasCurrent=Object.hasOwn(state,'currentHp')||!character&&Object.hasOwn(state.hp||{},'current'),hasMaximum=Object.hasOwn(state,'maxHp')||!character&&Object.hasOwn(state.hp||{},'maximum');
 return {character,hasCurrent,hasMaximum,currentHp:hpNumber(Object.hasOwn(state,'currentHp')?state.currentHp:!character?state.hp?.current:undefined),maxHp:hpNumber(Object.hasOwn(state,'maxHp')?state.maxHp:!character?state.hp?.maximum:undefined)};
}
export function isKnownDeadCreature(actor={},token={}){
 const states=[actor.combat,actor.spellcasting].filter(value=>value&&typeof value==='object');
 return actor.dead===true||token.dead===true||deadCondition(actor.conditions)||deadCondition(token.conditions)||states.some(state=>state.dead===true||Number(state.deathSaves?.failures)>=3||deadCondition(state.conditions));
}

export function getHealingEligibility(actor={},token={},decision={},rules={}){
 if(isKnownDeadCreature(actor,token))return {eligible:false,needsReview:false,reason:'Ordinary healing cannot restore a dead creature.'};
 if(!validSpellTargetRules(rules))return {eligible:false,needsReview:true,reason:'Review the saved healing creature restrictions before applying this spell.'};
 let reviewNote='';
 if(rules.healingExcludedCreatureTypes?.length){
  const type=getSpellTargetEligibility({rules:{excludedCreatureTypes:rules.healingExcludedCreatureTypes},actor,token,choice:decision.targetCreatureType||''});
  if(type.needsReview||type.eligible===false)return {...type,eligible:false};
  reviewNote=type.reviewNote||'';
 }
 const hp=getHealingTargetHp(actor,token);
 if(hp.hasCurrent&&(hp.currentHp===null||hp.currentHp<0)||hp.hasMaximum&&(hp.maxHp===null||hp.maxHp<1)||hp.hasCurrent&&hp.hasMaximum&&hp.currentHp>hp.maxHp)return {eligible:false,needsReview:true,reason:'Set known current and maximum HP before ordinary healing.'};
 if(!hp.character&&hp.currentHp===0){
  if(!['living','dead'].includes(decision.targetLiving))return {eligible:false,needsReview:true,needsLivingReview:true,reason:'Confirm this creature is not dead or destroyed before ordinary healing at 0 HP.'};
  if(decision.targetLiving==='dead')return {eligible:false,needsReview:false,reason:'DM confirmed a dead creature; ordinary healing has no effect.'};
  return {eligible:true,needsReview:false,reviewNote:[reviewNote,'DM confirmed this creature is not dead or destroyed at 0 HP.'].filter(Boolean).join(' ')};
 }
 return {eligible:true,needsReview:false,...(reviewNote?{reviewNote}:{})};
}
