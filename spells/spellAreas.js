import {rollSpellDice} from './spellDice.js';
import {getSpellBehaviorSpec} from './spellBehaviorPresets.js';
export function getSpellAreaProfile(value={}) {return value.areaBehavior || getSpellBehaviorSpec({id:value.spellId||value.id}).params?.area || null;}

export function captureSpellArea(geometry, metrics) {
  if (!geometry || !metrics || !['sphere', 'cylinder','cube'].includes(geometry.shape)) return null;
  const { width, height } = metrics;
  if (!(width > 0 && height > 0 && geometry.sizePixels > 0)) return null;
  const halfSize=geometry.shape==='cube'?geometry.sizePixels/2:geometry.sizePixels;
  const area = {
    shape:geometry.shape==='cube'?'box':'ellipse',
    x: geometry.anchor.x / width * 100, y: geometry.anchor.y / height * 100,
    radiusX: halfSize / width * 100, radiusY: halfSize / height * 100,
    halfTokenX: metrics.tokenPixels / width * 50, halfTokenY: metrics.tokenPixels / height * 50,
    verticalBounds: geometry.verticalBounds || null
  };
  return isValidSpellArea(area) ? area : null;
}

// Secondary environmental decisions need the actual placed cone or rotated
// self cube, without granting those shapes recurring-area automation support.
export function captureSpellFollowUpArea(geometry,metrics){
  if(geometry?.shape!=='cone'&&!(geometry?.shape==='cube'&&geometry.directionalCube===true)){
    const area=captureSpellArea(geometry,metrics);
    return area?{...area,verticalBounds:area.verticalBounds?{minFeet:area.verticalBounds.minFeet,maxFeet:area.verticalBounds.maxFeet}:null}:null;
  }
  if(!(Number.isFinite(metrics?.width)&&metrics.width>0&&Number.isFinite(metrics?.height)&&metrics.height>0&&Number.isFinite(metrics.tokenPixels)&&metrics.tokenPixels>=0&&Number.isFinite(geometry.anchor?.x)&&Number.isFinite(geometry.anchor?.y)&&geometry.sizePixels>0&&geometry.sizeFeet>0&&geometry.sizeFeet<=1000&&Number.isFinite(geometry.directionRadians)&&Math.abs(geometry.directionRadians)<=Math.PI&&Number.isFinite(geometry.angleDegrees)))return null;
  if(geometry.shape==='cone'&&!(geometry.angleDegrees>0&&geometry.angleDegrees<=360)||geometry.shape==='cube'&&geometry.angleDegrees!==0)return null;
  const half=geometry.shape==='cube'?geometry.sizePixels/2:geometry.sizePixels;
  const area={shape:geometry.shape==='cone'?'cone':'oriented-box',x:geometry.anchor.x/metrics.width*100,y:geometry.anchor.y/metrics.height*100,radiusX:half/metrics.width*100,radiusY:half/metrics.height*100,halfTokenX:metrics.tokenPixels/metrics.width*50,halfTokenY:metrics.tokenPixels/metrics.height*50,verticalBounds:geometry.verticalBounds?{minFeet:geometry.verticalBounds.minFeet,maxFeet:geometry.verticalBounds.maxFeet}:null,directionRadians:geometry.directionRadians,angleDegrees:geometry.angleDegrees,lengthFeet:geometry.sizeFeet};
  return area;
}

export function isValidSpellArea(area) {
  return Boolean(area && (!area.shape||['ellipse','box'].includes(area.shape)) && ['x','y','radiusX','radiusY','halfTokenX','halfTokenY'].every(k=>Number.isFinite(area[k]))
    && area.x>=-1000 && area.x<=1100 && area.y>=-1000 && area.y<=1100
    && area.radiusX>0 && area.radiusY>0 && area.halfTokenX>=0 && area.halfTokenY>=0
    && (!area.verticalBounds || Number.isFinite(area.verticalBounds.minFeet)&&Number.isFinite(area.verticalBounds.maxFeet)&&area.verticalBounds.minFeet<=area.verticalBounds.maxFeet));
}

