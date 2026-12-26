import {validTerrainConcentration,terrainConcentrationStatus,readTerrainConcentrations} from './terrainConcentration.js';
import {prepareSpellTurnExpiry,spellTurnExpiryReason,captureSpellTurnAnchor} from '../combat/spellTurnClock.js';
import {deriveMovementDistance,normalizeMovementMeasurement} from '../combat/movementSystem.js';

const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const only=(value,keys)=>plain(value)&&Object.keys(value).every(key=>keys.includes(key));
const identifier=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const finite=value=>typeof value==='number'&&Number.isFinite(value);
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const equal=(a,b)=>canonical(a)===canonical(b);
const copy=structuredClone;
const rule={duration:'until-end-source-turn',nextTurn:true};
const validGroundSave=value=>only(value,['ability','dc','success'])&&value.ability==='dex'&&Number.isInteger(value.dc)&&value.dc>=1&&value.dc<=100&&value.success==='none';
const validGroundConditions=value=>equal(value,[{id:'prone',when:'failed-save',duration:'until-removed'}]);
const roomContext=room=>({initiative:room.initiativeState||{},spellTurns:room.spellTurns,worldTime:room.worldTime,terrainConcentrationByActor:room.terrainConcentrationByActor||{}});

export function validSpellTerrainProfile(value){
 if(value?.version===3)return only(value,['version','kind','duration','saves'])&&value.kind==='difficult-ground'&&value.duration==='spell-duration'&&value.saves==='first-entry-or-end';
 return value?.version===2?only(value,['version','kind','duration'])&&value.kind==='difficult-ground'&&value.duration==='spell-duration':only(value,['version','kind','duration','nextTurn'])&&value.version===1&&value.kind==='difficult-ground'&&value.duration===rule.duration&&value.nextTurn===true;
}
function validArea(area){
 return only(area,['shape','x','y','radiusX','radiusY','halfTokenX','halfTokenY','verticalBounds'])&&['ellipse','box'].includes(area.shape)&&['x','y','radiusX','radiusY','halfTokenX','halfTokenY'].every(key=>finite(area[key]))&&area.x>=-1000&&area.x<=1100&&area.y>=-1000&&area.y<=1100&&area.radiusX>0&&area.radiusX<=10000&&area.radiusY>0&&area.radiusY<=10000&&area.halfTokenX>=0&&area.halfTokenY>=0&&(!area.verticalBounds||only(area.verticalBounds,['minFeet','maxFeet','heightFeet'])&&finite(area.verticalBounds.minFeet)&&finite(area.verticalBounds.maxFeet)&&area.verticalBounds.minFeet<=area.verticalBounds.maxFeet&&(area.verticalBounds.heightFeet===undefined||finite(area.verticalBounds.heightFeet)&&Math.abs(area.verticalBounds.heightFeet-(area.verticalBounds.maxFeet-area.verticalBounds.minFeet))<.000001));
}
function validExpiry(expiry){
 return expiry===null||only(expiry,['key','tokenId','phase','threshold','combatSerial','revision'])&&actorKey(expiry.key)&&identifier(expiry.tokenId)&&expiry.phase==='ends'&&['threshold','combatSerial','revision'].every(key=>Number.isSafeInteger(expiry[key])&&expiry[key]>=0)&&expiry.threshold>0;
}

