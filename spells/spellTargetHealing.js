import {settleTokenMaximumHpTarget} from './spellMaximumHpToken.js';
import {applyGameplayAction} from '../characterSheet/gameplayState.js';
import {settleCharacterMaximumHpTarget} from './spellMaximumHpCharacter.js';
import {getHealingEligibility,getHealingTargetHp,isKnownDeadCreature} from './spellHealingEligibility.js';
import {getHealingBlockState} from '../effects/healingRules.js';
import {reconcileStability} from './spellStabilization.js';

// The transaction owns these clones. Original-body HP is never used as a form's
// healing pool, and a destroyed form must finish reversion before another heal.
export function applySpellTargetHealing({actor={},actorKind,token,logicalActor=actor,effects=[],knownEffects=effects,inactiveEffectIds=[],context={},decision={},rules={}},offered){
 if(!['characters','monsters'].includes(actorKind)||!actor||!token||!Number.isSafeInteger(offered)||offered<0||offered>1440000)throw Error('Review the linked healing target and amount.');
 if(context.tokenId!==undefined&&(typeof context.tokenId!=='string'||!context.tokenId||context.tokenId.length>180||context.tokenId.includes('/')))throw Object.assign(Error('Review the physical healing token before resolving this effect.'),{code:'healing-review-required'});
 const form=(logicalActor.combat||logicalActor.spellcasting||{}).activeSpellForm;
 if((form||token.spellForm)&&form?.id!==token.spellForm?.id)throw Object.assign(Error('Refresh this creature’s current transformation before healing it.'),{code:'healing-form-review-required'});
 const maximum=actorKind==='characters'?settleCharacterMaximumHpTarget(actor,token,context):settleTokenMaximumHpTarget(token,{tokenId:context.tokenId??token.id,worldTime:context.worldTime});
 if(maximum.needsReview)throw Object.assign(Error(maximum.reason),{code:'maximum-hp-review-required'});
 const hp=getHealingTargetHp(actor,token);
 if(hp.currentHp===null||hp.maxHp===null||hp.currentHp<0||hp.maxHp<1||hp.currentHp>hp.maxHp)throw Error('Set known current and maximum HP before healing.');
 const unchanged={offered,healing:0,previousHp:hp.currentHp,nextHp:hp.currentHp,...(maximum.changed?{maximumHpChanged:true}: {})};
 if(token.spellForm&&hp.currentHp===0)throw Object.assign(Error('Finish the depleted transformation’s reversion before healing its current creature.'),{code:'healing-form-review-required'});
 if(isKnownDeadCreature(logicalActor,token))return {...unchanged,status:'ineligible',reason:'Ordinary healing cannot restore a dead creature.'};
 const block=getHealingBlockState(logicalActor,{effects,knownEffects,inactiveEffectIds,context,token:{...token,id:context.tokenId??token.id}});
 if(block.needsReview)throw Object.assign(Error(block.reason),{code:'healing-review-required'});
 if(block.blocked)return {...unchanged,status:'blocked',reason:block.reason};
 const eligible=getHealingEligibility(actor,token,decision,rules);
 if(eligible.needsReview)throw Object.assign(Error(eligible.reason),{code:eligible.needsLivingReview?'healing-life-review-required':'healing-review-required'});
 if(!eligible.eligible)return {...unchanged,status:'ineligible',reason:eligible.reason};
 if(!offered)return {...unchanged,status:'unchanged',reason:'No healing was offered.'};
 if(actorKind==='characters'&&!token.spellForm){
  applyGameplayAction(actor,{type:'heal',amount:offered,context:{...context,characterId:token.linkedCharacterId}});actor.currentHp=actor.combat.currentHp;token.currentHp=actor.combat.currentHp;
 }else{
  token.currentHp=Math.min(hp.maxHp,hp.currentHp+offered);reconcileStability(actor.spellcasting||=( {}),{currentHp:token.currentHp,clearDeathSaves:token.currentHp>hp.currentHp});
 }
 token.hp={...(token.hp||{}),current:token.currentHp};
 return {...unchanged,status:token.currentHp>hp.currentHp?'healed':'unchanged',healing:token.currentHp-hp.currentHp,nextHp:token.currentHp,reason:token.currentHp>hp.currentHp?'Hit points restored.':'Already at maximum hit points.'};
}
