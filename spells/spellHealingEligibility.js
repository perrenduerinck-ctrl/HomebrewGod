const deadCondition=values=>Array.isArray(values)&&values.some(value=>String(typeof value==='string'?value:value?.definitionId||value?.id||'').toLowerCase()==='dead');
export function isKnownDeadCreature(actor={},token={}){
 const states=[actor.combat,actor.spellcasting].filter(value=>value&&typeof value==='object');
 return actor.dead===true||token.dead===true||deadCondition(actor.conditions)||deadCondition(token.conditions)||states.some(state=>state.dead===true||Number(state.deathSaves?.failures)>=3||deadCondition(state.conditions));
}

export function getHealingEligibility(actor={},token={},decision={},rules={}){
 if(isKnownDeadCreature(actor,token))return {eligible:false,needsReview:false,reason:'Ordinary healing cannot restore a dead creature.'};
 const creatureType=String(actor.creatureType||actor.type?.type||(typeof actor.type==='string'?actor.type:'')||actor.species?.creatureType||token.creatureType||'').toLowerCase();
 if(rules.healingExcludedCreatureTypes?.includes(creatureType))return {eligible:false,needsReview:false,reason:'This healing spell has no effect on '+creatureType+' creatures.'};
 const character=!token.spellForm&&(Boolean(token.linkedCharacterId)||!token.linkedMonsterId&&!token.linkedMonster?.id&&Boolean(actor.combat)),state=character?actor.combat||{}:token;
 const current=Object.hasOwn(state,'currentHp')?state.currentHp:state.hp?.current,zero=current===0||typeof current==='string'&&/^0+$/.test(current.trim());
 if(!character&&zero){
  if(!['living','dead'].includes(decision.targetLiving))return {eligible:false,needsReview:true,needsLivingReview:true,reason:'Confirm whether this creature is still living at 0 HP before ordinary healing.'};
  if(decision.targetLiving==='dead')return {eligible:false,needsReview:false,reason:'DM confirmed a dead creature; ordinary healing has no effect.'};
  return {eligible:true,needsReview:false,reviewNote:'DM confirmed a living creature at 0 HP.'};
 }
 return {eligible:true,needsReview:false};
}
