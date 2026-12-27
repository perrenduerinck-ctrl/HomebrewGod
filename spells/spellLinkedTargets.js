import {captureForcedMovementScale,captureSpellMovementOrigin,validForcedMovementScale} from './spellForcedMovement.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const keys=(value,allowed)=>Object.keys(value).every(key=>allowed.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const actorKey=token=>conditionActorKey(token)||'token:'+token.id;
const creatureIdentity=(actor,tokenId)=>actor?.startsWith('characters:')?actor:'token:'+tokenId;
const validActorKey=value=>typeof value==='string'&&/^(characters|monsters|token):[^/]{1,180}$/.test(value);
const position=value=>plain(value)&&keys(value,['x','y','elevation'])&&['x','y','elevation'].every(key=>Number.isFinite(value[key]))&&value.x>=0&&value.x<=100&&value.y>=0&&value.y<=100&&Math.abs(value.elevation)<=10000;
const point=token=>{const value=captureSpellMovementOrigin(token);return value?{x:value.x,y:value.y,elevation:value.elevation}:null;};
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
export function validLinkedTargetsProfile(profile){
 return plain(profile)&&(profile.version===1&&keys(profile,['version','primaryRangeFeet','secondaryRangeFeet'])||[2,3].includes(profile.version)&&keys(profile,['version','primaryRangeFeet','secondaryRangeFeet','allTargetsWithinRange','primaryRequiresSight',...(profile.version===3?['allPairsWithinRange']:[])])&&profile.allTargetsWithinRange===true&&typeof profile.primaryRequiresSight==='boolean'&&(profile.version!==3||profile.allPairsWithinRange===true))&&['primaryRangeFeet','secondaryRangeFeet'].every(key=>Number.isFinite(profile[key])&&profile[key]>0&&profile[key]<=1000000);
}
export function spellLinkedPrimaryRange(spell={}){
 const range=spell.targeting?.range;if(range?.type==='distance'&&Number.isFinite(range.feet))return range.feet;
 const match=String(spell.range||'').trim().match(/^(\d+(?:\.\d+)?)\s*(?:feet|foot|ft\.?)$/i);return match?Number(match[1]):null;
}
export function linkedTargetDistance(first,second,scale){
 if(!position(first)||!position(second)||!validForcedMovementScale(scale))throw Error('Review the mapped target positions, elevation and scale.');
 return Math.hypot((first.x-second.x)*scale.feetPerPercentX,(first.y-second.y)*scale.feetPerPercentY,first.elevation-second.elevation);
}
function assertDistances(capture){
 const primary=capture.targets.find(row=>row.tokenId===capture.primaryTokenId);if(!primary)throw Error('Choose one primary spell target.');
 if(linkedTargetDistance(capture.origin,primary.origin,capture.scale)>capture.profile.primaryRangeFeet+.000001)throw Error('The primary target is outside the spell range.');
 if(capture.profile.version===3)for(let i=0;i<capture.targets.length;i++)for(let j=i+1;j<capture.targets.length;j++)if(linkedTargetDistance(capture.targets[i].origin,capture.targets[j].origin,capture.scale)>capture.profile.secondaryRangeFeet+.000001)throw Error('Every pair of targets must be within '+capture.profile.secondaryRangeFeet+' feet of each other.');
 for(const target of capture.targets){
  if(target!==primary&&linkedTargetDistance(primary.origin,target.origin,capture.scale)>capture.profile.secondaryRangeFeet+.000001)throw Error('Each secondary target must be within '+capture.profile.secondaryRangeFeet+' feet of the primary target.');
  if(capture.profile.allTargetsWithinRange&&linkedTargetDistance(capture.origin,target.origin,capture.scale)>capture.profile.primaryRangeFeet+.000001)throw Error('Every target must be within '+capture.profile.primaryRangeFeet+' feet of the caster.');
 }
}
export function captureLinkedTargets({profile,casterToken,targets,primaryTokenId,metrics,maxTargets}){
 if(!validLinkedTargetsProfile(profile)||!casterToken||!id(casterToken.id)||!id(primaryTokenId)||!Array.isArray(targets)||!targets.length||!Number.isInteger(maxTargets)||maxTargets<1||maxTargets>24||targets.length>maxTargets)throw Error('Choose a primary target and no more than the allowed linked targets.');
 const origin=point(casterToken),scale=captureForcedMovementScale(metrics||{}),sourceActorKey=actorKey(casterToken),rows=targets.map(token=>({tokenId:token.id,actorKey:actorKey(token),origin:point(token)}));
 if(!origin||!scale||!/^(characters|monsters):[^/]{1,180}$/.test(sourceActorKey)||rows.some(row=>!id(row.tokenId)||!position(row.origin)||!validActorKey(row.actorKey))||new Set(rows.map(row=>row.tokenId)).size!==rows.length||new Set(rows.map(row=>creatureIdentity(row.actorKey,row.tokenId))).size!==rows.length)throw Error('Choose a linked caster and distinct creatures with valid mapped positions. Another token for the same creature cannot be chosen twice.');
 if([casterToken,...targets].some(token=>token.visibility==='dm'))throw Error('Private linked targets need a private DM workflow.');
 if(targets.some(token=>token.type==='object'||token.sourceType==='object'||token.linkedObjectId))throw Error('Use the guided DM mode for objects or mixed targeting.');
 const capture={version:profile.version,profile:structuredClone(profile),primaryTokenId,sourceActorKey,origin,scale,targets:rows};assertDistances(capture);return capture;
}
export function validLinkedTargetCapture(request={}){
 const capture=request.linkedTargets;if(capture===undefined)return true;
 if(!plain(capture)||!keys(capture,['version','profile','primaryTokenId','sourceActorKey','origin','scale','targets'])||![1,2,3].includes(capture.version)||!validLinkedTargetsProfile(capture.profile)||capture.version!==capture.profile.version||!id(capture.primaryTokenId)||typeof capture.sourceActorKey!=='string'||!/^(characters|monsters):[^/]{1,180}$/.test(capture.sourceActorKey)||!position(capture.origin)||!plain(capture.scale)||!keys(capture.scale,['feetPerPercentX','feetPerPercentY'])||!validForcedMovementScale(capture.scale)||request.sourceCollection!=='tokens'||request.sourceActorKey&&request.sourceActorKey!==capture.sourceActorKey||!Number.isInteger(request.maxTargets)||request.maxTargets<1||request.maxTargets>24||!Array.isArray(request.targets)||!request.targets.length||request.targets.length>request.maxTargets||!Array.isArray(capture.targets)||capture.targets.length!==request.targets.length)return false;
 if(capture.targets.some(row=>!plain(row)||!keys(row,['tokenId','actorKey','origin'])||!id(row.tokenId)||!validActorKey(row.actorKey)||!position(row.origin)||!request.targets.some(target=>target.tokenId===row.tokenId&&target.collection==='tokens'))||new Set(capture.targets.map(row=>row.tokenId)).size!==capture.targets.length||new Set(capture.targets.map(row=>creatureIdentity(row.actorKey,row.tokenId))).size!==capture.targets.length||!capture.targets.some(row=>row.tokenId===capture.primaryTokenId))return false;
 if(!request.save||request.attack||request.units?.length||request.healing?.length||request.temporaryHp||['areaPlacement','areaBehavior','entity','forcedMovement','movementDamage','followUps','healingPool','temporaryHpPool'].some(key=>request[key]!==undefined))return false;
 try{assertDistances(capture);return true;}catch{return false;}
}
export function assertLinkedTargetPayment(request,spellId,profile,{maxTargets,slotLevel,visibility}={}){
 if(!request||request.kind==='guided')return;
 if(!profile&&request.linkedTargets===undefined)return;
 if(visibility==='dm'||request.spellId!==spellId||slotLevel!==undefined&&request.slotLevel!==slotLevel||!validLinkedTargetsProfile(profile)||!validLinkedTargetCapture(request)||!request.linkedTargets||canonical(profile)!==canonical(request.linkedTargets.profile)||request.maxTargets!==maxTargets||request.schemaVersion!==4||!Array.isArray(request.capabilities)||!request.capabilities.includes('linked-targets-v'+profile.version))throw Error('The linked-target rules or selected resource changed. Choose the spell targets again before spending.');
}
export function assertLinkedTargetReview(request,decision={}){
 if(request.linkedTargets&&decision.acknowledgeLinkedTargets!==true)throw Error(request.linkedTargets.profile.primaryRequiresSight===false?'Confirm the declared target range and geometry before resolving these targets.':'Confirm primary target visibility and the declared target geometry before resolving these targets.');
}
// Range belongs to the declaration. Fresh reads prevent a moved/relinked target
// from spending a resource against a stale preview. Later normal movement does
// not change an already paid cast's captured targeting geometry.
export async function prepareLinkedTargetCastingGuard(transaction,{db,doc,roomCode,before={},after={},actorKind='characters',sourceActorId='',sourceTokenId='',room={}}){
 const state=actor=>actorKind==='characters'?actor.combat:actor.spellcasting,previous=new Set((state(before)?.spellOutcomes||[]).map(row=>row.id));
 for(const request of state(after)?.spellOutcomes||[]){
  if(previous.has(request.id)||request.linkedTargets===undefined)continue;
  if(!validLinkedTargetCapture(request))throw Error('The linked-target declaration needs review before casting.');
  if(sourceActorId&&request.linkedTargets.sourceActorKey!==actorKind+':'+sourceActorId||sourceTokenId&&request.sourceTokenId!==sourceTokenId)throw Error('The linked-target declaration belongs to a different caster.');
  if(request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId)throw Error('The map changed. Select the linked spell targets again.');
  const entries=[{tokenId:request.sourceTokenId,actorKey:request.linkedTargets.sourceActorKey,origin:request.linkedTargets.origin,sceneId:request.sceneId,floorId:request.floorId,isSource:true},...request.linkedTargets.targets.map(row=>({...request.targets.find(target=>target.tokenId===row.tokenId),...row}))];
  for(const entry of entries){
   if(!id(entry.tokenId))throw Error('Choose a saved linked spell target.');
   const snapshot=await transaction.get(doc(db,'rooms',roomCode,'tokens',entry.tokenId));if(!snapshot.exists())throw Error('A linked spell token no longer exists.');
   const token={...snapshot.data(),id:entry.tokenId},current=point(token),linked=token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId||token.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'',declared=entry.characterId?'characters:'+entry.characterId:entry.monsterId?'monsters:'+entry.monsterId:'';
   if(!entry.isSource&&linked!==declared||token.visibility==='dm'||token.type==='object'||token.sourceType==='object'||token.linkedObjectId||actorKey(token)!==entry.actorKey||String(token.sceneId||'')!==String(entry.sceneId||'')||String(token.floorId||'')!==String(entry.floorId||'')||!current||['x','y','elevation'].some(key=>Math.abs(current[key]-entry.origin[key])>.000001))throw Error('A linked target or caster moved, changed elevation, map, floor or creature. Review the selection before casting.');
  }
 }
}
// Preview points are map coordinates already converted to feet. The persisted
// declaration separately captures percentages and an immutable map scale.
export function linkedTargetSelection({profile,primaryTokenId,ids=[],candidates=[],maxTargets}){
 const selected=[...new Set([primaryTokenId,...ids].filter(Boolean))],primary=candidates.find(row=>row.id===primaryTokenId),primaryValid=Boolean(primary&&Number.isFinite(primary.distanceFromCasterFeet)&&primary.distanceFromCasterFeet<=profile.primaryRangeFeet+.000001),origin=primary?.linkedPointFeet;
 const pairFits=(a,b)=>{const x=a?.linkedPointFeet,y=b?.linkedPointFeet;return x&&y&&['x','y','elevation'].every(key=>Number.isFinite(x[key])&&Number.isFinite(y[key]))&&Math.hypot(x.x-y.x,x.y-y.y,x.elevation-y.elevation)<=profile.secondaryRangeFeet+.000001;};
 const options=candidates.map(row=>{const point=row.linkedPointFeet,distance=origin&&point&&['x','y','elevation'].every(key=>Number.isFinite(origin[key])&&Number.isFinite(point[key]))?Math.hypot(point.x-origin.x,point.y-origin.y,point.elevation-origin.elevation):null;const duplicate=selected.some(id=>id!==row.id&&creatureIdentity(candidates.find(other=>other.id===id)?.linkedActorKey,id)===creatureIdentity(row.linkedActorKey,row.id));return {id:row.id,distanceFeet:distance,...(duplicate?{duplicate:true}:{}),primaryEligible:Number.isFinite(row.distanceFromCasterFeet)&&row.distanceFromCasterFeet<=profile.primaryRangeFeet+.000001,secondaryEligible:(!profile.allPairsWithinRange||selected.filter(id=>id!==row.id).every(id=>pairFits(row,candidates.find(other=>other.id===id))))&&row.id!==primaryTokenId&&distance!==null&&distance<=profile.secondaryRangeFeet+.000001&&(!profile.allTargetsWithinRange||Number.isFinite(row.distanceFromCasterFeet)&&row.distanceFromCasterFeet<=profile.primaryRangeFeet+.000001)};});
 let reason='';if(!primaryValid)reason='Choose one primary creature within '+profile.primaryRangeFeet+' feet.';else if(selected.length>maxTargets)reason='Choose no more than '+maxTargets+' creatures, including the primary.';else if(profile.allPairsWithinRange&&selected.some((id,i)=>selected.slice(i+1).some(other=>!pairFits(candidates.find(row=>row.id===id),candidates.find(row=>row.id===other)))))reason='Every chosen creature must be within '+profile.secondaryRangeFeet+' feet of every other chosen creature.';else if(selected.some(id=>id!==primaryTokenId&&!options.some(row=>row.id===id&&row.secondaryEligible)))reason='Each secondary creature must be within '+profile.secondaryRangeFeet+' feet of the primary.'+(profile.allTargetsWithinRange?' Every target must also be within '+profile.primaryRangeFeet+' feet of the caster.':'');else if(new Set(selected.map(id=>creatureIdentity(candidates.find(row=>row.id===id)?.linkedActorKey,id))).size!==selected.length)reason='Another token for the same creature cannot be chosen twice.';
 return {mode:'linked',max:maxTargets,ids:selected,primaryTokenId,primaryRangeFeet:profile.primaryRangeFeet,secondaryRangeFeet:profile.secondaryRangeFeet,...([2,3].includes(profile.version)?{allTargetsWithinRange:true,primaryRequiresSight:profile.primaryRequiresSight,...(profile.version===3?{allPairsWithinRange:true}:{})}:{}),valid:!reason,reason,options};
}
