import {cloneFirestoreData as copy} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {readCombatEffects} from '../effects/combatEffects.js';
import {getActorSavingThrowBonus} from '../combat/savingThrowBonuses.js';
import {getSavingThrowContext,resolveSavingThrow} from '../combat/savingThrows.js';
import {createRollDiceRecorder} from '../combat/rollDiceModifiers.js';
import {prepareSavingThrowConsumption} from '../combat/savingThrowConsumption.js';
import {clearConcentrationForSpell} from '../combat/concentrationChecks.js';
import {validExternalHitResolution} from '../combat/externalHitResolution.js';
import {reviewCreatureWardCondition} from './spellCreatureWard.js';
import {isGuidedSpellCast,decideGuidedSpellCast} from './guidedSpellCasts.js';
import {assertNextHitArmedEffect,capturePaidNextHitSpell,createNextHitFrightenedEffect} from './spellNextHitEffect.js';
import {assertNextHitActive} from './spellNextHitCapture.js';
import {captureNextHitTrigger} from './spellNextHitTrigger.js';
import {nextHitArmedEffectId} from './spellNextHitPersistence.js';
import {hitTurnSignature} from './spellHitTurnTiming.js';
import {readNextHitEvents,appendNextHitEvent,nextHitResolutionIntent} from './spellNextHitRecords.js';
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const stateFor=(actor,kind)=>kind==='characters'?(actor.combat||={}):(actor.spellcasting||={});
const list=(value,key)=>[value?.[key],value?.combat?.[key],value?.derived?.[key],value?.defenses?.[key]].flatMap(v=>Array.isArray(v)?v:typeof v==='string'?v.split(','):[]).map(v=>String(v).trim().toLowerCase());

