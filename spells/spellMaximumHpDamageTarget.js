import {cloneFirestoreData,retainFirestoreData} from '../shared/firestoreData.js';
import {readSpellMaximumHp,expireSpellMaximumHp,grantSpellMaximumHp} from './spellMaximumHp.js';
import {maximumHpTokenContext,readMaximumHpToken,writeMaximumHpToken} from './spellMaximumHpToken.js';
import {validMaximumHpDamageRequest} from './spellMaximumHpDamageCapture.js';
import {maximumHpDamageEligibility} from './spellMaximumHpDamageEligibility.js';
import {maximumHpDamageImpact,maximumHpDamageEntry} from './spellMaximumHpDamage.js';
import {absorbTemporaryHp} from './spellTemporaryHp.js';
import {applyGameplayAction} from '../characterSheet/gameplayState.js';
import {applyMonsterConcentrationEvent} from '../combat/monsterSpellcasting.js';
import {rememberMaximumHpSpell,readMaximumHpSpellNames} from './spellMaximumHpDisplay.js';

// Retain unchanged object identities, especially the enclosing caster's pending
// result. Replacing that array during self-damage can lose its completion.
function commitChanges(target,next){
  for(const key of Object.keys(target))if(!Object.hasOwn(next,key))delete target[key];
  for(const [key,value] of Object.entries(next)){
    const retained=retainFirestoreData(target[key],value);if(retained!==target[key])target[key]=retained;
  }
}

