import {cloneFirestoreData} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {assertWeaponHitReceipt} from '../combat/weaponHitDamage.js';
import {queueSpellOutcome,isSpellOutcomeRequest} from './spellOutcomes.js';
import {assertWeaponBuffBinding,rollWeaponBuffHit,validWeaponBuffHitDamage} from './spellWeaponBuff.js';
import {validWeaponBuffHitInput,readWeaponBuffHitEvents,createWeaponBuffHitRequest,weaponBuffHitIntent,assertWeaponBuffHitBytes} from './spellWeaponBuffHits.js';
const id=(value,max=180)=>typeof value==='string'&&value.length>0&&value.length<=max&&!value.includes('/');
function publicBody(actor={},token={}){if(actor.visibility==='dm'||actor.combat?.activeSpellForm||actor.spellcasting?.activeSpellForm||token.visibility==='dm'||token.collection==='dmTokens'||token.spellForm)throw Error('Use the original public creatures and their current bodies, or resolve this hit separately with the DM.');}
function recordedHit(room,state,decision,effect,target){
 if(!decision.attackRequestId)return;
 const attack=state.spellOutcomes?.find(row=>row.id===decision.attackRequestId),roll=attack?.attackRolls?.[decision.attackUnitId],unit=attack?.units?.length?attack.units.find(row=>row.id===decision.attackUnitId):{targetId:decision.attackUnitId},captured=attack?.targets?.find(row=>row.tokenId===unit?.targetId),resolved=attack?.results?.find(row=>row.tokenId===captured?.tokenId)?.results?.find(row=>row.unitId===decision.attackUnitId);
 if(!attack||!isSpellOutcomeRequest(attack)||attack.status!=='applied'||attack.attackCategory!=='weapon'||!attack.attack||!attack.weaponDamage&&!attack.weaponCantrip||!roll||!Number.isSafeInteger(roll.recordedAtMillis)||roll.recordedAtMillis<effect.spell.concentrationStartedAtMillis||!captured||captured.tokenId!==target.id||String(captured.characterId||'')!==String(target.linkedCharacterId||'')||String(captured.monsterId||'')!==String(target.linkedMonsterId||target.linkedMonster?.id||'')||resolved?.outcome!==decision.hitKind)throw Error('Choose the original applied weapon hit after this buff began, with its actual target and final hit or critical outcome.');
 if(attack.weaponHitBonuses?.entries.some(row=>row.spellId===effect.spell.id))throw Error('This recorded weapon attack already includes its original spell bonus.');
 assertWeaponHitReceipt(room,attack,{sourceActorKey:effect.spell.sourceActorKey});
}
export async function recordWeaponBuffHit(deps){
 const {db,doc,serverTimestamp,roomCode,userUid,effectId,sourceTokenId,commandId,decision,getCurrentScope=()=>({roomCode,userUid}),random=Math.random}=deps;
 if(![roomCode,userUid,effectId,sourceTokenId].every(value=>id(value))||!id(commandId,140)||!validWeaponBuffHitInput(decision))throw Error('Choose the original active weapon bonus and confirm an actual weapon hit, its target and original attack cost.');
 const input={...structuredClone(decision),note:decision.note.trim(),...(decision.externalResolution?{externalResolution:{...decision.externalResolution,summary:decision.externalResolution.summary.trim()}}:{})},intent=weaponBuffHitIntent(effectId,input),atMillis=Date.now();let damage=null,captureSignature='';
 return runActorTransaction(deps,async(tx,captureRevision)=>{
  const scope=()=>{const now=getCurrentScope();if(now.roomCode!==roomCode||now.userUid!==userUid)throw Error('The room or account changed; no weapon bonus was recorded.');};scope();
  const roomRef=doc(db,'rooms',roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw Error('Only the current room DM can record a weapon-hit spell bonus.');
  const room=roomSnap.data(),rows=cloneFirestoreData(readWeaponBuffHitEvents(room)),prior=rows.find(row=>row.commandId===commandId||row.effectId===effectId&&row.decision.opportunityId===input.opportunityId);
  if(prior){if(prior.intent!==intent)throw Error('This weapon hit already has a different recorded bonus. Retain it and record any correction separately.');return {alreadyRecorded:true,event:cloneFirestoreData(prior)};}
  const effectSnap=await tx.get(doc(db,'rooms',roomCode,'effects',effectId)),effect=effectSnap.exists()?normalizeEffectInstance({...effectSnap.data(),id:effectId}):null,key=effect?.spell?.sourceActorKey||'',split=key.indexOf(':'),kind=key.slice(0,split),actorId=key.slice(split+1);
  if(!effect||!['characters','monsters'].includes(kind)||!id(actorId))throw Error('Choose the original active weapon bonus.');
  const actorRef=doc(db,'rooms',roomCode,kind,actorId),[actorSnap,sourceTokenSnap,targetTokenSnap]=await Promise.all([tx.get(actorRef),tx.get(doc(db,'rooms',roomCode,'tokens',sourceTokenId)),tx.get(doc(db,'rooms',roomCode,'tokens',input.targetTokenId))]);
  if(!actorSnap.exists()||!sourceTokenSnap.exists()||!targetTokenSnap.exists())throw Error('The actual weapon attacker or target is no longer available.');captureRevision(actorSnap);
  const actor=cloneFirestoreData(actorSnap.data()),sourceToken={...sourceTokenSnap.data(),id:sourceTokenId},target={...targetTokenSnap.data(),id:input.targetTokenId},field=kind==='characters'?'combat':'spellcasting',state=actor[field]||{};
  publicBody(actor,sourceToken);publicBody({},target);if(conditionActorKey(sourceToken)!==key)throw Error('Use the original weapon-bonus casting creature.');
  const capture=assertWeaponBuffBinding(effect,{sourceActorKey:key,sourceTokenId,concentration:state.concentration,worldTime:room.worldTime}),signature=JSON.stringify(capture);
  if(captureSignature&&captureSignature!==signature)throw Error('The original weapon bonus changed during review.');captureSignature=signature;
  let targetActor={};const targetKey=conditionActorKey(target);if(targetKey){const separator=targetKey.indexOf(':'),snapshot=await tx.get(doc(db,'rooms',roomCode,targetKey.slice(0,separator),targetKey.slice(separator+1)));if(!snapshot.exists())throw Error('The target creature is no longer available.');targetActor=snapshot.data();publicBody(targetActor,target);}
  if(String(sourceToken.sceneId||'')!==String(target.sceneId||'')||String(sourceToken.floorId||'')!==String(target.floorId||''))throw Error('Review the actual weapon hit on its original map and floor.');
  if(input.attackRequestId&&rows.some(row=>row.sourceActorKey===key&&row.spellId===effect.spell.id&&row.decision.attackRequestId===input.attackRequestId&&row.decision.attackUnitId===input.attackUnitId))throw Error('This actual weapon hit already has its original spell bonus. Retain it and record any correction separately.');
  recordedHit(room,state,input,effect,target);
  const targetConcentration=(targetKey.startsWith('characters:')?targetActor.combat:targetActor.spellcasting)?.concentration,external=input.externalResolution;
  if(!external&&targetConcentration)throw Object.assign(Error('This target is concentrating. Use the recorded weapon attack for one combined damage save, or record an actual external resolution without another HP command.'),{code:'weapon-bonus-combined-hit-required'});
  if(external&&external.damage>0&&targetConcentration&&external.concentrationOutcome==='not-needed')throw Error('Record how the actual combined hit handled this creature’s concentration.');
  if(!external&&!damage)damage=rollWeaponBuffHit(capture,{hitKind:input.hitKind,attackCategory:'weapon',random});if(!external&&!validWeaponBuffHitDamage(damage,capture,input.hitKind))throw Error('Review the original weapon-bonus dice before recording this hit.');
  const event={version:external?2:1,id:'weapon-buff-hit:'+commandId,commandId,effectId,castId:effect.spell.castId,spellId:effect.spell.id,spellName:effect.name,sourceActorKey:key,sourceTokenId,mapId:String(room.currentMap?.id||room.currentMapId||''),sceneId:String(sourceToken.sceneId||''),floorId:String(sourceToken.floorId||''),capture:structuredClone(capture),decision:input,target:{tokenId:target.id,characterId:target.linkedCharacterId||'',monsterId:target.linkedMonsterId||target.linkedMonster?.id||'',name:String(target.name||'Target').slice(0,300),sceneId:String(target.sceneId||''),floorId:String(target.floorId||'')},damage:external?null:structuredClone(damage),request:null,intent,byUid:userUid,atWorldTime:room.worldTime,atMillis,status:external?'resolved-externally':'pending'};if(!external)event.request=createWeaponBuffHitRequest(event);rows.push(event);readWeaponBuffHitEvents({spellWeaponBuffHits:rows});assertWeaponBuffHitBytes(rows);if(!external)queueSpellOutcome(actor,event.request,kind);
  scope();if(!external)tx.update(actorRef,{[field]:actor[field],revision:(Number(actorSnap.data().revision)||0)+1,updatedAtMillis:atMillis,updatedAt:serverTimestamp()});tx.update(roomRef,{spellWeaponBuffHits:rows,updatedAt:serverTimestamp()});return {alreadyRecorded:false,event:cloneFirestoreData(event)};
 });
}
