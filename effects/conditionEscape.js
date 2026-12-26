const validId=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
export function captureConditionEscapeReview(record,room={}){
 const spell=record?.spell;
 if(record?.type!=='condition'||!validId(record.id)||!validId(record.targetTokenId)||!['str','dex','con','int','wis','cha'].includes(spell?.escapeCheck)||!Number.isInteger(spell.saveDc)||spell.saveDc<1||spell.saveDc>100||!Number.isFinite(record.createdAtMillis)||!spell.castId||!/^(characters|monsters):[^/]{1,180}$/.test(spell.targetActorKey||''))throw Error('Choose a saved spell condition with an escape check.');
 const turn=room.initiativeState||room.initiative||{};
 return {effectId:record.id,createdAtMillis:record.createdAtMillis,castId:spell.castId,targetTokenId:record.targetTokenId,targetActorKey:spell.targetActorKey,ability:spell.escapeCheck,dc:spell.saveDc,worldTime:Number(room.worldTime)||0,combatActive:turn.combatActive===true,turnCounter:Number(turn.turnCounter)||0,roundNumber:Number(turn.roundNumber)||0,currentCombatantId:turn.currentCombatantId||''};
}
export function assertConditionEscapeReview(expected,current){
 if(!expected||Object.keys(current).some(key=>expected[key]!==current[key])||Object.keys(expected).some(key=>!Object.hasOwn(current,key)))throw Error('The escape condition, turn or campaign time changed. Review the check again before spending an action.');
}
