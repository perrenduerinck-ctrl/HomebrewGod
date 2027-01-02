import {cloneFirestoreData as copy} from '../shared/firestoreData.js';
import {validCommandRequest} from './spellCommandRequest.js';
import {validSpellOutcomeProtocol} from './spellOutcomeProtocol.js';
import {hitTurnSignature} from './spellHitTurnTiming.js';
import {validCommandSave} from './spellCommandSave.js';
import {validCommandTurnRecord} from './spellCommandTurnRecord.js';
const only=(value,keys)=>Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key)));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const states=new Set(['awaiting-save','awaiting-turn','turn-finished']);
const snapshotKeys=['schemaVersion','id','status','capabilities','spellId','spellName','sourceTokenId','sourceCollection','sceneId','floorId','mapId','createdAtMillis','slotLevel','maxTargets','rules','damage','healing','temporaryHp','modifiers','riders','conditions','removesConditions','chooseRemoval','castingContext','save','attack','concentration','spellDuration','notes','sourceActorKey','targets','units','linkedTargets','command','targetScopeVersion'];
export function snapshotCommandDeclaration(request){
 if(!request||!validCommandRequest(request)||!request.command||!validSpellOutcomeProtocol(request)||request.status!=='pending'||request.command.recipientTurns.some(row=>row.timing===null)||Object.keys(request.saveRolls||{}).length)throw Error('Review the actual paid Command and any earlier recorded save before confirming its declaration.');
 const result=copy(Object.fromEntries(snapshotKeys.filter(key=>Object.hasOwn(request,key)).map(key=>[key,request[key]])));
 if(hitTurnSignature(result).length>80000)throw Error('Keep the original Command declaration within its bounded saved record.');return result;
}
export const commandDeclarationSignature=request=>hitTurnSignature(snapshotCommandDeclaration(request));
export async function commandDeclarationHash(signature){
 if(typeof signature!=='string'||!signature.length||signature.length>80000)throw Error('Review the displayed original Command declaration.');
 return digest(signature);
}
export async function commandDecisionHash(signature){
 if(typeof signature!=='string'||!signature.length||signature.length>256000)throw Error('Review the bounded original Command decision.');return digest(signature);
}
async function digest(signature){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(signature));return[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
export function captureCommandDeclaration(request,recipient){
 const approvedRequest=snapshotCommandDeclaration(request);if(!approvedRequest.command.recipientTurns.some(row=>row.tokenId===recipient?.tokenId&&row.actorKey===recipient?.actorKey))throw Error('Confirm the actual original Command recipient.');return{version:1,approvedRequest,targetTokenId:recipient.tokenId,targetActorKey:recipient.actorKey};
}
export function validCommandDeclaration(value){
 if(!only(value,['version','approvedRequest','targetTokenId','targetActorKey'])||value.version!==1||!id(value.targetTokenId))return false;
 try{return hitTurnSignature(snapshotCommandDeclaration(value.approvedRequest))===hitTurnSignature(value.approvedRequest)&&value.approvedRequest.command.recipientTurns.some(row=>row.tokenId===value.targetTokenId&&row.actorKey===value.targetActorKey);}catch{return false;}
}
export function normalizeCommandDeclarationMetadata(spell={}){
 if(spell.commandDeclaration===undefined&&!spell.commandNeedsReview)return{};
 const cap=spell.commandDeclaration,save=spell.commandSave,validSave=cap&&validCommandSave(save,cap.targetTokenId,cap.approvedRequest?.save?.dc),stateValid=spell.commandState==='awaiting-save'?save===undefined:validSave&&save.eligible&&save.roll.outcome==='failed-save';
 const turn=spell.commandTurn,turnValid=spell.commandState==='turn-finished'?validCommandTurnRecord(turn):turn===undefined;
 return !spell.commandNeedsReview&&validCommandDeclaration(cap)&&states.has(spell.commandState)&&stateValid&&turnValid?{commandDeclaration:copy(cap),commandState:spell.commandState,...(save?{commandSave:copy(save)}:{}),...(turn?{commandTurn:copy(turn)}:{})}:{commandDeclaration:null,commandNeedsReview:true};
}
export function assertCommandDeclarationEffect(effect){
 const spell=effect?.spell||effect?.timing?.spell,cap=spell?.commandDeclaration,request=cap?.approvedRequest;
 if(spell?.commandNeedsReview||!validCommandDeclaration(cap)||!states.has(spell.commandState)||normalizeCommandDeclarationMetadata(spell).commandNeedsReview||effect.definitionId!=='spell-command-control'||effect.type!=='debuff'||effect.sourceId!==request.sourceTokenId||effect.targetTokenId!==cap.targetTokenId||spell.id!==request.spellId||spell.castId!==request.id||spell.sourceActorKey!==request.sourceActorKey||spell.targetActorKey!==cap.targetActorKey)throw Error('Review the DM-confirmed original Command declaration and recipient.');return cap;
}
export function declaredCommandChoice(effect){return copy(assertCommandDeclarationEffect(effect).approvedRequest.command.choice);}
export async function commandDeclarationEffectId(roomCode,request,recipient){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(hitTurnSignature(['command-declaration-v1',roomCode,request.sourceActorKey,request.id,recipient.tokenId])));return'command-'+[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
