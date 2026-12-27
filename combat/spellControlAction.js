import {readCombatEffectContext} from '../effects/combatEffects.js';
import {getCombatActionBlockReason} from '../effects/combatRules.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from './actionEconomy.js';
// Prepare only. The caller merges turn state into its final actor clone so
// same-actor effect cleanup cannot overwrite an action spent in this command.
export async function prepareSpellControlAction(transaction,{db,doc,roomCode,userUid,sourceActorKey,actor={},token={},room={}}){
 if(conditionActorKey(token)!==sourceActorKey||token.visibility==='dm'||token.collection==='dmTokens'||token.spellForm||actor.visibility==='dm'||actor.combat?.activeSpellForm||actor.spellcasting?.activeSpellForm)throw Error('Use the original public caster body to spend this spell-control action.');
 const context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns},effects=await readCombatEffectContext(transaction,{db,doc,roomCode,token,context}),blocked=getCombatActionBlockReason({actor,token,effects:effects.effects,inactiveEffectIds:effects.inactiveEffectIds,resource:'action'});if(blocked)throw Error(blocked);
 if(!context.initiative.combatActive)return {spellTurnState:null,write(){}};
 if(context.initiative.currentCombatantId!==token.id)throw Error('Use this spell control during the actual caster’s turn.');
 const state=sourceActorKey.startsWith('characters:')?actor.combat:actor.spellcasting,ref=doc(db,'rooms',roomCode,'combatTurns',token.id),snapshot=await transaction.get(ref),synced=synchronizeActionEconomy(snapshot.exists()?snapshot.data():{},context.initiative,token.id),hydrated=hydrateActorSpellTurnState(synced,state?.spellTurnState,synced.turnKey),economy=applyActionEconomyCommand(hydrated,{type:'controlled-spell',resource:'action',actorUid:userUid});
 return {spellTurnState:toActorSpellTurnState(economy),write(serverTimestamp){transaction.set(ref,{...toCombatTurnDocument(economy),updatedAt:serverTimestamp()});}};
}