export function captureSpellTerrain(request,profile,area,{duration=null,groundElevationHint=0}={}){
 if(!identifier(request.id)||request.id.length>172||!validSpellTerrainProfile(profile)||!validArea(area)||!actorKey(request.sourceActorKey)||request.sourceCollection!=='tokens'||!finite(request.castingContext?.worldTime))throw Error('Difficult terrain needs a saved public caster, area and campaign time.');
 if([2,3].includes(profile.version)){if(duration?.kind!=='timed'||!Number.isSafeInteger(duration.seconds)||duration.seconds<1||duration.seconds>86400||typeof duration.concentration!=='boolean'||request.concentration!==duration.concentration)throw Error('Persistent ground needs a supported timed spell duration and concentration rule.');return {version:profile.version,...(profile.version===3?{save:copy(request.save),groundElevationHint}:{}),profile:copy(profile),area:copy(area),sourceActorKey:request.sourceActorKey,turnExpiry:null,durationSeconds:duration.seconds,concentration:duration.concentration,conditions:copy(request.conditions),expiresAtWorldTime:request.castingContext.worldTime+duration.seconds};}
 const turnExpiry=prepareSpellTurnExpiry(request,rule,{});if(request.castingContext.initiative?.combatActive&&!turnExpiry)throw Error('Difficult terrain needs a tracked caster turn. Ask the DM to repair initiative before casting.');return {version:1,profile:copy(profile),area:copy(area),sourceActorKey:request.sourceActorKey,turnExpiry:turnExpiry||null,expiresAtWorldTime:request.castingContext.worldTime+6};
}

export function validSpellTerrainCapture(request){
 const value=request.terrain;if(value===undefined)return true;const timed=[2,3].includes(value?.version);
 if(request.temporaryHp!==0||['modifiers','riders','removesConditions'].some(key=>request[key]!==undefined&&(!Array.isArray(request[key])||request[key].length))||request.chooseRemoval===true||!only(request.rules,['healingExcludedCreatureTypes','allowedCreatureTypes'])||Object.values(request.rules).some(row=>!Array.isArray(row)||row.length)||['followUps','conditionalDamage','damageChoices','targetTypeEffects','stabilization','damagePool'].some(key=>request[key]!==undefined))return false;
 if(!identifier(request.id)||request.id.length>172||!only(value,timed?['version','profile','area','sourceActorKey','turnExpiry','expiresAtWorldTime','durationSeconds','concentration','conditions',...(value.version===3?['save','groundElevationHint']:[])]:['version','profile','area','sourceActorKey','turnExpiry','expiresAtWorldTime'])||!([1,2,3].includes(value.version))||!validSpellTerrainProfile(value.profile)||value.profile.version!==value.version||!validArea(value.area)||!actorKey(value.sourceActorKey)||request.sourceActorKey!==value.sourceActorKey||request.sourceCollection!=='tokens'||!validExpiry(value.turnExpiry)||!finite(value.expiresAtWorldTime)||!request.save||request.attack||request.units?.length||request.healing?.length||['areaPlacement','areaBehavior','entity','linkedTargets','forcedMovement','movementDamage','healingPool','temporaryHpPool'].some(key=>request[key]!==undefined))return false;
 if(timed)return (value.version!==3||finite(value.groundElevationHint)&&Math.abs(value.groundElevationHint)<=10000&&validGroundSave(value.save)&&equal(value.save,request.save)&&validGroundConditions(value.conditions)&&value.concentration===false)&&value.turnExpiry===null&&Number.isSafeInteger(value.durationSeconds)&&value.durationSeconds>=1&&value.durationSeconds<=86400&&typeof value.concentration==='boolean'&&request.concentration===value.concentration&&value.expiresAtWorldTime===request.castingContext?.worldTime+value.durationSeconds&&Array.isArray(value.conditions)&&value.conditions.length>0&&value.conditions.length<=8&&value.conditions.every(row=>plain(row)&&identifier(row.id)&&row.when==='failed-save')&&equal(value.conditions,request.conditions)&&Array.isArray(request.damage)&&request.damage.length===0;
 if(request.concentration||request.conditions!==undefined&&(!Array.isArray(request.conditions)||request.conditions.length)||value.expiresAtWorldTime!==request.castingContext?.worldTime+6)return false;const expected=prepareSpellTurnExpiry(request,rule,{});return (!request.castingContext?.initiative?.combatActive||Boolean(expected))&&equal(value.turnExpiry,expected||null);
}

