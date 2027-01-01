import {isGuidedSpellCast} from './guidedSpellCasts.js';
import {captureTurnBuff} from './spellTurnBuffProfile.js';
import {assertTurnBuffEffect} from './spellTurnBuffTurns.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {validHitTurnTiming,hitTurnSignature} from './spellHitTurnTiming.js';
export async function turnBuffEffectId(request,recipient,roomCode){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(['turn-buff-v1',roomCode,request.sourceActorKey,request.id,recipient.actorKey,recipient.tokenId])));return'turn-buff-'+[...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('');
}
export function createTurnBuffEffect(request,recipient,{effectId,roomCode,userUid,concentration,reviewedModifier=null}={}){
 if(!isGuidedSpellCast(request)||!request.turnBuff||request.guided.status!=='active'||!request.turnBuff.recipients.some(t=>hitTurnSignature(t)===hitTurnSignature(recipient))||!validHitTurnTiming(recipient.turnTiming))throw Error('Approve the original paid turn buff and retain its actual recipient schedule.');
 const known=request.guided.castingStats.modifier;
 if(reviewedModifier!==null&&(!Number.isInteger(reviewedModifier)||Math.abs(reviewedModifier)>100||known!==null&&known!==reviewedModifier))throw Error('Preserve the original turn-buff casting modifier.');
 const modifier=known??reviewedModifier;if(!Number.isInteger(modifier))throw Error('Review the unknown original casting modifier before activating this turn buff.');
 const cap=captureTurnBuff({profile:request.turnBuff.profile,spellId:request.spellId,castId:request.id,sourceActorKey:request.sourceActorKey,sourceTokenId:request.sourceTokenId,targetActorKey:recipient.actorKey,targetTokenId:recipient.tokenId,slotLevel:request.slotLevel,castingModifier:modifier,startedAtWorldTime:request.castingContext.worldTime,concentrationStartedAtMillis:request.concentrationStartedAtMillis,willingAtCasting:request.turnBuff.willingAtCasting,touchingAtCasting:request.turnBuff.touchingAtCasting});
 if(concentration?.spellId!==cap.spellId||concentration.startedAtMillis!==cap.concentrationStartedAtMillis)throw Error('The original turn-buff concentration ended.');
 const effect=normalizeEffectInstance({id:effectId,definitionId:'spell-turn-buff',name:request.spellName,type:'buff',roomCode,sourceId:cap.sourceTokenId,targetTokenId:cap.targetTokenId,targetCharacterId:cap.targetActorKey.startsWith('characters:')?cap.targetActorKey.slice(11):'',createdByUid:userUid,createdAtMillis:request.createdAtMillis,description:'Immune to frightened while this original effect lasts. At each actual recipient turn start, choose whether to keep existing temporary HP or replace it with '+cap.amount+'. Casting itself grants no HP. Ending removes only this spell’s remaining owned pool.',modifiers:[],tags:['spell','turn-buff'],duration:{mode:'world-time',value:1,unit:'minutes',expiresAtWorldTime:cap.expiresAtWorldTime},spell:{id:cap.spellId,castId:cap.castId,sourceActorKey:cap.sourceActorKey,targetActorKey:cap.targetActorKey,concentrationActorKey:cap.sourceActorKey,concentrationStartedAtMillis:cap.concentrationStartedAtMillis,turnBuff:cap,turnBuffTurn:recipient.turnTiming}});assertTurnBuffEffect(effect,{requireTiming:true});return effect;
}