// The DM records the complete original hit, including psychic damage and one
// combined concentration event. This transaction never deals that damage again.
export async function resolveNextHitSpell(d){
 const commandId=d.commandId||crypto.randomUUID(),intent=nextHitResolutionIntent(d),randomValues=[];let cursor=0;
 if(!id(d.effectId)||!id(commandId)||!validExternalHitResolution(d.externalResolution))throw Error('Record the complete original melee hit, fixed psychic damage, defenses and combined concentration outcome first.');
 const scope=()=>{const current=d.getCurrentScope?.()||d;if(current.roomCode!==d.roomCode||current.userUid!==d.userUid)throw Error('The room or account changed. No next-hit result was recorded.');};
 return runActorTransaction(d,async(tx,capture)=>{
  scope();cursor=0;const random=()=>{const i=cursor++;return randomValues[i]??(randomValues[i]=(d.random||Math.random)());},roomRef=d.doc(d.db,'rooms',d.roomCode),roomSnap=await tx.get(roomRef);
  if(!roomSnap.exists()||roomSnap.data().dmUid!==d.userUid)throw Error('Only the current room DM can record the original next-hit spell result.');
  const room=roomSnap.data(),history=readNextHitEvents(room),previous=history.find(r=>r.commandId===commandId);
  if(previous){if(previous.intent!==intent)throw Error('This command already records a different next-hit result.');return{alreadyResolved:true,receipt:copy(previous)};}
  const effectRef=d.doc(d.db,'rooms',d.roomCode,'effects',d.effectId),effectSnap=await tx.get(effectRef),armed=effectSnap.exists()?normalizeEffectInstance({...effectSnap.data(),id:d.effectId}):null,cap=assertNextHitArmedEffect(armed),split=cap.sourceActorKey.indexOf(':'),sourceKind=cap.sourceActorKey.slice(0,split),sourceId=cap.sourceActorKey.slice(split+1),sourceRef=d.doc(d.db,'rooms',d.roomCode,sourceKind,sourceId),sourceSnap=await tx.get(sourceRef);
  if(!sourceSnap.exists()||sourceSnap.data().visibility==='dm')throw Error('The original public next-hit caster no longer exists.');capture(sourceSnap,{sourceKind,sourceActorId:sourceId});
  const source=copy(sourceSnap.data()),sourceState=stateFor(source,sourceKind),requestIndex=sourceState.spellOutcomes?.findIndex(r=>r.id===cap.castId),request=requestIndex>=0?sourceState.spellOutcomes[requestIndex]:null;
  if(!isGuidedSpellCast(request)||!request.nextHitSpell||request.guided.status!=='active'||await nextHitArmedEffectId(request,d.roomCode)!==d.effectId||request.concentrationStartedAtMillis!==cap.concentrationStartedAtMillis||sourceState.activeSpellForm||request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId)throw Error('Review the original paid next-hit spell, current map and caster body.');
  if(hitTurnSignature(cap)!==hitTurnSignature(capturePaidNextHitSpell(request,{reviewedSaveDc:cap.saveDc})))throw Error('The original paid slot, DC, profile or casting deadline changed. Preserve its recorded capture.');
  const tokenIds=[...new Set([cap.sourceTokenId,d.trigger?.sourceTokenId,d.trigger?.targetTokenId])];if(tokenIds.some(v=>!id(v)))throw Error('Choose the actual next-hit attacker and victim.');
  const tokens=new Map();for(const tokenId of tokenIds){const ref=d.doc(d.db,'rooms',d.roomCode,'tokens',tokenId),snap=await tx.get(ref);if(!snap.exists())throw Error('The actual original next-hit creatures are no longer mapped.');tokens.set(tokenId,{ref,value:{...copy(snap.data()),id:tokenId},touched:false});}
  const sourceToken=tokens.get(d.trigger.sourceTokenId).value,target=tokens.get(d.trigger.targetTokenId).value,originalToken=tokens.get(cap.sourceTokenId).value;
  if(conditionActorKey(originalToken)!==cap.sourceActorKey||originalToken.visibility==='dm'||originalToken.spellForm||String(sourceToken.sceneId||'')!==request.sceneId||String(sourceToken.floorId||'')!==request.floorId)throw Error('The original mapped next-hit source or scene changed.');
  assertNextHitActive(cap,{sourceActorKey:conditionActorKey(sourceToken),sourceTokenId:sourceToken.id,worldTime:room.worldTime,concentration:sourceState.concentration});
  const trigger=captureNextHitTrigger({...d.trigger,capture:cap,sourceToken,targetToken:target,room,requests:sourceState.spellOutcomes||[]});if(hitTurnSignature(trigger)!==hitTurnSignature(d.trigger))throw Error('Refresh the actual first-hit review before saving.');
  const targetKey=conditionActorKey(target),at=targetKey.indexOf(':'),kind=targetKey.slice(0,at),targetId=targetKey.slice(at+1),same=targetKey===cap.sourceActorKey,targetRef=same?sourceRef:d.doc(d.db,'rooms',d.roomCode,kind,targetId),targetSnap=same?sourceSnap:await tx.get(targetRef),victim=same?source:targetSnap.exists()?copy(targetSnap.data()):null;
  if(!victim||victim.visibility==='dm'||stateFor(victim,kind).activeSpellForm)throw Error('Use the actual public victim’s current body.');if(!same)capture(targetSnap,{sourceKind:kind,sourceActorId:targetId});
  const actors=new Map([[cap.sourceActorKey,{ref:sourceRef,value:source,kind:sourceKind,id:sourceId,revision:Number(sourceSnap.data().revision)||0,touched:true}]]);if(!same)actors.set(targetKey,{ref:targetRef,value:victim,kind,id:targetId,revision:Number(targetSnap.data().revision)||0,touched:false});
  const context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns},effects=await readCombatEffects(tx,{...d,token:target,context}),ward=reviewCreatureWardCondition({sourceActor:source,sourceToken,targetActor:victim,targetToken:target,targetEffects:effects,conditionId:'frightened',sourceCreatureType:d.sourceCreatureType||'',sourceReviewNote:d.sourceReviewNote||''}),immune=[...list(victim,'conditionImmunities'),...list(target,'conditionImmunities')].includes('frightened'),known=getActorSavingThrowBonus(victim,kind,'wis'),bonus=Number.isInteger(known)&&Math.abs(known)<=100?known:null;
  if(d.saveBonus!=null&&(!Number.isInteger(d.saveBonus)||Math.abs(d.saveBonus)>100||bonus!==null&&d.saveBonus!==bonus))throw Error('Preserve the actual initial Wisdom saving throw bonus.');
  const savingContext=getSavingThrowContext({ability:'wis',actor:victim,token:target,effects,bonus:bonus??d.saveBonus??null}),roll=resolveSavingThrow({dice:savingContext.automaticFailure?[]:[1+Math.floor(random()*20),1+Math.floor(random()*20)],dc:cap.saveDc,context:savingContext,extraDice:savingContext.automaticFailure?[]:createRollDiceRecorder(random)(savingContext.bonusDice),optionalChoice:d.initialSaveOptionalChoice||null});roll.recordedAtMillis=Date.now();roll.notes.push(...ward.notes);
  const consumption=await prepareSavingThrowConsumption(tx,{...d,effects,ability:'wis',actors,tokens,capture,optionalRoll:roll});roll.consumedEffectIds=consumption.ids;
  const passed=roll.outcome==='saved',ended=passed||immune||ward.prevented,fearId=d.effectId+'-fear';const oldFear=await tx.get(d.doc(d.db,'rooms',d.roomCode,'effects',fearId));if(oldFear.exists())throw Error('Retain the original saved next-hit fear instead of applying it twice.');
  const sourceIndex={...(sourceState.effectConditions||{})};delete sourceIndex[d.effectId];sourceState.effectConditions=sourceIndex;for(const entry of tokens.values())if(conditionActorKey(entry.value)===cap.sourceActorKey&&(!cap.sourceActorKey.startsWith('monsters:')||entry.value.id===cap.sourceTokenId)){entry.value.effectConditions={...(entry.value.effectConditions||{})};delete entry.value.effectConditions[d.effectId];entry.touched=true;}
  let fear=null;if(ended){sourceState.spellOutcomes[requestIndex]=decideGuidedSpellCast(request,{commandId:commandId.slice(0,140)+':end',byUid:d.userUid,outcome:'end',summary:passed?'The victim succeeded on the initial Wisdom save; the original Wrathful Smite ended.':immune?'The victim is immune to frightened; the original Wrathful Smite ended.':'The creature ward prevented frightened; the original Wrathful Smite ended.',reviewedRules:true}).record;clearConcentrationForSpell(sourceState,cap.spellId,cap.concentrationStartedAtMillis);}else{fear=createNextHitFrightenedEffect(armed,{effectId:fearId,trigger,sourceToken,targetToken:target,userUid:d.userUid});const state=stateFor(victim,kind);state.effectConditions={...(state.effectConditions||{}),[fearId]:'frightened'};target.effectConditions={...(target.effectConditions||{}),[fearId]:'frightened'};if(Object.keys(state.effectConditions).length>100||Object.keys(target.effectConditions).length>100)throw Error('Review expired effects before adding this frightened condition.');actors.get(targetKey).touched=true;tokens.get(target.id).touched=true;}
  const receipt={version:1,commandId,effectId:d.effectId,capture:copy(cap),trigger,externalResolution:copy(d.externalResolution),intent,roll,passed,immune,wardPrevented:ward.prevented,ended,fearEffectId:fear?.id||'',byUid:d.userUid,atMillis:Date.now(),worldTime:room.worldTime},rows=appendNextHitEvent(room,receipt);scope();
  consumption.write();tx.delete(effectRef);if(fear)tx.set(d.doc(d.db,'rooms',d.roomCode,'effects',fearId),{...serializeEffectInstance(fear),updatedAt:d.serverTimestamp()});for(const entry of actors.values())if(entry.touched)tx.update(entry.ref,{[entry.kind==='characters'?'combat':'spellcasting']:stateFor(entry.value,entry.kind),revision:entry.revision+1,updatedAtMillis:Date.now(),updatedAt:d.serverTimestamp()});for(const entry of tokens.values())if(entry.touched)tx.update(entry.ref,{effectConditions:entry.value.effectConditions||{},updatedAt:d.serverTimestamp()});tx.update(roomRef,{nextHitSpellEvents:rows,updatedAt:d.serverTimestamp()});return{alreadyResolved:false,receipt};
 });
}
