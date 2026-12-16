import {cloneFirestoreData} from '../shared/firestoreData.js';
import {saveRepeatAttackRollReceipt} from '../spells/spellRepeatAttackMarkers.js';
import {getSpellRequestWardTag} from '../spells/spellBehaviorPresets.js';
import {runActorTransaction} from './actorTransaction.js';
import {reactionWindows,validReactionWindow,validReactionChoice,reactionEventSignature,addReactionWindow,recalculateReactionAttack} from './reactionWindows.js';
import {readReactionEvent} from './reactionWindowPersistence.js';
import {getReactionDefenseOptions,payReactionDefense} from './reactionDefenses.js';
import {readCombatEffects} from '../effects/combatEffects.js';
import {getAttackRollContext} from './attackRolls.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {prepareEffectDuration} from '../effects/effectDuration.js';
import {captureSpellTurnAnchor,prepareSpellTurnExpiry} from './spellTurnClock.js';
import {synchronizeReactionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from './actionEconomy.js';
const state=(a,k)=>k==='characters'?(a.combat||={}):(a.spellcasting||={});
const split=key=>{const i=key.indexOf(':');return {kind:key.slice(0,i),id:key.slice(i+1)};};
export async function resolveReactionDefense(d) {
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceKind,sourceActorId,windowId,optionKey,choiceId=''}=d;
 if(!['characters','monsters'].includes(sourceKind)||!sourceActorId)throw new Error('Select the paused attacker.');
 const scope=()=>{const s=d.getCurrentScope?.()||{roomCode,userUid};if(s.roomCode!==roomCode||s.userUid!==userUid)throw new Error('The room or account changed.');};
 return runActorTransaction({...d},async(tx,capture)=>{
  scope();const roomRef=doc(db,'rooms',roomCode),roomSnap=await tx.get(roomRef);
  if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw new Error('Only the current room DM can resolve a defensive spell.');
  const room=cloneFirestoreData(roomSnap.data()),window=reactionWindows(room).find(w=>w?.id===windowId);
  if(!validReactionWindow(window)||window.sourceKind!==sourceKind||window.sourceActorId!==sourceActorId)throw new Error('This reaction window is unavailable.');
  if(window.status!=='open')return {alreadyResolved:true,window};
  const event=await readReactionEvent(tx,d,room,window);capture(event.snap);if(event.changed)throw new Error('The turn, map, creature or recorded hit changed. Review the reaction without spending a spell.');
  const p=split(window.targetActorKey);if(!['characters','monsters'].includes(p.kind)||!p.id)throw new Error('A linked reacting creature is required.');
  const same=window.targetActorKey===sourceKind+':'+sourceActorId,reactorRef=same?event.ref:doc(db,'rooms',roomCode,p.kind,p.id),reactorSnap=same?event.snap:await tx.get(reactorRef);
  if(!reactorSnap.exists())throw new Error('The reacting creature is unavailable.');
  const reactor=same?event.actor:cloneFirestoreData(reactorSnap.data()),oldState=state(reactor,p.kind);
  let choice=null;
  if(choiceId){choice=(Array.isArray(oldState.reactionChoices)?oldState.reactionChoices:[]).find(c=>c?.id===choiceId);if(!choice||choice.status!=='pending')throw new Error('This reaction request was cancelled or already resolved.');if(!validReactionChoice(choice)||choice.decision!=='cast-defense'||choice.optionKey!==optionKey||choice.windowId!==window.id||choice.targetActorKey!==window.targetActorKey||choice.targetTokenId!==window.targetTokenId||choice.requesterUid!==reactor.ownerUid||choice.requesterUid!==event.to.ownerUid)throw new Error('The defensive reaction requester or selected resource changed.');}
  const initiative=room.initiativeState||{};if(!initiative.combatActive)throw new Error('Start initiative to track this defensive reaction and its duration.');
  const economyRef=doc(db,'rooms',roomCode,'combatTurns',window.targetTokenId),economySnap=await tx.get(economyRef),turnKey=[initiative.roundNumber,initiative.turnCounter,initiative.currentCombatantId].join(':');
  const context={initiative,worldTime:Number(room.worldTime)||0,spellTurns:room.spellTurns},effects=await readCombatEffects(tx,{db,doc,roomCode,token:event.to,context}),option=getReactionDefenseOptions({actor:reactor,kind:p.kind,token:event.to,effects}).find(o=>o.key===optionKey);
  if(!option)throw new Error('That defensive spell or resource is no longer available.');
  const economy=hydrateActorSpellTurnState(synchronizeReactionEconomy(economySnap.exists()?economySnap.data():{},initiative,window.targetTokenId),oldState.spellTurnState,turnKey);
  if(!economy.combatActive)throw new Error('Add the reacting creature to initiative before tracking its reaction.');
  const spent=applyActionEconomyCommand(economy,{type:'spell',resource:'reaction',spellLevel:Math.max(0,Number(option.spell.level)||0),castingKind:'reaction',actorUid:userUid,updatedAtMillis:Date.now()});
  if(window.trigger==='ward'&&option.profile.wardTag!==getSpellRequestWardTag(event.request))throw new Error('This defense does not protect against these projectiles.');
  const before=event.request.attackRolls?.[window.unitId],currentAc=getAttackRollContext({target:reactor,targetToken:event.to,targetEffects:effects}).armorClass;
  if(window.trigger!=='ward'&&before.external!==true&&before.armorClass!==currentAc)throw new Error('The target defenses changed after this attack was rolled. Record a DM adjustment before spending this spell.');
  const nextReactor=payReactionDefense(reactor,p.kind,option),nextState=state(nextReactor,p.kind),nextSource=same?nextReactor:event.actor,request=state(nextSource,sourceKind).spellOutcomes.find(r=>r.id===window.requestId);
  const record=createReactionDefenseEffect({room,window,option,reactingToken:event.to,actorKind:p.kind,actorId:p.id,roomCode,userUid});
  const armorClass=getAttackRollContext({target:nextReactor,targetToken:event.to,targetEffects:[...effects,record]}).armorClass,reason=option.spell.name+' resolved using '+option.resourceLabel+'; reaction spent.';
  if(window.trigger!=='ward')request.attackRolls[window.unitId]=recalculateReactionAttack(before,{armorClass,externalOutcome:d.externalOutcome,reason});
  // Several projectile attacks may have been recorded before approval. Apply
  // this defense to all saved hits on this creature, preserving every die.
  if(window.trigger!=='ward'){
   const targetIds=new Set(request.targets.filter(t=>(t.characterId?'characters:'+t.characterId:t.monsterId?'monsters:'+t.monsterId:'')===window.targetLinkKey).map(t=>t.tokenId));
   for(const unit of request.units.length?request.units:request.targets.map(t=>({id:t.tokenId,targetId:t.tokenId}))){
    if(unit.id===window.unitId||!targetIds.has(unit.targetId))continue;const prior=request.attackRolls?.[unit.id];if(!prior||!['hit','critical'].includes(prior.outcome))continue;
    if(prior.external||prior.armorClass!==currentAc)throw new Error('Another saved attack on this creature needs a DM review before applying the defense. No spell use was spent.');
    const revised=recalculateReactionAttack(prior,{armorClass,reason});request.attackRolls[unit.id]=revised;
    const receipt={...structuredClone(window),id:window.id+'-'+unit.id,unitId:unit.id,targetTokenId:unit.targetId,status:'closed',rollSignature:reactionEventSignature({...request,attackRolls:{...request.attackRolls,[unit.id]:prior}},unit.id),finalRollSignature:reactionEventSignature(request,unit.id),createdAtMillis:Date.now(),resolution:{decision:'shared-defense',reason,resolvedByUid:userUid,resolvedAtMillis:Date.now(),spellId:option.spell.id,spellName:option.spell.name,effectId:record.id,armorClass}};
    const added=addReactionWindow(room,receipt);room.reactionWindows=added.rows;
   }
  }
  nextState.effectConditions={...nextState.effectConditions,[record.id]:'spell-buff'};nextState.spellTurnState=toActorSpellTurnState(spent,turnKey);
  if(choice){const saved=nextState.reactionChoices.find(c=>c.id===choiceId);saved.status='resolved';saved.resolvedAtMillis=Date.now();}
  window.status='closed';window.finalRollSignature=reactionEventSignature(request,window.unitId,window.trigger,window.targetTokenId);window.resolution={decision:'cast-defense',reason,resolvedByUid:userUid,resolvedAtMillis:Date.now(),spellId:option.spell.id,spellName:option.spell.name,...(window.trigger==='ward'?{wardTag:option.profile.wardTag}:{}),optionKey,payment:{...option.selection,atWill:option.atWill,label:option.resourceLabel},effectId:record.id,armorClass,...(choice?{choiceId,requestedByUid:choice.requesterUid}:{})};
  const repeatMarkers=await saveRepeatAttackRollReceipt(room,request);
  scope();tx.update(event.ref,{[sourceKind==='characters'?'combat':'spellcasting']:state(nextSource,sourceKind),...(same&&p.kind==='characters'?{magic:nextReactor.magic||{},...(nextReactor.featMechanics?{featMechanics:nextReactor.featMechanics}:{})}:{}),revision:(Number(event.snap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  if(!same)tx.update(reactorRef,{[p.kind==='characters'?'combat':'spellcasting']:nextState,...(p.kind==='characters'?{magic:nextReactor.magic,...(nextReactor.featMechanics?{featMechanics:nextReactor.featMechanics}:{})}:{}),revision:(Number(reactorSnap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  tx.update(doc(db,'rooms',roomCode,'tokens',window.targetTokenId),{effectConditions:{...event.to.effectConditions,[record.id]:'spell-buff'},updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  tx.set(doc(db,'rooms',roomCode,'effects',record.id),{...serializeEffectInstance(record),updatedAt:serverTimestamp()});tx.set(economyRef,{...toCombatTurnDocument(spent),updatedAt:serverTimestamp()});tx.update(roomRef,{reactionWindows:room.reactionWindows,...(repeatMarkers?{spellRepeatAttackMarkers:repeatMarkers}:{}),updatedAt:serverTimestamp()});return {alreadyResolved:false,window,roll:request.attackRolls?.[window.unitId]||null,effect:record};
 });
}

export function createReactionDefenseEffect({room,window,option,reactingToken,actorKind,actorId,roomCode,userUid,now=Date.now}){
 if(!['characters','monsters'].includes(actorKind)||window.targetActorKey!==actorKind+':'+actorId||reactingToken?.id!==window.targetTokenId||reactingToken.visibility==='dm')throw Error('Review the actual reacting creature before creating its defense.');
 const context={initiative:room.initiativeState||{},worldTime:Number(room.worldTime)||0,spellTurns:room.spellTurns};
  const anchor=captureSpellTurnAnchor({turnTimingVersion:1,sourceActorKey:window.targetActorKey,sourceTokenId:reactingToken.id,targets:[{tokenId:reactingToken.id,...(actorKind==='characters'?{characterId:actorId}:{monsterId:actorId})}],castingContext:context},room,window.targetActorKey),expiry=prepareSpellTurnExpiry(anchor,{duration:option.profile.duration},anchor.targets[0]);
  const record=normalizeEffectInstance({id:'defense-'+window.id,definitionId:'spell-buff',type:'buff',name:option.spell.name,roomCode,sourceId:reactingToken.id,targetTokenId:reactingToken.id,targetCharacterId:actorKind==='characters'?actorId:'',createdByUid:userUid,createdAtMillis:now(),modifiers:[{kind:'ac',mode:'bonus',value:option.profile.armorClassBonus}],duration:{...prepareEffectDuration({mode:option.profile.duration,expiresAtWorldTime:context.worldTime+6},{...context,sourceTokenId:reactingToken.id,targetTokenId:reactingToken.id}),...(expiry?{expiresAtTurnCounter:null}:{})},spell:{...(option.profile.wardTag?{wardTags:[option.profile.wardTag]}:{}),id:option.spell.id,castId:'reaction-'+window.id,targetActorKey:window.targetActorKey,sourceActorKey:window.targetActorKey,...(expiry?{turnExpiry:expiry}:{})}});
 return record;
}