export function assertSpellTerrainPayment(request,spellId,profile,{slotLevel,visibility,duration=null,conditions=[]}={}){
 if(!request||request.kind==='guided')return;if(!profile&&request.terrain===undefined)return;const timed=[2,3].includes(profile?.version);
 if(visibility==='dm'||request.spellId!==spellId||request.slotLevel!==slotLevel||!validSpellTerrainProfile(profile)||!request.terrain||!equal(request.terrain.profile,profile)||!validSpellTerrainCapture(request)||request.schemaVersion!==4||!request.capabilities?.includes('ground-terrain-v'+profile.version)||timed&&(duration?.kind!=='timed'||duration.seconds!==request.terrain.durationSeconds||duration.concentration!==request.terrain.concentration||!equal(conditions,request.terrain.conditions)))throw Error('The difficult-terrain rules or selected resource changed. Preview the spell again before spending.');
}

export function prepareSpellTerrainCastingGuard(before,after,{actorKind='characters',sourceActorId,token,room}){
 const field=actorKind==='characters'?'combat':'spellcasting',prior=new Set((before[field]?.spellOutcomes||[]).map(row=>row.id)),rows=after[field]?.spellOutcomes||[];
 for(let index=0;index<rows.length;index++){const request=rows[index];if(prior.has(request.id)||!request.terrain)continue;if(!finite(room.worldTime))throw Error('Confirm the campaign time before casting terrain.');const source=actorKind+':'+sourceActorId;if(!validSpellTerrainCapture(request)||request.sourceActorKey!==source||request.sourceTokenId!==token.id||request.sceneId!==String(token.sceneId||'')||request.floorId!==String(token.floorId||'')||request.mapId&&request.mapId!==String(room.currentMap?.id||room.currentMapId||''))throw Error('The terrain caster, map or floor changed. Preview the cast again before spending.');const captured=captureSpellTurnAnchor(request,room,source),anchored={...captured,castingContext:{...captured.castingContext,worldTime:room.worldTime}};rows[index]={...anchored,terrain:captureSpellTerrain(anchored,request.terrain.profile,request.terrain.area,{groundElevationHint:request.terrain.groundElevationHint??0,duration:[2,3].includes(request.terrain.version)?{kind:'timed',seconds:request.terrain.durationSeconds,concentration:request.terrain.concentration}:null})};}
}
export function terrainExpirationReason(zone,context){
 if(zone.turnExpiry)return spellTurnExpiryReason(zone.turnExpiry,context,{expiresAtWorldTime:zone.expiresAtWorldTime});
 if(Number(context.worldTime)>=zone.expiresAtWorldTime)return 'world-time-expired';
 if([2,3].includes(zone.version)&&zone.concentration){const status=terrainConcentrationStatus(zone.concentration,context.terrainConcentrationByActor||{});if(status==='unknown')throw Error('The terrain caster concentration is still being checked. Try again when it is confirmed.');if(status==='ended')return 'concentration-ended';}
 return '';
}

export function validSpellTerrainZone(zone){
 const timed=[2,3].includes(zone?.version),keys=['version','id','castId','spellId','spellName','status','sourceTokenId','sourceActorKey','mapId','sceneId','floorId','profile','area','groundElevation','turnExpiry','expiresAtWorldTime','createdByUid','createdAtMillis',...(timed?['durationSeconds','concentration']:[]),...(zone?.version===3?['save','slotLevel']:[])];
 if(!only(zone,keys)||!([1,2,3].includes(zone.version))||!identifier(zone.id)||!identifier(zone.castId)||!identifier(zone.spellId)||typeof zone.spellName!=='string'||zone.spellName.length>300||zone.status!=='active'||!identifier(zone.sourceTokenId)||!actorKey(zone.sourceActorKey)||!['mapId','sceneId','floorId'].every(key=>typeof zone[key]==='string'&&zone[key].length<=180)||!validSpellTerrainProfile(zone.profile)||zone.profile.version!==zone.version||!validArea(zone.area)||!finite(zone.groundElevation)||Math.abs(zone.groundElevation)>10000||!validExpiry(zone.turnExpiry)||!finite(zone.expiresAtWorldTime)||!identifier(zone.createdByUid)||!finite(zone.createdAtMillis))return false;
 return (!timed||zone.turnExpiry===null&&Number.isSafeInteger(zone.durationSeconds)&&zone.durationSeconds>=1&&zone.durationSeconds<=86400&&(zone.concentration===null||validTerrainConcentration(zone.concentration)&&zone.concentration.actorKey===zone.sourceActorKey&&zone.concentration.spellId===zone.spellId))&&(zone.version!==3||validGroundSave(zone.save)&&Number.isInteger(zone.slotLevel)&&zone.slotLevel>=1&&zone.slotLevel<=9&&zone.concentration===null);
}

