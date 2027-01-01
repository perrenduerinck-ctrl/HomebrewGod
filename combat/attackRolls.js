import {creatureWardAttackContext} from '../spells/spellCreatureWard.js';
import {readOutlineBenefits,outlineAttackBenefit} from '../spells/spellOutlineProfile.js';
import {resolveCombatArmorClass} from '../effects/armorClass.js';
import {riderActivationState} from '../spells/spellRiderActivation.js';
import {spellTurnReviewReason} from '../effects/spellTurnReviewModel.js';
import {collectConditionSources,reviewCharmedHarm,assertCharmedHarmAllowed,conditionActorKey} from '../effects/conditionSourceRules.js';
import {getRollDiceModifiers,resolveRollDice,validRecordedRollDice,recordedRollDiceTotal,describeRecordedRollDice} from './rollDiceModifiers.js';
import {activeCombatEffects} from '../effects/combatRules.js';
import {calculateEffectModifiers,resolveRollMode} from '../effects/effectModifiers.js';

const ids=(actor,token,effects,inactiveEffectIds=[])=>new Set(activeCombatEffects({actor,token,effects,inactiveEffectIds}).filter(e=>e.type==='condition').map(e=>e.definitionId||e.id));
const actorKey=conditionActorKey;
const matches=(modifier,category,effect,target)=>
 (!modifier.attackCategory||modifier.attackCategory==='any'||modifier.attackCategory===category)&&
 (modifier.against!=='source'||effect.sourceId===target?.id||Boolean(effect.spell?.sourceActorKey?.startsWith('characters:')&&effect.spell.sourceActorKey===actorKey(target)));

