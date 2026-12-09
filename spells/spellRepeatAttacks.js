import {captureForcedMovementScale,validForcedMovementScale} from './spellForcedMovement.js';
import {spellDiceRange} from './spellDice.js';

const copy=structuredClone;
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const only=(value,keys)=>plain(value)&&Object.keys(value).every(key=>keys.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const scope=value=>typeof value==='string'&&value.length<=180&&!value.includes('/');
const finite=value=>typeof value==='number'&&Number.isFinite(value);
const integer=value=>Number.isSafeInteger(value)&&value>=0;
const point=value=>only(value,['x','y','elevation'])&&finite(value.x)&&value.x>=0&&value.x<=100&&finite(value.y)&&value.y>=0&&value.y<=100&&finite(value.elevation)&&Math.abs(value.elevation)<=10000;
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const types=['acid','bludgeoning','cold','fire','force','lightning','necrotic','piercing','poison','psychic','radiant','slashing','thunder'];

export function validRepeatAttackProfile(profile){
 return only(profile,['version','action','moveFeet','reachFeet','placementRequiresSight','moveRequiresSight','recast'])&&profile.version===1&&['action','bonus-action'].includes(profile.action)&&Number.isSafeInteger(profile.moveFeet)&&profile.moveFeet>=0&&profile.moveFeet<=120&&Number.isSafeInteger(profile.reachFeet)&&profile.reachFeet>=1&&profile.reachFeet<=60&&typeof profile.placementRequiresSight==='boolean'&&typeof profile.moveRequiresSight==='boolean'&&profile.recast==='same-spell-replaces';
}
function validStats(stats){return only(stats,['castingSourceId','ability','abilityModifier','attackBonus'])&&scope(stats.castingSourceId)&&['str','dex','con','int','wis','cha'].includes(stats.ability)&&(stats.abilityModifier===null||Number.isSafeInteger(stats.abilityModifier)&&Math.abs(stats.abilityModifier)<=50)&&Number.isSafeInteger(stats.attackBonus)&&Math.abs(stats.attackBonus)<=100;}
function validDamage(damage){const range=spellDiceRange(damage?.formula);return Boolean(only(damage,['formula','damageType'])&&types.includes(damage.damageType)&&range&&range.minimum>=-100000&&range.maximum<=100000);}
function validConcentration(value,spellId){return value===null||only(value,['spellId','startedAtMillis'])&&value.spellId===spellId&&finite(value.startedAtMillis)&&value.startedAtMillis>0;}
function validCommand(command){return only(command,['id','signature','requestId','atWorldTime','intent'])&&id(command.id)&&typeof command.signature==='string'&&command.signature.length>0&&command.signature.length<=4000&&scope(command.requestId)&&finite(command.atWorldTime)&&(command.intent===undefined||typeof command.intent==='string'&&command.intent.length<=3000);}
// Whole-second durations must survive fractional campaign clocks. Normalize
// only floating-point noise; genuinely fractional spans retain their value.
export function repeatAttackDurationSeconds(state={}){const start=state.startedAtWorldTime,end=state.expiresAtWorldTime;if(!finite(start)||!finite(end))return NaN;const seconds=end-start,whole=Math.round(seconds),tolerance=Math.max(1e-7,Number.EPSILON*Math.max(Math.abs(start),Math.abs(end),1)*4);return Math.abs(seconds-whole)<=tolerance?whole:seconds;}
export function validRepeatAttackState(state){
 return only(state,['version','id','castId','spellId','spellName','slotLevel','sourceActorKey','sourceTokenId','mapId','sceneId','floorId','profile','initialPoint','point','scale','stats','damage','concentration','startedAtWorldTime','expiresAtWorldTime','revision','commands','status'])&&state.version===1&&[state.id,state.castId,state.spellId,state.sourceTokenId].every(id)&&typeof state.spellName==='string'&&state.spellName.length<=300&&Number.isSafeInteger(state.slotLevel)&&state.slotLevel>=0&&state.slotLevel<=9&&actorKey(state.sourceActorKey)&&[state.mapId,state.sceneId,state.floorId].every(scope)&&validRepeatAttackProfile(state.profile)&&point(state.initialPoint)&&point(state.point)&&(state.status!=='pending'||canonical(state.initialPoint)===canonical(state.point)&&Array.isArray(state.commands)&&state.commands.length===0)&&only(state.scale,['feetPerPercentX','feetPerPercentY'])&&validForcedMovementScale(state.scale)&&validStats(state.stats)&&validDamage(state.damage)&&validConcentration(state.concentration,state.spellId)&&finite(state.startedAtWorldTime)&&finite(state.expiresAtWorldTime)&&state.expiresAtWorldTime>state.startedAtWorldTime&&repeatAttackDurationSeconds(state)<=86400&&integer(state.revision)&&Array.isArray(state.commands)&&state.commands.length<=64&&state.commands.every(validCommand)&&new Set(state.commands.map(row=>row.id)).size===state.commands.length&&new Set(state.commands.filter(row=>row.requestId).map(row=>row.requestId)).size===state.commands.filter(row=>row.requestId).length&&['pending','active','ended'].includes(state.status);
}
export function createRepeatAttackState({id:effectId,castId,spellId,spellName,slotLevel=0,sourceActorKey,sourceTokenId,mapId='',sceneId='',floorId='',profile,placement,metrics,stats,damage,concentration=null,worldTime,durationSeconds,pending=false}){
 if(!Number.isSafeInteger(durationSeconds)||durationSeconds<1||durationSeconds>86400)throw Error('Choose a supported repeat-attack duration.');
 if(typeof pending!=='boolean')throw Error('Review whether the initial spell is still pending.');
 const state={version:1,id:effectId,castId,spellId,spellName,slotLevel,sourceActorKey,sourceTokenId,mapId,sceneId,floorId,profile:copy(profile),initialPoint:copy(placement),point:copy(placement),scale:captureForcedMovementScale(metrics),stats:copy(stats),damage:copy(damage),concentration:copy(concentration),startedAtWorldTime:worldTime,expiresAtWorldTime:worldTime+durationSeconds,revision:0,commands:[],status:pending?'pending':'active'};
 if(!validRepeatAttackState(state))throw Error('Review the repeat-attack placement, class statistics and immutable spell definition.');return state;
}
export function repeatAttackEnding(state,actorState,context){
 if(!validRepeatAttackState(state))throw Error('The saved repeat-attack spell needs DM review.');
 if(state.status==='ended')return 'already-ended';
 if(state.status==='pending')return 'initial-cast-pending';
 if(!finite(context.worldTime)||context.worldTime<state.startedAtWorldTime)throw Error('Review the current campaign time before using this active spell.');
 if(context.worldTime>=state.expiresAtWorldTime)return 'duration-ended';
 if(state.concentration&&(actorState.concentration?.spellId!==state.concentration.spellId||actorState.concentration?.startedAtMillis!==state.concentration.startedAtMillis))return 'concentration-ended';
 return '';
}
export function repeatAttackIdentity(state){
 if(!validRepeatAttackState(state))throw Error('Review the saved repeat-attack identity.');const {point,revision,commands,status,...identity}=state;return canonical(identity);
}
export function settleRepeatAttackCast(state,captured,{status,worldTime}={}){
 if(!validRepeatAttackState(state)||!validRepeatAttackState(captured)||captured.status!=='pending'||captured.revision!==0||!['applied','dismissed'].includes(status)||!finite(worldTime)||worldTime<state.startedAtWorldTime||repeatAttackIdentity(state)!==repeatAttackIdentity(captured))throw Error('Review the original pending cast before activating or ending its weapon.');
 if(state.status!=='pending')return {changed:false,state:copy(state)};
 const next={...copy(state),status:status==='dismissed'||worldTime>=state.expiresAtWorldTime?'ended':'active',revision:state.revision+1};if(!validRepeatAttackState(next))throw Error('The initial cast state changed.');return {changed:true,state:next};
}
export function replaceSameSpellRepeatAttacks(states,incoming){
 if(!Array.isArray(states)||states.length>16||states.some(state=>!validRepeatAttackState(state))||new Set(states.map(state=>state.id)).size!==states.length||new Set(states.map(state=>state.castId)).size!==states.length||!validRepeatAttackState(incoming)||incoming.status!=='pending'||incoming.revision!==0||states.some(state=>state.sourceActorKey!==incoming.sourceActorKey))throw Error('Review this caster’s bounded active spell list before recasting.');
 const existing=states.find(state=>state.id===incoming.id||state.castId===incoming.castId);
 if(existing){if(repeatAttackIdentity(existing)!==repeatAttackIdentity(incoming))throw Error('This initial cast already has a different saved weapon.');return {alreadyRegistered:true,states:copy(states),endedIds:[]};}
 const endedIds=states.filter(state=>state.status!=='ended'&&state.spellId===incoming.spellId).map(state=>state.id),retained=states.filter(state=>state.status!=='ended'&&state.spellId!==incoming.spellId);
 if(retained.length>=16)throw Error('End an active repeat-attack spell before creating another.');return {alreadyRegistered:false,states:[...copy(retained),copy(incoming)],endedIds};
}
const footprint={tiny:2.5,small:5,medium:5,large:10,huge:15,gargantuan:20};
export function repeatAttackTargetDistance(state,target,from=state?.point){
 if(!validRepeatAttackState(state))throw Error('Review this saved spell weapon before measuring its reach.');
 return repeatAttackPointDistance({...state,point:from},target);
}
export function repeatAttackPointDistance({point:from,scale,sceneId='',floorId=''}={},target){
 if(!point(from)||!validForcedMovementScale(scale)||!target||!id(target.id)||target.visibility==='dm'||target.collection==='dmTokens'||String(target.sceneId||'')!==sceneId||String(target.floorId||'')!==floorId||target.type==='object'||target.sourceType==='object'||target.linkedObjectId||![target.x,target.y].every(value=>finite(value)&&value>=0&&value<=100)||!finite(target.elevation)||Math.abs(target.elevation)>10000)throw Error('Choose a public creature with known position and elevation on this spell’s floor.');
 const size=String(target.sizeCategory||target.creatureSize||'medium').toLowerCase();if(!Object.hasOwn(footprint,size))throw Error('Review the creature footprint before attacking.');
 const half=footprint[size]/2,dx=Math.max(0,Math.abs(target.x-from.x)*scale.feetPerPercentX-half),dy=Math.max(0,Math.abs(target.y-from.y)*scale.feetPerPercentY-half);
 // A map token does not specify a creature's physical vertical extent. Different
 // elevations need a bound DM decision rather than an invented body height.
 return {horizontalFeet:Math.hypot(dx,dy),differentElevation:target.elevation!==from.elevation};
}

// This pure plan never spends a slot or writes HP. Its caller must read fresh
// authority, conditions and turn economy, then commit movement, cost and the
// ordinary saved attack request together. Keep all command IDs for this bounded
// active effect; a full ledger requires a deliberate end/recast, not eviction.
export function planRepeatAttackUse(state,{commandId,requestId='',destination=state?.point,target=null,expectedRevision,moveSight='unknown',reviewedElevation=false,reviewNote='',intent='',actorState={},context={}}={}){
 if(!validRepeatAttackState(state)||!id(commandId)||!scope(requestId)||!point(destination)||Boolean(target)!==Boolean(requestId)||!['visible','blocked','unknown'].includes(moveSight)||typeof reviewedElevation!=='boolean'||typeof reviewNote!=='string'||reviewNote.length>500||typeof intent!=='string'||intent.length>3000)throw Error('Review this spell movement and attack declaration.');
 const signature=canonical({destination,target:target?{id:target.id,characterId:target.linkedCharacterId||'',monsterId:target.linkedMonsterId||target.linkedMonster?.id||'',formId:target.spellForm?.id||'',x:target.x,y:target.y,elevation:target.elevation,sceneId:target.sceneId||'',floorId:target.floorId||'',sizeCategory:target.sizeCategory||target.creatureSize||'medium'}:null,requestId,moveSight,reviewedElevation,reviewNote:reviewNote.trim()}),prior=state.commands.find(row=>row.id===commandId);
 if(prior){if(prior.signature!==signature)throw Error('This command already records another spell movement or attack.');return {alreadyPlanned:true,state:copy(state),requestId:prior.requestId};}
 const ending=repeatAttackEnding(state,actorState,context);if(ending)throw Error('This repeat-attack spell ended: '+ending+'.');
 if(expectedRevision!==state.revision||state.revision===Number.MAX_SAFE_INTEGER)throw Error('The active spell moved or changed. Refresh its position before using it.');
 if(state.commands.length>=64)throw Error('This active spell reached its command history limit. End it or resolve further actions with the DM.');
 if(requestId&&state.commands.some(row=>row.requestId===requestId))throw Error('This saved attack request already belongs to another command.');
 const moved=canonical(destination)!==canonical(state.point),feet=Math.hypot((destination.x-state.point.x)*state.scale.feetPerPercentX,(destination.y-state.point.y)*state.scale.feetPerPercentY,destination.elevation-state.point.elevation);
 if(feet>state.profile.moveFeet+1e-6)throw Error('Move this spell no more than '+state.profile.moveFeet+' feet per activation.');
 if(!moved&&!target)throw Error('Choose movement or an attack before spending the spell action.');
 if(moved&&state.profile.moveRequiresSight&&(moveSight==='blocked'||moveSight!=='visible'&&!reviewNote.trim()))throw Error('Choose a visible destination, or review unknown sight with the DM.');
 if(target){const distance=repeatAttackTargetDistance(state,target,destination);if(distance.horizontalFeet>state.profile.reachFeet+1e-6)throw Error('The target is outside the weapon’s attack reach.');if(distance.differentElevation&&(!reviewedElevation||!reviewNote.trim()))throw Error('Review the weapon and creature’s vertical reach before attacking.');}
 if(context.initiative?.combatActive&&context.activeActorKey!==state.sourceActorKey)throw Error('Activate this spell on its caster’s turn.');
 const next={...copy(state),point:copy(destination),revision:state.revision+1,commands:[...copy(state.commands),{id:commandId,signature,requestId,atWorldTime:context.worldTime,...(intent?{intent}:{})}]};
 if(!validRepeatAttackState(next))throw Error('The saved repeat-attack declaration changed.');
 return {alreadyPlanned:false,state:next,requestId,cost:{resource:state.profile.action==='bonus-action'?'bonus':'action',countsAsSpellCast:false},attack:target?{targetTokenId:target.id,origin:copy(destination),stats:copy(state.stats),damage:copy(state.damage)}:null};
}
