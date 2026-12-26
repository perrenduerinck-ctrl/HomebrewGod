import {clearConcentrationForSpell} from '../combat/concentrationChecks.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
export function validSpellSaveEndingProfile(value){return plain(value)&&Object.keys(value).length===2&&value.version===1&&typeof value.conditionId==='string'&&/^[a-z][a-z-]{0,59}$/.test(value.conditionId);}
export function validSpellSaveEndingDefinition(spell,params,presets){
 const conditions=Array.isArray(params.conditions)?params.conditions:[];
 if(conditions.some(row=>row?.damageSave?.saveEndingVersion!==undefined))return false;
 if(params.saveEnding===undefined)return true;
 if(!validSpellSaveEndingProfile(params.saveEnding))return false;
 const condition=conditions.filter(row=>row?.id===params.saveEnding.conditionId);
 return validSpellSaveEndingProfile(params.saveEnding)&&presets.length===1&&presets[0]==='condition-on-save'&&params.maxTargets===1&&Boolean(spell.concentration||spell.targeting?.duration?.concentration)&&condition?.length===1&&condition[0].when==='failed-save'&&condition[0].duration!=='until-removed'&&Boolean(condition[0].repeatSave||condition[0].damageSave)&&!params.area&&!params.terrain&&!params.entity&&!params.followUps;
}
export function validSpellSaveEndingCapture(request={}){
 if(request.saveEnding===undefined)return true;
 const profile=request.saveEnding,conditions=Array.isArray(request.conditions)?request.conditions.filter(row=>row?.id===profile?.conditionId):[];
 return validSpellSaveEndingProfile(profile)&&request.schemaVersion===4&&request.sourceCollection==='tokens'&&actorKey(request.sourceActorKey)&&request.concentration===true&&request.maxTargets===1&&request.targets?.length===1&&request.units?.length===0&&request.save&&!request.attack&&request.damage?.length===0&&request.healing?.length===0&&request.temporaryHp===0&&conditions?.length===1&&conditions[0].when==='failed-save'&&conditions[0].duration!=='until-removed'&&Boolean(conditions[0].repeatSave||conditions[0].damageSave)&&!request.areaPlacement&&!request.terrain&&!request.entity;
}
export function assertSpellSaveEndingPayment(request,spellId,expected,{slotLevel,visibility,sourceActorKey}={}){
 if(!request||request.kind==='guided')return;
 if(expected===undefined&&request.saveEnding===undefined)return;
 if(!validSpellSaveEndingProfile(expected)||visibility==='dm'||request.spellId!==spellId||request.slotLevel!==slotLevel||sourceActorKey&&request.sourceActorKey!==sourceActorKey||!validSpellSaveEndingCapture(request)||request.saveEnding?.conditionId!==expected.conditionId||!request.capabilities?.includes('save-ending-v1'))throw Error('The spell’s successful-save ending rule changed. Review the cast before spending its resource.');
}
export function normalizeSaveEndingMetadata(spell){
 if(spell.saveEndingVersion===undefined&&!spell.saveEndingNeedsReview)return {};
 return spell.saveEndingVersion===1&&!spell.saveEndingNeedsReview?{saveEndingVersion:1}:{saveEndingVersion:null,saveEndingNeedsReview:true};
}
export function finishSaveEnding(state,record){
 const spell=record.spell||{};
 if(spell.saveEndingVersion===undefined)return false;
 if(spell.saveEndingVersion!==1||spell.saveEndingNeedsReview||!actorKey(spell.concentrationActorKey)||spell.sourceActorKey!==spell.concentrationActorKey||!spell.castId||!Number.isFinite(spell.concentrationStartedAtMillis)||spell.concentrationStartedAtMillis<=0)throw Error('The saved successful-save spell ending needs DM review.');
 return clearConcentrationForSpell(state,spell.id,spell.concentrationStartedAtMillis);
}
