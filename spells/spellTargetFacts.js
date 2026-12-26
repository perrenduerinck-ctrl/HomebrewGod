import {spellTurnReviewReason} from '../effects/spellTurnReviewModel.js';
import {conditionEffects} from '../effects/combatRules.js';
import {conditionEffectMatchesToken} from '../effects/conditionSourceRules.js';
import {getEffectExpirationReason} from '../effects/effectDuration.js';

const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const keys=(value,allowed)=>plain(value)&&Object.keys(value).every(key=>allowed.includes(key));
export function validSpellTargetFactsProfile(value){
 if(value?.version===2)return keys(value,['version','requiresDamagingTarget'])&&value.requiresDamagingTarget===true;
 return keys(value,['version','requiresHearing','metalArmorAdvantage'])&&value.version===1&&(value.requiresHearing===true||value.metalArmorAdvantage===true)&&['requiresHearing','metalArmorAdvantage'].every(key=>value[key]===undefined||value[key]===true);
}
function heardState(actor,token,effectContext){
 const active=[...conditionEffects(actor,token,{inactiveEffectIds:effectContext.inactiveEffectIds||[]}),...(effectContext.effects||[]).filter(effect=>conditionEffectMatchesToken(effect,token)&&(!effectContext.context||!getEffectExpirationReason(effect,effectContext.context)))];
 const deafened=active.filter(effect=>effect.type==='condition'&&(effect.definitionId||effect.id)==='deafened');
 const uncertain=deafened.find(effect=>spellTurnReviewReason(effect,effectContext.context||{}));
 if(uncertain)return {needsReview:true,reason:'Review the deafening effect’s turn ending before deciding whether the target can hear. '+spellTurnReviewReason(uncertain,effectContext.context||{})};
 return deafened.length?{value:false,source:'condition',reason:'The affected creature is deafened and cannot hear the caster.'}:null;
}
export function spellWornMetalArmorState(actor={},token={}){
 // An original character inventory does not establish the transformed body's armor.
 if(token.spellForm||actor.combat?.activeSpellForm||actor.spellcasting?.activeSpellForm)return null;
 const items=actor.equipment?.items;if(!Array.isArray(items))return null;
 const worn=items.filter(item=>item&&item.equipped===true&&item.isContainer!==true&&!item.containerId&&item.isShield!==true&&item.category!=='shield'&&(item.baseArmorClass||item.armorCategory||item.category==='armor'));
 if(!worn.length)return {value:false,source:'equipment',reason:'The saved inventory has no equipped body armor.'};
 if(worn.some(item=>item.armorMaterial==='metal'))return {value:true,source:'equipment',reason:'The saved equipped body armor is explicitly marked as metal.'};
 if(worn.every(item=>item.armorMaterial==='nonmetal'))return {value:false,source:'equipment',reason:'All equipped body armor is explicitly marked as nonmetal.'};
 return null;
}
function resolveFact(name,known,choice){
 if(known?.needsReview)return known;
 const supplied=choice!==undefined;
 if(supplied&&(!keys(choice,['value','reason'])||typeof choice.value!=='boolean'||typeof choice.reason!=='string'||!choice.reason.trim()||choice.reason.length>1000))return {needsReview:true,reason:'Record whether '+name+' and a reason for the DM decision.'};
 if(known){if(supplied&&choice.value!==known.value)return {needsReview:true,reason:'The known '+name+' fact changed. Review the current creature before resolving this spell.'};return {needsReview:false,fact:known};}
 if(!supplied)return {needsReview:true,reason:'The DM must confirm whether '+name+' and record the reason.'};
 return {needsReview:false,fact:{value:choice.value,source:'dm',reason:choice.reason.trim()}};
}
export function getSpellTargetFactsState(profile,{actor={},token={},effectContext={},choices={}}={}){
 if(profile===undefined)return {version:1,eligible:true,needsReview:false,metalArmorAdvantage:false,facts:{},reason:''};
 if(!validSpellTargetFactsProfile(profile))throw Error('This saved spell has invalid target fact rules. Ask the DM to review it.');
 if(profile.version===2){
  if(!keys(choices,['damagedCaster']))throw Error('Choose only the declared damage-trigger fact for this spell.');
  const pending=reason=>({version:2,eligible:null,needsReview:true,metalArmorAdvantage:false,facts:{},reason});
  if(actor.visibility==='dm'||token.visibility==='dm')return pending('Resolve this target through the DM’s private workflow.');
  const result=resolveFact('this visible target just damaged the caster while within the spell’s range',null,choices.damagedCaster);
  if(result.needsReview)return pending(result.reason);
  return {version:2,eligible:result.fact.value,needsReview:false,metalArmorAdvantage:false,facts:{damagedCaster:result.fact},reason:(result.fact.value?'The DM confirmed this spell’s actual damage trigger. ':'This spell has no effect because its actual damage trigger did not occur. ')+result.fact.reason};
 }
 if(!keys(choices,['hearing','metalArmor']))throw Error('Choose only the declared target facts for this spell.');
 if(!profile.requiresHearing&&choices.hearing!==undefined)throw Error('This spell does not declare a hearing requirement.');
 if(!profile.metalArmorAdvantage&&choices.metalArmor!==undefined)throw Error('This spell does not declare a metal-armor benefit.');
 const facts={},pending=reason=>({version:1,eligible:null,needsReview:true,metalArmorAdvantage:false,facts,reason});
 if(actor.visibility==='dm'||token.visibility==='dm')return pending('Resolve this target through the DM’s private workflow.');
 if(profile.requiresHearing){const result=resolveFact('the target can hear the caster (including any silence or sound barrier)',heardState(actor,token,effectContext),choices.hearing);if(result.needsReview)return pending(result.reason);facts.hearing=result.fact;if(!result.fact.value)return {version:1,eligible:false,needsReview:false,metalArmorAdvantage:false,facts,reason:'This spell has no effect because the target cannot hear the caster. '+result.fact.reason};}
 else if(choices.hearing!==undefined)throw Error('This spell does not declare a hearing requirement.');
 let advantage=false;
 if(profile.metalArmorAdvantage){const result=resolveFact('the target wears armor made of metal (a shield alone does not qualify)',spellWornMetalArmorState(actor,token),choices.metalArmor);if(result.needsReview)return pending(result.reason);facts.metalArmor=result.fact;advantage=result.fact.value;}
 else if(choices.metalArmor!==undefined)throw Error('This spell does not declare a metal-armor benefit.');
 return {version:1,eligible:true,needsReview:false,metalArmorAdvantage:advantage,facts,reason:Object.values(facts).map(fact=>fact.reason).join(' ')};
}

