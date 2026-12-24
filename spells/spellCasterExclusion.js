import {validSpellFollowUpCapture} from './spellFollowUps.js';
// Character aliases represent one creature. Monster tokens can share a template
// while remaining separate creatures on the map.
export function spellTargetIsCaster(target={},caster={}) {
  const targetId=target.tokenId||target.id, casterId=caster.tokenId||caster.id;
  if(targetId&&casterId&&targetId===casterId)return true;
  const targetCharacter=target.characterId||target.linkedCharacterId||'';
  const casterCharacter=caster.characterId||caster.linkedCharacterId||'';
  return Boolean(targetCharacter&&casterCharacter&&targetCharacter===casterCharacter);
}

const sourceKey=value=>typeof value==='string'&&/^(characters|monsters|token):[^/]{1,180}$/.test(value);
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');

export function validSpellCasterExclusionCapture(request={}) {
  if(request.casterExclusionVersion===undefined)return true;
  if(request.casterExclusionVersion!==1||request.schemaVersion!==4||!sourceKey(request.sourceActorKey)||
     !id(request.sourceTokenId)||!Array.isArray(request.targets)||!request.targets.length&&!(request.followUps?.version===1&&validSpellFollowUpCapture(request)))return false;
  const characterId=request.sourceActorKey.startsWith('characters:')?request.sourceActorKey.slice(11):'';
  return request.targets.every(target=>id(target?.tokenId)&&!spellTargetIsCaster(target,{tokenId:request.sourceTokenId,characterId}));
}

export function assertSpellCasterExclusionPayment(request,spell,{slotLevel,visibility,sourceActorKey}={}) {
  if(!request||request.kind==='guided')return;
  if(!spell.excludeCaster&&request.casterExclusionVersion===undefined)return;
  if(!spell.excludeCaster||visibility==='dm'||request.spellId!==spell.id||request.slotLevel!==slotLevel||
     request.sourceActorKey!==sourceActorKey||request.casterExclusionVersion!==1||
     !validSpellCasterExclusionCapture(request)||!request.capabilities?.includes('caster-exclusion-v1'))
    throw Error('The spell caster exclusion or source changed. Review the targets before casting.');
}
