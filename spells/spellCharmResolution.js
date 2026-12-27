import {reviewCharmTarget,charmSaveEffects} from './spellCharm.js';
import {validCharmRequest} from './spellCharmRequest.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
export function assertCharmStillActive(request,room={}){
 const start=request.castingContext?.worldTime,now=room.worldTime;
 if(!validCharmRequest(request)||!request.charm||!Number.isFinite(start)||start<0||!Number.isFinite(now)||now<start)throw Error('The original charm casting time needs DM review.');
 if(now>=start+request.charm.profile.durationSeconds)throw Error('The original charm duration ended. Dismiss this pending result and record any historical correction with the DM.');
}
export function assertCharmReview(request,targetId,review){
 const target=request.targets?.find(row=>row.tokenId===targetId),actorKey=target?.characterId?'characters:'+target.characterId:target?.monsterId?'monsters:'+target.monsterId:'';
 if(!validCharmRequest(request)||!request.charm||!plain(review)||review.version!==1||review.sourceActorKey!==request.sourceActorKey||review.sourceTokenId!==request.sourceTokenId||review.targetTokenId!==targetId||review.targetActorKey!==actorKey||typeof review.eligible!=='boolean'||typeof review.saveAdvantage!=='boolean'||typeof review.note!=='string'||!review.note.trim()||review.note.length>1000||!plain(review.facts)||Object.keys(review.facts).some(key=>!['casterSight','targetSight','hearing','fighting'].includes(key)))throw Error('Review the actual charm creature, senses and fighting facts before applying its condition.');
 for(const fact of Object.values(review.facts))if(!plain(fact)||Object.keys(fact).some(key=>!['value','source','reason'].includes(key))||typeof fact.value!=='boolean'||!['dm','condition'].includes(fact.source)||typeof fact.reason!=='string'||!fact.reason.trim()||fact.reason.length>1000)throw Error('The saved charm facts need DM review.');
 if(review.eligible&&(!review.facts.casterSight?.value||request.charm.profile.requiresTargetSight&&!review.facts.targetSight?.value||request.charm.profile.requiresTargetHearing&&!review.facts.hearing?.value||request.charm.profile.fightingSaveAdvantage&&typeof review.facts.fighting?.value!=='boolean')||review.saveAdvantage!==Boolean(review.facts.fighting?.value))throw Error('The saved charm sensory or fighting facts changed.');
 return review;
}
export async function readCharmTargetReview(transaction,{db,doc,roomCode,room,request,sourceActor,sourceToken,targetActor,targetToken,choice={},effectState=null,sourceEffectState=null}={}){
 if(!request.charm||choice.outcome==='skip')return null;assertCharmStillActive(request,room);
 const targetId=targetToken.id,saved=request.saveRolls?.[targetId]?.charmReview;
 if(request.saveRolls?.[targetId])assertCharmReview(request,targetId,saved);
 const note=choice.charmReviewNote??saved?.note;
 if(choice.charmReviewed!==true&&!saved||typeof note!=='string'||!note.trim()||note.length>1000)throw Error('Confirm the original charm situation and record a bounded DM review note.');
 const originalFacts=saved?Object.fromEntries(Object.entries(saved.facts).map(([key,fact])=>[key,{value:fact.value,reason:fact.reason}])):{};
 const context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns};
 effectState??=await readCombatEffectContext(transaction,{db,doc,roomCode,token:targetToken,context});
 sourceEffectState??=await readCombatEffectContext(transaction,{db,doc,roomCode,token:sourceToken,context});
 const review={...reviewCharmTarget(request.charm.profile,{actor:targetActor,token:targetToken,sourceActor,sourceToken,effects:effectState.effects,sourceEffects:sourceEffectState.effects,inactiveEffectIds:effectState.inactiveEffectIds,sourceInactiveEffectIds:sourceEffectState.inactiveEffectIds,choices:{...(choice.charmFacts??originalFacts),targetCreatureType:choice.targetCreatureType??saved?.creatureType??'',targetAbilityScore:choice.targetAbilityScore??saved?.intelligence??null}}),note:note.trim()};
 assertCharmReview(request,targetId,review);
 if(saved&&canonical(saved)!==canonical(review))throw Error('The original charm facts changed after its protected save. Retain the recorded roll and resolve a DM correction instead of changing its outcome.');
 return review;
}
export function charmSavingEffects(review){return review?.eligible?charmSaveEffects(review):[];}
