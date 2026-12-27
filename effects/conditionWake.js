const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
export function normalizeConditionWakeMetadata(spell={}){
 if(spell.wakeActionVersion===undefined&&spell.hitPointPoolVersion===undefined&&!spell.wakeActionNeedsReview)return {};
 return spell.wakeActionVersion===1&&spell.hitPointPoolVersion===1&&!spell.wakeActionNeedsReview?{wakeActionVersion:1,hitPointPoolVersion:1}:{wakeActionNeedsReview:true};
}
export function captureConditionWakeReview(record,room={}){
 if(record?.definitionId!=='unconscious'||record.type!=='condition'||record.spell?.wakeActionVersion!==1||record.spell?.hitPointPoolVersion!==1||record.spell.wakeActionNeedsReview||!id(record.id)||!id(record.targetTokenId)||!id(record.spell.castId)||!/^((characters|monsters):[^/]{1,180})$/.test(record.spell.targetActorKey||'')||!Number.isFinite(record.createdAtMillis)||!Number.isFinite(room.worldTime))throw Error('Choose an active, supported sleep condition before waking a creature.');
 const turn=room.initiativeState||room.initiative||{};
 return {effectId:record.id,createdAtMillis:record.createdAtMillis,castId:record.spell.castId,targetTokenId:record.targetTokenId,targetActorKey:record.spell.targetActorKey,worldTime:room.worldTime,combatActive:turn.combatActive===true,currentCombatantId:turn.currentCombatantId||'',turnCounter:Number(turn.turnCounter)||0};
}
export function assertConditionWakeReview(expected,current){if(!expected||Object.keys(current).some(key=>current[key]!==expected[key])||Object.keys(expected).some(key=>!Object.hasOwn(current,key)))throw Error('The sleep effect, campaign time or turn changed. Review the wake action again.');}
