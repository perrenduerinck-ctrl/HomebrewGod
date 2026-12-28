import {readTemporaryHpPool,absorbTemporaryHp} from './spellTemporaryHp.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';

const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const exact=(value,keys)=>plain(value)&&Object.keys(value).length===keys.length&&Object.keys(value).every(key=>keys.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const clock=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1000000000000;
const amount=value=>Number.isSafeInteger(value)&&value>0&&value<=100000;
export const retaliationSignature=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).filter(([,child])=>child!==undefined).sort(([a],[b])=>a.localeCompare(b))):row);

export function validTemporaryHpRetaliationProfile(value){
 return exact(value,['version','trigger','damageType','amountSource'])&&value.version===1&&value.trigger==='melee-hit'&&value.damageType==='cold'&&value.amountSource==='grant-maximum';
}

export function validTemporaryHpRetaliationCapture(value){
 return exact(value,['version','trigger','damageType','amount'])&&value.version===1&&value.trigger==='melee-hit'&&value.damageType==='cold'&&amount(value.amount);
}

export function normalizeTemporaryHpRetaliationMetadata(spell={}){
 if(spell.temporaryHpRetaliation===undefined&&spell.temporaryHpRetaliationNeedsReview!==true)return {};
 return spell.temporaryHpPool===true&&spell.temporaryHpRetaliationNeedsReview!==true&&validTemporaryHpRetaliationCapture(spell.temporaryHpRetaliation)?{temporaryHpRetaliation:structuredClone(spell.temporaryHpRetaliation)}:{temporaryHpRetaliationNeedsReview:true};
}

// Inspect the pool before each individual hit. A final hit still retaliates,
// even if it exhausts the pool; later hits in the same result cannot reuse it.
export function captureTemporaryHpRetaliationHits({request,results,state,effects=[],token,worldTime}){
 if(!request.attack||request.attack.type!=='melee')return [];
 const original=readTemporaryHpPool(state);if(original.needsReview)throw Error(original.reason);
 if(!original.grant||!original.remaining)return [];
 const effect=effects.find(row=>row.id===original.grant.effectId),spell=effect?.spell||effect?.timing?.spell||{};
 if(spell.temporaryHpRetaliationNeedsReview)throw Error('Review the original temporary-HP retaliation before resolving this melee hit.');
 if(spell.temporaryHpRetaliation===undefined)return [];
 if(!validTemporaryHpRetaliationCapture(spell.temporaryHpRetaliation)||spell.temporaryHpPool!==true||spell.castId!==original.grant.castId||spell.targetActorKey!==conditionActorKey(token)||spell.sourceActorKey!==spell.targetActorKey||effect.targetTokenId!==token.id&&!spell.targetActorKey.startsWith('characters:')||spell.temporaryHpRetaliation.amount!==original.grant.maximum)throw Error('The original retaliation and its spell-owned pool need DM review.');
 if(!clock(worldTime))throw Error('Refresh campaign time before resolving temporary-HP retaliation.');
 if(worldTime>=original.grant.expiresAtWorldTime)return [];
 if(token.spellForm||token.visibility==='dm')throw Error('Resolve retaliation for the original public body with the DM.');
 const simulated={temporaryHp:original.remaining,temporaryHpGrant:structuredClone(original.grant)},captured=[];
 for(const hit of results){
  if(!Number.isSafeInteger(hit.damage)||hit.damage<0||hit.damage>100000)throw Error('Review the original melee-hit damage.');
  const pool=readTemporaryHpPool(simulated);
  if(pool.grant&&pool.remaining>0&&['hit','critical'].includes(hit.outcome)){
   if(!id(hit.unitId))throw Error('Review the original melee-hit identity.');
   captured.push({effectId:effect.id,castId:spell.castId,spellId:spell.id,spellName:effect.name,sourceActorKey:spell.sourceActorKey,sourceTokenId:token.id,hitUnitId:hit.unitId,remainingBeforeHit:pool.remaining,capture:structuredClone(spell.temporaryHpRetaliation)});
  }
  if(hit.damage)absorbTemporaryHp(simulated,hit.damage,{worldTime});
 }
 return captured;
}

export function createTemporaryHpRetaliationRequest(event){
 return {schemaVersion:4,capabilities:['temporary-hp-retaliation-v1'],id:event.id,status:'pending',spellId:event.spellId,spellName:event.spellName+' — melee retaliation',createdAtMillis:event.atMillis,sourceActorKey:event.sourceActorKey,sourceTokenId:event.sourceTokenId,sourceCollection:'tokens',mapId:event.mapId,sceneId:event.sceneId,floorId:event.floorId,slotLevel:0,attackCategory:'spell',maxTargets:1,targets:[{...event.target,collection:'tokens'}],attack:null,save:null,damage:[{formula:String(event.capture.amount),total:event.capture.amount,rolls:[],damageType:event.capture.damageType,criticalBonus:0}],healing:[],temporaryHp:0,conditions:[],removesConditions:[],modifiers:[],units:[],concentration:false,spellDuration:'Instantaneous',rules:{},castingContext:{worldTime:event.atWorldTime},notes:'Cold retaliation from the spell-owned temporary HP present before the original melee hit. No attack, save, reaction, action or spell slot is spent. The saved hit remains valid after the pool is exhausted or removed.',temporaryHpRetaliation:{version:1,eventId:event.id,originalAttackId:event.originalAttackId,hitUnitId:event.hitUnitId,effectId:event.effectId,castId:event.castId,capture:structuredClone(event.capture)}};
}

