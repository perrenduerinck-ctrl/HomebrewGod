import {validMobilityCapture} from './spellMobilityProfile.js';
import {validMobilityRequest} from './spellMobilityRequest.js';
import {applySpellMovementDash,createMovementTurnKey} from '../combat/movementSystem.js';
import {validSpellDashRequest,spellDashRequestFingerprint} from './spellDashRequests.js';
import {clearConcentrationForSpell} from '../combat/concentrationChecks.js';
const id=value=>typeof value==='string'&&value.length>0&&value.length<=240&&!value.includes('/');
const keyFor=token=>token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId||token.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const clock=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1000000000000;
const stateFor=(actor,key)=>key.startsWith('characters:')?actor.combat:actor.spellcasting;
const signature=value=>JSON.stringify(value,(_key,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);

export function finishBonusDashConcentration(state,record){
 const spell=record?.spell||record?.timing?.spell||{};
 if(record?.type!=='buff'||spell.mobilityNeedsReview||!validMobilityCapture(spell.mobility)||spell.mobility.profile.kind!=='bonus-dash'||!actorKey(spell.sourceActorKey)||spell.sourceActorKey!==spell.targetActorKey||spell.sourceActorKey!==spell.concentrationActorKey||!id(record.sourceId)||!id(record.targetTokenId)||spell.sourceActorKey.startsWith('monsters:')&&record.sourceId!==record.targetTokenId)return false;
 return clearConcentrationForSpell(state,spell.id,spell.concentrationStartedAtMillis);
}

export function readSpellDashUses(room={}){
 const rows=room.spellDashUses??[];
 if(!Array.isArray(rows)||rows.length>128||new Set(rows.map(row=>row?.id)).size!==rows.length||new TextEncoder().encode(JSON.stringify(rows)).length>250000)throw Error('Retain and archive spell Dash history before adding another use.');
 for(const row of rows){if(!row||row.version!==1||!id(row.id)||!id(row.castId)||!id(row.spellId)||!id(row.effectId)||!actorKey(row.sourceActorKey)||!id(row.sourceTokenId)||!['initial','bonus'].includes(row.kind)||!['granted','not-tracked','missed-turn','no-movement','rejected'].includes(row.status)||typeof row.turnKey!=='string'||row.turnKey.length>240||!Number.isSafeInteger(row.turnCounter)||row.turnCounter<0||!clock(row.worldTime)||!id(row.byUid)||typeof row.reason!=='string'||!row.reason.trim()||row.reason.length>1500||!Number.isFinite(row.feet)||row.feet<0||row.feet>100||row.kind==='bonus'&&(!validSpellDashRequest(row.request)||row.request.status!=='pending'||row.request.id!==row.id||row.request.sourceActorKey!==row.sourceActorKey||row.requestSignature!==spellDashRequestFingerprint(row.request)))throw Error('Review the saved original spell Dash use before changing it.');}
 return rows;
}

export function appendSpellDashUse(room,event){
 const rows=readSpellDashUses(room),prior=rows.find(row=>row.id===event.id);
 if(prior){if(signature(prior)!==signature(event))throw Error('This spell Dash ID belongs to a different recorded use.');return rows;}
 const next=[...rows,structuredClone(event)];readSpellDashUses({spellDashUses:next});return next;
}

export function readBonusDashBenefits(effects=[],{actor={},token={},worldTime}={}){
 const key=keyFor(token),state=stateFor(actor,key),benefits=[];
 if(!actorKey(key)||!id(token.id)||token.visibility==='dm'||actor.visibility==='dm'||token.spellForm||state?.activeSpellForm)return {needsReview:true,reason:'Use the actual public caster for this spell Dash.',benefits};
 for(const effect of effects){
  const spell=effect?.spell||effect?.timing?.spell||{};
  if(spell.mobility===undefined&&spell.mobilityNeedsReview!==true)continue;
  if(spell.targetActorKey!==key||key.startsWith('monsters:')&&effect.targetTokenId!==token.id)continue;
  if(spell.mobilityNeedsReview||!validMobilityCapture(spell.mobility))return {needsReview:true,reason:'Review the original movement-spell profile.',benefits:[]};
  if(spell.mobility.profile.kind!=='bonus-dash')continue;
  const expiry=effect.duration?.expiresAtWorldTime;
  if(effect.type!=='buff'||spell.sourceActorKey!==key||spell.concentrationActorKey!==key||!id(effect.id)||!id(spell.id)||!id(spell.castId)||!clock(expiry)||effect.duration?.mode!=='world-time'||!clock(worldTime)||worldTime<expiry-600)return {needsReview:true,reason:'Refresh the original spell Dash identity and campaign time.',benefits:[]};
  if(worldTime>=expiry)continue;
  if(!state?.concentration||state.concentration.spellId!==spell.id||state.concentration.startedAtMillis!==spell.concentrationStartedAtMillis)continue;
  benefits.push({effectId:effect.id,spellId:spell.id,castId:spell.castId,sourceActorKey:key,originalSourceTokenId:effect.sourceId,expiresAtWorldTime:expiry,concentrationStartedAtMillis:spell.concentrationStartedAtMillis});
 }
 return {needsReview:false,benefits};
}

export function takeInitialSpellDash(request,{room,actor,token,movement,byUid,effectId}={}){
 if(!validMobilityRequest(request)||request.mobility?.profile?.kind!=='bonus-dash'||keyFor(token)!==request.sourceActorKey||request.sourceTokenId!==token.id||token.visibility==='dm'||token.spellForm||actor.visibility==='dm')throw Error('Review the original bonus-Dash spell caster.');
 if(!clock(room.worldTime)||room.worldTime<request.castingContext.worldTime||room.worldTime>=request.castingContext.worldTime+600)throw Error('The original bonus-Dash spell expired or campaign time needs review.');
 const state=stateFor(actor,request.sourceActorKey);if(!state?.concentration||state.concentration.spellId!==request.spellId||state.concentration.startedAtMillis!==request.concentrationStartedAtMillis)throw Error('The original spell Dash concentration ended or changed.');
 const current=room.initiativeState||{},original=request.castingContext.initiative||{},event={version:1,id:request.id+'-initial-dash',castId:request.id,spellId:request.spellId,effectId,sourceActorKey:request.sourceActorKey,sourceTokenId:token.id,kind:'initial',status:'not-tracked',turnKey:createMovementTurnKey(current)||'',turnCounter:current.turnCounter??0,worldTime:room.worldTime,byUid,reason:'The original initial Dash was outside tracked initiative. The timed bonus-Dash benefit remains; ordinary map movement is DM-managed.',feet:0};let next=null;
 if(current.combatActive===true){
  const same=original.combatActive===true&&current.currentCombatantId===token.id&&original.currentCombatantId===token.id&&(original.turnCounter??0)===(current.turnCounter??0)&&createMovementTurnKey(original)===createMovementTurnKey(current);
  if(!same){event.status='missed-turn';event.reason='The original casting turn already changed. No old initial Dash is added to this new turn; the timed benefit remains for actual future bonus actions.';}
  else if(movement.movementModeBaseSpeed<=0){event.status='no-movement';event.reason='The initial Dash has no usable current movement speed. No movement is added; the original timed benefit remains.';}
  else{next=applySpellMovementDash(movement);event.status='granted';event.feet=next.baseSpeed-movement.baseSpeed;event.reason='Initial spell Dash granted '+event.feet+' feet in the current movement mode. The original spell already paid its bonus action and slot; no additional action, reaction or slot was spent.';}
 }
 return {event,movement:next,uses:appendSpellDashUse(room,event)};
}
