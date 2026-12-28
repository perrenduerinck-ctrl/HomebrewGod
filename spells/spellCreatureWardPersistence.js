import {creatureWardsForRecipient} from './spellCreatureWard.js';
import {creatureWardInteraction} from './spellDefenses.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
const reviewError=(code,message)=>Object.assign(Error(message),{code});
export async function readCreatureWardExistingSave(transaction,{db,doc,roomCode,record,actor,token,effects=[],wardSourceCreatureType='',wardExistingAtCast=false,wardExistingReviewNote='',saveAbility=record?.spell?.repeatSave}={}){
 const conditionId=record.definitionId;
 if(!['charmed','frightened','possessed'].includes(conditionId))return {effects:[],notes:[]};
 const wards=creatureWardsForRecipient({actor,token,effects}).filter(effect=>effect.spell.defense.profile.conditions.includes(conditionId));if(!wards.length)return {effects:[],notes:[]};
 const binding=record.timing?.conditionBinding,sourceKey=record.spell?.sourceActorKey||binding?.sourceActorKey,sourceId=record.sourceId;
 if(!/^(characters|monsters):[^/]{1,180}$/.test(sourceKey||'')||!sourceId||binding?.sourceVerified===false)throw Error('Verify the original condition source with the DM before using its creature-ward save benefit.');
 const sourceSnapshot=await transaction.get(doc(db,'rooms',roomCode,'tokens',sourceId));if(!sourceSnapshot.exists())throw Error('The original condition source is unavailable; resolve its ward save with a recorded DM decision.');
 const sourceToken={...sourceSnapshot.data(),id:sourceId},split=sourceKey.indexOf(':'),sourceActorSnapshot=await transaction.get(doc(db,'rooms',roomCode,sourceKey.slice(0,split),sourceKey.slice(split+1)));
 if(!sourceActorSnapshot.exists()||sourceToken.visibility==='dm'||sourceActorSnapshot.data().visibility==='dm'||conditionActorKey(sourceToken)!==sourceKey||sourceToken.spellForm||sourceActorSnapshot.data().combat?.activeSpellForm||sourceActorSnapshot.data().spellcasting?.activeSpellForm)throw Error('The original condition source changed body, identity or visibility. Use a separate recorded DM review.');
 const interactions=wards.map(effect=>creatureWardInteraction(effect.spell.defense.profile,{kind:'existing-condition-save',conditionId,sourceActor:sourceActorSnapshot.data(),sourceToken,sourceCreatureType:wardSourceCreatureType,originalSourceVerified:true}));
 if(interactions.some(row=>row.needsReview))throw reviewError('ward-condition-source-type-required','Confirm the original condition source creature type for this warded save.');
 if(!interactions.some(row=>row.saveAdvantage))return {effects:[],notes:['The original condition source type is outside this creature ward; ordinary save rules apply.',...(wardSourceCreatureType?['DM confirmed original condition source type: '+wardSourceCreatureType+'.']:[])]};
 if(wardExistingAtCast!==true||typeof wardExistingReviewNote!=='string'||!wardExistingReviewNote.trim()||wardExistingReviewNote.length>1000)throw reviewError('ward-existing-condition-review-required','Confirm this actual condition already affected the creature when its ward was cast. The ward grants advantage only on a save the condition already allows; it does not cure the condition or create a new save. Record the DM circumstances.');
 return {effects:[{id:'ward-existing-save-context',type:'buff',modifiers:[{kind:'saving-throw',mode:'advantage',ability:saveAbility}]}],notes:['The creature ward grants advantage against the verified original source; other advantage/disadvantage still cancels normally.','DM existing-condition review: '+wardExistingReviewNote.trim(),...(wardSourceCreatureType?['DM confirmed original condition source type: '+wardSourceCreatureType+'.']:[])]};
}
