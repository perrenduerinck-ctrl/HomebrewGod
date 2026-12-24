import {recoveryConditionId} from './spellRecovery.js';
import {validSpellRecoveryRequest} from './spellRecoveryCapture.js';
import {maximumHpRecoveryTargetBinding,previewMaximumHpRecoveryTarget,applyMaximumHpRecoveryTarget} from './spellMaximumHpRecoveryTarget.js';
const record=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const canonical=value=>JSON.stringify(value,(_key,row)=>record(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const key=token=>token?.linkedCharacterId?'characters:'+token.linkedCharacterId:token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
function options(request,targetId,actor,token,context){
 if(!validSpellRecoveryRequest(request)||!request.recovery)throw Error('Review the saved recovery declaration before resolving it.');
 const target=request.targets.find(row=>row.tokenId===targetId),worldTime=context?.worldTime;
 if(!target||typeof worldTime!=='number'||!Number.isFinite(worldTime)||worldTime<request.recovery.startedAtWorldTime||worldTime>1000000000000)throw Error('Review this recovery’s actual target and current campaign time.');
 return {profile:request.recovery.profile.maximumHp,target,actor:target.characterId||target.monsterId?actor:null,actorKey:key(token),token,tokenId:targetId,worldTime};
}

// The same pure projection supplies the DM's expected facts, healing allocation
// preview and fresh transaction calculation. A disease without tracked maximum-
// HP metadata remains an explicit DM responsibility, even when HP is unknown.
export function previewSpellTargetRecovery(request,targetId,actor={},token={},context={},decision={}){
 const removal=request.chooseRemoval?(decision.removeCondition==='recovery'?[]:[decision.removeCondition||request.removesConditions[0]]):request.removesConditions;
 if((token.linkedMonsterId||token.linkedMonster?.id)&&[actor?.conditions,actor?.spellcasting?.conditions,actor?.combat?.conditions].flatMap(value=>Array.isArray(value)?value:[]).some(value=>removal.includes(recoveryConditionId(value))))throw Error('A matching condition is saved on the shared monster library without a physical body. Review its scope with the DM before this restoration; other copies were preserved.');
 const args=options(request,targetId,actor,token,context),binding=maximumHpRecoveryTargetBinding(args);
 if(!binding.tracked)return {expected:{version:1,kind:'untracked',ownerKey:binding.ownerKey,bodyKey:binding.bodyKey},actor,token,recoveredEffectIds:[],restoredMaximum:0};
 const preview=previewMaximumHpRecoveryTarget(args),candidateActor=record(actor)?{...actor,...(record(actor.combat)?{combat:{...actor.combat}}:{})}:actor,candidateToken={...token,...(record(token.hp)?{hp:{...token.hp}}:{})};
 const projected=applyMaximumHpRecoveryTarget({...args,actor:args.actor?candidateActor:null,token:candidateToken,choice:{expected:preview.facts}});
 return {expected:{version:1,kind:'tracked',facts:preview.facts},actor:candidateActor,token:candidateToken,recoveredEffectIds:projected.recoveredEffectIds,restoredMaximum:projected.restoredMaximum,maximum:projected.maximum,currentHp:projected.currentHp};
}
export function assertSpellTargetRecoveryReview(preview,decision={}){
 if(!record(decision.recoveryExpected)||canonical(decision.recoveryExpected)!==canonical(preview.expected))throw Object.assign(Error('The recovery target’s maximum-HP effects changed or were not reviewed. Refresh the target’s recovery choices before applying results.'),{code:'spell-recovery-review-stale'});
}
export function applySpellTargetRecovery(request,targetId,decision,actor,token,context={},aliases=[]){
 const args=options(request,targetId,actor,token,context),preview=previewSpellTargetRecovery(request,targetId,actor,token,context,decision);
 assertSpellTargetRecoveryReview(preview,decision);
 if(preview.expected.kind==='untracked')return {changed:false,recoveredEffectIds:[],restoredMaximum:0,untrackedDisease:'dm-review'};
 const applied=applyMaximumHpRecoveryTarget({...args,aliases,choice:{expected:preview.expected.facts}});
 return {...applied,untrackedDisease:'dm-review'};
}
