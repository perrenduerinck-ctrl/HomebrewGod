import {captureDelayedDamage,validDelayedDamageSchedule,createDelayedDamageSchedule} from './spellDelayedDamage.js';
import {validSpellOutcomeProtocol} from './spellOutcomeProtocol.js';
import {validSavedSpellDiceRoll} from './spellDice.js';
import {getSpellBehavior} from './spellBehaviorPresets.js';
import {createCastResolution} from '../battleMap/castingSession.js';
const key=t=>t?.linkedCharacterId?'characters:'+t.linkedCharacterId:t?.linkedMonsterId||t?.linkedMonster?.id?'monsters:'+(t.linkedMonsterId||t.linkedMonster.id):'';
const canonical=v=>JSON.stringify(v,(_k,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const same=(a,b)=>canonical(a)===canonical(b);
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
export const DELAYED_DAMAGE_CAPABILITY='delayed-damage-v1';
export function validDelayedDamageRequest(request={}){
 const row=request.delayedDamage;if(row===undefined)return !request.capabilities?.includes(DELAYED_DAMAGE_CAPABILITY);
 if(!validDelayedDamageSchedule(row)||row.status!=='pending'||request.schemaVersion!==4||!validSpellOutcomeProtocol(request)||request.kind==='guided'||row.castId!==request.id||row.spellId!==request.spellId||row.sourceActorKey!==request.sourceActorKey||row.spellName!==request.spellName||row.startedAtWorldTime!==request.castingContext?.worldTime||row.capture.slotLevel!==request.slotLevel||request.sourceCollection!=='tokens'||!id(request.sourceTokenId)||request.maxTargets!==1||!Array.isArray(request.targets)||request.targets.length!==1||request.concentration!==false||!/^instantaneous$/i.test(request.spellDuration||'')||!['melee','ranged'].includes(request.attack?.type)||request.save||request.units?.length!==0||request.healing?.length!==0||request.temporaryHp!==0||request.damage?.length!==1||!validSavedSpellDiceRoll(request.damage[0])||request.damage[0].damageType!==row.capture.profile.damageType||['conditions','modifiers','riders','removesConditions'].some(k=>request[k]?.length)||['maximumHpDamage','forcedMovement','repeatAttack','repeatAction','periodicHealing','terrain','linkedTargets','conditionalDamage','damageChoices','damagePool','targetTypeEffects','healingPool','temporaryHpPool','stabilization','entity','areaPlacement','areaTrigger','followUps','movementDamage'].some(k=>request[k]!==undefined))return false;
 const target=request.targets[0];return target.collection==='tokens'&&target.tokenId===row.targetTokenId&&row.targetActorKey===(target.characterId&&!target.monsterId?'characters:'+target.characterId:target.monsterId&&!target.characterId?'monsters:'+target.monsterId:'');
}
export function captureDelayedDamageRequest(request,profile,{casterToken,tokens=[],context={},capture}={}){
 if(!request||!id(request.id)||request.id.length>172||casterToken?.visibility==='dm'||casterToken?.spellForm||key(casterToken)!==request.sourceActorKey||casterToken.id!==request.sourceTokenId||request.targets?.length!==1)throw Error('Delayed damage needs one linked public target and its original caster.');
 const target=request.targets[0],token=tokens.find(t=>t.id===target.tokenId),targetKey=target.characterId?'characters:'+target.characterId:target.monsterId?'monsters:'+target.monsterId:'';
 if(!token||token.visibility==='dm'||token.spellForm||token.type==='object'||token.sourceType==='object'||token.linkedObjectId||!targetKey||key(token)!==targetKey)throw Error('Review the delayed-damage target’s current public creature and body.');
 return createDelayedDamageSchedule({id:'delayed-'+request.id,castId:request.id,spellId:request.spellId,spellName:request.spellName,sourceActorKey:request.sourceActorKey,targetActorKey:targetKey,targetTokenId:target.tokenId,capture:capture||captureDelayedDamage(profile,{slotLevel:request.slotLevel,random:context.random}),room:{worldTime:context.worldTime,initiativeState:context.initiative||context.initiativeState,spellTurns:context.spellTurns}});
}
export function assertDelayedDamagePayment(request,spell,selection,{visibility,sourceActorKey}={}){
 if(!request||request.kind==='guided')return;
 const behavior=getSpellBehavior(spell),profile=behavior.delayedDamage;if(!profile&&request.delayedDamage===undefined)return;
 if(!behavior.supported||visibility==='dm'||sourceActorKey!==undefined&&sourceActorKey!==request.sourceActorKey||!selection||!validDelayedDamageRequest(request)||request.spellId!==spell.id||request.slotLevel!==Number(selection.level)||!same(profile,request.delayedDamage?.capture.profile))throw Error('The delayed-damage spell or selected resource changed. Preview it again before spending.');
 const expected=createCastResolution({spell,slotLevel:Number(selection.level),spellcastingModifier:selection.spellcastingModifier,spellAttackBonus:selection.spellAttackBonus});
 const parsed=String(expected.damage[0]||'').replace(/^.*?:\s*/,'').match(/^(.+?)\s+(\w+)$/);
 if(expected.damage.length!==1||!parsed||request.damage[0].formula!==parsed[1]||request.damage[0].damageType!==parsed[2].toLowerCase()||!same(expected.attack,request.attack))throw Error('The delayed-damage amount or class attack statistics changed. Preview it again before spending.');
}
export async function prepareDelayedDamageCastingGuard(transaction,{db,doc,roomCode,before,after,actorKind='characters',sourceActorId,token,room}={}){
 const field=actorKind==='characters'?'combat':'spellcasting',prior=new Set((before[field]?.spellOutcomes||[]).map(r=>r.id));
 for(const request of after[field]?.spellOutcomes||[]){
  if(prior.has(request.id)||request.delayedDamage===undefined&&!request.capabilities?.includes(DELAYED_DAMAGE_CAPABILITY))continue;
  if(!validDelayedDamageRequest(request)||request.status!=='pending'||request.sourceActorKey!==actorKind+':'+sourceActorId||key(token)!==request.sourceActorKey||token.id!==request.sourceTokenId||token.visibility==='dm'||token.spellForm||before.visibility==='dm'||before[field]?.activeSpellForm||typeof room.worldTime!=='number'||room.worldTime<request.delayedDamage.startedAtWorldTime||String(token.sceneId||'')!==request.sceneId||String(token.floorId||'')!==request.floorId||request.mapId&&request.mapId!==String(room.currentMap?.id||room.currentMapId||''))throw Error('The delayed-damage caster, body or scene changed. Preview again before spending.');
  const captured=request.targets[0],snapshot=await transaction.get(doc(db,'rooms',roomCode,'tokens',captured.tokenId));if(!snapshot.exists())throw Error('The delayed-damage target no longer exists.');
  const target={...snapshot.data(),id:captured.tokenId};if(target.visibility==='dm'||target.spellForm||target.type==='object'||target.sourceType==='object'||target.linkedObjectId||key(target)!==request.delayedDamage.targetActorKey||String(target.sceneId||'')!==captured.sceneId||String(target.floorId||'')!==captured.floorId)throw Error('The delayed-damage target changed. Preview its actual creature before spending.');
  const targetKey=key(target),split=targetKey.indexOf(':'),kind=targetKey.slice(0,split),snap=await transaction.get(doc(db,'rooms',roomCode,kind,targetKey.slice(split+1)));if(!snap.exists()||snap.data().visibility==='dm'||snap.data()[kind==='characters'?'combat':'spellcasting']?.activeSpellForm)throw Error('Review the original public target before casting delayed damage.');
  const capture=request.delayedDamage.capture;request.castingContext={...request.castingContext,worldTime:room.worldTime};request.delayedDamage=captureDelayedDamageRequest(request,capture.profile,{casterToken:token,tokens:[target],capture,context:{worldTime:room.worldTime,initiative:room.initiativeState,spellTurns:room.spellTurns}});
  if(!validDelayedDamageRequest(request))throw Error('The delayed-damage declaration changed during payment.');
 }
}

export function activateDelayedDamage(request,outcome,room={}){
 if(!validDelayedDamageRequest(request)||!request.delayedDamage||request.delayedDamage.status!=='pending')throw Error('Review the original delayed-damage cast before scheduling it.');
 if(!['hit','critical','miss','skip'].includes(outcome))throw Error('Choose the original delayed-damage attack result.');
 if(!['hit','critical'].includes(outcome))return null;
 if(typeof room.worldTime!=='number'||!Number.isFinite(room.worldTime)||room.worldTime<request.delayedDamage.startedAtWorldTime)throw Error('Campaign time moved before this delayed-damage cast. Review its timing.');
 return structuredClone(request.delayedDamage);
}
