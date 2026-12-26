import {readCombatEffectContext} from '../effects/combatEffects.js';
import {CORE_CONDITION_DEFINITIONS} from '../effects/effectRegistry.js';
import {getCombatActionBlockReason} from '../effects/combatRules.js';
import {getHealingTargetHp,isKnownDeadCreature} from './spellHealingEligibility.js';
import {synchronizeReactionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toCombatTurnDocument} from '../combat/actionEconomy.js';
import {validReactionMovementCapture,reviewReactionSpellMovement,assertReactionMovementReview} from './spellReactionMovement.js';

const link=token=>token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId||token.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
const samePosition=(a,b)=>['x','y','elevation'].every(key=>Number.isFinite(Number(a?.[key]))&&Math.abs(Number(a[key])-Number(b?.[key]??(key==='elevation'?0:NaN)))<.000001);
const stale=message=>Object.assign(Error(message),{code:'spell-reaction-movement-review-stale'});

// Called after this spell's damage has been applied to the in-transaction body.
// Return the turn-ledger write for the caller's final commit; never write before
// the other target/effect reads. DM route decisions remain in the saved result.
export async function prepareReactionSpellMovement(tx,{db,doc,roomCode,userUid,room,request,entry,actor,logicalActor=actor,before={actor,logicalActor,token:entry.token},decision={},context={},inactiveEffectIds=[],objectCache=new Map()}={}){
 if(!validReactionMovementCapture(request))throw Error('Review this saved reaction-movement spell before applying results.');
 const hp=getHealingTargetHp(actor,entry.token).currentHp,manual=decision.forcedMoveAction==='manual';
 const noMovement=reason=>({result:{version:3,status:'ineligible',reactionSpent:false,distanceFeet:0,reason,opportunityAttacks:'not-triggered'}});
 if(isKnownDeadCreature(actor,entry.token)||isKnownDeadCreature(logicalActor,entry.token)||hp===0&&!entry.token.spellForm)return noMovement('The creature cannot react after this damage because it is unconscious or dead.');
 if(hp===null||hp<0||entry.token.spellForm&&!manual)throw Error('Resolve this unknown or transformed body with the DM before its reaction movement.');
 const current={...entry.token,id:entry.id},effectContext=await readCombatEffectContext(tx,{db,doc,roomCode,token:current,context,areaSources:context.randomMovementAreaSources||[]});
 const allEffects=effectContext.effects.filter(effect=>!CORE_CONDITION_DEFINITIONS.includes(effect)),effects=allEffects.filter(effect=>!inactiveEffectIds.includes(effect.id));
 const inactive=[...new Set([...effectContext.inactiveEffectIds,...inactiveEffectIds])].filter(id=>!effects.some(effect=>effect.id===id));
 const blocked=getCombatActionBlockReason({actor:logicalActor,token:current,effects,inactiveEffectIds:inactive,resource:'reaction'});
 if(blocked)return noMovement(blocked);
 const initiative=room.initiativeState||{},reason=String(decision.forcedMoveReason||'').trim();
 if(manual&&(!reason||reason.length>500||decision.forcedMoveConfirmed!==true))throw Error('Confirm the actual safe route, opportunity attacks and a recorded DM movement resolution.');
 const cast=request.castingContext||{},castTurn=cast.initiative||{},turnChanged=castTurn.combatActive!==true||Number(castTurn.turnCounter)!==Number(initiative.turnCounter)||castTurn.currentCombatantId!==initiative.currentCombatantId||Number(cast.worldTime)!==Number(room.worldTime);
 if(!request.forcedMovement){if(!manual)throw Error('This older cast has no captured reaction movement. Record the actual reaction and route with the DM.');return {result:{version:3,legacy:true,status:'manual',reactionSpent:'dm-reviewed',distanceFeet:0,reason,opportunityAttacks:'dm-reviewed',originalOrigin:null}};}
 if(initiative.combatActive!==true||turnChanged){
  if(!manual)throw Error(initiative.combatActive===true?'The cast turn or campaign time changed. Record the original reaction and actual route with the DM; the current reaction cannot pay for an older cast.':'Start initiative to track the target reaction, or record the actual out-of-combat reaction and movement with the DM.');
  return {result:{version:3,status:'manual',reactionSpent:'dm-reviewed',distanceFeet:0,reason,opportunityAttacks:'dm-reviewed',originalOrigin:request.forcedMovement.origin}};
 }
 const economyRef=doc(db,'rooms',roomCode,'combatTurns',entry.id),economySnap=await tx.get(economyRef),actorState=logicalActor.combat||logicalActor.spellcasting||{},turnKey=[initiative.roundNumber,initiative.turnCounter,initiative.currentCombatantId].join(':'),economy=hydrateActorSpellTurnState(synchronizeReactionEconomy(economySnap.exists()?economySnap.data():{},initiative,entry.id),actorState.spellTurnState,turnKey);
 if(!economy.combatActive)throw Error('Add this actual creature to initiative before tracking its reaction movement, or resolve the encounter with the DM.');
 if(!economy.reactionAvailable)return noMovement('This creature has already used its reaction; the damage applies without movement.');
 const paid=applyActionEconomyCommand(economy,{type:'spell-forced-reaction',resource:'reaction',actorUid:userUid,updatedAtMillis:Date.now()});
 const cost={ref:economyRef,value:toCombatTurnDocument(paid)},receipt={version:3,reactionSpent:true,reactionTurnKey:paid.turnKey,opportunityAttacks:'dm-reviewed',originalOrigin:request.forcedMovement.origin};
 if(manual)return {economy:cost,result:{...receipt,status:'manual',distanceFeet:0,reason}};
 const capture=request.forcedMovement,snapshot=decision.forcedMoveSnapshot;
 if(decision.forcedMoveAction!=='move'||decision.forcedMoveConfirmed!==true||!capture.origin||!capture.scale||!snapshot?.reactionReview)throw Error('Preview and confirm the safe reaction route and opportunity attacks, or record a DM route resolution.');
 if(!samePosition(snapshot.from,entry.token)||String(snapshot.formId||'')!==String(entry.token.spellForm?.id||'')||snapshot.linkKey!==link(entry.token))throw stale('The reacting target moved or changed body. Preview its safe route again.');
 if(!Array.isArray(snapshot.objectRefs)||snapshot.objectRefs.length>300||new Set(snapshot.objectRefs.map(row=>row?.collection+':'+row?.id)).size!==snapshot.objectRefs.length)throw Error('Refresh the saved map-object checks for this reaction route.');
 const objects=[];
 for(const reference of snapshot.objectRefs){
  if(!reference||!['objects','dmObjects'].includes(reference.collection)||typeof reference.id!=='string'||!reference.id||reference.id.length>180||reference.id.includes('/')||!Number.isInteger(reference.revision)||reference.revision<1)throw Error('Review the saved reaction-route object references.');
  const key=reference.collection+':'+reference.id;let value=objectCache.get(key);
  if(!value){const snap=await tx.get(doc(db,'rooms',roomCode,reference.collection,reference.id));if(!snap.exists())throw stale('A route object was removed. Preview the reaction route again.');value={...snap.data(),id:reference.id};objectCache.set(key,value);}
  if(Number(value.revision||1)!==reference.revision)throw stale('A route object changed. Preview the reaction route again.');objects.push(value);
 }
 const options={profile:capture.profile,origin:capture.origin,scale:capture.scale,objects,context:{mapId:request.mapId,sceneId:request.sceneId,floorId:request.floorId},baseSpeedChoice:decision.forcedMoveBaseSpeed,targetSize:decision.forcedMoveSize||''};
 const initial=reviewReactionSpellMovement({...options,target:before.token,actor:before.actor,logicalActor:before.logicalActor,effects:allEffects,inactiveEffectIds:effectContext.inactiveEffectIds});
 assertReactionMovementReview(snapshot.reactionReview,initial);
 const fresh=reviewReactionSpellMovement({...options,target:entry.token,actor,logicalActor,effects,inactiveEffectIds:inactive});
 assertReactionMovementReview(initial,fresh);
 if(fresh.plan.status==='needs-direction')throw Error('The caster and target share a position. Record the DM safe-route resolution.');
 if(!samePosition(fresh.plan.to,snapshot.to))throw stale('The safe route destination changed. Preview it again.');
 const moved=fresh.plan.status==='ready';if(moved){entry.token.x=fresh.plan.to.x;entry.token.y=fresh.plan.to.y;}
 return {economy:cost,result:{...receipt,status:moved?'moved':'blocked',from:fresh.plan.from,to:fresh.plan.to,distanceFeet:fresh.plan.distanceFeet,speed:fresh.speed.speed,reviewedSafeRoute:true,reason:fresh.plan.reason||'The DM confirmed the farthest safe route away from the original caster and reviewed opportunity attacks.'}};
}
