import {readSpellMaximumHp,rebaseSpellMaximumHp,SPELL_MAXIMUM_HP_LIMITS} from './spellMaximumHp.js';

const record=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const review=reason=>({needsReview:true,reason});
const validId=value=>typeof value==='string'&&value===value.trim()&&value.length>0&&value.length<=180&&!/[\u0000-\u001f/]/.test(value);

// Calculation/rendering may read this projection without inventing campaign
// time. Expiration belongs to an authoritative transaction using fresh time.
export function readCharacterMaximumHp(character={}){
 const combat=character?.combat;
 if(!record(combat)||combat.spellMaximumHp===undefined)return {needsReview:false,baseMaximum:combat?.maxHp??character?.maxHp,ledger:null};
 const ids=[character.id,character.docId,character.firestoreDocumentId].filter(value=>value!==undefined&&value!==null&&value!=='');
 if(!ids.length||ids.some(value=>!validId(value))||new Set(ids).size!==1)return review('The maximum-HP effects belong to a saved character. Review its document identity before editing HP.');
 const ownerKey='characters:'+ids[0],saved=readSpellMaximumHp(combat,{ownerKey});
 if(saved.needsReview)return saved;
 return {...saved,ownerKey,baseMaximum:saved.ledger.baseMaximum};
}

export function rebaseCharacterMaximumHp(character,baseMaximum,{restoreCurrent=false}={}){
 if(!record(character)||!record(character.combat)||!Number.isSafeInteger(baseMaximum)||baseMaximum<1||baseMaximum>SPELL_MAXIMUM_HP_LIMITS.maximum)return review('Review the calculated base HP maximum before updating this character.');
 const saved=readCharacterMaximumHp(character);
 if(saved.needsReview)return saved;
 const combat=character.combat;
 if(saved.ledger){
  // Keep the saved snapshot's time. Hydration and a level/Constitution change
  // cannot advance the room clock, end a spell, or supply ordinary healing.
  try{rebaseSpellMaximumHp(combat,baseMaximum,{ownerKey:saved.ownerKey,worldTime:saved.ledger.asOfWorldTime});}
  catch(error){return review(error.message);}
 }else{
  const previous=Number(combat.currentHp);
  combat.maxHp=baseMaximum;
  combat.currentHp=restoreCurrent?baseMaximum:Math.min(baseMaximum,Math.max(0,Number.isFinite(previous)?previous:baseMaximum));
 }
 if(Object.hasOwn(character,'maxHp'))character.maxHp=combat.maxHp;
 if(Object.hasOwn(character,'currentHp'))character.currentHp=combat.currentHp;
 return {needsReview:false,baseMaximum,maximum:combat.maxHp,currentHp:combat.currentHp,spellAdjusted:Boolean(saved.ledger)};
}