export function validSpellTargetFactsCapture(request={}){
 if(request.targetFacts===undefined)return true;
 return ![...Object.values(request.attackRolls||{}),...Object.values(request.saveRolls||{})].some(row=>!validSpellTargetFactsReceipt(request.targetFacts,row?.targetFacts))&&validSpellTargetFactsProfile(request.targetFacts)&&request.schemaVersion===4&&request.sourceCollection==='tokens'&&typeof request.sourceActorKey==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(request.sourceActorKey)&&Array.isArray(request.targets)&&request.targets.length===1&&request.targets[0]?.collection==='tokens'&&Array.isArray(request.units)&&request.units.length===0&&(!request.targetFacts.metalArmorAdvantage||Boolean(request.attack));
}
export function assertSpellTargetFactsPayment(request,spellId,expected,{slotLevel,visibility,sourceActorKey}={}){
 if(!request||request.kind==='guided')return;
 if(expected===undefined&&request.targetFacts===undefined)return;
 const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
 if(!validSpellTargetFactsProfile(expected)||visibility==='dm'||request.spellId!==spellId||request.slotLevel!==slotLevel||sourceActorKey&&request.sourceActorKey!==sourceActorKey||!validSpellTargetFactsCapture(request)||!request.capabilities?.includes('target-facts-v1')||expected.version===2&&!request.capabilities?.includes('target-trigger-facts-v1')||canonical(request.targetFacts)!==canonical(expected))throw Error(expected?.version===2?'The target damage-trigger rules changed. Review the cast before spending its resource.':'The target hearing or armor rules changed. Review the cast before spending its resource.');
}

export function validSpellTargetFactsReceipt(profile,record){
 if(profile?.version===2){
  const fact=record?.facts?.damagedCaster;
  return validSpellTargetFactsProfile(profile)&&keys(record,['version','eligible','needsReview','metalArmorAdvantage','facts','reason','recordedByUid','recordedAtMillis'])&&record.version===2&&typeof record.eligible==='boolean'&&record.needsReview===false&&record.metalArmorAdvantage===false&&typeof record.reason==='string'&&record.reason.trim().length>0&&record.reason.length<=2400&&typeof record.recordedByUid==='string'&&record.recordedByUid.length>0&&record.recordedByUid.length<=180&&!record.recordedByUid.includes('/')&&Number.isSafeInteger(record.recordedAtMillis)&&record.recordedAtMillis>=0&&keys(record.facts,['damagedCaster'])&&keys(fact,['value','source','reason'])&&fact.source==='dm'&&typeof fact.value==='boolean'&&record.eligible===fact.value&&typeof fact.reason==='string'&&fact.reason.trim().length>0&&fact.reason.length<=1000;
 }
 if(!validSpellTargetFactsProfile(profile)||!keys(record,['version','eligible','needsReview','metalArmorAdvantage','facts','reason','recordedByUid','recordedAtMillis'])||record.version!==1||typeof record.eligible!=='boolean'||record.needsReview!==false||typeof record.metalArmorAdvantage!=='boolean'||typeof record.reason!=='string'||!record.reason.trim()||record.reason.length>2400||typeof record.recordedByUid!=='string'||!record.recordedByUid||record.recordedByUid.length>180||record.recordedByUid.includes('/')||!Number.isSafeInteger(record.recordedAtMillis)||record.recordedAtMillis<0||!keys(record.facts,['hearing','metalArmor']))return false;
 for(const [name,fact]of Object.entries(record.facts)){if(!keys(fact,['value','source','reason'])||typeof fact.value!=='boolean'||typeof fact.reason!=='string'||!fact.reason.trim()||fact.reason.length>1000||!(name==='hearing'?['condition','dm']:['equipment','dm']).includes(fact.source)||name==='hearing'&&fact.source==='condition'&&fact.value!==false)return false;}
 if(Boolean(record.facts.hearing)!==Boolean(profile.requiresHearing)||!profile.metalArmorAdvantage&&record.facts.metalArmor!==undefined)return false;
 if(record.eligible===false)return profile.requiresHearing===true&&record.facts.hearing.value===false&&record.metalArmorAdvantage===false;
 return (!profile.requiresHearing||record.facts.hearing.value===true)&&(profile.metalArmorAdvantage?record.facts.metalArmor!==undefined&&record.metalArmorAdvantage===record.facts.metalArmor.value:record.metalArmorAdvantage===false);
}
export function recordSpellTargetFacts(profile,state,userUid,atMillis=Date.now()){
 const receipt={...state,recordedByUid:userUid,recordedAtMillis:atMillis};
 if(!validSpellTargetFactsReceipt(profile,receipt))throw Error('Resolve the current target facts before recording the DM decision.');
 return receipt;
}
