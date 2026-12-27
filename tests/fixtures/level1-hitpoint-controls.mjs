import {levelOneMemory} from './level1-playability.mjs';
import {applySpellOutcome} from '../../spells/spellOutcomePersistence.js';
import {readCombatEffectContext} from '../../effects/combatEffects.js';
import {reviewHitPointPool} from '../../spells/spellHitPointPoolResolution.js';
export function levelOneHitPointMemory(spellId='sleep',{slotLevel=1}={}){
 const f=levelOneMemory(spellId,{slotLevel}),actor=f.read('characters','enemy');actor.creatureType='humanoid';actor.conditionImmunities=[];actor.magicalSleepImmune=false;
 f.read('tokens','target-token').x=20;const metrics={width:1000,height:1000,tokenPixels:50,pixelsPerSquare:50,feetPerSquare:5},geometry={shape:spellId==='sleep'?'sphere':'cone',anchor:{x:spellId==='sleep'?200:100,y:100},sizePixels:spellId==='sleep'?200:150,sizeFeet:spellId==='sleep'?20:15,directionRadians:0,angleDegrees:53.13,verticalBounds:{minFeet:-20,maxFeet:20}};
 const create=(extra={})=>f.create({target:{affectedTokens:[f.read('tokens','target-token')],geometry},areaMetrics:metrics,...extra});
 const pending=()=>f.read('characters','caster').combat.spellOutcomes.find(row=>row.id==='level1-cast');
 async function review(extra={}){const request=pending(),decisions={$spell:{poolReviewNote:'The DM confirmed the complete original area roster, current HP, sight and immunities.'},'target-token':{poolCanSee:'true'},...extra},targets=[];for(const target of request.targets){const token={...f.read('tokens',target.tokenId),id:target.tokenId},actor=token.linkedCharacterId?f.read('characters',token.linkedCharacterId):f.read('monsters',token.linkedMonsterId);const effectContext=await f.deps.runTransaction(f.deps.db,tx=>readCombatEffectContext(tx,{...f.deps,token,context:{worldTime:f.read().worldTime,initiative:f.read().initiativeState,spellTurns:f.read().spellTurns}}));targets.push({token,actor,effectContext});}const preview=reviewHitPointPool(request,targets,decisions,{requireConfirmation:false});decisions.$spell={...decisions.$spell,poolExpected:preview.snapshot,poolReviewed:true};return decisions;}
 const apply=async(extra={})=>applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'level1-cast',decisions:extra.decisions??(pending()?.status==='pending'?await review():{}),...extra});
 return {...f,geometry,metrics,create,pay:r=>f.pay(r||create()),pending,review,apply};
}