export function prepareSpellTerrain(request,decision,room,userUid){
 if(!request.terrain)return null;
 if(!validSpellTerrainCapture(request))throw Error('This saved difficult-terrain declaration needs DM review.');
 if(!finite(room.worldTime)||room.worldTime<request.castingContext.worldTime)throw Error('Confirm the room campaign time before resolving this terrain.');
 if(decision?.terrainReviewed!==true)throw Error('Confirm the mapped ground area and elevation before applying damage and difficult terrain.');
 const elevation=decision.terrainElevation;
 if(!finite(elevation)||Math.abs(elevation)>10000)throw Error('Enter the confirmed ground elevation in feet.');
 const zone={version:request.terrain.version,id:'terrain-'+request.id,castId:request.id,spellId:request.spellId,spellName:request.spellName,status:'active',sourceTokenId:request.sourceTokenId,sourceActorKey:request.sourceActorKey,mapId:request.mapId||'',sceneId:request.sceneId||'',floorId:request.floorId||'',profile:copy(request.terrain.profile),area:copy(request.terrain.area),groundElevation:elevation,turnExpiry:copy(request.terrain.turnExpiry),expiresAtWorldTime:request.terrain.expiresAtWorldTime,createdByUid:userUid,createdAtMillis:Date.now(),...(request.terrain.version===3?{save:copy(request.terrain.save),slotLevel:request.slotLevel}:{}),...([2,3].includes(request.terrain.version)?{durationSeconds:request.terrain.durationSeconds,concentration:request.terrain.concentration?{actorKey:request.sourceActorKey,spellId:request.spellId,startedAtMillis:request.concentrationStartedAtMillis}:null}:{})};
 if(!validSpellTerrainZone(zone))throw Error('The difficult-terrain area needs DM review.');
 return terrainExpirationReason(zone,roomContext(room))?null:zone;
}
export function activeSpellTerrains(room={}){
 const zones=room.spellTerrains??[];if(!Array.isArray(zones)||zones.length>64)throw Error('The room has too many or invalid spell-terrain records. Ask the DM to review them.');
 if(zones.length&&!finite(room.worldTime))throw Error('The spell terrain needs a known campaign time. Ask the DM to review it.');
 return zones.filter(zone=>{if(!validSpellTerrainZone(zone))throw Error('A saved spell-terrain area needs DM review before movement.');return !terrainExpirationReason(zone,roomContext(room));});
}

export async function readSpellTerrainContext(transaction,{db,doc,roomCode,room}){
 const zones=room.spellTerrains??[];if(!Array.isArray(zones)||zones.length>64||zones.some(zone=>!validSpellTerrainZone(zone)))throw Error('The saved spell terrain needs DM review.');
 const current=zones.filter(zone=>Number(room.worldTime)<zone.expiresAtWorldTime);return {...room,terrainConcentrationByActor:await readTerrainConcentrations(transaction,{db,doc,roomCode,zones:current})};
}

