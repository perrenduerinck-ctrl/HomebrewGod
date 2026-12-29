import {readCombatEffectContext} from '../effects/combatEffects.js';
import {calculateEffectModifiers} from '../effects/effectModifiers.js';
import {createMovementTurnKey,readMovementModeSpeed,synchronizeMovementState} from '../combat/movementSystem.js';
import {takeInitialSpellDash} from './spellBonusDash.js';

export async function prepareInitialSpellDash(transaction,{db,doc,roomCode,userUid,request,room,actor,token,effectId}){
 const initiative=room.initiativeState||{},sameTurn=room.movementState?.movementTurnKey===createMovementTurnKey(initiative),mode=sameTurn?room.movementState.movementMode||'walk':'walk',context={worldTime:room.worldTime,initiative,spellTurns:room.spellTurns},effects=(await readCombatEffectContext(transaction,{db,doc,roomCode,token,context})).effects;
 const speed=calculateEffectModifiers({base:{speed:readMovementModeSpeed(token,mode)},effects}).speed,movement=synchronizeMovementState(room,initiative,{activeToken:token,baseSpeed:speed,recalculateSpeed:true});
 return takeInitialSpellDash(request,{room,actor,token,movement,byUid:userUid,effectId});
}
