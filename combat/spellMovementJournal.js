import {cloneFirestoreData} from '../shared/firestoreData.js';
import {chargedProjectilePosition} from '../spells/chargedProjectiles.js';
import {deriveMovementDistance,normalizeMovementMeasurement} from './movementSystem.js';
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
const integer=v=>Number.isSafeInteger(v)&&v>=0;
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const only=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&Object.keys(v).every(key=>keys.includes(key));
export const movementActorKey=token=>token?.linkedCharacterId?'characters:'+token.linkedCharacterId:token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
export function movementFramePosition(frame){
 let v;try{v=JSON.parse(frame);}catch{return null;}
 return Array.isArray(v)&&v.length===10&&id(v[0])&&['string','string','string','string','string','string'].every((type,i)=>typeof v[i+1]===type)&&v.slice(7).every(Number.isFinite)&&v[7]>=0&&v[7]<=100&&v[8]>=0&&v[8]<=100?{x:v[7],y:v[8],elevation:v[9]}:null;
}
export function pendingMovementBooms(room,token){
 const key=movementActorKey(token);return Array.isArray(room?.spellWeaponCantripBooms)?room.spellWeaponCantripBooms.filter(row=>row?.version===2&&row.movement?.version===1&&row.status==='pending'&&id(row.id)&&(row.primary?.characterId?key==='characters:'+row.primary.characterId:row.primary?.tokenId===token.id&&key==='monsters:'+row.primary.monsterId)).slice(0,64):[];
}
function timingSnapshot(room,events){
 const keys=new Set(events.map(row=>'characters:'+row.sourceActorId)),clock=room.spellTurns;
 if(!Number.isFinite(room.worldTime)||room.worldTime<0)return null;
 let spellTurns=null;
 if(clock!==undefined){
  if(clock?.schemaVersion!==1||!integer(clock.combatSerial)||!integer(clock.revision)||!plain(clock.tokens)||!plain(clock.participants))return null;
  const participants=Object.fromEntries(Object.entries(clock.participants).filter(([,key])=>keys.has(key)));if(Object.keys(participants).length>256)return null;
  spellTurns={schemaVersion:1,combatSerial:clock.combatSerial,revision:clock.revision,tokens:Object.fromEntries(Object.entries(clock.tokens).filter(([key])=>keys.has(key))),participants};
 }
 const sourceIds=new Set(events.map(row=>row.sourceTokenId)),initiative=room.initiativeState||{};
 return {worldTime:room.worldTime,initiativeState:{combatActive:initiative.combatActive===true,currentCombatantId:initiative.currentCombatantId||'',initiativeOrder:(initiative.initiativeOrder||[]).map(row=>row.tokenId||row.id||row).filter(tokenId=>sourceIds.has(tokenId)||keys.has(spellTurns?.participants?.[tokenId])).map(tokenId=>({tokenId}))},...(spellTurns?{spellTurns}:{})};
}
export function validMovementTiming(v){
 const clock=v?.spellTurns;
 return Boolean(plain(v)&&Object.keys(v).every(key=>['worldTime','initiativeState','spellTurns'].includes(key))&&Number.isFinite(v.worldTime)&&v.worldTime>=0&&only(v.initiativeState,['combatActive','currentCombatantId','initiativeOrder'])&&typeof v.initiativeState.combatActive==='boolean'&&typeof v.initiativeState.currentCombatantId==='string'&&Array.isArray(v.initiativeState.initiativeOrder)&&v.initiativeState.initiativeOrder.length<=256&&v.initiativeState.initiativeOrder.every(row=>only(row,['tokenId'])&&id(row.tokenId))&&(clock===undefined||only(clock,['schemaVersion','combatSerial','revision','tokens','participants'])&&clock.schemaVersion===1&&integer(clock.combatSerial)&&integer(clock.revision)&&plain(clock.tokens)&&Object.keys(clock.tokens).length<=64&&Object.entries(clock.tokens).every(([key,row])=>/^characters:[^/]{1,180}$/.test(key)&&only(row,['starts','ends'])&&integer(row.starts)&&integer(row.ends))&&plain(clock.participants)&&Object.keys(clock.participants).length<=256&&Object.entries(clock.participants).every(([tokenId,key])=>id(tokenId)&&/^characters:[^/]{1,180}$/.test(key))));
}
export function validSpellMovementReceipt(v){
 if(!only(v,['version','sequence','commandId','tokenId','actorKey','kind','eventIds','mapId','from','to','measurement','distanceFeet','timing','movementStamp'])||v.version!==1||!integer(v.sequence)||v.sequence===0||!id(v.commandId)||!id(v.tokenId)||!/^(characters|monsters):[^/]{1,180}$/.test(v.actorKey)||!['willing','forced','review'].includes(v.kind)||!Array.isArray(v.eventIds)||!v.eventIds.length||v.eventIds.length>64||v.eventIds.some(key=>!id(key))||new Set(v.eventIds).size!==v.eventIds.length||typeof v.mapId!=='string'||v.mapId.length>180||!movementFramePosition(v.from)||!movementFramePosition(v.to)||!Number.isFinite(v.distanceFeet)||v.distanceFeet<0||v.distanceFeet>100000||!Number.isFinite(v.movementStamp)||v.movementStamp<0||v.timing!==null&&!validMovementTiming(v.timing))return false;
 const from=JSON.parse(v.from),to=JSON.parse(v.to);if(from[0]!==v.tokenId||to[0]!==v.tokenId||from.slice(0,7).some((value,i)=>value!==to[i])||(from[1]?'characters:'+from[1]:'monsters:'+from[2])!==v.actorKey)return false;
 if(v.kind==='willing')try{return v.timing!==null&&Boolean(normalizeMovementMeasurement(v.measurement))&&Math.abs(v.distanceFeet-deriveMovementDistance({startPosition:movementFramePosition(v.from),endPosition:movementFramePosition(v.to),measurement:v.measurement}))<.000001;}catch{return false;}
 return v.measurement===null&&v.distanceFeet===0;
}
export function readSpellMovementJournal(actor={},kind='characters'){
 const value=actor[kind==='characters'?'combat':'spellcasting']?.spellMovementJournal??{version:1,sequence:0,overflowFrom:0,receipts:[]};
 if(!only(value,['version','sequence','overflowFrom','receipts'])||value.version!==1||!integer(value.sequence)||!integer(value.overflowFrom)||value.overflowFrom>value.sequence||!Array.isArray(value.receipts)||value.receipts.length>96||value.receipts.some((row,i)=>!validSpellMovementReceipt(row)||row.sequence>value.sequence||i&&row.sequence<=value.receipts[i-1].sequence)||new TextEncoder().encode(JSON.stringify(value)).length>180000)throw Error('The saved movement receipts need DM review.');return value;
}
export function validSpellMovementCursor(v){return Boolean(only(v,['version','lastSequence','lastPosition','lastWorldTime','lastClockRevision','feet','needsReview','lastMovementStamp'])&&v.version===1&&integer(v.lastSequence)&&movementFramePosition(v.lastPosition)&&Number.isFinite(v.lastWorldTime)&&v.lastWorldTime>=0&&integer(v.lastClockRevision)&&Number.isFinite(v.feet)&&v.feet>=0&&v.feet<5&&Number.isFinite(v.lastMovementStamp)&&v.lastMovementStamp>=0&&typeof v.needsReview==='string'&&v.needsReview.length<=500);}
export function createSpellMovementCursor(actor,kind,room,position,movementStamp=0){
 let sequence=0,needsReview='';try{sequence=readSpellMovementJournal(actor,kind).sequence;}catch{needsReview='The target’s existing movement receipts need DM review.';}
 return {version:1,lastSequence:sequence,lastPosition:position,lastMovementStamp:movementStamp,lastWorldTime:room.worldTime,lastClockRevision:Number.isSafeInteger(room.spellTurns?.revision)?room.spellTurns.revision:0,feet:0,needsReview};
}
// Records only events affecting this actual actor/body. Player-authored receipts
// are movement observations, not DM authority or HP permission. A DM validates
// their chain before creating the protected spell result. Unknown paths/gaps
// stop automatic processing and retain a review instead of guessing intent.
export function recordSpellMovement(actor,{room,token,from,to,measurement=null,kind='review',commandId,movementStamp=Number(token?.movedAtMillis)||0}={}){
 const events=pendingMovementBooms(room,token);if(!events.length)return null;
 const key=movementActorKey(token),actorKind=key.split(':')[0];let journal;try{journal=cloneFirestoreData(readSpellMovementJournal(actor,actorKind));}catch{return null;}
 if(journal.sequence>=Number.MAX_SAFE_INTEGER)return null;
 const sequence=journal.sequence+1,timing=timingSnapshot(room,events),effectiveKind=kind==='willing'&&!validMovementTiming(timing)?'review':kind;
 const receipt={version:1,sequence,commandId,movementStamp,tokenId:token.id,actorKey:key,kind:effectiveKind,eventIds:events.map(row=>row.id),mapId:String(room.currentMap?.id||room.currentMapId||''),from:chargedProjectilePosition({...token,...from}),to:chargedProjectilePosition({...token,...to}),measurement:effectiveKind==='willing'?normalizeMovementMeasurement(measurement):null,distanceFeet:effectiveKind==='willing'?deriveMovementDistance({startPosition:from,endPosition:to,measurement}):0,timing:validMovementTiming(timing)?timing:null};
 if(!validSpellMovementReceipt(receipt))return null;
 const actorEvents=(room.spellWeaponCantripBooms||[]).filter(row=>row?.version===2&&row.status==='pending'&&(row.primary?.characterId?'characters:'+row.primary.characterId:'monsters:'+row.primary?.monsterId)===key);
 const minimum=Math.min(...actorEvents.map(row=>integer(row.movement?.lastSequence)?row.movement.lastSequence:0));journal.receipts=journal.receipts.filter(row=>row.sequence>minimum);if(journal.overflowFrom&&journal.overflowFrom<=minimum)journal.overflowFrom=0;journal.sequence=sequence;
 const candidate={...journal,receipts:[...journal.receipts,receipt]};if(candidate.receipts.length<=96&&new TextEncoder().encode(JSON.stringify(candidate)).length<=180000)journal=candidate;else if(!journal.overflowFrom)journal.overflowFrom=sequence;
 const stateKey=actorKind==='characters'?'combat':'spellcasting';(actor[stateKey]||={}).spellMovementJournal=journal;return journal;
}
export async function prepareSpellMovementJournal(tx,{db,doc,roomCode,userUid,room,token,from,to,measurement,kind,commandId,movementStamp,capture=()=>{}}){
 if(token.visibility==='dm'||token.spellForm||!pendingMovementBooms(room,token).length)return null;
 const key=movementActorKey(token),split=key.indexOf(':'),actorKind=key.slice(0,split),actorId=key.slice(split+1),ref=doc(db,'rooms',roomCode,actorKind,actorId),snap=await tx.get(ref);if(!snap.exists())return null;
 const value=cloneFirestoreData(snap.data());if(value.visibility==='dm'||value[actorKind==='characters'?'combat':'spellcasting']?.activeSpellForm||room.dmUid!==userUid&&(actorKind!=='characters'||value.ownerUid!==userUid))return null;
 const revision=Number(value.revision)||0;if(!integer(revision)||revision>=Number.MAX_SAFE_INTEGER)return null;capture(snap,{sourceKind:actorKind,sourceActorId:actorId});
 const journal=recordSpellMovement(value,{room,token,from,to,measurement,kind,commandId,movementStamp});return journal?{ref,stateKey:actorKind==='characters'?'combat':'spellcasting',state:value[actorKind==='characters'?'combat':'spellcasting'],revision:revision+1}:null;
}
