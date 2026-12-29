import {validFallingProfile} from './spellFallingProfile.js';
import {captureForcedMovementScale,validForcedMovementScale} from './spellForcedMovement.js';
import {readFallingEvents} from '../combat/fallingEvents.js';
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&Object.keys(v).every(k=>keys.includes(k));
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const actorKey=v=>typeof v==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(v);
const clock=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1e12;
const position=v=>exact(v,['x','y','elevation'])&&['x','y','elevation'].every(k=>typeof v[k]==='number'&&Number.isFinite(v[k]))&&v.x>=0&&v.x<=100&&v.y>=0&&v.y<=100&&Math.abs(v.elevation)<=100000;
const keyFor=t=>t.linkedCharacterId?'characters:'+t.linkedCharacterId:t.linkedMonsterId||t.linkedMonster?.id?'monsters:'+(t.linkedMonsterId||t.linkedMonster.id):'';
const point=t=>({x:t.x,y:t.y,elevation:t.elevation??t.elevationFeet});
const same=(a,b)=>position(a)&&position(b)&&['x','y','elevation'].every(k=>Math.abs(a[k]-b[k])<.001);
export function captureSafeFall(request,{casterToken,tokens,metrics}){
 const capture={version:1,scale:captureForcedMovementScale(metrics||{}),sourcePosition:point(casterToken),targets:request.targets.map(t=>({tokenId:t.tokenId,position:point(tokens.find(row=>row.id===t.tokenId)||{})})),payment:null};
 if(!validSafeFallCapture(capture,request))throw Error('Confirm the actual caster and falling-creature elevations and map scale before casting Feather Fall.');return capture;
}
export function validSafeFallCapture(c,request){
 if(!exact(c,['version','scale','sourcePosition','targets','payment'])||c.version!==1||!validForcedMovementScale(c.scale)||Object.keys(c.scale).length!==2||!position(c.sourcePosition)||!Array.isArray(c.targets)||c.targets.length<1||c.targets.length>5||new Set(c.targets.map(t=>t?.tokenId)).size!==c.targets.length||c.targets.some(t=>!exact(t,['tokenId','position'])||!id(t.tokenId)||!position(t.position))||request&&(!Array.isArray(request.targets)||c.targets.length!==request.targets.length||c.targets.some(t=>!request.targets.some(r=>r.tokenId===t.tokenId))))return false;
 if(c.payment===null)return true;const p=c.payment;return exact(p,['atWorldTime','falls'])&&clock(p.atWorldTime)&&Array.isArray(p.falls)&&p.falls.length===c.targets.length&&new Set(p.falls.map(t=>t?.eventId)).size===p.falls.length&&new Set(p.falls.map(t=>t?.tokenId)).size===p.falls.length&&p.falls.every(t=>exact(t,['tokenId','eventId','targetActorKey'])&&id(t.eventId)&&id(t.tokenId)&&actorKey(t.targetActorKey)&&c.targets.some(r=>r.tokenId===t.tokenId));
}
export function validSafeFallRequest(r){
 if(r.mobility?.profile?.kind!=='safe-fall')return r.safeFall===undefined;
 return validFallingProfile(r.mobility.profile)&&r.mobility.version===1&&Object.keys(r.mobility).length===2&&r.capabilities?.includes('safe-fall-v1')&&validSafeFallCapture(r.safeFall,r)&&r.selfOnlyVersion===undefined&&r.targetLimit?.maximum===5&&r.maxTargets===5;
}
export function inspectSafeFallTarget(request,{room,sourceToken,targetToken}){
 if(!validSafeFallRequest(request)||!position(point(sourceToken))||!position(point(targetToken)))throw Error('Review the original falling-spell capture and actual elevations.');
 const t=request.targets.find(t=>t.tokenId===targetToken.id),capture=request.safeFall.targets.find(t=>t.tokenId===targetToken.id),key=keyFor(targetToken),expected=t?.characterId?'characters:'+t.characterId:t?.monsterId?'monsters:'+t.monsterId:'';
 if(!t||key!==expected||!actorKey(key)||sourceToken.id!==request.sourceTokenId||keyFor(sourceToken)!==request.sourceActorKey||[sourceToken,targetToken].some(t=>t.visibility==='dm'||t.spellForm||t.type==='object'||t.sourceType==='object'||t.linkedObjectId)||String(room.currentMap?.id||room.currentMapId||'')!==request.mapId||[sourceToken,targetToken].some(t=>String(t.sceneId||'')!==request.sceneId||String(t.floorId||'')!==request.floorId)||!same(point(sourceToken),request.safeFall.sourcePosition)||!same(point(targetToken),capture.position))throw Error('The original falling spell’s creature, map, floor or casting position changed. Preview this reaction again.');
 const a=point(sourceToken),b=point(targetToken),s=request.safeFall.scale,distance=Math.hypot((a.x-b.x)*s.feetPerPercentX,(a.y-b.y)*s.feetPerPercentY,a.elevation-b.elevation);if(distance>60+.001)throw Error('Every falling recipient must be within 60 feet of the actual caster, including elevation.');
 const event=readFallingEvents(room).find(e=>e.status==='falling'&&e.targetTokenId===targetToken.id&&e.targetActorKey===key&&e.mapId===request.mapId&&e.sceneId===request.sceneId&&e.floorId===request.floorId&&same(e.current,b));if(!event)throw Error('The DM must record this actual creature falling before this reaction can be paid.');
 return {tokenId:targetToken.id,eventId:event.id,targetActorKey:key};
}
// Called inside every character and monster cast transaction, before any writes.
export async function prepareSafeFallCastingGuard(tx,d){
 const state=a=>d.actorKind==='monsters'?a.spellcasting:a.combat,previous=new Set((state(d.before)?.spellOutcomes||[]).map(r=>r?.id));
 for(const r of state(d.after)?.spellOutcomes||[]){if(previous.has(r?.id)||r.mobility?.profile?.kind!=='safe-fall'&&r.safeFall===undefined)continue;
  if(!validSafeFallRequest(r)||!clock(d.room.worldTime)||!actorKey(r.sourceActorKey)||r.sourceActorKey!==(d.actorKind||'characters')+':'+d.sourceActorId||!id(r.sourceTokenId))throw Error('Review the original falling-spell reaction before payment.');
  const snap=await tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',r.sourceTokenId));if(!snap.exists())throw Error('The falling-spell caster is unavailable.');const sourceToken={...snap.data(),id:r.sourceTokenId},falls=[];
  for(const t of r.targets){const target=t.tokenId===sourceToken.id?sourceToken:await(async()=>{const s=await tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',t.tokenId));if(!s.exists())throw Error('A falling recipient is unavailable.');return {...s.data(),id:t.tokenId};})();falls.push(inspectSafeFallTarget(r,{room:d.room,sourceToken,targetToken:target}));}
  r.castingContext={...r.castingContext,worldTime:d.room.worldTime};r.safeFall.payment={atWorldTime:d.room.worldTime,falls};
 }
}
export function reviewSafeFallRecipient(request,{room,targetToken,choice,worldTime,byUid}){
 if(!validSafeFallRequest(request)||!request.safeFall.payment||request.safeFall.payment.atWorldTime!==request.castingContext.worldTime||!clock(worldTime)||worldTime<request.castingContext.worldTime)throw Error('Review the original paid Feather Fall reaction and campaign time.');
 const capture=request.safeFall.payment.falls.find(f=>f.tokenId===targetToken.id),event=readFallingEvents(room).find(e=>e.id===capture?.eventId);if(!event||event.targetActorKey!==keyFor(targetToken)||event.targetTokenId!==targetToken.id)throw Error('Retain and review the original paid falling episode.');
 const eligible=event.status==='falling'&&worldTime<request.castingContext.worldTime+60;
 if(eligible&&(String(room.currentMap?.id||room.currentMapId||'')!==event.mapId||String(targetToken.sceneId||'')!==event.sceneId||String(targetToken.floorId||'')!==event.floorId||!same(point(targetToken),event.current)))throw Error('The recorded falling creature moved or changed map before protection was applied. Retain this paid cast and review the original fall.');
 if(eligible&&(choice?.safeFallReviewed!==true||typeof choice.safeFallNote!=='string'||!choice.safeFallNote.trim()||choice.safeFallNote.length>500))throw Error('Confirm and record the actual falling recipient before applying protection.');
 return {version:1,eligible,targetActorKey:event.targetActorKey,targetTokenId:targetToken.id,eventId:event.id,atWorldTime:worldTime,byUid,reason:eligible?choice.safeFallNote.trim():'The original recipient landed or this paid reaction expired; no protection was added.'};
}
