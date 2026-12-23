import {spellTargetIsCaster} from './spellCasterExclusion.js';
export const validSelfOnlyProfile=value=>Boolean(value&&value.version===1&&Object.keys(value).length===1);
export function validSelfOnlyRequest(request={}){
 if(request.selfOnlyVersion===undefined)return true;
 if(request.selfOnlyVersion!==1||!(request.schemaVersion===4||request.schemaVersion===2&&request.temporaryHpPool?.version===1)||!Array.isArray(request.capabilities)||!request.capabilities.includes('self-only-v1')||typeof request.sourceTokenId!=='string'||!request.sourceTokenId||!request.sourceActorKey||!/^(characters|monsters):[^/]{1,180}$/.test(request.sourceActorKey)||!Array.isArray(request.targets)||request.targets.length!==1||!request.targets[0]||typeof request.targets[0]!=='object')return false;
 const target=request.targets[0],character=request.sourceActorKey.startsWith('characters:')?request.sourceActorKey.slice(11):'';
 return spellTargetIsCaster(target,{tokenId:request.sourceTokenId,characterId:character})&&(character?target.characterId===character:target.tokenId===request.sourceTokenId&&'monsters:'+target.monsterId===request.sourceActorKey);
}
export function assertSelfOnlyPayment(request,spellId,profile,{slotLevel,sourceActorKey,visibility}={}){
 if(!request||request.kind==='guided'||profile===undefined&&request.selfOnlyVersion===undefined)return;
 if(!validSelfOnlyProfile(profile)||!validSelfOnlyRequest(request)||request.selfOnlyVersion!==1||request.spellId!==spellId||request.slotLevel!==slotLevel||request.sourceActorKey!==sourceActorKey||visibility==='dm')throw Error('This self-only spell must retain its actual caster as its target.');
}