export function spellAreaTargetEligible(zone,token){
 const linked=token.linkedCharacterId||token.linkedMonsterId||token.linkedMonster?.id;
 return token.visibility!=='dm'&&String(token.sceneId||'')===zone.sceneId&&String(token.floorId||'')===zone.floorId&&!(getSpellAreaProfile(zone)?.creatureOnly&&!linked&&(token.type==='object'||token.sourceType==='object'))&&!zone.excludedTargets?.includes(token.id)&&!zone.excludedTargets?.includes(token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId?'monsters:'+token.linkedMonsterId:'');
}
export function tokenInsideSpellArea(zone, token) {
  if(!spellAreaTargetEligible(zone,token))return false;
  if(zone.excludedTargets?.includes(token.id)||zone.excludedTargets?.includes(token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId?'monsters:'+token.linkedMonsterId:''))return false;
  const area = zone.area;
  if (!isValidSpellArea(area) || token.visibility === 'dm' || String(token.sceneId || '') !== zone.sceneId || String(token.floorId || '') !== zone.floorId) return false;
  if (![token.x, token.y].every(v => v !== null && v !== '' && Number.isFinite(Number(v)))) return false;
  const elevation = Number(token.elevation || 0);
  if (area.verticalBounds && (elevation < area.verticalBounds.minFeet || elevation > area.verticalBounds.maxFeet)) return false;
  const multiplier = { tiny: .5, small: 1, medium: 1, large: 2, huge: 3, gargantuan: 4 }[String(token.sizeCategory || token.creatureSize || 'medium').toLowerCase()] || 1;
  const dx = Math.max(0, Math.abs(Number(token.x) - area.x) - area.halfTokenX * multiplier) / area.radiusX;
  const dy = Math.max(0, Math.abs(Number(token.y) - area.y) - area.halfTokenY * multiplier) / area.radiusY;
  return area.shape==='box'?dx<=1+1e-6&&dy<=1+1e-6:dx * dx + dy * dy <= 1 + 1e-6;
}

export function spellAreaActive(zone, state, context) {
  return Boolean(zone?.status === 'active' && getSpellAreaProfile(zone)
    && isValidSpellArea(zone.area) && state.concentration?.spellId === zone.spellId
    && state.concentration?.startedAtMillis === zone.concentrationStartedAtMillis
    && Number(context.worldTime || 0) < zone.expiresAtWorldTime
    && (!context.initiative?.combatActive || zone.usesWorldClock || !zone.expiresAtTurnCounter || context.initiative.turnCounter < zone.expiresAtTurnCounter));
}

export function spellAreaTrigger(zone, phase) {
  const profile = getSpellAreaProfile(zone);
  if (!profile?.triggers?.[phase]) return null;
  const trigger=profile.triggers?.[phase];if(!trigger)return null;
  const levels=Object.keys(trigger.diceByCharacterLevel||{}).map(Number).filter(level=>level<=Number(zone.characterLevel||1)).sort((a,b)=>b-a);
  const base=levels.length?trigger.diceByCharacterLevel[levels[0]]:trigger.baseDice;
  const dice=base+Math.max(0,(Number(zone.slotLevel)||trigger.baseLevel||0)-(trigger.baseLevel||0))*(trigger.dicePerSlot||0);
  return {radiusExtraFeet:trigger.radiusExtraFeet||0,formula:dice+'d'+trigger.die,damageType:zone.damageType||trigger.damageType,
    save:trigger.saveAbility?{ability:trigger.saveAbility,dc:zone.saveDc,success:trigger.saveSuccess||'none'}:null};
}

export function spellAreaEventKey(zone, token, phase, turnCounter) {
  // Moonbeam's entry and start triggers share a per-turn receipt, including aliases.
  const actor = token.linkedCharacterId ? 'c-' + token.linkedCharacterId : (token.linkedMonsterId || token.linkedMonster?.id) ? 'm-' + (token.linkedMonsterId || token.linkedMonster.id) : token.id;
  return [zone.combatEpoch||0, turnCounter, getSpellAreaProfile(zone)?.receiptGroup === 'turn' ? 'turn' : phase, actor].join(':');
}

export function followSpellArea(zone,source){if(!source||!getSpellAreaProfile(zone)?.followSource)return zone;const x=Number(source.x),y=Number(source.y);if(!Number.isFinite(x)||!Number.isFinite(y))return zone;const delta=Number(source.elevation||0)-Number(zone.sourceElevation||0),vertical=zone.area.verticalBounds;return {...zone,area:{...zone.area,x,y,verticalBounds:vertical?{minFeet:vertical.minFeet+delta,maxFeet:vertical.maxFeet+delta}:null},sourceElevation:Number(source.elevation||0)};}
export function spellAuraEffects(zones,token){if(!token)return [];return zones.filter(zone=>getSpellAreaProfile(zone)?.speedMultiplier&&tokenInsideSpellArea(zone,token)).map(zone=>({id:'aura-'+zone.id,name:zone.spellName,type:'buff',spell:{id:zone.spellId},createdAtMillis:zone.createdAtMillis,modifiers:[{kind:'speed',mode:'multiply',value:getSpellAreaProfile(zone).speedMultiplier}]}));}

