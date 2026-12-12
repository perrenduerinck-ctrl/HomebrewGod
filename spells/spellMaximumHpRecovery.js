import {readSpellMaximumHp,expireSpellMaximumHp,endSpellMaximumHp} from './spellMaximumHp.js';

const record=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const exact=(value,keys)=>record(value)&&Object.keys(value).length===keys.length&&Object.keys(value).every(key=>keys.includes(key));
const profileKeys=['version','removalTag','selection'];
const factKeys=['version','ownerKey','bodyKey','currentHp','maximum','revision','asOfWorldTime','candidates'];
const candidateKeys=['id','castId','spellId','amount','expiresAtWorldTime'];

// Recovery ends explicitly tagged reductions. It never removes maximum-HP
// increases, guesses a disease from a spell name, or supplies ordinary healing.
export function validSpellMaximumHpRecoveryProfile(profile){
 return exact(profile,profileKeys)&&profile.version===1&&
  ['disease-removal','maximum-hp-restoration'].includes(profile.removalTag)&&
  ['all-eligible','one-effect'].includes(profile.selection);
}

function projection(state,profile,context){
 if(!validSpellMaximumHpRecoveryProfile(profile))throw Error('Choose supported maximum-HP recovery rules.');
 const current=readSpellMaximumHp(state,context);if(current.needsReview)throw Error(current.reason);
 // Copy only this subsystem's plain saved fields. Actors and tokens may also
 // contain real database SDK values that must retain their prototypes.
 const projected={currentHp:current.currentHp,maxHp:current.maximum,
  ...(current.ledger?{spellMaximumHp:current.ledger}:{})};
 const expiration=expireSpellMaximumHp(projected,context),ledger=projected.spellMaximumHp;
 const candidates=(ledger?.entries||[]).filter(entry=>entry.kind==='reduction'&&entry.removalTags.includes(profile.removalTag))
  .map(({id,castId,spellId,amount,expiresAtWorldTime})=>({id,castId,spellId,amount,expiresAtWorldTime}));
 const facts={version:1,ownerKey:context.ownerKey,bodyKey:ledger?.bodyKey??null,
  currentHp:projected.currentHp,maximum:projected.maxHp,revision:ledger?.revision??0,
  asOfWorldTime:ledger?.asOfWorldTime??null,candidates};
 return {projected,expiration,facts};
}

// Use the same projection for the DM's choices and the fresh transaction. A
// preview does not mutate the saved HP pool or silently commit expiration.
export function previewSpellMaximumHpRecovery(state,profile,context){
 const {projected,expiration,facts}=projection(state,profile,context);
 return {facts,expiredIds:expiration.expiredIds,maximum:projected.maxHp,currentHp:projected.currentHp};
}

function sameFacts(expected,actual){
 if(!exact(expected,factKeys)||factKeys.filter(key=>key!=='candidates').some(key=>expected[key]!==actual[key])||
  !Array.isArray(expected.candidates)||expected.candidates.length!==actual.candidates.length)return false;
 return expected.candidates.every((row,index)=>exact(row,candidateKeys)&&candidateKeys.every(key=>row[key]===actual.candidates[index][key]));
}

// Authority and the cast's one-time result receipt belong to the transaction
// caller. Even on failure, this helper never partly mutates a live HP pool.
export function applySpellMaximumHpRecovery(state,profile,choice,context){
 const {projected,expiration,facts}=projection(state,profile,context);
 const choiceKeys=profile.selection==='one-effect'?['expected','effectId','castId']:['expected'];
 if(!exact(choice,choiceKeys)||!sameFacts(choice.expected,facts))throw Error('The maximum-HP recovery choices changed. Review the current effects and HP before applying this result.');
 let selected=facts.candidates;
 if(profile.selection==='one-effect'){
  if(!selected.length){
   if(choice.effectId!==null||choice.castId!==null)throw Error('That maximum-HP reduction is no longer available for recovery.');
  }else{
   selected=selected.filter(row=>row.id===choice.effectId&&row.castId===choice.castId);
   if(selected.length!==1)throw Error('Choose one exact current maximum-HP reduction for this recovery.');
  }
 }
 const previousMaximum=projected.maxHp;
 for(const entry of selected)endSpellMaximumHp(projected,{effectId:entry.id,castId:entry.castId,reason:profile.removalTag},context);
 const changed=expiration.changed||selected.length>0;
 if(changed){
  state.currentHp=projected.currentHp;state.maxHp=projected.maxHp;
  if(projected.spellMaximumHp!==undefined)state.spellMaximumHp=projected.spellMaximumHp;
 }
 return {changed,previousMaximum,maximum:projected.maxHp,currentHp:projected.currentHp,
  restoredMaximum:projected.maxHp-previousMaximum,expiredIds:expiration.expiredIds,
  recoveredEffectIds:selected.map(row=>row.id),recoveredCastIds:selected.map(row=>row.castId)};
}
