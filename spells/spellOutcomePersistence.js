import {prepareInitialSpellDash} from './spellBonusDashPersistence.js';
import {toRoomMovementFields} from '../combat/movementSystem.js';
import {assertWeaponBuffHitReceipt,settleWeaponBuffHit} from './spellWeaponBuffHits.js';
import {assertWeaponBuffApplication} from './spellWeaponBuffRequest.js';
import {reviewCreatureWardCondition} from './spellCreatureWard.js';
import {registerDefenseResults} from './spellDefenseEvents.js';
import {captureDefenseReview} from './spellDefenseResolution.js';
import {registerCharmResults} from './spellCharmEvents.js';
import {readCharmTargetReview} from './spellCharmResolution.js';
import {reviewHitPointPool,captureHitPointPoolResult,assertHitPointPoolStillActive} from './spellHitPointPoolResolution.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {settleTerrainSave} from './spellTerrainSaves.js';
import {prepareReactionSpellMovement} from './spellReactionMovementPersistence.js';
import {readSettledSpellOutcome} from './settledSpellOutcome.js';
import {assertControlledSpellAttackReceipt,controlledAttackPosition} from './controlledSpellAttacks.js';
import {captureRiderActivation} from './spellRiderActivation.js';
import {recordSpellMovement} from '../combat/spellMovementJournal.js';
import {createWeaponCantripBoomEvent,appendWeaponCantripBoom,assertWeaponCantripBoomReceipt,settleWeaponCantripBoomResult} from './weaponCantripBoom.js';
import {createWeaponCantripLeapEvent,appendWeaponCantripLeap,assertWeaponCantripLeapReceipt,settleWeaponCantripLeapResult} from './weaponCantripLeap.js';
import {assertWeaponHitReceipt} from '../combat/weaponHitDamage.js';
import {assertChargedProjectileReceipt} from './chargedProjectiles.js';
import {recordSpellTargetFacts} from './spellTargetFacts.js';
import {activateDelayedDamage} from './spellDelayedDamageCapture.js';
import {readDelayedDamageSchedules} from './spellDelayedDamage.js';
import {conditionEffectMatchesToken,clearEndedEffectReferences} from '../effects/conditionSourceRules.js';
import {reviewMobilityTarget} from './spellMobilityRequest.js';
import {captureTemporaryHpRetaliationHits,createTemporaryHpRetaliationRequest,readTemporaryHpRetaliations,assertTemporaryHpRetaliationReceipt,settleTemporaryHpRetaliation} from './spellTemporaryHpRetaliation.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {recoveryConditionId} from './spellRecovery.js';
import {applySpellTargetRecovery} from './spellRecoveryResolution.js';
import {settleTokenMaximumHpTarget} from './spellMaximumHpToken.js';
import {applyMaximumHpDamageTarget} from './spellMaximumHpDamageTarget.js';
import {settleCharacterMaximumHpTarget} from './spellMaximumHpCharacter.js';
import {assertRepeatAttackSourceToken,readRepeatAttackActors} from './spellRepeatAttackSource.js';
import {settleRepeatAttackReplacementHistory} from './spellRepeatAttackLifecycle.js';
import {assertRepeatAttackUseReceipt,saveRepeatAttackRollReceipt} from './spellRepeatAttackMarkers.js';
import {addRepeatAttackMarker} from './spellRepeatAttackMarkers.js';
import {reviewInitialRepeatAttack,settleInitialRepeatAttack,nextRepeatAttackRoomRevision} from './spellRepeatAttackResults.js';
import {getHealingEligibility,isKnownDeadCreature} from './spellHealingEligibility.js';
import {applySpellTargetHealing} from './spellTargetHealing.js';
import {activatePeriodicHealing} from './periodicHealingCapture.js';
import {readPeriodicHealingSchedules} from './periodicHealing.js';
import {prepareSpellTerrain,activeSpellTerrains,readSpellTerrainContext} from './spellTerrain.js';
import {assertLinkedTargetReview} from './spellLinkedTargets.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {prepareManualSavingThrowEvents} from '../combat/manualSavingThrowEvents.js';
import {captureConditionRepeatTiming} from '../effects/conditionRepeatSaves.js';
import {assertRequestSavingThrowEvents,settleSavingThrowEvents} from '../combat/savingThrowEvents.js';
import {assertMovementDamageSource,resolveSpellMovementDamage} from './spellMovementDamage.js';
import {resolveSpellConditionDuration} from './spellConditionDuration.js';
import {getSpellDamageChoiceSelections} from './spellDamageChoices.js';
import {getHealingPoolAllocation} from './spellHealingPool.js';
import {grantTemporaryHpPool,absorbTemporaryHp,assertTemporaryHpRoomTime,assertTemporaryHpPoolFacts,readTemporaryHpPool} from './spellTemporaryHp.js';
import {stabilizeCreatureState,reconcileStability} from './spellStabilization.js';
import {clearConcentrationForSpell} from '../combat/concentrationChecks.js';
import {assertCastInterruptionReleased,castInterruptionRows,finishCastInterruption} from '../combat/castInterruptions.js';
import {prepareRandomSpellMovement} from './spellRandomMovementPersistence.js';
import {nextRandomMovementRevision} from './spellRandomMovement.js';
import {prepareSpellForcedMovement} from './spellForcedMovementPersistence.js';
import {offerAvailableDefenseWindows} from '../combat/reactionOpportunities.js';
import {assertReactionWindowsResolved,reactionNegationForTarget,reactionWindows,matchesReactionEvent} from '../combat/reactionWindows.js';
import {prepareManualAttackEvents} from '../combat/manualAttackEvents.js';
import {prepareSpellTurnExpiry} from '../combat/spellTurnClock.js';
import {summarizeHealingBlock} from '../effects/healingRules.js';
import {describeSpellRider,spellRiderCreatureType} from './spellRiders.js';
import {prepareSpellEntities,applySpellFormDamage} from './spellEntities.js';
import {getSpellAreaProfile,spellAreaActive,createSpellAreaTriggerRequest,spellAreaEventKey,spellAreaTargetEligible} from './spellAreas.js';
import {applyGameplayAction} from '../characterSheet/gameplayState.js';
import {applyMonsterConcentrationEvent} from '../combat/monsterSpellcasting.js';
import {getSpellcasterBlockReason} from './spellCastingRules.js';
import {getSpellTargetAmounts,isSpellOutcomeRequest,queueSpellOutcome} from './spellOutcomes.js';
import {defaultEffectRegistry} from '../effects/effectRegistry.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {prepareEffectDuration,getEffectExpirationReason} from '../effects/effectDuration.js';

const clone=cloneFirestoreData;
const actorKey=t=>t.linkedCharacterId?'characters:'+t.linkedCharacterId:(t.linkedMonsterId||t.linkedMonster?.id)?'monsters:'+(t.linkedMonsterId||t.linkedMonster.id):'';
const stateFor=(actor,kind)=>kind==='characters'?(actor.combat ||= {}):(actor.spellcasting ||= {});
function spellDuration(request,condition){
 const special=condition.duration;
 if(special==='until-removed')return {mode:'until-removed'};
 const match=String(request.spellDuration).match(/(\d+)\s*(round|minute|hour|day|second)/i);
 const seconds=match?Number(match[1])*({round:6,minute:60,hour:3600,day:86400,second:1}[match[2].toLowerCase()]):60;
 const context=request.castingContext||{};
 if(special?.startsWith('until-'))return context.initiative?.combatActive?{mode:special,expiresAtWorldTime:(context.worldTime||0)+6}:{mode:'world-time',value:6,unit:'seconds'};
 return match&&match[2].toLowerCase()!=='round'?{mode:'world-time',value:Number(match[1]),unit:match[2].toLowerCase()+'s'}:{mode:'world-time',value:seconds,unit:'seconds'};
}

function prepareSpellDuration(request,rule,target){
 const value=resolveSpellConditionDuration(request,rule);
 // Actor-anchored turns also work when a different token for the same actor
 // occupies initiative. Legacy requests retain their original counter fallback.
 if(prepareSpellTurnExpiry(request,rule,target))return {...value,expiresAtTurnCounter:null};
 return prepareEffectDuration(value,{...request.castingContext,sourceTokenId:request.sourceTokenId,targetTokenId:target.tokenId});
}

