import {captureAfterHitSpellBonus,captureOriginalHitSpellScope} from './spellAfterHitBonus.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {captureHitTurnTiming,validHitTurnTiming} from './spellHitTurnTiming.js';
import {validBurningHitCapture} from './spellAfterHitCapture.js';
export function assertAfterHitSpellEffect(effect){
 const spell=effect?.spell||{},capture=spell.afterHitSpell;
 if(spell.afterHitSpellNeedsReview||!validBurningHitCapture(capture)||!validHitTurnTiming(spell.afterHitTurn)||spell.afterHitTurn.tokenId!==capture.targetTokenId||effect.type!=='debuff'||effect.definitionId!=='spell-after-hit-burning'||effect.sourceId!==capture.sourceTokenId||effect.targetTokenId!==capture.targetTokenId||spell.id!==capture.spellId||spell.castId!==capture.castId||spell.sourceActorKey!==capture.sourceActorKey||spell.targetActorKey!==capture.targetActorKey||spell.concentrationActorKey||effect.duration?.mode!=='world-time'||effect.duration.expiresAtWorldTime!==capture.expiresAtWorldTime)throw Error('Review the original burning spell, actual victim and original deadline.');
 return capture;
}
export function createAfterHitSpellEffect(request,{effectId,roomCode,userUid,room={},reviewedSaveDc=null,externalResolution}={}){
 const external=request.weaponHitSpell?.trigger?.method==='dm-reviewed-hit',capture=external?{...captureOriginalHitSpellScope(request,{reviewedSaveDc}),version:3,externalResolution:structuredClone(externalResolution)}:captureAfterHitSpellBonus(request,{reviewedSaveDc});
 if(!validBurningHitCapture(capture))throw Error('Record the actual full initial hit, including Searing fire and combined concentration, before starting burning.');
 const effect=normalizeEffectInstance({id:effectId,definitionId:'spell-after-hit-burning',name:request.spellName+' — burning',type:'debuff',roomCode,sourceId:capture.sourceTokenId,targetTokenId:capture.targetTokenId,targetCharacterId:request.targets[0].characterId||'',createdByUid:userUid,createdAtMillis:request.createdAtMillis,description:'At the start of this victim’s turn: '+capture.slotLevel+'d6 fire damage, then a Constitution save against the original DC '+capture.saveDc+'. A successful save ends the burning. Initial fire stays part of the original hit.',tags:['spell','after-hit-burning'],modifiers:[],duration:{mode:'world-time',value:1,unit:'minutes',expiresAtWorldTime:capture.expiresAtWorldTime},timing:{startOfTurn:true},spell:{id:capture.spellId,castId:capture.castId,sourceActorKey:capture.sourceActorKey,targetActorKey:capture.targetActorKey,afterHitSpell:capture,afterHitTurn:captureHitTurnTiming(room,capture.targetTokenId)}});
 assertAfterHitSpellEffect(effect);return effect;
}
