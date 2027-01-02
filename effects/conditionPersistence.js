import {finishNextHitConcentration} from '../spells/spellNextHitEffect.js';
import {turnBuffConditionImmunities} from '../spells/spellTurnBuffProfile.js';
import {finishWeaponMarkConcentration} from '../spells/spellWeaponMarkEffect.js';
import {finishEnsnaringHitConcentration} from '../spells/spellEnsnaringEffect.js';
import {finishWeaponBuffConcentration} from '../spells/spellWeaponBuff.js';
import {readCombatEffects} from './combatEffects.js';
import {reviewCreatureWardCondition,finishCreatureWardConcentration} from '../spells/spellCreatureWard.js';
import {getSpellTargetEligibility} from '../spells/spellConditionRules.js';
import {finishSaveEnding} from '../spells/spellSaveEnding.js';
import {finishActivatedRider} from '../spells/spellRiderActivation.js';
import {getEffectExpirationReason} from './effectDuration.js';
import {spellTurnReviewSignature} from './spellTurnReviewModel.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {releaseTemporaryHpPool} from '../spells/spellTemporaryHp.js';
import {assertTurnBuffEffect} from '../spells/spellTurnBuffTurns.js';
import {hitTurnSignature} from '../spells/spellHitTurnTiming.js';
import {normalizeEffectInstance} from './effectModel.js';
import {captureConditionBinding,conditionActorKey,clearEndedEffectReferences} from './conditionSourceRules.js';
import {summarizeHealingBlock} from './healingRules.js';
import { applyGameplayAction } from "../characterSheet/gameplayState.js";
import { applyMonsterConcentrationEvent } from "../combat/monsterSpellcasting.js";
import { getSpellcasterBlockReason } from "../spells/spellCastingRules.js";

