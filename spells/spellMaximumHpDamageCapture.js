import {validSpellOutcomeProtocol} from './spellOutcomeProtocol.js';
import {validMaximumHpDamageDefinition,captureMaximumHpDamage,validMaximumHpDamageCapture} from './spellMaximumHpDamage.js';
import {validSavedSpellDiceRoll} from './spellDice.js';
import {createCastResolution} from '../battleMap/castingSession.js';
const record=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&value===value.trim()&&!/[\u0000-\u001f/]/.test(value);
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):/.test(value)&&id(value.slice(value.indexOf(':')+1));
const clock=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1000000000000;
const whole=(value,min,max)=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=min&&value<=max;
const empty=value=>value===undefined||Array.isArray(value)&&value.length===0;
export const MAXIMUM_HP_DAMAGE_CAPABILITY='maximum-hp-damage-v1';
const tokenActorKey=token=>token?.linkedCharacterId?'characters:'+token.linkedCharacterId:
  token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
const incompatible=['movementDamage','repeatAttack','repeatAction','periodicHealing','terrain','conditionalDamage','damageChoices','damagePool','targetTypeEffects','linkedTargets','healingPool','temporaryHpPool','temporaryHpRoll','stabilization','entity','areaPlacement','areaBehavior','areaTrigger','areaInitialDamage','areaInitialId','followUps','forcedMovement','rollOnly','attackCategory'];

// This validates the new result semantics in addition to the ordinary result
// envelope. A payment guard must also compare the current spell declaration.
export function validMaximumHpDamageRequest(request={}){
  if(!record(request))return false;
  const value=request.maximumHpDamage;
  if(value===undefined)return !(Array.isArray(request.capabilities)&&request.capabilities.includes(MAXIMUM_HP_DAMAGE_CAPABILITY));
  if(!validMaximumHpDamageCapture(value)||request.schemaVersion!==4||request.kind==='guided'||
    !validSpellOutcomeProtocol(request)||
    value.castId!==request.id||value.spellId!==request.spellId||value.sourceActorKey!==request.sourceActorKey||
    value.startedAtWorldTime!==request.castingContext?.worldTime||request.sourceCollection!=='tokens'||
    !id(request.sourceTokenId)||!whole(request.slotLevel,1,9)||request.maxTargets!==1||
    !Array.isArray(request.targets)||request.targets.length!==1||request.attack||request.concentration!==false||
    !['str','dex','con','int','wis','cha'].includes(request.save?.ability)||!['none','half'].includes(request.save?.success)||
    !(request.save.dc===null||typeof request.save.dc==='number'&&Number.isFinite(request.save.dc))||
    !Array.isArray(request.damage)||request.damage.length!==1||request.healing?.length!==0||request.units?.length!==0||
    request.temporaryHp!==0||request.chooseRemoval===true||!/^instantaneous$/i.test(request.spellDuration||'')||
    request.rules!==undefined&&(!record(request.rules)||Object.entries(request.rules).some(([key,value])=>!['allowedCreatureTypes','healingExcludedCreatureTypes'].includes(key)||!Array.isArray(value)||value.length!==0))||
    !['conditions','modifiers','riders','removesConditions'].every(key=>empty(request[key]))||
    incompatible.some(key=>request[key]!==undefined))return false;
  const target=request.targets[0],component=request.damage[0];
  return target?.collection==='tokens'&&id(target.tokenId)&&typeof target.characterId==='string'&&typeof target.monsterId==='string'&&
    !(target.characterId&&target.monsterId)&&(!target.characterId||id(target.characterId))&&(!target.monsterId||id(target.monsterId))&&
    component?.damageType===value.profile.damageType&&(component.criticalBonus===undefined||component.criticalBonus===0)&&validSavedSpellDiceRoll(component);
}

export function captureMaximumHpDamageRequest(request,profile,{worldTime,casterToken,tokens=[]}={}){
  if(request?.maximumHpDamage!==undefined||request?.schemaVersion!==1||!validSpellOutcomeProtocol(request)||
    worldTime!==request.castingContext?.worldTime||!casterToken||casterToken.id!==request.sourceTokenId||
    casterToken.visibility==='dm'||casterToken.spellForm||!Array.isArray(tokens)||tokenActorKey(casterToken)!==request.sourceActorKey){
    throw Error('Review this cast’s actual public caster and campaign time before maximum-HP damage.');
  }
  const saved=captureMaximumHpDamage(profile,{castId:request.id,spellId:request.spellId,sourceActorKey:request.sourceActorKey,worldTime});
  const candidate={...request,schemaVersion:4,capabilities:[...(request.capabilities||[]),MAXIMUM_HP_DAMAGE_CAPABILITY],maximumHpDamage:saved};
  if(!validMaximumHpDamageRequest(candidate))throw Error('Maximum-HP damage needs one ordinary save-damage target and compatible saved spell rules.');
  const target=request.targets[0],token=tokens.find(row=>row.id===target.tokenId);
  if(!token||token.visibility==='dm'||token.spellForm||token.type==='object'||token.sourceType==='object'||token.linkedObjectId||
    String(token.linkedCharacterId||'')!==target.characterId||String(token.linkedMonsterId||token.linkedMonster?.id||'')!==target.monsterId){
    throw Error('Review this spell’s current public target and physical body with the DM.');
  }
  return saved;
}

