import {repeatAttackDurationSeconds,createRepeatAttackState,validRepeatAttackState,repeatAttackIdentity,replaceSameSpellRepeatAttacks,repeatAttackTargetDistance} from './spellRepeatAttacks.js';
import {getSpellBehavior,getPresetSpellDuration} from './spellBehaviorPresets.js';
import {createCastResolution} from '../battleMap/castingSession.js';

const copy=structuredClone;
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const only=(value,keys)=>plain(value)&&Object.keys(value).every(key=>keys.includes(key));
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const same=(one,two)=>canonical(one)===canonical(two);
const finite=value=>typeof value==='number'&&Number.isFinite(value);
const actorKey=token=>token.linkedCharacterId?'characters:'+token.linkedCharacterId:(token.linkedMonsterId||token.linkedMonster?.id)?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
const onMap=value=>only(value,['x','y','elevation'])&&[value.x,value.y].every(number=>finite(number)&&number>=0&&number<=100)&&finite(value.elevation)&&Math.abs(value.elevation)<=10000;
const sourcePoint=token=>({x:token.x==null||token.x===''?NaN:Number(token.x),y:token.y==null||token.y===''?NaN:Number(token.y),elevation:Number(token.elevation??0)});
const rangeFor=spell=>spell.targeting?.range?.type==='distance'?spell.targeting.range.feet:null;
const inRange=(point,origin,scale,feet)=>Math.hypot((point.x-origin.x)*scale.feetPerPercentX,(point.y-origin.y)*scale.feetPerPercentY,point.elevation-origin.elevation)<=feet+1e-6;
const snapshotTarget=token=>({tokenId:token.id,characterId:token.linkedCharacterId||'',monsterId:token.linkedMonsterId||token.linkedMonster?.id||'',formId:token.spellForm?.id||'',sceneId:String(token.sceneId||''),floorId:String(token.floorId||''),...sourcePoint(token),sizeCategory:String(token.sizeCategory||token.creatureSize||'medium').toLowerCase()});
function validInitialTarget(snapshot,state,captured){
 if(!only(snapshot,['tokenId','characterId','monsterId','formId','sceneId','floorId','x','y','elevation','sizeCategory'])||!captured||!snapshot.tokenId||['tokenId','characterId','monsterId','formId','sceneId','floorId'].some(key=>typeof snapshot[key]!=='string'||snapshot[key].length>180||snapshot[key].includes('/'))||snapshot.characterId&&snapshot.monsterId||snapshot.tokenId!==captured.tokenId||snapshot.characterId!==captured.characterId||snapshot.monsterId!==captured.monsterId||snapshot.sceneId!==captured.sceneId||snapshot.floorId!==captured.floorId)return false;
 try{return repeatAttackTargetDistance(state,{...snapshot,id:snapshot.tokenId,visibility:'shared'}).horizontalFeet<=state.profile.reachFeet+1e-6;}catch{return false;}
}

