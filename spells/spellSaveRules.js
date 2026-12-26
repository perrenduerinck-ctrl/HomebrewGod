import {validSavingThrowCover} from '../combat/savingThrowCover.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
export function validSpellSaveRulesProfile(value){
 if(!plain(value))return false;
 if(value.version===1)return Object.keys(value).length===2&&value.cover==='ignored'&&Object.keys(value).every(k=>['version','cover'].includes(k));
 return value.version===2&&Object.keys(value).length===2&&Array.isArray(value.automaticSuccessConditions)&&value.automaticSuccessConditions.length===1&&value.automaticSuccessConditions[0]==='deafened';
}
export function validSpellSaveRulesCapture(request={}){
 const rolls=Object.values(request.saveRolls||{});
 if(request.saveRules===undefined)return !rolls.some(row=>row?.mode==='automatic-success');
 if(!validSpellSaveRulesProfile(request.saveRules)||request.schemaVersion!==4||request.sourceCollection!=='tokens'||typeof request.sourceActorKey!=='string'||!/^(characters|monsters):[^/]{1,180}$/.test(request.sourceActorKey)||request.attack)return false;
 if(request.saveRules.version===1)return request.save?.ability==='dex'&&rolls.every(row=>row?.mode!=='automatic-success'&&row?.cover?.ignored===true&&validSavingThrowCover(row.cover,'dex'));
 return request.save?.ability==='wis'&&rolls.every(row=>row?.mode!=='automatic-success'||row.automaticSuccessCondition==='deafened');
}
export function assertSpellSaveRulesPayment(request,spellId,expected,{slotLevel,visibility,sourceActorKey}={}){
 if(!request||request.kind==='guided')return;
 if(expected===undefined&&request.saveRules===undefined)return;
 if(!validSpellSaveRulesProfile(expected)||visibility==='dm'||request.spellId!==spellId||request.slotLevel!==slotLevel||sourceActorKey&&request.sourceActorKey!==sourceActorKey||!validSpellSaveRulesCapture(request)||request.saveRules?.version!==expected.version||!request.capabilities?.includes('save-rules-v'+expected.version))throw Error('The spell’s saving throw '+(expected?.version===1?'cover rule':'automatic-success rule')+' changed. Review the cast before spending its resource.');
}