// selection is the currently available canonical resource option, resolved by
// the character/monster caller. The authoritative transaction also supplies its
// actual room time; an edited UI snapshot cannot start a new duration there.
export function assertMaximumHpDamagePayment(request,spell,profile,selection,{visibility,sourceActorKey,worldTime}={}){
  if(!request||request.kind==='guided')return;
  if(profile===undefined&&request.maximumHpDamage===undefined)return;
  const level=Number(selection?.level),saved=request.maximumHpDamage;
  if(visibility==='dm'||!actorKey(sourceActorKey)||!whole(level,1,9)||
    !validMaximumHpDamageDefinition(spell,profile)||!saved||!validMaximumHpDamageRequest(request)||
    request.spellId!==spell.id||request.slotLevel!==level||request.sourceActorKey!==sourceActorKey||
    !Object.keys(profile).every(key=>JSON.stringify(saved.profile[key])===JSON.stringify(profile[key]))||
    worldTime!==undefined&&(!clock(worldTime)||worldTime!==saved.startedAtWorldTime)){
    throw Error('The maximum-HP spell rules, source, time or selected resource changed. Review this cast before spending.');
  }
  const expected=createCastResolution({spell,slotLevel:level,spellcastingModifier:selection.spellcastingModifier??null,spellSaveDc:selection.spellSaveDc??null});
  const damage=String(expected.damage[0]||'').replace(/^.*?:\s*/,'').match(/^(.+?)\s+(\w+)$/);
  if(expected.damage.length!==1||!damage||request.damage[0].formula!==damage[1]||request.damage[0].damageType!==damage[2].toLowerCase()||
    request.save.ability!==expected.save?.ability||request.save.dc!==expected.save?.dc||request.save.success!==expected.save?.success){
    throw Error('The maximum-HP spell’s damage or saving throw changed. Review the selected casting source before spending.');
  }
}

export async function prepareMaximumHpDamageCastingGuard(transaction,{db,doc,roomCode,before,after,actorKind='characters',sourceActorId,token,room}={}){
  if(!['characters','monsters'].includes(actorKind)||!id(sourceActorId))throw Error('Identify the current maximum-HP spellcaster.');
  const field=actorKind==='characters'?'combat':'spellcasting',prior=new Set((before[field]?.spellOutcomes||[]).map(row=>row.id));
  for(const request of after[field]?.spellOutcomes||[]){
    if(prior.has(request.id)||request.maximumHpDamage===undefined&&!request.capabilities?.includes(MAXIMUM_HP_DAMAGE_CAPABILITY))continue;
    if(!validMaximumHpDamageRequest(request)||!request.maximumHpDamage||request.status!=='pending'||
      request.sourceActorKey!==actorKind+':'+sourceActorId||tokenActorKey(token)!==request.sourceActorKey||
      token.id!==request.sourceTokenId||token.visibility==='dm'||token.spellForm||
      before[field]?.activeSpellForm||before.visibility==='dm'||
      !clock(room.worldTime)||room.worldTime<request.maximumHpDamage.startedAtWorldTime||
      String(token.sceneId||'')!==request.sceneId||String(token.floorId||'')!==request.floorId||
      request.mapId&&request.mapId!==String(room.currentMap?.id||room.currentMapId||'')){
      throw Error('The maximum-HP spell’s caster, body, scene or campaign time changed. Preview it again before spending.');
    }
    const captured=request.targets[0],snapshot=await transaction.get(doc(db,'rooms',roomCode,'tokens',captured.tokenId));
    if(!snapshot.exists())throw Error('The maximum-HP spell target no longer exists.');
    const current={...snapshot.data(),id:captured.tokenId};
    if(current.visibility==='dm'||current.spellForm||current.type==='object'||current.sourceType==='object'||current.linkedObjectId||
      String(current.linkedCharacterId||'')!==captured.characterId||String(current.linkedMonsterId||current.linkedMonster?.id||'')!==captured.monsterId||
      String(current.sceneId||'')!==captured.sceneId||String(current.floorId||'')!==captured.floorId){
      throw Error('The maximum-HP spell target changed. Preview its current body before spending.');
    }
    const key=tokenActorKey(current);
    if(key){
      const split=key.indexOf(':'),kind=key.slice(0,split),actor=await transaction.get(doc(db,'rooms',roomCode,kind,key.slice(split+1)));
      const state=kind==='characters'?'combat':'spellcasting';
      if(!actor.exists()||actor.data().visibility==='dm'||actor.data()[state]?.activeSpellForm)throw Error('This target needs review of its current public creature and body before spending.');
    }
    // This is the initial payment, so the spell starts at the transaction's
    // actual campaign time. Later result resolution must retain this deadline.
    request.maximumHpDamage=captureMaximumHpDamage(request.maximumHpDamage.profile,{castId:request.id,spellId:request.spellId,sourceActorKey:actorKind+':'+sourceActorId,worldTime:room.worldTime});
    request.castingContext={...request.castingContext,worldTime:room.worldTime};
  }
}

