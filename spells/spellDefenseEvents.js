import {validWardPossessionHistory} from './spellWardPossessionProfile.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {validDefenseProfile} from './spellDefenseProfile.js';
import {validDefenseRequest} from './spellDefenseRequest.js';
import {validDefenseReview,assertDefenseReview} from './spellDefenseResolution.js';
import {savingThrowRequestFingerprint} from '../combat/savingThrowEvents.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const key=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const note=value=>typeof value==='string'&&value.trim().length>0&&value.length<=1000;
export const defenseEventId=({sourceActorKey,requestId,targetTokenId})=>JSON.stringify(['defense',sourceActorKey,requestId,targetTokenId]);
export const currentDefenseReview=row=>row.updates.at(-1)?.review||row.review;
export function sameDefenseReviewBinding(review,row){return validDefenseReview(review,row.profile)&&review.sourceActorKey===row.sourceActorKey&&review.sourceTokenId===row.sourceTokenId&&review.targetActorKey===row.targetActorKey&&review.targetTokenId===row.targetTokenId;}
export function readDefenseEvents(room={}){
 const rows=room.spellDefenseEvents??[];
 if(!Array.isArray(rows)||rows.length>192||new Set(rows.map(row=>row?.id)).size!==rows.length)throw Error('The saved defense history needs DM review; no effect was changed.');
 for(const row of rows){
  if(!plain(row)||row.version!==1||!key(row.sourceActorKey)||!key(row.targetActorKey)||!['requestId','spellId','sourceTokenId','targetTokenId','createdByUid'].every(field=>id(row[field]))||row.id!==defenseEventId(row)||!note(row.spellName)||typeof row.targetName!=='string'||row.targetName.length>120||!validDefenseProfile(row.profile)||!Number.isFinite(row.castAtWorldTime)||row.castAtWorldTime<0||row.expiresAtWorldTime!==row.castAtWorldTime+row.profile.durationSeconds||!/^[a-f0-9]{64}$/.test(row.requestFingerprint||'')||!['active','ended','not-applied'].includes(row.status)||typeof row.effectId!=='string'||!Number.isSafeInteger(row.atMillis)||row.atMillis<0||!Array.isArray(row.updates)||row.updates.length>32||new Set(row.updates.map(update=>update?.commandId)).size!==row.updates.length)throw Error('The saved defense history needs DM review; no effect was changed.');
  if(row.possessionDecisions!==undefined&&(row.profile.kind!=='creature-ward'||!validWardPossessionHistory(row.possessionDecisions,row)))throw Error('The saved possession rulings need DM review; retain their original history.');
  if(row.review===null?row.status!=='not-applied':!sameDefenseReviewBinding(row.review,row))throw Error('The original defense review needs DM correction.');
  if(row.status==='not-applied'?(row.effectId!==''||row.ending!==null||row.updates.length>0):!id(row.effectId)||row.review?.eligible!==true)throw Error('The saved original defense result changed.');
  if(row.profile.kind==='creature-ward'&&(!Number.isSafeInteger(row.concentrationStartedAtMillis)||row.concentrationStartedAtMillis<0)||row.ending?.cause==='concentration-ended'&&!row.profile.concentration)throw Error('Review the original ward concentration before retaining this ending.');
  if(row.profile.kind==='creature-ward'&&(row.updates.length||['caster-dismissal','body-armor'].includes(row.ending?.cause)))throw Error('Creature wards do not use armor reviews or armor-only endings.');
  for(const update of row.updates)if(!plain(update)||!id(update.commandId)||!id(update.byUid)||!note(update.note)||typeof update.intent!=='string'||!update.intent||update.intent.length>12000||!Number.isFinite(update.atWorldTime)||update.atWorldTime<row.castAtWorldTime||!sameDefenseReviewBinding(update.review,row)||update.review.eligible!==true)throw Error('The saved defense update needs DM review.');
  if(row.status==='active'&&row.ending!==null||row.status==='ended'&&(!plain(row.ending)||!id(row.ending.commandId)||!id(row.ending.byUid)||!note(row.ending.note)||!['caster-dismissal','body-armor','duration','dispel','dm-correction','recast','concentration-ended'].includes(row.ending.cause)||!['free','action'].includes(row.ending.cost)||row.ending.cost!==(row.ending.cause==='caster-dismissal'?'action':'free')||typeof row.ending.intent!=='string'||!row.ending.intent||row.ending.intent.length>12000||!Number.isFinite(row.ending.atWorldTime)||row.ending.atWorldTime<row.castAtWorldTime))throw Error('The original defense ending needs DM review.');
 }
 return rows;
}
export function assertDefenseEventBytes(rows){if(rows.length>192||rows.filter(row=>row.status==='active').length>128||new TextEncoder().encode(JSON.stringify(rows)).length>200000)throw Error('Retain/archive older defense decisions and settle pending endings before adding more history.');readDefenseEvents({spellDefenseEvents:rows});}
export async function registerDefenseResults(room,request,sourceActorKey,results,effects,deletedEffectIds,userUid){
 if(!request.defense)return null;if(!validDefenseRequest(request)||request.sourceActorKey!==sourceActorKey||!id(userUid))throw Error('Review the original defense source before retaining results.');
 const rows=cloneFirestoreData(readDefenseEvents(room)),fingerprint=await savingThrowRequestFingerprint(request),target=request.targets[0],eventId=defenseEventId({sourceActorKey,requestId:request.id,targetTokenId:target.tokenId});
 if(rows.some(row=>row.id===eventId))throw Error('This original defense already has a protected result. Retain it instead of applying again.');
 const result=results.find(row=>row.tokenId===target.tokenId),effect=effects.find(row=>row.spell?.defense&&row.spell.castId===request.id&&row.targetTokenId===target.tokenId);if(!result)throw Error('Resolve the original defense recipient.');
 const review=result.defenseReview||null;if(result.results?.[0]?.outcome!=='skip')assertDefenseReview(request,target.tokenId,review);
 if(effect&&(effect.spell.sourceActorKey!==sourceActorKey||effect.sourceId!==request.sourceTokenId||effect.spell.defenseReview?.targetActorKey!==review?.targetActorKey||JSON.stringify(effect.spell.defense?.profile)!==JSON.stringify(request.defense.profile)))throw Error('The applied defense source, profile or recipient changed.');
 for(const row of rows)if(row.status==='active'&&deletedEffectIds.includes(row.effectId)){row.status='ended';row.ending={commandId:('recast-'+request.id).slice(0,180),cause:'recast',cost:'free',intent:'Replaced by the reviewed cast '+request.id,note:'The original source replaced this defense on the same recipient with its new reviewed cast.',byUid:userUid,atWorldTime:room.worldTime};}
 rows.push({version:1,id:eventId,requestId:request.id,spellId:request.spellId,spellName:request.spellName,targetName:String(target.name||'Creature').slice(0,120),sourceActorKey,sourceTokenId:request.sourceTokenId,targetActorKey:target.characterId?'characters:'+target.characterId:'monsters:'+target.monsterId,targetTokenId:target.tokenId,profile:structuredClone(request.defense.profile),...(request.defense.profile.kind==='creature-ward'?{concentrationStartedAtMillis:request.concentrationStartedAtMillis}:{}),castAtWorldTime:request.castingContext.worldTime,expiresAtWorldTime:request.castingContext.worldTime+request.defense.profile.durationSeconds,requestFingerprint:fingerprint,effectId:effect?.id||'',status:effect?'active':'not-applied',review:review?structuredClone(review):null,updates:[],ending:null,createdByUid:userUid,atMillis:Date.now()});
 const compact=[...rows.filter(row=>row.status!=='active').slice(-64),...rows.filter(row=>row.status==='active')];assertDefenseEventBytes(compact);return compact;
}
