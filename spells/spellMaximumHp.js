// A maximum-HP adjustment belongs to one physical HP pool. Creature/form
// binding and actual spell payments belong to the authoritative caller.
export const SPELL_MAXIMUM_HP_LIMITS=Object.freeze({entries:64,history:64,maximum:1000000,adjustment:100000});
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const only=(value,keys)=>plain(value)&&Object.keys(value).every(key=>keys.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&value===value.trim()&&!/[\u0000-\u001f/]/.test(value);
const actor=value=>typeof value==='string'&&/^(characters|monsters):/.test(value)&&id(value.slice(value.indexOf(':')+1));
const owner=value=>actor(value)||typeof value==='string'&&value.startsWith('tokens:')&&id(value.slice(7));
const body=value=>value==='unlinked'||actor(value);
const clock=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1000000000000;
const whole=(value,min,max)=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=min&&value<=max;
const copy=value=>structuredClone(value);
const tags=new Set(['disease-removal','maximum-hp-restoration','spell-ending']);
const endings=new Set(['expired','expired-before-application','disease-removal','maximum-hp-restoration','spell-ending','manual']);
const signature=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const number=value=>whole(value,0,SPELL_MAXIMUM_HP_LIMITS.maximum)?value:typeof value==='string'&&/^\d+$/.test(value.trim())&&whole(Number(value),0,SPELL_MAXIMUM_HP_LIMITS.maximum)?Number(value):null;

export function validSpellMaximumHpEntry(entry){
 return only(entry,['id','castId','spellId','sourceActorKey','kind','amount','startsAtWorldTime','expiresAtWorldTime','removalTags'])&&Object.keys(entry).length===9&&[entry.id,entry.castId,entry.spellId].every(id)&&actor(entry.sourceActorKey)&&['increase','reduction'].includes(entry.kind)&&whole(entry.amount,1,SPELL_MAXIMUM_HP_LIMITS.adjustment)&&clock(entry.startsAtWorldTime)&&clock(entry.expiresAtWorldTime)&&entry.expiresAtWorldTime>entry.startsAtWorldTime&&Array.isArray(entry.removalTags)&&entry.removalTags.length<=tags.size&&new Set(entry.removalTags).size===entry.removalTags.length&&entry.removalTags.every(tag=>tags.has(tag));
}

export function spellMaximumHpTotal(baseMaximum,entries=[]){
 if(!whole(baseMaximum,1,SPELL_MAXIMUM_HP_LIMITS.maximum)||!Array.isArray(entries)||entries.length>SPELL_MAXIMUM_HP_LIMITS.entries||entries.some(entry=>!validSpellMaximumHpEntry(entry)))throw Error('Review the base HP maximum and its saved adjustments.');
 // Overlapping castings of one spell contribute their strongest adjustment;
 // different spells combine. Keep suppressed entries for later expiration.
 const groups=new Map();
 for(const entry of entries){const key=entry.kind+':'+entry.spellId;groups.set(key,Math.max(groups.get(key)||0,entry.amount));}
 const total=Math.max(1,baseMaximum+[...groups].reduce((sum,[key,amount])=>sum+(key.startsWith('increase:')?amount:-amount),0));
 if(!whole(total,1,SPELL_MAXIMUM_HP_LIMITS.maximum))throw Error('The adjusted HP maximum exceeds the supported bounds.');
 return total;
}

function validHistory(row){
 if(!only(row,['entry','endedAtWorldTime','reason'])||Object.keys(row).length!==3||!validSpellMaximumHpEntry(row.entry)||!clock(row.endedAtWorldTime)||!endings.has(row.reason)||row.endedAtWorldTime<row.entry.startsAtWorldTime)return false;
 return !['expired','expired-before-application'].includes(row.reason)||row.endedAtWorldTime>=row.entry.expiresAtWorldTime;
}
function validLedger(value){
 const physical=value?.version===2;
 const keys=['version','ownerKey','baseMaximum','appliedMaximum','asOfWorldTime','revision','entries','history',...(physical?['bodyKey']:[])];
 if(!only(value,keys)||Object.keys(value).length!==keys.length||
   !(physical?typeof value.ownerKey==='string'&&value.ownerKey.startsWith('tokens:')&&owner(value.ownerKey)&&body(value.bodyKey):value.version===1&&actor(value.ownerKey))||!clock(value.asOfWorldTime)||!whole(value.revision,1,Number.MAX_SAFE_INTEGER)||!whole(value.baseMaximum,1,SPELL_MAXIMUM_HP_LIMITS.maximum)||!Array.isArray(value.entries)||value.entries.length>SPELL_MAXIMUM_HP_LIMITS.entries||!Array.isArray(value.history)||value.history.length>SPELL_MAXIMUM_HP_LIMITS.history)return false;
 const entries=value.entries;
 if(entries.some(entry=>!validSpellMaximumHpEntry(entry)||entry.startsAtWorldTime>value.asOfWorldTime||entry.expiresAtWorldTime<=value.asOfWorldTime)||value.history.some(row=>!validHistory(row)||row.endedAtWorldTime>value.asOfWorldTime))return false;
 if(entries.length+value.history.filter(row=>row.entry.expiresAtWorldTime>value.asOfWorldTime).length>SPELL_MAXIMUM_HP_LIMITS.entries)return false;
 const retained=[...entries,...value.history.map(row=>row.entry)];
 if(new Set(retained.map(row=>row.id)).size!==retained.length||new Set(retained.map(row=>row.castId)).size!==retained.length)return false;
 try{return value.appliedMaximum===spellMaximumHpTotal(value.baseMaximum,entries);}catch{return false;}
}

export function readSpellMaximumHp(state={}, {ownerKey,bodyKey}={}){
 if(!plain(state))return {needsReview:true,reason:'Set known current and maximum HP before applying a maximum-HP effect.'};
 const currentHp=number(state.currentHp),maximum=number(state.maxHp),value=state.spellMaximumHp;
 const review=reason=>({needsReview:true,reason});
 if(!plain(state)||maximum===null||maximum<1||currentHp===null||currentHp>maximum)return review('Set known current and maximum HP before applying a maximum-HP effect.');
 if(ownerKey!==undefined&&!owner(ownerKey))return review('Identify the current HP pool before changing its maximum.');
 if(ownerKey?.startsWith('tokens:')&&!body(bodyKey))return review('Identify the creature occupying this physical HP pool.');
 if(value===undefined)return {needsReview:false,currentHp,maximum,ledger:null};
 if(!validLedger(value))return review('The saved maximum-HP adjustment state needs DM review; it was preserved.');
 if(value.version===2&&(!body(bodyKey)||value.bodyKey!==bodyKey))return review('This physical HP pool was relinked to another creature. Review its saved maximum-HP effects.');
 if(ownerKey!==undefined&&ownerKey!==value.ownerKey)return review('This maximum-HP state belongs to another creature or body. Review the actual HP pool.');
 if(maximum!==value.appliedMaximum)return review('The HP maximum changed outside its saved adjustments. Review the base maximum before continuing.');
 return {needsReview:false,currentHp,maximum,ledger:copy(value)};
}

function working(state,{ownerKey,bodyKey,worldTime}={}){
 if(!owner(ownerKey)||!clock(worldTime))throw Error('Use the actual HP pool and current campaign time for maximum-HP changes.');
 const current=readSpellMaximumHp(state,{ownerKey,bodyKey});if(current.needsReview)throw Error(current.reason);
 if(current.ledger&&worldTime<current.ledger.asOfWorldTime)throw Error('Campaign time is before the last maximum-HP change. Ask the DM to review the timeline.');
 const ledger=current.ledger||{version:ownerKey.startsWith('tokens:')?2:1,ownerKey,...(ownerKey.startsWith('tokens:')?{bodyKey}:{}),baseMaximum:current.maximum,appliedMaximum:current.maximum,asOfWorldTime:worldTime,revision:0,entries:[],history:[]};
 return {current,ledger,worldTime,changed:false,expiredIds:[]};
}
function endEntries(work,predicate,reason){
 const removed=work.ledger.entries.filter(predicate);if(!removed.length)return [];
 const ids=new Set(removed.map(entry=>entry.id));work.ledger.entries=work.ledger.entries.filter(entry=>!ids.has(entry.id));
 appendHistory(work,removed.map(entry=>({entry,reason,endedAtWorldTime:work.worldTime})));work.changed=true;return removed;
}
function appendHistory(work,rows){
 const history=[...work.ledger.history,...rows];
 // An ended cast can still be replayed while its original duration remains.
 // Keep that receipt even when many shorter effects have since expired.
 const protectedRows=history.filter(row=>row.entry.expiresAtWorldTime>work.worldTime);
 if(protectedRows.length>SPELL_MAXIMUM_HP_LIMITS.history)throw Error('Resolve existing maximum-HP cast history before recording another ending.');
 const available=SPELL_MAXIMUM_HP_LIMITS.history-protectedRows.length;
 const expiredRows=available?history.filter(row=>row.entry.expiresAtWorldTime<=work.worldTime).slice(-available):[];
 const retained=new Set([...protectedRows,...expiredRows]);
 work.ledger.history=history.filter(row=>retained.has(row));
}
function expire(work){work.expiredIds=endEntries(work,entry=>entry.expiresAtWorldTime<=work.worldTime,'expired').map(entry=>entry.id);}
function commit(state,work,receipt={}){
 if(!work.changed)return {changed:false,previousMaximum:work.current.maximum,maximum:work.current.maximum,currentHp:work.current.currentHp,expiredIds:[],...receipt};
 if(work.ledger.revision>=Number.MAX_SAFE_INTEGER)throw Error('Review the maximum-HP adjustment revision before changing it.');
 const maximum=spellMaximumHpTotal(work.ledger.baseMaximum,work.ledger.entries),currentHp=Math.min(work.current.currentHp,maximum);
 work.ledger.appliedMaximum=maximum;work.ledger.asOfWorldTime=work.worldTime;work.ledger.revision++;
 if(!validLedger(work.ledger))throw Error('The resulting maximum-HP state is not valid. No change was applied.');
 state.maxHp=maximum;state.currentHp=currentHp;state.spellMaximumHp=copy(work.ledger);
 return {changed:true,previousMaximum:work.current.maximum,maximum,currentHp,expiredIds:[...work.expiredIds],...receipt};
}

export function grantSpellMaximumHp(state,entry,context){
 if(!validSpellMaximumHpEntry(entry))throw Error('Choose a valid timed maximum-HP adjustment.');
 const work=working(state,context);expire(work);
 if(entry.startsAtWorldTime>work.worldTime)throw Error('This maximum-HP effect has not started yet.');
 const retained=[...work.ledger.entries,...work.ledger.history.map(row=>row.entry)],prior=retained.find(row=>row.id===entry.id);
 if(prior){if(signature(prior)!==signature(entry))throw Error('This maximum-HP effect ID already belongs to different saved rules.');return commit(state,work,{alreadyRecorded:true,status:work.ledger.entries.some(row=>row.id===entry.id)?'active':'ended'});}
 if(retained.some(row=>row.castId===entry.castId))throw Error('This cast already has a maximum-HP adjustment for this HP pool.');
 if(entry.expiresAtWorldTime<=work.worldTime){appendHistory(work,[{entry:copy(entry),reason:'expired-before-application',endedAtWorldTime:work.worldTime}]);work.changed=true;return commit(state,work,{alreadyRecorded:false,status:'expired-before-application'});}
 const retainedEndings=work.ledger.history.filter(row=>row.entry.expiresAtWorldTime>work.worldTime).length;
 if(work.ledger.entries.length+retainedEndings>=SPELL_MAXIMUM_HP_LIMITS.entries)throw Error('Resolve existing maximum-HP adjustments before adding another.');
 work.ledger.entries.push(copy(entry));work.changed=true;return commit(state,work,{alreadyRecorded:false,status:'active'});
}

export function expireSpellMaximumHp(state,context){const work=working(state,context);expire(work);return commit(state,work);}

export function endSpellMaximumHp(state,{effectId,castId,reason='manual'}={},context){
 if(!id(effectId)||!id(castId)||!endings.has(reason)||['expired','expired-before-application'].includes(reason))throw Error('Identify the exact maximum-HP effect and a supported ending reason.');
 const work=working(state,context);expire(work);
 const prior=work.ledger.entries.find(entry=>entry.id===effectId)||work.ledger.history.find(row=>row.entry.id===effectId)?.entry;
 if(prior&&prior.castId!==castId)throw Error('The maximum-HP effect belongs to a different cast.');
 if(prior&&reason!=='manual'&&!prior.removalTags.includes(reason))throw Error('This recovery does not remove that maximum-HP effect.');
 const removed=endEntries(work,entry=>entry.id===effectId,reason);
 return commit(state,work,{removed:removed.length>0,alreadyEnded:Boolean(prior)&&removed.length===0});
}

// Creator recalculation supplies a new base; it must never absorb a spell's
// active bonus/reduction into that base or silently repair unrelated HP edits.
export function rebaseSpellMaximumHp(state,baseMaximum,context){
 if(!whole(baseMaximum,1,SPELL_MAXIMUM_HP_LIMITS.maximum))throw Error('Set a supported base HP maximum before recalculating it.');
 const work=working(state,context);expire(work);
 if(work.ledger.baseMaximum!==baseMaximum){work.ledger.baseMaximum=baseMaximum;work.changed=true;}
 return commit(state,work);
}
