import {readPhysicalSpellTurn} from '../combat/physicalSpellTurns.js';
const integer=v=>Number.isSafeInteger(v)&&v>=0;
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
export function validHitTurnTiming(v){return Boolean(plain(v)&&v.version===1&&['combat','dm'].includes(v.mode)&&integer(v.sequence)&&typeof v.tokenId==='string'&&v.tokenId.length>0&&v.tokenId.length<=180&&!v.tokenId.includes('/')&&Object.keys(v).length===(v.mode==='combat'?7:4)&&(v.mode!=='combat'||integer(v.combatSerial)&&integer(v.generation)&&v.generation>0&&integer(v.starts)));}
export function captureHitTurnTiming(room,tokenId,sequence=0){
 const turn=readPhysicalSpellTurn(room,tokenId),base={version:1,tokenId,sequence};
 const timing=room.initiativeState?.combatActive===true&&turn?{...base,mode:'combat',combatSerial:turn.combatSerial,generation:turn.generation,starts:turn.starts}:{...base,mode:'dm'};
 if(!validHitTurnTiming(timing))throw Error('Review the original physical victim’s start-turn schedule.');return timing;
}
export function hitTurnOpportunity(effect,room){
 const cap=effect?.spell?.afterHitSpell,timing=effect?.spell?.afterHitTurn;
 if(!cap||effect.spell.afterHitSpellNeedsReview||!validHitTurnTiming(timing)||timing.tokenId!==cap.targetTokenId)throw Error('Review this saved after-hit start-turn schedule.');
 if(typeof room.worldTime!=='number'||!Number.isFinite(room.worldTime)||room.worldTime<cap.startedAtWorldTime)throw Error('Restore the actual campaign time before resolving this burning turn.');
 if(room.worldTime>=cap.expiresAtWorldTime)return{kind:'end',reason:'The original burning duration ended.'};
 if(timing.sequence>=Number.MAX_SAFE_INTEGER)throw Error('Review and archive this burning turn history.');
 const turn=readPhysicalSpellTurn(room,cap.targetTokenId),verified=timing.mode==='combat'&&room.initiativeState?.combatActive===true&&turn&&turn.combatSerial===timing.combatSerial&&turn.generation===timing.generation;
 let kind='review',reason='Confirm one actual start of the affected creature’s turn; its original turn history is unavailable.',nextTiming=captureHitTurnTiming(room,cap.targetTokenId,timing.sequence+1);
 if(verified){if(turn.starts<timing.starts)throw Error('The affected creature’s turn history moved backward. Review it before applying damage.');if(turn.starts===timing.starts)return{kind:'none',reason:'Waiting for the start of the affected creature’s next turn.'};const missed=turn.starts>timing.starts+1;kind=missed?'review':'ready';reason=missed?'A start-turn effect was missed. Confirm one original eligible burning turn using current statistics and defenses.':'The affected creature’s next turn started.';nextTiming={...timing,starts:timing.starts+1,sequence:timing.sequence+1};}
 return{kind,reason,nextTiming};
}
export const hitTurnSignature=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
export const hitTurnEventIdentity=(effect,room)=>hitTurnSignature({capture:effect.spell.afterHitSpell,timing:effect.spell.afterHitTurn,opportunity:hitTurnOpportunity(effect,room)});
