import{cloneFirestoreData as copy}from'../shared/firestoreData.js';
import{runActorTransaction}from'../combat/actorTransaction.js';
import{readCombatEffectContext}from'../effects/combatEffects.js';
import{getCombatActionBlockReason}from'../effects/combatRules.js';
import{getHealingTargetHp,isKnownDeadCreature}from'./spellHealingEligibility.js';
import{applySpellTargetHealing}from'./spellTargetHealing.js';
import{isGuidedSpellCast,decideGuidedSpellCast}from'./guidedSpellCasts.js';
import{readSpellConsumablePools,spellConsumableSourceScope,spellConsumableAvailable,spellConsumableRemaining,appendSpellConsumableUse,consumableSignature,spellConsumableCastSignature}from'./spellConsumables.js';
import{synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument}from'../combat/actionEconomy.js';

const id=v=>typeof v==='string'&&v.trim().length>0&&v.length<=180&&!v.includes('/');
const plain=v=>Boolean(v&&typeof v==='object'&&!Array.isArray(v));
const stateFor=(actor,kind)=>kind==='characters'?(actor.combat||={}):(actor.spellcasting||={});
const bodyKey=token=>token?.linkedCharacterId?'characters:'+token.linkedCharacterId:token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
const logicalKey=token=>token.spellForm?token.spellForm.originalActorKind+':'+token.spellForm.originalActorId:bodyKey(token);
function recipientValid(v){return plain(v)&&Object.keys(v).length===4&&['kind','actorId','tokenId','formId'].every(k=>Object.hasOwn(v,k))&&['characters','monsters','tokens'].includes(v.kind)&&id(v.actorId)&&(v.tokenId===''||id(v.tokenId))&&(v.formId===''||id(v.formId))&&(v.kind!=='tokens'||v.actorId===v.tokenId&&v.formId==='')&&(v.tokenId!==''||v.kind==='characters'&&v.formId==='');}

