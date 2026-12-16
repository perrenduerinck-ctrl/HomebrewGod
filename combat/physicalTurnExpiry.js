import {normalizePhysicalSpellTurns} from './physicalSpellTurns.js';
const integer=value=>Number.isSafeInteger(value)&&value>=0;
const tokenId=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const monsterKey=value=>typeof value==='string'&&/^monsters:[^/]{1,180}$/.test(value);
const fields=new Set(['version','scope','key','tokenId','phase','baseline','atCount','combatSerial','revision','physicalGeneration']);

export function validPhysicalTurnExpiry(value){
 return Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===fields.size&&Object.keys(value).every(key=>fields.has(key))&&value.version===2&&value.scope==='token'&&monsterKey(value.key)&&tokenId(value.tokenId)&&['starts','ends'].includes(value.phase)&&['baseline','atCount','combatSerial','revision','physicalGeneration'].every(key=>integer(value[key]))&&value.physicalGeneration>0&&value.atCount>value.baseline&&value.atCount-value.baseline<=2);
}

// The protected room counters, captured in the payment transaction, establish
// a physical creature's baseline. A shared monster-library counter cannot.
export function capturePhysicalTurnExpiry({clock,initiative,key,tokenId:targetId,phase,nextTurn=false}={}){
 if(typeof nextTurn!=='boolean'||!monsterKey(key)||!tokenId(targetId)||!['starts','ends'].includes(phase)||clock?.schemaVersion!==1||!integer(clock.combatSerial)||!integer(clock.revision)||!initiative?.combatActive||clock.participants?.[targetId]!==key)throw Error('Track this physical creature’s turn before casting its timed effect, or use the DM-guided workflow.');
 let physical;try{physical=normalizePhysicalSpellTurns(clock.physicalTurns);}catch{throw Error('The physical creature turn history needs DM review before casting.');}
 const row=physical?.tokens['token:'+targetId];
 if(!row)throw Error('Track this physical creature’s turn before casting its timed effect, or use the DM-guided workflow.');
 const baseline=row[phase],extra=phase==='ends'&&nextTurn&&initiative.currentCombatantId===targetId?2:1;
 const result={version:2,scope:'token',key,tokenId:targetId,phase,baseline,atCount:baseline+extra,combatSerial:clock.combatSerial,revision:clock.revision,physicalGeneration:physical.generation};
 if(!validPhysicalTurnExpiry(result))throw Error('The physical creature turn threshold needs DM review.');
 return result;
}

const review=reason=>({expirationReason:'',needsReview:true,reason});
const waiting=()=>({expirationReason:'',needsReview:false,reason:''});
const expired=reason=>({expirationReason:reason,needsReview:false,reason:''});
export function physicalTurnExpiryState(expiry,context={},duration={}){
 if(!validPhysicalTurnExpiry(expiry))return review('This saved physical turn ending needs DM review.');
 const initiative=context.initiative||context.initiativeState||{};
 if(typeof initiative.combatActive!=='boolean'||!Array.isArray(initiative.initiativeOrder))return review('The initiative state needs DM review before ending this effect.');
 const clock=context.spellTurns,inOrder=initiative.initiativeOrder?.some(row=>(row.tokenId||row.id||row)===expiry.tokenId),elapsed=Number.isFinite(duration.expiresAtWorldTime)&&Number.isFinite(context.worldTime)&&context.worldTime>=duration.expiresAtWorldTime;
 // Outside this combat or after the bound body leaves initiative, retain the
 // existing explicit world-time fallback. Another body never keeps it in order.
 if(initiative.combatActive===false||inOrder===false||integer(clock?.combatSerial)&&clock.combatSerial!==expiry.combatSerial)return elapsed?expired('world-time-expired'):waiting();
 if(clock?.schemaVersion!==1||!integer(clock.combatSerial)||!integer(clock.revision)||clock.combatSerial!==expiry.combatSerial||clock.revision<expiry.revision)return review('The saved creature turn history is unavailable or older than this cast.');
 let physical;try{physical=normalizePhysicalSpellTurns(clock.physicalTurns);}catch{return review('The physical creature turn history needs DM review.');}
 if(!physical||physical.generation!==expiry.physicalGeneration)return review('The physical creature turn history restarted or is unavailable.');
 if(clock.participants?.[expiry.tokenId]!==expiry.key)return review('The timed effect’s physical creature link changed.');
 const row=physical.tokens['token:'+expiry.tokenId];
 if(!row||row[expiry.phase]<expiry.baseline)return review('The physical creature turn counter is missing or moved backward.');
 return row[expiry.phase]>=expiry.atCount?expired('turn-duration-expired'):waiting();
}


export function normalizePhysicalTurnExpiryMetadata(spell={}){
 if(spell.turnExpiryNeedsReview)return {turnExpiry:null,turnExpiryNeedsReview:true};
 const expiry=spell.turnExpiry;if(expiry?.version===undefined)return {};
 return validPhysicalTurnExpiry(expiry)?{turnExpiry:{...expiry}}:{turnExpiry:null,turnExpiryNeedsReview:true};
}

export function legacyMonsterTurnExpiryState(expiry,context={},duration={}){
 if(!expiry||!monsterKey(expiry.key)||!tokenId(expiry.tokenId)||!['starts','ends'].includes(expiry.phase)||!integer(expiry.threshold)||expiry.threshold===0||!integer(expiry.combatSerial))return review('This older creature turn ending needs DM review.');
 const initiative=context.initiative||context.initiativeState||{},clock=context.spellTurns,inOrder=Array.isArray(initiative.initiativeOrder)?initiative.initiativeOrder.some(row=>(row.tokenId||row.id||row)===expiry.tokenId):null,elapsed=Number.isFinite(duration.expiresAtWorldTime)&&Number.isFinite(context.worldTime)&&context.worldTime>=duration.expiresAtWorldTime;
 if((initiative.combatActive===false||inOrder===false||clock?.schemaVersion===1&&integer(clock.combatSerial)&&clock.combatSerial!==expiry.combatSerial)&&elapsed)return expired('world-time-expired');
 return review('This older effect used a shared monster turn counter. Confirm the ending for the actual creature.');
}
