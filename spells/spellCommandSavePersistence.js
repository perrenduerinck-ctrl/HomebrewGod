import {cloneFirestoreData as copy} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {getActorSavingThrowBonus} from '../combat/savingThrowBonuses.js';
import {getSavingThrowContext,resolveSavingThrow,createExternalSavingThrow} from '../combat/savingThrows.js';
import {createRollDiceRecorder} from '../combat/rollDiceModifiers.js';
import {prepareSavingThrowConsumption} from '../combat/savingThrowConsumption.js';
import {assertCommandDeclarationEffect,commandDecisionHash} from './spellCommandDeclaration.js';
import {commandDecisionHistory} from './spellCommandDeclarationPersistence.js';
import {reviewCommandTarget} from './spellCommandProfile.js';
import {validCommandSave} from './spellCommandSave.js';
import {hitTurnSignature} from './spellHitTurnTiming.js';
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const field=kind=>kind==='characters'?'combat':'spellcasting';
export const commandEffectSignature=effect=>hitTurnSignature({id:effect?.id,spell:effect?.spell||effect?.timing?.spell});

export async function resolveCommandSave(d){
 const decisionId=d.decisionId||crypto.randomUUID(),atMillis=Date.now(),choices=copy(d.choices||{});
 if(!id(d.effectId)||!id(decisionId)||d.reviewedRules!==true||typeof d.expectedEffect!=='string'||d.expectedEffect.length>85000||typeof choices.note!=='string'||!choices.note.trim()||choices.note.length>1000||d.bonus!=null&&(!Number.isInteger(d.bonus)||Math.abs(d.bonus)>100))throw Error('Review this confirmed Command, its original eligibility and actual Wisdom saving throw.');
 const intent=await commandDecisionHash(hitTurnSignature({effectId:d.effectId,expectedEffect:d.expectedEffect,choices,bonus:d.bonus??null,external:d.external??null,optionalChoice:d.optionalChoice??null})),values=[];let cursor=0;const random=()=>{const i=cursor++;return values[i]??(values[i]=(d.random||Math.random)());},extraDice=createRollDiceRecorder(random);
 const scope=()=>{const now=d.getCurrentScope?.()||d;if(now.roomCode!==d.roomCode||now.userUid!==d.userUid)throw Error('The room or account changed. No Command save was recorded.');};
 return runActorTransaction(d,async(tx,capture)=>{
  cursor=0;scope();const roomRef=d.doc(d.db,'rooms',d.roomCode),roomSnap=await tx.get(roomRef),room=roomSnap.exists()?roomSnap.data():null;if(!room||room.dmUid!==d.userUid)throw Error('Only the current room DM can resolve the confirmed Command save.');
  const history=room.commandEvents??[];if(!Array.isArray(history)||history.length>64)throw Error('Review the retained Command history.');const prior=history.find(r=>r.id===decisionId);if(prior){if(prior.intent!==intent)throw Error('This decision already records a different Command result.');return{alreadyResolved:true,receipt:copy(prior)};}
  const effectRef=d.doc(d.db,'rooms',d.roomCode,'effects',d.effectId),effectSnap=await tx.get(effectRef),effect=effectSnap.exists()?normalizeEffectInstance({...effectSnap.data(),id:d.effectId}):null,cap=assertCommandDeclarationEffect(effect),original=cap.approvedRequest;
  if(effect.roomCode!==d.roomCode||effect.spell.commandState!=='awaiting-save'||commandEffectSignature(effect)!==d.expectedEffect)throw Error('This confirmed Command changed or its original save was already resolved.');
  if(!Number.isFinite(room.worldTime)||room.worldTime<original.castingContext.worldTime)throw Error('Review campaign time before resolving the original Command.');
  const at=cap.targetActorKey.indexOf(':'),kind=cap.targetActorKey.slice(0,at),actorId=cap.targetActorKey.slice(at+1),actorRef=d.doc(d.db,'rooms',d.roomCode,kind,actorId),tokenRef=d.doc(d.db,'rooms',d.roomCode,'tokens',cap.targetTokenId),[actorSnap,tokenSnap]=await Promise.all([tx.get(actorRef),tx.get(tokenRef)]),actor=actorSnap.exists()?copy(actorSnap.data()):null,token=tokenSnap.exists()?{...copy(tokenSnap.data()),id:cap.targetTokenId}:null;
  if(!actor||!token||actor.visibility==='dm'||token.visibility==='dm'||actor[field(kind)]?.activeSpellForm||token.spellForm||token.guidedCompanion||token.type==='object'||token.sourceType==='object'||token.linkedObjectId||conditionActorKey(token)!==cap.targetActorKey)throw Error('Review the original public Command recipient and current body.');
  const eligibility=reviewCommandTarget(original.command.profile,{actor,token,choices});if(eligibility.needsReview)throw Error(eligibility.reason);
  const actors=new Map([[cap.targetActorKey,{ref:actorRef,value:actor,kind,id:actorId,revision:Number(actor.revision)||0,touched:false}]]),tokens=new Map([[token.id,{ref:tokenRef,value:token,touched:false}]]);
  capture(actorSnap,{sourceKind:kind,sourceActorId:actorId});
  const aliasIds=[...new Set(d.aliasTokenIds||[])];if(aliasIds.length>64||aliasIds.some(v=>!id(v)))throw Error('Review the bounded public Command recipient aliases.');
  if(kind==='characters')for(const tokenId of aliasIds){if(tokenId===token.id)continue;const ref=d.doc(d.db,'rooms',d.roomCode,'tokens',tokenId),snap=await tx.get(ref);if(snap.exists()&&snap.data().visibility!=='dm'&&!snap.data().spellForm&&conditionActorKey(snap.data())===cap.targetActorKey)tokens.set(tokenId,{ref,value:{...copy(snap.data()),id:tokenId},touched:false});}
  let roll=null,consumption={ids:[],write(){}};
  if(eligibility.eligible){
   const context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns},current=await readCombatEffectContext(tx,{...d,token,context});if(!current.effects.some(e=>e.id===effect.id))throw Error('The original Command no longer affects this actual recipient.');
   const known=getActorSavingThrowBonus(actor,kind,'wis'),bonus=Number.isInteger(known)&&Math.abs(known)<=100?known:null;if(bonus!==null&&d.bonus!=null&&bonus!==d.bonus)throw Error('The actual Wisdom saving throw bonus changed. Review its current statistics.');
   const savingContext=getSavingThrowContext({ability:'wis',actor,token,effects:current.effects,bonus:bonus??d.bonus??null});
   roll=d.external?createExternalSavingThrow({...d.external,ability:'wis',dc:original.save.dc,context:savingContext}):resolveSavingThrow({dice:[1+Math.floor(random()*20),1+Math.floor(random()*20)],dc:original.save.dc,context:savingContext,extraDice:extraDice(savingContext.bonusDice),optionalChoice:d.optionalChoice??null});
   consumption=await prepareSavingThrowConsumption(tx,{...d,effects:current.effects,ability:'wis',actors,tokens,capture,optionalRoll:roll});roll.consumedEffectIds=consumption.ids;
   if(consumption.ids.includes(effect.id))throw Error('The original Command has incompatible one-use save metadata. Review it with the DM.');
  }else if(d.external||d.optionalChoice)throw Error('An ineligible Command recipient makes no save and spends no optional roll bonus.');
  const save={version:1,decisionId,eligible:eligibility.eligible,creatureType:eligibility.creatureType,facts:eligibility.facts,note:choices.note.trim(),roll,byUid:d.userUid,worldTime:room.worldTime,atMillis};if(!validCommandSave(save,cap.targetTokenId,original.save.dc))throw Error('Review the actual Command eligibility and Wisdom save record.');
  const ended=!save.eligible||save.roll.outcome==='saved',receipt={version:1,kind:'save',id:decisionId,intent,effectId:effect.id,sourceActorKey:original.sourceActorKey,castId:original.id,targetTokenId:cap.targetTokenId,targetActorKey:cap.targetActorKey,word:original.command.choice.word,save,ended};
  const nextHistory=commandDecisionHistory(history,receipt);
  if(ended){actor[field(kind)]||={};actor[field(kind)].effectConditions={...(actor[field(kind)].effectConditions||{})};delete actor[field(kind)].effectConditions[effect.id];actors.get(cap.targetActorKey).touched=true;for(const entry of tokens.values()){entry.value.effectConditions={...(entry.value.effectConditions||{})};delete entry.value.effectConditions[effect.id];entry.touched=true;}}
  scope();consumption.write();for(const entry of actors.values())if(entry.touched)tx.update(entry.ref,{[field(entry.kind)]:entry.value[field(entry.kind)],revision:entry.revision+1,updatedAt:d.serverTimestamp()});for(const entry of tokens.values())if(entry.touched)tx.update(entry.ref,{effectConditions:entry.value.effectConditions,updatedAt:d.serverTimestamp()});
  if(ended)tx.delete(effectRef);else tx.set(effectRef,{...serializeEffectInstance(normalizeEffectInstance({...effect,tags:['spell','command','awaiting-turn'],spell:{...effect.spell,commandState:'awaiting-turn',commandSave:save}})),updatedAt:d.serverTimestamp()});
  tx.update(roomRef,{commandEvents:nextHistory,updatedAt:d.serverTimestamp()});return{alreadyResolved:false,receipt};
 });
}
