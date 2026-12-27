import {allocateHitPointPool,hitPointPoolEligibility} from './spellHitPointPool.js';
import {validHitPointPoolRequest} from './spellHitPointPoolRequest.js';
import {getHealingTargetHp} from './spellHealingEligibility.js';
import {conditionEffects} from '../effects/combatRules.js';
import {conditionEffectMatchesToken} from '../effects/conditionSourceRules.js';
import {getEffectExpirationReason} from '../effects/effectDuration.js';
import {savingThrowRequestFingerprint} from '../combat/savingThrowEvents.js';
import {prepareSpellTurnExpiry,spellTurnExpiryReason} from '../combat/spellTurnClock.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const kinds=new Set('aberration beast celestial construct dragon elemental fey fiend giant humanoid monstrosity ooze plant undead'.split(' '));
const bool=value=>value==='true'?true:value==='false'?false:typeof value==='boolean'?value:undefined;
export function assertHitPointPoolStillActive(request,room){
 const start=request.castingContext?.worldTime,seconds=request.hitPointPool.profile.ending==='damage-or-wake-action'?60:6;
 if(!Number.isFinite(start)||!Number.isFinite(room.worldTime)||room.worldTime<start)throw Error('The original pool casting time needs DM review.');
 const condition=request.conditions.find(row=>row.id===request.hitPointPool.profile.conditionId),expiry=prepareSpellTurnExpiry(request,condition,request.targets[0]||{}),reason=expiry?spellTurnExpiryReason(expiry,{worldTime:room.worldTime,initiative:room.initiativeState,spellTurns:room.spellTurns},{expiresAtWorldTime:start+seconds}):room.worldTime>=start+seconds?'world-time-expired':'';
 if(reason)throw Error('The original condition-pool duration ended. Dismiss this pending result and record any historical correction with the DM.');
}
function reviewedBoolean(known,choice,label){const selected=bool(choice);if(typeof known==='boolean'){if(selected!==undefined&&selected!==known)throw Error('The known '+label+' changed. Review this creature again.');return known;}return selected;}
function immunities(actor,token){
 const inputs=[actor.conditionImmunities,actor.combat?.conditionImmunities,actor.defenses?.conditionImmunities,token.conditionImmunities],declared=inputs.filter(value=>Array.isArray(value)||typeof value==='string');
 if(!declared.length)return null;const values=declared.flatMap(value=>Array.isArray(value)?value:value.split(','));if(values.some(value=>typeof value!=='string'))return null;return values.map(value=>value.trim().toLowerCase());
}
export function hitPointPoolTargetReview(request,{token,actor={},effectContext={}},choice={}){
 if(!validHitPointPoolRequest(request)||!request.hitPointPool)throw Error('Review the saved condition pool.');
 if(!token||token.visibility==='dm'||actor.visibility==='dm'||token.spellForm||token.type==='object'||token.sourceType==='object'||token.linkedObjectId||!token.linkedCharacterId&&!token.linkedMonsterId&&!token.linkedMonster?.id)throw Error('Use a linked public creature in its current body for this pool. Unusual or private bodies need a recorded DM resolution.');
 if(bool(choice.poolInArea)===false){const hp=getHealingTargetHp(actor,token),eligibility={eligible:false,needsReview:false,reason:'DM confirmed this candidate is outside the original affected area.'},row={tokenId:token.id,characterId:token.linkedCharacterId||'',monsterId:token.linkedMonsterId||token.linkedMonster?.id||'',currentHp:hp.currentHp,eligibility};return {row,facts:{inArea:false},conditionImmune:false,snapshot:{tokenId:token.id,characterId:row.characterId,monsterId:row.monsterId,currentHp:hp.currentHp,x:token.x??null,y:token.y??null,elevation:token.elevation??token.elevationFeet??0,sceneId:String(token.sceneId||''),floorId:String(token.floorId||''),facts:{inArea:false},conditionImmune:false,immuneBudget:'',eligibility}};}
 const hp=getHealingTargetHp(actor,token),effects=(effectContext.effects||[]).filter(effect=>conditionEffectMatchesToken(effect,token)&&(!effectContext.context||!getEffectExpirationReason(effect,effectContext.context))),conditions=new Set([...conditionEffects(actor,token,{inactiveEffectIds:effectContext.inactiveEffectIds||[]}),...effects].filter(effect=>effect.type==='condition').map(effect=>effect.definitionId||effect.id)),immune=immunities(actor,token);
 const raw=Object.hasOwn(actor,'creatureType')?actor.creatureType:actor.type?.type??(typeof actor.type==='string'&&kinds.has(actor.type)?actor.type:actor.species?.creatureType??token.creatureType),knownType=kinds.has(raw)?raw:undefined,chosenType=kinds.has(choice.poolCreatureType)?choice.poolCreatureType:undefined;
 if(knownType&&chosenType&&knownType!==chosenType)throw Error('The creature type changed. Review its pool eligibility again.');
 const knownSleep=typeof actor.magicalSleepImmune==='boolean'?actor.magicalSleepImmune:typeof actor.species?.magicalSleepImmune==='boolean'?actor.species.magicalSleepImmune:typeof token.magicalSleepImmune==='boolean'?token.magicalSleepImmune:undefined;
 const facts={inArea:true,creatureType:knownType??chosenType,unconscious:conditions.has('unconscious')?true:hp.currentHp===0?reviewedBoolean(undefined,choice.poolUnconscious,'unconscious state'):false,charmImmune:reviewedBoolean(immune?immune.includes('charmed'):undefined,choice.poolCharmImmune,'charm immunity'),magicalSleepImmune:reviewedBoolean(knownSleep,choice.poolMagicalSleepImmune,'magical-sleep immunity'),canSee:reviewedBoolean(conditions.has('blinded')?false:undefined,choice.poolCanSee,'sight')};
 let eligibility=hitPointPoolEligibility(request.hitPointPool.profile,facts);
 const conditionImmune=immune?.includes(request.hitPointPool.profile.conditionId)||choice.conditionStatus==='immune';
 if(eligibility.eligible===true&&conditionImmune){if(!['exclude','count'].includes(choice.poolImmuneBudget))throw Error('This creature is immune to '+request.hitPointPool.profile.conditionId+'. Record whether its HP counts or it is excluded by the DM ruling.');eligibility={eligible:choice.poolImmuneBudget==='count',needsReview:false,reason:choice.poolImmuneBudget==='count'?'DM counts this creature’s HP; its condition immunity prevents the effect.':'DM excludes this condition-immune creature from the pool.'};}
 const row={tokenId:token.id,characterId:token.linkedCharacterId||'',monsterId:token.linkedMonsterId||token.linkedMonster?.id||'',currentHp:hp.currentHp,eligibility};
 return {row,facts,conditionImmune:Boolean(conditionImmune),snapshot:{tokenId:token.id,characterId:row.characterId,monsterId:row.monsterId,currentHp:hp.currentHp,x:token.x??null,y:token.y??null,elevation:token.elevation??token.elevationFeet??0,sceneId:String(token.sceneId||''),floorId:String(token.floorId||''),facts:Object.fromEntries(Object.entries(facts).map(([key,value])=>[key,value??null])),conditionImmune:Boolean(conditionImmune),immuneBudget:choice.poolImmuneBudget||'',eligibility}};
}
export function reviewHitPointPool(request,targets,decisions={}, {requireConfirmation=true}={}){
 if(!validHitPointPoolRequest(request)||!request.hitPointPool)throw Error('Review the saved hit-point condition pool.');
 if(!Array.isArray(targets)||targets.length!==request.targets.length||targets.some((target,index)=>target.token?.id!==request.targets[index].tokenId))throw Error('Review every original pool target in its saved order.');
 const reviewed=targets.map(target=>hitPointPoolTargetReview(request,target,decisions[target.token.id]||{})),eligible=reviewed.filter(value=>value.row.eligibility.eligible),ranked=eligible.filter(value=>String(decisions[value.row.tokenId]?.poolRank??'').trim()!=='');
 let tieOrder=[];if(ranked.length){if(ranked.length!==eligible.length)throw Error('Enter a tie priority for every eligible creature, or clear every priority.');const ranks=ranked.map(value=>Number(decisions[value.row.tokenId].poolRank));if(ranks.some(value=>!Number.isInteger(value)||value<1||value>24)||new Set(ranks).size!==ranks.length)throw Error('Use different whole-number pool priorities from 1 to 24.');tieOrder=ranked.sort((a,b)=>Number(decisions[a.row.tokenId].poolRank)-Number(decisions[b.row.tokenId].poolRank)).map(value=>value.row.characterId?'characters:'+value.row.characterId:'token:'+value.row.tokenId);}
 const unknown=reviewed.find(value=>value.row.eligibility.needsReview);if(unknown)throw Error((targets.find(target=>target.token.id===unknown.row.tokenId)?.token.name||unknown.row.tokenId)+': '+unknown.row.eligibility.reason);
 const plan=allocateHitPointPool(request.hitPointPool,reviewed.map(value=>value.row),{tieOrder}),snapshot={version:1,targets:reviewed.map(value=>value.snapshot),tieOrder},choice=decisions.$spell||{};
 if(requireConfirmation&&(choice.poolReviewed!==true||typeof choice.poolReviewNote!=='string'||!choice.poolReviewNote.trim()||choice.poolReviewNote.length>600))throw Error('Confirm the complete area roster and record the actual eligibility/geometry ruling.');
 if(requireConfirmation&&canonical(choice.poolExpected)!==canonical(snapshot))throw Error('The pool targets, HP, eligibility or tie order changed. Review the updated pool before applying it.');
 return {plan,snapshot,targets:reviewed,note:String(choice.poolReviewNote||'').trim()};
}
export function hitPointPoolResultRows(room={}){
 const rows=room.spellHitPointPoolResults??[];
 if(!Array.isArray(rows)||rows.length>128||rows.some(row=>row?.version!==1||typeof row.id!=='string'||!/^((characters|monsters):[^/]{1,180})$/.test(row.sourceActorKey||'')||!/^[a-f0-9]{64}$/.test(row.requestFingerprint||'')||!Number.isFinite(row.retainUntilWorldTime)||!plain(row.review)||row.review.version!==1||!Array.isArray(row.review.targets)||row.review.targets.length>24||!plain(row.plan)||row.plan.version!==1||!Array.isArray(row.plan.allocations)||row.plan.allocations.length>24||!Number.isSafeInteger(row.plan.total)||!Number.isSafeInteger(row.plan.spent)||!Number.isSafeInteger(row.plan.remaining)||row.plan.total<0||row.plan.spent<0||row.plan.remaining<0||row.plan.total!==row.plan.spent+row.plan.remaining||typeof row.byUid!=='string')||new Set(rows.map(row=>row.sourceActorKey+':'+row.id)).size!==rows.length)throw Error('The saved pool result history needs DM review.');return rows;
}
export async function captureHitPointPoolResult(room,request,sourceActorKey,review,userUid){
 const prior=hitPointPoolResultRows(room);if(prior.some(row=>row.id===request.id&&row.sourceActorKey===sourceActorKey))throw Error('This pool already has a protected DM result. It cannot be applied again.');
 if(!Number.isFinite(room.worldTime))throw Error('Confirm campaign time before resolving this pool.');
 const keep=row=>row.retainUntilWorldTime>room.worldTime,history=prior.filter(row=>!keep(row)).slice(-32),active=prior.filter(keep),receipt={version:1,id:request.id,spellName:request.spellName,sourceActorKey,requestFingerprint:await savingThrowRequestFingerprint(request),retainUntilWorldTime:request.castingContext.worldTime+(request.hitPointPool.profile.ending==='damage-or-wake-action'?60:6),review:structuredClone(review.snapshot),plan:structuredClone(review.plan),note:review.note,byUid:userUid,atMillis:Date.now()};
 const size=rows=>new TextEncoder().encode(JSON.stringify(rows)).length;
 while(history.length&&(history.length+active.length+1>128||size([...history,...active,receipt])>300000))history.shift();
 const rows=[...history,...active,receipt];
 if(rows.length>128||new TextEncoder().encode(JSON.stringify(rows)).length>300000)throw Error('Resolve or expire existing condition pools before adding more saved results.');return rows;
}
