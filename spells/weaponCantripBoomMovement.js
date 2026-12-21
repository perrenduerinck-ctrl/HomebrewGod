import {cloneFirestoreData} from '../shared/firestoreData.js';
import {readSpellMovementJournal,movementActorKey} from '../combat/spellMovementJournal.js';
import {chargedProjectilePosition} from './chargedProjectiles.js';
import {weaponCantripBoomTiming} from './weaponCantripBoom.js';
const key=event=>event.primary.characterId?'characters:'+event.primary.characterId:'monsters:'+event.primary.monsterId;
// Replaying ordered receipts, rather than comparing current and old coordinates,
// preserves cumulative out-and-back travel and earlier triggers after reconnect.
export function advanceBoomMovement(event,actor,token,room){
 const cursor=cloneFirestoreData(event.movement),review=reason=>({cursor:{...cursor,needsReview:reason},operation:'review',receipt:null});
 if(event.version!==2||event.status!=='pending')return {cursor,operation:'none',receipt:null};
 if(cursor.needsReview||event.clockReview)return review(cursor.needsReview||'The original attack timing or body needs DM review.');
 let journal;try{journal=readSpellMovementJournal(actor,event.primary.characterId?'characters':'monsters');}catch(error){return review(error.message);}
 if(journal.sequence<cursor.lastSequence)return review('The movement sequence was reset or rewound.');
 let expected=cursor.lastSequence+1;
 for(const receipt of journal.receipts.filter(row=>row.sequence>cursor.lastSequence)){
  if(receipt.sequence!==expected)return review('Movement receipts are missing; review the travelled path and timing.');
  cursor.lastSequence=receipt.sequence;expected++;
  if(!receipt.eventIds.includes(event.id)){if(!event.primary.characterId&&receipt.actorKey===key(event)&&receipt.tokenId!==event.primary.tokenId)continue;return review('A movement receipt omitted this active spell; review its earlier trigger.');}
  if(receipt.actorKey!==key(event)||receipt.tokenId!==event.primary.tokenId)return review('A character alias or different physical body moved; confirm the actual creature path.');
  if(receipt.mapId!==event.mapId||receipt.from!==cursor.lastPosition)return review('Movement began from an unrecorded position, map or body. Forced travel and teleports cannot be guessed.');
  if(receipt.kind==='review'||!receipt.timing)return review('This move requires a DM willing-movement or timing decision.');
  if(receipt.timing.worldTime>room.worldTime||receipt.timing.spellTurns&&room.spellTurns&&receipt.timing.spellTurns.revision>room.spellTurns.revision)return review('The current room clock is behind a movement receipt.');
  if(receipt.timing.worldTime<cursor.lastWorldTime||receipt.timing.spellTurns&&receipt.timing.spellTurns.revision<cursor.lastClockRevision)return review('The movement clock was rewound; review the original timing.');
  const timing=weaponCantripBoomTiming(event,receipt.timing);if(timing==='review')return review('A movement receipt has an unverified caster-turn clock.');
  if(timing==='elapsed')return {cursor,operation:'expire',receipt};
  cursor.lastPosition=receipt.to;cursor.lastMovementStamp=receipt.movementStamp;cursor.lastWorldTime=receipt.timing.worldTime;cursor.lastClockRevision=receipt.timing.spellTurns?.revision??cursor.lastClockRevision;
  const feet=cursor.feet+(receipt.kind==='willing'?receipt.distanceFeet:0);
  if(feet>=5-.000001)return {cursor,operation:'queue',receipt,feet};
  cursor.feet=feet;
 }
 if(journal.sequence>=expected)return review(journal.overflowFrom?'The bounded movement journal overflowed; no unprocessed history was trimmed. Review the missed path.':'Movement receipts are missing after the last recorded segment.');
 if(!token||token.id!==event.primary.tokenId||movementActorKey(token)!==key(event)||token.visibility==='dm'||token.spellForm||chargedProjectilePosition(token)!==cursor.lastPosition||(Number(token.movedAtMillis)||0)!==cursor.lastMovementStamp||String(room.currentMap?.id||room.currentMapId||'')!==event.mapId)return review('The target moved or changed without a matching receipt; review its path manually.');
 const timing=weaponCantripBoomTiming(event,room);if(timing==='review')return review('The current caster-turn clock needs DM review.');
 return {cursor,operation:timing==='elapsed'?'expire':'none',receipt:null};
}
