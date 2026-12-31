import {cloneFirestoreData as copy} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {getCombatActionBlockReason} from '../effects/combatRules.js';
import {getHealingTargetHp,isKnownDeadCreature} from './spellHealingEligibility.js';
import {assertWeaponMarkEffect} from './spellWeaponMarkEffect.js';
import {reviewWeaponMarkRetarget,weaponMarkMatchesTarget,weaponMarkActive} from './spellWeaponMark.js';
import {getAbilityCheckContext,resolveAbilityCheck} from '../combat/abilityChecks.js';
import {createRollDiceRecorder} from '../combat/rollDiceModifiers.js';
import {prepareSavingThrowConsumption} from '../combat/savingThrowConsumption.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../combat/actionEconomy.js';

const id=v=>typeof v==='string'&&v.trim().length>0&&v.length<=180&&!v.includes('/');
const canonical=v=>JSON.stringify(v,(_k,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const stateFor=(actor,kind)=>kind==='characters'?(actor.combat||={}):(actor.spellcasting||={});
const publicCreature=t=>t&&t.visibility!=='dm'&&t.collection!=='dmTokens'&&t.type!=='object'&&t.sourceType!=='object'&&!t.linkedObjectId&&!t.guidedCompanion;
function readEvents(room){const rows=room.spellWeaponMarkEvents??[];if(!Array.isArray(rows)||rows.length>128||JSON.stringify(rows).length>250000||rows.some(r=>!r||r.version!==1||!id(r.id)||!id(r.effectId)||!id(r.castId)||!['retarget','search','external-hit','end'].includes(r.operation)||typeof r.intent!=='string'))throw Error('Review or archive the protected quarry history before changing this mark.');return copy(rows);}

// Independent of the caster's bounded recent-cast history. The protected effect
// remains authoritative, and duplicate commands never spend another bonus action.
export async function recordWeaponMarkOperation(d){
 const {operation,commandId,effectId,expectedCastId}=d;
 if(![d.roomCode,d.userUid,commandId,effectId,expectedCastId].every(id)||!['retarget','search','external-hit','end'].includes(operation)||d.reviewedRules!==true)throw Error('Choose the original quarry and review this actual operation.');
 const summary=String(d.summary||'').trim();if(summary.length<10||summary.length>1000)throw Error('Record the actual quarry decision or ending.');
 const decision=operation!=='end'?copy(d.decision):null;
 if(operation==='retarget'&&(!decision||Object.keys(decision).some(k=>!['targetTokenId','visible','distanceFeet','zeroHpAfterMarkReviewed','laterCasterTurnReviewed','historicalDefeatReviewed'].includes(k))||!id(decision.targetTokenId)))throw Error('Choose the actual new quarry and its sight, range and defeat review.');
 if(operation==='search'&&(!decision||Object.keys(decision).some(k=>!['skill','purpose','bonus','dc','fearSourceVisible','costReviewed','mode','externalTotal','advantageReviewed','effectsReviewed'].includes(k))||!['perception','survival'].includes(decision.skill)||decision.purpose!=='find-marked-creature'||decision.costReviewed!==true||!['roll','external'].includes(decision.mode)||decision.mode==='roll'&&(!Number.isInteger(decision.bonus)||Math.abs(decision.bonus)>100)||decision.mode==='external'&&(!Number.isInteger(decision.externalTotal)||Math.abs(decision.externalTotal)>100000||decision.advantageReviewed!==true||decision.effectsReviewed!==true)))throw Error('Review the actual Wisdom Perception or Survival check to find this quarry, its normal cost and modifiers.');
 if(operation==='external-hit'&&(!decision||Object.keys(decision).some(k=>!['opportunityId','targetTokenId','hitKind','damageType','bonusDamage','weaponHitReviewed','originalCostReviewed','hpAndConcentrationReviewed'].includes(k))||!id(decision.opportunityId)||!id(decision.targetTokenId)||!['hit','critical'].includes(decision.hitKind)||!['acid','bludgeoning','cold','fire','force','lightning','necrotic','piercing','poison','psychic','radiant','slashing','thunder'].includes(decision.damageType)||!Number.isSafeInteger(decision.bonusDamage)||decision.bonusDamage<0||decision.bonusDamage>100000||decision.weaponHitReviewed!==true||decision.originalCostReviewed!==true||decision.hpAndConcentrationReviewed!==true))throw Error('Record an actual already-resolved quarry weapon hit, its final bonus damage and combined concentration outcome.');
 const intent=canonical({operation,effectId,expectedCastId,expectedCapture:d.expectedCapture??null,sourceTokenId:d.sourceTokenId||'',decision,summary}),atMillis=Date.now();
 const random=d.random||Math.random,recordDice=createRollDiceRecorder(random);let dice=null;
 const scope=()=>{const current=d.getCurrentScope?.()||d;if(current.roomCode!==d.roomCode||current.userUid!==d.userUid)throw Error('The room or account changed. No quarry action was spent.');};
 return runActorTransaction(d,async(tx,capture)=>{
  scope();const roomRef=d.doc(d.db,'rooms',d.roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==d.userUid)throw Error('Only the current room DM can record quarry operations.');
  const room=roomSnap.data(),rows=readEvents(room),prior=rows.find(r=>r.id===commandId);if(prior){if(prior.intent!==intent||prior.byUid!==d.userUid)throw Error('This command already records a different quarry decision.');return{alreadyRecorded:true,receipt:copy(prior)};}
  if(rows.length>=128)throw Error('Archive the protected quarry history before adding another decision.');
  const effectRef=d.doc(d.db,'rooms',d.roomCode,'effects',effectId),snap=await tx.get(effectRef);if(!snap.exists())throw Error('The original quarry effect ended or was removed.');
  const effect=normalizeEffectInstance({...snap.data(),id:effectId}),cap=assertWeaponMarkEffect(effect);if(cap.castId!==expectedCastId)throw Error('This effect now belongs to another original cast. Refresh its actual controls.');
  if(d.expectedCapture!==undefined&&canonical(d.expectedCapture)!==canonical(cap))throw Error('The marked quarry changed while these controls were open. Refresh and review the actual creature again.');
  if(typeof room.worldTime!=='number'||!Number.isFinite(room.worldTime)||room.worldTime<cap.startedAtWorldTime)throw Error('Review the actual campaign clock before changing this quarry.');
  const actors=new Map(),tokens=new Map();
  async function actorFor(key,{optional=false}={}){if(!key)return null;if(actors.has(key))return actors.get(key);if(!/^(characters|monsters):[^/]{1,180}$/.test(key))throw Error('Review the actual bound creature.');const at=key.indexOf(':'),kind=key.slice(0,at),actorId=key.slice(at+1),ref=d.doc(d.db,'rooms',d.roomCode,kind,actorId),snap=await tx.get(ref);if(!snap.exists()){if(optional)return null;throw Error('The linked creature no longer exists.');}if(snap.data().visibility==='dm')throw Error('Private quarry creatures require separate private resolution.');const entry={kind,id:actorId,ref,snapshot:snap,revision:Number(snap.data().revision)||0,value:copy(snap.data()),touched:false};actors.set(key,entry);return entry;}
  async function tokenFor(tokenId,{optional=false}={}){if(tokens.has(tokenId))return tokens.get(tokenId);const ref=d.doc(d.db,'rooms',d.roomCode,'tokens',tokenId),snap=await tx.get(ref);if(!snap.exists()){if(optional)return null;throw Error('Choose the actual mapped creature again.');}const value={...copy(snap.data()),id:tokenId};if(!publicCreature(value))throw Error('Private creatures and objects need separate DM resolution.');const entry={ref,value,touched:false};tokens.set(tokenId,entry);return entry;}
  let result,prepared=null,economy=null,economyRef=null,nextEffect=null,consumption=null;
  if(operation==='end'){
   prepared=await prepareConditionMutation(tx,{...d,record:effect,remove:true,captureActorRevision:capture});result={ended:true,concentrationEnded:prepared.concentrationEnded};
  }else if(operation==='retarget'){
   const source=await actorFor(cap.sourceActorKey),sourceToken=await tokenFor(d.sourceTokenId||cap.sourceTokenId),oldToken=await tokenFor(cap.targetTokenId,{optional:true}),targetToken=await tokenFor(decision.targetTokenId),oldActor=await actorFor(cap.targetActorKey,{optional:true}),newActor=await actorFor(conditionActorKey(targetToken.value));
   if(oldToken&&!weaponMarkMatchesTarget(cap,oldToken.value))throw Error('The original quarry token was relinked. Review its original creature separately.');
   if(conditionActorKey(sourceToken.value)!==cap.sourceActorKey||cap.sourceActorKey.startsWith('monsters:')&&sourceToken.value.id!==cap.sourceTokenId)throw Error('Use the original physical quarry caster.');
   const sourceState=stateFor(source.value,source.kind),hp=getHealingTargetHp(source.value,sourceToken.value);if(hp.currentHp===0||isKnownDeadCreature(source.value,sourceToken.value))throw Error('The caster cannot take this bonus action.');
   const context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns},current=await readCombatEffectContext(tx,{...d,token:sourceToken.value,context});
   const blocked=getCombatActionBlockReason({actor:source.value,token:sourceToken.value,effects:current.effects,inactiveEffectIds:current.inactiveEffectIds,resource:'bonus'});if(blocked)throw Error(blocked);
   if(context.initiative.combatActive&&context.initiative.currentCombatantId!==sourceToken.value.id)throw Error('Retarget on the actual caster’s subsequent turn.');
   // Current form HP alone does not establish the original creature's defeat.
   const oldHp=oldToken&&!oldToken.value.spellForm&&!oldActor?.value?.[oldActor.kind==='characters'?'combat':'spellcasting']?.activeSpellForm?getHealingTargetHp(oldActor?.value||{},oldToken.value).currentHp:null;
   const next=reviewWeaponMarkRetarget(cap,{...decision,summary,sourceToken:sourceToken.value,targetToken:targetToken.value,worldTime:room.worldTime,concentration:sourceState.concentration,oldQuarryHp:oldHp});
   if(context.initiative.combatActive){economyRef=d.doc(d.db,'rooms',d.roomCode,'combatTurns',sourceToken.value.id);const saved=await tx.get(economyRef),synced=synchronizeActionEconomy(saved.exists()?saved.data():{},context.initiative,sourceToken.value.id);economy=applyActionEconomyCommand(hydrateActorSpellTurnState(synced,sourceState.spellTurnState,synced.turnKey),{type:'retarget-spell',resource:'bonus',actorUid:d.userUid});sourceState.spellTurnState=toActorSpellTurnState(economy);source.touched=true;}
   for(const [entry,add] of [[oldToken,false],[targetToken,true]])if(entry){const index={...(entry.value.effectConditions||{})};if(add)index[effectId]='spell-buff';else delete index[effectId];if(Object.keys(index).length>100)throw Error('Resolve expired quarry effects before adding another.');entry.value.effectConditions=index;entry.touched=true;}
   // Two physical monsters may share a library actor. Keep its index if the
   // retarget still uses that actor, while physical token indexes stay distinct.
   for(const [entry,add] of [[oldActor,false],[newActor,true]])if(entry){const state=stateFor(entry.value,entry.kind);state.effectConditions={...(state.effectConditions||{})};if(add)state.effectConditions[effectId]='spell-buff';else delete state.effectConditions[effectId];if(Object.keys(state.effectConditions).length>100)throw Error('Resolve expired creature effects before adding another.');entry.touched=true;}
   nextEffect=normalizeEffectInstance({...effect,targetTokenId:next.targetTokenId,targetCharacterId:targetToken.value.linkedCharacterId||'',spell:{...effect.spell,targetActorKey:next.targetActorKey,weaponMark:next}});assertWeaponMarkEffect(nextEffect);
   result={capture:next,cost:context.initiative.combatActive?'bonus':'bonus-dm-reviewed',previousQuarryHp:oldHp,timing:'dm-reviewed-subsequent-caster-turn',turn:context.initiative.combatActive?{tokenId:sourceToken.value.id,roundNumber:context.initiative.roundNumber,turnCounter:context.initiative.turnCounter}:null};
  }
  if(operation==='search'||operation==='external-hit'){
   const source=await actorFor(cap.sourceActorKey),sourceState=stateFor(source.value,source.kind);if(!weaponMarkActive(cap,{worldTime:room.worldTime,concentration:sourceState.concentration}))throw Error('The original quarry concentration or duration ended.');
   const sourceToken=await tokenFor(d.sourceTokenId||cap.sourceTokenId);if(conditionActorKey(sourceToken.value)!==cap.sourceActorKey||cap.sourceActorKey.startsWith('monsters:')&&sourceToken.value.id!==cap.sourceTokenId)throw Error('Use the original actual quarry caster.');
   if(cap.targetActorKey)await actorFor(cap.targetActorKey,{optional:true});const target=await tokenFor(cap.targetTokenId,{optional:true});if(target&&!weaponMarkMatchesTarget(cap,target.value))throw Error('The original quarry token was relinked. Review the actual creature.');
   if(operation==='external-hit'){
    const hitTarget=await tokenFor(decision.targetTokenId);if(!weaponMarkMatchesTarget(cap,hitTarget.value))throw Error('This actual weapon hit was against another creature.');
    if(rows.some(row=>row.operation==='external-hit'&&row.effectId===effectId&&row.castId===cap.castId&&row.decision?.opportunityId===decision.opportunityId))throw Error('This actual hit label was already recorded for this mark.');
    result={recordOnly:true,bonusDamage:decision.bonusDamage,damageType:decision.damageType,hpApplied:false,actionSpent:false,concentrationApplied:false};
   }else{
    if(decision.dc!=null&&(!Number.isInteger(decision.dc)||decision.dc<1||decision.dc>100))throw Error('Use a check DC from 1 to 100, or leave it unknown.');
    if(decision.mode==='external')result={recordOnly:true,total:decision.externalTotal,dc:decision.dc??null,outcome:decision.dc==null?'unresolved':decision.externalTotal>=decision.dc?'success':'failure',locationRevealed:false};
    else{
     if(sourceState.activeSpellForm||sourceToken.value.spellForm)throw Error('Use the reviewed external finding-check path for a transformed caster.');
     const context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns},current=await readCombatEffectContext(tx,{...d,token:sourceToken.value,context}),benefit={id:effectId+':finding',name:effect.name,modifiers:[{kind:'ability-check',mode:'advantage',ability:'wis'}]},effects=[...current.effects,benefit];
     const check=getAbilityCheckContext({ability:'wis',bonus:decision.bonus,effects,fearSourceVisible:decision.fearSourceVisible??null});dice||=[1+Math.floor(random()*20),1+Math.floor(random()*20)];const roll=resolveAbilityCheck({context:check,dice,dc:decision.dc??null,extraDice:recordDice(check.bonusDice),optionalChoice:d.optionalChoice??null});
     consumption=await prepareSavingThrowConsumption(tx,{...d,effects,ability:'wis',actors,tokens,capture,optionalRoll:roll,rollKind:'ability-check'});roll.consumedEffectIds=consumption.ids;result={roll,locationRevealed:false,cost:'dm-reviewed-scene-cost'};
    }
   }
  }
  const receipt={version:1,id:commandId,effectId,castId:cap.castId,spellId:cap.spellId,sourceActorKey:cap.sourceActorKey,capture:copy(cap),operation,decision,summary,intent,result,byUid:d.userUid,atWorldTime:room.worldTime,atMillis};rows.push(receipt);readEvents({spellWeaponMarkEvents:rows});
  const revision=room.guidedSpellDecisionRevision??0;if(!Number.isSafeInteger(revision)||revision<0||revision>=Number.MAX_SAFE_INTEGER)throw Error('Review the room decision revision before recording this operation.');scope();
  prepared?.write();consumption?.write();if(operation==='end')tx.delete(effectRef);else if(nextEffect)tx.set(effectRef,{...serializeEffectInstance(nextEffect),updatedAt:d.serverTimestamp()});
  for(const entry of actors.values())if(entry.touched){if(entry.snapshot)capture(entry.snapshot,{sourceKind:entry.kind,sourceActorId:entry.id});const field=entry.kind==='characters'?'combat':'spellcasting';tx.update(entry.ref,{[field]:entry.value[field],revision:(entry.snapshot?Number(entry.snapshot.data().revision)||0:entry.revision)+1,updatedAtMillis:atMillis,updatedAt:d.serverTimestamp()});}
  for(const entry of tokens.values())if(entry.touched)tx.update(entry.ref,{effectConditions:entry.value.effectConditions,updatedAt:d.serverTimestamp()});
  if(economy)tx.set(economyRef,{...toCombatTurnDocument(economy),updatedAt:d.serverTimestamp()});tx.update(roomRef,{spellWeaponMarkEvents:rows,guidedSpellDecisionRevision:revision+1,updatedAt:d.serverTimestamp()});return{alreadyRecorded:false,receipt:copy(receipt)};
 });
}