// A committed token move can cross a stationary area even if it ends outside.
// Minimize the convex ellipse/footprint distance over the observed segment.
export function observedSpellAreaEntry(zone,from,to){
 if(!from||!to||!spellAreaTargetEligible(zone,to)||from.visibility==='dm'||to.visibility==='dm'||String(from.sceneId||'')!==zone.sceneId||String(to.sceneId||'')!==zone.sceneId||String(from.floorId||'')!==zone.floorId||String(to.floorId||'')!==zone.floorId||![from.x,from.y,to.x,to.y].every(v=>v!==null&&v!==''&&Number.isFinite(Number(v)))||Math.hypot(to.x-from.x,to.y-from.y)<.000001||tokenInsideSpellArea(zone,from))return false;
 if(tokenInsideSpellArea(zone,to))return true;
 const a=zone.area;if(!isValidSpellArea(a)||zone.excludedTargets?.includes(to.id)||zone.excludedTargets?.includes(to.linkedCharacterId?'characters:'+to.linkedCharacterId:to.linkedMonsterId?'monsters:'+to.linkedMonsterId:''))return false;
 let low=0,high=1;const startZ=Number(from.elevation||0),dz=Number(to.elevation||0)-startZ;if(a.verticalBounds){if(!dz&&(startZ<a.verticalBounds.minFeet||startZ>a.verticalBounds.maxFeet))return false;if(dz){const ts=[(a.verticalBounds.minFeet-startZ)/dz,(a.verticalBounds.maxFeet-startZ)/dz].sort((x,y)=>x-y);low=Math.max(low,ts[0]);high=Math.min(high,ts[1]);if(low>high)return false;}}
 const scale={tiny:.5,small:1,medium:1,large:2,huge:3,gargantuan:4}[String(to.sizeCategory||to.creatureSize||'medium').toLowerCase()]||1;
 const distance=t=>{const dx=Math.max(0,Math.abs(Number(from.x)+(to.x-from.x)*t-a.x)-a.halfTokenX*scale)/a.radiusX,dy=Math.max(0,Math.abs(Number(from.y)+(to.y-from.y)*t-a.y)-a.halfTokenY*scale)/a.radiusY;return a.shape==='box'?Math.max(dx,dy):dx*dx+dy*dy;};for(let i=0;i<50;i++){const l=low+(high-low)/3,r=high-(high-low)/3;if(distance(l)<distance(r))high=r;else low=l;}return distance((low+high)/2)<=1+1e-6;
}

export function spellAreaTriggerZone(zone,phase){const extra=spellAreaTrigger(zone,phase)?.radiusExtraFeet||0;if(!extra)return zone;const scale=1+extra/(zone.radiusFeet||5),a=zone.area;return {...zone,area:{...a,radiusX:a.radiusX*scale,radiusY:a.radiusY*scale,verticalBounds:a.verticalBounds?{minFeet:a.verticalBounds.minFeet-extra,maxFeet:a.verticalBounds.maxFeet+extra}:null}};}
export function createSpellAreaTriggerRequest(zone,token,phase,{initiative={},worldTime=0,random=Math.random,id=globalThis.crypto.randomUUID(),damage=null}={}){
 const trigger=spellAreaTrigger(zone,phase);if(!trigger)throw new Error('This area has no '+phase+' trigger.');const targets=Array.isArray(token)?token:[token];
 return {schemaVersion:1,id,status:'pending',spellId:zone.spellId,spellName:zone.spellName+' · '+({cast:'appearing area',ram:'ramming creature',end:'end of turn',enter:'entering area',start:'start of turn'}[phase]||phase),sourceTokenId:zone.sourceTokenId,sourceCollection:zone.sourceCollection,sceneId:zone.sceneId,floorId:zone.floorId,mapId:zone.mapId,
 createdAtMillis:Date.now(),slotLevel:zone.slotLevel,maxTargets:targets.length,targets:targets.map(token=>({tokenId:token.id,name:token.name||'Target',collection:'tokens',characterId:token.linkedCharacterId||'',monsterId:token.linkedMonsterId||token.linkedMonster?.id||'',sceneId:zone.sceneId,floorId:zone.floorId})),
 damage:damage?structuredClone(damage):[{...rollSpellDice(trigger.formula,random),damageType:trigger.damageType,criticalBonus:0}],healing:[],temporaryHp:0,conditions:[],removesConditions:[],chooseRemoval:false,castingContext:{worldTime:Number(worldTime)||0,initiative},save:trigger.save,attack:null,units:[],concentration:true,concentrationStartedAtMillis:zone.concentrationStartedAtMillis,spellDuration:'Instantaneous',rules:{},notes:getSpellAreaProfile(zone)?.notes||'Saved area trigger.',areaTrigger:{areaId:zone.id,phase,turnCounter:Number(initiative.turnCounter)||0}};
}
