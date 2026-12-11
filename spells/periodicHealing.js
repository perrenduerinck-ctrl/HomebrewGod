import {readPhysicalSpellTurn} from '../combat/physicalSpellTurns.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const only=(value,keys)=>plain(value)&&Object.keys(value).every(key=>keys.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const integer=value=>Number.isSafeInteger(value)&&value>=0;
const finite=value=>typeof value==='number'&&Number.isFinite(value);
const copy=structuredClone;

export function validPeriodicHealingProfile(profile){
 return only(profile,['version','amount','intervalSeconds','trigger','stacking'])&&profile.version===1&&Number.isSafeInteger(profile.amount)&&profile.amount>0&&profile.amount<=100&&profile.intervalSeconds===6&&profile.trigger==='target-start'&&profile.stacking==='same-spell-highest';
}
function clockFor(room,key,tokenId,version=1){
 if(version===2)return readPhysicalSpellTurn(room,tokenId);
 const clock=room.spellTurns;
 if(!clock||clock.schemaVersion!==1||!integer(clock.combatSerial)||!integer(clock.revision))return null;
 const starts=clock.tokens?.[key]?.starts;
 if(!integer(starts))return null;
 return {combatSerial:clock.combatSerial,starts,revision:clock.revision,active:clock.activeKey===key};
}
function validCursor(cursor,version=1){
 return only(cursor,['mode','worldTime','lastPulseWorldTime','combatSerial','starts','revision',...(version===2?['physicalGeneration']:[])])&&['combat','world'].includes(cursor.mode)&&finite(cursor.worldTime)&&finite(cursor.lastPulseWorldTime)&&cursor.lastPulseWorldTime<=cursor.worldTime&&[cursor.combatSerial,cursor.starts,cursor.revision].every(integer)&&(version!==2||integer(cursor.physicalGeneration)&&(cursor.mode!=='combat'||cursor.physicalGeneration>0));
}
export function validPeriodicHealingSchedule(row){
 return only(row,['version','id','castId','spellId','spellName','sourceActorKey','targetActorKey','targetTokenId','profile','startedAtWorldTime','expiresAtWorldTime','createdAtMillis','cursor','status'])&&[1,2].includes(row.version)&&(row.version!==2||typeof row.targetActorKey==='string'&&row.targetActorKey.startsWith('monsters:'))&&['active','ended'].includes(row.status)&&[row.id,row.castId,row.spellId,row.targetTokenId].every(id)&&typeof row.spellName==='string'&&row.spellName.length<=300&&actorKey(row.sourceActorKey)&&actorKey(row.targetActorKey)&&validPeriodicHealingProfile(row.profile)&&finite(row.startedAtWorldTime)&&finite(row.expiresAtWorldTime)&&row.expiresAtWorldTime>row.startedAtWorldTime&&row.expiresAtWorldTime-row.startedAtWorldTime<=86400&&finite(row.createdAtMillis)&&row.createdAtMillis>0&&validCursor(row.cursor,row.version)&&row.cursor.worldTime>=row.startedAtWorldTime;
}
export function readPeriodicHealingSchedules(room={}){
 const rows=room.spellHealingSchedules??[];
 if(!Array.isArray(rows)||rows.length>64||rows.some(row=>!validPeriodicHealingSchedule(row))||new Set(rows.map(row=>row.id)).size!==rows.length)throw Error('The room recurring-healing schedules need DM review.');
 return copy(rows);
}
export function createPeriodicHealingSchedule({id:scheduleId,castId,spellId,spellName,sourceActorKey,targetActorKey,targetTokenId,profile,worldTime,durationSeconds,createdAtMillis=Date.now(),room={},version=typeof targetActorKey==='string'&&targetActorKey.startsWith('monsters:')?2:1}){
 if(!finite(worldTime)||!Number.isSafeInteger(durationSeconds)||durationSeconds<6||durationSeconds>86400)throw Error('Recurring healing needs a known campaign time and supported spell duration.');
 if(!actorKey(sourceActorKey)||!actorKey(targetActorKey)||![scheduleId,castId,spellId,targetTokenId].every(id)||!validPeriodicHealingProfile(profile))throw Error('Review the saved recurring-healing declaration.');
 const combat=room.initiativeState?.combatActive===true,clock=clockFor(room,targetActorKey,targetTokenId,version);
 if(combat&&!clock)throw Error('Recurring healing needs a tracked target turn before activation.');
 const row={version,id:scheduleId,castId,spellId,spellName,sourceActorKey,targetActorKey,targetTokenId,profile:copy(profile),startedAtWorldTime:worldTime,expiresAtWorldTime:worldTime+durationSeconds,createdAtMillis,cursor:{mode:combat?'combat':'world',worldTime,lastPulseWorldTime:worldTime,combatSerial:clock?.combatSerial??0,starts:clock?.starts??0,revision:clock?.revision??0,...(version===2?{physicalGeneration:clock?.generation??0}:{})},status:'active'};
 if(!validPeriodicHealingSchedule(row))throw Error('Review the saved recurring-healing declaration.');
 return row;
}
function worldTicks(row,time){
 const elapsed=(Math.min(time,row.expiresAtWorldTime)-row.cursor.lastPulseWorldTime)/row.profile.intervalSeconds;
 // Expiration is exclusive, just like other timed spell effects. A tick at the
 // exact ending time must not revive an effect that has already ended.
 return Math.max(0,time>=row.expiresAtWorldTime?Math.ceil(elapsed)-1:Math.floor(elapsed));
}
export function periodicHealingOpportunity(row,room={}){
 if(!validPeriodicHealingSchedule(row))throw Error('The saved recurring-healing schedule needs DM review.');
 if(row.status==='ended')return {kind:'none',ticks:0,reason:'ended'};
 const now=room.worldTime;
 if(!finite(now))return {kind:'review',ticks:0,reason:'unknown-campaign-time'};
 if(now<row.cursor.worldTime)return {kind:'review',ticks:0,reason:'campaign-time-moved-backward'};
 const combat=room.initiativeState?.combatActive===true,cursor=copy(row.cursor),expired=now>=row.expiresAtWorldTime;
 if(combat){
  if(row.version===1&&row.targetActorKey.startsWith('monsters:'))return {kind:'review',ticks:0,reason:'legacy-monster-turns'};
  const clock=clockFor(room,row.targetActorKey,row.targetTokenId,row.version);
  if(!clock)return {kind:'review',ticks:0,reason:'unknown-target-turn'};
  if(row.version===2&&clock.combatSerial===cursor.combatSerial&&cursor.physicalGeneration>0&&clock.generation!==cursor.physicalGeneration)return {kind:'review',ticks:0,reason:'physical-turn-history-restarted'};
  if(clock.combatSerial<cursor.combatSerial||clock.combatSerial===cursor.combatSerial&&(clock.starts<cursor.starts||clock.revision<cursor.revision))return {kind:'review',ticks:0,reason:'target-turn-moved-backward'};
  const sameCombat=clock.combatSerial===cursor.combatSerial,ticks=sameCombat?clock.starts-cursor.starts:clock.starts;
  if(ticks>14400)return {kind:'review',ticks:0,reason:'invalid-target-turn-gap'};
  const nextCursor={mode:'combat',worldTime:now,lastPulseWorldTime:ticks?now:cursor.lastPulseWorldTime,combatSerial:clock.combatSerial,starts:clock.starts,revision:clock.revision,...(row.version===2?{physicalGeneration:clock.generation}:{})};
  if(expired)return {kind:ticks?'review':'end',ticks,reason:ticks?'missed-turns-before-expiration':'duration-ended',nextCursor};
  if(!ticks)return {kind:'none',ticks:0,reason:'waiting-for-target-start'};
  const coincident=cursor.mode==='world'&&cursor.lastPulseWorldTime===now&&cursor.worldTime>row.startedAtWorldTime;
  const review=ticks>1||!clock.active||coincident;
  return {kind:review?'review':'heal',ticks,amount:ticks*row.profile.amount,reason:coincident?'combat-transition-at-world-tick':ticks>1?'missed-target-turns':!clock.active?'target-start-already-passed':'target-start',eventKey:'turn:'+clock.combatSerial+':'+clock.starts+(row.version===2?':physical:'+clock.generation:''),nextCursor};
 }
 const ticks=worldTicks(row,now),lastPulseWorldTime=cursor.lastPulseWorldTime+ticks*row.profile.intervalSeconds,nextCursor={...cursor,mode:'world',worldTime:now,lastPulseWorldTime};
 if(!ticks)return {kind:expired?'end':'none',ticks:0,reason:expired?'duration-ended':'waiting-for-world-tick',...(expired?{nextCursor}:{})};
 return {kind:ticks>1||expired?'review':'heal',ticks,amount:ticks*row.profile.amount,reason:expired?'missed-world-ticks-before-expiration':ticks>1?'missed-world-ticks':'world-tick',eventKey:'world:'+lastPulseWorldTime,nextCursor};
}