export function captureRepeatAttack(request,profile,{spell,slot,casterToken,placement,metrics,worldTime,tokens=[]}={}){
 const duration=getPresetSpellDuration(spell,Number(slot.level)),rangeFeet=rangeFor(spell),origin=sourcePoint(casterToken),component=request.damage?.[0];
 if(casterToken.visibility==='dm'||!actorKey(casterToken)||typeof request.id!=='string'||request.id.length>173||!finite(worldTime)||request.targets.length>1||duration.kind!=='timed'||!Number.isSafeInteger(duration.seconds)||duration.seconds<6||duration.seconds>86400||!finite(rangeFeet)||rangeFeet<=0||rangeFeet>10000||!onMap(origin)||!component)throw Error('Place this public spell weapon within a known range before casting.');
 const state=createRepeatAttackState({id:'repeat-'+request.id,castId:request.id,spellId:request.spellId,spellName:request.spellName,slotLevel:Number(slot.level),sourceActorKey:request.sourceActorKey,sourceTokenId:request.sourceTokenId,mapId:request.mapId,sceneId:request.sceneId,floorId:request.floorId,profile,placement,metrics,stats:{castingSourceId:String(slot.castingSourceId||''),ability:slot.spellcastingAbility,abilityModifier:slot.spellcastingModifier,attackBonus:slot.spellAttackBonus},damage:{formula:component.formula,damageType:component.damageType},concentration:request.concentration?{spellId:request.spellId,startedAtMillis:request.createdAtMillis}:null,worldTime,durationSeconds:duration.seconds,pending:true});
 if(!inRange(state.initialPoint,origin,state.scale,rangeFeet))throw Error('Place the spell weapon within its original casting range.');
 const initialTargets=request.targets.map(captured=>{const token=tokens.find(token=>token.id===captured.tokenId);if(!token||token.visibility==='dm'||token.type==='object'||token.sourceType==='object'||token.linkedObjectId)throw Error('Choose a public creature for the initial weapon attack.');const snapshot=snapshotTarget(token);if(!validInitialTarget(snapshot,state,captured))throw Error('Choose an initial creature within the placed weapon’s attack reach.');return snapshot;});
 return {version:1,state,rangeFeet,sourcePoint:origin,initialTargets};
}
export function validRepeatAttackCapture(request){
 const capture=request?.repeatAttack;if(capture===undefined)return true;
 if(request.kind==='guided'||!only(capture,['version','state','rangeFeet','sourcePoint','initialTargets'])||capture.version!==1||!validRepeatAttackState(capture.state)||capture.state.status!=='pending'||capture.state.revision!==0||!finite(capture.rangeFeet)||capture.rangeFeet<=0||capture.rangeFeet>10000||!onMap(capture.sourcePoint)||!Array.isArray(capture.initialTargets)||capture.initialTargets.length!==request.targets?.length)return false;
 const state=capture.state;
 if(request.id!==state.castId||request.sourceCollection!=='tokens'||request.sourceActorKey!==state.sourceActorKey||request.sourceTokenId!==state.sourceTokenId||request.spellId!==state.spellId||request.slotLevel!==state.slotLevel||request.spellName!==state.spellName||request.mapId!==state.mapId||request.sceneId!==state.sceneId||request.floorId!==state.floorId||request.castingContext?.worldTime!==state.startedAtWorldTime||request.concentration!==Boolean(state.concentration)||request.attack?.type!=='melee'||request.attack?.bonus!==state.stats.attackBonus||!Array.isArray(request.targets)||request.targets.length>1||request.targets.some(target=>target.collection!=='tokens')||!Array.isArray(request.damage)||request.damage.length!==1||request.damage[0].formula!==state.damage.formula||request.damage[0].damageType!==state.damage.damageType||request.healing?.length||request.save||request.units?.length||request.temporaryHp!==0||['conditions','modifiers','riders','removesConditions'].some(key=>request[key]?.length)||['healingPool','temporaryHpPool','periodicHealing','entity','areaPlacement','terrain','linkedTargets','forcedMovement','movementDamage','followUps','targetTypeEffects','damageChoices'].some(key=>request[key]!==undefined))return false;
 return inRange(state.initialPoint,capture.sourcePoint,state.scale,capture.rangeFeet)&&capture.initialTargets.every(snapshot=>validInitialTarget(snapshot,state,request.targets.find(target=>target.tokenId===snapshot.tokenId)));
}
export function assertRepeatAttackPayment(request,spell,selection,{visibility,sourceActorKey=''}={}){
 const behavior=getSpellBehavior(spell),profile=behavior.repeatAttack;if(!profile&&request?.repeatAttack===undefined)return;
 if(visibility==='dm'&&!request)return;
 const level=Number(selection?.level??spell.level),duration=getPresetSpellDuration(spell,level),damage=selection&&createCastResolution({spell,slotLevel:level,spellcastingModifier:selection.spellcastingModifier,affectedTokens:[]}).damage;
 if(!behavior.supported||!selection||visibility==='dm'||!validRepeatAttackCapture(request)||!request?.repeatAttack||request.spellId!==spell.id||request.slotLevel!==level||request.schemaVersion!==4||!request.capabilities?.includes('repeat-attacks-v1'))throw Error('Review the placed spell weapon and its actual class resource before spending.');
 const state=request.repeatAttack.state,stats={castingSourceId:String(selection.castingSourceId||''),ability:selection.spellcastingAbility,abilityModifier:selection.spellcastingModifier,attackBonus:selection.spellAttackBonus};
 const expectedDamage=damage?.length===1?String(damage[0]).replace(/^[^:]+:\s*/,'').replace(/\s/g,'').toLowerCase():'';
 if(!same(profile,state.profile)||!same(stats,state.stats)||duration.kind!=='timed'||duration.seconds!==repeatAttackDurationSeconds(state)||duration.concentration!==Boolean(state.concentration)||request.repeatAttack.rangeFeet!==rangeFor(spell)||sourceActorKey&&state.sourceActorKey!==sourceActorKey||expectedDamage!==(state.damage.formula+state.damage.damageType).replace(/\s/g,'').toLowerCase())throw Error('The placed spell weapon, selected class statistics or damage changed. Preview it again before spending.');
}

