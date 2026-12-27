import {validHitPointPoolProfile,validHitPointPoolCapture} from './spellHitPointPool.js';
import {validSpellFollowUpArea} from './spellFollowUps.js';
import {normalizePhysicalSpellTurns} from '../combat/physicalSpellTurns.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const equal=(a,b)=>canonical(a)===canonical(b);
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const integer=value=>Number.isSafeInteger(value)&&value>=0;
export function hitPointPoolConditions(profile){
 if(!validHitPointPoolProfile(profile))throw Error('Review the hit-point condition profile.');
 return profile.ending==='damage-or-wake-action'?[{id:'prone',when:'always',duration:'until-removed',initialRequiresCondition:'unconscious'},{id:'unconscious',when:'always',duration:{version:1,value:1,unit:'minutes'},endsOnDamage:true,wakeActionVersion:1}]:[{id:'blinded',when:'always',duration:'until-end-source-turn',nextTurn:true}];
}
export function validHitPointPoolDefinition(spell,profile,conditions){
 return validHitPointPoolProfile(profile)&&Number(spell.level)===profile.baseLevel&&!spell.concentration&&!spell.targeting?.duration?.concentration&&!spell.targeting?.save&&!spell.targeting?.attack&&equal(conditions,hitPointPoolConditions(profile))&&spell.targeting?.duration?.type==='timed'&&(profile.ending==='damage-or-wake-action'?spell.targeting.duration.amount===1&&spell.targeting.duration.unit==='minute':spell.targeting.duration.amount===1&&spell.targeting.duration.unit==='round')&&['sphere','cone'].includes(spell.targeting?.area?.shape);
}
function validPoolClock(request){
 const clock=request.castingContext?.spellTurns;if(clock===undefined)return true;
 if(!plain(clock)||Object.keys(clock).some(key=>!['schemaVersion','combatSerial','revision','activeKey','tokens','participants','physicalTurns'].includes(key))||clock.schemaVersion!==1||!integer(clock.combatSerial)||!integer(clock.revision)||typeof clock.activeKey!=='string'||!plain(clock.tokens)||!plain(clock.participants))return false;
 const bindings=new Map([[request.sourceTokenId,request.sourceActorKey],...request.targets.map(t=>[t.tokenId,t.characterId?'characters:'+t.characterId:t.monsterId?'monsters:'+t.monsterId:'token:'+t.tokenId])]),keys=new Set(bindings.values());
 if(Object.entries(clock.tokens).some(([key,row])=>!keys.has(key)||!plain(row)||Object.keys(row).some(key=>!['starts','ends'].includes(key))||!integer(row.starts)||!integer(row.ends))||Object.entries(clock.participants).some(([token,key])=>!id(token)||!/^monsters:[^/]{1,180}$/.test(key)||bindings.get(token)!==key))return false;
 if(clock.physicalTurns!==undefined){try{const physical=normalizePhysicalSpellTurns(clock.physicalTurns);if(!physical||Object.keys(physical.tokens).some(key=>!clock.participants[key.slice(6)]||bindings.get(key.slice(6))!==clock.participants[key.slice(6)]))return false;}catch{return false;}}
 return true;
}
export function validHitPointPoolRequest(request={}){
 if(request.hitPointPool===undefined)return request.poolTurnTimingVersion===undefined&&request.hitPointPoolArea===undefined&&(!Array.isArray(request.conditions)||!request.conditions.some(row=>row?.wakeActionVersion!==undefined));
 if(!validHitPointPoolCapture(request.hitPointPool)||request.schemaVersion!==4||request.sourceCollection!=='tokens'||!id(request.sourceTokenId)||!/^((characters|monsters):[^/]{1,180})$/.test(request.sourceActorKey||'')||request.slotLevel!==request.hitPointPool.slotLevel||!validSpellFollowUpArea(request.hitPointPoolArea)||!Array.isArray(request.targets)||request.targets.length>24||request.targets.some(t=>!id(t?.tokenId)||t.collection!=='tokens'||t.characterId!==undefined&&t.characterId!==''&&!id(t.characterId)||t.monsterId!==undefined&&t.monsterId!==''&&!id(t.monsterId)||Boolean(t.characterId)===Boolean(t.monsterId))||new Set(request.targets.map(t=>t.tokenId)).size!==request.targets.length||request.concentration!==false||request.save!==null||request.attack!==null||request.temporaryHp!==0||!equal(request.conditions,hitPointPoolConditions(request.hitPointPool.profile))||['damage','healing','units','riders','modifiers','removesConditions'].some(key=>request[key]!==undefined&&(!Array.isArray(request[key])||request[key].length))||['terrain','targetLimit','saveEnding','targetFacts','linkedTargets','entity','areaPlacement','areaTrigger','damagePool','followUps','repeatAttack','forcedMovement','healingPool','temporaryHpPool','periodicHealing','delayedDamage'].some(key=>request[key]!==undefined))return false;
 return request.hitPointPool.profile.ending==='source-next-turn-end'?request.poolTurnTimingVersion===1&&validPoolClock(request):request.poolTurnTimingVersion===undefined;
}
export function assertHitPointPoolPayment(request,spell,profile,{slotLevel,visibility}={}){
 if(!request||request.kind==='guided')return;if(!profile&&request.hitPointPool===undefined)return;
 if(visibility==='dm'||spell.targeting?.area?.shape==='sphere'&&request.hitPointPoolArea?.shape!=='ellipse'||spell.targeting?.area?.shape==='cone'&&request.hitPointPoolArea?.shape!=='cone'||!validHitPointPoolProfile(profile)||!validHitPointPoolRequest(request)||request.spellId!==spell.id||request.slotLevel!==slotLevel||!equal(request.hitPointPool?.profile,profile)||!request.capabilities?.includes('hit-point-pool-v1'))throw Error('The hit-point pool, condition rules or selected resource changed. Preview the cast again before spending.');
}