export async function recordSpellConsumableUse(d){
 const scope=spellConsumableSourceScope(d),commandId=d.commandId||crypto.randomUUID(),atMillis=Date.now(),operation=d.operation||'eat',quantity=d.quantity??1;
 if(!id(commandId)||!['eat','external','discard'].includes(operation)||!Number.isInteger(quantity)||quantity<1||quantity>10||operation!=='discard'&&quantity!==1||d.reviewedRules!==true)throw Error('Review the actual original supply and use one berry per eating action.');
 if(operation!=='discard'&&!recipientValid(d.recipient))throw Error('Choose the actual public eater and current body.');
 if(operation==='discard'&&d.recipient!=null)throw Error('A discarded berry must not claim a healing recipient.');
 const summary=String(d.summary||'').trim()||(operation==='eat'?'The creature ate one berry using its action.':'');if(!summary||summary.length>1000)throw Error('Record the actual supply change or already-resolved table use.');
 if(operation==='external'&&(!plain(d.external)||Object.keys(d.external).length!==4||!['healing','nourishmentDays','actionReviewed','effectsReviewed'].every(k=>Object.hasOwn(d.external,k))||!Number.isSafeInteger(d.external.healing)||d.external.healing<0||d.external.healing>100000||![0,1].includes(d.external.nourishmentDays)||d.external.actionReviewed!==true||d.external.effectsReviewed!==true))throw Error('Record the actual external healing, nourishment and previously resolved action; this path never applies them again.');
 const intent=consumableSignature({scope,operation,quantity,recipient:operation==='discard'?null:d.recipient,summary,reviewedRules:true,...(operation==='external'?{external:d.external}:{})});
 const assertScope=()=>{const now=d.getCurrentScope?.()||d;if(now.roomCode!==d.roomCode||now.userUid!==d.userUid)throw Error('The room or account changed. No berry or action was spent.');};
 return runActorTransaction(d,async(tx,capture)=>{
  assertScope();const roomRef=d.doc(d.db,'rooms',d.roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==d.userUid)throw Error('Only the current room DM can confirm actual consumable uses.');
  const room=roomSnap.data(),pools=readSpellConsumablePools(room),index=pools.findIndex(p=>p.scope===scope),pool=pools[index];if(!pool)throw Error('The original protected supply no longer exists. Review its actual creation record.');
  const prior=pool.uses.find(row=>row.commandId===commandId);if(prior){if(prior.intent!==intent||prior.byUid!==d.userUid)throw Error('This berry command belongs to a different actual use.');return{alreadyRecorded:true,receipt:copy(prior),remaining:spellConsumableRemaining(pool)};}
  if(!spellConsumableAvailable(pool,room.worldTime)||quantity>spellConsumableRemaining(pool))throw Error('The original berries expired or there are not enough remaining.');
  const actors=new Map();
  async function actorFor(kind,actorId,{optional=false}={}){
   const key=kind+':'+actorId;if(actors.has(key)){const value=actors.get(key);if(!value&&!optional)throw Error('Use a current public creature record for this shared use.');return value;}
   if(!['characters','monsters'].includes(kind)||!id(actorId))throw Error('Choose a current public creature record.');
   const ref=d.doc(d.db,'rooms',d.roomCode,kind,actorId),snapshot=await tx.get(ref);if(!snapshot.exists()||snapshot.data().visibility==='dm'){actors.set(key,null);if(optional)return null;throw Error('Use a current public creature record for this shared use.');}
   const entry={kind,id:actorId,ref,snapshot,value:copy(snapshot.data()),dirty:false};actors.set(key,entry);return entry;
  }
  const source=await actorFor(d.sourceKind,d.sourceActorId,{optional:true});
  let eater=null,body=null,logical=null,token=null,tokenRef=null,effectContext=null,economy=null,economyRef=null,healing=null,aliases=[];
  const context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns};
  if(operation!=='discard'){
   const expected=d.recipient;
   if(expected.tokenId){
    tokenRef=d.doc(d.db,'rooms',d.roomCode,'tokens',expected.tokenId);const snapshot=await tx.get(tokenRef);if(!snapshot.exists())throw Error('The selected eater is no longer mapped. Choose its actual current body.');token={...copy(snapshot.data()),id:expected.tokenId};
    if(token.visibility==='dm'||token.type==='object'||token.sourceType==='object'||token.linkedObjectId||token.guidedCompanion)throw Error('Choose a public creature that can actually eat; private creatures and objects use separate DM resolution.');
    const key=logicalKey(token),split=key.indexOf(':'),actual={kind:key?key.slice(0,split):'tokens',actorId:key?key.slice(split+1):token.id,tokenId:token.id,formId:token.spellForm?.id||''};
    if(consumableSignature(actual)!==consumableSignature(expected))throw Error('The eater or current body changed. Review the actual recipient again.');
    const body=bodyKey(token);if(body){const at=body.indexOf(':');logical=await actorFor(actual.kind,actual.actorId);const physical=await actorFor(body.slice(0,at),body.slice(at+1));eater={...actual,name:String(token.name||logical.value.identity?.name||logical.value.name||'Creature').slice(0,120)};token._consumableBody=physical;}
    else{logical={kind:'tokens',id:token.id,ref:null,value:{spellcasting:{}},dirty:false};eater={...actual,name:String(token.name||'Creature').slice(0,120)};}
   }else{
    if(operation==='eat'&&context.initiative.combatActive)throw Error('Eating during combat needs the eater’s actual mapped current turn.');logical=await actorFor('characters',expected.actorId);token={id:'',linkedCharacterId:expected.actorId,visibility:'shared'};eater={...expected,name:String(logical.value.identity?.name||logical.value.name||'Creature').slice(0,120)};
   }
   body=token._consumableBody||logical;delete token._consumableBody;
   if(operation==='eat'){
    const hp=getHealingTargetHp(body.value,token);if(hp.currentHp===null||hp.currentHp<=0||isKnownDeadCreature(logical.value,token))throw Error('The creature must be able to take its own eating action. Feeding or already-resolved uses require the actual separate DM ruling.');
    effectContext=await readCombatEffectContext(tx,{db:d.db,doc:d.doc,roomCode:d.roomCode,token,context,includeHealingBlockSources:true});const blocked=getCombatActionBlockReason({actor:logical.value,token,effects:effectContext.effects,inactiveEffectIds:effectContext.inactiveEffectIds,resource:'action'});if(blocked)throw Error(blocked);
    if(context.initiative.combatActive){
     if(context.initiative.currentCombatantId!==token.id)throw Error('Use the actual eater’s turn and action, not the caster’s turn.');
     economyRef=d.doc(d.db,'rooms',d.roomCode,'combatTurns',token.id);const saved=await tx.get(economyRef),synced=synchronizeActionEconomy(saved.exists()?saved.data():{},context.initiative,token.id),state=stateFor(logical.value,logical.kind==='tokens'?'monsters':logical.kind);economy=applyActionEconomyCommand(hydrateActorSpellTurnState(synced,state.spellTurnState,synced.turnKey),{type:'consume-spell-food',resource:'action',actorUid:d.userUid});state.spellTurnState=toActorSpellTurnState(economy);logical.dirty=true;
    }
    const aliasIds=[...new Set(d.aliasTokenIds||[])];if(aliasIds.length>64||aliasIds.some(value=>!id(value)))throw Error('Review the bounded public recipient aliases before healing.');
    if(body.kind==='characters'&&!token.spellForm)for(const aliasId of aliasIds){if(aliasId===token.id)continue;const ref=d.doc(d.db,'rooms',d.roomCode,'tokens',aliasId),snap=await tx.get(ref);if(!snap.exists())continue;const value=snap.data();if(value.visibility!=='dm'&&!value.spellForm&&value.linkedCharacterId===body.id)aliases.push({ref,value:copy(value)});}
    healing=applySpellTargetHealing({actor:body.value,actorKind:body.kind==='tokens'?'monsters':body.kind,logicalActor:logical.value,token,effects:effectContext.effects,knownEffects:effectContext.knownEffects,inactiveEffectIds:effectContext.inactiveEffectIds,context:{...context,...(token.id?{tokenId:token.id}:{})}},1);if(healing.healing>0||healing.maximumHpChanged)body.dirty=true;
   }
  }
  const receipt={commandId,byUid:d.userUid,operation,quantity,intent,summary,worldTime:room.worldTime,atMillis,cost:operation==='eat'?'action':operation==='external'?'external-reviewed':'free',eater,offered:operation==='eat'?1:operation==='external'?null:0,healing:operation==='eat'?healing.healing:operation==='external'?d.external.healing:0,nourishmentDays:operation==='eat'?1:operation==='external'?d.external.nourishmentDays:0,...(operation==='eat'?{previousHp:healing.previousHp,nextHp:healing.nextHp,healingStatus:healing.status,healingReason:healing.reason.slice(0,500)}:{})};
  const result=appendSpellConsumableUse(pool,receipt),nextPools=pools.map((p,i)=>i===index?result.pool:p);readSpellConsumablePools({spellConsumablePools:nextPools});
  if(source&&spellConsumableRemaining(result.pool)===0){
   const state=stateFor(source.value,source.kind),at=state.spellOutcomes?.findIndex(row=>row.id===d.requestId),request=at>=0?state.spellOutcomes[at]:null;
   if(isGuidedSpellCast(request)&&request.guided.mode?.version===4&&request.guided.status==='active'&&request.consumable.quantity===pool.quantity&&spellConsumableCastSignature(request)===pool.castSignature){state.spellOutcomes[at]=decideGuidedSpellCast(request,{commandId:commandId.slice(0,100)+':supply-empty',byUid:d.userUid,outcome:'end',summary:'All berries in this original finite supply were consumed or actually removed. Completed world changes remain.',reviewedRules:true,atMillis}).record;source.dirty=true;}
  }
  const revision=room.guidedSpellDecisionRevision??0;if(!Number.isSafeInteger(revision)||revision<0||revision>=Number.MAX_SAFE_INTEGER)throw Error('The room decision revision needs DM review.');assertScope();
  for(const actor of actors.values())if(actor?.dirty){capture(actor.snapshot,{sourceKind:actor.kind,sourceActorId:actor.id});const field=actor.kind==='characters'?'combat':'spellcasting';tx.update(actor.ref,{[field]:actor.value[field],...(actor.kind==='characters'?{currentHp:actor.value.combat.currentHp,...(body===actor&&healing?.maximumHpChanged?{maxHp:actor.value.combat.maxHp}:{})}:{}),revision:(Number(actor.snapshot.data().revision)||0)+1,updatedAtMillis:atMillis,updatedAt:d.serverTimestamp()});}
  if(operation==='eat'&&(healing.healing>0||healing.maximumHpChanged)){
   const physicalMaximum=body.kind!=='characters'&&token.spellMaximumHp!==undefined,managed=body.kind==='characters'&&body.value.combat?.spellMaximumHp!==undefined||physicalMaximum;
   const patch=value=>({currentHp:token.currentHp,...(managed?{maxHp:token.maxHp}:{}),hp:{...(value.hp||{}),current:token.currentHp,...(managed?{maximum:token.maxHp}:{})},...(physicalMaximum?{spellMaximumHp:token.spellMaximumHp}:{}),updatedAt:d.serverTimestamp()});
   if(tokenRef)tx.update(tokenRef,patch(token));for(const alias of aliases)tx.update(alias.ref,patch(alias.value));
  }
  if(economy)tx.set(economyRef,{...toCombatTurnDocument(economy),updatedAt:d.serverTimestamp()});
  tx.update(roomRef,{spellConsumablePools:nextPools,guidedSpellDecisionRevision:revision+1,updatedAt:d.serverTimestamp()});return{alreadyRecorded:false,receipt:copy(receipt),remaining:spellConsumableRemaining(result.pool)};
 });
}