// Analytic clipping preserves exact entry/exit points. Merge overlapping
// intervals so several difficult-terrain areas still cost only one extra foot.
export function terrainPathInterval(area,start,end){
 if(!validArea(area))throw Error('Invalid difficult-terrain geometry.');
 const x=(start.x-area.x)/area.radiusX,y=(start.y-area.y)/area.radiusY,dx=(end.x-start.x)/area.radiusX,dy=(end.y-start.y)/area.radiusY;
 if(area.shape==='box'){
  let low=0,high=1;for(const [origin,delta]of [[x,dx],[y,dy]]){if(Math.abs(delta)<1e-12){if(Math.abs(origin)>1)return null;continue;}let a=(-1-origin)/delta,b=(1-origin)/delta;if(a>b)[a,b]=[b,a];low=Math.max(low,a);high=Math.min(high,b);if(high<=low)return null;}return [low,high];
 }
 const a=dx*dx+dy*dy,b=2*(x*dx+y*dy),c=x*x+y*y-1;
 if(a<1e-12)return c<=0?[0,1]:null;
 const discriminant=b*b-4*a*c;if(discriminant<=0)return null;
 const root=Math.sqrt(discriminant),low=Math.max(0,(-b-root)/(2*a)),high=Math.min(1,(-b+root)/(2*a));return high>low?[low,high]:null;
}
export function mergeTerrainIntervals(intervals){
 const ordered=intervals.filter(Boolean).sort((a,b)=>a[0]-b[0]),merged=[];
 for(const interval of ordered){const last=merged.at(-1);if(last&&interval[0]<=last[1]+1e-9)last[1]=Math.max(last[1],interval[1]);else merged.push([...interval]);}return merged;
}
export function getTerrainMovementRules({room={},token={},command={},mode='walk',baseRules={costMultiplier:1,costReason:''}}={}){
 const zones=activeSpellTerrains(room).filter(zone=>zone.mapId===String(room.currentMap?.id||room.currentMapId||'')&&zone.sceneId===String(token.sceneId||'')&&zone.floorId===String(token.floorId||''));
 if(!zones.length||mode==='fly')return baseRules;
 const start=command.startPosition,end=command.endPosition;
 if(!start||!end||!['x','y'].every(key=>finite(start[key])&&finite(end[key])&&start[key]>=0&&start[key]<=100&&end[key]>=0&&end[key]<=100)||!normalizeMovementMeasurement(command.measurement))throw Error('Spell terrain needs a fresh mapped movement path and scale. Preview the move again.');
 const elevation=Number(token.elevation??token.elevationFeet??0),startElevation=Number(start.elevation??start.elevationFeet??0),endElevation=Number(end.elevation??end.elevationFeet??0);
 if(![elevation,startElevation,endElevation].every(Number.isFinite)||Math.abs(elevation-startElevation)>.001)throw Error('The mover elevation changed. Preview the move again.');
 const intervals=[];for(const zone of zones){const interval=terrainPathInterval(zone.area,start,end);if(!interval)continue;if(Math.abs(startElevation-endElevation)>.001&&Math.min(startElevation,endElevation)<=zone.groundElevation+.1&&Math.max(startElevation,endElevation)>=zone.groundElevation-.1)throw Error('The path changes elevation at spell-covered ground. Resolve its surface with the DM.');if(Math.abs(elevation-zone.groundElevation)>.1)continue;if(mode!=='walk')throw Error('The path crosses spell-covered ground using '+mode+'. Resolve that surface with the DM.');intervals.push(interval);}
 const fraction=mergeTerrainIntervals(intervals).reduce((sum,[a,b])=>sum+b-a,0);if(fraction<=1e-9)return baseRules;
 const distance=deriveMovementDistance(command),extra=Math.round(distance*fraction*10)/10;
 return {...baseRules,costMultiplier:baseRules.costMultiplier+fraction,costReason:[baseRules.costReason,'Difficult ground adds '+extra+' ft for the covered part of this path; overlapping areas do not stack.'].filter(Boolean).join(' ')};
}
