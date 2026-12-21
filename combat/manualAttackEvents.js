import {finishActivatedRider} from '../spells/spellRiderActivation.js';
import {chargedProjectileAttackEffects} from '../spells/chargedProjectiles.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {getSpellTargetFactsState,recordSpellTargetFacts} from '../spells/spellTargetFacts.js';
import {readRepeatAttackEffects,repeatAttackProximity,repeatAttackRollNote} from '../spells/spellRepeatAttackSource.js';
import {assertCharmedHarmAllowed} from '../effects/conditionSourceRules.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {getAttackRollContext} from './attackRolls.js';

const play=(entry)=>entry.kind==='characters'?(entry.value.combat||={}):(entry.value.spellcasting||={});
// A manually supplied hit/miss is an external attack event, not a bypass around
// next-attack effects. Its acknowledgment, effect consumption and HP commit in
// the caller's single transaction. Previously recorded rolls are left intact.
export async function prepareManualAttackEvents(transaction,{db,doc,roomCode,userUid,request,decisions,sourceKind,sourceActorId,sourceToken,tokenEntries,actors,extraTokens,deletes,context}) {
 if(!request.attack)return;
 const readAttackEffects=request.repeatAction?readRepeatAttackEffects:readCombatEffectContext,source=actors.get(sourceKind+':'+sourceActorId),ownContext=await readAttackEffects(transaction,{db,doc,roomCode,token:{...sourceToken,id:request.sourceTokenId},context}),own=[...ownContext.effects,...chargedProjectileAttackEffects(request)];
 const used=new Set(),targetEffects=new Map();
 for(const entry of tokenEntries)targetEffects.set(entry.id,await readAttackEffects(transaction,{db,doc,roomCode,token:{...entry.token,id:entry.id},context}));
 const conditionTokens=[{...sourceToken,id:request.sourceTokenId},...tokenEntries.map(entry=>({...entry.token,id:entry.id}))];
 for(const row of ownContext.conditionSources)if(row.sourceId&&!row.sourceActorKey&&!conditionTokens.some(token=>token.id===row.sourceId)){const snap=await transaction.get(doc(db,'rooms',roomCode,'tokens',row.sourceId));if(snap.exists())conditionTokens.push({...snap.data(),id:row.sourceId});}
 const units=request.units.length?request.units:request.targets.map(t=>({id:t.tokenId,targetId:t.tokenId}));
 for(const unit of units){
  if(request.attackRolls?.[unit.id])continue;
  const outcome=decisions[unit.id]?.outcome;if(!['hit','critical','miss'].includes(outcome))continue;
  const entry=tokenEntries.find(t=>t.id===unit.targetId);if(!entry)throw new Error('An attack target no longer exists.');
  const targetKey=entry.token.linkedCharacterId?'characters:'+entry.token.linkedCharacterId:(entry.token.linkedMonsterId||entry.token.linkedMonster?.id)?'monsters:'+(entry.token.linkedMonsterId||entry.token.linkedMonster.id):'';
  const ownActive=own.filter(e=>!used.has(e.id)),targetActive=targetEffects.get(entry.id).effects.filter(e=>!used.has(e.id));
  const targetFacts=getSpellTargetFactsState(request.targetFacts,{actor:actors.get(targetKey)?.value||{},token:{...entry.token,id:entry.id},effectContext:{...targetEffects.get(entry.id),context},choices:decisions[unit.id]?.targetFacts||{}});if(targetFacts.needsReview)throw Error(targetFacts.reason);if(targetFacts.eligible===false)continue;
  if(targetFacts.metalArmorAdvantage&&decisions[unit.id]?.acknowledgeTargetFacts!==true)throw Error('Confirm that the external attack used this target’s metal-armor advantage, including any cancellation by disadvantage.');
  const armorEffect=targetFacts.metalArmorAdvantage?[{id:'target-metal-armor',type:'buff',modifiers:[{kind:'attack-roll',mode:'advantage'}]}]:[];
  const info=getAttackRollContext({timingContext:context,attacker:source.value,target:actors.get(targetKey)?.value||{},attackerToken:{...sourceToken,id:request.sourceTokenId},targetToken:{...entry.token,id:entry.id},attackerEffects:[...ownActive,...armorEffect],targetEffects:targetActive,attackerConditionSources:ownContext.conditionSources,attackerInactiveEffectIds:ownContext.inactiveEffectIds,targetInactiveEffectIds:targetEffects.get(entry.id).inactiveEffectIds,tokens:conditionTokens,category:request.attackCategory||'spell',withinFiveFeet:repeatAttackProximity(request),rangedAttack:request.attack.type==='ranged'});
  if(info.timingReview)throw Error('Resolve this attack effect’s turn ending with the DM before recording the attack. '+info.timingReview);
  const charmReviewNote=assertCharmedHarmAllowed(info.charmRestriction,decisions[unit.id]?.conditionReview);
  if((info.consumeEffectIds.length||info.bonusDice.length)&&decisions[unit.id]?.acknowledgeModifiers!==true)throw new Error('Confirm that this external attack used its next-attack and extra-die effects, or record an attack roll first.');
  for(const effect of [...ownActive,...targetActive].filter(e=>info.consumeEffectIds.includes(e.id))){
   finishActivatedRider(play(source),effect);
   used.add(effect.id);deletes.set(effect.id,doc(db,'rooms',roomCode,'effects',effect.id));
   const key=effect.spell?.targetActorKey;if(key&&!actors.has(key)){const split=key.indexOf(':'),kind=key.slice(0,split),id=key.slice(split+1);if(!['characters','monsters'].includes(kind)||!id)throw new Error('Invalid attack-effect owner.');const ref=doc(db,'rooms',roomCode,kind,id),snap=await transaction.get(ref);if(snap.exists())actors.set(key,{ref,value:cloneFirestoreData(snap.data()),kind,id,revision:Number(snap.data().revision)||0});}
   const owner=actors.get(key);if(owner){const state=play(owner);state.effectConditions={...(state.effectConditions||{})};delete state.effectConditions[effect.id];if(state.spellHealingBlocks)delete state.spellHealingBlocks[effect.id];}
   if(effect.targetTokenId&&!tokenEntries.some(t=>t.id===effect.targetTokenId)&&!extraTokens.some(t=>t.id===effect.targetTokenId)){const ref=doc(db,'rooms',roomCode,'tokens',effect.targetTokenId),snap=await transaction.get(ref);if(snap.exists())extraTokens.push({ref,token:cloneFirestoreData(snap.data()),id:effect.targetTokenId});}
  }
  const receipt={external:true,mode:'external',dice:[],natural:null,bonus:Number.isInteger(request.attack.bonus)?request.attack.bonus:null,total:null,armorClass:info.armorClass,outcome:request.repeatAction&&outcome==='hit'&&info.criticalOnHit?'critical':outcome,consumedEffectIds:info.consumeEffectIds,notes:['Outcome provided by the DM.',...(charmReviewNote?[charmReviewNote]:[]),...info.notes,...repeatAttackRollNote(request,repeatAttackProximity(request)),...info.bonusDice.map(d=>'External attack acknowledged '+d.name+' d'+d.sides+'.')],recordedAtMillis:Date.now()};
  if(request.targetFacts){receipt.targetFacts=recordSpellTargetFacts(request.targetFacts,targetFacts,userUid);receipt.notes.push(targetFacts.reason);}
  if(request.repeatAction&&outcome!==receipt.outcome)decisions[unit.id]={...decisions[unit.id],outcome:receipt.outcome};
  request.attackRolls={...(request.attackRolls||{}),[unit.id]:receipt};
 }
 for(const entry of [...tokenEntries,...extraTokens]){entry.token.effectConditions={...(entry.token.effectConditions||{})};for(const id of used)delete entry.token.effectConditions[id];}
}
