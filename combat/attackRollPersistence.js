import {captureWeaponAttackBonuses} from '../spells/spellWeaponAttackBonuses.js';
import {assertControlledSpellAttackReceipt,controlledAttackPosition} from '../spells/controlledSpellAttacks.js';
import {finishActivatedRider} from '../spells/spellRiderActivation.js';
import {assertChargedProjectileReceipt,chargedProjectileAttackEffects,chargedProjectilePosition} from '../spells/chargedProjectiles.js';
import {getSpellTargetFactsState,recordSpellTargetFacts} from '../spells/spellTargetFacts.js';
import {activeHeldWeaponEnchantments} from '../spells/heldWeaponEnchantments.js';
import {calculateWeaponStatistics} from './weaponStatistics.js';
import {captureWeaponHitDamage,assertWeaponHitReceipt,saveWeaponHitReceipt} from './weaponHitDamage.js';
import {collectCharacterActions} from '../characterSheet/index.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {repeatAttackSourceKey,readRepeatAttackCreature,readRepeatAttackEffects,repeatAttackProximity,repeatAttackRollNote} from '../spells/spellRepeatAttackSource.js';
import {assertRepeatAttackUseReceipt,saveRepeatAttackRollReceipt} from '../spells/spellRepeatAttackMarkers.js';
import {assertCharmedHarmAllowed} from '../effects/conditionSourceRules.js';
import {assertCastInterruptionReleased,castInterruptionRows} from './castInterruptions.js';
import {runActorTransaction} from './actorTransaction.js';
import {createRollDiceRecorder} from './rollDiceModifiers.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {getAttackRollContext,resolveAttackRoll} from './attackRolls.js';
import {isSpellOutcomeRequest} from '../spells/spellOutcomes.js';

const stateFor=(actor,kind)=>kind==='characters'?(actor.combat||={}):(actor.spellcasting||={});
const linkKey=token=>token.linkedCharacterId?'characters:'+token.linkedCharacterId:(token.linkedMonsterId||token.linkedMonster?.id)?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';

