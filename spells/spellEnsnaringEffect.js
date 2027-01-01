import {validEnsnaringHitCapture} from './spellAfterHitCapture.js';
import {captureOriginalHitSpellScope} from './spellAfterHitBonus.js';
import {captureHitTurnTiming,validHitTurnTiming} from './spellHitTurnTiming.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {CORE_CONDITION_DEFINITIONS} from '../effects/effectRegistry.js';
import {clearConcentrationForSpell} from '../combat/concentrationChecks.js';
export function assertEnsnaringHitEffect(effect){
 const spell=effect?.spell||{},cap=spell.afterHitSpell;
 if(spell.afterHitSpellNeedsReview||!validEnsnaringHitCapture(cap)||!validHitTurnTiming(spell.afterHitTurn)||spell.afterHitTurn.tokenId!==cap.targetTokenId||effect.type!=='condition'||effect.definitionId!=='restrained'||effect.sourceId!==cap.sourceTokenId||effect.targetTokenId!==cap.targetTokenId||spell.id!==cap.spellId||spell.castId!==cap.castId||spell.sourceActorKey!==cap.sourceActorKey||spell.targetActorKey!==cap.targetActorKey||spell.concentrationActorKey!==cap.sourceActorKey||spell.concentrationStartedAtMillis!==cap.concentrationStartedAtMillis||spell.escapeCheck!=='str'||spell.saveDc!==cap.saveDc||effect.duration?.mode!=='world-time'||effect.duration.expiresAtWorldTime!==cap.expiresAtWorldTime)throw Error('Review the original ensnaring spell, restraint, creatures and concentration deadline.');
 return cap;
}
export function createEnsnaringHitEffect(request,{effectId,roomCode,userUid,room,reviewedSaveDc=null,concentration,externalResolution}={}){
 const external=request.weaponHitSpell?.trigger?.method==='dm-reviewed-hit',capture={...captureOriginalHitSpellScope(request,{reviewedSaveDc}),version:external?4:2,concentrationStartedAtMillis:request.concentrationStartedAtMillis,...(external?{externalResolution:structuredClone(externalResolution)}:{})};
 if(!validEnsnaringHitCapture(capture)||concentration?.spellId!==capture.spellId||concentration.startedAtMillis!==capture.concentrationStartedAtMillis)throw Error('The original Ensnaring Strike concentration, slot, DC or duration needs review.');
 const definition=CORE_CONDITION_DEFINITIONS.find(row=>row.id==='restrained'),effect=normalizeEffectInstance({id:effectId,definitionId:'restrained',name:request.spellName+' — restrained',type:'condition',roomCode,sourceId:capture.sourceTokenId,targetTokenId:capture.targetTokenId,targetCharacterId:request.targets[0].characterId||'',createdByUid:userUid,createdAtMillis:request.createdAtMillis,description:'At the start of this victim’s turn: '+capture.slotLevel+'d6 piercing damage. The victim or another creature within reach can use an Action for a Strength (Athletics) check against the original DC '+capture.saveDc+' to end the spell.',tags:['spell','ensnaring-restraint'],modifiers:definition.modifiers,duration:{mode:'world-time',value:1,unit:'minutes',expiresAtWorldTime:capture.expiresAtWorldTime},timing:{startOfTurn:true},spell:{id:capture.spellId,castId:capture.castId,sourceActorKey:capture.sourceActorKey,targetActorKey:capture.targetActorKey,concentrationActorKey:capture.sourceActorKey,concentrationStartedAtMillis:capture.concentrationStartedAtMillis,escapeCheck:'str',saveDc:capture.saveDc,afterHitSpell:capture,afterHitTurn:captureHitTurnTiming(room,capture.targetTokenId)}});
 assertEnsnaringHitEffect(effect);return effect;
}
export function finishEnsnaringHitConcentration(state,effect){const capture=assertEnsnaringHitEffect(effect);return clearConcentrationForSpell(state,capture.spellId,capture.concentrationStartedAtMillis);}
