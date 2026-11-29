import {readCombatEffects} from './combatEffects.js';
import {calculateEffectModifiers} from './effectModifiers.js';
import {createMovementTurnKey,readMovementModeSpeed,synchronizeMovementState,movementStatesEqual,toRoomMovementFields} from '../combat/movementSystem.js';

// The DM persists the revised allowance; players retain the same narrow movement
// permissions and cannot change their own speed or erase distance already spent.
export async function synchronizeEffectMovement({db,doc,runTransaction,serverTimestamp,roomCode,userUid,areaSources=[],getCurrentScope=()=>({roomCode,userUid})}) {
 return runTransaction(db,async tx=>{
  const assertScope=()=>{const scope=getCurrentScope();if(scope.roomCode!==roomCode||scope.userUid!==userUid)throw new Error('The room or account changed.');};assertScope();
  const ref=doc(db,'rooms',roomCode),room=await tx.get(ref);if(!room.exists()||room.data().dmUid!==userUid)return null;
  const data=room.data(),initiative=data.initiativeState||{};if(!initiative.combatActive||!initiative.currentCombatantId)return null;
  const token=await tx.get(doc(db,'rooms',roomCode,'tokens',initiative.currentCombatantId));if(!token.exists())return null;
  const target={...token.data(),id:initiative.currentCombatantId},previous=data.movementState||{},mode=previous.movementTurnKey===createMovementTurnKey(initiative)?previous.movementMode||'walk':'walk';
  const effects=await readCombatEffects(tx,{db,doc,roomCode,token:target,context:{initiative,worldTime:data.worldTime||0,spellTurns:data.spellTurns},areaSources});
  const speed=calculateEffectModifiers({base:{speed:readMovementModeSpeed(target,mode)},effects}).speed;
  const next=synchronizeMovementState(data,initiative,{activeToken:target,baseSpeed:speed,recalculateSpeed:true});
  if(!movementStatesEqual(previous,next)){assertScope();tx.update(ref,{...toRoomMovementFields(next),updatedAt:serverTimestamp()});}
  return next;
 });
}