// Rolling records an actual attack event. Consuming its one-use effects and
// saving its d20s commit together; retrying never rerolls or consumes twice.
export async function recordAttackRoll({db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceKind,sourceActorId,requestId,unitId,options={},getCurrentScope=()=>({roomCode,userUid}),random=Math.random}) {
 if(!['characters','monsters'].includes(sourceKind))throw new Error('Choose a spellcaster or attacker.');
 for(const key of ['withinFiveFeet','attackerCanSeeTarget','targetCanSeeAttacker','fearSourceVisible','nearbyThreat'])if(options[key]!=null&&typeof options[key]!=='boolean')throw new Error('Confirm valid attack context choices.');
 if(options.conditionReview!=null&&(typeof options.conditionReview!=='string'||options.conditionReview.length>500))throw Error('Keep the DM charm-source review within 500 characters.');
 if(options.externalOutcome!=null&&!['hit','critical','miss'].includes(options.externalOutcome))throw new Error('Confirm a hit, critical hit or miss for this external attack.');
 let dice=null,damageDrawIndex=0;const damageDraws=[],damageRandom=()=>{const index=damageDrawIndex++;return damageDraws[index]??(damageDraws[index]=random());};options=structuredClone(options);const recordDice=createRollDiceRecorder(random);
 return runActorTransaction({db,doc,runTransaction,roomCode,userUid,sourceKind,sourceActorId,getCurrentScope},async(tx,capture)=>{
  damageDrawIndex=0;
  const scope=()=>{const s=getCurrentScope();if(s.roomCode!==roomCode||s.userUid!==userUid)throw new Error('The room or account changed.');};scope();
  const room=await tx.get(doc(db,'rooms',roomCode));if(!room.exists()||room.data().dmUid!==userUid)throw new Error('Only the current room DM can record attack rolls.');
  const actors=new Map();
  async function readActor(key){if(!key)return null;if(actors.has(key))return actors.get(key);const split=key.indexOf(':'),kind=key.slice(0,split),id=key.slice(split+1);if(!['characters','monsters'].includes(kind)||!id)throw new Error('Invalid attack actor.');const ref=doc(db,'rooms',roomCode,kind,id),snap=await tx.get(ref);if(!snap.exists())throw new Error('An attack actor no longer exists.');if(snap.data().visibility==='dm')throw Error('Private attack actors require private DM resolution.');capture(snap,{sourceKind:kind,sourceActorId:id});const entry={ref,value:cloneFirestoreData(snap.data()),kind,revision:Number(snap.data().revision)||0};actors.set(key,entry);return entry;}
  const source=await readActor(sourceKind+':'+sourceActorId),request=stateFor(source.value,sourceKind).spellOutcomes?.find(r=>r.id===requestId);
  if(!request||request.status!=='pending'||!isSpellOutcomeRequest(request)||!request.attack)throw new Error('This attack is no longer awaiting a roll.');
  await assertRepeatAttackUseReceipt(room.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId});
  assertChargedProjectileReceipt(room.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId});
  assertControlledSpellAttackReceipt(room.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId});
  assertWeaponHitReceipt(room.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId,allowUnrolled:true});
  assertCastInterruptionReleased(castInterruptionRows(room.data()),sourceKind,sourceActorId,request);
  if(request.concentration&&(stateFor(source.value,sourceKind).concentration?.spellId!==request.spellId||stateFor(source.value,sourceKind).concentration?.startedAtMillis!==request.concentrationStartedAtMillis))throw new Error('The spell concentration has ended.');
  if(request.attackRolls?.[unitId])return {alreadyRolled:true,roll:request.attackRolls[unitId]};
  const unit=request.units.length?request.units.find(u=>u.id===unitId):request.targets.some(t=>t.tokenId===unitId)?{id:unitId,targetId:unitId}:null;
  const captured=unit&&request.targets.find(t=>t.tokenId===unit.targetId);if(!captured||captured.collection!=='tokens'||request.sourceCollection!=='tokens')throw new Error('Private attacks require a private DM workflow.');
  const tokens=new Map(),touchedTokens=new Set([request.sourceTokenId,captured.tokenId]);
  async function readToken(id){if(tokens.has(id))return tokens.get(id);const ref=doc(db,'rooms',roomCode,'tokens',id),snap=await tx.get(ref);if(!snap.exists())return null;const entry={ref,value:{...cloneFirestoreData(snap.data()),id}};tokens.set(id,entry);return entry;}
  const from=await readToken(request.sourceTokenId),to=await readToken(captured.tokenId);if(!from||!to||repeatAttackSourceKey(request,from.value)!==sourceKind+':'+sourceActorId||linkKey(to.value)!==(captured.characterId?'characters:'+captured.characterId:captured.monsterId?'monsters:'+captured.monsterId:''))throw new Error('An attack token was removed or relinked.');
  if([from.value,to.value].some(token=>token.visibility==='dm'))throw Error('Private attacks require private DM resolution.');
  if(request.controlledAttackUse&&(controlledAttackPosition(from.value)!==request.controlledAttackUse.sourcePosition||controlledAttackPosition(to.value)!==request.controlledAttackUse.targetPosition))throw Error('The hurl positions changed. Record a DM adjustment for this launched attack instead of inventing a new target or range.');
  if(request.weaponCantrip&&(chargedProjectilePosition(from.value)!==request.weaponCantrip.sourcePosition||chargedProjectilePosition(to.value)!==request.weaponCantrip.targetPosition))throw Error('The weapon-cantrip attack positions changed after casting. Resolve this paid cast with the DM instead of inventing a new melee attack.');
  if((request.repeatAction?[to.value]:[from.value,to.value]).some(t=>String(t.sceneId||'')!==request.sceneId||String(t.floorId||'')!==request.floorId))throw new Error('An attack token changed map or floor.');
  if(request.mapId&&String(room.data().currentMap?.id||room.data().currentMapId||'')!==request.mapId)throw new Error('The current map changed.');
  if(request.repeatAction){await readRepeatAttackCreature(from.value,readActor);await readRepeatAttackCreature(to.value,readActor);}
  const target=await readActor(linkKey(to.value));const context={worldTime:Number(room.data().worldTime)||0,initiative:room.data().initiativeState||{},spellTurns:room.data().spellTurns};
  const readAttackEffects=request.repeatAction?readRepeatAttackEffects:readCombatEffectContext,ownContext=await readAttackEffects(tx,{db,doc,roomCode,token:from.value,context}),targetContext=await readAttackEffects(tx,{db,doc,roomCode,token:to.value,context}),ownEffects=[...ownContext.effects,...chargedProjectileAttackEffects(request)],targetEffects=targetContext.effects;
  for(const condition of ownContext.conditionSources)if(condition.sourceId&&!condition.sourceActorKey)await readToken(condition.sourceId);
  const targetFacts=getSpellTargetFactsState(request.targetFacts,{actor:target?.value||{},token:to.value,effectContext:{...targetContext,context},choices:options.targetFacts||{}});if(targetFacts.needsReview||targetFacts.eligible===false)throw Error(targetFacts.reason);
  const armorEffect=targetFacts.metalArmorAdvantage?[{id:'target-metal-armor',type:'buff',modifiers:[{kind:'attack-roll',mode:'advantage'}]}]:[];
  const attackContext=getAttackRollContext({timingContext:context,attacker:source.value,target:target?.value||{},attackerToken:from.value,targetToken:to.value,attackerEffects:[...ownEffects,...armorEffect],targetEffects,attackerConditionSources:ownContext.conditionSources,attackerInactiveEffectIds:ownContext.inactiveEffectIds,targetInactiveEffectIds:targetContext.inactiveEffectIds,tokens:[...tokens.values()].map(entry=>entry.value),category:request.attackCategory||'spell',withinFiveFeet:request.weaponCantrip?true:repeatAttackProximity(request,options.withinFiveFeet??null),attackerCanSeeTarget:options.attackerCanSeeTarget??null,targetCanSeeAttacker:options.targetCanSeeAttacker??null,fearSourceVisible:options.fearSourceVisible??null,rangedAttack:request.attack.type==='ranged',nearbyThreat:options.nearbyThreat??null});
  if(request.repeatAction&&options.attackerCanSeeTarget==null&&(String(from.value.sceneId||'')!==request.sceneId||String(from.value.floorId||'')!==request.floorId))attackContext.notes.push('Confirm whether the caster can see the target across the different scene or floor.');
  if(attackContext.timingReview)throw Error('Resolve this attack effect’s turn ending with the DM before rolling. '+attackContext.timingReview);
  const charmReviewNote=assertCharmedHarmAllowed(attackContext.charmRestriction,options.conditionReview);
  if(options.externalOutcome&&(attackContext.consumeEffectIds.length||attackContext.bonusDice.length)&&options.acknowledgeModifiers!==true)throw new Error('Confirm that this external attack used its next-attack and extra-die effects.');
  if(options.externalOutcome&&targetFacts.metalArmorAdvantage&&options.acknowledgeTargetFacts!==true)throw Error('Confirm that the external attack used this target’s metal-armor advantage, including any cancellation by disadvantage.');
  let heldWeapon=null,weaponItem=null,attackBonus=request.attack.bonus;
  if(sourceKind==='characters'&&request.attackCategory==='weapon'&&!request.heldWeaponAttack&&activeHeldWeaponEnchantments(source.value,{...context,characterId:sourceActorId}).some(row=>request.spellId==='weapon:'+row.itemId))throw Error('This older weapon attack does not identify its held item. Start a fresh attack or resolve it manually with the DM before using the enchantment.');
  if(request.heldWeaponAttack&&sourceKind==='characters'){
   const item=(source.value.equipment?.items||[]).find(item=>item.id===request.heldWeaponAttack.itemId),action=item&&collectCharacterActions(source.value).find(action=>action.id===item.id&&action.contentKind==='weapon');
   if(!item||!action||!Number.isInteger(action.attackBonus)||item.equipped!==true||item.containerId)throw Error('The actual held weapon changed. Review this attack before rolling.');
   if(source.value.combat?.heldWeaponEnchantments?.some(row=>row.status==='active'&&row.itemId===item.id)&&!Number.isFinite(room.data().worldTime))throw Error('Review current campaign time before using the weapon enchantment.');
   heldWeapon=calculateWeaponStatistics(source.value,item,{...context,characterId:sourceActorId});attackBonus=heldWeapon.attackBonus;
   weaponItem=item;
  }
  const attackDice=options.externalOutcome?[]:(dice||=[1+Math.floor(random()*20),1+Math.floor(random()*20)]);
  const roll=options.externalOutcome?{external:true,mode:'external',dice:[],natural:null,bonus:Number.isInteger(attackBonus)?attackBonus:null,total:null,armorClass:attackContext.armorClass,outcome:(request.repeatAction||request.weaponCantrip)&&options.externalOutcome==='hit'&&attackContext.criticalOnHit?'critical':options.externalOutcome,notes:['Outcome provided by the DM.',...(charmReviewNote?[charmReviewNote]:[]),...attackContext.notes,...attackContext.bonusDice.map(d=>'External attack acknowledged '+d.name+' d'+d.sides+'.')]}:resolveAttackRoll({dice:attackDice,bonus:attackBonus,context:attackContext,extraDice:recordDice(attackContext.bonusDice),rollMode:options.rollMode||'auto',conditionReview:options.conditionReview});
  if(heldWeapon?.heldWeaponEnchantmentId){roll.heldWeaponEnchantmentId=heldWeapon.heldWeaponEnchantmentId;roll.notes.push('Held weapon enchantment: '+heldWeapon.abilityId.toUpperCase()+' attack ability; magical melee weapon, '+heldWeapon.damageDice+' weapon die. Weapon damage remains a separate manual step.');}
  if(request.targetFacts){roll.targetFacts=recordSpellTargetFacts(request.targetFacts,targetFacts,userUid);roll.notes.push(targetFacts.reason);}
  roll.notes.push(...repeatAttackRollNote(request,repeatAttackProximity(request,options.withinFiveFeet??null)));
  const consumed=[...ownEffects,...targetEffects].filter(e=>attackContext.consumeEffectIds.includes(e.id));
  for(const effect of consumed)if(finishActivatedRider(stateFor(source.value,sourceKind),effect))roll.notes.push('The one-use attack benefit finished its original concentration.');
  for(const effect of consumed){const owner=await readActor(effect.spell?.targetActorKey||'');if(owner){const state=stateFor(owner.value,owner.kind);state.effectConditions={...(state.effectConditions||{})};delete state.effectConditions[effect.id];if(state.spellHealingBlocks)delete state.spellHealingBlocks[effect.id];}await readToken(effect.targetTokenId);touchedTokens.add(effect.targetTokenId);}
  roll.consumedEffectIds=attackContext.consumeEffectIds;roll.recordedAtMillis=Date.now();request.attackRolls={...(request.attackRolls||{}),[unitId]:roll};
  if(options.weaponDamage){if(sourceKind!=='characters'||source.value.combat?.activeSpellForm||from.value.spellForm)throw Error('Use the current supported character body for automatic base weapon damage.');captureWeaponHitDamage(request,heldWeapon,weaponItem,roll,options.weaponDamage,damageRandom);}
  captureWeaponAttackBonuses(request,{actor:{...source.value,id:sourceActorId},token:from.value,effects:ownEffects,targetEffects,targetToken:to.value,worldTime:room.data().worldTime,recordedAtMillis:roll.recordedAtMillis,random:damageRandom});
  const weaponHitReceipts=saveWeaponHitReceipt(room.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId,unitId});
  const repeatMarkers=await saveRepeatAttackRollReceipt(room.data(),request);
  scope();if(weaponHitReceipts)tx.update(doc(db,'rooms',roomCode),{weaponHitReceipts});if(repeatMarkers)tx.update(doc(db,'rooms',roomCode),{spellRepeatAttackMarkers:repeatMarkers});for(const effect of consumed){tx.delete(doc(db,'rooms',roomCode,'effects',effect.id));for(const token of tokens.values())if(token.value.effectConditions?.[effect.id]){token.value.effectConditions={...token.value.effectConditions};delete token.value.effectConditions[effect.id];}}
  for(const token of tokens.values())if(touchedTokens.has(token.value.id))tx.update(token.ref,{effectConditions:token.value.effectConditions||{},updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  for(const actor of actors.values())tx.update(actor.ref,{[actor.kind==='characters'?'combat':'spellcasting']:stateFor(actor.value,actor.kind),revision:actor.revision+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  return {alreadyRolled:false,roll};
 });
}
