import {readCombatEffectContext} from '../effects/combatEffects.js';
import {CORE_CONDITION_DEFINITIONS} from '../effects/effectRegistry.js';
import {getHealingTargetHp,isKnownDeadCreature} from './spellHealingEligibility.js';
import {validRandomMovementCapture,reviewRandomSpellMovement,assertRandomMovementReview,resolveRandomSpellMovement,rollRandomMovementDirection} from './spellRandomMovement.js';

const clone=value=>structuredClone(value);
const link=token=>token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId||token.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
const close=(a,b)=>['x','y','elevation'].every(key=>typeof a?.[key]==='number'&&Number.isFinite(a[key])&&Math.abs(a[key]-Number(b?.[key]??(key==='elevation'?0:NaN)))<.000001);

export async function prepareRandomSpellMovement(tx,{db,doc,roomCode,request,entry,actor,logicalActor=actor,before={actor,logicalActor,token:entry.token},decision={},context={},inactiveEffectIds=[],objectCache=new Map(),directionDice=new Map(),random=Math.random}={}){
 if(!validRandomMovementCapture(request)||request.forcedMovement?.profile?.version!==2)throw Error('Review this random-movement spell before applying results.');
 if(decision.forcedMoveAction==='manual'){
  const reason=decision.forcedMoveReason;if(typeof reason!=='string'||!reason.trim()||reason.length>500)throw Error('Record the DM resolution of this spell’s random movement.');
  return {status:'manual',reason:reason.trim(),distanceFeet:0,opportunityAttacks:false};
 }
 const capture=request.forcedMovement,snapshot=decision.forcedMoveSnapshot;
 if(decision.forcedMoveAction!=='move'||decision.forcedMoveConfirmed!==true||!capture.origin||!capture.scale||!snapshot)throw Error('Preview and confirm all four possible routes, or record a DM movement resolution.');
 if(!close(snapshot.from,entry.token)||String(snapshot.formId||'')!==String(entry.token.spellForm?.id||'')||snapshot.linkKey!==link(entry.token))throw Error('The target moved or changed form. Preview its four routes again.');
 const hp=getHealingTargetHp(actor,entry.token).currentHp;
 if(hp===null||hp<0||entry.token.spellForm&&hp===0)throw Error('Resolve the creature’s unknown HP or depleted transformation with the DM before random movement.');
 const refs=snapshot.objectRefs;
 if(!Array.isArray(refs)||refs.length>300||new Set(refs.map(row=>row?.collection+':'+row?.id)).size!==refs.length)throw Error('Refresh the map-object checks for all four routes.');
 const objects=[];
 for(const reference of refs){
  if(!reference||!['objects','dmObjects'].includes(reference.collection)||typeof reference.id!=='string'||!reference.id||reference.id.length>180||reference.id.includes('/')||!Number.isInteger(reference.revision)||reference.revision<1)throw Error('Review the saved route-object references.');
  const key=reference.collection+':'+reference.id;let current=objectCache.get(key);
  if(!current){const snap=await tx.get(doc(db,'rooms',roomCode,reference.collection,reference.id));if(!snap.exists())throw Error('A route object was removed. Preview all four routes again.');current={...snap.data(),id:reference.id};objectCache.set(key,current);}
  if(Number(current.revision||1)!==reference.revision)throw Error('A route object changed. Preview all four routes again.');objects.push(current);
 }
 const tokens=[{...entry.token,id:entry.id}];
 if(entry.token.spellForm){const body={...entry.token,id:entry.id};delete body.spellForm;tokens.push(body);}
 const contexts=[];for(const token of tokens)contexts.push(await readCombatEffectContext(tx,{db,doc,roomCode,token,context,areaSources:context.randomMovementAreaSources||[]}));
 const beforeEffects=[...new Map(contexts.flatMap(current=>current.effects).filter(effect=>!CORE_CONDITION_DEFINITIONS.includes(effect)).map(effect=>[effect.id,effect])).values()];
 const beforeActive=new Set(beforeEffects.map(effect=>effect.id)),beforeInactive=[...new Set(contexts.flatMap(current=>current.inactiveEffectIds))].filter(id=>!beforeActive.has(id));
 const beforeReview=reviewRandomSpellMovement({profile:capture.profile,origin:capture.origin,target:before.token,actor:before.actor,logicalActor:before.logicalActor,effects:beforeEffects,inactiveEffectIds:beforeInactive,baseSpeedChoice:decision.forcedMoveBaseSpeed,targetSize:decision.forcedMoveSize||'',scale:capture.scale,objects,context:{mapId:request.mapId,sceneId:request.sceneId,floorId:request.floorId}});
 assertRandomMovementReview(snapshot.randomReview,beforeReview);
 // Damage can end this very target's immobilizing effect. The fresh pre-damage
 // facts must match the DM review; only changes made by this atomic result may
 // then alter eligibility. Its four geometric routes remain the reviewed ones.
 const effects=beforeEffects.filter(effect=>!inactiveEffectIds.includes(effect.id));
 const active=new Set(effects.map(effect=>effect.id));
 const inactive=[...new Set([...contexts.flatMap(current=>current.inactiveEffectIds),...inactiveEffectIds])].filter(id=>!active.has(id));
 const review=reviewRandomSpellMovement({profile:capture.profile,origin:capture.origin,target:entry.token,actor,logicalActor,effects,inactiveEffectIds:inactive,baseSpeedChoice:decision.forcedMoveBaseSpeed,targetSize:decision.forcedMoveSize||'',scale:capture.scale,objects,context:{mapId:request.mapId,sceneId:request.sceneId,floorId:request.floorId}});
 assertRandomMovementReview({...beforeReview,speed:review.speed},review);
 if(!directionDice.has(entry.id))directionDice.set(entry.id,rollRandomMovementDirection(random));
 const result=resolveRandomSpellMovement(review,capture.profile,directionDice.get(entry.id),{currentHp:isKnownDeadCreature(actor,entry.token)||isKnownDeadCreature(logicalActor,entry.token)?0:hp});
 if(result.status==='moved'){entry.token.x=result.to.x;entry.token.y=result.to.y;}
 return {...clone(result),reviewedAllRoutes:true,speedBeforeDamage:beforeReview.speed.speed,speedAfterDamage:review.speed.speed};
}
