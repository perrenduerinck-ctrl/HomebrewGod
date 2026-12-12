import {readPhysicalSpellTurn} from '../combat/physicalSpellTurns.js';
import {rollSpellDice,validSavedSpellDiceRoll} from './spellDice.js';
// A saved later hit is one event, not a new cast or an expiring condition.
// Capture its dice and original target turn before paying for the spell.
const plain=v=>Boolean(v&&typeof v==='object'&&!Array.isArray(v));
const only=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&Object.keys(v).every(k=>keys.includes(k));
const integer=(v,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&v===v.trim()&&!/[\u0000-\u001f/]/.test(v);
const actor=v=>typeof v==='string'&&/^(characters|monsters):/.test(v)&&id(v.slice(v.indexOf(':')+1));
const time=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1000000000000;
const types=new Set('acid bludgeoning cold fire force lightning necrotic piercing poison psychic radiant slashing thunder'.split(' '));
const copy=structuredClone;
export const SPELL_DELAYED_DAMAGE_LIMITS=Object.freeze({schedules:64});
export function validDelayedDamageProfile(p){
 return only(p,['version','when','trigger','damageType','baseLevel','baseDice','die','dicePerSlot','initialMiss','worldDelaySeconds','stacking'])&&p.version===1&&p.when==='hit'&&p.trigger==='target-next-end'&&types.has(p.damageType)&&integer(p.baseLevel,0,9)&&integer(p.baseDice,1,100)&&integer(p.die,2,1000)&&integer(p.dicePerSlot,0,100)&&p.baseDice+(9-p.baseLevel)*p.dicePerSlot<=100&&['none','half'].includes(p.initialMiss)&&p.worldDelaySeconds===6&&p.stacking==='independent';
}
export function delayedDamageFormula(profile,slotLevel){
 if(!validDelayedDamageProfile(profile)||!integer(slotLevel,profile.baseLevel,9)||profile.baseLevel===0&&slotLevel!==0)throw Error('Review this delayed-damage preset and spell level.');
 return (profile.baseDice+(slotLevel-profile.baseLevel)*profile.dicePerSlot)+'d'+profile.die;
}
export function captureDelayedDamage(profile,{slotLevel,random=Math.random}={}){
 return {version:1,profile:copy(profile),slotLevel,roll:rollSpellDice(delayedDamageFormula(profile,slotLevel),random)};
}
export function validDelayedDamageCapture(value){
 if(!only(value,['version','profile','slotLevel','roll'])||value.version!==1||!validDelayedDamageProfile(value.profile)||!validSavedSpellDiceRoll(value.roll))return false;
 try{return value.roll.formula===delayedDamageFormula(value.profile,value.slotLevel)&&value.roll.total<=100000;}catch{return false;}
}
export function delayedDamageAttackOutcome(capture,outcome){
 if(!validDelayedDamageCapture(capture)||!['hit','critical','miss','skip'].includes(outcome))throw Error('Review the saved delayed-damage attack.');
 return {initialMultiplier:outcome==='skip'?0:outcome==='miss'?(capture.profile.initialMiss==='half'?.5:0):1,scheduleLater:['hit','critical'].includes(outcome)};
}
function turnFor(room,target){
 if(target.targetActorKey.startsWith('monsters:')){const row=readPhysicalSpellTurn(room,target.targetTokenId);return row?{kind:'physical',combatSerial:row.combatSerial,revision:row.revision,generation:row.generation,ends:row.ends,active:row.active}:null;}
 const clock=room?.spellTurns,row=clock?.tokens?.[target.targetActorKey];
 if(clock?.schemaVersion!==1||![clock.combatSerial,clock.revision,row?.ends].every(v=>integer(v)))return null;
 const participating=Object.values(clock.participants||{}).includes(target.targetActorKey);if(!participating)return null;
 return {kind:'actor',combatSerial:clock.combatSerial,revision:clock.revision,generation:0,ends:row.ends,active:clock.activeKey===target.targetActorKey};
}
function validAnchor(row){return only(row,['kind','combatSerial','revision','generation','ends','threshold'])&&['world','actor','physical'].includes(row.kind)&&[row.combatSerial,row.revision,row.generation,row.ends,row.threshold].every(v=>integer(v))&&(row.kind==='world'?row.threshold===0&&row.generation===0:row.threshold>row.ends&&(row.kind==='physical'?row.generation>0:row.generation===0));}
export function validDelayedDamageSchedule(row){
 if(!only(row,['version','id','castId','spellId','spellName','sourceActorKey','targetActorKey','targetTokenId','capture','startedAtWorldTime','dueAtWorldTime','anchor','status','receiptId','timingReview'])||row.version!==1||![row.id,row.castId,row.spellId,row.targetTokenId].every(id)||!actor(row.sourceActorKey)||!actor(row.targetActorKey)||typeof row.spellName!=='string'||row.spellName.length>300||!validDelayedDamageCapture(row.capture)||!time(row.startedAtWorldTime)||row.dueAtWorldTime!==row.startedAtWorldTime+row.capture.profile.worldDelaySeconds||!time(row.dueAtWorldTime)||!validAnchor(row.anchor)||!['pending','resolved','dismissed'].includes(row.status)||(row.status==='resolved'?!id(row.receiptId):row.receiptId!=='')||typeof row.timingReview!=='string'||row.timingReview.length>500||row.status==='pending'&&row.timingReview!=='')return false;
 return row.anchor.kind==='world'||row.anchor.kind===(row.targetActorKey.startsWith('monsters:')?'physical':'actor');
}
export function createDelayedDamageSchedule({id:scheduleId,castId,spellId,spellName,sourceActorKey,targetActorKey,targetTokenId,capture,room={}}={}){
 if(!actor(sourceActorKey)||!actor(targetActorKey)||!validDelayedDamageCapture(capture)||!time(room.worldTime))throw Error('Identify the original spell, target and campaign time for delayed damage.');
 let anchor={kind:'world',combatSerial:0,revision:0,generation:0,ends:0,threshold:0};
 if(room.initiativeState?.combatActive===true){const turn=turnFor(room,{targetActorKey,targetTokenId});if(!turn||turn.ends>=Number.MAX_SAFE_INTEGER-2)throw Error('Delayed damage needs the original target’s tracked turn.');anchor={...turn,threshold:turn.ends+(turn.active?2:1)};delete anchor.active;}
 const row={version:1,id:scheduleId,castId,spellId,spellName,sourceActorKey,targetActorKey,targetTokenId,capture:copy(capture),startedAtWorldTime:room.worldTime,dueAtWorldTime:room.worldTime+capture.profile.worldDelaySeconds,anchor,status:'pending',receiptId:'',timingReview:''};
 if(!validDelayedDamageSchedule(row))throw Error('The saved delayed-damage event needs review.');return row;
}
export function readDelayedDamageSchedules(room={}){
 const rows=room.spellDelayedDamageSchedules??[];
 if(!Array.isArray(rows)||rows.length>SPELL_DELAYED_DAMAGE_LIMITS.schedules||rows.some(row=>!validDelayedDamageSchedule(row))||new Set(rows.map(row=>row.id)).size!==rows.length||new Set(rows.map(row=>JSON.stringify([row.castId,row.targetActorKey,row.targetActorKey.startsWith('monsters:')?row.targetTokenId:'']))).size!==rows.length)throw Error('Review the saved delayed-damage queue.');return copy(rows);
}
export function delayedDamageOpportunity(row,room={}){
 if(!validDelayedDamageSchedule(row))throw Error('Review this delayed-damage event.');
 if(row.status!=='pending')return {kind:'none',reason:row.status};
 if(!time(room.worldTime))return {kind:'review',reason:'unknown-world-time'};
 if(room.worldTime<row.startedAtWorldTime)return {kind:'review',reason:'world-time-moved-backward'};
 if(row.anchor.kind==='world')return room.worldTime>=row.dueAtWorldTime?{kind:'review',reason:'world-delay',eventKey:'world:'+row.dueAtWorldTime}:{kind:'none',reason:'waiting-for-world-delay'};
 if(room.initiativeState?.combatActive!==true)return {kind:'review',reason:'combat-ended'};
 const turn=turnFor(room,row);if(!turn)return {kind:'review',reason:'unknown-target-turn'};
 if(turn.combatSerial!==row.anchor.combatSerial)return {kind:'review',reason:'combat-changed'};
 if(turn.generation!==row.anchor.generation)return {kind:'review',reason:'physical-turn-history-restarted'};
 if(turn.ends<row.anchor.ends||turn.revision<row.anchor.revision)return {kind:'review',reason:'target-turn-moved-backward'};
 if(turn.ends<row.anchor.threshold)return {kind:'none',reason:'waiting-for-target-end'};
 return {kind:turn.ends>row.anchor.threshold?'review':'due',reason:turn.ends>row.anchor.threshold?'missed-target-end':'target-end',eventKey:'turn:'+turn.combatSerial+':'+row.anchor.threshold+':'+row.anchor.kind+':'+row.anchor.generation};
}
export function settleDelayedDamageSchedule(row,room,{receiptId,reviewReason='',dismiss=false}={}){
 if(!validDelayedDamageSchedule(row))throw Error('Review this delayed-damage event.');
 if(row.status!=='pending'){if(row.status==='resolved'&&(dismiss||receiptId!==undefined&&receiptId!==row.receiptId)||row.status==='dismissed'&&!dismiss)throw Error('This delayed-damage receipt belongs to a different resolution.');return {alreadySettled:true,schedule:copy(row),opportunity:delayedDamageOpportunity(row,room)};}
 const opportunity=delayedDamageOpportunity(row,room);
 if(typeof reviewReason!=='string'||reviewReason.length>500)throw Error('Use a bounded recorded timing decision for delayed damage.');
 if(opportunity.kind==='none'&&!dismiss)throw Error('The target’s delayed-damage event is not due.');
 if((opportunity.kind==='review'||dismiss)&&(typeof reviewReason!=='string'||!reviewReason.trim()||reviewReason.length>500))throw Error('Record the DM’s timing decision before resolving this delayed damage.');
 const schedule={...copy(row),status:dismiss?'dismissed':'resolved',receiptId:dismiss?'':receiptId,timingReview:opportunity.kind==='review'||dismiss?reviewReason.trim():''};if(!validDelayedDamageSchedule(schedule))throw Error('Identify the saved result for this delayed-damage event.');
 return {alreadySettled:false,schedule,opportunity,reviewReason:reviewReason.trim()};
}