export function validTemporaryHpRetaliationRequest(request={}){
 if(request.temporaryHpRetaliation===undefined)return true;
 const value=request.temporaryHpRetaliation,damage=request.damage?.[0],target=request.targets?.[0];
 const allowed=['schemaVersion','capabilities','id','status','spellId','spellName','createdAtMillis','sourceActorKey','sourceTokenId','sourceCollection','mapId','sceneId','floorId','slotLevel','attackCategory','maxTargets','targets','attack','save','damage','healing','temporaryHp','conditions','removesConditions','modifiers','units','concentration','spellDuration','rules','castingContext','notes','temporaryHpRetaliation','concentrationStartedAtMillis','results','resolvedAtMillis','interruption','reactions'];
 if(!Object.keys(request).every(key=>allowed.includes(key))||!exact(target,['tokenId','characterId','monsterId','name','sceneId','floorId','collection'])||typeof target.name!=='string'||target.name.length>300||![target.characterId,target.monsterId,target.sceneId,target.floorId,request.mapId,request.sceneId,request.floorId].every(value=>value===''||id(value)))return false;
 return exact(value,['version','eventId','originalAttackId','hitUnitId','effectId','castId','capture'])&&value.version===1&&[value.eventId,value.originalAttackId,value.hitUnitId,value.effectId,value.castId,request.id,request.sourceTokenId,request.spellId].every(id)&&request.id===value.eventId&&validTemporaryHpRetaliationCapture(value.capture)&&actorKey(request.sourceActorKey)&&request.schemaVersion===4&&request.capabilities?.length===1&&request.capabilities[0]==='temporary-hp-retaliation-v1'&&request.sourceCollection==='tokens'&&request.slotLevel===0&&request.attackCategory==='spell'&&request.maxTargets===1&&request.targets?.length===1&&target.collection==='tokens'&&id(target.tokenId)&&Boolean(target.characterId)!==Boolean(target.monsterId)&&request.attack===null&&request.save===null&&request.concentration===false&&request.spellDuration==='Instantaneous'&&request.temporaryHp===0&&request.damage?.length===1&&exact(damage,['formula','total','rolls','damageType','criticalBonus'])&&damage.formula===String(value.capture.amount)&&damage.total===value.capture.amount&&damage.damageType===value.capture.damageType&&damage.criticalBonus===0&&Array.isArray(damage.rolls)&&damage.rolls.length===0&&['healing','conditions','removesConditions','modifiers','units'].every(key=>Array.isArray(request[key])&&request[key].length===0)&&exact(request.rules,[])&&exact(request.castingContext,['worldTime'])&&clock(request.castingContext.worldTime)&&!request.entity&&!request.temporaryHpPool&&!request.followUps&&!request.forcedMovement&&!request.riders&&!request.areaPlacement&&!request.weaponDamage&&!request.weaponBuff&&!request.charm&&!request.defense;
}

export function readTemporaryHpRetaliations(room={}){
 const rows=room.spellTemporaryHpRetaliations??[];
 if(!Array.isArray(rows)||rows.length>128||new Set(rows.map(row=>row?.id)).size!==rows.length||new Set(rows.map(row=>JSON.stringify([row?.sourceActorKey,row?.target?.characterId||row?.target?.monsterId,row?.originalAttackId,row?.hitUnitId]))).size!==rows.length||new TextEncoder().encode(JSON.stringify(rows)).length>200000)throw Error('Retain and archive the temporary-HP retaliation history before resolving another hit.');
 for(const row of rows){
  if(!exact(row,['version','id','effectId','castId','spellId','spellName','sourceActorKey','sourceTokenId','originalAttackId','hitUnitId','remainingBeforeHit','capture','target','mapId','sceneId','floorId','atWorldTime','atMillis','byUid','status','request'])||row.version!==1||![row.id,row.effectId,row.castId,row.spellId,row.sourceTokenId,row.originalAttackId,row.hitUnitId,row.byUid].every(id)||!actorKey(row.sourceActorKey)||!amount(row.remainingBeforeHit)||row.remainingBeforeHit>row.capture?.amount||!validTemporaryHpRetaliationCapture(row.capture)||!clock(row.atWorldTime)||!Number.isSafeInteger(row.atMillis)||row.atMillis<0||!['pending','applied','dismissed'].includes(row.status)||!validTemporaryHpRetaliationRequest(row.request)||retaliationSignature(row.request)!==retaliationSignature(createTemporaryHpRetaliationRequest(row)))throw Error('Review the saved original melee retaliation.');
 }
 return rows;
}

export function assertTemporaryHpRetaliationReceipt(room,request,{sourceActorKey}){
 const rows=readTemporaryHpRetaliations(room),row=rows.find(value=>value.sourceActorKey===sourceActorKey&&value.request.id===request.id);
 if(request.temporaryHpRetaliation===undefined){if(row)throw Error('The protected retaliation cannot be stripped from its original hit.');return;}
 if(!row||row.status!=='pending'||!validTemporaryHpRetaliationRequest(request))throw Error('The original temporary-HP retaliation needs DM review.');
 const original=structuredClone(request);for(const key of ['concentrationStartedAtMillis','results','resolvedAtMillis','interruption','reactions'])delete original[key];original.status='pending';
 if(retaliationSignature(original)!==retaliationSignature(row.request))throw Error('The protected retaliation amount or actual attacker changed.');
}

export function settleTemporaryHpRetaliation(room,request,options){
 if(!request.temporaryHpRetaliation)return null;
 assertTemporaryHpRetaliationReceipt(room,request,options);
 const rows=structuredClone(readTemporaryHpRetaliations(room));rows.find(row=>row.id===request.temporaryHpRetaliation.eventId).status=options.dismiss?'dismissed':'applied';return rows;
}
