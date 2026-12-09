import {validRepeatAttackProfile,repeatAttackPointDistance} from './spellRepeatAttacks.js';
import {captureForcedMovementScale} from './spellForcedMovement.js';

const finite=value=>typeof value==='number'&&Number.isFinite(value);
export function repeatAttackPlacementPoint(geometry,metrics,elevation){
 if(!captureForcedMovementScale(metrics||{})||!finite(geometry?.anchor?.x)||!finite(geometry?.anchor?.y)||!finite(elevation)||Math.abs(elevation)>10000)return null;
 const point={x:geometry.anchor.x/metrics.width*100,y:geometry.anchor.y/metrics.height*100,elevation};
 return point.x>=0&&point.x<=100&&point.y>=0&&point.y<=100?point:null;
}

// The caller supplies only publicly visible tokens. Candidate distance uses the
// same stored map scale and creature footprint as payment and later attacks.
// A different elevation remains selectable, with an explicit DM reach review.
export function repeatAttackPlacementCandidates(profile,{placement,metrics,tokens=[],sceneId='',floorId=''}={}){
 if(!validRepeatAttackProfile(profile)||!placement||!Array.isArray(tokens))return [];
 const scale=captureForcedMovementScale(metrics||{});if(!scale)return [];
 const candidates=[];
 for(const token of tokens){
  try{
   const distance=repeatAttackPointDistance({point:placement,scale,sceneId,floorId},token);
   if(distance.horizontalFeet>profile.reachFeet+1e-6)continue;
   candidates.push({id:token.id,name:String(token.name||'Creature'),type:'creature',center:{x:token.x/100*metrics.width,y:token.y/100*metrics.height},elevation:token.elevation,repeatAttackDistanceFeet:distance.horizontalFeet,repeatAttackElevationReview:distance.differentElevation});
  }catch{/* Unknown/private/object geometry is not a selectable public target. */}
 }
 return candidates;
}
