import {cloneFirestoreData as copy} from '../shared/firestoreData.js';
import {captureWeaponHitSpellTrigger} from './spellWeaponHitSpells.js';
import {createAfterHitBonusEntry} from './spellAfterHitBonus.js';
import {appendWeaponHitSpellReceipt} from '../combat/weaponHitDamage.js';
import {isSpellOutcomeRequest} from './spellOutcomes.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
const canonical=v=>JSON.stringify(v,(_key,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const stateFor=(actor,kind)=>kind==='characters'?actor.combat:actor.spellcasting;
export async function weaponHitSpellEffectId(request,roomCode){const bytes=new TextEncoder().encode(JSON.stringify(['after-hit-spell-v1',roomCode,request.sourceActorKey,request.id])),digest=await crypto.subtle.digest('SHA-256',bytes);return'after-hit-'+[...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('');}
// The original guided decision already authorizes the current DM. Append the
// paid bonus inside that same transaction; keep the base weapon hit immutable.
export async function prepareWeaponHitSpellMutation(tx,{d,room,actor,request,next,random=Math.random}){
 if(request.weaponHitSpell===undefined||request.guided.status!=='awaiting-dm'||next.guided.status!=='active')return null;
 const declared=request.weaponHitSpell;if(!declared.profile.initialDamage)throw Error('Resolve the original Strength save through the after-hit controls before activating this spell.');
 const state=stateFor(actor,d.sourceKind),index=state?.spellOutcomes?.findIndex(row=>row.id===declared.trigger.requestId),original=index>=0?state.spellOutcomes[index]:null;if(!original||!isSpellOutcomeRequest(original))throw Error('The actual original weapon hit needs review before attaching this paid spell.');
 if(!original.weaponDamage||original.weaponCantrip)throw Error('This actual unarmed or weapon-cantrip hit needs the separate recorded DM resolution.');
 const [from,to]=await Promise.all([tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',request.sourceTokenId)),tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',declared.trigger.targetTokenId))]);if(!from.exists()||!to.exists())throw Error('The actual original hit creatures are no longer mapped.');
 const source={...from.data(),id:request.sourceTokenId},target={...to.data(),id:declared.trigger.targetTokenId};if(source.spellForm||target.spellForm||state?.activeSpellForm||source.visibility==='dm'||target.visibility==='dm'||conditionActorKey(source)!==request.sourceActorKey||[source,target].some(t=>String(t.sceneId||'')!==request.sceneId||String(t.floorId||'')!==request.floorId)||request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId)throw Error('Review changed/private hit bodies or maps through the separate DM workflow.');
 const targetKey=conditionActorKey(target);if(targetKey&&targetKey!==request.sourceActorKey){const at=targetKey.indexOf(':'),snap=await tx.get(d.doc(d.db,'rooms',d.roomCode,targetKey.slice(0,at),targetKey.slice(at+1)));if(!snap.exists()||snap.data().visibility==='dm')throw Error('Private hit victims need separate private DM resolution.');}
 const actual=captureWeaponHitSpellTrigger({profile:declared.profile,room,request:original,sourceActorKey:request.sourceActorKey,sourceToken:source,targetToken:target,immediateHitReviewed:declared.trigger.immediateHitReviewed,originalCostReviewed:declared.trigger.originalCostReviewed});if(canonical(actual)!==canonical(declared.trigger))throw Error('The actual original hit changed before DM approval.');
 if(typeof room.worldTime!=='number'||!Number.isFinite(room.worldTime)||room.worldTime<request.castingContext.worldTime||room.worldTime>=request.castingContext.worldTime+declared.profile.durationSeconds)throw Error('The original hit spell deadline ended or needs a clock review.');
 const after=copy(original),entry=createAfterHitBonusEntry(next,{effectId:await weaponHitSpellEffectId(request,d.roomCode),random});after.sourceActorKey=request.sourceActorKey;
 after.weaponHitBonuses=after.weaponHitBonuses?{...after.weaponHitBonuses,entries:[...after.weaponHitBonuses.entries,entry]}:{version:1,sourceActorKey:request.sourceActorKey,worldTime:room.worldTime,recordedAtMillis:original.attackRolls[target.id].recordedAtMillis,entries:[entry]};after.capabilities=[...new Set([...after.capabilities,'weapon-hit-bonuses-v1'])];
 const receipts=appendWeaponHitSpellReceipt(room,original,after,{sourceActorKey:request.sourceActorKey});if(!isSpellOutcomeRequest(after))throw Error('The captured original hit and spell bonus need review.');state.spellOutcomes[index]=after;
 return{effectId:entry.effectId,write(){tx.update(d.doc(d.db,'rooms',d.roomCode),{weaponHitReceipts:receipts});}};
}
