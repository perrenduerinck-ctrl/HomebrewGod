import {turnBuffConditionImmunities} from '../spells/spellTurnBuffProfile.js';
// Condition provenance is independent of a spell name or token alias.
const known=new Set(['charmed','frightened']);
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
const tokenId=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/')?value:'';
const actorId=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value)?value:'';
const conditionId=row=>String(typeof row==='string'?row:row?.definitionId||row?.id||row?.name||'').trim().toLowerCase();
const sourceKey=row=>actorId(row?.spell?.sourceActorKey||(row?.timing?.conditionBinding?.version===1&&row.timing.conditionBinding.sourceVerified?row.timing.conditionBinding.sourceActorKey:'')||row?.sourceActorKey);
const sourceId=row=>tokenId(row?.sourceId||row?.sourceTokenId);
export function conditionActorKey(token={}){
 token ||= {};const form=token.spellForm;
 if(['characters','monsters'].includes(form?.originalActorKind)&&tokenId(form.originalActorId))return form.originalActorKind+':'+form.originalActorId;
 return tokenId(token.linkedCharacterId)?'characters:'+token.linkedCharacterId:tokenId(token.linkedMonsterId||token.linkedMonster?.id)?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
}

// Character aliases represent one creature; a monster library link may supply
// several independent creatures. Saved effects stay on their physical targets.
export function conditionEffectMatchesToken(record={},token={}){
 record||={};token||={};const key=(record.spell||record.timing?.spell)?.targetActorKey||record.timing?.conditionBinding?.targetActorKey||(record.targetCharacterId?'characters:'+record.targetCharacterId:'');
 if(!key)return record.targetTokenId===token.id;
 return typeof key==='string'&&key===conditionActorKey(token)&&(!key.startsWith('monsters:')||record.targetTokenId===token.id);
}
// Only call on transaction-owned clones after the referenced effects end.
export function clearEndedEffectReferences(actor={},ids=[]){
 const changed=[];
 for(const field of ['combat','spellcasting']){
  const state=actor[field];if(!state||typeof state!=='object'||Array.isArray(state))continue;let touched=false;
  for(const name of ['effectConditions','spellHealingBlocks'])if(state[name]&&typeof state[name]==='object')for(const id of ids)if(Object.hasOwn(state[name],id)){delete state[name][id];touched=true;}
  if(touched)changed.push(field);
 }
 return changed;
}

export function findConditionTargetToken(record={},tokens=[]){
 const available=tokens.filter(token=>token.visibility!=='dm'&&token.collection!=='dmTokens'&&conditionEffectMatchesToken(record,token));
 return available.find(token=>token.id===record.targetTokenId)||available[0]||null;
}

export function normalizeConditionBinding(value,{sourceTokenId='',targetTokenId=''}={}){
 if(value==null)return undefined;
 if(!plain(value)||Object.keys(value).some(key=>!['version','sourceTokenId','sourceActorKey','sourceVerified','targetTokenId','targetActorKey'].includes(key))||value.version!==1||typeof value.sourceVerified!=='boolean'||value.sourceTokenId!==sourceTokenId||value.targetTokenId!==targetTokenId||!tokenId(value.targetTokenId)||!(value.sourceTokenId===''||tokenId(value.sourceTokenId))||![value.sourceActorKey,value.targetActorKey].every(key=>key===''||actorId(key))||value.sourceVerified&&!value.sourceTokenId||!value.sourceVerified&&value.sourceActorKey!=='')return null;
 return Object.freeze({version:1,sourceTokenId:value.sourceTokenId,sourceActorKey:value.sourceActorKey,sourceVerified:value.sourceVerified,targetTokenId:value.targetTokenId,targetActorKey:value.targetActorKey});
}
export function captureConditionBinding({sourceToken=null,targetToken=null,sourceTokenId='',targetTokenId=''}={}){
 const sourceVerified=Boolean(sourceToken&&sourceToken.id===sourceTokenId&&sourceToken.visibility!=='dm'&&sourceToken.collection!=='dmTokens');
 return normalizeConditionBinding({version:1,sourceTokenId,sourceActorKey:sourceVerified?conditionActorKey(sourceToken):'',sourceVerified,targetTokenId,targetActorKey:targetToken&&targetToken.id===targetTokenId&&targetToken.visibility!=='dm'&&targetToken.collection!=='dmTokens'?conditionActorKey(targetToken):''},{sourceTokenId,targetTokenId});
}