export function getAttackRollContext({attacker={},target={},attackerToken={},targetToken={},attackerEffects=[],targetEffects=[],category='spell',withinFiveFeet=null,attackerCanSeeTarget=null,targetCanSeeAttacker=null,fearSourceVisible=null,rangedAttack=false,nearbyThreat=null,attackerInactiveEffectIds=[],targetInactiveEffectIds=[],attackerConditionSources=null,tokens=[],timingContext=null}={}) {
 const rawOwn=activeCombatEffects({actor:attacker,token:attackerToken,effects:attackerEffects,inactiveEffectIds:attackerInactiveEffectIds}),rawOther=activeCombatEffects({actor:target,token:targetToken,effects:targetEffects,inactiveEffectIds:targetInactiveEffectIds});
 const ownOutline=readOutlineBenefits(attackerEffects,{...timingContext,targetActorKey:actorKey(attackerToken),tokenId:attackerToken.id}),targetOutline=readOutlineBenefits(targetEffects,{...timingContext,targetActorKey:actorKey(targetToken),tokenId:targetToken.id}),outlineAttack=outlineAttackBenefit(targetOutline,attackerCanSeeTarget),invisible=effect=>effect.type==='condition'&&(effect.definitionId||effect.id)==='invisible',own=ownOutline.active?rawOwn.filter(effect=>!invisible(effect)):rawOwn,other=targetOutline.active?rawOther.filter(effect=>!invisible(effect)):rawOther;
 const attackerConditions=ids(attacker,attackerToken,attackerEffects,attackerInactiveEffectIds),targetConditions=ids(target,targetToken,targetEffects,targetInactiveEffectIds);
 const outlinedInvisibleAttacker=ownOutline.active&&attackerConditions.has('invisible');if(ownOutline.active)attackerConditions.delete('invisible');if(targetOutline.active)targetConditions.delete('invisible');
 const charmRestriction=reviewCharmedHarm({conditions:attackerConditionSources||collectConditionSources({actor:attacker,token:attackerToken,effects:attackerEffects,inactiveEffectIds:attackerInactiveEffectIds}),target:targetToken,tokens});
 const ownEffects=own.map(e=>({...e,modifiers:(e.modifiers||[]).filter(m=>matches(m,category,e,targetToken))}));
 const delayedStates=new Map(other.filter(effect=>effect.modifiers?.some(m=>m.kind==='deferred-incoming-attack-roll'&&matches(m,category,effect,attackerToken))).map(effect=>[effect.id,riderActivationState(effect,timingContext)]));
 const incoming=other.map(e=>({...e,modifiers:(e.modifiers||[]).filter(m=>(m.kind==='incoming-attack-roll'||m.kind==='deferred-incoming-attack-roll'&&delayedStates.get(e.id)?.active)&&matches(m,category,e,attackerToken)).map(m=>({...m,kind:'attack-roll'}))}));
 const modes=[],notes=[],ward=creatureWardAttackContext({attacker,attackerToken,target,targetToken,targetEffects,timingContext}),wardNotes=ward.interactions.filter(row=>row.attackDisadvantage).map(row=>row.reason);
 if(outlineAttack.advantage)modes.push('advantage');if(outlineAttack.needsReview)notes.push(outlineAttack.reason);if(ownOutline.needsReview)notes.push(ownOutline.reason);if(outlinedInvisibleAttacker&&targetCanSeeAttacker===null)notes.push('The attacker is outlined and cannot benefit from invisibility. Confirm the target’s actual sight before claiming an unseen-attacker benefit.');
 if(ward.disadvantage)modes.push('disadvantage');for(const row of ward.interactions)if(row.needsReview)notes.push(row.reason);
 if(rangedAttack){if(nearbyThreat===null)notes.push('Confirm whether a hostile creature within 5 feet can see and threaten the ranged attacker.');else if(nearbyThreat)modes.push('disadvantage');}
 const mode=resolveRollMode('attack-roll',[...ownEffects,...incoming]);
 // Keep advantage/disadvantage sources separate so cancellation remains correct
 // when target conditions add another source to existing effects.
 for(const effect of [...ownEffects,...incoming])for(const m of effect.modifiers||[])if(m.kind==='attack-roll'&&['advantage','disadvantage'].includes(m.mode))modes.push(m.mode);
 if(['blinded','restrained','stunned','paralyzed','petrified','unconscious'].some(id=>targetConditions.has(id)))modes.push('advantage');
 if(['paralyzed','unconscious'].some(id=>targetConditions.has(id))&&withinFiveFeet===null)notes.push('Confirm whether the target is within 5 feet for automatic critical hits.');
 if(targetConditions.has('prone')){if(withinFiveFeet===null)notes.push('Confirm whether the prone target is within 5 feet.');else modes.push(withinFiveFeet?'advantage':'disadvantage');}
 if(attackerCanSeeTarget===false)modes.push('disadvantage');else if(attackerCanSeeTarget===null&&(targetConditions.has('invisible')||attackerConditions.has('blinded')))notes.push('Confirm whether the attacker can see the target; special senses may change this.');
 if(targetCanSeeAttacker===false)modes.push('advantage');else if(targetCanSeeAttacker===null&&(attackerConditions.has('invisible')||targetConditions.has('blinded')))notes.push('Confirm whether the target can see the attacker.');
 if(attackerConditions.has('frightened')){if(fearSourceVisible===null)notes.push('Confirm whether the fear source is in the attacker line of sight.');else if(fearSourceVisible)modes.push('disadvantage');}
 const rollMode=modes.includes('advantage')&&modes.includes('disadvantage')?'normal':modes.includes('advantage')?'advantage':modes.includes('disadvantage')?'disadvantage':mode;
 const effectiveAc=resolveCombatArmorClass({actor:target,token:targetToken,effects:other}).armorClass;
 const consume=[...own.filter(e=>e.spell?.consumeOn==='attack-made'&&(e.modifiers||[]).some(m=>m.kind==='attack-roll'&&matches(m,category,e,targetToken))),...other.filter(e=>e.spell?.consumeOn==='attack-against-target'&&(e.modifiers||[]).some(m=>(m.kind==='incoming-attack-roll'||m.kind==='deferred-incoming-attack-roll'&&delayedStates.get(e.id)?.active)&&matches(m,category,e,attackerToken)))].map(e=>e.id);
 const relevant=[...ownEffects.filter(effect=>effect.modifiers?.some(m=>['attack-roll','attack-roll-die'].includes(m.kind))),...incoming.filter(effect=>effect.modifiers?.length),...other.filter(effect=>effect.modifiers?.some(m=>m.kind==='ac'))],timingReview=[...[...delayedStates.values()].filter(state=>state.needsReview).map(state=>state.reason),...(timingContext?relevant.map(effect=>spellTurnReviewReason([...own,...other].find(original=>original.id===effect.id)||effect,timingContext)):[])].find(Boolean)||'';
 return {...(wardNotes.length?{wardNotes}:{}),...(timingReview?{timingReview}:{}),charmRestriction,bonusDice:getRollDiceModifiers(own,'attack-roll-die',{category}),rollMode,notes,armorClass:effectiveAc>0?effectiveAc:null,criticalOnHit:withinFiveFeet===true&&['paralyzed','unconscious'].some(id=>targetConditions.has(id)),consumeEffectIds:[...new Set(consume)]};
}

