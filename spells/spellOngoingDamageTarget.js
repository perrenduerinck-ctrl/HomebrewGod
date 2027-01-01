import {reconcileTurnBuffTemporaryHp} from './spellTemporaryHpLifecycle.js';
import {cloneFirestoreData as copy} from '../shared/firestoreData.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {applyGameplayAction} from '../characterSheet/gameplayState.js';
import {applyMonsterConcentrationEvent} from '../combat/monsterSpellcasting.js';
import {settleCharacterMaximumHpTarget} from './spellMaximumHpCharacter.js';
import {settleTokenMaximumHpTarget} from './spellMaximumHpToken.js';
import {absorbTemporaryHp} from './spellTemporaryHp.js';
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');

// Shared body/HP handling for recurring spell damage. A monster template is
// never used as the HP pool for several independent physical creatures.
export async function readOngoingDamageTarget(tx,{d,targetActorKey,targetTokenId,room,capture}){
 if(!/^(characters|monsters):[^/]{1,180}$/.test(targetActorKey)||!id(targetTokenId))throw Error('Choose the actual affected public creature.');
 const at=targetActorKey.indexOf(':'),kind=targetActorKey.slice(0,at),actorId=targetActorKey.slice(at+1),field=kind==='characters'?'combat':'spellcasting',actorRef=d.doc(d.db,'rooms',d.roomCode,kind,actorId),tokenRef=d.doc(d.db,'rooms',d.roomCode,'tokens',targetTokenId),[actorSnap,tokenSnap]=await Promise.all([tx.get(actorRef),tx.get(tokenRef)]);
 if(!actorSnap.exists()||!tokenSnap.exists())throw Error('The affected public creature or physical token needs DM review.');
 const actor=copy(actorSnap.data()),token={...copy(tokenSnap.data()),id:targetTokenId};
 if(actor.visibility==='dm'||token.visibility==='dm'||token.spellForm||actor[field]?.activeSpellForm||conditionActorKey(token)!==targetActorKey||token.type==='object'||token.sourceType==='object'||token.linkedObjectId)throw Error('The affected private, transformed or relinked body needs separate recorded DM resolution.');
 const context={worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns,characterId:kind==='characters'?actorId:''},effectContext=await readCombatEffectContext(tx,{...d,token,context});
 await reconcileTurnBuffTemporaryHp(tx,{...d,state:kind==='characters'?(actor.combat||={}):token,targetActorKey,tokenId:targetTokenId,context});
 const maximum=kind==='characters'?settleCharacterMaximumHpTarget(actor,token,context):settleTokenMaximumHpTarget(token,{tokenId:targetTokenId,worldTime:room.worldTime});if(maximum.needsReview)throw Error(maximum.reason);
 const previousHp=Number(kind==='characters'?actor.combat?.currentHp:token.currentHp??token.hp?.current),maximumHp=Number(kind==='characters'?actor.combat?.maxHp:token.maxHp??token.hp?.maximum);
 if(!Number.isFinite(previousHp)||previousHp<0||!Number.isFinite(maximumHp)||maximumHp<=0||previousHp>maximumHp)throw Error('Set known current and maximum HP before resolving recurring damage.');
 const aliases=[],aliasIds=[...new Set(d.aliasTokenIds||[])];if(aliasIds.length>64||aliasIds.some(v=>!id(v)))throw Error('Review the bounded public creature aliases.');
 if(kind==='characters')for(const aliasId of aliasIds){if(aliasId===targetTokenId)continue;const ref=d.doc(d.db,'rooms',d.roomCode,'tokens',aliasId),snap=await tx.get(ref);if(snap.exists()&&snap.data().visibility!=='dm'&&!snap.data().spellForm&&conditionActorKey(snap.data())===targetActorKey)aliases.push({ref,value:copy(snap.data())});}
 capture(actorSnap,{sourceKind:kind,sourceActorId:actorId});
 return{actor,token,actorRef,tokenRef,actorSnap,kind,actorId,field,context,effectContext,maximum,previousHp,maximumHp,aliases};
}
export function applyOngoingDamage(body,damage){
 if(!Number.isSafeInteger(damage)||damage<0||damage>1000000)throw Error('Review this recurring damage amount.');
 const{actor,token,kind,actorId,previousHp,effectContext,context}=body;let absorbed=0;
 if(damage>0){
  if(kind==='characters'){const temporary=Math.max(0,Number(actor.combat?.temporaryHp)||0),pool=actor.combat?.temporaryHpGrant!=null?absorbTemporaryHp({temporaryHp:temporary,temporaryHpGrant:copy(actor.combat.temporaryHpGrant)},damage,{worldTime:context.worldTime}):null;absorbed=pool?pool.absorbed:Math.min(temporary,damage);applyGameplayAction(actor,{type:'damage',amount:damage,context:{worldTime:context.worldTime,characterId:actorId}});token.currentHp=actor.combat.currentHp;token.temporaryHp=actor.combat.temporaryHp;if(Object.hasOwn(actor.combat,'temporaryHpGrant'))token.temporaryHpGrant=copy(actor.combat.temporaryHpGrant);}
  else{const temporary=Math.max(0,Number(token.temporaryHp)||0),pool=token.temporaryHpGrant!=null?absorbTemporaryHp(token,damage,{worldTime:context.worldTime}):null;absorbed=pool?pool.absorbed:Math.min(temporary,damage);token.temporaryHp=pool?pool.remaining:temporary-absorbed;token.currentHp=Math.max(0,previousHp-damage+absorbed);const original=actor.spellcasting?.effectConditions,known=new Set(effectContext.knownEffects.map(e=>e.id)),forDamage={...actor,spellcasting:{...actor.spellcasting,effectConditions:Object.fromEntries(Object.entries(original||{}).filter(([id])=>known.has(id)&&effectContext.effects.some(e=>e.id===id)))}};actor.spellcasting=applyMonsterConcentrationEvent(forDamage,{type:'damage',amount:damage,currentHp:token.currentHp}).spellcasting;if(original===undefined)delete actor.spellcasting.effectConditions;else actor.spellcasting.effectConditions=original;}
 }
 return{damage,absorbedTemporaryHp:absorbed,previousHp,nextHp:Number(kind==='characters'?actor.combat.currentHp:token.currentHp??token.hp?.current),...(previousHp===0&&damage>0?{notes:'The DM resolves any required death-save failures.'}:{})};
}
export function writeOngoingDamageTarget(tx,body,{d,atMillis}){
 const{actor,token,kind,field,actorRef,actorSnap,tokenRef,maximumHp,maximum,aliases}=body,nextHp=Number(kind==='characters'?actor.combat.currentHp:token.currentHp??token.hp?.current);
 tx.update(actorRef,{[field]:actor[field],...(kind==='characters'?{currentHp:nextHp,...(actor.combat?.spellMaximumHp!==undefined?{maxHp:actor.combat.maxHp}:{})}:{}),revision:(Number(actorSnap.data().revision)||0)+1,updatedAtMillis:atMillis,updatedAt:d.serverTimestamp()});
 const patch=value=>({currentHp:nextHp,hp:{...(value.hp||{}),current:nextHp,...(kind==='characters'||maximum.changed?{maximum:maximumHp}:{})},...(kind==='characters'||maximum.changed?{maxHp:maximumHp}:{}),temporaryHp:kind==='characters'?Math.max(0,Number(actor.combat?.temporaryHp)||0):Math.max(0,Number(token.temporaryHp)||0),...(kind==='characters'?{temporaryHpGrant:copy(actor.combat.temporaryHpGrant??null)}:token.temporaryHpGrant!==undefined?{temporaryHpGrant:copy(token.temporaryHpGrant)}:{}),...(kind==='monsters'&&token.spellMaximumHp!==undefined?{spellMaximumHp:copy(token.spellMaximumHp)}:{}),effectConditions:token.effectConditions||{},updatedAtMillis:atMillis,updatedAt:d.serverTimestamp()});
 tx.update(tokenRef,patch(token));for(const alias of aliases)tx.update(alias.ref,{...patch(alias.value),effectConditions:alias.value.effectConditions||{}});
}