// Called immediately after the actual slot/concentration/result write is built.
// It cannot arm the weapon; its original DM result still needs to settle.
export function registerRepeatAttackCast(actor,requestId,actorKind='characters'){
 const field=actorKind==='characters'?'combat':'spellcasting',state=actor[field],request=state?.spellOutcomes?.find(row=>row?.id===requestId);if(!request?.repeatAttack)return;
 if(!validRepeatAttackCapture(request))throw Error('The pending placed weapon changed before registration.');
 if(request.concentration){const binding=state.concentration;if(binding?.spellId!==request.spellId||!finite(binding.startedAtMillis)||binding.startedAtMillis<=0)throw Error('The original weapon concentration was not started.');request.repeatAttack.state.concentration={spellId:binding.spellId,startedAtMillis:binding.startedAtMillis};}
 const registered=replaceSameSpellRepeatAttacks(state.spellRepeatAttacks||[],request.repeatAttack.state);state.spellRepeatAttacks=registered.states;
}
export async function prepareRepeatAttackCastingGuard(tx,{db,doc,roomCode,before,after,sourceActorId,actorKind='characters',token,room}){
 const field=actorKind==='characters'?'combat':'spellcasting',previous=new Set((before[field]?.spellOutcomes||[]).map(row=>row.id));
 for(const request of after[field]?.spellOutcomes||[]){
  if(previous.has(request.id)||!request.repeatAttack)continue;
  const capture=request.repeatAttack,pending=after[field].spellRepeatAttacks?.find(row=>row.id===capture.state.id);
  if(!validRepeatAttackCapture(request)||!pending||repeatAttackIdentity(pending)!==repeatAttackIdentity(capture.state)||pending.status!=='pending'||request.sourceActorKey!==actorKind+':'+sourceActorId||actorKey(token)!==request.sourceActorKey||token.id!==request.sourceTokenId||token.visibility==='dm'||String(token.sceneId||'')!==request.sceneId||String(token.floorId||'')!==request.floorId||request.mapId!==String(room.currentMap?.id||room.currentMapId||''))throw Error('The placed weapon’s caster, map or pending declaration changed before payment.');
  const origin=sourcePoint(token),now=room.worldTime;if(!finite(now)||!onMap(origin)||!inRange(capture.state.initialPoint,origin,capture.state.scale,capture.rangeFeet))throw Error('The weapon placement or campaign time changed. Preview it again before spending.');
  for(const target of request.targets){const snap=await tx.get(doc(db,'rooms',roomCode,'tokens',target.tokenId)),current=snap.exists()?{...snap.data(),id:target.tokenId}:null,saved=capture.initialTargets.find(row=>row.tokenId===target.tokenId);if(!current||current.visibility==='dm'||current.type==='object'||current.sourceType==='object'||current.linkedObjectId||!same(snapshotTarget(current),saved)||!validInitialTarget(saved,capture.state,target))throw Error('The initial weapon target changed. Preview it again before spending.');}
  const seconds=repeatAttackDurationSeconds(capture.state);if(!Number.isSafeInteger(seconds)||seconds<6||seconds>86400)throw Error('Review the original whole-second spell duration before payment.');const next={...copy(capture.state),startedAtWorldTime:now,expiresAtWorldTime:now+seconds};capture.state=next;capture.sourcePoint=origin;request.castingContext={...request.castingContext,worldTime:now};after[field].spellRepeatAttacks[after[field].spellRepeatAttacks.indexOf(pending)]=copy(next);
  if(!validRepeatAttackCapture(request))throw Error('Review the final placed-weapon declaration.');
 }
}
