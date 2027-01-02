import {turnBuffConditionImmunities,validTurnBuffCapture} from './spellTurnBuffProfile.js';
import {captureHitTurnTiming,validHitTurnTiming,hitTurnOpportunity,hitTurnSignature} from './spellHitTurnTiming.js';
import {assertTemporaryHpPoolFacts,readTemporaryHpPool,absorbTemporaryHp,grantTemporaryHpPool,releaseTemporaryHpPool} from './spellTemporaryHp.js';

// Reuse the physical start-turn cursor already used by recurring spell effects.
// Missing history asks for a recorded DM decision; it does not fabricate turns.
export const captureTurnBuffTiming=captureHitTurnTiming;
export function normalizeTurnBuffTiming(spell={}){
 if(spell.turnBuffTurn===undefined&&!spell.turnBuffTurnNeedsReview)return{};
 return validHitTurnTiming(spell.turnBuffTurn)&&spell.turnBuffTurn.tokenId===spell.turnBuff?.targetTokenId&&!spell.turnBuffTurnNeedsReview?{turnBuffTurn:structuredClone(spell.turnBuffTurn)}:{turnBuffTurn:null,turnBuffTurnNeedsReview:true};
}
export function assertTurnBuffEffect(effect,{requireTiming=false}={}){
 const cap=effect?.spell?.turnBuff;if(!validTurnBuffCapture(cap))throw Error('Review the original turn-buff capture.');
 turnBuffConditionImmunities([effect],{targetActorKey:cap.targetActorKey,tokenId:cap.targetTokenId});
 if(requireTiming&&(effect.spell.turnBuffTurnNeedsReview||!validHitTurnTiming(effect.spell.turnBuffTurn)||effect.spell.turnBuffTurn.tokenId!==cap.targetTokenId))throw Error('Review the original recipient’s turn-buff schedule.');
 return cap;
}
export function turnBuffOpportunity(effect,room){
 const cap=assertTurnBuffEffect(effect,{requireTiming:true});
 const opportunity=hitTurnOpportunity({spell:{afterHitSpell:cap,afterHitTurn:effect.spell.turnBuffTurn}},room);
 return {...opportunity,reason:opportunity.reason.replace(/burning/g,'turn-buff').replace(/applying damage/g,'granting temporary HP')};
}
export const turnBuffEventIdentity=(effect,room)=>hitTurnSignature({effectId:effect.id,capture:assertTurnBuffEffect(effect,{requireTiming:true}),timing:effect.spell.turnBuffTurn,opportunity:turnBuffOpportunity(effect,room)});

// Pure mutation of a transaction-owned HP state, after the caller has verified
// authority, original concentration and one actual start-turn opportunity.
// Existing grants use the same ownership/expiry semantics as False Life.
export function applyTurnBuffTemporaryHp(state,effect,{worldTime,expectedPool,choice=''}={}){
 const cap=assertTurnBuffEffect(effect);
 if(!Number.isFinite(worldTime)||worldTime<cap.startedAtWorldTime||worldTime>=cap.expiresAtWorldTime)throw Error('The original turn-buff deadline ended or needs a clock review.');
 if(choice&&!['keep','replace'].includes(choice))throw Error('Choose whether to keep or replace temporary HP.');
 assertTemporaryHpPoolFacts(state,expectedPool,{worldTime});
 const pool=readTemporaryHpPool(state);if(pool.needsReview)throw Error(pool.reason);
 const next={temporaryHp:pool.remaining,...(pool.grant?{temporaryHpGrant:pool.grant}:{})};absorbTemporaryHp(next,0,{worldTime});
 const before=readTemporaryHpPool(next);if(before.needsReview)throw Error(before.reason);
 let result={applied:false,remaining:before.remaining,previousGrant:before.grant};
 if(cap.amount>0)result=grantTemporaryHpPool(next,{version:2,turnBuff:true,effectId:effect.id,castId:cap.castId,maximum:cap.amount,expiresAtWorldTime:cap.expiresAtWorldTime},{choice});
 state.temporaryHp=next.temporaryHp;if(Object.hasOwn(next,'temporaryHpGrant'))state.temporaryHpGrant=next.temporaryHpGrant;
 return {...result,amount:cap.amount,choice:cap.amount===0?'no-positive-grant':before.remaining>0?choice:'replace-empty'};
}
export function releaseTurnBuffTemporaryHp(state,effect){
 const cap=assertTurnBuffEffect(effect);return releaseTemporaryHpPool(state,{effectId:effect.id,castId:cap.castId});
}
