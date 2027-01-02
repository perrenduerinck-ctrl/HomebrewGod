import {readPhysicalSpellTurn} from '../combat/physicalSpellTurns.js';
const integer=value=>Number.isSafeInteger(value)&&value>=0;
const only=(value,keys)=>Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key)));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
export function validCommandTiming(value){return Boolean(only(value,['version','mode','tokenId'])&&value.version===1&&value.mode==='dm'&&id(value.tokenId)||only(value,['version','mode','tokenId','actorKey','combatSerial','generation','starts','ends','startsAt','endsAt'])&&value.version===1&&value.mode==='combat'&&id(value.tokenId)&&/^(characters|monsters):[^/]{1,180}$/.test(value.actorKey)&&['combatSerial','generation','starts','ends','startsAt','endsAt'].every(key=>integer(value[key]))&&value.generation>0&&value.startsAt===value.starts+1&&[1,2].includes(value.endsAt-value.ends));}
export function captureCommandTiming(room,tokenId,actorKey){
 if(!id(tokenId)||!/^(characters|monsters):[^/]{1,180}$/.test(actorKey))throw Error('Choose the original public Command recipient.');
 const turn=readPhysicalSpellTurn(room,tokenId),verified=room.initiativeState?.combatActive===true&&turn&&room.spellTurns.participants?.[tokenId]===actorKey;
 const result=verified?{version:1,mode:'combat',tokenId,actorKey,combatSerial:turn.combatSerial,generation:turn.generation,starts:turn.starts,ends:turn.ends,startsAt:turn.starts+1,endsAt:turn.ends+(turn.active?2:1)}:{version:1,mode:'dm',tokenId};
 if(!validCommandTiming(result))throw Error('Review this original creature’s next-turn schedule.');return result;
}
export function commandTurnOpportunity(timing,room){
 if(!validCommandTiming(timing))throw Error('Review the original Command recipient turn capture.');
 const review=reason=>({kind:'review',reason}),turn=readPhysicalSpellTurn(room,timing.tokenId);
 if(timing.mode==='dm'||room.initiativeState?.combatActive!==true||!turn||turn.combatSerial!==timing.combatSerial||turn.generation!==timing.generation||room.spellTurns.participants?.[timing.tokenId]!==timing.actorKey)return review('Record what happened on the original recipient’s next turn; its verified turn history is unavailable. Do not invent or repeat the command on a later turn.');
 if(turn.starts<timing.starts||turn.ends<timing.ends)throw Error('The original recipient’s turn counters moved backward.');
 if(turn.ends>=timing.endsAt)return{kind:'ended',reason:'The original recipient’s commanded turn ended; retain its recorded result and clean up only this Command.'};
 if(turn.starts<timing.startsAt)return{kind:'waiting',reason:'Waiting for the original recipient’s next turn. Casting does not immediately move it, drop its possessions or knock it prone.'};
 if(turn.starts!==timing.startsAt||!turn.active)return review('The original commanded turn was missed or the initiative state changed. Record its actual resolution; do not apply the command again on a later turn.');
 return{kind:'ready',reason:'The original recipient’s next turn is active. Resolve only its actual commanded behavior or inability to comply.'};
}
