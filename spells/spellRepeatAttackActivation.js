import {validRepeatAttackState,planRepeatAttackUse} from './spellRepeatAttacks.js';
import {repeatAttackUseIntent,createRepeatAttackUseRequest,assertRepeatAttackUseCommand} from './spellRepeatAttackUse.js';
import {queueSpellOutcome} from './spellOutcomes.js';
import {getCombatActionBlockReason} from '../effects/combatRules.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState} from '../combat/actionEconomy.js';

const copy=structuredClone;
const key=token=>token?.spellForm?.originalActorKind&&token.spellForm.originalActorId?token.spellForm.originalActorKind+':'+token.spellForm.originalActorId:token?.linkedCharacterId?'characters:'+token.linkedCharacterId:token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';

export function repeatAttackActivationReplay({actor,actorKind='characters',actorId,declaration}={}){
 const intent=repeatAttackUseIntent(declaration),rows=(actorKind==='characters'?actor?.combat:actor?.spellcasting)?.spellRepeatAttacks;
 if(!Array.isArray(rows)||rows.length>16||rows.some(row=>!validRepeatAttackState(row)||row.sourceActorKey!==actorKind+':'+actorId)||new Set(rows.map(row=>row.id)).size!==rows.length)throw Error('The caster’s active spell list needs DM review.');
 const state=rows.find(row=>row.id===declaration.effectId);
 if(!state)return null;
 if(!validRepeatAttackState(state)||state.sourceActorKey!==actorKind+':'+actorId)throw Error('The saved active spell action needs DM review.');
 const prior=state.commands.find(command=>command.id===declaration.commandId);
 if(!prior)return null;
 if(prior.intent!==intent)throw Error('This saved action already used a different declaration.');
 return {alreadyApplied:true,requestId:prior.requestId};
}

// This reducer consumes fresh transaction-owned facts. Its caller remains
// responsible for authority, public visibility, charm-source reads, room scope
// and atomic persistence of the actor, turn ledger and public marker.
export function planRepeatAttackActivation({actor,actorKind='characters',actorId,declaration,sourceToken,target=null,effects=[],inactiveEffectIds=[],savedEconomy={},context={},userUid='',atMillis=Date.now(),random=Math.random}={}){
 if(!['characters','monsters'].includes(actorKind)||typeof actorId!=='string'||!actorId||!actor||actor.visibility==='dm')throw Error('Choose a public caster for this active spell action.');
 const intent=repeatAttackUseIntent(declaration),field=actorKind==='characters'?'combat':'spellcasting',before=actor[field]||{},rows=before.spellRepeatAttacks;
 if(!Array.isArray(rows)||rows.length>16||rows.some(state=>!validRepeatAttackState(state)||state.sourceActorKey!==actorKind+':'+actorId)||new Set(rows.map(state=>state.id)).size!==rows.length)throw Error('The caster’s active spell list needs DM review.');
 const state=rows.find(row=>row.id===declaration.effectId);if(!state)throw Error('This active spell was ended or replaced.');
 // Replay committed inputs before reading changed target/turn/clock facts. An
 // ended but retained state still acknowledges its earlier successful command.
 const replay=repeatAttackActivationReplay({actor,actorKind,actorId,declaration});if(replay)return replay;
 if(!sourceToken||sourceToken.id!==state.sourceTokenId||sourceToken.visibility==='dm'||key(sourceToken)!==state.sourceActorKey||context.mapId!==state.mapId)throw Error('The public caster or active spell map changed.');
 if((target?.id||'')!==(declaration.targetTokenId||'')||target?.visibility==='dm')throw Error('Choose the current public creature for this active spell attack.');
 const resource=state.profile.action==='bonus-action'?'bonus':'action',blocked=getCombatActionBlockReason({actor,token:sourceToken,effects,inactiveEffectIds,resource});if(blocked)throw Error(blocked);
 const requestId=target?'attack-'+declaration.commandId:'',plan=planRepeatAttackUse(state,{...declaration,requestId,target,actorState:before,context,intent});
 const next=copy(actor),nextState=next[field];nextState.spellRepeatAttacks[nextState.spellRepeatAttacks.findIndex(row=>row.id===state.id)]=plan.state;
 let economy=null;
 if(context.initiative?.combatActive){
  const synced=synchronizeActionEconomy(savedEconomy,context.initiative,sourceToken.id),hydrated=hydrateActorSpellTurnState(synced,before.spellTurnState,synced.turnKey);
  economy=applyActionEconomyCommand(hydrated,{type:'repeat-spell-attack',resource,actorUid:userUid,updatedAtMillis:atMillis});nextState.spellTurnState=toActorSpellTurnState(economy);
 }
 let request=null;
 if(target){request=createRepeatAttackUseRequest({state:plan.state,commandId:declaration.commandId,target,sourceToken,castingContext:context,createdAtMillis:atMillis,random});assertRepeatAttackUseCommand(request,plan.state);queueSpellOutcome(next,request,actorKind);}
 return {alreadyApplied:false,actor:next,economy,state:plan.state,request,requestId};
}
