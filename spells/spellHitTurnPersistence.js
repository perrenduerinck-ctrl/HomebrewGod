import {cloneFirestoreData as copy} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {getEffectExpirationReason} from '../effects/effectDuration.js';
import {assertAfterHitSpellEffect} from './spellAfterHitEffect.js';
import {assertEnsnaringHitEffect} from './spellEnsnaringEffect.js';
import {hitTurnOpportunity,hitTurnEventIdentity,hitTurnSignature} from './spellHitTurnTiming.js';
import {weaponHitSpellDice} from './spellWeaponHitSpellProfile.js';
import {rollSpellDice} from './spellDice.js';
import {delayedDamageAmounts} from './spellDelayedDamagePersistence.js';
import {readOngoingDamageTarget,applyOngoingDamage,writeOngoingDamageTarget} from './spellOngoingDamageTarget.js';
import {getActorSavingThrowBonus} from '../combat/savingThrowBonuses.js';
import {getSavingThrowContext,resolveSavingThrow} from '../combat/savingThrows.js';
import {createRollDiceRecorder} from '../combat/rollDiceModifiers.js';
import {prepareSavingThrowConsumption} from '../combat/savingThrowConsumption.js';
import {decideGuidedSpellCast,isGuidedSpellCast} from './guidedSpellCasts.js';
import {assertExternalHitEffectReceipt} from './spellHitExternalRecords.js';
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
function historyRows(room){const rows=room.afterHitSpellEvents??[];if(!Array.isArray(rows)||rows.length>64||rows.some(r=>r?.version!==1||!id(r.commandId)||!id(r.effectId)||typeof r.intent!=='string')||new Set(rows.map(r=>r.commandId)).size!==rows.length)throw Error('Review the saved after-hit turn history before resolving more damage.');return rows;}

