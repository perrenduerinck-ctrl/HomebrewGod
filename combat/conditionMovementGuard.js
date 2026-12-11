import {collectConditionSources,conditionActorKey,reviewFearMovement} from '../effects/conditionSourceRules.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {normalizeMovementMeasurement} from './movementSystem.js';
import {getTokenElevation} from '../battleMap/elevation.js';

export function reviewConditionMovement({token,conditions=[],tokens=[],command}={}){
 if(!conditions.some(row=>row.definitionId==='frightened'))return {blocked:false,needsReview:false};
 const measurement=normalizeMovementMeasurement(command?.measurement);
 if(!measurement)throw Error('Fear movement needs the map scale. Preview the movement again.');
 const point=position=>{
  if(!position||!['x','y'].every(key=>typeof position[key]==='number'&&Number.isFinite(position[key])&&position[key]>=0&&position[key]<=100))return null;
  return {x:position.x/100*measurement.viewportWidth/measurement.pixelsPerSquare*measurement.feetPerSquare,y:position.y/100*measurement.viewportHeight/measurement.pixelsPerSquare*measurement.feetPerSquare,z:getTokenElevation(position)};
 };
 const path=[point(command.startPosition),point(command.endPosition)];
 if(path.some(value=>!value))throw Error('Fear movement needs valid map positions. Preview the movement again.');
 if(path.some(value=>value.z!==getTokenElevation(token)))throw Error('The token elevation changed. Preview its movement again; change elevation with the DM before a horizontal move.');
 // The existing force button overrides a movement budget. It does not mean a
 // spell pushed the creature, and must not bypass voluntary fear restrictions.
 return reviewFearMovement({conditions,tokens,path,willing:true,sceneId:String(token?.sceneId||''),floorId:String(token?.floorId||''),positionFor:point});
}

export function assertConditionMovementAllowed(review){
 if(review.blocked)throw Error('Frightened: this voluntary path moves closer to a fear source. Choose another path.');
 if(review.needsReview)throw Error('The fear source or its position is unknown. Ask the DM to review the source in Effects before moving; no movement was spent.');
}

// Preview is best effort: stale or absent local source data is resolved by the
// canonical transaction. A known prohibited path is rejected immediately.
export function previewConditionMovement({actor={},token,effects=[],tokens=[],command}={}){
 const review=reviewConditionMovement({token,conditions:collectConditionSources({actor,token,effects}),tokens,command});
 if(review.blocked)assertConditionMovementAllowed(review);
 return review;
}

export async function prepareConditionMovementGuard(transaction,{db,doc,roomCode,token,command,context={},sourceTokenIds=[]}){
 const own=await readCombatEffectContext(transaction,{db,doc,roomCode,token,context}),conditions=own.conditionSources.filter(row=>row.definitionId==='frightened');
 if(!conditions.length)return;
 const tokens=new Map([[token.id,token]]);
 async function read(id){
  if(tokens.has(id)||typeof id!=='string'||!id||id.length>180||id.includes('/'))return;
  const snap=await transaction.get(doc(db,'rooms',roomCode,'tokens',id));
  if(snap.exists()&&snap.data().visibility!=='dm')tokens.set(id,{...snap.data(),id});
 }
 for(const row of conditions)await read(row.sourceId);
 const missing=conditions.filter(row=>row.sourceActorKey?.startsWith('characters:')&&conditionActorKey(tokens.get(row.sourceId))!==row.sourceActorKey);
 if(missing.length){
  if(!Array.isArray(sourceTokenIds)||sourceTokenIds.length>100)throw Error('Too many possible fear-source tokens. Ask the DM to review the source.');
  for(const id of sourceTokenIds)await read(id);
 }
 assertConditionMovementAllowed(reviewConditionMovement({token,conditions,tokens:[...tokens.values()],command}));
}
