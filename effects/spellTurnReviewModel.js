import {riderActivationState} from '../spells/spellRiderActivation.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {physicalTurnExpiryState,legacyMonsterTurnExpiryState} from '../combat/physicalTurnExpiry.js';
export const SPELL_TURN_REVIEW_DEFINITION='spell-turn-review';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
export function normalizeSpellTurnReviewHistory(value){
 if(!plain(value)||value.version!==1||!id(value.id)||!id(value.effectId)||!id(value.userUid)||!['keep','end','reanchor'].includes(value.action)||typeof value.reason!=='string'||!value.reason.trim()||value.reason.length>1000||!Number.isSafeInteger(value.decidedAtMillis)||value.decidedAtMillis<0||typeof value.nextTurn!=='boolean'||value.action==='reanchor'&&!plain(value.expectedTurn)||value.action!=='reanchor'&&(value.expectedTurn!==null||value.nextTurn)||value.expectedTurn!==null&&(!plain(value.expectedTurn)||!Number.isSafeInteger(value.expectedTurn.combatSerial)||!Number.isSafeInteger(value.expectedTurn.revision)||value.expectedTurn.combatSerial<0||value.expectedTurn.revision<0)||!plain(value.before)||value.after!==null&&!plain(value.after))return null;
 return {version:1,id:value.id,effectId:value.effectId,userUid:value.userUid,action:value.action,reason:value.reason.trim(),decidedAtMillis:value.decidedAtMillis,nextTurn:value.nextTurn,expectedTurn:value.expectedTurn===null?null:{combatSerial:value.expectedTurn.combatSerial,revision:value.expectedTurn.revision},before:cloneFirestoreData(value.before),after:value.after===null?null:cloneFirestoreData(value.after)};
}
export function spellTurnReviewReason(record={},context={}){
 const spell=record.spell||record.timing?.spell;if(!spell)return '';
 const activation=riderActivationState(record,context);if(activation.needsReview)return activation.reason;
 if(spell.turnExpiryNeedsReview)return 'The saved turn ending is unclear. The DM must review it before it can end automatically.';
 if(!/^until-(start|end)-(source|target)-turn$/.test(record.duration?.mode||''))return '';
 const expiry=spell.turnExpiry;
 if(expiry?.version!==undefined){const result=physicalTurnExpiryState(expiry,context,record.duration);return result.needsReview?result.reason:'';}
 if(typeof expiry?.key==='string'&&expiry.key.startsWith('monsters:')){const result=legacyMonsterTurnExpiryState(expiry,context,record.duration);return result.needsReview?result.reason:'';}
 return '';
}
export function spellTurnReviewSignature(record={}){
 const spell=record.spell||record.timing?.spell||{},snapshot={id:record.id,sourceId:record.sourceId,targetTokenId:record.targetTokenId,definitionId:record.definitionId,modifiers:record.modifiers,duration:record.duration,spell:{id:spell.id,castId:spell.castId,riderId:spell.riderId,sourceActorKey:spell.sourceActorKey,targetActorKey:spell.targetActorKey,activationVersion:spell.activationVersion,activation:spell.activation,activationNeedsReview:spell.activationNeedsReview,turnExpiry:spell.turnExpiry,turnExpiryNeedsReview:spell.turnExpiryNeedsReview}};
 return JSON.stringify(snapshot,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).filter(([,value])=>value!==undefined).sort(([a],[b])=>a.localeCompare(b))):row);
}
export function spellTurnReviewSnapshot(record={},raw=record){
 const spell=raw.spell||raw.timing?.spell||{},duration=raw.duration||record.duration||{};
 return {duration:cloneFirestoreData(duration),turnExpiry:cloneFirestoreData(spell.turnExpiry??null),needsReview:spell.turnExpiryNeedsReview===true};
}

export function isSpellTurnReviewHistoryRecord(record={}){
 const history=normalizeSpellTurnReviewHistory(record.timing?.spellTurnReview);
 return Boolean(record.definitionId===SPELL_TURN_REVIEW_DEFINITION&&record.type==='other'&&record.duration?.mode==='permanent'&&Array.isArray(record.modifiers)&&record.modifiers.length===0&&history&&record.id==='turn-review-'+history.id&&record.createdByUid===history.userUid);
}
