import {validSavingThrowCover} from '../combat/savingThrowCover.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
export function validSpellSaveRulesProfile(value){return plain(value)&&Object.keys(value).length===2&&value.version===1&&value.cover==='ignored'&&Object.keys(value).every(k=>['version','cover'].includes(k));}
export function validSpellSaveRulesCapture(request={}){
 if(request.saveRules===undefined)return true;
 return validSpellSaveRulesProfile(request.saveRules)&&request.schemaVersion===4&&request.sourceCollection==='tokens'&&typeof request.sourceActorKey==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(request.sourceActorKey)&&request.save?.ability==='dex'&&!request.attack&&Object.values(request.saveRolls||{}).every(row=>row?.cover?.ignored===true&&validSavingThrowCover(row.cover,'dex'));
}
export function assertSpellSaveRulesPayment(request,spellId,expected,{slotLevel,visibility,sourceActorKey}={}){
 if(!request||request.kind==='guided')return;
 if(expected===undefined&&request.saveRules===undefined)return;
 if(!validSpellSaveRulesProfile(expected)||visibility==='dm'||request.spellId!==spellId||request.slotLevel!==slotLevel||sourceActorKey&&request.sourceActorKey!==sourceActorKey||!validSpellSaveRulesCapture(request)||!request.capabilities?.includes('save-rules-v1'))throw Error('The spell’s saving throw cover rule changed. Review the cast before spending its resource.');
}