// Generated condition IDs are mirrors of saved effects, not additional unknown
// sources. Explicit old conditions without provenance still need a DM decision.
export function collectConditionSources({actor={},token={},effects=[],inactiveEffectIds=[]}={}){
 const result=new Map(),inactive=new Set(inactiveEffectIds),real=new Map(),accounted=new Set();
 const add=(row,definitionId,id)=>{
  if(!known.has(definitionId))return;
  const binding=row?.timing?.conditionBinding;
  const value={id:tokenId(id)||'legacy:'+definitionId,definitionId,sourceId:sourceId(row),sourceActorKey:sourceKey(row),...(binding?.version===1&&!row?.spell?.sourceActorKey?{sourceBindingVersion:1,sourceVerified:binding.sourceVerified}:{})};
  result.set(JSON.stringify(value),value);
 };
 for(const row of Array.isArray(effects)?effects:[]){
  const definitionId=conditionId(row);
  if(!known.has(definitionId)||row?.type&&row.type!=='condition')continue;
  if(sourceKey(row)||sourceId(row)||tokenId(row?.targetTokenId)||row?.definitionId&&row.id!==row.definitionId){accounted.add(definitionId);if(inactive.has(row.id))continue;real.set(row.id,row);add(row,definitionId,row.id);}
 }
 for(const state of [actor,actor.combat,actor.spellcasting,token]){
  for(const [id,value] of Object.entries((state===token||!conditionActorKey(token).startsWith('monsters:'))&&plain(state?.effectConditions)?state.effectConditions:{})){
   accounted.add(conditionId(value));
   if(inactive.has(id)||real.has(id))continue;
   add(plain(value)?value:{},conditionId(value),id);
  }
  for(const row of Array.isArray(state?.conditions)?state.conditions:[])add(plain(row)?row:{},conditionId(row),'legacy:'+conditionId(row));
 }
 for(const row of Array.isArray(effects)?effects:[]){
  const definitionId=conditionId(row);
  if(!inactive.has(row?.id)&&known.has(definitionId)&&!accounted.has(definitionId)&&![...result.values()].some(value=>value.definitionId===definitionId))add(row,definitionId,'legacy:'+definitionId);
 }
 if(result.size>256)throw Error('Too many condition sources to verify. Ask the DM to review active conditions.');
 const immune=new Set(turnBuffConditionImmunities(effects.filter(effect=>!inactive.has(effect.id)),{targetActorKey:conditionActorKey(token),tokenId:token.id}));
 return [...result.values()].filter(row=>!immune.has(row.definitionId));
}

export function conditionSourceRelation(condition,target={},tokens=[]){
 target ||= {};const key=sourceKey(condition),id=sourceId(condition),targetKey=conditionActorKey(target),source=tokens.find(token=>token?.id===id);
 if(condition?.sourceBindingVersion===1&&condition.sourceVerified!==true)return 'unknown';
 if(key&&targetKey){
  if(key!==targetKey)return 'other';
  if(!key.startsWith('monsters:'))return 'same';
  if(!id||!target.id)return 'unknown';
  if(id===target.id)return 'same';
  return source&&conditionActorKey(source)===key?'other':'unknown';
 }
 if(condition?.sourceBindingVersion===1&&!key){
  if(id&&target.id===id)return targetKey?'unknown':'same';
  return source&&!conditionActorKey(source)?'other':'unknown';
 }
 // Old token-only records cannot prove that a linked token still represents
 // the original source. A DM must review them instead of silently rebinding.
 if(!key&&targetKey&&condition?.sourceBindingVersion!==1)return 'unknown';
 if(id&&target.id===id){if(key&&source&&conditionActorKey(source)!==key)return 'unknown';return 'same';}
 if(source){const resolved=conditionActorKey(source);if(resolved&&targetKey)return resolved===targetKey?'same':'other';if(!resolved&&!key&&id&&target.id)return 'other';}
 return 'unknown';
}

