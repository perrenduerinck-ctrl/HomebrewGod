const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
export function validOptionalBonusProfile(value){
 return plain(value)&&Object.keys(value).every(key=>['version','kind','die'].includes(key))&&value.version===1&&
  ['ability-check','saving-throw'].includes(value.kind)&&Number.isInteger(value.die)&&value.die>=2&&value.die<=100;
}
export function validOptionalBonusRequest(request={}){
 if(request.optionalBonus===undefined)return true;
 return validOptionalBonusProfile(request.optionalBonus)&&request.schemaVersion===4&&request.capabilities?.includes('optional-bonus-v1')&&
  request.concentration===true&&request.maxTargets===1&&request.targets?.length===1&&Boolean(request.targets[0].characterId||request.targets[0].monsterId)&&!request.save&&!request.attack&&
  ['damage','healing','conditions','removesConditions','modifiers','units'].every(key=>Array.isArray(request[key])&&request[key].length===0)&&
  !request.temporaryHp&&!request.entity&&!request.areaPlacement&&!request.riders&&!request.followUps&&!request.forcedMovement&&
  typeof request.sourceActorKey==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(request.sourceActorKey);
}
export function assertOptionalBonusPayment(request,spellId,profile,{slotLevel,sourceActorKey,visibility}={}){
 if(!request||request.kind==='guided')return;
 if(profile===undefined&&request.optionalBonus===undefined)return;
 if(!validOptionalBonusProfile(profile)||!validOptionalBonusRequest(request)||request.optionalBonus?.version!==profile.version||
    request.optionalBonus.kind!==profile.kind||request.optionalBonus.die!==profile.die||request.spellId!==spellId||
    request.slotLevel!==slotLevel||request.sourceActorKey!==sourceActorKey||visibility==='dm')
  throw Error('The one-use spell bonus changed. Review the casting source and effect before casting.');
}
