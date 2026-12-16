import {spellTurnReviewReason} from './spellTurnReviewModel.js';
import {isKnownDeadCreature} from '../spells/spellHealingEligibility.js';
import {getEffectExpirationReason} from './effectDuration.js';
import {conditionActorKey,conditionEffectMatchesToken} from './conditionSourceRules.js';
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const restricted=record=>Array.isArray(record?.modifiers)&&record.modifiers.some(row=>row.kind==='healing-restriction'&&row.mode==='restricted');
const binding=record=>record?.targetTokenId||(record?.spell||record?.timing?.spell)?.targetActorKey||record?.timing?.conditionBinding?.targetActorKey||record?.targetCharacterId;
const clear=()=>({blocked:false,needsReview:false,reason:''});
const blocked=record=>({blocked:true,needsReview:false,reason:'Healing is prevented by '+(record.name||'an active spell')+'.'});

// knownEffects and inactiveEffectIds come from fresh effect reads (or the UI's
// complete effect snapshot), not from a saved casting declaration. A monster
// library index is not enough to identify the affected physical creature.
export function getHealingBlockState(actor={}, {effects=[],knownEffects=effects,inactiveEffectIds=[],context=null,token={}}={}) {
 if(isKnownDeadCreature(actor,token))return {blocked:true,needsReview:false,reason:'Ordinary healing cannot restore a dead creature.'};
 const current=token||{},logical=conditionActorKey(current),physical=logical.startsWith('monsters:');
 const state=actor?.combat||actor?.spellcasting||{},inactive=new Set(inactiveEffectIds),known=new Map((Array.isArray(knownEffects)?knownEffects:[]).filter(row=>row&&id(row.id)&&id(row.targetTokenId)).map(row=>[row.id,row]));
 const expired=record=>Boolean(context&&getEffectExpirationReason(record,context));let review='';
 const summaries=physical?[...Object.values(actor?.combat?.spellHealingBlocks||{}),...Object.values(actor?.spellcasting?.spellHealingBlocks||{})]:Object.values(state.spellHealingBlocks||{}),scopes=new Map();
 for(const row of summaries)if(restricted(row)&&!expired(row)&&id(row.id)&&id(row.targetTokenId)){
  const raw=(row.spell||row.timing?.spell)?.targetActorKey,owner=typeof raw==='string'&&raw?raw:logical,key=JSON.stringify([row.targetTokenId,owner]);if(!scopes.has(row.id))scopes.set(row.id,new Map());scopes.get(row.id).set(key,row);
 }
 for(const summary of summaries){
  if(!restricted(summary)||expired(summary))continue;
  let record=summary;
  if(physical){
   if(inactive.has(summary.id))continue;
   if(!id(current.id)){review='The affected monster token needs DM review before healing.';continue;}
   const actual=known.get(summary.id);
   if(actual){if(!conditionEffectMatchesToken(actual,current)||!restricted(actual)||expired(actual))continue;record=actual;}
   else if((scopes.get(summary.id)?.size||0)>1){review='The healing restriction has conflicting creature bindings. Ask the DM to review it before healing.';continue;}
   else if(summary.targetTokenId!==undefined){
    if(!id(summary.targetTokenId)){review='The healing restriction’s affected creature needs DM review before healing.';continue;}
    if(!conditionEffectMatchesToken(summary,current))continue;
   }else if(scopes.get(summary.id)?.size===1){const proof=[...scopes.get(summary.id).values()][0],owner=(proof.spell||proof.timing?.spell)?.targetActorKey||logical;record={...summary,targetTokenId:proof.targetTokenId,spell:{...(summary.spell||summary.timing?.spell||{}),targetActorKey:owner}};if(!conditionEffectMatchesToken(record,current))continue;}
   else{review='The older healing restriction ('+(typeof summary.name==='string'?summary.name.slice(0,120):'unnamed spell')+') needs DM review to identify its affected creature before healing.';continue;}
  }
  if(context&&spellTurnReviewReason(record,context)){review='The healing restriction’s turn ending needs DM review before healing.';continue;}
  return blocked(record);
 }
 for(const record of Array.isArray(effects)?effects:[]){
  if(!restricted(record)||expired(record)||physical&&inactive.has(record.id))continue;
  if(physical&&!id(current.id)&&binding(record)){review='The affected monster token needs DM review before healing.';continue;}
  if((logical||id(current?.id))&&binding(record)&&!conditionEffectMatchesToken(record,current))continue;
  if(context&&spellTurnReviewReason(record,context)){review='The healing restriction’s turn ending needs DM review before healing.';continue;}
  return blocked(record);
 }
 return review?{blocked:false,needsReview:true,reason:review}:clear();
}

// Keep the existing string interface for sheet actions and display callers.
export function getHealingBlockReason(actor={},options={}) {return getHealingBlockState(actor,options).reason;}
export function summarizeHealingBlock(record) {
 return restricted(record)
  ? {id:record.id,name:record.name,sourceId:record.sourceId,...(id(record.targetTokenId)?{targetTokenId:record.targetTokenId}:{}),duration:structuredClone(record.duration),spell:structuredClone(record.spell||record.timing?.spell||{}),modifiers:[{kind:'healing-restriction',mode:'restricted'}]} : null;
}