// One DM transaction applies this turn's damage before resolving its save. A
// cursor on the normal Effect and a protected receipt prevent duplicate ticks.
export async function resolveHitSpellTurn(d){
 const commandId=d.commandId||crypto.randomUUID(),atMillis=Date.now(),reason=String(d.reason||'').trim(),adjustment=d.adjustment||'normal';
 if(!id(d.effectId)||!id(commandId)||reason.length>600||d.reviewedRules!==true||!['normal','resistant','vulnerable','immune'].includes(adjustment)||d.bonus!=null&&(!Number.isInteger(d.bonus)||Math.abs(d.bonus)>100))throw Error('Review the actual burning turn, current defenses and saving throw before resolving.');
 const intent=hitTurnSignature({effectId:d.effectId,expectedEvent:d.expectedEvent,reason,adjustment,bonus:d.bonus??null,optionalChoice:d.optionalChoice??null}),values=[];let cursor=0;const random=()=>{const i=cursor++;return values[i]??(values[i]=(d.random||Math.random)());},extraDice=createRollDiceRecorder(random);
 const scope=()=>{const current=d.getCurrentScope?.()||d;if(current.roomCode!==d.roomCode||current.userUid!==d.userUid)throw Error('The room or account changed. This burning turn was not applied.');};
 return runActorTransaction(d,async(tx,capture)=>{
  cursor=0;scope();const roomRef=d.doc(d.db,'rooms',d.roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==d.userUid)throw Error('Only the current room DM can resolve recurring spell damage.');
  const room=roomSnap.data(),history=historyRows(room),previous=history.find(r=>r.commandId===commandId);if(previous){if(previous.intent!==intent)throw Error('This command already records a different burning turn.');return{alreadyResolved:true,receipt:copy(previous)};}
  const effectRef=d.doc(d.db,'rooms',d.roomCode,'effects',d.effectId),snap=await tx.get(effectRef),effect=snap.exists()?normalizeEffectInstance({...snap.data(),id:d.effectId}):null,cap=effect?.spell?.afterHitSpell?.spellId==='ensnaring-strike'?assertEnsnaringHitEffect(effect):assertAfterHitSpellEffect(effect),opportunity=hitTurnOpportunity(effect,room);
  if(effect.roomCode!==d.roomCode||d.expectedEvent!==hitTurnEventIdentity(effect,room)||!['ready','review'].includes(opportunity.kind))throw Error('This burning turn changed, is not due, or the original duration ended. Refresh its actual effect.');
  if(opportunity.kind==='review'&&!reason)throw Error('Record the DM timing decision for this one actual burning turn.');
  const sourceAt=cap.sourceActorKey.indexOf(':'),sourceKind=cap.sourceActorKey.slice(0,sourceAt),sourceSnap=await tx.get(d.doc(d.db,'rooms',d.roomCode,sourceKind,cap.sourceActorKey.slice(sourceAt+1))),original=(sourceKind==='characters'?sourceSnap.data()?.combat:sourceSnap.data()?.spellcasting)?.spellOutcomes?.find(r=>r.id===cap.trigger.requestId);
  if(cap.trigger.method==='dm-reviewed-hit')assertExternalHitEffectReceipt(room,cap);
  else{if(original?.status==='pending')throw Error('Resolve the original recorded weapon hit before applying its later start-turn damage.');
  if(!original&&!reason)throw Error('The original hit history is unavailable. Record how the DM confirmed its initial damage was already resolved before this later turn.');}
  const body=await readOngoingDamageTarget(tx,{d,targetActorKey:cap.targetActorKey,targetTokenId:cap.targetTokenId,room,capture});if(!body.effectContext.effects.some(e=>e.id===effect.id))throw Error('The original burning effect no longer affects this actual body.');
  const dice=weaponHitSpellDice(cap.profile,cap.slotLevel,{periodic:true}),damageRoll=rollSpellDice(dice.formula,random),amounts=delayedDamageAmounts({id:effect.id,spellId:cap.spellId,spellName:effect.name,sourceActorKey:cap.sourceActorKey,capture:{slotLevel:cap.slotLevel,roll:damageRoll,profile:{damageType:dice.damageType}}},{actor:body.actor,token:body.token,adjustment,effects:body.effectContext.effects,context:body.context}),damage=applyOngoingDamage(body,amounts.damage);
  if(cap.spellId==='ensnaring-strike'){
   if(d.optionalChoice||d.bonus!=null)throw Error('Ensnaring Strike has no repeat saving throw; escape uses an Action and a Strength (Athletics) check.');
   const receipt={version:1,commandId,intent,effectId:effect.id,spellId:cap.spellId,castId:cap.castId,targetActorKey:cap.targetActorKey,targetTokenId:cap.targetTokenId,byUid:d.userUid,atMillis,worldTime:room.worldTime,opportunityKind:opportunity.kind,reason,damageRoll,damageType:dice.damageType,adjustment,...damage,save:null,passed:false},nextHistory=[...history.slice(-63),receipt];if(new TextEncoder().encode(JSON.stringify(nextHistory)).length>200000)throw Error('Archive the after-hit turn history before recording another tick.');scope();writeOngoingDamageTarget(tx,body,{d,atMillis});tx.set(effectRef,{...serializeEffectInstance(normalizeEffectInstance({...effect,spell:{...effect.spell,afterHitTurn:opportunity.nextTiming}})),updatedAt:d.serverTimestamp()});tx.update(roomRef,{afterHitSpellEvents:nextHistory,updatedAt:d.serverTimestamp()});return{alreadyResolved:false,receipt};
  }
  // The victim's own concentration may end because of the damage. Such a
  // defense must not survive in the following saving-throw context.
  const effects=body.effectContext.effects.filter(e=>!getEffectExpirationReason(e,{...body.context,concentrationByActor:{[cap.targetActorKey]:body.actor[body.field]?.concentration}})),known=getActorSavingThrowBonus(body.actor,body.kind,'con'),bonus=Number.isInteger(known)&&Math.abs(known)<=100?known:null;
  if(bonus!==null&&d.bonus!=null&&bonus!==d.bonus)throw Error('The actual Constitution saving throw bonus changed. Review the current statistics.');
  const savingContext=getSavingThrowContext({ability:'con',actor:body.actor,token:body.token,effects,bonus:bonus??d.bonus??null}),save=resolveSavingThrow({dice:savingContext.automaticFailure?[]:[1+Math.floor(random()*20),1+Math.floor(random()*20)],dc:cap.saveDc,context:savingContext,extraDice:savingContext.automaticFailure?[]:extraDice(savingContext.bonusDice),optionalChoice:d.optionalChoice||null}),passed=save.outcome==='saved';
  save.recordedAtMillis=atMillis;save.notes.push('Burning damage was applied before this Constitution save. A successful save ends only the original burning spell.');
  const actors=new Map([[cap.targetActorKey,{ref:body.actorRef,value:body.actor,kind:body.kind,id:body.actorId,revision:Number(body.actorSnap.data().revision)||0,touched:false}]]),tokens=new Map([[cap.targetTokenId,{ref:body.tokenRef,value:body.token,touched:false}]]);
  for(const alias of body.aliases)tokens.set(alias.ref.id||String(alias.ref).split('/').at(-1),{...alias,touched:false});
  const consumption=await prepareSavingThrowConsumption(tx,{...d,effects,ability:'con',actors,tokens,capture,optionalRoll:save});if(consumption.ids.includes(effect.id))throw Error('The original burning effect has incompatible one-use save rules. Review it with the DM.');save.consumedEffectIds=consumption.ids;
  if(passed){
   body.actor[body.field].effectConditions||={};body.token.effectConditions||={};delete body.actor[body.field].effectConditions[effect.id];delete body.token.effectConditions[effect.id];for(const alias of body.aliases)if(alias.value.effectConditions)delete alias.value.effectConditions[effect.id];
   if(!actors.has(cap.sourceActorKey)){const at=cap.sourceActorKey.indexOf(':'),kind=cap.sourceActorKey.slice(0,at),id=cap.sourceActorKey.slice(at+1),ref=d.doc(d.db,'rooms',d.roomCode,kind,id),source=await tx.get(ref);if(source.exists())actors.set(cap.sourceActorKey,{ref,value:copy(source.data()),kind,id,revision:Number(source.data().revision)||0,touched:false});}
   const source=actors.get(cap.sourceActorKey),field=source?.kind==='characters'?'combat':'spellcasting',state=source?.value[field],index=state?.spellOutcomes?.findIndex(r=>r.id===cap.castId),request=index>=0?state.spellOutcomes[index]:null;
   if(isGuidedSpellCast(request)&&request.guided.status==='active'&&request.sourceActorKey===cap.sourceActorKey){state.spellOutcomes[index]=decideGuidedSpellCast(request,{commandId,byUid:d.userUid,outcome:'end',summary:'The original burning victim passed its Constitution save after start-turn fire damage.',reviewedRules:true,atMillis}).record;source.touched=true;capture({exists:()=>true,data:()=>source.value},{sourceKind:source.kind,sourceActorId:source.id});}
  }
  const receipt={version:1,commandId,intent,effectId:effect.id,spellId:cap.spellId,castId:cap.castId,targetActorKey:cap.targetActorKey,targetTokenId:cap.targetTokenId,byUid:d.userUid,atMillis,worldTime:room.worldTime,opportunityKind:opportunity.kind,reason,damageRoll,damageType:dice.damageType,adjustment,...damage,save,passed};
  const nextHistory=[...history.slice(-63),receipt];if(new TextEncoder().encode(JSON.stringify(nextHistory)).length>200000)throw Error('Archive the after-hit turn history before recording another tick.');scope();
  consumption.write();for(const[key,entry]of actors)if(key!==cap.targetActorKey&&entry.touched)tx.update(entry.ref,{[entry.kind==='characters'?'combat':'spellcasting']:entry.value[entry.kind==='characters'?'combat':'spellcasting'],revision:entry.revision+1,updatedAtMillis:atMillis,updatedAt:d.serverTimestamp()});
  for(const[tokenId,entry]of tokens)if(entry.touched&&tokenId!==cap.targetTokenId&&!body.aliases.some(a=>a.ref===entry.ref))tx.update(entry.ref,{effectConditions:entry.value.effectConditions||{},updatedAtMillis:atMillis,updatedAt:d.serverTimestamp()});
  writeOngoingDamageTarget(tx,body,{d,atMillis});if(passed)tx.delete(effectRef);else tx.set(effectRef,{...serializeEffectInstance(normalizeEffectInstance({...effect,spell:{...effect.spell,afterHitTurn:opportunity.nextTiming}})),updatedAt:d.serverTimestamp()});
  tx.update(roomRef,{afterHitSpellEvents:nextHistory,updatedAt:d.serverTimestamp()});return{alreadyResolved:false,receipt};
 });
}
