import {readSpellMaximumHp} from './spellMaximumHp.js';
import {previewSpellMaximumHpRecovery,applySpellMaximumHpRecovery} from './spellMaximumHpRecovery.js';
import {maximumHpTokenContext,readMaximumHpToken,writeMaximumHpToken} from './spellMaximumHpToken.js';

const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&value===value.trim()&&!/[\u0000-\u001f/]/.test(value);
const record=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
function link(token){
 for(const value of [token?.linkedCharacterId,token?.linkedMonsterId,token?.linkedMonster?.id])if(value!==undefined&&value!==null&&value!==''&&!id(value))throw Error('Review this recovery target’s creature identity.');
 if(token?.linkedCharacterId&&(token.linkedMonsterId||token.linkedMonster?.id)||
  token?.linkedMonsterId&&token.linkedMonster?.id&&token.linkedMonsterId!==token.linkedMonster.id)throw Error('Review this recovery target’s conflicting creature links.');
 return token?.linkedCharacterId?'characters:'+token.linkedCharacterId:token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
}
function checkToken(token,tokenId,expected){
 if(!record(token)||!id(tokenId)||token.id!==undefined&&token.id!==tokenId||link(token)!==expected||
  token.visibility==='dm'||token.collection==='dmTokens'||token.spellForm||
  token.type==='object'||token.sourceType==='object'||token.linkedObjectId||token.hp!=null&&!record(token.hp))throw Error('Review the current public creature and physical HP pool before recovery.');
}
function prepare({target,actor=null,actorKey='',token,tokenId,worldTime,aliases=[]}={},readHp=true){
 if(!record(target)||target.tokenId!==tokenId||[target.characterId,target.monsterId].some(value=>value!==undefined&&value!==null&&value!==''&&!id(value))||target.characterId&&target.monsterId)throw Error('Review this recovery’s captured target.');
 const expected=target.characterId?'characters:'+target.characterId:target.monsterId?'monsters:'+target.monsterId:'';
 checkToken(token,tokenId,expected);
 if(actorKey!==expected||expected&&!record(actor)||actor?.visibility==='dm'||
  actor?.id!==undefined&&actor.id!==expected.slice(expected.indexOf(':')+1)||
  actor?.combat?.activeSpellForm||actor?.spellcasting?.activeSpellForm||!Array.isArray(aliases))throw Error('Review the current linked creature and original body before recovery.');
 const character=expected.startsWith('characters:'),mirrors=[{tokenId,token}];
 if(!character&&aliases.length)throw Error('A physical monster HP pool cannot share character HP aliases.');
 if(character){
  const ids=new Set([tokenId]);
  for(const alias of aliases){
   checkToken(alias?.token,alias?.tokenId,expected);
   if(ids.has(alias.tokenId))throw Error('Choose each character HP mirror only once.');
   ids.add(alias.tokenId);mirrors.push(alias);
  }
  if(mirrors.some(row=>row.token.spellMaximumHp!==undefined))throw Error('Review the physical maximum-HP state before mirroring a character’s HP pool.');
 }
 const context=character?{ownerKey:expected,worldTime}:maximumHpTokenContext(token,{tokenId,worldTime});
 if(!readHp)return {context,tracked:(character?actor.combat:token)?.spellMaximumHp!==undefined};
 const state=character?actor.combat:readMaximumHpToken(token,context);
 const saved=readSpellMaximumHp(state,context);if(saved.needsReview)throw Error(saved.reason);
 const projected={currentHp:saved.currentHp,maxHp:saved.maximum,...(saved.ledger?{spellMaximumHp:saved.ledger}:{})};
 return {character,actor,token,tokenId,expected,context,projected,mirrors};
}

// The transaction caller verifies room access, reads every mirror, applies
// spell-specific eligibility and records the cast result once. This helper
// neither authorizes a DM decision nor spends a spell resource.
export function maximumHpRecoveryTargetBinding(options){
 const {context,tracked}=prepare(options,false);
 return {ownerKey:context.ownerKey,bodyKey:context.bodyKey??null,tracked};
}
export function previewMaximumHpRecoveryTarget(options){
 const prepared=prepare(options);
 return previewSpellMaximumHpRecovery(prepared.projected,options.profile,prepared.context);
}
export function applyMaximumHpRecoveryTarget(options){
 const prepared=prepare(options),{projected,context,character,actor,token,mirrors}=prepared;
 const result=applySpellMaximumHpRecovery(projected,options.profile,options.choice,context);
 if(result.changed){
  if(character){
   actor.combat.currentHp=projected.currentHp;actor.combat.maxHp=projected.maxHp;
   if(projected.spellMaximumHp!==undefined)actor.combat.spellMaximumHp=projected.spellMaximumHp;
   actor.currentHp=projected.currentHp;actor.maxHp=projected.maxHp;
   for(const mirror of mirrors){
    mirror.token.currentHp=projected.currentHp;mirror.token.maxHp=projected.maxHp;
    mirror.token.hp={...(mirror.token.hp||{}),current:projected.currentHp,maximum:projected.maxHp};
   }
  }else writeMaximumHpToken(token,projected);
 }
 return {...result,targetTokenId:prepared.tokenId,targetActorKey:prepared.expected,
  mirroredTokenIds:result.changed?mirrors.map(row=>row.tokenId):[]};
}
