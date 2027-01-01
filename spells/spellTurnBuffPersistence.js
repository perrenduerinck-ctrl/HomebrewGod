import {reconcileTurnBuffTemporaryHp} from './spellTemporaryHpLifecycle.js';
import {assertTemporaryHpPoolFacts,temporaryHpPoolFacts} from './spellTemporaryHp.js';
import {cloneFirestoreData as copy} from '../shared/firestoreData.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {assertTurnBuffActive} from './spellTurnBuffProfile.js';
import {assertTurnBuffEffect,turnBuffOpportunity,turnBuffEventIdentity,applyTurnBuffTemporaryHp} from './spellTurnBuffTurns.js';
import {hitTurnSignature} from './spellHitTurnTiming.js';
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const rows=room=>{const value=room.turnBuffEvents??[];if(!Array.isArray(value)||value.length>64||value.some(r=>r?.version!==1||!id(r.commandId)||!id(r.effectId)||typeof r.intent!=='string')||new Set(value.map(r=>r.commandId)).size!==value.length)throw Error('Review the saved start-turn buff history.');return value;};

// A start-turn grant spends no additional spell slot or action. The ordinary
// Effect owns the cursor; the bounded room receipt records a single DM choice.
export async function resolveTurnBuffTurn(d){
 const commandId=d.commandId||crypto.randomUUID(),atMillis=Date.now(),reason=String(d.reason||'').trim(),choice=d.choice||'';
 if(!id(d.effectId)||!id(commandId)||reason.length>600||d.reviewedRules!==true||!['','keep','replace'].includes(choice)||typeof d.expectedEvent!=='string'||d.expectedEvent.length>8000)throw Error('Review the actual recipient turn and temporary-HP choice.');
 const intent=hitTurnSignature({effectId:d.effectId,expectedEvent:d.expectedEvent,expectedPool:d.expectedPool??null,reason,choice});
 const scope=()=>{const current=d.getCurrentScope?.()||d;if(current.roomCode!==d.roomCode||current.userUid!==d.userUid)throw Error('The room or account changed. This start-turn grant was not applied.');};
 return runActorTransaction(d,async(tx,capture)=>{
  scope();const roomRef=d.doc(d.db,'rooms',d.roomCode),roomSnap=await tx.get(roomRef);if(!roomSnap.exists()||roomSnap.data().dmUid!==d.userUid)throw Error('Only the current room DM can resolve a start-turn spell grant.');
  const room=roomSnap.data(),history=rows(room),prior=history.find(r=>r.commandId===commandId);if(prior){if(prior.intent!==intent)throw Error('This command already records a different start-turn grant.');return{alreadyResolved:true,receipt:copy(prior)};}
  const effectRef=d.doc(d.db,'rooms',d.roomCode,'effects',d.effectId),effectSnap=await tx.get(effectRef),effect=effectSnap.exists()?normalizeEffectInstance({...effectSnap.data(),id:d.effectId}):null,cap=assertTurnBuffEffect(effect,{requireTiming:true}),opportunity=turnBuffOpportunity(effect,room);
  if(effect.roomCode!==d.roomCode||d.expectedEvent!==turnBuffEventIdentity(effect,room)||!['ready','review'].includes(opportunity.kind))throw Error('This recipient’s turn changed, is not due, or the original spell ended.');
  if(opportunity.kind==='review'&&!reason)throw Error('Record the DM timing decision for this one actual recipient turn.');
  const actors=new Map();async function actorFor(key){if(actors.has(key))return actors.get(key);const at=key.indexOf(':'),kind=key.slice(0,at),actorId=key.slice(at+1),ref=d.doc(d.db,'rooms',d.roomCode,kind,actorId),snap=await tx.get(ref);if(!snap.exists()||snap.data().visibility==='dm')throw Error('Review the original public turn-buff caster and recipient.');const row={ref,snap,value:copy(snap.data()),kind,actorId,field:kind==='characters'?'combat':'spellcasting'};actors.set(key,row);return row;}
  const source=await actorFor(cap.sourceActorKey),target=await actorFor(cap.targetActorKey),tokenRef=d.doc(d.db,'rooms',d.roomCode,'tokens',cap.targetTokenId),tokenSnap=await tx.get(tokenRef),token=tokenSnap.exists()?{...copy(tokenSnap.data()),id:cap.targetTokenId}:null;
  if(!token||token.visibility==='dm'||token.spellForm||target.value[target.field]?.activeSpellForm||source.value[source.field]?.activeSpellForm||conditionActorKey(token)!==cap.targetActorKey||token.type==='object'||token.sourceType==='object'||token.linkedObjectId)throw Error('Review the actual public recipient and current body before granting temporary HP.');
  assertTurnBuffActive(cap,{targetActorKey:cap.targetActorKey,targetTokenId:token.id,worldTime:room.worldTime,concentration:source.value[source.field]?.concentration});
  const context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns},active=await readCombatEffectContext(tx,{...d,token,context});if(!active.effects.some(e=>e.id===effect.id))throw Error('The original turn-buff no longer affects this recipient.');
  const aliases=[],aliasIds=[...new Set(d.aliasTokenIds||[])];if(aliasIds.length>64||aliasIds.some(v=>!id(v)))throw Error('Review the bounded public character aliases.');
  if(target.kind==='characters')for(const tokenId of aliasIds){if(tokenId===token.id)continue;const ref=d.doc(d.db,'rooms',d.roomCode,'tokens',tokenId),snap=await tx.get(ref);if(snap.exists()&&snap.data().visibility!=='dm'&&!snap.data().spellForm&&conditionActorKey(snap.data())===cap.targetActorKey)aliases.push({ref,value:copy(snap.data())});}
  const state=target.kind==='characters'?(target.value.combat||={}):token;assertTemporaryHpPoolFacts(state,d.expectedPool,{worldTime:room.worldTime});
  const temporaryHpCleanup=await reconcileTurnBuffTemporaryHp(tx,{...d,state,targetActorKey:cap.targetActorKey,tokenId:cap.targetTokenId,context,actors});
  if(temporaryHpCleanup.changed&&temporaryHpCleanup.removed>0&&choice==='keep')throw Error('That original temporary-HP pool ended. Choose replace to receive this turn’s Heroism grant.');
  const result=applyTurnBuffTemporaryHp(state,effect,{worldTime:room.worldTime,expectedPool:temporaryHpPoolFacts(state,{worldTime:room.worldTime}).facts,choice});
  const receipt={version:1,commandId,intent,effectId:effect.id,spellId:cap.spellId,castId:cap.castId,targetActorKey:cap.targetActorKey,targetTokenId:cap.targetTokenId,byUid:d.userUid,atMillis,worldTime:room.worldTime,opportunityKind:opportunity.kind,reason,...(temporaryHpCleanup.changed?{temporaryHpCleanup}:{}),...result};
  const nextHistory=[...history.slice(-63),receipt];if(new TextEncoder().encode(JSON.stringify(nextHistory)).length>200000)throw Error('Archive the start-turn buff history before recording another grant.');
  if(target.kind==='characters')capture(target.snap,{sourceKind:target.kind,sourceActorId:target.actorId});scope();
  if(target.kind==='characters')tx.update(target.ref,{combat:state,revision:(Number(target.snap.data().revision)||0)+1,updatedAtMillis:atMillis,updatedAt:d.serverTimestamp()});
  const patch={temporaryHp:state.temporaryHp,temporaryHpGrant:copy(state.temporaryHpGrant??null),updatedAtMillis:atMillis,updatedAt:d.serverTimestamp()};tx.update(tokenRef,patch);for(const alias of aliases)tx.update(alias.ref,patch);
  tx.set(effectRef,{...serializeEffectInstance(normalizeEffectInstance({...effect,spell:{...effect.spell,turnBuffTurn:opportunity.nextTiming}})),updatedAt:d.serverTimestamp()});
  tx.update(roomRef,{turnBuffEvents:nextHistory,updatedAt:d.serverTimestamp()});return{alreadyResolved:false,receipt};
 });
}
