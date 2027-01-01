import {reconcileTurnBuffTemporaryHp} from '../spells/spellTemporaryHpLifecycle.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {spellTurnReviewReason} from '../effects/spellTurnReviewModel.js';
import {applyGameplayAction} from '../characterSheet/gameplayState.js';
import {runActorTransaction} from './actorTransaction.js';
import {resolveTypedDamage,DAMAGE_TYPES} from './damageResponses.js';

const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const list=(actor,field)=>[actor?.[field],actor?.combat?.[field],actor?.derived?.[field],actor?.defenses?.[field]].flatMap(value=>Array.isArray(value)?value:typeof value==='string'?value.split(','):[]).map(value=>String(value).trim().toLowerCase());
const rows=actor=>{
 const value=actor.combat?.typedDamageEvents??[];
 if(!Array.isArray(value)||value.length>128||value.some(row=>!row||row.version!==1||!id(row.id)||typeof row.intent!=='string'))throw Error('Review the saved damage history before adding damage.');
 return value;
};
// An explicit damage command is separate from absolute HP correction and from
// saved spell results, which already include their own defenses. Read current
// effects and HP together; retain a bounded receipt instead of applying twice.
export async function applyTypedCharacterDamage(deps){
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,characterId,commandId,amount,damageType,category,getCurrentScope=()=>({roomCode,userUid})}=deps;
 if(!id(roomCode)||!id(userUid)||!id(characterId)||!id(commandId)||!Number.isSafeInteger(amount)||amount<1||amount>1000000||!DAMAGE_TYPES.includes(damageType)||!['weapon','spell','other'].includes(category))throw Error('Choose a signed-in room, character, positive damage amount, damage type and source.');
 const intent=JSON.stringify({characterId,amount,damageType,category});
 return runActorTransaction({db,doc,runTransaction,roomCode,userUid,sourceKind:'characters',sourceActorId:characterId,getCurrentScope},async(tx,capture)=>{
  const assertScope=()=>{const current=getCurrentScope();if(current.roomCode!==roomCode||current.userUid!==userUid)throw Error('The room or account changed. Damage was not applied.');};assertScope();
  const ref=doc(db,'rooms',roomCode,'characters',characterId),[roomSnap,actorSnap]=await Promise.all([tx.get(doc(db,'rooms',roomCode)),tx.get(ref)]);
  if(!roomSnap.exists()||!actorSnap.exists())throw Error('The room or character no longer exists.');
  const room=roomSnap.data(),actor=cloneFirestoreData(actorSnap.data());capture(actorSnap);
  if(room.dmUid!==userUid&&actor.ownerUid!==userUid)throw Error('Only this character’s owner or the current DM can apply damage.');
  if(actor.visibility==='dm')throw Error('Private creatures need the private DM damage workflow.');
  const history=rows(actor),prior=history.find(row=>row.id===commandId);
  if(prior){if(prior.intent!==intent)throw Error('This damage command was already used for a different result.');assertScope();return {alreadyApplied:true,receipt:cloneFirestoreData(prior),character:{...actor,id:characterId}};}
  if(actor.combat?.activeSpellForm)throw Error('Use the transformed creature’s token for its current body and hit points.');
  if(!Number.isFinite(actor.combat?.currentHp)||actor.combat.currentHp<0||!Number.isFinite(actor.combat?.maxHp)||actor.combat.maxHp<0)throw Error('Set known current and maximum hit points before applying typed damage.');
  const context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns,characterId};
  // Character effect bindings follow their actor through token aliases. This
  // path intentionally does not invent an off-map physical monster body.
  const temporaryHpCleanup=await reconcileTurnBuffTemporaryHp(tx,{db,doc,roomCode,state:actor.combat,targetActorKey:'characters:'+characterId,context});
  const token={id:'',linkedCharacterId:characterId},effectContext=await readCombatEffectContext(tx,{db,doc,roomCode,token,context});
  for(const effect of effectContext.effects){
   if(!effect.modifiers?.some(modifier=>['damage-resistance','scoped-damage-resistance','damage-immunity','damage-vulnerability'].includes(modifier.kind)))continue;
   const review=spellTurnReviewReason(effect,context);if(review)throw Error(review);
   if(effect.duration?.expiresAtWorldTime!=null&&!Number.isFinite(context.worldTime))throw Error('The timed defense needs the current campaign time before damage can be calculated.');
   if(/^until-(start|end)-(source|target)-turn$/.test(effect.duration?.mode||'')&&context.initiative.combatActive&&context.spellTurns?.schemaVersion!==1)throw Error('The timed defense needs its current combat turn history before damage can be calculated.');
  }
  const resolved=resolveTypedDamage({amount,damageType,category,effects:effectContext.effects,immunities:list(actor,'damageImmunities'),resistances:list(actor,'damageResistances'),vulnerabilities:list(actor,'damageVulnerabilities')});
  const before={currentHp:actor.combat?.currentHp,temporaryHp:actor.combat?.temporaryHp??0};
  const result=resolved.damage>0?applyGameplayAction(actor,{type:'damage',amount:resolved.damage,context}):{changed:false,message:resolved.immune?'This creature is immune; no damage was applied.':'Defenses reduced this damage to zero; no damage was applied.'};
  const receipt={version:1,...(temporaryHpCleanup.changed?{temporaryHpCleanup}:{}),id:commandId,intent,amount,damageType,category,...resolved,effectIds:effectContext.effects.filter(effect=>effect.modifiers?.some(modifier=>['damage-resistance','scoped-damage-resistance','damage-immunity','damage-vulnerability'].includes(modifier.kind))).map(effect=>effect.id),before,after:{currentHp:actor.combat?.currentHp,temporaryHp:actor.combat?.temporaryHp??0},recordedByUid:userUid,recordedAtMillis:Date.now(),message:result.message};
  const next=[...history,receipt];if(next.length>128||new TextEncoder().encode(JSON.stringify(next)).length>200000)throw Error('The saved damage history is full. Retain and archive its records before adding damage.');
  actor.combat ||= {};actor.combat.typedDamageEvents=next;actor.revision=(Number(actor.revision)||0)+1;actor.updatedAtMillis=receipt.recordedAtMillis;
  assertScope();tx.update(ref,{combat:actor.combat,revision:actor.revision,updatedAtMillis:actor.updatedAtMillis,updatedAt:serverTimestamp()});
  return {alreadyApplied:false,receipt,character:{...actor,id:characterId}};
 });
}
