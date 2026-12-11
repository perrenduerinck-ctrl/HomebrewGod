const integer=value=>Number.isSafeInteger(value)&&value>=0;
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const tokenKey=key=>typeof key==='string'&&/^token:[^/]{1,180}$/.test(key);

// These counters complement the legacy actor counters. A monster library entry
// can supply several independently wounded creatures with separate turns.
export function normalizePhysicalSpellTurns(value){
 if(value===undefined)return null;
 if(!plain(value)||Object.keys(value).some(key=>!['version','generation','tokens'].includes(key))||value.version!==1||!integer(value.generation)||value.generation===0||!plain(value.tokens)||Object.keys(value.tokens).length>4096||Object.entries(value.tokens).some(([key,row])=>!tokenKey(key)||!plain(row)||Object.keys(row).some(field=>!['starts','ends'].includes(field))||!integer(row.starts)||!integer(row.ends)))throw Error('The physical creature turn counters need DM review.');
 return {version:1,generation:value.generation,tokens:Object.fromEntries(Object.entries(value.tokens).map(([key,row])=>[key,{starts:row.starts,ends:row.ends}]))};
}

export function advancePhysicalSpellTurns(value,{start=false,forward=false,end=false,revision=0,fromId='',toId='',participantIds=[]}={}){
 const prior=normalizePhysicalSpellTurns(value);
 if(!integer(revision)||revision>=Number.MAX_SAFE_INTEGER)throw Error('The creature turn revision needs DM review.');
 const clock=start||!prior?{version:1,generation:revision+1,tokens:{}}:prior;
 const keys=new Set([...participantIds,fromId,toId].filter(Boolean).map(id=>'token:'+id));
 if([...keys].some(key=>!tokenKey(key))||keys.size>4096)throw Error('The physical creature turn participants need DM review.');
 // Retain verified public history when a combatant leaves initiative. Readding
 // that token in the same fight must never restart its counter.
 for(const key of keys)if(!Object.hasOwn(clock.tokens,key))clock.tokens[key]={starts:0,ends:0};
 if(Object.keys(clock.tokens).length>4096)throw Error('The physical creature turn history needs DM review.');
 const bump=(id,phase)=>{if(!id)return;const row=clock.tokens['token:'+id];if(!integer(row[phase])||row[phase]>=Number.MAX_SAFE_INTEGER)throw Error('The creature turn counter needs DM review.');row[phase]++;};
 if(end||forward)bump(fromId,'ends');if(start||forward)bump(toId,'starts');
 return clock;
}

export function readPhysicalSpellTurn(room,tokenId){
 const clock=room?.spellTurns;
 if(typeof tokenId!=='string'||clock?.schemaVersion!==1||!integer(clock.combatSerial)||!integer(clock.revision)||!tokenKey('token:'+tokenId))return null;
 let physical;try{physical=normalizePhysicalSpellTurns(clock.physicalTurns);}catch{return null;}
 const row=physical?.tokens['token:'+tokenId];
 if(!row||!Object.hasOwn(clock.participants||{},tokenId))return null;
 return {combatSerial:clock.combatSerial,revision:clock.revision,starts:row.starts,ends:row.ends,generation:physical.generation,active:(room.initiativeState||room.initiative)?.currentCombatantId===tokenId};
}
