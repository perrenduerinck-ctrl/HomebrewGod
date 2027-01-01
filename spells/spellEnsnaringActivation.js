import {cloneFirestoreData as copy} from '../shared/firestoreData.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {readCombatEffects} from '../effects/combatEffects.js';
import {getActorSavingThrowBonus} from '../combat/savingThrowBonuses.js';
import {getSavingThrowContext,resolveSavingThrow} from '../combat/savingThrows.js';
import {createRollDiceRecorder} from '../combat/rollDiceModifiers.js';
import {prepareSavingThrowConsumption} from '../combat/savingThrowConsumption.js';
import {clearConcentrationForSpell} from '../combat/concentrationChecks.js';
import {decideGuidedSpellCast} from './guidedSpellCasts.js';
import {captureOriginalHitSpellScope} from './spellAfterHitBonus.js';
import {createEnsnaringHitEffect} from './spellEnsnaringEffect.js';
import {serializeEffectInstance} from '../effects/effectModel.js';
const sizes=['tiny','small','medium','large','huge','gargantuan'];
const stateFor=(actor,kind)=>kind==='characters'?(actor.combat||={}):(actor.spellcasting||={});
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const list=(value,key)=>[value?.[key],value?.combat?.[key],value?.derived?.[key],value?.defenses?.[key]].flatMap(v=>Array.isArray(v)?v:typeof v==='string'?v.split(','):[]).map(v=>String(v).trim().toLowerCase());
export function ensnaringVictimSize(actor,token,reviewedSize=''){
 const raw=actor.size??actor.species?.size??token.creatureSize??token.sizeCategory,known=sizes.includes(String(raw||'').toLowerCase())?String(raw).toLowerCase():'';
 if(reviewedSize&&!sizes.includes(reviewedSize)||known&&reviewedSize&&known!==reviewedSize)throw Error('The actual Ensnaring Strike victim’s size changed. Review it again.');
 const size=known||reviewedSize;if(!size)throw Error('Confirm the actual victim’s size for Ensnaring Strike; Large or larger has advantage.');return{size,reviewed:!known,largeAdvantage:sizes.indexOf(size)>=3};
}