export async function applySpellOutcome({db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceKind,sourceActorId,requestId,decisions={},dismiss=false,getCurrentScope=()=>({roomCode,userUid}),context={},random=Math.random}){
 if(!['characters','monsters'].includes(sourceKind)||!sourceActorId||!requestId)throw new Error('Select a saved spell result.');
 const assertScope=()=>{const now=getCurrentScope();if(now.roomCode!==roomCode||now.userUid!==userUid)throw new Error('The room or account changed. Spell results were not applied.');};
 decisions=clone(decisions);
 if(!dismiss){const offered=await offerAvailableDefenseWindows({db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceKind,sourceActorId,requestId,getCurrentScope,decisions});if(offered.opened)throw new Error('This attack is paused for a defensive reaction. Resolve or pass it before applying results.');}
 let committed,observedSourceRevision=null;const randomMovementDice=new Map(),maximumHpEffectIds=new Map(),retaliationIds=new Map();
 try{await runActorTransaction({db,doc,runTransaction,roomCode,userUid,sourceKind,sourceActorId,getCurrentScope},async(transaction,capture)=>{
  assertScope();
  const roomRef=doc(db,'rooms',roomCode),sourceRef=doc(db,'rooms',roomCode,sourceKind,sourceActorId);
  const [roomSnap,sourceSnap]=await Promise.all([transaction.get(roomRef),transaction.get(sourceRef)]);
  if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw new Error('Only the current room DM can apply spell results.');
  if(!sourceSnap.exists())throw new Error('The spellcaster no longer exists.');capture(sourceSnap);observedSourceRevision=Number(sourceSnap.data().revision)||0;
  const source=clone(sourceSnap.data()),sourceState=stateFor(source,sourceKind);
  const request=(Array.isArray(sourceState.spellOutcomes)?sourceState.spellOutcomes:[]).find(r=>r?.id===requestId);
  if(!request)throw new Error('This spell result is no longer pending.');
  if(request.kind==='guided')throw new Error('Use the guided spell decision controls to resolve or end this cast.');
  if(request.status!=='pending'){committed={alreadyApplied:true,actors:[],results:request.results||[]};return;}
  const terrainSaveUpdates=await settleTerrainSave(roomSnap.data(),request,sourceKind+':'+sourceActorId,dismiss?'dismissed':'applied');
  if(dismiss){const retaliationRows=settleTemporaryHpRetaliation(roomSnap.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId,dismiss:true});if(retaliationRows)transaction.update(roomRef,{spellTemporaryHpRetaliations:retaliationRows,updatedAt:serverTimestamp()});const hitRows=settleWeaponBuffHit(roomSnap.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId,dismiss:true});if(hitRows)transaction.update(roomRef,{spellWeaponBuffHits:hitRows,updatedAt:serverTimestamp()});if(terrainSaveUpdates)transaction.update(roomRef,{spellTerrainSaves:terrainSaveUpdates,updatedAt:serverTimestamp()});const boomRows=settleWeaponCantripBoomResult(roomSnap.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId,dismiss:true});if(boomRows)transaction.update(roomRef,{spellWeaponCantripBooms:boomRows,updatedAt:serverTimestamp()});const leapRows=settleWeaponCantripLeapResult(roomSnap.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId,dismiss:true});if(leapRows)transaction.update(roomRef,{spellWeaponCantripLeaps:leapRows,updatedAt:serverTimestamp()});if(request.repeatAttack){request.repeatAttackResult=settleInitialRepeatAttack(sourceState,request,{status:'dismissed',worldTime:roomSnap.data().worldTime,byUid:userUid});transaction.update(roomRef,{spellRepeatAttackRevision:nextRepeatAttackRoomRevision(roomSnap.data()),updatedAt:serverTimestamp()});}const closed=finishCastInterruption(roomSnap.data(),sourceKind,sourceActorId,request,{dismiss:true});if(closed.receipt){if(closed.receipt.status==='dismissed'&&request.concentration)clearConcentrationForSpell(sourceState,request.spellId,request.concentrationStartedAtMillis);request.interruption=closed.receipt;transaction.update(roomRef,{castInterruptions:closed.rows,updatedAt:serverTimestamp()});}const history=reactionWindows(roomSnap.data()).filter(w=>matchesReactionEvent(w,sourceKind,sourceActorId,request.id));if(history.length){request.reactions=structuredClone(history).map(w=>w.status==='open'?{...w,status:'cancelled',resolution:{decision:'cancel',reason:'The original result was dismissed.',resolvedByUid:userUid,resolvedAtMillis:Date.now()}}:w);const windows=structuredClone(reactionWindows(roomSnap.data()));for(const w of windows)if(matchesReactionEvent(w,sourceKind,sourceActorId,request.id)){w.archived=true;if(w.status==='open'){w.status='cancelled';w.resolution={decision:'cancel',reason:'The original result was dismissed.',resolvedByUid:userUid,resolvedAtMillis:Date.now()};}}transaction.update(roomRef,{reactionWindows:windows,updatedAt:serverTimestamp()});}const dismissedSaveEvents=settleSavingThrowEvents(roomSnap.data(),{sourceKind,sourceActorId,requestId},'dismissed');if(dismissedSaveEvents)transaction.update(roomRef,{savingThrowEvents:dismissedSaveEvents,updatedAt:serverTimestamp()});request.status='dismissed';request.resolvedAtMillis=Date.now();transaction.update(sourceRef,{[sourceKind==='characters'?'combat':'spellcasting']:sourceState,revision:(Number(sourceSnap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});committed={dismissed:true,actors:[],results:[]};return;}
  if(source.visibility==='dm')throw Error('Private spellcasters require the DM’s private resolution workflow.');
  assertCastInterruptionReleased(castInterruptionRows(roomSnap.data()),sourceKind,sourceActorId,request);
  assertReactionWindowsResolved(roomSnap.data(),sourceKind,sourceActorId,request,decisions);
  if(!isSpellOutcomeRequest(request))throw new Error('This saved spell result needs manual resolution. Dismiss it after resolving with the DM.');
  if(request.weaponBuff)assertWeaponBuffApplication(request,{sourceActor:source,sourceActorKey:sourceKind+':'+sourceActorId,worldTime:roomSnap.data().worldTime});
  await assertRepeatAttackUseReceipt(roomSnap.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId});
  assertTemporaryHpRetaliationReceipt(roomSnap.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId});
  assertWeaponBuffHitReceipt(roomSnap.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId});
  assertWeaponHitReceipt(roomSnap.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId});
  assertWeaponCantripBoomReceipt(roomSnap.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId});
  assertWeaponCantripLeapReceipt(roomSnap.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId});
  assertChargedProjectileReceipt(roomSnap.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId});
  assertControlledSpellAttackReceipt(roomSnap.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId});
  assertLinkedTargetReview(request,decisions.$spell);
  const terrainRoom=request.terrain?await readSpellTerrainContext(transaction,{db,doc,roomCode,room:roomSnap.data()}):null;
  if(terrainRoom&&[2,3].includes(request.terrain.version))terrainRoom.terrainConcentrationByActor[request.sourceActorKey]=sourceState.concentration||null;
  const terrain=request.terrain?prepareSpellTerrain(request,decisions.$spell,terrainRoom,userUid):null;
  const priorTerrains=request.terrain?activeSpellTerrains(terrainRoom):[];if(terrain&&priorTerrains.length>=64)throw Error('Resolve existing spell terrain before adding another area.');
  await assertRequestSavingThrowEvents(roomSnap.data(),sourceKind,sourceActorId,request);
  if(request.healingPool)request.healingPoolAllocation=getHealingPoolAllocation(request,decisions);
  if(request.concentration&&(sourceState.concentration?.spellId!==request.spellId||sourceState.concentration?.startedAtMillis!==request.concentrationStartedAtMillis))throw new Error('Concentration has ended or changed. Dismiss this pending spell.');
  if(request.mapId && String(roomSnap.data().currentMap?.id||roomSnap.data().currentMapId||'')!==request.mapId)throw new Error('The current map changed. Dismiss this result and resolve it with the DM.');
  if(!Array.isArray(request.targets)||request.targets.length<1&&!request.followUps&&!request.terrain&&!request.hitPointPool&&!request.repeatAttack||request.targets.length>24)throw new Error('This cast has invalid targets.');
  const sourceTokenRef=doc(db,'rooms',roomCode,request.sourceCollection,request.sourceTokenId);
  const targetRefs=request.targets.map(t=>{if(t.collection!=='tokens')throw new Error('Private targets require their existing DM controls.');return doc(db,'rooms',roomCode,t.collection,t.tokenId);});
  if(!['tokens','dmTokens'].includes(request.sourceCollection))throw new Error('Invalid caster token collection.');
  const [sourceTokenSnap,...targetSnaps]=await Promise.all([transaction.get(sourceTokenRef),...targetRefs.map(ref=>transaction.get(ref))]);
  if(sourceTokenSnap.exists()&&sourceTokenSnap.data().visibility==='dm')throw Error('The public spell caster became private. Use private DM resolution.');
  if(request.sourceCollection!=='tokens'||!sourceTokenSnap.exists())throw Error('The caster token was removed or relinked.');
  assertRepeatAttackSourceToken(request,{...sourceTokenSnap.data(),id:request.sourceTokenId},sourceKind+':'+sourceActorId);
  if(request.weaponBuff&&(actorKey(sourceTokenSnap.data())!==request.sourceActorKey||sourceTokenSnap.data().spellForm))throw Error('The original weapon bonus caster or physical body changed.');
  if(request.maximumHpDamage&&(request.sourceActorKey!==sourceKind+':'+sourceActorId||actorKey(sourceTokenSnap.data())!==request.sourceActorKey||sourceTokenSnap.data().spellForm||sourceState.activeSpellForm))throw Error('The maximum-HP spell caster or physical body changed. Resolve this cast with the DM.');
  const tokenEntries=targetSnaps.map((snap,i)=>{if(!snap.exists())throw new Error('A spell target no longer exists.');const token=clone(snap.data()),captured=request.targets[i];
   if(token.visibility==='dm')throw Error('A public spell target became private. Resolve it with the DM’s private controls.');
   const expected=captured.characterId?'characters:'+captured.characterId:captured.monsterId?'monsters:'+captured.monsterId:'';
   if(actorKey(token)!==expected||String(token.sceneId||'')!==captured.sceneId||String(token.floorId||'')!==captured.floorId)throw new Error('A spell target changed map, floor, or linked actor. Dismiss this result and resolve it with the DM.');
   return {ref:targetRefs[i],token,id:captured.tokenId,captured};
  });
  const actors=new Map([[sourceKind+':'+sourceActorId,{ref:sourceRef,value:source,kind:sourceKind,id:sourceActorId,revision:Number(sourceSnap.data().revision)||0}]]);
  for(const entry of tokenEntries){const key=actorKey(entry.token);if(!key||actors.has(key))continue;const split=key.indexOf(':'),kind=key.slice(0,split),id=key.slice(split+1);const ref=doc(db,'rooms',roomCode,kind,id),snap=await transaction.get(ref);if(!snap.exists())throw new Error('A linked spell target no longer exists.');if(snap.data().visibility==='dm')throw Error('This public token now refers to a private creature. Use private DM resolution.');capture(snap,{sourceKind:kind,sourceActorId:id});actors.set(key,{ref,value:clone(snap.data()),kind,id,revision:Number(snap.data().revision)||0});}
  for(const entry of tokenEntries){const form=entry.token.spellForm;if(!form)continue;const key=form.originalActorKind+':'+form.originalActorId;if(!['characters','monsters'].includes(form.originalActorKind)||!form.originalActorId)throw new Error('Invalid original creature record.');if(!actors.has(key)){const ref=doc(db,'rooms',roomCode,form.originalActorKind,form.originalActorId),snap=await transaction.get(ref);if(!snap.exists())throw new Error('The original creature no longer exists.');if(snap.data().visibility==='dm')throw Error('The transformed creature needs private DM resolution.');actors.set(key,{ref,value:clone(snap.data()),kind:form.originalActorKind,id:form.originalActorId,revision:Number(snap.data().revision)||0});}if(stateFor(actors.get(key).value,form.originalActorKind).activeSpellForm?.id!==form.id)throw new Error('The target transformation changed.');}
  if(request.repeatAction){await readRepeatAttackActors(transaction,{db,doc,roomCode,token:{...sourceTokenSnap.data(),id:request.sourceTokenId},actors,capture});for(const entry of tokenEntries)await readRepeatAttackActors(transaction,{db,doc,roomCode,token:{...entry.token,id:entry.id},actors,capture});}
  const conditionKey=token=>token.spellForm?token.spellForm.originalActorKind+':'+token.spellForm.originalActorId:actorKey(token);
  const activeTargets=tokenEntries.filter(e=>{const units=request.units.length?request.units.filter(u=>u.targetId===e.id):[{id:e.id}];return units.some(u=>decisions[u.id]?.outcome!=='skip');});
  if(activeTargets.length>(request.maxTargets||24))throw new Error('Choose no more than '+request.maxTargets+' affected targets.');
  const effectRefs=new Map();for(const entry of tokenEntries){const actor=actors.get(conditionKey(entry.token));const ids=new Set([...Object.keys(entry.token.effectConditions||{}),...Object.keys(actor?.value.combat?.effectConditions||{}),...Object.keys(actor?.value.spellcasting?.effectConditions||{}),...(request.healing.length&&actor?[...Object.keys(actor.value.combat?.spellHealingBlocks||{}),...Object.keys(actor.value.spellcasting?.spellHealingBlocks||{})]:[])]);for(const id of ids)effectRefs.set(id,doc(db,'rooms',roomCode,'effects',id));}
  if(effectRefs.size>100)throw new Error('Too many existing conditions to resolve this cast together.');
  const effects=new Map();for(const [id,ref] of effectRefs){const snap=await transaction.get(ref);if(snap.exists())effects.set(id,{ref,value:{...snap.data(),id,spell:snap.data().spell||snap.data().timing?.spell}});}
  const extraTokens=[];const selectedIds=new Set(tokenEntries.map(e=>e.id));
  for(const id of new Set([...effects.values()].map(e=>e.value.targetTokenId).filter(id=>id&&!selectedIds.has(id)))) {
    for(const collection of ['tokens','dmTokens']) {const ref=doc(db,'rooms',roomCode,collection,id),snap=await transaction.get(ref);if(snap.exists())extraTokens.push({ref,token:clone(snap.data()),id,collection});}
  }
  if(request.recovery||request.maximumHpDamage){
   const aliasIds=new Set(),aliasCharacters=new Set(request.targets.map(row=>row.characterId).filter(Boolean));for(const target of request.targets){if(!target.characterId)continue;const ids=decisions[target.tokenId]?.recoveryAliasTokenIds;if(ids===undefined)continue;if(!Array.isArray(ids)||ids.length>64||ids.some(id=>typeof id!=='string'||!id||id.length>180||id.includes('/')))throw Error('Review the bounded public HP aliases for this HP result.');for(const id of ids)aliasIds.add(id);}if(aliasIds.size>64)throw Error('Resolve this HP result in groups with no more than 64 known public HP aliases.');
   for(const id of aliasIds){if(selectedIds.has(id)||extraTokens.some(row=>row.id===id&&row.collection==='tokens'))continue;const ref=doc(db,'rooms',roomCode,'tokens',id),snap=await transaction.get(ref);if(snap.exists()){const token=clone(snap.data());if(token.visibility!=='dm'&&!token.spellForm&&!token.linkedMonsterId&&!token.linkedMonster?.id&&token.type!=='object'&&token.sourceType!=='object'&&!token.linkedObjectId&&aliasCharacters.has(token.linkedCharacterId))extraTokens.push({ref,token,id,collection:'tokens'});}}
  }
  if(request.areaTrigger && !sourceState.spellAreas?.some(z=>z.id===request.areaTrigger.areaId&&spellAreaActive(z,sourceState,{...context,worldTime:roomSnap.data().worldTime??context.worldTime,initiative:roomSnap.data().initiativeState||context.initiative,spellTurns:roomSnap.data().spellTurns})))throw new Error('This spell area has ended. Dismiss its pending result.');
  if(request.areaPlacement) {
   const areaBehavior=getSpellAreaProfile(request);if(!areaBehavior)throw new Error('Unknown spell area preset.');
   const damageType=decisions.$spell?.damageType||'';if(areaBehavior.damageChoices&&!areaBehavior.damageChoices.includes(damageType))throw new Error('Choose the damage type for this aura.');
   const excludedIds=Array.isArray(decisions.$spell?.excludedTokenIds)?decisions.$spell.excludedTokenIds:[];if(excludedIds.some(id=>!request.areaCandidates?.some(t=>t.tokenId===id)))throw new Error('Choose excluded creatures from the saved cast.');
   const excludedTargets=areaBehavior.excludeCreatures?[request.sourceTokenId,sourceKind+':'+sourceActorId,...(request.areaCandidates||[]).filter(t=>excludedIds.includes(t.tokenId)).flatMap(t=>[t.tokenId,...(t.actorKey?[t.actorKey]:[])])]:[];
   const initiative=roomSnap.data().initiativeState || {};
   const existing=Array.isArray(sourceState.spellAreas)?sourceState.spellAreas:[];
   sourceState.spellAreas=[...existing.filter(z=>z.status==='active'&&z.concentrationStartedAtMillis===sourceState.concentration?.startedAtMillis).slice(-7),{
    id:request.id,status:'active',usesWorldClock:true,spellId:request.spellId,spellName:request.spellName,sourceTokenId:request.sourceTokenId,sourceCollection:request.sourceCollection,
    sceneId:request.sceneId,floorId:request.floorId,mapId:request.mapId,area:request.areaPlacement,areaBehavior,radiusFeet:request.areaRadiusFeet||5,slotLevel:request.slotLevel,characterLevel:request.areaCharacterLevel||1,
    saveDc:request.areaSaveDc ?? null,damageType,excludedTargets,sourceElevation:Number(sourceTokenSnap.data().elevation||0),
    concentrationStartedAtMillis:request.concentrationStartedAtMillis,createdAtMillis:request.createdAtMillis,
    expiresAtWorldTime:(request.castingContext.worldTime||0)+areaBehavior.durationSeconds,
    expiresAtTurnCounter:request.castingContext.initiative.combatActive?request.castingContext.initiative.turnCounter+Math.ceil(areaBehavior.durationSeconds/6)*Math.max(1,request.castingContext.initiative.initiativeOrder.length):null,
    cursor:{turnCounter:initiative.turnCounter||0,tokenId:initiative.currentCombatantId||'',combatActive:initiative.combatActive===true},receipts:[]
   }];
   if(!spellAreaActive(sourceState.spellAreas.at(-1),sourceState,{...context,worldTime:roomSnap.data().worldTime??context.worldTime,initiative}))throw new Error('This spell area expired before activation. Dismiss its saved placement.');
  }
  const delayedSchedules=request.delayedDamage?readDelayedDamageSchedules(roomSnap.data()):null;
  const periodicSchedules=request.periodicHealing?readPeriodicHealingSchedules(roomSnap.data()).filter(row=>row.status==='active'):null;let activatedHealing=null;
  if(periodicSchedules?.some(row=>row.id==='healing-'+request.id))throw Error('This recurring-healing cast is already registered. Review its saved result before applying it again.');
  const repeatReview=request.repeatAttack?reviewInitialRepeatAttack(request,decisions.$spell,tokenEntries.map(entry=>({...entry.token,id:entry.id}))):null;
  let poolReview=null,poolResultRows=null;if(request.hitPointPool){assertHitPointPoolStillActive(request,roomSnap.data());const targets=[];for(const entry of tokenEntries){const token={...entry.token,id:entry.id},linked=actors.get(actorKey(token));const effectContext=await readCombatEffectContext(transaction,{db,doc,roomCode,token,context:{worldTime:roomSnap.data().worldTime,initiative:roomSnap.data().initiativeState,spellTurns:roomSnap.data().spellTurns}});targets.push({token,actor:linked?.value||{},effectContext});}poolReview=reviewHitPointPool(request,targets,decisions);poolResultRows=await captureHitPointPoolResult(roomSnap.data(),request,sourceKind+':'+sourceActorId,poolReview,userUid);for(const row of poolReview.plan.allocations)for(const id of row.aliasTokenIds)decisions[id]={...(decisions[id]||{}),outcome:row.status==='affected'?'automatic':'skip'};}
  let retaliationRows=settleTemporaryHpRetaliation(roomSnap.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId});
  const retaliationEvents=[];let initialSpellDash=null;
  const writes=[],deletes=new Map(),results=[],defenseEffects=[],charmEffects=[],movementObjectCache=new Map();let saveEndingApplied=false;
  const manualSaves=await prepareManualSavingThrowEvents(transaction,{db,doc,roomCode,userUid,room:roomSnap.data(),request,decisions,sourceKind,sourceActorId,sourceToken:sourceTokenSnap.data(),tokenEntries,actors,extraTokens,deletes,context:{...context,worldTime:roomSnap.data().worldTime??context.worldTime,initiative:roomSnap.data().initiativeState||context.initiative,spellTurns:roomSnap.data().spellTurns}});
  await prepareManualAttackEvents(transaction,{db,doc,roomCode,userUid,request,decisions,sourceKind,sourceActorId,sourceToken:sourceTokenSnap.data(),tokenEntries,actors,extraTokens,deletes,context:{...context,worldTime:roomSnap.data().worldTime??context.worldTime,initiative:roomSnap.data().initiativeState||context.initiative,spellTurns:roomSnap.data().spellTurns}});
  for(const [index,entry] of tokenEntries.entries()){
   const currentTarget={...entry.token,id:entry.id},knownTargetEffects=[...effects.values()].filter(row=>!deletes.has(row.value.id)).map(row=>row.value);
   const healingTargetEffects=[...effects.values()].map(row=>row.value).filter(effect=>!deletes.has(effect.id)&&conditionEffectMatchesToken(effect,currentTarget));
   const linked=actors.get(actorKey(entry.token)),actor=linked?.value||{};
   const maximumHp=linked?.kind==='characters'?settleCharacterMaximumHpTarget(actor,entry.token,{worldTime:roomSnap.data().worldTime}):settleTokenMaximumHpTarget(entry.token,{tokenId:entry.id,worldTime:roomSnap.data().worldTime});
   if(maximumHp?.needsReview)throw Error(maximumHp.reason);
   const randomMovementBefore=[2,3].includes(request.forcedMovement?.profile?.version)?{actor:clone(actor),logicalActor:clone(actors.get(conditionKey(entry.token))?.value||actor),token:clone(entry.token)}:null;const defenseReview=request.defense&&decisions[entry.id]?.outcome!=='skip'?captureDefenseReview(request,{room:roomSnap.data(),sourceActor:source,sourceToken:{...sourceTokenSnap.data(),id:request.sourceTokenId},targetActor:actor,targetToken:currentTarget,choice:decisions[entry.id]||{}}):null;const charmReview=await readCharmTargetReview(transaction,{db,doc,roomCode,room:roomSnap.data(),request,sourceActor:source,sourceToken:{...sourceTokenSnap.data(),id:request.sourceTokenId},targetActor:actor,targetToken:currentTarget,choice:decisions[entry.id]||{}});const mobilityReview=request.mobility&&decisions[entry.id]?.outcome!=='skip'?reviewMobilityTarget(request,{sourceActor:source,sourceToken:{...sourceTokenSnap.data(),id:request.sourceTokenId},targetActor:actor,targetToken:currentTarget,choice:decisions[entry.id]||{},worldTime:roomSnap.data().worldTime,byUid:userUid,room:roomSnap.data()}):null;let amounts=getSpellTargetAmounts(request,entry.id,decisions,actor,currentTarget,{mobilityReview,defenseReview,charmReview,hitPointPoolPlan:poolReview?.plan,reactionNegation:reactionNegationForTarget(roomSnap.data(),sourceKind,sourceActorId,request,entry.id),effects:[...effects.values()].map(e=>e.value).filter(e=>!deletes.has(e.id)&&conditionEffectMatchesToken(e,currentTarget)),knownEffects:knownTargetEffects,inactiveEffectIds:[...deletes.keys()],context:{...context,worldTime:roomSnap.data().worldTime??context.worldTime,initiative:roomSnap.data().initiativeState||context.initiative,spellTurns:roomSnap.data().spellTurns}});
   if(amounts.mobility?.profile?.kind==='bonus-dash')initialSpellDash=await prepareInitialSpellDash(transaction,{db,doc,roomCode,userUid,request,room:roomSnap.data(),actor:source,token:{...sourceTokenSnap.data(),id:request.sourceTokenId},effectId:'spell-'+request.id+'-'+index+'-buff'});
   if(charmReview)amounts={...amounts,charmReview};
   if(amounts.targetFacts)amounts={...amounts,targetFacts:recordSpellTargetFacts(request.targetFacts,amounts.targetFacts,userUid)};
   const recoveryAliases=(request.recovery||request.maximumHpDamage)&&linked?.kind==='characters'?extraTokens.filter(row=>row.collection==='tokens'&&row.token.visibility!=='dm'&&!row.token.spellForm&&!row.token.linkedMonsterId&&!row.token.linkedMonster?.id&&row.token.type!=='object'&&row.token.sourceType!=='object'&&!row.token.linkedObjectId&&actorKey(row.token)===linked.kind+':'+linked.id):[];
   if(amounts.recovery?.status==='ready'){const applied=applySpellTargetRecovery(request,entry.id,decisions[entry.id]||{},linked?actor:null,entry.token,{worldTime:roomSnap.data().worldTime},recoveryAliases.map(row=>({tokenId:row.id,token:row.token})));amounts.recovery={version:1,status:'applied',...applied};amounts.notes=[amounts.notes,applied.recoveredEffectIds.length?'Ended '+applied.recoveredEffectIds.length+' tracked maximum-HP reduction(s); maximum restored by '+applied.restoredMaximum+'.':'No tracked disease-removable maximum-HP reduction remained.'].filter(Boolean).join(' ');}
   if(amounts.forcedMovement&&amounts.forcedMovement.version===1){if(request.movementDamage)assertMovementDamageSource(request,sourceTokenSnap.data(),source);amounts.forcedMovement=await prepareSpellForcedMovement(transaction,{db,doc,roomCode,request,entry,actor,damage:amounts.damage,rule:amounts.forcedMovement,decision:decisions[entry.id]||{},objectCache:movementObjectCache});if(amounts.forcedMovement.status==='moved'){const movedActor=actors.get(conditionKey(entry.token));if(movedActor)recordSpellMovement(movedActor.value,{room:roomSnap.data(),token:{...entry.token,id:entry.id},from:amounts.forcedMovement.from,to:amounts.forcedMovement.to,kind:'forced',commandId:'forced-'+request.id});}amounts.notes=[amounts.notes,amounts.forcedMovement.status==='moved'?request.spellName+' '+amounts.forcedMovement.direction+' moved the creature '+amounts.forcedMovement.distanceFeet+' feet.':amounts.forcedMovement.reason].filter(Boolean).join(' ');}
   amounts=resolveSpellMovementDamage(request,amounts,sourceTokenSnap.data(),entry.token,source);
   const retaliationHits=captureTemporaryHpRetaliationHits({request,results:amounts.results,state:linked?.kind==='characters'?actor.combat||{}:entry.token,effects:knownTargetEffects,token:currentTarget,worldTime:roomSnap.data().worldTime});
   for(const hit of retaliationHits){
    if(!linked||actor.visibility==='dm'||stateFor(actor,linked.kind).activeSpellForm||sourceState.activeSpellForm||sourceTokenSnap.data().spellForm)throw Error('Review this melee retaliation using the original public creatures.');
    const eventKey=linked.kind+':'+linked.id+':'+hit.hitUnitId;if(!retaliationIds.has(eventKey))retaliationIds.set(eventKey,'retaliation-'+globalThis.crypto.randomUUID());
    const attacker=sourceTokenSnap.data(),event={version:1,...hit,id:retaliationIds.get(eventKey),originalAttackId:request.id,target:{tokenId:request.sourceTokenId,characterId:sourceKind==='characters'?sourceActorId:'',monsterId:sourceKind==='monsters'?sourceActorId:'',name:String(attacker.name||'Attacker').slice(0,300),sceneId:String(attacker.sceneId||''),floorId:String(attacker.floorId||'')},mapId:request.mapId,sceneId:String(entry.token.sceneId||''),floorId:String(entry.token.floorId||''),atWorldTime:roomSnap.data().worldTime,atMillis:Date.now(),byUid:userUid,status:'pending',request:null};
    event.request=createTemporaryHpRetaliationRequest(event);retaliationEvents.push(event);amounts.notes=[amounts.notes,'Saved '+hit.capture.amount+' cold retaliation from the temporary HP present before this melee hit. Resolve it in the protected creature’s Spell results.'].filter(Boolean).join(' ');
   }
   if(request.areaPlacement)amounts.notes=request.areaInitialDamage?'Area placed. Appearance damage is saved below for its captured targets.':'Area placed. Damage is queued on its turn triggers; casting deals no immediate damage.';
   const conditionActor=actors.get(conditionKey(entry.token));const targetConditions={...(entry.token.effectConditions||{})};let actorState=conditionActor?stateFor(conditionActor.value,conditionActor.kind):null;if(actorState)actorState.effectConditions={...(actorState.effectConditions||{})};
   for(const [id,effect] of effects){if(!conditionEffectMatchesToken(effect.value,currentTarget))continue;
    if(effect.value.type==='buff'&&effect.value.spell?.id===request.spellId&&effect.value.sourceId===request.sourceTokenId&&(amounts.modifiers?.length||amounts.defense||amounts.weaponBuff||amounts.mobility)||amounts.removesConditions.includes(effect.value.definitionId)||amounts.damage>0&&effect.value.spell?.endsOnDamage){deletes.set(id,effect.ref);delete targetConditions[id];if(actorState){delete actorState.effectConditions[id];if(actorState.spellHealingBlocks)delete actorState.spellHealingBlocks[id];}}
   }
   if(amounts.removesConditions.length){const keep=v=>!amounts.removesConditions.includes(request.recovery?recoveryConditionId(v):String(v).toLowerCase());if(Array.isArray(entry.token.conditions))entry.token.conditions=entry.token.conditions.filter(keep);if(Array.isArray(actorState?.conditions))actorState.conditions=actorState.conditions.filter(keep);
    if(request.recovery&&linked?.kind==='characters'){
     linked.recoveryConditionFields??=new Set();if(Array.isArray(actor.conditions)){const next=actor.conditions.filter(keep);if(next.length!==actor.conditions.length){actor.conditions=next;linked.recoveryConditionFields.add('conditions');}}
     if(Array.isArray(actor.spellcasting?.conditions)){const next=actor.spellcasting.conditions.filter(keep);if(next.length!==actor.spellcasting.conditions.length){actor.spellcasting.conditions=next;linked.recoveryConditionFields.add('spellcasting');}}
     for(const alias of recoveryAliases)if(Array.isArray(alias.token.conditions)){const next=alias.token.conditions.filter(keep);if(next.length!==alias.token.conditions.length){alias.token.conditions=next;alias.recoveryConditionsChanged=true;}}
    }
   }
   if(request.temporaryHpPool&&amounts.results.some(result=>result.outcome!=='skip')){
    if(!conditionActor||entry.token.spellForm)throw Error('Resolve temporary HP for this unlinked or transformed creature with the DM.');
    const now=roomSnap.data().worldTime;assertTemporaryHpRoomTime(now,now);if(now<request.castingContext.worldTime)throw Error('Room time is before this cast. Review its timing with the DM.');
    const expiresAtWorldTime=request.castingContext.worldTime+request.temporaryHpPool.durationSeconds,poolState=linked.kind==='characters'?actor.combat:entry.token;
    if(now>=expiresAtWorldTime||request.temporaryHp===0){amounts.temporaryHp=0;amounts.notes=now>=expiresAtWorldTime?'This temporary-HP spell expired before its result was applied.':'This spell granted no temporary HP.';}
    else{
     if(poolState.temporaryHpGrant!=null)absorbTemporaryHp(poolState,0,{worldTime:now});
     const choice=decisions[entry.id]?.temporaryHpChoice||'',current=readTemporaryHpPool(poolState);if(current.needsReview)throw Error(current.reason);if(current.remaining>0&&!['keep','replace'].includes(choice))throw Error('Choose whether to keep the current temporary HP or replace it with this spell.');assertTemporaryHpPoolFacts(poolState,decisions[entry.id]?.temporaryHpExpected,{worldTime:now});
     const grant={version:1,effectId:request.temporaryHpPool.effectId,castId:request.id,maximum:request.temporaryHp,expiresAtWorldTime},applied=grantTemporaryHpPool(poolState,grant,{choice:decisions[entry.id]?.temporaryHpChoice||''});
     amounts.temporaryHpDecision={choice:applied.applied?'replace':'keep',offered:request.temporaryHp,remaining:applied.remaining};
     if(!applied.applied){amounts.temporaryHp=0;amounts.notes='Kept the existing temporary-HP pool.';}
     else{
      const prior=applied.previousGrant,previous=prior&&effects.get(prior.effectId)?.value;
      if(previous?.spell?.temporaryHpPool===true&&!previous.spell.temporaryHpNeedsReview&&previous.spell.castId===prior.castId&&previous.spell.targetActorKey===conditionKey(entry.token)){deletes.set(prior.effectId,effects.get(prior.effectId).ref);delete targetConditions[prior.effectId];delete actorState.effectConditions[prior.effectId];}
      const record=normalizeEffectInstance({id:grant.effectId,definitionId:'spell-temporary-hp',name:request.spellName,type:'buff',description:request.temporaryHp+' temporary HP; ends when this pool is exhausted, replaced, or its duration expires.',modifiers:[],roomCode,sourceId:request.sourceTokenId,targetTokenId:entry.id,targetCharacterId:entry.captured.characterId,createdByUid:userUid,createdAtMillis:request.createdAtMillis,duration:{mode:'world-time',value:request.temporaryHpPool.durationSeconds,unit:'seconds',expiresAtWorldTime},spell:{id:request.spellId,castId:request.id,sourceActorKey:sourceKind+':'+sourceActorId,targetActorKey:conditionKey(entry.token),temporaryHpPool:true,...(request.temporaryHpPool.version===2?{temporaryHpRetaliation:structuredClone(request.temporaryHpPool.retaliation)}:{})}});
      if(!record||record.spell.temporaryHpPool!==true)throw Error('Review the temporary-HP effect before applying it.');
      targetConditions[record.id]='spell-temporary-hp';actorState.effectConditions[record.id]='spell-temporary-hp';writes.push({ref:doc(db,'rooms',roomCode,'effects',record.id),value:{...serializeEffectInstance(record),updatedAt:serverTimestamp()}});amounts.notes='Applied '+request.temporaryHp+' temporary HP from '+request.spellName+'.';
     }
     if(linked.kind==='characters'){entry.token.temporaryHp=actor.combat.temporaryHp;entry.token.temporaryHpGrant=structuredClone(actor.combat.temporaryHpGrant??null);}
    }
   }
   if(amounts.stabilization){if(!actorState||entry.token.spellForm)throw Error('Link the original living creature before recording stabilization.');stabilizeCreatureState(actorState);if(linked?.kind==='characters'){entry.token.currentHp=actor.combat.currentHp;entry.token.hp={...(entry.token.hp||{}),current:actor.combat.currentHp};}}
   let previousHp,nextHp;
   if(request.maximumHpDamage){
    if(!maximumHpEffectIds.has(entry.id))maximumHpEffectIds.set(entry.id,'max-hp-'+globalThis.crypto.randomUUID());
    const applied=applyMaximumHpDamageTarget({request,actor:linked?actor:null,actorKey:linked?linked.kind+':'+linked.id:'',token:entry.token,tokenId:entry.id,damageTaken:amounts.damage,outcome:amounts.results[0].outcome,effectId:maximumHpEffectIds.get(entry.id),worldTime:roomSnap.data().worldTime,decision:decisions[entry.id]||{}});
    previousHp=applied.previousHp;nextHp=applied.nextHp;amounts.damage=applied.damageTaken;amounts.maximumHpDamage=applied;
    if(applied.alreadyRecorded)for(const hit of amounts.results)hit.damage=0;
    amounts.notes=[amounts.notes,applied.alreadyRecorded?'The existing reduction was retained; damage was not applied again.':applied.maximumHp?.status==='expired-before-application'?'The original maximum-HP duration ended before resolution; no new reduction remains.':applied.maximumReduction>0?'Saved maximum-HP reduction: '+applied.maximumReduction+'. Current maximum: '+applied.maximum+'. Stronger castings take precedence; recovery restores the maximum without healing lost HP.':'No new maximum-HP reduction.'].filter(Boolean).join(' ');
   }
   if(!request.maximumHpDamage&&(amounts.damage||amounts.healing||amounts.temporaryHp&&!request.temporaryHpPool)){
    if(linked?.kind==='characters'){
     previousHp=Number(actor.combat?.currentHp);if(!Number.isFinite(previousHp)||!(Number(actor.combat?.maxHp)>0))throw new Error('Set target HP before applying this spell.');
     for(const hit of amounts.results)if(hit.damage)applyGameplayAction(actor,{type:'damage',amount:hit.damage,context:{worldTime:roomSnap.data().worldTime,characterId:linked.id}});
     if(amounts.healing){const healed=applySpellTargetHealing({actor,actorKind:'characters',token:entry.token,logicalActor:conditionActor?.value||actor,effects:healingTargetEffects,knownEffects:knownTargetEffects,inactiveEffectIds:[...deletes.keys()],context:{...context,tokenId:entry.id,worldTime:roomSnap.data().worldTime??context.worldTime,initiative:roomSnap.data().initiativeState||context.initiative,spellTurns:roomSnap.data().spellTurns},decision:decisions[entry.id]||{},rules:request.rules},amounts.healing);amounts.healingApplied=healed.healing;}
     if(amounts.temporaryHp)applyGameplayAction(actor,{type:'set-temp-hp',amount:Math.max(Number(actor.combat.temporaryHp)||0,amounts.temporaryHp)});
     if(Object.hasOwn(actor.combat,'temporaryHpGrant'))entry.token.temporaryHpGrant=structuredClone(actor.combat.temporaryHpGrant);
     entry.token.temporaryHp=actor.combat.temporaryHp;nextHp=actor.combat.currentHp;actor.currentHp=nextHp;entry.token.currentHp=nextHp;entry.token.hp={...(entry.token.hp||{}),current:nextHp};
    }else{
     previousHp=Number(entry.token.currentHp??entry.token.hp?.current);const maximum=Number(entry.token.maxHp??entry.token.hp?.maximum);
     if(!Number.isFinite(previousHp)||!Number.isFinite(maximum)||maximum<1)throw new Error('Set target HP before applying this spell.');
     nextHp=previousHp;let temporaryHp=Math.max(0,Number(entry.token.temporaryHp)||0);
     for(const hit of amounts.results){if(!hit.damage)continue;const owned=entry.token.temporaryHpGrant!=null?absorbTemporaryHp(entry.token,hit.damage,{worldTime:roomSnap.data().worldTime}):null,absorbed=owned?owned.absorbed:Math.min(temporaryHp,hit.damage);temporaryHp=owned?owned.remaining:temporaryHp-absorbed;const overflow=Math.max(0,hit.damage-absorbed-nextHp);nextHp=Math.max(0,nextHp-hit.damage+absorbed);if(entry.token.spellForm)applySpellFormDamage(conditionActor,hit.damage,overflow,{worldTime:roomSnap.data().worldTime});if(linked){const next=applyMonsterConcentrationEvent(actor,{type:'damage',amount:hit.damage,currentHp:nextHp});actor.spellcasting=next.spellcasting;}}
     if(amounts.healing){entry.token.currentHp=nextHp;const healed=applySpellTargetHealing({actor,actorKind:'monsters',token:entry.token,logicalActor:conditionActor?.value||actor,effects:healingTargetEffects,knownEffects:knownTargetEffects,inactiveEffectIds:[...deletes.keys()],context:{...context,tokenId:entry.id,worldTime:roomSnap.data().worldTime??context.worldTime,initiative:roomSnap.data().initiativeState||context.initiative,spellTurns:roomSnap.data().spellTurns},decision:decisions[entry.id]||{},rules:request.rules},amounts.healing);nextHp=healed.nextHp;amounts.healingApplied=healed.healing;}else if(linked)reconcileStability(actor.spellcasting,{currentHp:nextHp});temporaryHp=Math.max(temporaryHp,amounts.temporaryHp);
     entry.token.currentHp=nextHp;entry.token.hp={...(entry.token.hp||{}),current:nextHp};entry.token.temporaryHp=temporaryHp;
    }
   }
   if(linked?.kind==='characters'&&((request.maximumHpDamage&&Number.isFinite(actor.combat?.currentHp)&&Number.isFinite(actor.combat?.maxHp))||request.recovery&&(maximumHp?.changed||amounts.recovery?.changed||amounts.healingApplied!==undefined)))for(const alias of recoveryAliases){const state=actor.combat;alias.token.currentHp=state.currentHp;alias.token.maxHp=state.maxHp;alias.token.hp={...(alias.token.hp||{}),current:state.currentHp,maximum:state.maxHp};alias.token.temporaryHp=state.temporaryHp??0;if(Object.hasOwn(state,'temporaryHpGrant'))alias.token.temporaryHpGrant=structuredClone(state.temporaryHpGrant);alias.hpChanged=true;}
   if(amounts.forcedMovement?.version===2){amounts.forcedMovement=await prepareRandomSpellMovement(transaction,{db,doc,roomCode,request,entry,actor,logicalActor:conditionActor?.value||actor,before:randomMovementBefore,decision:decisions[entry.id]||{},context:{...context,worldTime:roomSnap.data().worldTime??context.worldTime,initiative:roomSnap.data().initiativeState||context.initiative,spellTurns:roomSnap.data().spellTurns},inactiveEffectIds:[...deletes.keys()],objectCache:movementObjectCache,directionDice:randomMovementDice,random});amounts.notes=[amounts.notes,(amounts.forcedMovement.roll?'Direction d4 '+amounts.forcedMovement.roll.total+' ('+amounts.forcedMovement.direction+'). ':'')+(amounts.forcedMovement.status==='moved'?'Moved '+amounts.forcedMovement.distanceFeet+' feet without spending turn movement or provoking an opportunity attack.':amounts.forcedMovement.reason)].filter(Boolean).join(' ');}
   if(amounts.forcedMovement?.version===3){const movement=await prepareReactionSpellMovement(transaction,{db,doc,roomCode,userUid,room:roomSnap.data(),request,entry,actor,logicalActor:conditionActor?.value||actor,before:randomMovementBefore,decision:decisions[entry.id]||{},context:{...context,worldTime:roomSnap.data().worldTime??context.worldTime,initiative:roomSnap.data().initiativeState||context.initiative,spellTurns:roomSnap.data().spellTurns},inactiveEffectIds:[...deletes.keys()],objectCache:movementObjectCache});amounts.forcedMovement=movement.result;if(movement.economy)writes.push({ref:movement.economy.ref,value:{...movement.economy.value,updatedAt:serverTimestamp()}});if(movement.result.status==='moved'&&conditionActor)recordSpellMovement(conditionActor.value,{room:roomSnap.data(),token:{...entry.token,id:entry.id},from:movement.result.from,to:movement.result.to,kind:'forced',commandId:'reaction-'+request.id});amounts.notes=[amounts.notes,movement.result.status==='moved'?'Spent one target reaction and moved '+movement.result.distanceFeet+' feet on the DM-reviewed safe route; opportunity attacks require the DM.':movement.result.reason].filter(Boolean).join(' ');}
   actorState=conditionActor?stateFor(conditionActor.value,conditionActor.kind):null;
   const wardEffects=amounts.conditions.some(id=>['charmed','frightened','possessed'].includes(id))&&knownTargetEffects.some(effect=>(effect.spell||effect.timing?.spell)?.defense?.profile?.kind==='creature-ward'||(effect.spell||effect.timing?.spell)?.defenseNeedsReview)?(await readCombatEffectContext(transaction,{db,doc,roomCode,token:currentTarget,context:{worldTime:roomSnap.data().worldTime,initiative:roomSnap.data().initiativeState,spellTurns:roomSnap.data().spellTurns}})).effects:[];
   const wardPrevented=[];
   for(const conditionId of amounts.conditions){
    const ward=reviewCreatureWardCondition({sourceActor:source,sourceToken:{...sourceTokenSnap.data(),id:request.sourceTokenId},targetActor:conditionActor?.value||actor,targetToken:currentTarget,targetEffects:wardEffects,conditionId,sourceCreatureType:decisions[entry.id]?.wardSourceCreatureType||'',sourceReviewNote:decisions[entry.id]?.wardSourceReviewNote||''});if(ward.notes.length)amounts.notes=[amounts.notes,...ward.notes].filter(Boolean).join(' ');if(ward.prevented){wardPrevented.push(conditionId);continue;}
    const condition=request.conditions.find(c=>c.id===conditionId||c.choice?.includes(conditionId));const definition=defaultEffectRegistry.get(conditionId);if(!definition)throw new Error('That condition is unavailable.');
    let duration=prepareSpellDuration(request,condition,entry.captured);
    if(!prepareSpellTurnExpiry(request,condition,entry.captured) && condition.nextSourceTurn && request.castingContext?.initiative?.combatActive && request.castingContext.initiative.currentCombatantId===request.sourceTokenId)duration={...duration,expiresAtTurnCounter:duration.expiresAtTurnCounter+request.castingContext.initiative.initiativeOrder.length};
    const record=normalizeEffectInstance({...definition,modifiers:[...definition.modifiers,...(condition.modifiers||[])],definitionId:conditionId,id:'spell-'+request.id+'-'+index+'-'+conditionId,name:definition.name+' · '+request.spellName,roomCode,sourceId:request.sourceTokenId,targetTokenId:entry.id,targetCharacterId:entry.captured.characterId,createdByUid:userUid,createdAtMillis:request.createdAtMillis,duration,spell:{...(request.charm?{charm:clone(request.charm)}:{}),id:request.spellId,castId:request.id,sourceActorKey:sourceKind+':'+sourceActorId,...(prepareSpellTurnExpiry(request,condition,entry.captured)?{turnExpiry:prepareSpellTurnExpiry(request,condition,entry.captured)}:{}),targetActorKey:conditionKey(entry.token),concentrationActorKey:request.concentration&&condition.duration!=='until-removed'?sourceKind+':'+sourceActorId:'',concentrationStartedAtMillis:request.concentrationStartedAtMillis||0,...(condition.damageSave?{damageSave:{...structuredClone(condition.damageSave),...(request.saveEnding?.conditionId===conditionId?{saveEndingVersion:1}:{})}}:{}),...(request.saveEnding?.conditionId===conditionId?{saveEndingVersion:1}:{}),repeatSave:condition.repeatSave||'',...(condition.repeatSave?{repeatSaveTiming:{...captureConditionRepeatTiming(roomSnap.data(),conditionKey(entry.token),0,entry.id),...(request.saveEnding?.conditionId===conditionId?{saveEndingVersion:1}:{})}}:{}),escapeCheck:condition.escapeCheck||'',repeatWhen:condition.repeatWhen||'',saveDc:request.save?.dc??null,endsOnDamage:condition.endsOnDamage===true,...(condition.wakeActionVersion===1?{wakeActionVersion:1,hitPointPoolVersion:1}:{}),...(condition.requiresCondition?{dependsOnCondition:condition.requiresCondition}:{})}});
    if(getEffectExpirationReason(record,{...context,worldTime:roomSnap.data().worldTime??context.worldTime,initiative:roomSnap.data().initiativeState||context.initiative,spellTurns:roomSnap.data().spellTurns}))continue;
    if(request.charm&&conditionId==='charmed')charmEffects.push(record);targetConditions[record.id]=conditionId;if(request.saveEnding?.conditionId===conditionId)saveEndingApplied=true;if(actorState)actorState.effectConditions[record.id]=conditionId;
    if(getSpellcasterBlockReason({conditions:[conditionId]})){
     if(conditionActor?.kind==='characters')applyGameplayAction(conditionActor.value,{type:'end-concentration'});
     else if(conditionActor){conditionActor.value.spellcasting=applyMonsterConcentrationEvent(conditionActor.value,{type:'condition',condition:conditionId}).spellcasting;}
     if(conditionActor)actorState=stateFor(conditionActor.value,conditionActor.kind);
    }
    writes.push({ref:doc(db,'rooms',roomCode,'effects',record.id),value:{...serializeEffectInstance(record),updatedAt:serverTimestamp()}});
   }
   if(wardPrevented.length)amounts.conditions=amounts.conditions.filter(id=>!wardPrevented.includes(id));
   if(amounts.modifiers?.length||amounts.optionalBonus||amounts.defense||amounts.weaponBuff||amounts.mobility||amounts.outline){
    const record=normalizeEffectInstance({id:'spell-'+request.id+'-'+index+'-buff',definitionId:'spell-buff',name:request.spellName,type:!amounts.mobility&&!amounts.weaponBuff&&!amounts.defense&&!amounts.optionalBonus&&amounts.modifiers.every(m=>m.mode==='penalty')?'debuff':'buff',modifiers:amounts.modifiers||[],...(amounts.optionalBonus?{description:'One optional d'+amounts.optionalBonus.die+' on one '+amounts.optionalBonus.kind+'. Choose before or after rolling; using it ends this spell.'}:{}),roomCode,sourceId:request.sourceTokenId,targetTokenId:entry.id,targetCharacterId:entry.captured.characterId,createdByUid:userUid,createdAtMillis:request.createdAtMillis,duration:prepareEffectDuration(spellDuration(request,{}),{...request.castingContext,sourceTokenId:request.sourceTokenId,targetTokenId:entry.id}),spell:{...(amounts.outline?{outline:amounts.outline,sourceActorKey:sourceKind+':'+sourceActorId}:{}),...(amounts.mobility?{mobility:amounts.mobility,sourceActorKey:sourceKind+':'+sourceActorId}:{}),...(amounts.weaponBuff?{weaponBuff:amounts.weaponBuff,sourceActorKey:sourceKind+':'+sourceActorId}:{}),...(amounts.defense?{defense:{version:amounts.defense.version,profile:amounts.defense.profile},defenseReview:amounts.defense.review,sourceActorKey:sourceKind+':'+sourceActorId}:{}),...(amounts.optionalBonus?{optionalBonus:amounts.optionalBonus}:{}),id:request.spellId,castId:request.id,targetActorKey:conditionKey(entry.token),concentrationActorKey:request.concentration?sourceKind+':'+sourceActorId:'',concentrationStartedAtMillis:request.concentrationStartedAtMillis||0}});
    if(!getEffectExpirationReason(record,context)){if(amounts.defense)defenseEffects.push(record);targetConditions[record.id]='spell-buff';if(actorState)actorState.effectConditions[record.id]='spell-buff';writes.push({ref:doc(db,'rooms',roomCode,'effects',record.id),value:{...serializeEffectInstance(record),updatedAt:serverTimestamp()}});amounts.notes=amounts.outline?'Applied the original timed outline. Seen-target advantage and invisibility-benefit restrictions are checked on actual attacks.':amounts.mobility?(amounts.mobility.profile.kind==='safe-fall'?'Applied the original one-minute Feather Fall benefit. Resolve actual descent and landing in Falling creatures; ordinary movement is unchanged.':amounts.mobility.profile.kind==='bonus-dash'?'Applied the original concentrated bonus-Dash benefit.':'Applied the original timed movement benefit; jumping still spends ordinary movement.'):amounts.weaponBuff?'Weapon hits gain '+amounts.weaponBuff.profile.damage.dice+' '+amounts.weaponBuff.profile.damage.damageType+' while the original spell lasts. Resolve each actual hit through its bonus controls.':amounts.defense?'Applied the reviewed source-bound '+(amounts.defense.profile.kind==='creature-ward'?'creature ward.':'base-armor defense.'):amounts.optionalBonus?'Applied one optional d'+amounts.optionalBonus.die+' '+amounts.optionalBonus.kind+' bonus; the target chooses when to use it.':'Applied '+request.spellName+' modifiers.';}
   }
   for(const rider of amounts.riders){
    if(rider.creatureTypes){const known=spellRiderCreatureType(conditionActor?.value||{},entry.token),choice=decisions[entry.id]?.riderCreatureType;if(!known&&!['undead','other'].includes(choice))throw new Error('Confirm the target creature type for '+request.spellName+'.');if(!rider.creatureTypes.includes(known||choice))continue;}
    if(rider.consumeOn==='saving-throw-made'&&request.castingContext?.initiative?.combatActive&&!prepareSpellTurnExpiry(request,rider,entry.captured))throw Error('This next-save effect needs a tracked caster turn. Resolve the older or untracked cast with the DM.');
    let duration=prepareSpellDuration(request,rider,entry.captured);
    if(!prepareSpellTurnExpiry(request,rider,entry.captured)&&rider.nextTurn&&rider.duration.includes('end')&&request.castingContext?.initiative?.combatActive&&request.castingContext.initiative.currentCombatantId===(rider.duration.includes('source')?request.sourceTokenId:entry.id))duration={...duration,expiresAtTurnCounter:duration.expiresAtTurnCounter+request.castingContext.initiative.initiativeOrder.length};
    const record=normalizeEffectInstance({id:'spell-'+request.id+'-'+index+'-'+rider.id,definitionId:'spell-rider',name:request.spellName,type:rider.modifiers.every(modifier=>modifier.kind==='scoped-damage-resistance')?'buff':'debuff',description:describeSpellRider(rider),modifiers:rider.modifiers,roomCode,sourceId:request.sourceTokenId,targetTokenId:entry.id,targetCharacterId:entry.captured.characterId,createdByUid:userUid,createdAtMillis:request.createdAtMillis,duration,spell:{...(rider.activation?{activationVersion:1,activation:captureRiderActivation(request,rider)}:{}),concentrationActorKey:request.concentration?sourceKind+':'+sourceActorId:'',concentrationStartedAtMillis:request.concentrationStartedAtMillis||0,id:request.spellId,castId:request.id,riderId:rider.id,...(rider.consumeOn?{consumeOn:rider.consumeOn,...(rider.consumeOn==='saving-throw-made'?{saveConsumptionVersion:rider.saveConsumptionVersion}:{})}:{}),sourceActorKey:sourceKind+':'+sourceActorId,...(prepareSpellTurnExpiry(request,rider,entry.captured)?{turnExpiry:prepareSpellTurnExpiry(request,rider,entry.captured)}:{}),castTurnCounter:Number(request.castingContext?.initiative?.turnCounter)||0,targetActorKey:conditionKey(entry.token)}});
    if(rider.consumeOn==='saving-throw-made'&&getEffectExpirationReason(record,{...context,worldTime:roomSnap.data().worldTime??context.worldTime,initiative:roomSnap.data().initiativeState||context.initiative,spellTurns:roomSnap.data().spellTurns})){amounts.notes=[amounts.notes,'The next-save effect expired before these results were applied.'].filter(Boolean).join(' ');continue;}
    if(!getEffectExpirationReason(record,{...context,worldTime:roomSnap.data().worldTime??context.worldTime,initiative:roomSnap.data().initiativeState||context.initiative,spellTurns:roomSnap.data().spellTurns})){targetConditions[record.id]='spell-rider';if(actorState){actorState.effectConditions[record.id]='spell-rider';const healingBlock=summarizeHealingBlock(record);if(healingBlock){actorState.spellHealingBlocks={...(actorState.spellHealingBlocks||{}),[record.id]:healingBlock};}}writes.push({ref:doc(db,'rooms',roomCode,'effects',record.id),value:{...serializeEffectInstance(record),updatedAt:serverTimestamp()}});amounts.notes=[amounts.notes,record.name+' applied.'].filter(Boolean).join(' ');}
   }
   if(request.periodicHealing&&amounts.results.some(result=>result.outcome!=='skip')){const life=getHealingEligibility(actor,entry.token,decisions[entry.id]||{},request.rules);if(life.needsReview)throw Error(life.reason);if(life.eligible&&!isKnownDeadCreature(conditionActor?.value||actor,entry.token)){if(periodicSchedules.length>=64)throw Error('Resolve existing recurring-healing effects before activating another.');activatedHealing=activatePeriodicHealing(request,{token:{...entry.token,id:entry.id},userUid,room:roomSnap.data()});amounts.notes=[amounts.notes,roomSnap.data().worldTime>=activatedHealing.expiresAtWorldTime?'The recurring duration has ended; any unresolved earlier intervals require a DM decision.':'Recurring healing is active; ordinary ticks and any missed intervals are tracked separately.'].filter(Boolean).join(' ');}}
   entry.token.effectConditions=targetConditions;
   if(initialSpellDash)amounts={...amounts,mobilityDash:initialSpellDash.event,notes:amounts.notes+' '+initialSpellDash.event.reason};
   results.push({tokenId:entry.id,name:entry.token.name||entry.captured.name,...amounts,...(maximumHp?.changed?{maximumHpChanged:true}:{}),...(previousHp===undefined?{}:{previousHp,nextHp})});
  }
  if(request.saveEnding&&!saveEndingApplied&&!tokenEntries.some(entry=>decisions[entry.id]?.outcome==='skip'))request.saveEndingResult={version:1,ended:clearConcentrationForSpell(sourceState,request.spellId,request.concentrationStartedAtMillis),reason:'No continuing condition remained after the initial saving throw or eligibility decision.'};
  for(const entry of [...tokenEntries,...extraTokens]){entry.token.effectConditions={...(entry.token.effectConditions||{})};for(const id of deletes.keys())delete entry.token.effectConditions[id];}
  const entities=await prepareSpellEntities(transaction,{db,doc,roomCode,userUid,sourceKind,sourceActorId,sourceState:stateFor(actors.get(sourceKind+':'+sourceActorId).value,sourceKind),request,decisions,tokenEntries,actors,serverTimestamp,roomData:roomSnap.data()});
  if(entities.records.length&&results.length)results[0].notes='Created '+entities.records.length+' independent spell creatures. The DM controls their combat.';
  // HP, every condition, and the completion marker commit together; retries never roll again.
  const completedRequest=stateFor(actors.get(sourceKind+':'+sourceActorId).value,sourceKind).spellOutcomes.find(r=>r.id===requestId);
  const reactionHistory=reactionWindows(roomSnap.data()).filter(w=>matchesReactionEvent(w,sourceKind,sourceActorId,request.id));if(reactionHistory.length)completedRequest.reactions=structuredClone(reactionHistory);
  if(request.damageChoices){const selected=getSpellDamageChoiceSelections(request,decisions,{allowMissing:true});if(Object.keys(selected).length===request.damageChoices.components.length)completedRequest.damageChoiceSelections=selected;}
  if(request.linkedTargets)completedRequest.linkedTargetReview={...(request.linkedTargets.profile.primaryRequiresSight===false?{primaryVisibilityRequired:false}:{confirmedPrimaryVisibility:true}),confirmedDeclaredGeometry:true,byUid:userUid,atMillis:Date.now()};
  if(request.periodicHealing)completedRequest.periodicHealingResult={status:activatedHealing?(roomSnap.data().worldTime>=activatedHealing.expiresAtWorldTime?'expired-pending-review':'active'):'not-applied',scheduleId:activatedHealing?.id||''};
  if(poolReview)completedRequest.hitPointPoolResult={version:1,plan:poolReview.plan,review:poolReview.snapshot,note:poolReview.note,byUid:userUid};
  if(request.terrain)completedRequest.terrainResult={status:terrain?'active':'expired-before-resolution',groundElevation:decisions.$spell.terrainElevation,reviewedByUid:userUid};
  if(request.repeatAttack)completedRequest.repeatAttackResult=settleInitialRepeatAttack(stateFor(actors.get(sourceKind+':'+sourceActorId).value,sourceKind),completedRequest,{status:'applied',worldTime:roomSnap.data().worldTime,review:repeatReview,byUid:userUid});
  let repeatMarkerRows,repeatEndingHistory;if(request.repeatAttack&&completedRequest.repeatAttackResult.status==='active'){const weapon=stateFor(actors.get(sourceKind+':'+sourceActorId).value,sourceKind).spellRepeatAttacks.find(row=>row.id===request.repeatAttack.state.id);repeatMarkerRows=await addRepeatAttackMarker(roomSnap.data(),weapon);repeatEndingHistory=settleRepeatAttackReplacementHistory(roomSnap.data(),repeatMarkerRows,stateFor(actors.get(sourceKind+':'+sourceActorId).value,sourceKind),userUid);}
  let activatedDelayedDamage=null;if(request.delayedDamage){activatedDelayedDamage=activateDelayedDamage(request,results[0]?.results?.[0]?.outcome,roomSnap.data());if(activatedDelayedDamage&&(delayedSchedules.length>=64||delayedSchedules.some(row=>row.id===activatedDelayedDamage.id)||new TextEncoder().encode(JSON.stringify([...delayedSchedules,activatedDelayedDamage])).length>200000))throw Error('Resolve existing delayed-damage events before adding this cast.');completedRequest.delayedDamageResult={status:activatedDelayedDamage?'pending':'not-applied',scheduleId:activatedDelayedDamage?.id||''};if(results[0])results[0].notes=[results[0].notes,activatedDelayedDamage?'Saved '+activatedDelayedDamage.capture.roll.total+' later '+activatedDelayedDamage.capture.profile.damageType+' damage for the end of the target’s next turn.':'No later hit was created by this attack result.'].filter(Boolean).join(' ');}
  const boomEvent=createWeaponCantripBoomEvent(request,roomSnap.data(),tokenEntries[0]?.token,results[0]?.results?.[0]?.outcome,actors.get(conditionKey(tokenEntries[0]?.token||{}))?.value||{}),boomRows=appendWeaponCantripBoom(roomSnap.data(),boomEvent)||settleWeaponCantripBoomResult(roomSnap.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId});
  if(boomEvent){completedRequest.weaponCantripBoomEventId=boomEvent.id;if(results[0])results[0].notes+=' Review willing movement or expiration in the Booming Blade follow-up controls.';}
  const leapEvent=createWeaponCantripLeapEvent(request,roomSnap.data(),sourceTokenSnap.data(),tokenEntries[0]?.token,results[0]?.results?.[0]?.outcome),leapRows=appendWeaponCantripLeap(roomSnap.data(),leapEvent)||settleWeaponCantripLeapResult(roomSnap.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId});
  if(leapEvent){completedRequest.weaponCantripLeapEventId=leapEvent.id;if(results[0])results[0].notes+=' Choose or decline the separate green-fire leap in the follow-up controls.';}
  const weaponBuffHitRows=settleWeaponBuffHit(roomSnap.data(),request,{sourceActorKey:sourceKind+':'+sourceActorId});
  const defenseRows=await registerDefenseResults(roomSnap.data(),request,sourceKind+':'+sourceActorId,results,defenseEffects,[...deletes.keys()],userUid);
  const charmRows=await registerCharmResults(roomSnap.data(),request,sourceKind+':'+sourceActorId,results,charmEffects,userUid);
  completedRequest.status='applied';completedRequest.resolvedAtMillis=Date.now();completedRequest.results=results;
  if(request.areaPlacement&&request.areaInitialDamage){
   const sourceActor=actors.get(sourceKind+':'+sourceActorId).value,zone=stateFor(sourceActor,sourceKind).spellAreas.find(z=>z.id===request.id),seen=new Set(),captured=[];
   for(const entry of tokenEntries){const key=actorKey(entry.token)||entry.id;if(seen.has(key)||!request.areaCastTargetIds.includes(entry.id)||!spellAreaTargetEligible(zone,{...entry.token,id:entry.id}))continue;seen.add(key);captured.push({...entry.token,id:entry.id});}
   if(captured.length){const initial=createSpellAreaTriggerRequest(zone,captured,'cast',{id:request.areaInitialId,initiative:request.castingContext.initiative,worldTime:request.castingContext.worldTime,damage:request.areaInitialDamage});queueSpellOutcome(sourceActor,initial,sourceKind);for(const token of captured)zone.receipts.push(spellAreaEventKey(zone,token,'cast',request.castingContext.initiative.turnCounter));}
  }
  if(retaliationEvents.length){
   retaliationRows=[...(retaliationRows||readTemporaryHpRetaliations(roomSnap.data())),...retaliationEvents];readTemporaryHpRetaliations({spellTemporaryHpRetaliations:retaliationRows});
   for(const event of retaliationEvents){const owner=actors.get(event.sourceActorKey);if(!owner)throw Error('The original protected creature is unavailable.');queueSpellOutcome(owner.value,event.request,owner.kind);}
  }
  const repeatRollMarkers=await saveRepeatAttackRollReceipt(roomSnap.data(),request);
  assertScope();
  if(results.some(row=>row.forcedMovement)&&request.forcedMovement?.profile?.version===2)transaction.update(roomRef,{spellRandomMovementRevision:nextRandomMovementRevision(roomSnap.data()),updatedAt:serverTimestamp()});
  if(initialSpellDash)transaction.update(roomRef,{spellDashUses:initialSpellDash.uses,...(initialSpellDash.movement?toRoomMovementFields(initialSpellDash.movement):{}),updatedAt:serverTimestamp()});
  if(boomRows)transaction.update(roomRef,{spellWeaponCantripBooms:boomRows,updatedAt:serverTimestamp()});
  if(leapRows)transaction.update(roomRef,{spellWeaponCantripLeaps:leapRows,updatedAt:serverTimestamp()});
  if(repeatRollMarkers)transaction.update(roomRef,{spellRepeatAttackMarkers:repeatRollMarkers});
  if(request.repeatAttack)transaction.update(roomRef,{spellRepeatAttackRevision:nextRepeatAttackRoomRevision(roomSnap.data()),...(repeatMarkerRows?{spellRepeatAttackMarkers:repeatMarkerRows}:{}),...(repeatEndingHistory?{spellRepeatAttackHistory:repeatEndingHistory}:{}),updatedAt:serverTimestamp()});
  if(activatedDelayedDamage)transaction.update(roomRef,{spellDelayedDamageSchedules:[...delayedSchedules,activatedDelayedDamage],updatedAt:serverTimestamp()});
  if(activatedHealing)transaction.update(roomRef,{spellHealingSchedules:[...periodicSchedules,activatedHealing],updatedAt:serverTimestamp()});
  if(poolResultRows)transaction.update(roomRef,{spellHitPointPoolResults:poolResultRows,updatedAt:serverTimestamp()});
  if(terrainSaveUpdates)transaction.update(roomRef,{spellTerrainSaves:terrainSaveUpdates,updatedAt:serverTimestamp()});
  if(terrain)transaction.update(roomRef,{spellTerrains:[...priorTerrains,terrain],updatedAt:serverTimestamp()});
  const appliedSaveEvents=settleSavingThrowEvents(manualSaves.room,{sourceKind,sourceActorId,requestId});if(appliedSaveEvents)transaction.update(roomRef,{savingThrowEvents:appliedSaveEvents,updatedAt:serverTimestamp()});
  const closedInterruption=finishCastInterruption(roomSnap.data(),sourceKind,sourceActorId,request);if(closedInterruption.receipt){request.interruption=closedInterruption.receipt;transaction.update(roomRef,{castInterruptions:closedInterruption.rows,updatedAt:serverTimestamp()});}
  if(retaliationRows)transaction.update(roomRef,{spellTemporaryHpRetaliations:retaliationRows,updatedAt:serverTimestamp()});
  if(weaponBuffHitRows)transaction.update(roomRef,{spellWeaponBuffHits:weaponBuffHitRows,updatedAt:serverTimestamp()});
  if(defenseRows)transaction.update(roomRef,{spellDefenseEvents:defenseRows,updatedAt:serverTimestamp()});
  if(charmRows)transaction.update(roomRef,{spellCharmEvents:charmRows,updatedAt:serverTimestamp()});
  if(reactionHistory.length)transaction.update(roomRef,{reactionWindows:reactionWindows(roomSnap.data()).map(w=>matchesReactionEvent(w,sourceKind,sourceActorId,request.id)?{...w,archived:true}:w),updatedAt:serverTimestamp()});
  for(const entry of tokenEntries)transaction.update(entry.ref,{...(results.find(r=>r.tokenId===entry.id)?.forcedMovement?.status==='moved'?{x:entry.token.x,y:entry.token.y,...(request.movementDamage?{elevation:entry.token.elevation}:{} )}:{}),...(entry.token.currentHp===undefined?{}:{currentHp:entry.token.currentHp}),...(entry.token.maxHp===undefined?{}:{maxHp:entry.token.maxHp}),...(entry.token.hp?{hp:entry.token.hp}:{}),...(entry.token.temporaryHp===undefined?{}:{temporaryHp:entry.token.temporaryHp}),...(entry.token.temporaryHpGrant===undefined?{}:{temporaryHpGrant:entry.token.temporaryHpGrant}),...(entry.token.spellMaximumHp===undefined?{}:{spellMaximumHp:entry.token.spellMaximumHp}),...(entry.token.spellMaximumHpDisplay===undefined?{}:{spellMaximumHpDisplay:entry.token.spellMaximumHpDisplay}),...(entry.token.conditions?{conditions:entry.token.conditions}:{}),effectConditions:entry.token.effectConditions,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  for(const entry of extraTokens)transaction.update(entry.ref,{...(entry.recoveryConditionsChanged?{conditions:entry.token.conditions}:{}),...(entry.hpChanged?{currentHp:entry.token.currentHp,maxHp:entry.token.maxHp,hp:entry.token.hp,temporaryHp:entry.token.temporaryHp,...(entry.token.temporaryHpGrant!==undefined?{temporaryHpGrant:entry.token.temporaryHpGrant}:{})}:{}),effectConditions:entry.token.effectConditions,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  for(const actor of actors.values()){const stateKey=actor.kind==='characters'?'combat':'spellcasting',extra=Object.fromEntries(clearEndedEffectReferences(actor.value,[...deletes.keys()]).filter(field=>field!==stateKey).map(field=>[field,actor.value[field]]));transaction.update(actor.ref,{...extra,...Object.fromEntries([...(actor.recoveryConditionFields||[])].map(field=>[field,actor.value[field]])),[actor.kind==='characters'?'combat':'spellcasting']:actor.kind==='characters'?actor.value.combat:actor.value.spellcasting,...(actor.kind==='characters'&&actor.value.currentHp!==undefined?{currentHp:actor.value.currentHp}:{}),...(actor.kind==='characters'&&actor.value.maxHp!==undefined?{maxHp:actor.value.maxHp}:{}),revision:actor.revision+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});}
  entities.write();
  for(const ref of deletes.values())transaction.delete(ref);
  for(const entry of writes)transaction.set(entry.ref,entry.value);
  committed={alreadyApplied:false,...(completedRequest.terrainResult?{terrainResult:completedRequest.terrainResult}:{}),actors:[...actors.values()].map(a=>({kind:a.kind,id:a.id,value:a.value})),results};
 });}catch(error){
  if(!['spell-recovery-review-stale','spell-reaction-movement-review-stale'].includes(error.code)||observedSourceRevision===null)throw error;
  assertScope();const settled=await readSettledSpellOutcome({db,doc,runTransaction,roomCode,userUid,sourceKind,sourceActorId,requestId,expectedRevision:observedSourceRevision,getCurrentScope});
  if(!settled)throw error;assertScope();committed=settled;
 }
 return committed;
}