export function reviewCharmedHarm({conditions=[],target={},tokens=[],harmful=true}={}){
 if(!harmful)return {blocked:false,needsReview:false,sourceIds:[]};
 const matches=conditions.filter(row=>conditionId(row)==='charmed').map(row=>({row,relation:conditionSourceRelation(row,target,tokens)})),blocked=matches.filter(row=>row.relation==='same');
 return {blocked:Boolean(blocked.length),needsReview:!blocked.length&&matches.some(row=>row.relation==='unknown'),sourceIds:[...new Set(blocked.map(({row})=>sourceId(row)||sourceKey(row))) ]};
}

export function assertCharmedHarmAllowed(review={},reason=''){
 if(reason!=null&&(typeof reason!=='string'||reason.length>500))throw Error('Keep the DM charm-source review within 500 characters.');
 if(review.blocked)throw Error('Charmed: this creature cannot attack the creature that charmed it.');
 const note=String(reason||'').trim();
 if(review.needsReview&&!note)throw Error('The charm source is unknown. The DM must confirm this target is not the charmer and record a reason.');
 return review.needsReview?'DM charm-source review: '+note:'';
}

export function reviewFearVisibility({conditions=[],visibility={}}={}){
 const facts=conditions.filter(row=>conditionId(row)==='frightened').map(row=>{if(row?.sourceBindingVersion===1&&row.sourceVerified!==true)return null;const bound=sourceKey(row),key=bound.startsWith('monsters:')?sourceId(row):bound||sourceId(row);return key&&Object.hasOwn(visibility,key)?visibility[key]:null;});
 if(facts.some(value=>value===true))return {mode:'disadvantage',needsReview:false};
 return {mode:'normal',needsReview:facts.some(value=>value!==false)};
}

const point=value=>value&&['x','y','z'].every(key=>Number.isFinite(value[key])&&Math.abs(value[key])<=1e9);
function resolveSourceToken(condition,tokens){
 const id=sourceId(condition),key=sourceKey(condition),direct=tokens.find(token=>token?.id===id);
 if(condition?.sourceBindingVersion===1&&condition.sourceVerified!==true)return null;
 if(!key&&direct&&conditionActorKey(direct))return null;
 if(direct&&(!key||conditionActorKey(direct)===key))return direct;
 if(key.startsWith('monsters:'))return null;
 const aliases=key?tokens.filter(token=>conditionActorKey(token)===key):[];
 return aliases.length===1?aliases[0]:null;
}
export function reviewFearMovement({conditions=[],tokens=[],path=[],willing=true,sceneId='',floorId='',mapId='',positionFor=token=>token.position}={}){
 if(!Array.isArray(path)||path.length<2||path.length>201||!path.every(point))throw Error('Choose a bounded path with known three-dimensional positions.');
 if(typeof willing!=='boolean')throw Error('Confirm whether this movement is voluntary.');
 if(!willing)return {blocked:false,needsReview:false,reason:'forced-movement'};
 let unknown=false;const blocked=[];
 for(const condition of conditions.filter(row=>conditionId(row)==='frightened')){
  const token=resolveSourceToken(condition,tokens),position=token&&positionFor(token);
  if(!token||!point(position)||String(token.sceneId||'')!==sceneId||String(token.floorId||'')!==floorId||mapId&&String(token.mapId||'')!==mapId){unknown=true;continue;}
  for(let i=1;i<path.length;i++){
   const start=path[i-1],end=path[i],dot=['x','y','z'].reduce((sum,key)=>sum+(start[key]-position[key])*(end[key]-start[key]),0);
   // A segment can approach the source before passing it and ending farther away.
   if(dot< -1e-7){blocked.push(sourceId(condition)||sourceKey(condition));break;}
  }
 }
 return {blocked:Boolean(blocked.length),needsReview:!blocked.length&&unknown,sourceIds:[...new Set(blocked)]};
}
