import {validSpellRecoveryProfile,validSpellRecoveryDefinition} from './spellRecovery.js';
import {validSpellOutcomeProtocol} from './spellOutcomeProtocol.js';
import {validSavedSpellDiceRoll} from './spellDice.js';
import {validSpellTargetRules} from './spellConditionRules.js';
import {getSpellBehavior,getSpellBehaviorSpec,getPresetTargetCount} from './spellBehaviorPresets.js';
import {createCastResolution} from '../battleMap/castingSession.js';
const record=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const exact=(value,keys)=>record(value)&&Object.keys(value).length===keys.length&&Object.keys(value).every(key=>keys.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&value===value.trim()&&!/[\u0000-\u001f/]/.test(value);
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):/.test(value)&&id(value.slice(value.indexOf(':')+1));
const clock=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1000000000000;
const whole=(value,min,max)=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=min&&value<=max;
const key=token=>{const character=token?.linkedCharacterId,monster=token?.linkedMonsterId||token?.linkedMonster?.id;if(character&&monster||[character,token?.linkedMonsterId,token?.linkedMonster?.id].some(value=>value!==undefined&&value!==null&&value!==''&&!id(value))||token?.linkedMonsterId&&token?.linkedMonster?.id&&token.linkedMonsterId!==token.linkedMonster.id)return '';return character?'characters:'+character:monster?'monsters:'+monster:'';};
const publicCaster=token=>record(token)&&id(token.id)&&token.visibility!=='dm'&&token.collection!=='dmTokens'&&!token.spellForm&&token.type!=='object'&&token.sourceType!=='object'&&!token.linkedObjectId&&actorKey(key(token));
const canonical=value=>JSON.stringify(value,(_key,row)=>record(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const same=(a,b)=>canonical(a)===canonical(b);
const incompatible=['delayedDamage','maximumHpDamage','forcedMovement','repeatAttack','repeatAction','periodicHealing','terrain','linkedTargets','conditionalDamage','damageChoices','damagePool','targetTypeEffects','temporaryHpPool','temporaryHpRoll','stabilization','entity','areaPlacement','areaBehavior','areaTrigger','areaInitialDamage','followUps','movementDamage','rollOnly','attackCategory'];
export const SPELL_RECOVERY_CAPABILITY='disease-recovery-v1';
export function validSpellRecoveryCapture(value){
 return exact(value,['version','profile','castId','spellId','sourceActorKey','startedAtWorldTime'])&&value.version===1&&
  validSpellRecoveryProfile(value.profile)&&id(value.castId)&&id(value.spellId)&&actorKey(value.sourceActorKey)&&clock(value.startedAtWorldTime);
}
export function validSpellRecoveryRequest(request={}){
 if(!record(request))return false;
 const saved=request.recovery;
 if(saved===undefined)return !(Array.isArray(request.capabilities)&&request.capabilities.includes(SPELL_RECOVERY_CAPABILITY));
 if(!validSpellRecoveryCapture(saved)||request.schemaVersion!==4||!validSpellOutcomeProtocol(request)||request.kind==='guided'||
  saved.castId!==request.id||saved.spellId!==request.spellId||saved.sourceActorKey!==request.sourceActorKey||saved.startedAtWorldTime!==request.castingContext?.worldTime||
  request.sourceCollection!=='tokens'||!id(request.sourceTokenId)||!whole(request.slotLevel,1,9)||!whole(request.maxTargets,1,24)||
  !Array.isArray(request.targets)||request.targets.length<1||request.targets.length>request.maxTargets||new Set(request.targets.map(row=>row?.tokenId)).size!==request.targets.length||
  request.attack||request.save||request.concentration!==false||!/^instantaneous$/i.test(request.spellDuration||'')||
  request.damage?.length!==0||request.units?.length!==0||request.temporaryHp!==0||
  ['conditions','modifiers','riders'].some(field=>request[field]!==undefined&&(!Array.isArray(request[field])||request[field].length!==0))||
  !Array.isArray(request.healing)||request.healing.length>4||request.healing.some(row=>!validSavedSpellDiceRoll(row)||!whole(row.total,0,100000))||
  !Array.isArray(request.removesConditions)||request.removesConditions.length<1||request.removesConditions.length>8||request.removesConditions.some(value=>!id(value))||new Set(request.removesConditions).size!==request.removesConditions.length||
  saved.profile.choice==='condition-or-recovery'&&(request.chooseRemoval!==true||request.healing.length!==0||request.maxTargets!==1)||
  saved.profile.choice==='automatic'&&request.chooseRemoval===true||saved.profile.when==='healed'&&request.healing.length===0||
  !record(request.rules)||!validSpellTargetRules(request.rules)||Object.keys(request.rules).some(field=>!['allowedCreatureTypes','excludedCreatureTypes','healingExcludedCreatureTypes'].includes(field))||
  incompatible.some(field=>request[field]!==undefined))return false;
 return request.targets.every(row=>row?.collection==='tokens'&&id(row.tokenId)&&typeof row.characterId==='string'&&typeof row.monsterId==='string'&&
  !(row.characterId&&row.monsterId)&&(!row.characterId||id(row.characterId))&&(!row.monsterId||id(row.monsterId)));
}
export function captureSpellRecoveryRequest(request,profile,{casterToken,tokens=[],worldTime}={}){
 if(!record(request)||request.recovery!==undefined||!validSpellRecoveryProfile(profile)||!clock(worldTime)||request.castingContext?.worldTime!==worldTime||
  !publicCaster(casterToken)||casterToken.id!==request.sourceTokenId||key(casterToken)!==request.sourceActorKey||!Array.isArray(tokens))throw Error('Review the current public recovery caster and campaign time before casting.');
 const saved={version:1,profile:structuredClone(profile),castId:request.id,spellId:request.spellId,sourceActorKey:request.sourceActorKey,startedAtWorldTime:worldTime};
 const candidate={...request,schemaVersion:4,capabilities:[...(request.capabilities||[]),SPELL_RECOVERY_CAPABILITY],recovery:saved};
 if(!validSpellRecoveryRequest(candidate))throw Error('Recovery requires compatible instantaneous restoration rules and a bounded set of public creatures.');
 for(const target of request.targets){const token=tokens.find(row=>row.id===target.tokenId);assertTarget(token,target);}
 return saved;
}
function assertTarget(token,captured){
 if(!record(token)||token.visibility==='dm'||token.collection==='dmTokens'||token.spellForm||token.type==='object'||token.sourceType==='object'||token.linkedObjectId||
  (token.linkedCharacterId||'')!==captured.characterId||(token.linkedMonsterId||token.linkedMonster?.id||'')!==captured.monsterId||
  token.linkedCharacterId&&(token.linkedMonsterId||token.linkedMonster?.id)||token.linkedMonsterId&&token.linkedMonster?.id&&token.linkedMonsterId!==token.linkedMonster.id||
  String(token.sceneId||'')!==captured.sceneId||String(token.floorId||'')!==captured.floorId)throw Error('The recovery target’s creature, public body, scene or floor changed. Preview the current target before spending.');
}
export function assertSpellRecoveryPayment(request,spell,selection,{visibility,sourceActorKey}={}){
 // Resource-only casts retain the existing manual DM workflow; supplied result packets are validated below.
 if(request==null)return;
 const support=getSpellBehavior(spell),spec=getSpellBehaviorSpec(spell),profile=support.recovery;
 if(visibility==='dm'||!actorKey(sourceActorKey)||!whole(selection?.level,1,9)||!support.supported||!profile||
  !validSpellRecoveryDefinition(spell,profile,spec.params,spec.presets)||!validSpellRecoveryRequest(request)||request.status!=='pending'||
  request.recovery.sourceActorKey!==sourceActorKey||request.spellId!==spell.id||request.slotLevel!==selection.level||!same(request.recovery.profile,profile)||
  request.maxTargets!==(getPresetTargetCount(spell,selection.level)||support.maxTargets)||!same(request.removesConditions,support.removesConditions)||
  request.chooseRemoval!==support.chooseRemoval||!same(request.rules,support.rules)||!same(request.healingPool||null,support.healingPool||null))throw Error('The recovery spell rules, source or selected resource changed. Review this cast before spending.');
 const expected=createCastResolution({spell,slotLevel:selection.level,spellcastingModifier:selection.spellcastingModifier??null});
 if(expected.healing.length!==request.healing.length||request.healing.some((row,index)=>row.formula.replace(/\s+/g,'')!==String(expected.healing[index]).replace(/\s+/g,'')))throw Error('The recovery spell’s healing changed. Review the selected casting source before spending.');
}
export async function prepareSpellRecoveryCastingGuard(transaction,{db,doc,roomCode,before,after,actorKind='characters',sourceActorId,token,room}={}){
 if(!['characters','monsters'].includes(actorKind)||!id(sourceActorId))throw Error('Identify the current recovery spellcaster.');
 const field=actorKind==='characters'?'combat':'spellcasting',prior=new Set((before[field]?.spellOutcomes||[]).map(row=>row.id));
 for(const request of after[field]?.spellOutcomes||[]){
  if(prior.has(request.id)||request.recovery===undefined&&!request.capabilities?.includes(SPELL_RECOVERY_CAPABILITY))continue;
  if(!validSpellRecoveryRequest(request)||!request.recovery||request.status!=='pending'||request.sourceActorKey!==actorKind+':'+sourceActorId||key(token)!==request.sourceActorKey||
   !publicCaster(token)||token.id!==request.sourceTokenId||before[field]?.activeSpellForm||before.visibility==='dm'||
   !clock(room.worldTime)||room.worldTime<request.recovery.startedAtWorldTime||String(token.sceneId||'')!==request.sceneId||String(token.floorId||'')!==request.floorId||
   request.mapId&&request.mapId!==String(room.currentMap?.id||room.currentMapId||''))throw Error('The recovery caster, body, scene or campaign time changed. Preview the cast again before spending.');
  for(const captured of request.targets){
   const snap=await transaction.get(doc(db,'rooms',roomCode,'tokens',captured.tokenId));if(!snap.exists())throw Error('The recovery target no longer exists.');
   const current={...snap.data(),id:captured.tokenId};assertTarget(current,captured);
   const actor=key(current);if(actor){const split=actor.indexOf(':'),kind=actor.slice(0,split),snapshot=await transaction.get(doc(db,'rooms',roomCode,kind,actor.slice(split+1)));
    if(!snapshot.exists()||snapshot.data().visibility==='dm'||snapshot.data()[kind==='characters'?'combat':'spellcasting']?.activeSpellForm)throw Error('Review the current public recovery creature and its original body before spending.');}
  }
  request.recovery={...request.recovery,startedAtWorldTime:room.worldTime};request.castingContext={...request.castingContext,worldTime:room.worldTime};
 }
}