// Called after the parent has verified the original protected hit and current
// DM. Its reads and all one-use save consumption stay in that same transaction.
export async function prepareEnsnaringActivation(tx,{d,room,actor,request,next,effectId,target,random,captureRevision}){
 const targetKey=conditionActorKey(target);if(!/^(characters|monsters):[^/]{1,180}$/.test(targetKey))throw Error('Choose the actual linked public victim before resolving this restraint.');
 const at=targetKey.indexOf(':'),kind=targetKey.slice(0,at),targetId=targetKey.slice(at+1),same=targetKey===request.sourceActorKey,ref=d.doc(d.db,'rooms',d.roomCode,kind,targetId),snap=same?null:await tx.get(ref),value=same?actor:snap.exists()?copy(snap.data()):null;
 if(!value||value.visibility==='dm'||stateFor(value,kind).activeSpellForm)throw Error('Review the actual public victim’s current body before applying restraint.');
 if(snap)captureRevision?.(snap,{sourceKind:kind,sourceActorId:targetId});
 const scope=captureOriginalHitSpellScope(next,{reviewedSaveDc:d.hitSpellReview?.saveDc??null}),review=d.hitSpellReview||{},size=ensnaringVictimSize(value,target,review.size||''),context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns},effects=await readCombatEffects(tx,{...d,token:target,context}),known=getActorSavingThrowBonus(value,kind,'str'),bonus=Number.isInteger(known)&&Math.abs(known)<=100?known:null;
 if(review.saveBonus!=null&&(!Number.isInteger(review.saveBonus)||Math.abs(review.saveBonus)>100||bonus!==null&&review.saveBonus!==bonus))throw Error('Review the actual original Strength saving throw bonus.');
 const sizeEffect={id:'ensnaring-large-victim',name:'Large or larger victim',type:'buff',modifiers:[{kind:'saving-throw',mode:'advantage',ability:'str'}]},savingEffects=size.largeAdvantage?[...effects,sizeEffect]:effects,savingContext=getSavingThrowContext({ability:'str',actor:value,token:target,effects:savingEffects,bonus:bonus??review.saveBonus??null}),roll=resolveSavingThrow({dice:savingContext.automaticFailure?[]:[1+Math.floor(random()*20),1+Math.floor(random()*20)],dc:scope.saveDc,context:savingContext,extraDice:savingContext.automaticFailure?[]:createRollDiceRecorder(random)(savingContext.bonusDice),optionalChoice:d.initialSaveOptionalChoice||null});
 roll.recordedAtMillis=Date.now();if(size.largeAdvantage)roll.notes.push('The original Ensnaring Strike victim is '+size.size+' and gains advantage on its initial Strength save.');if(size.reviewed)roll.notes.push('The DM confirmed actual victim size: '+size.size+'.');
 const sourceRef=d.doc(d.db,'rooms',d.roomCode,d.sourceKind,d.sourceActorId),actors=new Map([[request.sourceActorKey,{ref:sourceRef,value:actor,kind:d.sourceKind,id:d.sourceActorId,revision:Number(actor.revision)||0,touched:false}]]);if(!same)actors.set(targetKey,{ref,value,kind,id:targetId,revision:Number(snap.data().revision)||0,touched:false});
 const tokenRef=d.doc(d.db,'rooms',d.roomCode,'tokens',target.id),tokens=new Map([[target.id,{ref:tokenRef,value:copy(target),touched:false}]]),consumption=await prepareSavingThrowConsumption(tx,{...d,effects:savingEffects,ability:'str',actors,tokens,capture:captureRevision,optionalRoll:roll});roll.consumedEffectIds=consumption.ids;
 const immune=[...list(value,'conditionImmunities'),...list(target,'conditionImmunities')].includes('restrained'),passed=roll.outcome==='saved',ended=passed||immune;
 const commandId=d.commandId;if(!id(commandId))throw Error('Bind the original DM decision before saving this Strength save.');
 const history=room.afterHitInitialSaves??[];if(!Array.isArray(history)||history.length>64||history.some(r=>r?.version!==1||!id(r.commandId)||!id(r.castId)))throw Error('Review the saved after-hit initial saving throw history.');
 if(history.some(r=>r.commandId===commandId||r.castId===request.id&&r.sourceActorKey===request.sourceActorKey))throw Error('The original Ensnaring Strike save was already recorded.');
 let effect=null;
 if(ended){
  const stopped=decideGuidedSpellCast(next,{commandId:commandId.slice(0,140)+':initial-save',byUid:d.userUid,outcome:'end',summary:passed?'The original victim succeeded on its initial Strength save; Ensnaring Strike ended.':'The original victim is immune to restrained; Ensnaring Strike has no ongoing effect.',reviewedRules:true});Object.assign(next,stopped.record);clearConcentrationForSpell(stateFor(actor,d.sourceKind),request.spellId,request.concentrationStartedAtMillis);
 }else{
  effect=createEnsnaringHitEffect(next,{effectId,roomCode:d.roomCode,userUid:d.userUid,room,reviewedSaveDc:review.saveDc??null,concentration:stateFor(actor,d.sourceKind).concentration,externalResolution:d.hitSpellExternalResolution});
  const state=stateFor(value,kind),token=tokens.get(target.id).value;state.effectConditions={...(state.effectConditions||{}),[effect.id]:'restrained'};token.effectConditions={...(token.effectConditions||{}),[effect.id]:'restrained'};if(Object.keys(state.effectConditions).length>100||Object.keys(token.effectConditions).length>100)throw Error('Review expired effects before adding this restraint.');actors.get(targetKey).touched=true;tokens.get(target.id).touched=true;
 }
 const receipt={version:1,commandId,castId:request.id,spellId:request.spellId,sourceActorKey:request.sourceActorKey,targetActorKey:targetKey,targetTokenId:target.id,size:size.size,sizeReviewed:size.reviewed,largeAdvantage:size.largeAdvantage,roll,passed,immune,ended,byUid:d.userUid,atMillis:Date.now(),worldTime:room.worldTime},nextHistory=[...history.slice(-63),receipt];if(new TextEncoder().encode(JSON.stringify(nextHistory)).length>180000)throw Error('Archive the original hit-save history before recording another result.');
 return{effectId,initialSave:receipt,write(){consumption.write();for(const[key,entry]of actors)if(key!==request.sourceActorKey&&entry.touched)tx.update(entry.ref,{[entry.kind==='characters'?'combat':'spellcasting']:entry.value[entry.kind==='characters'?'combat':'spellcasting'],revision:entry.revision+1,updatedAtMillis:Date.now(),updatedAt:d.serverTimestamp()});for(const entry of tokens.values())if(entry.touched)tx.update(entry.ref,{effectConditions:entry.value.effectConditions||{},updatedAt:d.serverTimestamp()});if(effect)tx.set(d.doc(d.db,'rooms',d.roomCode,'effects',effect.id),{...serializeEffectInstance(effect),updatedAt:d.serverTimestamp()});tx.update(d.doc(d.db,'rooms',d.roomCode),{afterHitInitialSaves:nextHistory});}};
}
