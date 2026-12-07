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
const roomContext=room=>({initiative:room.initiativeState||{},spellTurns:room.spellTurns,worldTime:room.worldTime});

export function validSpellTerrainProfile(value){
 return only(value,['version','kind','duration','nextTurn'])&&value.version===1&&value.kind==='difficult-ground'&&value.duration===rule.duration&&value.nextTurn===true;
}
function validArea(area){
 return only(area,['shape','x','y','radiusX','radiusY','halfTokenX','halfTokenY','verticalBounds'])&&['ellipse','box'].includes(area.shape)&&['x','y','radiusX','radiusY','halfTokenX','halfTokenY'].every(key=>finite(area[key]))&&area.x>=-1000&&area.x<=1100&&area.y>=-1000&&area.y<=1100&&area.radiusX>0&&area.radiusX<=10000&&area.radiusY>0&&area.radiusY<=10000&&area.halfTokenX>=0&&area.halfTokenY>=0&&(!area.verticalBounds||only(area.verticalBounds,['minFeet','maxFeet','heightFeet'])&&finite(area.verticalBounds.minFeet)&&finite(area.verticalBounds.maxFeet)&&area.verticalBounds.minFeet<=area.verticalBounds.maxFeet&&(area.verticalBounds.heightFeet===undefined||finite(area.verticalBounds.heightFeet)&&Math.abs(area.verticalBounds.heightFeet-(area.verticalBounds.maxFeet-area.verticalBounds.minFeet))<.000001));
}
function validExpiry(expiry){
 return expiry===null||only(expiry,['key','tokenId','phase','threshold','combatSerial','revision'])&&actorKey(expiry.key)&&identifier(expiry.tokenId)&&expiry.phase==='ends'&&['threshold','combatSerial','revision'].every(key=>Number.isSafeInteger(expiry[key])&&expiry[key]>=0)&&expiry.threshold>0;
}
export function captureSpellTerrain(request,profile,area){
 if(!identifier(request.id)||request.id.length>172||!validSpellTerrainProfile(profile)||!validArea(area)||!actorKey(request.sourceActorKey)||request.sourceCollection!=='tokens'||!finite(request.castingContext?.worldTime))throw Error('Difficult terrain needs a saved public caster, area and campaign time.');
 const turnExpiry=prepareSpellTurnExpiry(request,rule,{});
 if(request.castingContext.initiative?.combatActive&&!turnExpiry)throw Error('Difficult terrain needs a tracked caster turn. Ask the DM to repair initiative before casting.');
 return {version:1,profile:copy(profile),area:copy(area),sourceActorKey:request.sourceActorKey,turnExpiry:turnExpiry||null,expiresAtWorldTime:request.castingContext.worldTime+6};
}
export function validSpellTerrainCapture(request){
 const value=request.terrain;if(value===undefined)return true;
 if(request.temporaryHp!==0||['conditions','modifiers','riders','removesConditions'].some(key=>request[key]!==undefined&&(!Array.isArray(request[key])||request[key].length))||request.chooseRemoval===true||!only(request.rules,['healingExcludedCreatureTypes','allowedCreatureTypes'])||Object.values(request.rules).some(row=>!Array.isArray(row)||row.length)||['followUps','conditionalDamage','damageChoices','targetTypeEffects','stabilization','damagePool'].some(key=>request[key]!==undefined))return false;
 if(!identifier(request.id)||request.id.length>172||!only(value,['version','profile','area','sourceActorKey','turnExpiry','expiresAtWorldTime'])||value.version!==1||!validSpellTerrainProfile(value.profile)||!validArea(value.area)||!actorKey(value.sourceActorKey)||request.sourceActorKey!==value.sourceActorKey||request.sourceCollection!=='tokens'||!validExpiry(value.turnExpiry)||!finite(value.expiresAtWorldTime)||value.expiresAtWorldTime!==request.castingContext?.worldTime+6||!request.save||request.attack||request.concentration||request.units?.length||request.healing?.length||['areaPlacement','areaBehavior','entity','linkedTargets','forcedMovement','movementDamage','healingPool','temporaryHpPool'].some(key=>request[key]!==undefined))return false;
 const expected=prepareSpellTurnExpiry(request,rule,{});
 return (!request.castingContext?.initiative?.combatActive||Boolean(expected))&&equal(value.turnExpiry,expected||null);
}
export function assertSpellTerrainPayment(request,spellId,profile,{slotLevel,visibility}={}){
 if(!request||request.kind==='guided')return;
 if(!profile&&request.terrain===undefined)return;
 if(visibility==='dm'||request.spellId!==spellId||request.slotLevel!==slotLevel||!validSpellTerrainProfile(profile)||!request.terrain||!equal(request.terrain.profile,profile)||!validSpellTerrainCapture(request)||request.schemaVersion!==4||!request.capabilities?.includes('ground-terrain-v1'))throw Error('The difficult-terrain rules or selected resource changed. Preview the spell again before spending.');
}
export function prepareSpellTerrainCastingGuard(before,after,{actorKind='characters',sourceActorId,token,room}){
 const field=actorKind==='characters'?'combat':'spellcasting',prior=new Set((before[field]?.spellOutcomes||[]).map(row=>row.id)),rows=after[field]?.spellOutcomes||[];
 for(let index=0;index<rows.length;index++){const request=rows[index];if(prior.has(request.id)||!request.terrain)continue;if(!finite(room.worldTime))throw Error('Confirm the campaign time before casting terrain.');const source=actorKind+':'+sourceActorId;if(!validSpellTerrainCapture(request)||request.sourceActorKey!==source||request.sourceTokenId!==token.id||request.sceneId!==String(token.sceneId||'')||request.floorId!==String(token.floorId||'')||request.mapId&&request.mapId!==String(room.currentMap?.id||room.currentMapId||''))throw Error('The terrain caster, map or floor changed. Preview the cast again before spending.');const anchored=captureSpellTurnAnchor(request,room,source);rows[index]={...anchored,terrain:captureSpellTerrain(anchored,request.terrain.profile,request.terrain.area)};}
}
export function terrainExpirationReason(zone,context){
 if(zone.turnExpiry)return spellTurnExpiryReason(zone.turnExpiry,context,{expiresAtWorldTime:zone.expiresAtWorldTime});
 return Number(context.worldTime)>=zone.expiresAtWorldTime?'world-time-expired':'';
}
export function validSpellTerrainZone(zone){
 return only(zone,['version','id','castId','spellId','spellName','status','sourceTokenId','sourceActorKey','mapId','sceneId','floorId','profile','area','groundElevation','turnExpiry','expiresAtWorldTime','createdByUid','createdAtMillis'])&&zone.version===1&&identifier(zone.id)&&identifier(zone.castId)&&identifier(zone.spellId)&&typeof zone.spellName==='string'&&zone.spellName.length<=300&&zone.status==='active'&&identifier(zone.sourceTokenId)&&actorKey(zone.sourceActorKey)&&['mapId','sceneId','floorId'].every(key=>typeof zone[key]==='string'&&zone[key].length<=180)&&validSpellTerrainProfile(zone.profile)&&validArea(zone.area)&&finite(zone.groundElevation)&&Math.abs(zone.groundElevation)<=10000&&validExpiry(zone.turnExpiry)&&finite(zone.expiresAtWorldTime)&&identifier(zone.createdByUid)&&finite(zone.createdAtMillis);
}
export function prepareSpellTerrain(request,decision,room,userUid){
 if(!request.terrain)return null;
 if(!validSpellTerrainCapture(request))throw Error('This saved difficult-terrain declaration needs DM review.');
 if(!finite(room.worldTime)||room.worldTime<request.castingContext.worldTime)throw Error('Confirm the room campaign time before resolving this terrain.');
 if(decision?.terrainReviewed!==true)throw Error('Confirm the mapped ground area and elevation before applying damage and difficult terrain.');
 const elevation=decision.terrainElevation;
 if(!finite(elevation)||Math.abs(elevation)>10000)throw Error('Enter the confirmed ground elevation in feet.');
 const zone={version:1,id:'terrain-'+request.id,castId:request.id,spellId:request.spellId,spellName:request.spellName,status:'active',sourceTokenId:request.sourceTokenId,sourceActorKey:request.sourceActorKey,mapId:request.mapId||'',sceneId:request.sceneId||'',floorId:request.floorId||'',profile:copy(request.terrain.profile),area:copy(request.terrain.area),groundElevation:elevation,turnExpiry:copy(request.terrain.turnExpiry),expiresAtWorldTime:request.terrain.expiresAtWorldTime,createdByUid:userUid,createdAtMillis:Date.now()};
 if(!validSpellTerrainZone(zone))throw Error('The difficult-terrain area needs DM review.');
 return terrainExpirationReason(zone,roomContext(room))?null:zone;
}
export function activeSpellTerrains(room={}){
 const zones=room.spellTerrains??[];if(!Array.isArray(zones)||zones.length>64)throw Error('The room has too many or invalid spell-terrain records. Ask the DM to review them.');
 if(zones.length&&!finite(room.worldTime))throw Error('The spell terrain needs a known campaign time. Ask the DM to review it.');
 return zones.filter(zone=>{if(!validSpellTerrainZone(zone))throw Error('A saved spell-terrain area needs DM review before movement.');return !terrainExpirationReason(zone,roomContext(room));});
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
