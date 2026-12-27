import {validCharmProfile,charmConditions,charmLinkedTargets} from './spellCharmProfile.js';
export {validCharmProfile,charmConditions,charmLinkedTargets} from './spellCharmProfile.js';
import {baseSpellDurationSeconds} from './spellDuration.js';
import {getSpellTargetEligibility} from './spellConditionRules.js';
import {conditionActorKey,conditionEffectMatchesToken} from '../effects/conditionSourceRules.js';
import {conditionEffects} from '../effects/combatRules.js';
import {validSocialCheckScope} from './spellSocialInfluence.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const only=(value,keys)=>plain(value)&&Object.keys(value).length===keys.length&&Object.keys(value).every(key=>keys.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const equal=(a,b)=>JSON.stringify(a,(_key,value)=>plain(value)?Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b))):value)===JSON.stringify(b,(_key,value)=>plain(value)?Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b))):value);
export function validCharmDefinition(spell={},profile,conditions){
 return validCharmProfile(profile)&&Number(spell.level)===1&&/^1 action$/i.test(spell.castingTime||'')&&spell.targeting?.range?.type==='distance'&&spell.targeting.range.feet===30&&spell.targeting?.save?.ability==='wis'&&spell.targeting.save.success==='none'&&!spell.targeting?.attack&&!spell.concentration&&!spell.targeting?.duration?.concentration&&baseSpellDurationSeconds(spell)===profile.durationSeconds&&!spell.damage?.length&&!spell.healing?.length&&equal(conditions,charmConditions());
}
export function validCharmPreset(spell,params,presets,conditions){
 const profile=params?.charm;return validCharmDefinition(spell,profile,conditions)&&equal(presets,['condition-on-save'])&&Object.keys(params).every(key=>['charm','conditions','allowedCreatureTypes','abilityScoreLimit','maxTargets','targetLimit','targets','linkedTargets','manualRules'].includes(key))&&params.maxTargets===24&&equal(params.targetLimit,{version:1})&&equal(params.targets,{baseCount:1,baseLevel:1,perSlot:1})&&equal(params.linkedTargets,charmLinkedTargets(profile))&&equal(params.allowedCreatureTypes,[profile.creatureType])&&(profile.maximumIntelligence===null?params.abilityScoreLimit===undefined:equal(params.abilityScoreLimit,{ability:'int',maximum:profile.maximumIntelligence}));
}
function creature(token={},actor={}){
 const key=conditionActorKey(token);if(!id(token.id)||!/^((characters|monsters):[^/]{1,180})$/.test(key)||token.visibility==='dm'||actor.visibility==='dm'||token.collection==='dmTokens'||token.spellForm||actor.combat?.activeSpellForm||actor.spellcasting?.activeSpellForm||token.type==='object'||token.sourceType==='object'||token.linkedObjectId||Boolean(token.linkedCharacterId)&&Boolean(token.linkedMonsterId||token.linkedMonster?.id))throw Error('Use the actual public creature in its original body for this charm. Private or unusual bodies need a recorded DM resolution.');return key;
}
function activeConditions(actor,token,effects,inactiveEffectIds){const inactive=new Set(inactiveEffectIds);return new Set([...conditionEffects(actor,token,{inactiveEffectIds}),...effects.filter(effect=>!inactive.has(effect.id)&&conditionEffectMatchesToken(effect,token))].filter(effect=>effect.type==='condition').map(effect=>effect.definitionId||effect.id));}
function fact(label,choice,known){
 if(choice!==undefined&&(!only(choice,['value','reason'])||typeof choice.value!=='boolean'||typeof choice.reason!=='string'||!choice.reason.trim()||choice.reason.length>1000))throw Error('Record whether '+label+' and the actual DM reason.');
 if(known){if(choice&&choice.value!==known.value)throw Error('The known '+label+' fact changed. Review this charm again.');return known;}
 if(!choice)throw Error('The DM must confirm whether '+label+'.');return {value:choice.value,source:'dm',reason:choice.reason.trim()};
}
export function reviewCharmTarget(profile,{actor={},token={},sourceActor={},sourceToken={},effects=[],sourceEffects=[],inactiveEffectIds=[],sourceInactiveEffectIds=[],choices={}}={}){
 if(!validCharmProfile(profile)||!plain(choices)||Object.keys(choices).some(key=>!['targetCreatureType','targetAbilityScore','casterSight','targetSight','hearing','fighting'].includes(key))||![effects,sourceEffects,inactiveEffectIds,sourceInactiveEffectIds].every(rows=>Array.isArray(rows)&&rows.length<=100))throw Error('Review only this charm’s declared creature and sensory facts.');
 const sourceActorKey=creature(sourceToken,sourceActor),targetActorKey=creature(token,actor),rules={allowedCreatureTypes:[profile.creatureType],...(profile.maximumIntelligence===null?{}:{abilityScoreLimit:{ability:'int',maximum:profile.maximumIntelligence}})},eligibility=getSpellTargetEligibility({rules,actor,token,choice:choices.targetCreatureType||'',abilityScoreChoice:choices.targetAbilityScore??null});
 if(eligibility.needsReview)throw Error(eligibility.reason);
 const targetConditions=activeConditions(actor,token,effects,inactiveEffectIds),sourceConditions=activeConditions(sourceActor,sourceToken,sourceEffects,sourceInactiveEffectIds),facts={};
 const result=(eligible,reason)=>({version:1,sourceActorKey,sourceTokenId:sourceToken.id,targetActorKey,targetTokenId:token.id,eligible,reason,creatureType:eligibility.creatureType,intelligence:eligibility.abilityScore??null,saveAdvantage:Boolean(facts.fighting?.value),facts});
 if(!eligibility.eligible)return result(false,eligibility.reason);
 const blocked=(name,condition)=>condition?{value:false,source:'condition',reason:'An active '+condition+' condition prevents '+name+'.'}:undefined;
 facts.casterSight=fact('the original caster can see this target',choices.casterSight,blocked('the caster seeing this target',sourceConditions.has('blinded')?'blinded':''));if(!facts.casterSight.value)return result(false,facts.casterSight.reason);
 if(profile.requiresTargetSight){facts.targetSight=fact('this target can see the original caster',choices.targetSight,blocked('the target seeing its caster',targetConditions.has('blinded')?'blinded':''));if(!facts.targetSight.value)return result(false,facts.targetSight.reason);}else if(choices.targetSight!==undefined)throw Error('This charm does not require the target to see the caster.');
 if(profile.requiresTargetHearing){facts.hearing=fact('this target can hear the original caster',choices.hearing,blocked('the target hearing its caster',targetConditions.has('deafened')?'deafened':''));if(!facts.hearing.value)return result(false,facts.hearing.reason);}else if(choices.hearing!==undefined)throw Error('This charm does not require target hearing.');
 if(profile.fightingSaveAdvantage)facts.fighting=fact('the caster or companions are fighting this target',choices.fighting);else if(choices.fighting!==undefined)throw Error('This charm has no fighting-based save advantage.');
 return result(true,Object.values(facts).map(row=>row.reason).join(' '));
}
export function charmSaveEffects(review){
 if(!review||review.version!==1||review.eligible!==true||typeof review.saveAdvantage!=='boolean')throw Error('Review charm eligibility before making its save.');
 return review.saveAdvantage?[{id:'charm-fighting-save',name:'Fighting the caster or companions',type:'buff',modifiers:[{kind:'saving-throw',mode:'advantage',ability:'wis'}]}]:[];
}
export function charmEndingDecision(profile,{cause,note,awarenessRecorded=false}={}){
 if(!validCharmProfile(profile)||!['caster-harm','companion-harm','duration','dispel','dm-correction'].includes(cause)||typeof note!=='string'||!note.trim()||note.length>1000||profile.awarenessOnEnd&&awarenessRecorded!==true)throw Error(profile?.awarenessOnEnd?'Record the actual charm ending and confirm the target’s awareness was handled by the DM.':'Record the actual charm ending and its DM reason.');
 return {version:1,cause,note:note.trim(),awarenessRecorded:profile.awarenessOnEnd?true:false};
}
export function charmSocialBenefit({record,sourceToken,targetToken}={}){
 const profile=record?.spell?.charm?.profile;if(!validCharmProfile(profile)||record?.type!=='condition'||record.definitionId!=='charmed'||record.spell?.charm?.version!==1||record.spell.charmNeedsReview||record.spell.sourceActorKey!==creature(sourceToken)||record.spell.targetActorKey!==creature(targetToken)||record.spell.sourceActorKey.startsWith('monsters:')&&record.sourceId!==sourceToken.id||!conditionEffectMatchesToken(record,targetToken))throw Error('This charm’s original source, recipient or rules changed.');
 const scope={version:1,ability:'cha',targetTokenId:targetToken.id,targetActorKey:record.spell.targetActorKey};if(!validSocialCheckScope(scope))throw Error('Review the actual charm recipient.');
 return {id:record.id+':charmer-check',name:record.name||'Charmed creature',type:'buff',modifiers:[{kind:'scoped-ability-check',mode:'advantage',ability:'cha'}],spell:{socialCheck:scope}};
}
