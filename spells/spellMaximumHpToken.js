import {readSpellMaximumHp,expireSpellMaximumHp} from './spellMaximumHp.js';

const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&value===value.trim()&&!/[\u0000-\u001f/]/.test(value);
const number=value=>typeof value==='number'&&Number.isFinite(value)?value:typeof value==='string'&&/^\d+$/.test(value.trim())?Number(value):null;

export function maximumHpTokenContext(token,{tokenId,worldTime}={}){
  if(!token||!id(tokenId)||token.id!==undefined&&token.id!==tokenId||token.visibility==='dm'||token.collection==='dmTokens'||token.spellForm||
    token.linkedCharacterId||token.type==='object'||token.sourceType==='object'||token.linkedObjectId||
    token.linkedMonsterId&&token.linkedMonster?.id&&token.linkedMonsterId!==token.linkedMonster.id){
    throw Error('Review the actual public monster or unlinked physical HP pool with the DM.');
  }
  const monsterId=token.linkedMonsterId||token.linkedMonster?.id;
  if(monsterId&&!id(monsterId))throw Error('The physical HP pool has an invalid creature link.');
  return {ownerKey:'tokens:'+tokenId,bodyKey:monsterId?'monsters:'+monsterId:'unlinked',worldTime};
}

export function readMaximumHpToken(token,context){
  if(token.hp!=null&&(typeof token.hp!=='object'||Array.isArray(token.hp)))throw Error('Review the physical token’s HP record before changing its maximum.');
  const currentHp=number(token.currentHp??token.hp?.current),maxHp=number(token.maxHp??token.hp?.maximum);
  if(token.currentHp!==undefined&&token.hp?.current!==undefined&&number(token.currentHp)!==number(token.hp.current)||
    token.maxHp!==undefined&&token.hp?.maximum!==undefined&&number(token.maxHp)!==number(token.hp.maximum)){
    throw Error('The physical token’s HP mirrors disagree. Review its current and maximum HP.');
  }
  const state={currentHp,maxHp,...(token.spellMaximumHp!==undefined?{spellMaximumHp:structuredClone(token.spellMaximumHp)}:{})};
  const result=readSpellMaximumHp(state,context);if(result.needsReview)throw Error(result.reason);
  return state;
}

export function writeMaximumHpToken(token,state){
  token.currentHp=state.currentHp;token.maxHp=state.maxHp;
  token.hp={...(token.hp||{}),current:state.currentHp,maximum:state.maxHp};
  if(state.spellMaximumHp!==undefined)token.spellMaximumHp=structuredClone(state.spellMaximumHp);
}

export function settleTokenMaximumHpTarget(token,options={}){
  if(token?.spellMaximumHp===undefined)return {changed:false,needsReview:false};
  try{
    const context=maximumHpTokenContext(token,options),state=readMaximumHpToken(token,context);
    const result=expireSpellMaximumHp(state,context);
    const mirrorsChanged=token.currentHp!==state.currentHp||token.maxHp!==state.maxHp||token.hp?.current!==state.currentHp||token.hp?.maximum!==state.maxHp;
    writeMaximumHpToken(token,state);
    return {...result,changed:result.changed||mirrorsChanged,needsReview:false};
  }catch(error){return {changed:false,needsReview:true,reason:error.message};}
}
