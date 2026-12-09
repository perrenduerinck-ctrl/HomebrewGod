import {validRepeatAttackCapture} from './spellRepeatAttackCapture.js';
import {validRepeatAttackState,repeatAttackIdentity,settleRepeatAttackCast} from './spellRepeatAttacks.js';

const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const signature=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const point=token=>({x:Number(token.x),y:Number(token.y),elevation:Number(token.elevation??0)});
export function nextRepeatAttackRoomRevision(room={}){const revision=room.spellRepeatAttackRevision??0;if(!Number.isSafeInteger(revision)||revision<0||revision>=Number.MAX_SAFE_INTEGER)throw Error('The room’s placed-weapon revision needs DM review.');return revision+1;}
export function repeatAttackReviewFacts(tokens=[]){return tokens.map(token=>({tokenId:token.id,characterId:token.linkedCharacterId||'',monsterId:token.linkedMonsterId||token.linkedMonster?.id||'',formId:token.spellForm?.id||'',sceneId:String(token.sceneId||''),floorId:String(token.floorId||''),...point(token),sizeCategory:String(token.sizeCategory||token.creatureSize||'medium').toLowerCase()}));}
export function reviewInitialRepeatAttack(request,decision={},tokens=[]){
 if(!request.repeatAttack)return null;
 if(!validRepeatAttackCapture(request))throw Error('Review the original placed-weapon definition before applying results.');
 const capture=request.repeatAttack,state=capture.state,facts=repeatAttackReviewFacts(tokens),changed=signature(facts)!==signature(capture.initialTargets),vertical=capture.initialTargets.some(target=>target.elevation!==state.initialPoint.elevation),sight=state.profile.placementRequiresSight,note=typeof decision.repeatContextReview==='string'?decision.repeatContextReview.trim():'';
 if(note.length>500)throw Error('Keep the placed-weapon context review within 500 characters.');
 if(sight&&decision.repeatPlacementSightReviewed!==true)throw Error('Confirm the original weapon placement was visible to its caster.');
 if(vertical&&decision.repeatElevationReviewed!==true)throw Error('Review the original weapon and creature’s vertical reach.');
 if(changed&&decision.repeatChangedTargetReviewed!==true)throw Error('The initial weapon target moved or changed. Review the original attack context.');
 if((sight||vertical||changed)&&(!note||signature(decision.repeatTargetFacts)!==signature(facts)))throw Error('Record the current placed-weapon facts and a fresh DM context note.');
 return {version:1,placementSightReviewed:sight,elevationReviewed:vertical,changedTargetReviewed:changed,contextReview:note,targetFacts:facts};
}

// Mutate the transaction-owned caster clone only. Initial damage and this state
// transition must share one commit; a later/replaced weapon is never resurrected.
export function settleInitialRepeatAttack(actorState,request,{status='applied',worldTime,review=null,byUid='',atMillis=Date.now()}={}){
 if(!request.repeatAttack)return null;
 if(!validRepeatAttackCapture(request))throw Error('The pending placed-weapon definition needs DM review.');
 const captured=request.repeatAttack.state,rows=actorState.spellRepeatAttacks;
 if(!Array.isArray(rows)||rows.length>16||rows.some(row=>!validRepeatAttackState(row)||row.sourceActorKey!==captured.sourceActorKey)){
  if(status==='dismissed')return {status:'dismissed-needs-state-review',effectId:captured.id,byUid,atMillis};
  throw Error('The caster’s placed-weapon list needs DM review.');
 }
 const index=rows.findIndex(row=>row.id===captured.id);
 if(index<0)return {status:'replaced-before-resolution',effectId:captured.id,byUid,atMillis};
 const current=rows[index];if(repeatAttackIdentity(current)!==repeatAttackIdentity(captured)||current.status==='active')throw Error('The original pending weapon changed before its results were applied.');
 const at=status==='dismissed'?Math.max(captured.startedAtWorldTime,Number.isFinite(worldTime)?worldTime:captured.startedAtWorldTime):worldTime,result=settleRepeatAttackCast(current,captured,{status,worldTime:at});rows[index]=result.state;
 return {status:result.state.status,effectId:captured.id,...(review?{review}:{}),byUid,atMillis};
}