// One spell's recurring effects do not add together. Equal-strength sources use
// the newest saved cast; the command must advance suppressed source cursors too.
export function periodicHealingPoolKey(row){return JSON.stringify([row.targetActorKey,row.targetActorKey.startsWith('characters:')?'':row.targetTokenId]);}

export function selectPeriodicHealingSources(rows){
 if(!Array.isArray(rows)||rows.length>64||rows.some(row=>!validPeriodicHealingSchedule(row)))throw Error('Review the bounded recurring-healing schedules.');
 const groups=new Map();
 for(const row of rows.filter(row=>row.status==='active')){
  const key=JSON.stringify([periodicHealingPoolKey(row),row.spellId]),prior=groups.get(key);
  if(!prior||row.profile.amount>prior.profile.amount||row.profile.amount===prior.profile.amount&&(row.createdAtMillis>prior.createdAtMillis||row.createdAtMillis===prior.createdAtMillis&&row.id.localeCompare(prior.id)>0))groups.set(key,row);
 }
 return [...groups.values()].map(row=>copy(row));
}

export function advancePeriodicHealingSchedule(row,opportunity,{reviewed=false,reviewedTicks,skip=false}={}){
 if(!validPeriodicHealingSchedule(row)||row.status!=='active'||!opportunity?.nextCursor||!validCursor(opportunity.nextCursor,row.version))throw Error('Preview the current recurring-healing event before applying it.');
 if(opportunity.kind==='review'&&!reviewed)throw Error('Record a DM decision for missed or ambiguous healing ticks.');
 if(!['heal','review','end'].includes(opportunity.kind))throw Error('There is no recurring-healing event to apply.');
 const cursor=opportunity.nextCursor,expected=cursor.mode==='combat'?(cursor.combatSerial===row.cursor.combatSerial?cursor.starts-row.cursor.starts:cursor.starts):worldTicks(row,cursor.worldTime);
 if(row.version===2&&cursor.mode==='combat'&&cursor.combatSerial===row.cursor.combatSerial&&row.cursor.physicalGeneration>0&&cursor.physicalGeneration!==row.cursor.physicalGeneration)throw Error('The physical creature turn history changed. Review this effect with the DM.');
 if(!integer(opportunity.ticks)||opportunity.ticks>14400||expected!==opportunity.ticks||cursor.worldTime<row.cursor.worldTime||cursor.combatSerial<row.cursor.combatSerial||opportunity.kind==='heal'&&cursor.worldTime>=row.expiresAtWorldTime)throw Error('The recurring-healing event is stale or changed. Preview it again.');
 if(opportunity.kind==='review'&&!skip&&(!integer(reviewedTicks)||reviewedTicks>opportunity.ticks))throw Error('Choose how many missed healing ticks the DM confirmed.');
 const next={...copy(row),cursor:copy(opportunity.nextCursor),status:opportunity.nextCursor.worldTime>=row.expiresAtWorldTime?'ended':row.status};
 if(!validPeriodicHealingSchedule(next))throw Error('The recurring-healing cursor changed.');
 return {schedule:next,offered:skip||opportunity.kind==='end'?0:(opportunity.kind==='review'?reviewedTicks:opportunity.ticks)*row.profile.amount};
}
