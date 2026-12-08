import {applyGameplayAction} from '../characterSheet/gameplayState.js';
import {getHealingEligibility,getHealingTargetHp,isKnownDeadCreature} from './spellHealingEligibility.js';
import {getHealingBlockReason} from '../effects/healingRules.js';
import {reconcileStability} from './spellStabilization.js';

// The transaction owns these clones. Original-body HP is never used as a form's
// healing pool, and a destroyed form must finish reversion before another heal.
export function applySpellTargetHealing({actor={},actorKind,token,logicalActor=actor,effects=[],context={},decision={},rules={}},offered){
 if(!['characters','monsters'].includes(actorKind)||!actor||!token||!Number.isSafeInteger(offered)||offered<0||offered>1440000)throw Error('Review the linked healing target and amount.');
 const form=(logicalActor.combat||logicalActor.spellcasting||{}).activeSpellForm;
 if((form||token.spellForm)&&form?.id!==token.spellForm?.id)throw Object.assign(Error('Refresh this creature’s current transformation before healing it.'),{code:'healing-form-review-required'});
 const hp=getHealingTargetHp(actor,token);
 if(hp.currentHp===null||hp.maxHp===null||hp.currentHp<0||hp.maxHp<1||hp.currentHp>hp.maxHp)throw Error('Set known current and maximum HP before healing.');
 const unchanged={offered,healing:0,previousHp:hp.currentHp,nextHp:hp.currentHp};
 if(token.spellForm&&hp.currentHp===0)throw Object.assign(Error('Finish the depleted transformation’s reversion before healing its current creature.'),{code:'healing-form-review-required'});
 if(isKnownDeadCreature(logicalActor,token))return {...unchanged,status:'ineligible',reason:'Ordinary healing cannot restore a dead creature.'};
 const blocked=getHealingBlockReason(logicalActor,{effects,context,token});if(blocked)return {...unchanged,status:'blocked',reason:blocked};
 const eligible=getHealingEligibility(actor,token,decision,rules);
 if(eligible.needsReview)throw Object.assign(Error(eligible.reason),{code:eligible.needsLivingReview?'healing-life-review-required':'healing-review-required'});
 if(!eligible.eligible)return {...unchanged,status:'ineligible',reason:eligible.reason};
 if(!offered)return {...unchanged,status:'unchanged',reason:'No healing was offered.'};
 if(actorKind==='characters'&&!token.spellForm){
  applyGameplayAction(actor,{type:'heal',amount:offered,context});actor.currentHp=actor.combat.currentHp;token.currentHp=actor.combat.currentHp;
 }else{
  token.currentHp=Math.min(hp.maxHp,hp.currentHp+offered);reconcileStability(actor.spellcasting||=( {}),{currentHp:token.currentHp,clearDeathSaves:token.currentHp>hp.currentHp});
 }
 token.hp={...(token.hp||{}),current:token.currentHp};
 return {...unchanged,status:token.currentHp>hp.currentHp?'healed':'unchanged',healing:token.currentHp-hp.currentHp,nextHp:token.currentHp,reason:token.currentHp>hp.currentHp?'Hit points restored.':'Already at maximum hit points.'};
}