export function resolveAttackRoll({dice,bonus,context,rollMode='auto',extraDice=[],conditionReview=''}) {
 if(!Array.isArray(dice)||dice.length!==2||dice.some(n=>!Number.isInteger(n)||n<1||n>20)||!Number.isInteger(bonus)||Math.abs(bonus)>100)throw new Error('A valid attack bonus and two saved d20 results are required.');
 const charmReviewNote=assertCharmedHarmAllowed(context.charmRestriction,conditionReview);
 if(rollMode==='auto'&&context.notes.length)throw new Error(context.notes.join(' ')+' Confirm these facts or choose an explicit roll mode.');
 const mode=rollMode==='auto'?context.rollMode:rollMode;
 if(!['normal','advantage','disadvantage'].includes(mode))throw new Error('Choose a valid attack roll mode.');
 const natural=mode==='advantage'?Math.max(...dice):mode==='disadvantage'?Math.min(...dice):dice[0],total=natural+bonus+resolveRollDice(context.bonusDice,extraDice);
 const hit=natural===20||natural!==1&&context.armorClass!==null&&total>=context.armorClass;
 const outcome=natural===1?'miss':hit?(natural===20||context.criticalOnHit?'critical':'hit'):context.armorClass===null?'unresolved':'miss';
 return {dice:[...dice],mode,natural,bonus,total,armorClass:context.armorClass,outcome,notes:[...context.notes,...(context.wardNotes||[]),...(charmReviewNote?[charmReviewNote]:[]),...extraDice.map(d=>describeRecordedRollDice([d]))],...(extraDice.length?{extraDice}:{} )};
}

export function validSavedAttackRolls(value,unitIds=[]) {
 if(value==null)return true;
 return typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length<=24&&Object.entries(value).every(([id,r])=>unitIds.includes(id)&&r&&validRecordedRollDice(r.extraDice,'attack-roll-die')&&(r.external===true?(!r.extraDice||r.extraDice.length===0)&&r.mode==='external'&&(r.bonus===null||Number.isInteger(r.bonus)&&Math.abs(r.bonus)<=100)&&(r.armorClass===null||Number.isFinite(r.armorClass)&&r.armorClass>0&&r.armorClass<=100)&&Array.isArray(r.notes)&&r.notes.length<=50&&r.notes.every(n=>typeof n==='string'&&n.length<=1000)&&Array.isArray(r.dice)&&r.dice.length===0&&r.natural===null&&r.total===null&&['hit','miss','critical'].includes(r.outcome)&&Array.isArray(r.consumedEffectIds)&&r.consumedEffectIds.length<=200&&r.consumedEffectIds.every(id=>typeof id==='string'&&id.length<=180):Array.isArray(r.dice)&&r.dice.length===2&&r.dice.every(n=>Number.isInteger(n)&&n>=1&&n<=20)&&['normal','advantage','disadvantage'].includes(r.mode)&&r.natural===(r.mode==='advantage'?Math.max(...r.dice):r.mode==='disadvantage'?Math.min(...r.dice):r.dice[0])&&Number.isInteger(r.bonus)&&Math.abs(r.bonus)<=100&&r.total===r.natural+r.bonus+recordedRollDiceTotal(r.extraDice)&&['hit','miss','critical','unresolved'].includes(r.outcome)&&(r.armorClass===null||Number.isFinite(r.armorClass)&&r.armorClass>0&&r.armorClass<=100)&&Array.isArray(r.consumedEffectIds)&&r.consumedEffectIds.length<=200&&r.consumedEffectIds.every(id=>typeof id==='string'&&id.length<=180)));
}
