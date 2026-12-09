const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const copy=structuredClone;
export const DEFAULT_REPEAT_ATTACK_RULES=Object.freeze({version:1,proximity:'weapon'});
export function validRepeatAttackRules(value){return plain(value)&&Object.keys(value).length===2&&value.version===1&&['weapon','caster'].includes(value.proximity);}
export function readRepeatAttackRules(room={}){
 const value=room.spellRepeatAttackRules??DEFAULT_REPEAT_ATTACK_RULES;
 if(!validRepeatAttackRules(value))throw Error('The campaign’s spell-weapon rules need DM review.');return copy(value);
}
export function repeatAttackRulesIdentity(room={}){const value=readRepeatAttackRules(room);return JSON.stringify([value.version,value.proximity]);}
export function describeRepeatAttackRules(value){if(!validRepeatAttackRules(value))return 'Review the saved spell-weapon rules.';return 'Close-range effects use '+(value.proximity==='weapon'?'the floating weapon’s distance (homebrew)':'the caster’s distance')+'. Sight and fear checks belong to the caster; attack statistics come from the original casting.';}
export async function saveRepeatAttackRules(d){
 const {db,doc,runTransaction,serverTimestamp,roomCode,userUid,rules,expectedRules}=d;
 if(!validRepeatAttackRules(rules))throw Error('Choose valid spell-weapon campaign rules.');
 const scope=()=>{const current=d.getCurrentScope?.()||d;if(current.roomCode!==roomCode||current.userUid!==userUid)throw Error('The room or account changed before saving campaign rules.');};
 return runTransaction(db,async tx=>{
  scope();const ref=doc(db,'rooms',roomCode),snap=await tx.get(ref);if(!snap.exists()||snap.data().dmUid!==userUid)throw Error('Only the current room DM can change spell-weapon rules.');
  const room=snap.data(),current=repeatAttackRulesIdentity(room),wanted=repeatAttackRulesIdentity({spellRepeatAttackRules:rules});
  if(room.spellRepeatAttackRules&&current===wanted)return {alreadySaved:true};
  if(current!==expectedRules)throw Error('The campaign rules changed. Refresh before saving.');
  scope();tx.update(ref,{spellRepeatAttackRules:copy(rules),updatedAt:serverTimestamp()});return {alreadySaved:false};
 });
}
