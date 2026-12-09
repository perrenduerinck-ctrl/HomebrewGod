import {readSpellMaximumHp,rebaseSpellMaximumHp,expireSpellMaximumHp,SPELL_MAXIMUM_HP_LIMITS} from './spellMaximumHp.js';

const record=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const review=reason=>({needsReview:true,reason});
const validId=value=>typeof value==='string'&&value===value.trim()&&value.length>0&&value.length<=180&&!/[\u0000-\u001f/]/.test(value);

// Calculation/rendering may read this projection without inventing campaign
// time. Expiration belongs to an authoritative transaction using fresh time.
export function readCharacterMaximumHp(character={}, {characterId}={}){
 const combat=character?.combat;
 if(!record(combat)||combat.spellMaximumHp===undefined)return {needsReview:false,baseMaximum:combat?.maxHp??character?.maxHp,ledger:null};
 const ids=[characterId,character.id,character.docId,character.firestoreDocumentId].filter(value=>value!==undefined&&value!==null&&value!=='');
 if(!ids.length||ids.some(value=>!validId(value))||new Set(ids).size!==1)return review('The maximum-HP effects belong to a saved character. Review its document identity before editing HP.');
 const ownerKey='characters:'+ids[0],saved=readSpellMaximumHp(combat,{ownerKey});
 if(saved.needsReview)return saved;
 return {...saved,ownerKey,baseMaximum:saved.ledger.baseMaximum};
}

export function expireCharacterMaximumHp(character,{characterId,worldTime}={}){
 const saved=readCharacterMaximumHp(character,{characterId});
 if(saved.needsReview)return saved;
 if(!saved.ledger)return {needsReview:false,changed:false,spellAdjusted:false};
 let result;
 try{result=expireSpellMaximumHp(character.combat,{ownerKey:saved.ownerKey,worldTime});}
 catch(error){return review(error.message);}
 const mirrorsChanged=Object.hasOwn(character,'maxHp')&&character.maxHp!==character.combat.maxHp||Object.hasOwn(character,'currentHp')&&character.currentHp!==character.combat.currentHp;
 if(Object.hasOwn(character,'maxHp'))character.maxHp=character.combat.maxHp;
 if(Object.hasOwn(character,'currentHp'))character.currentHp=character.combat.currentHp;
 return {...result,changed:result.changed||mirrorsChanged,needsReview:false,spellAdjusted:true};
}

// A transaction has already verified the public token-to-character link.
// Forms have another physical HP pool and must never receive this mirror.
export function settleCharacterMaximumHpTarget(character,token,context={}){
 if(character?.combat?.spellMaximumHp===undefined)return {needsReview:false,changed:false};
 if(!token?.linkedCharacterId||token.spellForm)return review('Resolve this transformed or unlinked maximum-HP pool with the DM.');
 const result=expireCharacterMaximumHp(character,{characterId:token.linkedCharacterId,worldTime:context.worldTime});
 if(result.needsReview)return result;
 const combat=character.combat;
 const changed=result.changed||token.currentHp!==combat.currentHp||token.maxHp!==combat.maxHp||token.hp?.current!==combat.currentHp||token.hp?.maximum!==combat.maxHp||character.currentHp!==combat.currentHp||character.maxHp!==combat.maxHp;
 character.currentHp=combat.currentHp;character.maxHp=combat.maxHp;
 token.currentHp=combat.currentHp;token.maxHp=combat.maxHp;token.hp={...(token.hp||{}),current:combat.currentHp,maximum:combat.maxHp};
 return {...result,changed};
}

export function rebaseCharacterMaximumHp(character,baseMaximum,{restoreCurrent=false}={}){
 if(!record(character)||!record(character.combat)||!Number.isFinite(baseMaximum)||baseMaximum<1)return review('Review the calculated base HP maximum before updating this character.');
 const saved=readCharacterMaximumHp(character);
 if(saved.needsReview)return saved;
 if(saved.ledger&&(!Number.isSafeInteger(baseMaximum)||baseMaximum>SPELL_MAXIMUM_HP_LIMITS.maximum))return review('The new base maximum is outside the supported spell-adjustment bounds. Review its active effects before changing HP.');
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
