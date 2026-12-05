const hpNumber=value=>typeof value==='number'&&Number.isSafeInteger(value)?value:typeof value==='string'&&/^\d+$/.test(value.trim())?Number(value.trim()):null;
const isDead=values=>Array.isArray(values)&&values.some(value=>String(typeof value==='string'?value:value?.definitionId||value?.id||'').toLowerCase()==='dead');

export function validStabilizationCapture(request={}){
 if(request.stabilization===undefined)return true;
 return request.stabilization===true&&!request.concentration&&!request.attack&&!request.save&&!request.areaPlacement&&!request.entity&&!request.forcedMovement&&!request.conditionalDamage&&!request.damagePool&&request.damage?.length===0&&request.healing?.length===0&&request.units?.length===0&&!request.temporaryHp&&request.conditions?.length===0&&request.removesConditions?.length===0&&!request.modifiers?.length&&!request.riders?.length;
}

export function getStabilizationState(actor={},token={},decision={}){
 if(token.spellForm)return {eligible:false,needsReview:true,reason:'Resolve stabilization of a transformed creature with the DM before changing its original state.'};
 const monster=Boolean(token.linkedMonsterId||token.linkedMonster?.id),character=Boolean(token.linkedCharacterId)||!monster&&actor.combat!==undefined,state=character?actor.combat||{}:actor.spellcasting||{},hp=character?state:monster?token:actor;
 const current=hpNumber(Object.hasOwn(hp,'currentHp')?hp.currentHp:!character?hp.hp?.current:undefined),maximum=hpNumber(Object.hasOwn(hp,'maxHp')?hp.maxHp:!character?hp.hp?.maximum:undefined);
 if(current===null||maximum===null||current<0||maximum<1||maximum>1000000||current>maximum)return {eligible:false,needsReview:true,reason:'Set current and maximum target HP before resolving stabilization.'};
 if(current!==0)return {eligible:false,needsReview:false,reason:'Stabilization has no effect: the target is above 0 HP.'};
 if(actor.dead===true||state.dead===true||Number(state.deathSaves?.failures)>=3||isDead(state.conditions)||isDead(actor.conditions)||isDead(token.conditions))return {eligible:false,needsReview:false,reason:'Stabilization cannot restore a dead creature.'};
 if(!character&&!monster)return {eligible:false,needsReview:true,reason:'Link the target to a character or monster before recording stabilization.'};
 if(monster&&!['living','dead'].includes(decision.targetLiving))return {eligible:false,needsReview:true,needsLivingReview:true,reason:'Confirm that this monster is still living at 0 HP before stabilizing it.'};
 if(monster&&decision.targetLiving==='dead')return {eligible:false,needsReview:false,reason:'DM confirmed that this creature is dead; stabilization has no effect.'};
 return {eligible:true,needsReview:false,reason:state.stable===true?'The creature is already stable at 0 HP.':'The creature becomes stable at 0 HP; it remains unconscious.',...(monster?{reviewNote:'DM confirmed a living monster at 0 HP.'}:{})};
}

export function stabilizeCreatureState(state){
 state.stable=true;state.deathSaves={successes:0,failures:0};
}

// Keep the marker tied to the same zero-HP episode. Healing must clear it so
// falling to zero later cannot resurrect a stale stable state.
export function reconcileStability(state,{damage=0,currentHp,clearDeathSaves=false}={}){
 if(Object.hasOwn(state,'stable')&&(Number(damage)>0||Number(currentHp)>0))state.stable=false;
 if(clearDeathSaves&&Number(currentHp)>0&&state.deathSaves&&(state.deathSaves.successes||state.deathSaves.failures))state.deathSaves={successes:0,failures:0};
}
