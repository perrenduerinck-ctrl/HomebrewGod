import {cloneFirestoreData,retainFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {readPeriodicHealingSchedules,periodicHealingOpportunity,advancePeriodicHealingSchedule,selectPeriodicHealingSources,periodicHealingPoolKey} from './periodicHealing.js';
import {periodicHealingActorKey} from './periodicHealingCapture.js';
import {applySpellTargetHealing} from './spellTargetHealing.js';

const copy=cloneFirestoreData;
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const signature=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const bodyKey=token=>token.linkedCharacterId?'characters:'+token.linkedCharacterId:(token.linkedMonsterId||token.linkedMonster?.id)?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
export function periodicHealingIdentity(row){const {cursor,status,...identity}=row;return signature(identity);}
export function periodicHealingEventIdentity(row,event){return signature({schedule:periodicHealingIdentity(row),cursor:row.cursor,eventKey:event.eventKey||'',ticks:event.ticks,reason:event.reason});}
export function periodicHealingLifeFacts(actor,token){return {bodyActorKey:bodyKey(token),actorRevision:Number(actor.revision)||0,currentHp:Number(token.currentHp??token.hp?.current),maxHp:Number(token.maxHp??token.hp?.maximum),formId:token.spellForm?.id||''};}
function historyRows(room){const rows=room.spellHealingHistory??[];if(!Array.isArray(rows)||rows.length>64||rows.some(row=>!plain(row)||!id(row.commandId)))throw Error('The recurring-healing history needs DM review.');return rows;}

export async function resolvePeriodicHealing(d){
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,scheduleId,mode='automatic',targetLiving=''}=d,commandId=d.commandId||globalThis.crypto.randomUUID(),atMillis=Date.now();
 if(!id(scheduleId)||!id(commandId)||!['automatic','resolve','skip','end','rebind'].includes(mode))throw Error('Choose a current recurring-healing effect and decision.');
 const reason=typeof d.reason==='string'?d.reason.trim():'';
 if(reason.length>600||mode!=='automatic'&&!reason)throw Error('Record the reason for this recurring-healing decision (up to 600 characters).');
 const requestSignature=signature({scheduleId,mode,reason,expectedSchedule:d.expectedSchedule||'',expectedEvent:d.expectedEvent||'',reviewedTicks:d.reviewedTicks??null,targetLiving,expectedLifeFacts:d.expectedLifeFacts||null,newTargetTokenId:d.newTargetTokenId||'',reviewedRules:d.reviewedRules===true});
 const assertScope=()=>{const scope=d.getCurrentScope?.()||d;if(scope.roomCode!==roomCode||scope.userUid!==userUid)throw Error('The room or account changed. Healing was not applied.');};
 return runActorTransaction({db,doc,runTransaction,roomCode,userUid,getCurrentScope:d.getCurrentScope},async(tx,capture)=>{
  assertScope();const roomRef=doc(db,'rooms',roomCode),snapshot=await tx.get(roomRef);
  if(!snapshot.exists()||snapshot.data().dmUid!==userUid)throw Error('Only the current room DM can resolve recurring healing.');
  const room=snapshot.data(),rows=readPeriodicHealingSchedules(room),history=historyRows(room),previous=history.find(row=>row.commandId===commandId);
  if(previous){if(previous.requestSignature!==requestSignature)throw Error('This command already records a different healing decision.');return {alreadyResolved:true,receipt:copy(previous)};}
  const row=rows.find(item=>item.id===scheduleId);if(!row)return {alreadyResolved:true,alreadyEnded:true};
  if(d.expectedSchedule!==periodicHealingIdentity(row))throw Error('The saved healing effect changed. Refresh it before resolving.');
  const event=periodicHealingOpportunity(row,room),end=mode==='end'||mode==='automatic'&&event.kind==='end';
  function commit({nextRows,receipt,actorWrites=[],tokenWrites=[]}){
   assertScope();for(const write of actorWrites)tx.update(write.ref,write.patch);for(const write of tokenWrites)tx.update(write.ref,write.patch);
   const saved={commandId,requestSignature,scheduleId:row.id,castId:row.castId,spellId:row.spellId,spellName:row.spellName,targetActorKey:row.targetActorKey,targetTokenId:row.targetTokenId,byUid:userUid,atMillis,worldTime:room.worldTime,...receipt};
   tx.update(roomRef,{spellHealingSchedules:nextRows.filter(row=>row.status==='active'),spellHealingHistory:[...history.slice(-63),saved],updatedAt:serverTimestamp()});return {alreadyResolved:false,receipt:saved};
  }
  if(end)return commit({nextRows:rows.filter(item=>item.id!==row.id),receipt:{status:'ended',reason:reason||'The spell duration ended.',offered:0,healing:0}});
  if(mode==='rebind'){
   if(row.targetActorKey.startsWith('monsters:')&&d.newTargetTokenId!==row.targetTokenId)throw Error('A monster library entry can represent separate creatures. End this effect and declare healing for the intended physical token.');
   if(!id(d.newTargetTokenId))throw Error('Choose the current public token for this same creature.');
   const nextToken=await tx.get(doc(db,'rooms',roomCode,'tokens',d.newTargetTokenId));if(!nextToken.exists()||nextToken.data().visibility==='dm'||periodicHealingActorKey(nextToken.data())!==row.targetActorKey)throw Error('The replacement token must represent the same public creature.');
   const split=row.targetActorKey.indexOf(':'),actorSnap=await tx.get(doc(db,'rooms',roomCode,row.targetActorKey.slice(0,split),row.targetActorKey.slice(split+1)));if(!actorSnap.exists()||actorSnap.data().visibility==='dm')throw Error('The public affected creature changed.');
   const actor=actorSnap.data(),form=(actor.combat||actor.spellcasting||{}).activeSpellForm;if((form?.id||'')!==(nextToken.data().spellForm?.id||''))throw Error('Choose the creature’s current body before repairing the healing token.');
   return commit({nextRows:rows.map(item=>item.id===row.id?{...item,targetTokenId:d.newTargetTokenId}:item),receipt:{status:'rebound',reason,newTargetTokenId:d.newTargetTokenId,offered:0,healing:0}});
  }
  if(event.kind==='none')return {alreadyResolved:true,waiting:true};
  if(!event.nextCursor)return {needsReview:true,opportunity:event};
  if(mode==='automatic'&&event.kind==='review')return {needsReview:true,opportunity:event};
  if(mode!=='automatic'&&(d.reviewedRules!==true||d.expectedEvent!==periodicHealingEventIdentity(row,event)))throw Error('The pending healing interval changed. Review the current event before deciding.');
  const candidates=rows.filter(item=>item.status==='active'&&room.worldTime<item.expiresAtWorldTime),winner=selectPeriodicHealingSources(candidates).find(item=>periodicHealingPoolKey(item)===periodicHealingPoolKey(row)&&item.spellId===row.spellId);
  if(mode==='automatic'&&winner?.id!==row.id)return {alreadyResolved:true,suppressed:true};
  if(mode==='resolve'&&event.kind==='heal'&&winner?.id!==row.id)throw Error('A stronger or newer copy supplies this healing tick. Resolve that active copy instead.');
  const advance=advancePeriodicHealingSchedule(row,event,{reviewed:mode!=='automatic',reviewedTicks:d.reviewedTicks,skip:mode==='skip'}),nextRows=rows.map(item=>item.id===row.id?advance.schedule:item),suppressed=[];
  if(mode==='automatic')for(let index=0;index<nextRows.length;index++){
   const other=nextRows[index];if(other.id===row.id||other.status!=='active'||periodicHealingPoolKey(other)!==periodicHealingPoolKey(row)||other.spellId!==row.spellId)continue;
   const pending=periodicHealingOpportunity(other,room);if(pending.kind==='heal'&&pending.eventKey===event.eventKey){nextRows[index]=advancePeriodicHealingSchedule(other,pending,{skip:true}).schedule;suppressed.push(other.id);}
  }
  if(!advance.offered)return commit({nextRows,receipt:{status:'skipped',reason:reason||'No eligible healing was confirmed.',eventKey:event.eventKey||'',ticks:event.ticks,confirmedTicks:0,offered:0,healing:0,suppressedScheduleIds:suppressed}});
  const tokenRef=doc(db,'rooms',roomCode,'tokens',row.targetTokenId),tokenSnap=await tx.get(tokenRef);
  if(!tokenSnap.exists())throw Error('The saved healing target no longer has a public token. Review its creature binding.');
  const token={...copy(tokenSnap.data()),id:row.targetTokenId};
  if(token.visibility==='dm'||periodicHealingActorKey(token)!==row.targetActorKey)throw Error('The healing target became private or was relinked. Review it before applying HP.');
  const actors=new Map();
  async function actorFor(key){
   if(!/^(characters|monsters):[^/]{1,180}$/.test(key))throw Error('The current healing body needs a public creature record.');
   if(actors.has(key))return actors.get(key);const split=key.indexOf(':'),kind=key.slice(0,split),actorId=key.slice(split+1),ref=doc(db,'rooms',roomCode,kind,actorId),snap=await tx.get(ref);
   if(!snap.exists()||snap.data().visibility==='dm')throw Error('The public healing creature record changed.');const actor={kind,id:actorId,ref,snapshot:snap,value:copy(snap.data())};actors.set(key,actor);return actor;
  }
  const body=await actorFor(bodyKey(token)),logical=await actorFor(row.targetActorKey),context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns},effectContext=await readCombatEffectContext(tx,{db,doc,roomCode,token,context,includeHealingBlockSources:true}),effects=effectContext.effects;
  const aliasIds=[...new Set([row.targetTokenId,...(Array.isArray(d.aliasTokenIds)?d.aliasTokenIds:[])])];if(aliasIds.length>64||aliasIds.some(value=>!id(value)))throw Error('Review the bounded public creature aliases before healing.');
  const sharedCharacter=body.kind==='characters'&&!token.spellForm;
  const aliases=[];if(sharedCharacter)for(const tokenId of aliasIds){if(tokenId===row.targetTokenId)continue;const ref=doc(db,'rooms',roomCode,'tokens',tokenId),snap=await tx.get(ref);if(!snap.exists())continue;const value=snap.data();if(value.visibility!=='dm'&&periodicHealingActorKey(value)===row.targetActorKey&&bodyKey(value)===bodyKey(token)&&(value.spellForm?.id||'')===(token.spellForm?.id||''))aliases.push({ref,value});}
  const beforeBody=copy(body.value);let healing;
  if(mode!=='automatic'&&targetLiving&&Number(token.currentHp??token.hp?.current)===0&&signature(d.expectedLifeFacts)!==signature(periodicHealingLifeFacts(body.value,token)))throw Error('The creature’s zero-HP state changed. Confirm its current life state again.');
  try{healing=applySpellTargetHealing({actor:body.value,actorKind:body.kind,logicalActor:logical.value,token,effects,knownEffects:effectContext.knownEffects,inactiveEffectIds:effectContext.inactiveEffectIds,context:{...context,tokenId:row.targetTokenId},decision:{targetLiving}},advance.offered);}
  catch(error){if(mode==='automatic'&&['healing-life-review-required','healing-form-review-required','healing-review-required','maximum-hp-review-required'].includes(error.code))return {needsReview:true,opportunity:event,reason:error.message};throw error;}
  const actorWrites=[],tokenWrites=[];
  if(retainFirestoreData(beforeBody,body.value)!==beforeBody){capture(body.snapshot,{sourceKind:body.kind,sourceActorId:body.id});const field=body.kind==='characters'?'combat':'spellcasting';actorWrites.push({ref:body.ref,patch:{[field]:body.value[field],...(body.kind==='characters'?{currentHp:body.value.combat.currentHp,...(healing.maximumHpChanged?{maxHp:body.value.combat.maxHp}:{})}:{}),revision:(Number(body.snapshot.data().revision)||0)+1,updatedAtMillis:atMillis,updatedAt:serverTimestamp()}});}
  const physicalMaximum=body.kind==='monsters'&&token.spellMaximumHp!==undefined;
  const managedMaximum=sharedCharacter&&body.value.combat?.spellMaximumHp!==undefined||physicalMaximum;
  const hpPatch=value=>({currentHp:token.currentHp,...(managedMaximum?{maxHp:token.maxHp}:{}),hp:{...(value.hp||{}),current:token.currentHp,...(managedMaximum?{maximum:token.maxHp}:{})},...(physicalMaximum?{spellMaximumHp:token.spellMaximumHp}:{}),updatedAt:serverTimestamp()});
  if(healing.healing>0||healing.maximumHpChanged)tokenWrites.push({ref:tokenRef,patch:hpPatch(token)});
  for(const alias of aliases)if(healing.healing>0||healing.maximumHpChanged||managedMaximum&&(alias.value.currentHp!==token.currentHp||alias.value.maxHp!==token.maxHp||alias.value.hp?.current!==token.currentHp||alias.value.hp?.maximum!==token.maxHp))tokenWrites.push({ref:alias.ref,patch:hpPatch(alias.value)});
  return commit({nextRows,actorWrites,tokenWrites,receipt:{status:healing.status,reason:reason||healing.reason,eventKey:event.eventKey||'',ticks:event.ticks,confirmedTicks:event.kind==='review'?d.reviewedTicks:event.ticks,offered:advance.offered,healing:healing.healing,...(healing.maximumHpChanged?{maximumHpChanged:true}:{}),previousHp:healing.previousHp,nextHp:healing.nextHp,...(targetLiving?{targetLiving}:{}),suppressedScheduleIds:suppressed}});
 });
}
