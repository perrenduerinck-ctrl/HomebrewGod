import {createSpellMovementCursor,validSpellMovementCursor} from '../combat/spellMovementJournal.js';
import {rollSpellDice,validSavedSpellDiceRoll} from './spellDice.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {prepareSpellTurnExpiry,spellTurnExpiryReason} from '../combat/spellTurnClock.js';
import {chargedProjectilePosition} from './chargedProjectiles.js';
import {createBladeSecondaryDamage,validBladeSecondaryDamage,bladeSecondarySignature,secondaryCanonical as canonical} from './weaponCantripSecondaryDamage.js';
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
const only=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&Object.keys(v).every(key=>keys.includes(key));
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const text=(v,max=500)=>typeof v==='string'&&v.length<=max;
const time=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const tier=level=>level>=17?4:level>=11?3:level>=5?2:1;
export function captureWeaponCantripBoom(level,random=Math.random){
 if(!Number.isInteger(level)||level<1||level>20)throw Error('Review the original Booming Blade character level.');
 return {version:1,kind:'booming-movement',characterLevel:level,roll:rollSpellDice(tier(level)+'d8',random)};
}
export function validWeaponCantripBoomCapture(v){return Boolean(only(v,['version','kind','characterLevel','roll'])&&v.version===1&&v.kind==='booming-movement'&&Number.isInteger(v.characterLevel)&&v.characterLevel>=1&&v.characterLevel<=20&&validSavedSpellDiceRoll(v.roll)&&v.roll.formula===tier(v.characterLevel)+'d8');}
export function createWeaponCantripBoomEvent(request,room,target,outcome,targetActor={}){
 if(![3,4].includes(request.weaponCantrip?.version)||request.weaponCantrip.profile?.kind!=='booming-blade'||!['hit','critical'].includes(outcome))return null;
 const start=request.castingContext?.worldTime,turnExpiry=prepareSpellTurnExpiry(request,{duration:'until-start-source-turn'},request.targets[0]);
 if(!time(start)||!time(room.worldTime)||room.worldTime<start||!validWeaponCantripBoomCapture(request.weaponCantrip.followUp))throw Error('Review the original Booming Blade hit and clock.');
 const automatic=request.weaponCantrip.version===4,kind=request.targets[0].characterId?'characters':'monsters',movement=automatic?createSpellMovementCursor(targetActor,kind,room,request.weaponCantrip.targetPosition,Number(target?.movedAtMillis)||0):null;
 if(movement&&request.weaponCantrip.movementStamp!==(Number(target?.movedAtMillis)||0))movement.needsReview='The target moved before the initial hit was resolved. Review earlier travel.';
 const event={version:automatic?2:1,...(automatic?{movement}:{}),id:'boom-'+request.id,castId:request.id,sourceActorId:request.sourceActorKey.slice('characters:'.length),sourceTokenId:request.sourceTokenId,spellId:request.spellId,spellName:request.spellName,mapId:request.mapId||'',sceneId:request.sceneId||'',floorId:request.floorId||'',primary:{...cloneFirestoreData(request.targets[0]),position:request.weaponCantrip.targetPosition},capture:cloneFirestoreData(request.weaponCantrip.followUp),createdAtWorldTime:start,expiresAtWorldTime:start+6,turnExpiry:turnExpiry||null,clockReview:request.castingContext?.initiative?.combatActive===true&&!turnExpiry,status:'pending',decision:null,requestId:'',requestSignature:'',settledAtWorldTime:null};
 if(!target||chargedProjectilePosition({...target,id:request.targets[0].tokenId})!==event.primary.position)event.clockReview=true;
 if(!validWeaponCantripBoomEvent(event))throw Error('The movement follow-up needs its original public creature and timing.');return event;
}
export function validWeaponCantripBoomEvent(v){
 const expiry=v?.turnExpiry;
 return Boolean(only(v,['version','id','castId','sourceActorId','sourceTokenId','spellId','spellName','mapId','sceneId','floorId','primary','capture','createdAtWorldTime','expiresAtWorldTime','turnExpiry','clockReview','status','decision','requestId','requestSignature','settledAtWorldTime',...(v.version===2?['movement']:[])])&&[1,2].includes(v.version)&&(v.version===2?validSpellMovementCursor(v.movement):v.movement===undefined)&&id(v.id)&&id(v.castId)&&v.castId.length<=160&&v.id==='boom-'+v.castId&&id(v.sourceActorId)&&id(v.sourceTokenId)&&id(v.spellId)&&text(v.spellName,300)&&['mapId','sceneId','floorId'].every(key=>text(v[key],180)&&!v[key].includes('/'))&&only(v.primary,['tokenId','name','collection','characterId','monsterId','sceneId','floorId','position'])&&id(v.primary.tokenId)&&text(v.primary.name,300)&&v.primary.collection==='tokens'&&Boolean(v.primary.characterId)!==Boolean(v.primary.monsterId)&&[v.primary.characterId,v.primary.monsterId].every(key=>key===''||id(key))&&text(v.primary.position,2000)&&v.primary.sceneId===v.sceneId&&v.primary.floorId===v.floorId&&validWeaponCantripBoomCapture(v.capture)&&time(v.createdAtWorldTime)&&v.expiresAtWorldTime===v.createdAtWorldTime+6&&(expiry===null||only(expiry,['key','tokenId','phase','threshold','combatSerial','revision'])&&expiry.key==='characters:'+v.sourceActorId&&expiry.tokenId===v.sourceTokenId&&expiry.phase==='starts'&&Number.isSafeInteger(expiry.threshold)&&expiry.threshold>=1&&['combatSerial','revision'].every(key=>Number.isSafeInteger(expiry[key])&&expiry[key]>=0))&&typeof v.clockReview==='boolean'&&['pending','queued','expired','manual-resolved','resolved','dismissed'].includes(v.status)&&(v.status==='pending'?v.decision===null:plain(v.decision)&&id(v.decision.commandId)&&id(v.decision.byUid)&&text(v.decision.intent,12000)&&text(v.decision.note)&&v.decision.note.trim().length>=10&&time(v.decision.atWorldTime))&&(v.requestId===''||id(v.requestId))&&text(v.requestSignature,40000)&&(['pending','queued'].includes(v.status)?v.settledAtWorldTime===null:time(v.settledAtWorldTime))&&(['queued','resolved','dismissed'].includes(v.status)?v.requestId==='boom-damage-'+v.castId&&v.requestSignature.length>0:v.requestId===''&&v.requestSignature===''));
}
export function readWeaponCantripBooms(room={}){const rows=room.spellWeaponCantripBooms??[];if(!Array.isArray(rows)||rows.length>64||rows.some(v=>!validWeaponCantripBoomEvent(v))||new Set(rows.map(row=>row.id)).size!==rows.length)throw Error('The saved Booming Blade history needs DM review.');return rows;}
export function assertWeaponCantripBoomBytes(rows){if(new TextEncoder().encode(JSON.stringify(rows)).length>250000)throw Error('Retain and archive the full Booming Blade history before adding another decision.');}
export function appendWeaponCantripBoom(room,event){if(!event)return null;const rows=cloneFirestoreData(readWeaponCantripBooms(room));if(rows.length>=64||rows.some(row=>row.id===event.id))throw Error('Retain and archive existing Booming Blade follow-ups before adding another hit.');rows.push(event);assertWeaponCantripBoomBytes(rows);return rows;}
export function weaponCantripBoomTiming(event,room){
 if(!time(room.worldTime)||room.worldTime<event.createdAtWorldTime||event.clockReview)return 'review';
 if(!event.turnExpiry)return room.worldTime>=event.expiresAtWorldTime?'elapsed':'active';
 const clock=room.spellTurns;
 if(room.initiativeState?.combatActive&&(clock?.schemaVersion!==1||!Number.isSafeInteger(clock.combatSerial)||!Number.isSafeInteger(clock.revision)||clock.revision<event.turnExpiry.revision))return 'review';
 if(clock?.combatSerial===event.turnExpiry.combatSerial&&(!Number.isSafeInteger(clock.tokens?.[event.turnExpiry.key]?.starts)||clock.tokens[event.turnExpiry.key].starts<0||clock.revision<event.turnExpiry.revision))return 'review';
 if(spellTurnExpiryReason(event.turnExpiry,{worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:clock},{expiresAtWorldTime:event.expiresAtWorldTime}))return 'elapsed';
 if(clock?.schemaVersion!==1||clock.combatSerial!==event.turnExpiry.combatSerial)return 'review';
 return 'active';
}
export function boomCommandIntent(v){
 const keys=['commandId','eventId','sourceActorId','operation','note','distanceFeet','willing','beforeExpiry','sameBody','overlapReviewed','expectedTarget','noMissedTrigger'];
 if(!plain(v)||Object.keys(v).some(key=>!keys.includes(key))||!id(v.commandId)||!id(v.eventId)||!id(v.sourceActorId)||!['queue','expire','manual'].includes(v.operation)||!text(v.note)||v.note.trim().length<10)throw Error('Choose the original Booming Blade follow-up and record the DM decision.');
 if(v.operation==='queue'&&(!Number.isFinite(v.distanceFeet)||v.distanceFeet<5||v.distanceFeet>100000||v.willing!==true||v.beforeExpiry!==true||v.sameBody!==true||v.overlapReviewed!==true||!text(v.expectedTarget,2000)||!v.expectedTarget))throw Error('Confirm at least five feet of willing travel before expiry, the original creature body and non-stacking effects.');
 if(v.operation==='expire'&&v.noMissedTrigger!==true)throw Error('Confirm no earlier willing-movement trigger was missed before expiring Booming Blade.');
 return canonical(v);
}
export function createWeaponCantripBoomRequest(event,target,{worldTime,createdAtMillis=Date.now()}={}){
 if(!validWeaponCantripBoomEvent(event)||event.status!=='pending'||!time(worldTime)||worldTime<event.createdAtWorldTime||target?.id!==event.primary.tokenId||target.visibility==='dm'||target.spellForm||target.type==='object'||target.sourceType==='object'||target.linkedObjectId||(target.linkedCharacterId||'')!==event.primary.characterId||(target.linkedMonsterId||target.linkedMonster?.id||'')!==event.primary.monsterId||String(target.sceneId||'')!==event.sceneId||String(target.floorId||'')!==event.floorId)throw Error('Review the original public Booming Blade creature, body and clock.');
 return createBladeSecondaryDamage(event,target,{field:'weaponCantripBoom',capability:'weapon-cantrip-boom-v1',prefix:'boom-damage-',damageType:'thunder',suffix:'willing-movement thunder',worldTime,createdAtMillis});
}
export function validWeaponCantripBoomRequest(request={}){return validBladeSecondaryDamage(request,{field:'weaponCantripBoom',capability:'weapon-cantrip-boom-v1',prefix:'boom-damage-',eventPrefix:'boom-',damageType:'thunder'});}
export const weaponCantripBoomRequestSignature=request=>bladeSecondarySignature(request,'weaponCantripBoom');
export function assertWeaponCantripBoomReceipt(room,request,{sourceActorKey}){
 if(!request.weaponCantripBoom){if(Array.isArray(room.spellWeaponCantripBooms)&&room.spellWeaponCantripBooms.some(event=>event.requestId===request.id&&'characters:'+event.sourceActorId===sourceActorKey))throw Error('The movement thunder cannot be stripped from its original Booming Blade receipt.');return;}
 const event=readWeaponCantripBooms(room).find(row=>row.id===request.weaponCantripBoom.eventId);
 if(!event||!['queued','resolved','dismissed'].includes(event.status)||!validWeaponCantripBoomRequest(request)||'characters:'+event.sourceActorId!==sourceActorKey||request.sourceActorKey!==sourceActorKey||event.requestSignature!==weaponCantripBoomRequestSignature(request)||canonical(event.capture.roll)!==canonical({formula:request.damage[0].formula,total:request.damage[0].total,rolls:request.damage[0].rolls}))throw Error('The original Booming Blade, target or saved thunder damage changed.');
}
export function settleWeaponCantripBoomResult(room,request,{sourceActorKey,dismiss=false}={}){
 const raw=room.spellWeaponCantripBooms;if(!request.weaponCantripBoom&&!(Array.isArray(raw)&&raw.some(row=>row.requestId===request.id&&'characters:'+row.sourceActorId===sourceActorKey)))return null;
 const rows=cloneFirestoreData(readWeaponCantripBooms(room)),event=rows.find(row=>row.requestId===request.id&&'characters:'+row.sourceActorId===sourceActorKey);if(!event)throw Error('The original Booming Blade receipt is missing.');if(event.status!=='queued')return null;
 if(!dismiss)assertWeaponCantripBoomReceipt(room,request,{sourceActorKey});if(!time(room.worldTime)||room.worldTime<event.createdAtWorldTime)throw Error('Review campaign time before closing Booming Blade.');event.status=dismiss?'dismissed':'resolved';event.settledAtWorldTime=room.worldTime;return rows;
}
