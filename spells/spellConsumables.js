// Finite spell-created supplies retain their original paid definition. The DM
// confirms actual possession/food rulings; quantities and receipts are real.
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const exact=(value,fields)=>plain(value)&&Object.keys(value).length===fields.length&&fields.every(field=>Object.hasOwn(value,field));
const text=(value,max=180)=>typeof value==='string'&&value.trim().length>0&&value.length<=max;
const id=value=>text(value)&&!value.includes('/');
const time=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=Number.MAX_SAFE_INTEGER-86400;
const quantity=value=>Number.isInteger(value)&&value>=1&&value<=10;
export const consumableSignature=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).filter(([,v])=>v!==undefined).sort(([a],[b])=>a.localeCompare(b))):row);

export const GOODBERRY_PROFILE=Object.freeze({version:1,kind:'healing-food',maximumQuantity:10,healingPerUse:1,potencySeconds:86400,nourishmentDays:1,resource:'eater-action'});
export function validSpellConsumable(profile){return exact(profile,Object.keys(GOODBERRY_PROFILE))&&Object.entries(GOODBERRY_PROFILE).every(([key,value])=>profile[key]===value);}
export function validSpellConsumableMode(mode){return validSpellConsumable(mode?.consumable)&&mode.control===undefined&&mode.environment===undefined&&mode.companion===undefined&&mode.duration?.kind==='timed'&&mode.duration.seconds===86400&&mode.duration.concentration===false;}
export function captureSpellConsumable(profile){if(!validSpellConsumable(profile))throw Error('Review the original finite food and healing rules.');return{version:1,profile:structuredClone(profile),quantity:null};}

export function spellConsumableScope(request){
 const r=request?.guided;
 if(request?.kind!=='guided'||r?.mode?.version!==4||!validSpellConsumableMode(r.mode.mode)||!id(request.id)||!id(r.context?.roomCode)||!['characters','monsters'].includes(r.source?.kind)||!id(r.source.id)||request.sourceActorKey!==r.source.kind+':'+r.source.id)throw Error('Review the original public consumable cast and source.');
 return spellConsumableSourceScope({roomCode:r.context.roomCode,sourceKind:r.source.kind,sourceActorId:r.source.id,requestId:request.id});
}
export function spellConsumableSourceScope({roomCode,sourceKind,sourceActorId,requestId}){if(!id(roomCode)||!['characters','monsters'].includes(sourceKind)||!id(sourceActorId)||!id(requestId))throw Error('Choose the original room and consumable supply.');return JSON.stringify([roomCode,sourceKind,sourceActorId,requestId]);}
export function validSpellConsumableCapture(request){
 const value=request?.consumable;if(request?.guided?.mode?.version!==4)return value===undefined;
 try{spellConsumableScope(request);}catch{return false;}
 const activated=request.guided.decisions.some(row=>row.outcome==='ongoing');
 return exact(value,['version','profile','quantity'])&&value.version===1&&validSpellConsumable(value.profile)&&consumableSignature(value.profile)===consumableSignature(request.guided.mode.mode.consumable)&&(activated?quantity(value.quantity):value.quantity===null);
}
export function initializeSpellConsumable(previous,next,decision){
 if(next?.guided?.mode?.version!==4)return;
 if(decision.outcome!=='ongoing')return;
 if(!quantity(decision.quantity))throw Error('Choose the actual number of created berries, from 1 to 10.');
 if(previous.consumable.quantity!==null&&previous.consumable.quantity!==decision.quantity)throw Error('This creation command belongs to another original berry quantity.');
 next.consumable.quantity=decision.quantity;
}
export function spellConsumableCastSignature(request){
 spellConsumableScope(request);
 return consumableSignature({id:request.id,spell:request.guided.spell,source:request.guided.source,resourceSelection:request.guided.resourceSelection,castingStats:request.guided.castingStats,mode:request.guided.mode,declaration:request.guided.declaration,context:request.guided.context,castingContext:request.castingContext,createdAtMillis:request.createdAtMillis});
}
export function createSpellConsumablePool(request,{commandId,byUid,atMillis,sourceName='Caster'}){
 if(!validSpellConsumableCapture(request)||request.guided.status!=='active'||!quantity(request.consumable.quantity)||!id(commandId)||!id(byUid)||!Number.isSafeInteger(atMillis)||atMillis<0||!time(request.castingContext?.worldTime))throw Error('Review the actual created supply and original campaign time.');
 if(!text(sourceName,120))throw Error('Choose the actual public caster name.');
 return{version:1,scope:spellConsumableScope(request),source:{...request.guided.source},sourceName,castId:request.id,spellId:request.spellId,spellName:request.spellName,profile:structuredClone(request.consumable.profile),quantity:request.consumable.quantity,creationCommandId:commandId,byUid,atMillis,startedAtWorldTime:request.castingContext.worldTime,expiresAtWorldTime:request.castingContext.worldTime+86400,castSignature:spellConsumableCastSignature(request),uses:[]};
}

