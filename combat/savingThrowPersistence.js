import {getSpellTargetTypeState} from '../spells/spellTargetTypeEffects.js';
import {assertCastInterruptionReleased,castInterruptionRows} from './castInterruptions.js';
import {runActorTransaction} from './actorTransaction.js';
import {createRollDiceRecorder} from './rollDiceModifiers.js';
import {getSavingThrowContext,resolveSavingThrow} from './savingThrows.js';
import {getActorSavingThrowBonus} from './savingThrowBonuses.js';
import {readCombatEffects} from '../effects/combatEffects.js';
import {isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
const stateFor=(actor,kind)=>kind==='characters'?(actor.combat||={}):(actor.spellcasting||={});
const link=t=>t.linkedCharacterId?'characters:'+t.linkedCharacterId:(t.linkedMonsterId||t.linkedMonster?.id)?'monsters:'+(t.linkedMonsterId||t.linkedMonster.id):'';
export async function recordSavingThrow({db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceKind,sourceActorId,requestId,targetId,options={},getCurrentScope=()=>({roomCode,userUid}),random=Math.random}){
 if(!['characters','monsters'].includes(sourceKind))throw new Error('Choose a saved spellcaster.');
 for(const key of ['bonus','dc'])if(options[key]!=null&&(!Number.isInteger(options[key])||Math.abs(options[key])>100))throw new Error('Use a valid saving throw bonus and DC.');
 const dice=[1+Math.floor(random()*20),1+Math.floor(random()*20)];options=structuredClone(options);const recordDice=createRollDiceRecorder(random);
 return runActorTransaction({db,doc,runTransaction,roomCode,userUid,sourceKind,sourceActorId,getCurrentScope},async(tx,capture)=>{
  const scope=()=>{const s=getCurrentScope();if(s.roomCode!==roomCode||s.userUid!==userUid)throw new Error('The room or account changed.');};scope();
  const room=await tx.get(doc(db,'rooms',roomCode));if(!room.exists()||room.data().dmUid!==userUid)throw new Error('Only the current room DM can record saving throws.');
  const sourceRef=doc(db,'rooms',roomCode,sourceKind,sourceActorId),sourceSnap=await tx.get(sourceRef);if(!sourceSnap.exists())throw new Error('The spellcaster no longer exists.');capture(sourceSnap);
  const source=structuredClone(sourceSnap.data()),state=stateFor(source,sourceKind),request=state.spellOutcomes?.find(r=>r.id===requestId);
  if(!request||request.status!=='pending'||!isSpellOutcomeRequest(request)||!request.save)throw new Error('This spell is no longer awaiting a saving throw.');
  assertCastInterruptionReleased(castInterruptionRows(room.data()),sourceKind,sourceActorId,request);
  if(request.concentration&&(state.concentration?.spellId!==request.spellId||state.concentration?.startedAtMillis!==request.concentrationStartedAtMillis))throw new Error('The spell concentration has ended.');
  if(request.saveRolls?.[targetId])return {alreadyRolled:true,roll:request.saveRolls[targetId]};
  const captured=request.targets.find(t=>t.tokenId===targetId);if(!captured||captured.collection!=='tokens'||request.sourceCollection!=='tokens')throw new Error('Private saves require a private DM workflow.');
  const from=await tx.get(doc(db,'rooms',roomCode,'tokens',request.sourceTokenId)),to=await tx.get(doc(db,'rooms',roomCode,'tokens',targetId));if(!from.exists()||!to.exists()||link(from.data())!==sourceKind+':'+sourceActorId||link(to.data())!==(captured.characterId?'characters:'+captured.characterId:captured.monsterId?'monsters:'+captured.monsterId:''))throw new Error('A spell token was removed or relinked.');
  for(const [token,sceneId,floorId] of [[from.data(),request.sceneId,request.floorId],[to.data(),captured.sceneId,captured.floorId]])if(String(token.sceneId||'')!==sceneId||String(token.floorId||'')!==floorId)throw new Error('A spell token changed map or floor.');
  if(request.mapId&&String(room.data().currentMap?.id||room.data().currentMapId||'')!==request.mapId)throw new Error('The current map changed.');
  const key=link(to.data()),split=key.indexOf(':'),kind=key.slice(0,split),id=key.slice(split+1);let target=key===sourceKind+':'+sourceActorId?source:{};
  if(key&&key!==sourceKind+':'+sourceActorId){const snap=await tx.get(doc(db,'rooms',roomCode,kind,id));if(!snap.exists())throw new Error('The linked target no longer exists.');target=snap.data();}
  const context={worldTime:Number(room.data().worldTime)||0,initiative:room.data().initiativeState||{},spellTurns:room.data().spellTurns},effects=await readCombatEffects(tx,{db,doc,roomCode,token:{...to.data(),id:targetId},context}),derivedBonus=getActorSavingThrowBonus(target,kind,request.save.ability),bonus=options.bonus??derivedBonus;
  const targetType=getSpellTargetTypeState(request,target,to.data(),options.targetCreatureType||'');if(targetType.needsReview||targetType.eligible===false)throw Error(targetType.reason);
  const savingContext=getSavingThrowContext({ability:request.save.ability,actor:target,token:to.data(),effects:[...effects,...targetType.effects],bonus});savingContext.notes.push(...[targetType.reason,targetType.reviewNote].filter(Boolean));const roll=resolveSavingThrow({dice,dc:options.dc??request.save.dc,context:savingContext,extraDice:savingContext.automaticFailure?[]:recordDice(savingContext.bonusDice),rollMode:options.rollMode||'auto'});
  if(request.targetTypeEffects)roll.targetCreatureType=targetType.creatureType;
  if(options.rollMode&&options.rollMode!=='auto')roll.notes.push('DM selected '+options.rollMode+' saving throw mode.');
  if(options.bonus!=null)roll.notes.push('DM supplied the saving throw bonus'+(derivedBonus==null?'.':' (derived bonus '+derivedBonus+').'));
  if(options.dc!=null&&options.dc!==request.save.dc)roll.notes.push('DM supplied DC '+options.dc+' (cast DC '+(request.save.dc??'unknown')+').');
  roll.recordedAtMillis=Date.now();request.saveRolls={...(request.saveRolls||{}),[targetId]:roll};scope();tx.update(sourceRef,{[sourceKind==='characters'?'combat':'spellcasting']:state,revision:(Number(sourceSnap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});return {alreadyRolled:false,roll};
 });
}