// The authoritative caller supplies freshly calculated post-response damage and
// completes the pending source result in the SAME transaction. This helper never
// spends a resource or writes a room record, and cannot authorize a DM decision.
export function applyMaximumHpDamageTarget({request,actor=null,actorKey='',token,tokenId,damageTaken,outcome,effectId,worldTime,decision={}}={}){
  if(!request?.maximumHpDamage||!validMaximumHpDamageRequest(request)||request.status!=='pending')throw Error('Review this pending maximum-HP spell result.');
  const target=request.targets[0],saved=request.maximumHpDamage,profile=saved.profile;
  if(!Number.isSafeInteger(damageTaken)||damageTaken<0||damageTaken>100000||!['saved','failed-save','skip'].includes(outcome)||outcome==='skip'&&damageTaken!==0)throw Error('Review this spell’s actual damage and saving throw result.');
  const linked=token?.linkedCharacterId?'characters:'+token.linkedCharacterId:
    token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
  const expected=target.characterId?'characters:'+target.characterId:target.monsterId?'monsters:'+target.monsterId:'';
  if(target.tokenId!==tokenId||token?.id!==undefined&&token.id!==tokenId||linked!==expected||actorKey!==expected||
    expected&&!actor||actor?.visibility==='dm'||token?.visibility==='dm'||token?.spellForm||
    actor?.combat?.activeSpellForm||actor?.spellcasting?.activeSpellForm||
    actor?.id!==undefined&&actor.id!==expected.slice(expected.indexOf(':')+1)||
    typeof worldTime!=='number'||!Number.isFinite(worldTime)||worldTime<saved.startedAtWorldTime){
    throw Error('Review the current public target, physical body and campaign time before maximum-HP damage.');
  }
  const immunity=maximumHpDamageEligibility(profile,{actor,actorKey,token:{...token,id:tokenId},choice:decision.diseaseImmunity});
  if(immunity.needsReview&&outcome!=='skip')throw Error(immunity.note);
  if(immunity.immune||outcome==='skip'){
    const current=expected.startsWith('characters:')?actor.combat?.currentHp:token.currentHp??token.hp?.current;
    const maximum=expected.startsWith('characters:')?actor.combat?.maxHp:token.maxHp??token.hp?.maximum;
    const hp=Number.isFinite(current)&&Number.isFinite(maximum)?{previousHp:current,nextHp:current,previousMaximum:maximum,maximum}:{};
    return {alreadyRecorded:false,damageTaken:0,primaryHitPointLoss:0,maximumReduction:0,maximumHp:null,
      immunity:outcome==='skip'?{needsReview:false,immune:false,source:'skipped',note:'Target skipped.'}:immunity,...hp};
  }
  const character=expected.startsWith('characters:'),candidateActor=actor?cloneFirestoreData(actor):null,candidateToken=cloneFirestoreData(token);
  const hpContext=character?{ownerKey:actorKey,worldTime}:maximumHpTokenContext(candidateToken,{tokenId,worldTime});
  const state=character?candidateActor.combat:readMaximumHpToken(candidateToken,hpContext);
  const displayState=character?state:candidateToken;readMaximumHpSpellNames(displayState);
  const before=readSpellMaximumHp(state,hpContext);if(before.needsReview)throw Error(before.reason);
  expireSpellMaximumHp(state,hpContext);
  const pool=character?state:candidateToken;
  if(pool.temporaryHpGrant!=null)absorbTemporaryHp(pool,0,{worldTime});
  const impact=maximumHpDamageImpact(profile,{damageTaken,damageType:profile.damageType,outcome,currentHp:state.currentHp,maxHp:state.maxHp,temporaryHp:pool.temporaryHp??0,diseaseImmune:immunity.immune===true});
  const entry=maximumHpDamageEntry(saved,{effectId,damageTaken:impact.damageTaken,damageType:profile.damageType,outcome});
  const retained=state.spellMaximumHp?[...state.spellMaximumHp.entries,...state.spellMaximumHp.history.map(row=>row.entry)]:[];
  const alreadyRecorded=Boolean(entry&&retained.some(row=>row.castId===entry.castId));
  let adjustment=alreadyRecorded?grantSpellMaximumHp(state,entry,hpContext):null;
  if(!alreadyRecorded&&impact.damageTaken){
    if(character)applyGameplayAction(candidateActor,{type:'damage',amount:impact.damageTaken,minimumCurrentHp:1,context:{worldTime,characterId:target.characterId}});
    else{
      const absorbed=absorbTemporaryHp(candidateToken,impact.damageTaken,{worldTime});
      state.currentHp=state.currentHp===0?0:Math.max(1,state.currentHp-absorbed.damageToHp);
    }
    if(state.currentHp!==impact.nextHp||pool.temporaryHp!==impact.temporaryHp)throw Error('The physical HP or temporary-HP calculation changed. Review this spell result.');
  }
  if(!alreadyRecorded&&entry)adjustment=grantSpellMaximumHp(state,entry,hpContext);
  if(entry){
    if(character)rememberMaximumHpSpell(state,entry,request.spellName);
    else{
      const display={...state,spellMaximumHpDisplay:candidateToken.spellMaximumHpDisplay};
      rememberMaximumHpSpell(display,entry,request.spellName);
      candidateToken.spellMaximumHpDisplay=display.spellMaximumHpDisplay;
    }
  }
  if(character){
    candidateActor.currentHp=state.currentHp;candidateActor.maxHp=state.maxHp;
    candidateToken.currentHp=state.currentHp;candidateToken.maxHp=state.maxHp;
    candidateToken.hp={...(candidateToken.hp||{}),current:state.currentHp,maximum:state.maxHp};
    candidateToken.temporaryHp=state.temporaryHp??0;
    if(Object.hasOwn(state,'temporaryHpGrant'))candidateToken.temporaryHpGrant=structuredClone(state.temporaryHpGrant);
  }else{
    writeMaximumHpToken(candidateToken,state);
    if(candidateActor&&!alreadyRecorded&&impact.damageTaken){
      const next=applyMonsterConcentrationEvent(candidateActor,{type:'damage',amount:impact.damageTaken,currentHp:state.currentHp});
      candidateActor.spellcasting=next.spellcasting;
    }
  }
  if(actor){
    const stateKey=character?'combat':'spellcasting';
    if(candidateActor[stateKey]&&actor[stateKey]){commitChanges(actor[stateKey],candidateActor[stateKey]);candidateActor[stateKey]=actor[stateKey];}
    commitChanges(actor,candidateActor);
  }
  commitChanges(token,candidateToken);
  return {alreadyRecorded,damageTaken:alreadyRecorded?0:impact.damageTaken,primaryHitPointLoss:alreadyRecorded?0:impact.hitPointLoss,
    previousHp:before.currentHp,nextHp:state.currentHp,previousMaximum:before.maximum,maximum:state.maxHp,
    maximumReduction:alreadyRecorded?0:impact.maximumReduction,maximumHp:adjustment,immunity};
}