// Prepare every read before the caller writes the effect and companion records.
export async function prepareConditionMutation(transaction, { db, doc, roomCode, userUid, record, tokenCollection = "tokens", remove = false, serverTimestamp, captureActorRevision = null, automaticReason = "", successfulSave = false, wardSourceReview = null }) {
  const storedSnapshot=await transaction.get(doc(db,'rooms',roomCode,'effects',record.id));
  const stored=storedSnapshot.exists()?normalizeEffectInstance({...storedSnapshot.data(),id:record.id}):null;
  if(stored?.spell?.commandDeclaration||record.spell?.commandDeclaration)throw Error('Use the recorded Command controls to resolve, correct or clean up the original declaration.');
  if(storedSnapshot.exists()&&!stored)throw Error('This saved condition needs DM review before changing its origin.');
  if(!remove&&stored?.spell?.temporaryHpPool&&(record.sourceId!==stored.sourceId||record.targetTokenId!==stored.targetTokenId||record.spell?.castId!==stored.spell.castId||record.spell?.targetActorKey!==stored.spell.targetActorKey))throw Error('Create a new temporary-HP grant when changing its source or target.');
  if(stored?.spell?.turnBuff){
    const original=assertTurnBuffEffect(stored);
    if(!remove){const next=assertTurnBuffEffect(record);if(hitTurnSignature(next)!==hitTurnSignature(original)||hitTurnSignature(record.spell.turnBuffTurn)!==hitTurnSignature(stored.spell.turnBuffTurn))throw Error('Preserve the original turn-buff recipient, casting modifier, deadline and consumed turn.');}
  }
  const queuedRecord=record;
  if(remove&&stored)record=stored;
  else if(stored)record=normalizeEffectInstance({...record,createdAtMillis:stored.createdAtMillis,createdByUid:stored.createdByUid});
  if(!remove&&stored&&(stored.timing?.conditionBinding||!record.spell&&!record.timing?.spell)&&(record.sourceId!==stored.sourceId||record.targetTokenId!==stored.targetTokenId))throw Error('Create a new '+(stored.type==='condition'?'condition':'effect')+' when changing its source or target; retain the existing history.');
  const roomRef = doc(db, "rooms", roomCode);
  const tokenRef = doc(db, "rooms", roomCode, tokenCollection, record.targetTokenId);
  const [room, tokenSnapshot] = await Promise.all([transaction.get(roomRef), transaction.get(tokenRef)]);
  if (!room.exists() || room.data().dmUid !== userUid) throw new Error("Only the current room DM can change gameplay effects.");
  if (!tokenSnapshot.exists() && !remove) throw new Error("The effect target moved or no longer exists. Select it again.");
  const spell = record.spell || record.timing?.spell;
  if(!remove&&spell?.temporaryHpNeedsReview===true)throw Error('Choose a known expiry for this temporary-HP effect before saving it.');
  if(remove&&automaticReason&&stored){
    const current=room.data(),context={worldTime:current.worldTime,initiative:current.initiativeState,spellTurns:current.spellTurns};
    if(automaticReason==='concentration-ended'){
      const key=spell?.concentrationActorKey||'',split=key.indexOf(':'),kind=key.slice(0,split),id=key.slice(split+1);
      if(['characters','monsters'].includes(kind)&&id){const source=await transaction.get(doc(db,'rooms',roomCode,kind,id)),actor=source.exists()?source.data():null;context.concentrationByActor={[key]:(kind==='characters'?actor?.combat:actor?.spellcasting)?.concentration||null};}
    }
    if(spellTurnReviewSignature(queuedRecord)!==spellTurnReviewSignature(stored)||getEffectExpirationReason(stored,context)!==automaticReason){const error=Error('The effect ending changed or needs DM review. It has been kept active.');error.code='effect-expiry-changed';error.record=stored;throw error;}
  }
  const token = tokenSnapshot.exists() ? tokenSnapshot.data() : {};
  const effectConditions = { ...(token.effectConditions || {}) };
  if (remove) delete effectConditions[record.id];
  else effectConditions[record.id] = record.type === "condition" ? record.definitionId : "spell-buff";
  const ending = !remove && record.type === "condition" && Boolean(getSpellcasterBlockReason({ conditions: [record.definitionId] }));
  const storedKey = remove ? spell?.targetActorKey || record.timing?.conditionBinding?.targetActorKey || (record.targetCharacterId ? 'characters:'+record.targetCharacterId : '') : '';
  const key = storedKey || (token.spellForm ? token.spellForm.originalActorKind+':'+token.spellForm.originalActorId : '') || (token.linkedCharacterId ? 'characters:'+token.linkedCharacterId : token.linkedMonsterId || token.linkedMonster?.id ? 'monsters:'+(token.linkedMonsterId || token.linkedMonster.id) : '');
  const split = key.indexOf(':'), kind = split >= 0 ? key.slice(0,split) : '', id = split >= 0 ? key.slice(split+1) : '';
  const actorRef = ['characters','monsters'].includes(kind) && id ? doc(db,'rooms',roomCode,kind,id) : null;
  const actorSnapshot = actorRef ? await transaction.get(actorRef) : null;
  if(actorSnapshot)captureActorRevision?.(actorSnapshot,{sourceKind:kind,sourceActorId:id});
  const dependentEffects=[];
  if(remove&&record.type==='condition'&&spell?.castId){
    const actorState=actorSnapshot?.exists()?(kind==='characters'?actorSnapshot.data().combat:actorSnapshot.data().spellcasting):null;
    const ids=[...new Set([...Object.keys(token.effectConditions||{}),...Object.keys(actorState?.effectConditions||{})])].filter(effectId=>effectId!==record.id);
    if(ids.length>100)throw Error('Too many condition dependencies to verify. Ask the DM to review active effects.');
    const candidates=[];
    for(const effectId of ids){
      const ref=doc(db,'rooms',roomCode,'effects',effectId),snapshot=await transaction.get(ref),effect=snapshot.exists()?normalizeEffectInstance({...snapshot.data(),id:effectId}):null;
      if(effect?.type==='condition'&&effect.spell?.dependsOnCondition&&effect.spell.castId===spell.castId&&effect.spell.sourceActorKey===spell.sourceActorKey&&effect.sourceId===record.sourceId&&effect.targetTokenId===record.targetTokenId&&effect.spell.targetActorKey===spell.targetActorKey)candidates.push({ref,effect});
    }
    const ended=new Set([record.definitionId]),seen=new Set();
    for(let pass=0;pass<candidates.length;pass++)for(const candidate of candidates)if(!seen.has(candidate.effect.id)&&ended.has(candidate.effect.spell.dependsOnCondition)){seen.add(candidate.effect.id);ended.add(candidate.effect.definitionId);dependentEffects.push(candidate);delete effectConditions[candidate.effect.id];}
  }
  if(!remove&&key&&!actorSnapshot?.exists())throw Error('The linked condition target no longer exists. Select the creature again.');
  if(!remove&&!spell){
    if(stored){
      const binding=stored.timing?.conditionBinding;
      if(binding?.targetActorKey&&conditionActorKey(token)!==binding.targetActorKey)throw Error('The condition target was relinked. Review the original creature before changing this condition.');
      const timing={...record.timing};delete timing.conditionBinding;if(binding)timing.conditionBinding=binding;
      record=normalizeEffectInstance({...record,timing});
    }else{
      let sourceToken=null;
      if(record.sourceId){const snapshot=record.sourceId===record.targetTokenId&&tokenCollection==='tokens'?tokenSnapshot:await transaction.get(doc(db,'rooms',roomCode,'tokens',record.sourceId));if(snapshot.exists())sourceToken={...snapshot.data(),id:record.sourceId,collection:'tokens'};}
      const publicSourceKey=sourceToken?.visibility!=='dm'&&sourceToken?conditionActorKey(sourceToken):'';
      if(publicSourceKey&&publicSourceKey!==key){const split=publicSourceKey.indexOf(':'),sourceActor=await transaction.get(doc(db,'rooms',roomCode,publicSourceKey.slice(0,split),publicSourceKey.slice(split+1)));if(!sourceActor.exists())throw Error('The condition source creature no longer exists. Select the source again.');}
      const binding=captureConditionBinding({sourceToken,targetToken:{...token,id:record.targetTokenId,collection:tokenCollection},sourceTokenId:record.sourceId,targetTokenId:record.targetTokenId}),expected=record.timing?.conditionBinding;
      if(!binding)throw Error('Choose a valid condition source and target.');
      if(expected&&['sourceActorKey','sourceVerified','targetActorKey'].some(key=>expected[key]!==binding[key]))throw Error('The condition source or target changed. Select the creatures again.');
      record=normalizeEffectInstance({...record,timing:{...record.timing,conditionBinding:binding}});
    }
    if(!record)throw Error('The condition origin needs a valid public source and target reference.');
  }
  if(!remove&&tokenCollection==='tokens'&&record.type==='condition'&&['charmed','frightened'].includes(record.definitionId)&&(!stored||stored.type!=='condition'||stored.definitionId!==record.definitionId)){
    const currentToken={...token,id:record.targetTokenId},targetActor=actorSnapshot?.exists()?actorSnapshot.data():{},effects=await readCombatEffects(transaction,{db,doc,roomCode,token:currentToken,context:{worldTime:room.data().worldTime,initiative:room.data().initiativeState,spellTurns:room.data().spellTurns}});
    if(turnBuffConditionImmunities(effects,{targetActorKey:conditionActorKey(currentToken),tokenId:currentToken.id}).includes(record.definitionId))throw Object.assign(Error('An active spell makes this creature immune to '+record.definitionId+'.'),{code:'condition-immunity'});
    if(effects.some(effect=>(effect.spell||effect.timing?.spell)?.defense?.profile?.kind==='creature-ward'||(effect.spell||effect.timing?.spell)?.defenseNeedsReview)){
    let sourceToken={},sourceActor={};if(record.sourceId){const source=await transaction.get(doc(db,'rooms',roomCode,'tokens',record.sourceId));if(source.exists())sourceToken={...source.data(),id:record.sourceId};const sourceKey=conditionActorKey(sourceToken);if(sourceToken.visibility==='dm')throw Error('A private condition source needs separate DM handling.');if(sourceKey){const split=sourceKey.indexOf(':'),source=await transaction.get(doc(db,'rooms',roomCode,sourceKey.slice(0,split),sourceKey.slice(split+1)));if(!source.exists()||source.data().visibility==='dm')throw Error('Use an available public original condition source.');sourceActor=source.data();}}
    if(wardSourceReview!==null&&(!wardSourceReview||typeof wardSourceReview!=='object'||Array.isArray(wardSourceReview)||Object.keys(wardSourceReview).some(key=>!['creatureType','note'].includes(key))))throw Error('Record a supported source type and actual DM review for this ward.');
    if(sourceToken.spellForm||sourceActor.combat?.activeSpellForm||sourceActor.spellcasting?.activeSpellForm)throw Error('The condition source changed body. Use a recorded separate DM source review.');
    const nonCreature=wardSourceReview?.creatureType==='non-creature';if(nonCreature&&(conditionActorKey(sourceToken)||typeof wardSourceReview.note!=='string'||!wardSourceReview.note.trim()||wardSourceReview.note.length>1000))throw Error('Review an actual unlinked environmental source and record why it is not a creature; a known creature source cannot be reclassified.');
    const review=nonCreature?{prevented:false,notes:['The DM confirmed a non-creature source; this creature ward does not prevent its condition.']}:reviewCreatureWardCondition({sourceActor,sourceToken,targetActor,targetToken:currentToken,targetEffects:effects,conditionId:record.definitionId,sourceCreatureType:wardSourceReview?.creatureType||'',sourceReviewNote:wardSourceReview?.note||''});if(review.prevented)throw Object.assign(Error(review.notes.join(' ')),{code:'creature-ward-prevented'});
    const timing={...record.timing};delete timing.wardSourceReview;delete timing.wardSourceReviewNeedsReview;
    if(review.notes.length){const type=nonCreature?'non-creature':getSpellTargetEligibility({actor:sourceActor,token:sourceToken,choice:wardSourceReview?.creatureType||''}).creatureType;if(type)timing.wardSourceReview={version:1,method:'manual-condition-source',sourceTokenId:record.sourceId,sourceActorKey:conditionActorKey(sourceToken),targetTokenId:record.targetTokenId,targetActorKey:conditionActorKey(currentToken),creatureType:type,note:wardSourceReview?.note?.trim()||'The current public source creature type was verified before applying this condition; the ward does not protect against it.'};}
    record=normalizeEffectInstance({...record,timing});
    }
  }
  const temporaryHpTokenPatch={};
  let actor = null;const extraReferencePatches={};
  if (actorSnapshot?.exists()) {
    const remote = actorSnapshot.data(); actor = cloneFirestoreData(remote);
    const state = kind === 'characters' ? (actor.combat ||= {}) : (actor.spellcasting ||= {});
    state.effectConditions = { ...(state.effectConditions || {}) };
    for(const field of clearEndedEffectReferences(actor,[record.id,...(remove?dependentEffects.map(row=>row.effect.id):[])]))if(field!==(kind==='characters'?'combat':'spellcasting'))extraReferencePatches[field]=actor[field];
    if(!remove){state.effectConditions[record.id] = record.type === 'condition' ? record.definitionId : 'spell-buff';const block=summarizeHealingBlock(record);if(block)state.spellHealingBlocks={...(state.spellHealingBlocks||{}),[record.id]:block};}
    if (ending) {
      if (kind === 'characters') applyGameplayAction(actor, {type:'end-concentration'});
      else actor = applyMonsterConcentrationEvent(actor, {type:'condition',condition:record.definitionId});
    }
    actor.revision = Math.max(0, Number(remote.revision) || 0) + 1;
  }
  let activationSource=null,concentrationEnded=false;const endsDeclaredSpell=successfulSave||automaticReason==='world-time-expired';
  if(endsDeclaredSpell&&(spell?.saveEndingVersion!==undefined||spell?.saveEndingNeedsReview))finishSaveEnding(null,record);
  const endsNextHit=remove&&stored&&spell?.nextHitSpell&&!spell.nextHitSpellNeedsReview;
  const endsWeaponBuff=remove&&stored&&spell?.weaponBuff&&!spell.weaponBuffNeedsReview;
  const endsWeaponMark=remove&&stored&&spell?.weaponMark&&!spell.weaponMarkNeedsReview;
  const endsEnsnaring=remove&&stored&&spell?.afterHitSpell?.spellId==='ensnaring-strike'&&!spell.afterHitSpellNeedsReview;
  const endsCreatureWard=remove&&stored&&spell?.defense?.profile?.kind==='creature-ward'&&!spell.defenseNeedsReview;
  if(remove&&stored&&(endsNextHit||endsWeaponBuff||endsWeaponMark||endsEnsnaring||endsCreatureWard||spell?.activationVersion===1||endsDeclaredSpell&&(spell?.saveEndingVersion!==undefined||spell?.saveEndingNeedsReview))){
    const finish=state=>{const finished=endsNextHit?finishNextHitConcentration(state,record):endsWeaponBuff?finishWeaponBuffConcentration(state,record):endsWeaponMark?finishWeaponMarkConcentration(state,record):endsEnsnaring?finishEnsnaringHitConcentration(state,record):endsCreatureWard?finishCreatureWardConcentration(state,record):endsDeclaredSpell&&spell?.saveEndingVersion!==undefined?finishSaveEnding(state,record):finishActivatedRider(state,record);concentrationEnded ||= finished;return finished;};
    const sourceKey=spell.concentrationActorKey||'',sourceSplit=sourceKey.indexOf(':'),sourceKind=sourceKey.slice(0,sourceSplit),sourceId=sourceKey.slice(sourceSplit+1);
    if(sourceKey===key&&actor)finish(kind==='characters'?actor.combat:actor.spellcasting);
    else if(['characters','monsters'].includes(sourceKind)&&sourceId&&sourceId.length<=180&&!sourceId.includes('/')){
      const ref=doc(db,'rooms',roomCode,sourceKind,sourceId),snap=await transaction.get(ref);if(snap.exists()){
        const value=cloneFirestoreData(snap.data()),stateKey=sourceKind==='characters'?'combat':'spellcasting';
        if(finish(value[stateKey])){captureActorRevision?.(snap,{sourceKind,sourceActorId:sourceId});activationSource={ref,value,stateKey,revision:(Number(value.revision)||0)+1};}
      }
    }
  }
  const bodyForm=kind==='monsters'&&actor?.spellcasting?.activeSpellForm;
  const bodyPool=bodyForm&&Object.hasOwn(bodyForm,'bodyTemporaryHp')?{temporaryHp:bodyForm.bodyTemporaryHp,temporaryHpGrant:bodyForm.bodyTemporaryHpGrant??null}:null;
  if(!remove&&spell?.temporaryHpPool===true){const play=kind==='characters'&&actor?actor.combat:bodyPool||(conditionActorKey(token)===key&&!token.spellForm?token:null);if(play?.temporaryHpGrant?.effectId===record.id&&play.temporaryHpGrant.castId===spell.castId){play.temporaryHpGrant={...play.temporaryHpGrant,expiresAtWorldTime:record.duration.expiresAtWorldTime};if(kind!=='characters'&&!bodyPool)Object.assign(temporaryHpTokenPatch,{temporaryHpGrant:play.temporaryHpGrant});else if(conditionActorKey(token)===key&&!token.spellForm)Object.assign(temporaryHpTokenPatch,{temporaryHpGrant:play.temporaryHpGrant});}}
  if(remove&&(spell?.temporaryHpPool===true||spell?.temporaryHpNeedsReview===true||spell?.turnBuff||spell?.turnBuffNeedsReview)){
    const expected={effectId:record.id,castId:spell.castId},sameTarget=conditionActorKey(token)===key;
    const play=kind==='characters'&&actor?actor.combat:bodyPool;
    if((spell.temporaryHpNeedsReview||spell.turnBuffNeedsReview)&&(play?.temporaryHpGrant?.effectId===record.id||token.temporaryHpGrant?.effectId===record.id))throw Error('Review the saved temporary-HP metadata before removing this effect.');
    if((spell.temporaryHpPool===true||spell.turnBuff)&&spell.targetActorKey){
      if(spell.turnBuff)assertTurnBuffEffect(record);
      const targetState=play||(sameTarget&&!token.spellForm?token:null);
      if(targetState){const released=releaseTemporaryHpPool(targetState,expected);if(released.needsReview)throw Error(released.reason);if(released.released&&sameTarget&&!token.spellForm)Object.assign(temporaryHpTokenPatch,{temporaryHp:0,temporaryHpGrant:null});}
    }
  }
  if(bodyPool){bodyForm.bodyTemporaryHp=bodyPool.temporaryHp;bodyForm.bodyTemporaryHpGrant=bodyPool.temporaryHpGrant??null;}
  return {
    record,concentrationEnded,
    activationSource,
    targetToken:tokenSnapshot.exists()?{ref:tokenRef,value:{...cloneFirestoreData(token),id:record.targetTokenId,effectConditions},touched:false}:null,
    removedEffectIds: remove ? [record.id,...dependentEffects.map(value=>value.effect.id)] : [],
    character: kind === 'characters' ? actor : null, characterId: kind === 'characters' ? id : '',
    monster: kind === 'monsters' ? actor : null, monsterId: kind === 'monsters' ? id : '',
    write() {
      if(activationSource)transaction.update(activationSource.ref,{[activationSource.stateKey]:activationSource.value[activationSource.stateKey],revision:activationSource.revision,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
      for(const dependent of dependentEffects)transaction.delete(dependent.ref);
      if (tokenSnapshot.exists()) transaction.update(tokenRef, { effectConditions, ...temporaryHpTokenPatch, updatedAtMillis: Date.now(), updatedAt: serverTimestamp() });
      if (actor) transaction.update(actorRef, { ...extraReferencePatches, [kind === 'characters' ? 'combat' : 'spellcasting']: actor[kind === 'characters' ? 'combat' : 'spellcasting'], revision: actor.revision, updatedAtMillis: Date.now(), updatedAt: serverTimestamp() });
    }
  };
}