const binding=value=>exact(value,['kind','actorId','tokenId','formId','name'])&&['characters','monsters','tokens'].includes(value.kind)&&id(value.actorId)&&(value.tokenId===''||id(value.tokenId))&&(value.formId===''||id(value.formId))&&(value.kind!=='tokens'||value.actorId===value.tokenId)&&text(value.name,120);
export function validSpellConsumableUse(row){
 if(!plain(row)||!id(row.commandId)||!id(row.byUid)||!['eat','external','discard'].includes(row.operation)||!quantity(row.quantity)||!text(row.intent,16000)||!text(row.summary,1000)||!time(row.worldTime)||!Number.isSafeInteger(row.atMillis)||row.atMillis<0)return false;
 if(row.operation==='discard')return exact(row,['commandId','byUid','operation','quantity','intent','summary','worldTime','atMillis','cost','eater','offered','healing','nourishmentDays'])&&row.cost==='free'&&row.eater===null&&row.offered===0&&row.healing===0&&row.nourishmentDays===0;
 if(!binding(row.eater)||row.quantity!==1)return false;
 if(row.operation==='external')return exact(row,['commandId','byUid','operation','quantity','intent','summary','worldTime','atMillis','cost','eater','offered','healing','nourishmentDays'])&&row.cost==='external-reviewed'&&row.offered===null&&Number.isSafeInteger(row.healing)&&row.healing>=0&&row.healing<=100000&&[0,1].includes(row.nourishmentDays);
 if(row.nourishmentDays!==1)return false;
 return exact(row,['commandId','byUid','operation','quantity','intent','summary','worldTime','atMillis','cost','eater','offered','healing','nourishmentDays','previousHp','nextHp','healingStatus','healingReason'])&&row.cost==='action'&&row.offered===1&&Number.isInteger(row.healing)&&row.healing>=0&&row.healing<=1&&Number.isSafeInteger(row.previousHp)&&row.previousHp>=0&&Number.isSafeInteger(row.nextHp)&&row.nextHp===row.previousHp+row.healing&&text(row.healingStatus,40)&&typeof row.healingReason==='string'&&row.healingReason.length<=500;
}
const fields=['version','scope','source','sourceName','castId','spellId','spellName','profile','quantity','creationCommandId','byUid','atMillis','startedAtWorldTime','expiresAtWorldTime','castSignature','uses'];
function validPoolScope(row){try{const scope=JSON.parse(row.scope);return Array.isArray(scope)&&scope.length===4&&id(scope[0])&&scope[1]===row.source.kind&&scope[2]===row.source.id&&scope[3]===row.castId&&JSON.stringify(scope)===row.scope;}catch{return false;}}
export function validSpellConsumablePool(row){
 return exact(row,fields)&&row.version===1&&exact(row.source,['kind','id'])&&['characters','monsters'].includes(row.source.kind)&&id(row.source.id)&&text(row.sourceName,120)&&id(row.castId)&&id(row.spellId)&&text(row.spellName,300)&&text(row.scope,800)&&validPoolScope(row)&&validSpellConsumable(row.profile)&&quantity(row.quantity)&&id(row.creationCommandId)&&id(row.byUid)&&Number.isSafeInteger(row.atMillis)&&row.atMillis>=0&&time(row.startedAtWorldTime)&&row.expiresAtWorldTime===row.startedAtWorldTime+86400&&text(row.castSignature,20000)&&Array.isArray(row.uses)&&row.uses.length<=10&&new Set(row.uses.map(u=>u?.commandId)).size===row.uses.length&&row.uses.every(u=>validSpellConsumableUse(u)&&u.worldTime>=row.startedAtWorldTime&&u.worldTime<row.expiresAtWorldTime)&&row.uses.reduce((sum,u)=>sum+u.quantity,0)<=row.quantity;
}
export function readSpellConsumablePools(room={}){
 const rows=room.spellConsumablePools??[];
 if(!Array.isArray(rows)||rows.length>128||new Set(rows.map(r=>r?.scope)).size!==rows.length||rows.some(row=>!validSpellConsumablePool(row))||new TextEncoder().encode(JSON.stringify(rows)).length>250000)throw Error('The saved consumable supply history needs DM review or archival before another use.');
 return rows;
}
export function spellConsumableRemaining(pool){if(!validSpellConsumablePool(pool))throw Error('Review this original finite supply.');return pool.quantity-pool.uses.reduce((sum,row)=>sum+row.quantity,0);}
export function spellConsumableAvailable(pool,worldTime){return validSpellConsumablePool(pool)&&time(worldTime)&&worldTime>=pool.startedAtWorldTime&&worldTime<pool.expiresAtWorldTime&&spellConsumableRemaining(pool)>0;}
export function appendSpellConsumableUse(pool,use){
 if(!validSpellConsumablePool(pool)||!validSpellConsumableUse(use))throw Error('Review the original supply and actual use.');
 const previous=pool.uses.find(row=>row.commandId===use.commandId);if(previous){if(previous.intent!==use.intent||previous.byUid!==use.byUid)throw Error('This berry command belongs to a different actual use.');return{alreadyRecorded:true,pool:structuredClone(pool),receipt:structuredClone(previous)};}
 if(!spellConsumableAvailable(pool,use.worldTime)||use.quantity>spellConsumableRemaining(pool))throw Error('The original berries expired or there are not enough remaining.');
 const next=structuredClone(pool);next.uses.push(structuredClone(use));if(!validSpellConsumablePool(next))throw Error('The saved finite supply needs review.');return{alreadyRecorded:false,pool:next,receipt:structuredClone(use)};
}
