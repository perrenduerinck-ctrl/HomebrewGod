import {readPhysicalSpellTurn} from '../combat/physicalSpellTurns.js';
import {validPeriodicHealingProfile,createPeriodicHealingSchedule} from './periodicHealing.js';
import {getSpellBehavior,getPresetSpellDuration} from './spellBehaviorPresets.js';
import {createCastResolution} from '../battleMap/castingSession.js';

const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const only=(value,keys)=>plain(value)&&Object.keys(value).every(key=>keys.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const equal=(one,two)=>canonical(one)===canonical(two);
const finite=value=>typeof value==='number'&&Number.isFinite(value);
const integer=value=>Number.isSafeInteger(value)&&value>=0;
const copy=structuredClone;
const bodyKey=token=>token.linkedCharacterId?'characters:'+token.linkedCharacterId:(token.linkedMonsterId||token.linkedMonster?.id)?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
export const periodicHealingActorKey=token=>token.spellForm?token.spellForm.originalActorKind+':'+token.spellForm.originalActorId:bodyKey(token);
function turnFor(context,key,tokenId){
 if(key.startsWith('monsters:')){const turn=readPhysicalSpellTurn(context,tokenId);return turn?{combatSerial:turn.combatSerial,revision:turn.revision,starts:turn.starts,generation:turn.generation}:null;}
 const clock=context.spellTurns,starts=clock?.tokens?.[key]?.starts;
 return clock?.schemaVersion===1&&[clock.combatSerial,clock.revision,starts].every(integer)?{combatSerial:clock.combatSerial,revision:clock.revision,starts}:null;
}
const validTurn=(turn,version)=>turn===null||only(turn,['combatSerial','revision','starts',...(version===2?['generation']:[])])&&[turn.combatSerial,turn.revision,turn.starts].every(integer)&&(version!==2||integer(turn.generation)&&turn.generation>0);

export function capturePeriodicHealing(request,profile,{duration,tokens=[],context=request.castingContext}={}){
 if(!id(request.id)||request.id.length>172||!validPeriodicHealingProfile(profile)||duration?.kind!=='timed'||duration.concentration!==false||!Number.isSafeInteger(duration.seconds)||duration.seconds<6||duration.seconds>86400||!actorKey(request.sourceActorKey)||request.sourceCollection!=='tokens'||!finite(context.worldTime)||request.targets.length!==1)throw Error('Recurring healing needs one linked public creature, a saved caster and a supported duration.');
 const targets=request.targets.map(target=>{
  const token=tokens.find(row=>row.id===target.tokenId),key=token&&periodicHealingActorKey(token);
  if(!token||token.visibility==='dm'||!actorKey(key)||!actorKey(bodyKey(token)))throw Error('Link this public creature before automating its recurring healing.');
  const turn=turnFor(context,key,target.tokenId);
  if(context.initiative?.combatActive===true&&!turn)throw Error('Track this creature in initiative before casting recurring healing.');
  return {tokenId:target.tokenId,bodyActorKey:bodyKey(token),actorKey:key,turn};
 });
 return {version:targets[0].actorKey.startsWith('monsters:')?2:1,profile:copy(profile),durationSeconds:duration.seconds,sourceActorKey:request.sourceActorKey,startedAtWorldTime:context.worldTime,expiresAtWorldTime:context.worldTime+duration.seconds,combatActive:context.initiative?.combatActive===true,targets};
}

export function validPeriodicHealingCapture(request){
 const value=request.periodicHealing;if(value===undefined)return true;
 if(!id(request.id)||request.id.length>172||!finite(request.createdAtMillis)||request.createdAtMillis<=0)return false;
 if(!only(value,['version','profile','durationSeconds','sourceActorKey','startedAtWorldTime','expiresAtWorldTime','combatActive','targets'])||![1,2].includes(value.version)||!validPeriodicHealingProfile(value.profile)||!Number.isSafeInteger(value.durationSeconds)||value.durationSeconds<6||value.durationSeconds>86400||!actorKey(value.sourceActorKey)||request.sourceActorKey!==value.sourceActorKey||request.sourceCollection!=='tokens'||request.concentration!==false||!finite(value.startedAtWorldTime)||value.startedAtWorldTime!==request.castingContext?.worldTime||value.expiresAtWorldTime!==value.startedAtWorldTime+value.durationSeconds||typeof value.combatActive!=='boolean'||!Array.isArray(value.targets)||value.targets.length!==1||request.targets?.length!==1)return false;
 if(!Array.isArray(request.healing)||!request.healing.length||request.damage?.length||request.save||request.attack||request.units?.length||request.temporaryHp!==0||['conditions','modifiers','riders','removesConditions'].some(key=>request[key]?.length)||['healingPool','temporaryHpPool','entity','areaPlacement','terrain','linkedTargets','forcedMovement','movementDamage'].some(key=>request[key]!==undefined))return false;
 return value.targets.every(target=>{const captured=request.targets.find(row=>row.tokenId===target.tokenId),body=captured?.characterId?'characters:'+captured.characterId:captured?.monsterId?'monsters:'+captured.monsterId:'';return only(target,['tokenId','bodyActorKey','actorKey','turn'])&&id(target.tokenId)&&actorKey(target.actorKey)&&target.bodyActorKey===body&&actorKey(body)&&(value.version!==2||target.actorKey.startsWith('monsters:'))&&validTurn(target.turn,value.version)&&(!value.combatActive||target.turn!==null)&&captured.collection==='tokens';});
}

export function assertPeriodicHealingPayment(request,spell,selection,{visibility}={}){
 if(!request||request.kind==='guided')return;
 const behavior=getSpellBehavior(spell),profile=behavior.periodicHealing;if(!profile&&request.periodicHealing===undefined)return;
 const level=Number(selection.level??spell.level),duration=getPresetSpellDuration(spell,level),formulas=createCastResolution({spell,slotLevel:level,spellcastingModifier:selection.spellcastingModifier,affectedTokens:[]}).healing.map(value=>value.replace(/\s/g,''));
 if(!behavior.supported||visibility==='dm'||request.spellId!==spell.id||request.slotLevel!==level||!validPeriodicHealingCapture(request)||!request.periodicHealing||!equal(profile,request.periodicHealing.profile)||duration.kind!=='timed'||duration.concentration!==false||duration.seconds!==request.periodicHealing.durationSeconds||!equal(formulas,request.healing.map(row=>row.formula.replace(/\s/g,'')))||request.schemaVersion!==4||!request.capabilities?.includes(request.periodicHealing?.version===2?'periodic-healing-v2':'periodic-healing-v1')||request.periodicHealing?.version===1&&request.periodicHealing.targets.some(row=>row.actorKey.startsWith('monsters:')))throw Error('The recurring-healing rules or selected resource changed. Preview this spell again before spending.');
}

export async function preparePeriodicHealingCastingGuard(transaction,{db,doc,roomCode,before,after,actorKind='characters',sourceActorId,token,room}){
 const field=actorKind==='characters'?'combat':'spellcasting',prior=new Set((before[field]?.spellOutcomes||[]).map(row=>row.id));
 for(const request of after[field]?.spellOutcomes||[]){
  if(prior.has(request.id)||!request.periodicHealing)continue;
  if(request.periodicHealing.version===1&&request.periodicHealing.targets.some(row=>row.actorKey.startsWith('monsters:')))throw Error('Preview this monster’s recurring healing again to track its own turn before spending.');
  if(!validPeriodicHealingCapture(request)||request.sourceActorKey!==actorKind+':'+sourceActorId||request.sourceTokenId!==token.id||token.visibility==='dm'||String(token.sceneId||'')!==request.sceneId||String(token.floorId||'')!==request.floorId||request.mapId&&request.mapId!==String(room.currentMap?.id||room.currentMapId||''))throw Error('The recurring-healing caster or scene changed. Preview again before spending.');
  const tokens=[];
  for(const binding of request.periodicHealing.targets){const snap=await transaction.get(doc(db,'rooms',roomCode,'tokens',binding.tokenId));if(!snap.exists())throw Error('The recurring-healing target no longer exists.');const target={...snap.data(),id:binding.tokenId};if(target.visibility==='dm'||bodyKey(target)!==binding.bodyActorKey||periodicHealingActorKey(target)!==binding.actorKey)throw Error('The recurring-healing target changed. Preview again before spending.');const captured=request.targets.find(row=>row.tokenId===binding.tokenId);if(String(target.sceneId||'')!==captured.sceneId||String(target.floorId||'')!==captured.floorId)throw Error('The recurring-healing target changed scene or floor. Preview again before spending.');let logicalActor;for(const key of new Set([binding.bodyActorKey,binding.actorKey])){const split=key.indexOf(':'),actor=await transaction.get(doc(db,'rooms',roomCode,key.slice(0,split),key.slice(split+1)));if(!actor.exists()||actor.data().visibility==='dm')throw Error('The recurring-healing target needs a public creature record before spending.');if(key===binding.actorKey)logicalActor=actor.data();}const form=(logicalActor.combat||logicalActor.spellcasting||{}).activeSpellForm;if((form?.id||'')!==(target.spellForm?.id||''))throw Error('The recurring-healing target changed body. Preview its current transformation before spending.');tokens.push(target);}
  request.castingContext={...request.castingContext,worldTime:room.worldTime,initiative:{...request.castingContext.initiative,combatActive:room.initiativeState?.combatActive===true}};
  if(request.followUps?.version===2)request.followUps={...request.followUps,capturedAtWorldTime:room.worldTime};
  request.periodicHealing=capturePeriodicHealing(request,request.periodicHealing.profile,{duration:{kind:'timed',seconds:request.periodicHealing.durationSeconds,concentration:false},tokens,context:{worldTime:room.worldTime,initiative:room.initiativeState,spellTurns:room.spellTurns}});
 }
}

export function activatePeriodicHealing(request,{token,userUid,room}){
 if(!validPeriodicHealingCapture(request)||!id(request.id)||request.id.length>172||!id(userUid)||!finite(room.worldTime)||room.worldTime<request.castingContext.worldTime)throw Error('Review this recurring-healing declaration before activation.');
 const binding=request.periodicHealing.targets[0];if(binding.tokenId!==token.id||binding.actorKey!==periodicHealingActorKey(token)||token.visibility==='dm')throw Error('The recurring-healing target binding changed.');
 const turn=binding.turn,context={worldTime:request.periodicHealing.startedAtWorldTime,initiativeState:{combatActive:request.periodicHealing.combatActive},...(turn?{spellTurns:{schemaVersion:1,combatSerial:turn.combatSerial,revision:turn.revision,activeKey:'',tokens:{[binding.actorKey]:{starts:turn.starts}},...(request.periodicHealing.version===2?{participants:{[binding.tokenId]:binding.actorKey},physicalTurns:{version:1,generation:turn.generation,tokens:{['token:'+binding.tokenId]:{starts:turn.starts,ends:0}}}}:{})}}:{})};
 return createPeriodicHealingSchedule({version:request.periodicHealing.version,id:'healing-'+request.id,castId:request.id,spellId:request.spellId,spellName:request.spellName,sourceActorKey:request.sourceActorKey,targetActorKey:binding.actorKey,targetTokenId:binding.tokenId,profile:request.periodicHealing.profile,worldTime:request.periodicHealing.startedAtWorldTime,durationSeconds:request.periodicHealing.durationSeconds,createdAtMillis:request.createdAtMillis,room:context});
}
