import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {prepareConditionActionGuard} from '../combat/conditionActionGuard.js';
import {queueSpellOutcome} from './spellOutcomes.js';
import {chargedProjectilePosition} from './chargedProjectiles.js';
import {readWeaponCantripLeaps,leapCommandIntent,createWeaponCantripLeapRequest,weaponCantripLeapRequestSignature,assertWeaponCantripLeapBytes} from './weaponCantripLeap.js';
const actorKey=token=>token?.linkedCharacterId?'characters:'+token.linkedCharacterId:token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');

// A leap is part of its original hit. This transaction never spends a second
// action, slot or attack, and a retry cannot create a second secondary result.
export async function commandWeaponCantripLeap(deps){
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,declaration,getCurrentScope=()=>({roomCode,userUid})}=deps,intent=leapCommandIntent(declaration);
 if(!id(roomCode)||!id(userUid))throw Error('Open a signed-in room before resolving this leap.');
 return runActorTransaction({db,doc,runTransaction,roomCode,userUid,sourceKind:'characters',sourceActorId:declaration.sourceActorId,getCurrentScope},async(tx,capture)=>{
  const scope=()=>{const current=getCurrentScope();if(current.roomCode!==roomCode||current.userUid!==userUid)throw Error('The room or account changed.');};scope();
  const roomRef=doc(db,'rooms',roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw Error('Only the current room DM can approve a weapon-cantrip leap.');
  const room=roomSnap.data(),rows=cloneFirestoreData(readWeaponCantripLeaps(room)),event=rows.find(row=>row.id===declaration.eventId);
  if(!event||event.sourceActorId!==declaration.sourceActorId)throw Error('Choose the original caster and pending green-fire leap.');
  if(event.decision?.commandId===declaration.commandId){if(event.decision.intent!==intent)throw Error('This leap command already belongs to a different decision.');return {alreadyApplied:true,event:cloneFirestoreData(event),requestId:event.requestId};}
  if(event.status!=='pending')throw Error('This leap was already queued or ended. Use its saved result or recorded correction.');
  if(!Number.isFinite(room.worldTime)||room.worldTime<event.createdAtWorldTime)throw Error('Review the campaign clock before resolving the original hit.');
  let sourceRef=null,source=null,revision=null,request=null;
  if(declaration.operation==='queue'){
   const token=async tokenId=>{const snap=await tx.get(doc(db,'rooms',roomCode,'tokens',tokenId));if(!snap.exists()||snap.data().visibility==='dm')throw Error('The leap needs current public creature tokens.');const value={...cloneFirestoreData(snap.data()),id:tokenId};if(!actorKey(value)||value.spellForm||value.linkedObjectId||value.type==='object'||value.sourceType==='object')throw Error('Use a supported public creature body, or record manual resolution.');return value;};
   const caster=await token(event.sourceTokenId),primary=await token(event.primary.tokenId),secondary=await token(declaration.targetTokenId);
   if(actorKey(caster)!=='characters:'+event.sourceActorId||actorKey(primary)!==event.primary.actorKey||secondary.id===primary.id||event.primary.actorKey.startsWith('characters:')&&actorKey(secondary)===event.primary.actorKey)throw Error('Choose a different creature from the original primary target, using its current public tokens.');
   if(String(room.currentMap?.id||room.currentMapId||'')!==event.mapId||[caster,primary,secondary].some(value=>String(value.sceneId||'')!==event.sceneId||String(value.floorId||'')!==event.floorId))throw Error('The leap map, scene or floor changed. Record a manual decision about the original hit.');
   if(chargedProjectilePosition(caster)!==event.sourcePosition||chargedProjectilePosition(primary)!==event.primary.position||chargedProjectilePosition(caster)!==declaration.expectedSource||chargedProjectilePosition(primary)!==declaration.expectedPrimary||chargedProjectilePosition(secondary)!==declaration.expectedSecondary)throw Error('The leap creatures moved or changed after the reviewed hit. Review the original event with the DM.');
   const actors=new Map();async function actor(key){if(actors.has(key))return actors.get(key);const split=key.indexOf(':'),kind=key.slice(0,split),actorId=key.slice(split+1),ref=doc(db,'rooms',roomCode,kind,actorId),snap=await tx.get(ref);if(!snap.exists()||snap.data().visibility==='dm'||snap.data()[kind==='characters'?'combat':'spellcasting']?.activeSpellForm)throw Error('This leap creature requires private or transformed DM resolution.');const entry={ref,snapshot:snap,value:cloneFirestoreData(snap.data()),revision:Number(snap.data().revision)||0};actors.set(key,entry);return entry;}
   const saved=await actor('characters:'+event.sourceActorId);capture(saved.snapshot,{sourceKind:'characters',sourceActorId:event.sourceActorId});sourceRef=saved.ref;source=saved.value;revision=saved.revision;
   if(!Number.isSafeInteger(revision)||revision<0||revision>=Number.MAX_SAFE_INTEGER)throw Error('Repair this caster revision before queuing the leap.');
   await actor(actorKey(primary));await actor(actorKey(secondary));
   // The DM-owned event was created atomically with the verified primary hit.
   // It survives pruning of the actor's short recent-result list.
   request=createWeaponCantripLeapRequest(event,secondary,{worldTime:room.worldTime});const before=cloneFirestoreData(source);queueSpellOutcome(source,request);
   await prepareConditionActionGuard(tx,{db,doc,roomCode,token:caster,before,after:source,actorKind:'characters',context:{worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns}});
   event.status='queued';event.requestId=request.id;event.requestSignature=weaponCantripLeapRequestSignature(request);
  }else{event.status=declaration.operation==='decline'?'declined':'manual-resolved';event.settledAtWorldTime=room.worldTime;}
  event.decision={commandId:declaration.commandId,intent,byUid:userUid,atWorldTime:room.worldTime,note:declaration.note.trim()};assertWeaponCantripLeapBytes(rows);scope();
  tx.update(roomRef,{spellWeaponCantripLeaps:rows,updatedAt:serverTimestamp()});if(request)tx.update(sourceRef,{combat:source.combat,revision:revision+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});return {alreadyApplied:false,event:cloneFirestoreData(event),requestId:request?.id||''};
 });
}
