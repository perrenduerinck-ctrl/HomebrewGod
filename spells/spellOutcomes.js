import {getHealingEligibility} from './spellHealingEligibility.js';
import {validHealingPoolCapture,getHealingPoolAllocation,getHealingPoolTargetAmount,healingPoolTargetRecovery} from './spellHealingPool.js';
import {assertTemporaryHpRoomTime,validTemporaryHpCapture} from './spellTemporaryHp.js';
import {getStabilizationState,validStabilizationCapture} from './spellStabilization.js';
import {conditionalDamageFormulas,conditionalDamageSpell,getConditionalDamageState,validConditionalDamageCapture} from './spellConditionalDamage.js';
import {validConditionDamageSave} from '../effects/conditionDamageEvents.js';
import {validSpellConditionModifiers,validSpellTargetRules,getSpellTargetEligibility,validSpellConditionDependencies} from './spellConditionRules.js';
import {isGuidedSpellCast} from './guidedSpellCasts.js';
import {captureForcedMovementScale,captureSpellMovementOrigin,validSpellForcedMovementCapture} from './spellForcedMovement.js';
import {validSpellBuffModifiers,getRollDiceModifiers} from '../combat/rollDiceModifiers.js';
import {getSavingThrowContext,validSavedSavingThrows} from '../combat/savingThrows.js';
import {validSavedAttackRolls} from '../combat/attackRolls.js';
import {conditionEffects} from '../effects/combatRules.js';
import {collectDamageResponses} from '../effects/effectModifiers.js';
import {getEffectExpirationReason} from '../effects/effectDuration.js';
import {getHealingBlockReason} from '../effects/healingRules.js';
import {validSpellRiders} from './spellRiders.js';
import {isSupportedSpellDice,rollSpellDice,rollCriticalSpellDice} from './spellDice.js';
export {rollSpellDice} from './spellDice.js';
import {getSpellBehavior,getSpellBehaviorSpec,getSpellRequestWardTag,getPresetTargetCount,getPresetEntity} from './spellBehaviorPresets.js';
import {getSpellAreaProfile,captureSpellArea,isValidSpellArea,spellAreaTrigger} from './spellAreas.js';
import {createCastResolution} from '../battleMap/castingSession.js';
import {CORE_CONDITION_DEFINITIONS} from '../effects/effectRegistry.js';

const knownConditions = new Set(CORE_CONDITION_DEFINITIONS.map(c=>c.id));
const clone = value => structuredClone(value);
const key = token => token.linkedCharacterId ? 'characters:'+token.linkedCharacterId : (token.linkedMonsterId || token.linkedMonster?.id) ? 'monsters:'+(token.linkedMonsterId || token.linkedMonster.id) : 'token:'+token.id;


export function getSpellOutcomeSupport(spell={}) {
 return getSpellBehavior(spell);
}

export function createSpellOutcomeRequest({id,spell,slot,target,casterToken,tokens=[],characterLevel=1,spellcastingModifier=null,spellSaveDc=null,spellAttackBonus=null,castingContext={},mapId='',areaMetrics=null,random=Math.random}={}) {
 const support=getSpellOutcomeSupport(spell);if(!support.supported||support.reactionDefense||support.interruption||casterToken?.visibility==='dm')return null;
 if(support.temporaryHp)assertTemporaryHpRoomTime(castingContext.worldTime,castingContext.worldTime);
 const resolution=createCastResolution({spell:conditionalDamageSpell(spell,support.conditionalDamage),slotLevel:slot.level,characterLevel,spellcastingModifier:slot.spellcastingModifier??spellcastingModifier,spellSaveDc:slot.spellSaveDc??spellSaveDc,spellAttackBonus:slot.spellAttackBonus??spellAttackBonus,affectedTokens:target.affectedTokens,projectiles:target.projectiles||[]});
 const area=support.area?captureSpellArea(target.geometry,areaMetrics):null;if(support.area&&!area)return null;
 const entityPlacement=support.entity?.mode==='summon'&&areaMetrics&&target.geometry?{x:target.geometry.anchor.x/areaMetrics.width*100,y:target.geometry.anchor.y/areaMetrics.height*100,stepX:areaMetrics.tokenPixels/areaMetrics.width*100,stepY:areaMetrics.tokenPixels/areaMetrics.height*100}:null;if(support.entity?.mode==='summon'&&!entityPlacement)return null;
 const areaCast=Boolean(area&&support.area.triggers?.cast);
 const footprints=areaCast&&target.affectedTokens?.length?target.affectedTokens:area||entityPlacement?[{id:casterToken.id}]:(target.affectedTokens||[]);if(!footprints.length)return null;
 const selected=new Map();const actorKeys=new Set();const projectiles=target.projectiles||[];
 for(const f of footprints){const token=tokens.find(t=>t.id===f.id);if(token?.visibility==='dm')return null;if(!token)throw new Error('A spell target is no longer on this map.');if(!projectiles.length&&actorKeys.has(key(token)))continue;actorKeys.add(key(token));selected.set(f.id,{tokenId:f.id,name:token.name||f.name||'Target',collection:token.visibility==='dm'?'dmTokens':'tokens',characterId:token.linkedCharacterId||'',monsterId:token.linkedMonsterId||token.linkedMonster?.id||'',sceneId:token.sceneId||'',floorId:token.floorId||''});}
 if(selected.size>24)return null;
 if(support.healing&&resolution.healing.some(f=>!/^[0-9d+\s-]+$/i.test(f)))return null;
 if(support.damage&&resolution.damage.some(f=>{const m=f.replace(/^.*?:\s*/,'').match(/^(.+?)\s+(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)$/i);return !m||!isSupportedSpellDice(m[1]);}))return null;
 const damage=support.damage&&!projectiles.length?resolution.damage.map(text=>{const match=text.replace(/^.*?:\s*/,'').match(/^(.+?)\s+(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)$/i);if(!match||!['acid','bludgeoning','cold','fire','force','lightning','necrotic','piercing','poison','psychic','radiant','slashing','thunder'].includes((match[2]||'').toLowerCase()))throw new Error('This damage formula needs manual resolution.');return {...rollSpellDice(match[1],random),criticalBonus:resolution.attack?rollCriticalSpellDice(match[1],random):0,damageType:(match[2]||'').toLowerCase()};}):[];
 const conditionalDamage=support.conditionalDamage?{...clone(support.conditionalDamage),damage:damage.map(component=>{const formulas=conditionalDamageFormulas(component.formula,support.conditionalDamage);if(!formulas)throw Error('This conditional damage formula needs review.');return {...rollSpellDice(formulas.alternative,random),criticalBonus:resolution.attack?rollCriticalSpellDice(formulas.alternative,random):0,damageType:component.damageType};})}:null;
 const extraDice=support.damagePool?Math.max(0,(Number(slot.level)-support.damagePool.baseLevel)*support.damagePool.dicePerSlot):0;
 const damagePool=extraDice?{...rollSpellDice(extraDice+'d'+support.damagePool.die,random),choices:clone(support.damagePool.choices)}:null;
 const initialTrigger=areaCast?spellAreaTrigger({areaBehavior:support.area,slotLevel:slot.level,characterLevel},'cast'):null;
 const areaInitialDamage=initialTrigger?[{...rollSpellDice(initialTrigger.formula,random),damageType:initialTrigger.damageType,criticalBonus:0}]:null;
 const temporaryHpRoll=support.temporaryHp?rollSpellDice(resolution.temporaryHp,random):null;
 const temporaryHpPool=temporaryHpRoll?{version:1,effectId:'pool-'+globalThis.crypto.randomUUID(),durationSeconds:support.temporaryHpDurationSeconds}:null;
 const healing=support.healing?resolution.healing.map(f=>rollSpellDice(f,random)):[];
 let sharedMissileRoll=null;
 const units=projectiles.length?projectiles.filter(p=>selected.has(p.targetId)).map((p,i)=>({id:'projectile-'+i,label:(p.label||'Projectile')+' '+(i+1),targetId:p.targetId,damage:(()=>{const m=String(p.damage).match(/^(\d+d\d+(?:\s*[+-]\s*\d+)?)\s+(\w+)$/);if(!m)throw new Error('Unsupported projectile formula.');if(support.projectiles?.roll==='shared'&&sharedMissileRoll)return [clone(sharedMissileRoll)];const component={...rollSpellDice(m[1],random),criticalBonus:resolution.attack?rollCriticalSpellDice(m[1],random):0,damageType:m[2]};if(support.projectiles?.roll==='shared')sharedMissileRoll=component;return [component];})()})):[];
 return {schemaVersion:support.healingPool?3:temporaryHpPool?2:1,id,status:'pending',...(support.healingPool?{healingPool:clone(support.healingPool)}:{}),...(temporaryHpPool?{temporaryHpPool,temporaryHpRoll}:{}),...(support.stabilization?{stabilization:true}:{}),...(support.forcedMovement?{forcedMovement:{profile:clone(support.forcedMovement),origin:captureSpellMovementOrigin(casterToken),scale:captureForcedMovementScale(areaMetrics||{})}}:{}),...(conditionalDamage?{conditionalDamage}:{}),spellId:spell.id,spellName:spell.name,sourceTokenId:casterToken.id,sourceCollection:casterToken.visibility==='dm'?'dmTokens':'tokens',sceneId:casterToken.sceneId||'',floorId:casterToken.floorId||'',mapId:String(mapId||''),createdAtMillis:Date.now(),slotLevel:slot.level,maxTargets:getPresetTargetCount(spell,slot.level)||support.maxTargets,rules:clone(support.rules),targets:[...selected.values()],...(support.entity?{entity:getPresetEntity(spell,slot.level),entityInitiativeRoll:1+Math.floor(random()*20),entityPlacement}:{}),...(area?{areaCharacterLevel:Math.min(20,Math.max(1,Math.floor(Number(characterLevel)||1))),...(areaInitialDamage?{areaInitialId:globalThis.crypto.randomUUID(),areaInitialDamage,areaCastTargetIds:target.affectedTokens?.length?[...selected.keys()]:[]}:{}),...(support.area.excludeCreatures?{areaCandidates:tokens.filter(t=>t.visibility!=='dm'&&String(t.sceneId||'')===String(casterToken.sceneId||'')&&String(t.floorId||'')===String(casterToken.floorId||'')).slice(0,100).map(t=>({tokenId:t.id,name:t.name||'Creature',actorKey:t.linkedCharacterId?'characters:'+t.linkedCharacterId:t.linkedMonsterId?'monsters:'+t.linkedMonsterId:''}))}:{}),areaPlacement:area,areaRadiusFeet:(Number(target.geometry?.sizeFeet)||5)/(target.geometry?.shape==='cube'?2:1),areaBehavior:clone(support.area)}:{}),damage,healing,temporaryHp:temporaryHpRoll?.total||0,...(damagePool?{damagePool}:{}),...(support.riders.length?{riders:clone(support.riders)}:{}),modifiers:clone(support.modifiers),conditions:clone(support.conditions),removesConditions:support.removesConditions,chooseRemoval:support.chooseRemoval,castingContext:{worldTime:Number(castingContext.worldTime)||0,initiative:{combatActive:castingContext.initiative?.combatActive===true,currentCombatantId:castingContext.initiative?.currentCombatantId||'',turnCounter:Number(castingContext.initiative?.turnCounter)||0,initiativeOrder:(castingContext.initiative?.initiativeOrder||[]).map(t=>({tokenId:t.tokenId||t.id||t}))}},save:area?null:resolution.save,...(area?{areaSaveDc:slot.spellSaveDc??spellSaveDc}:{}),attack:resolution.attack,units,concentration:resolution.concentration,spellDuration:spell.duration||'',notes:[spell.resolutionNotes,...support.manualRules].filter(Boolean).join(' ')};
}

export function queueSpellOutcome(actor, request, kind='characters') {
 if(!request)return actor;
 if(!isSpellOutcomeRequest(request))throw new Error('Invalid spell results request.');
 const state=kind==='monsters'?(actor.spellcasting ||= {}):(actor.combat ||= {});
 const previous=Array.isArray(state.spellOutcomes)?state.spellOutcomes.filter(r=>r&&typeof r==='object'&&typeof r.id==='string'):[];
 if(previous.some(r=>r.id===request.id))throw new Error('This spell cast was already recorded.');
 const pending=previous.filter(r=>r.status==='pending'),active=previous.filter(r=>r.status!=='pending'&&r.kind==='guided'&&r.guided?.status==='active');if(pending.length>=24)throw new Error('Resolve the pending spell results before casting another automated spell.');
 const next=[...previous.filter(r=>r.status!=='pending'&&!(r.kind==='guided'&&r.guided?.status==='active')).slice(-7),...active,...pending,{...clone(request),concentrationStartedAtMillis:request.concentration?state.concentration?.startedAtMillis||0:0}];
 if(new TextEncoder().encode(JSON.stringify(next)).length>600000)throw new Error('Resolve active or pending spells before adding more results. Existing casts were retained.');
 state.spellOutcomes=next;
 return actor;
}

const list = (actor,field) => [actor?.[field],actor?.combat?.[field],actor?.derived?.[field],actor?.defenses?.[field]].flatMap(v=>Array.isArray(v)?v:typeof v==='string'?v.split(','):[]).map(v=>String(v).trim().toLowerCase());
export function getSpellTargetAmounts(request, targetId, decisions={}, actor={},token={},effectContext={}) {
 if(request?.kind==='guided')throw new Error('Record this guided cast through the DM decision workflow; it has no automatic HP or condition results.');
 const activeEffects=(effectContext.effects||[]).filter(e=>!effectContext.context||!getEffectExpirationReason(e,effectContext.context));
 const wardTag=getSpellRequestWardTag(request),ward=wardTag&&(effectContext.reactionNegation||activeEffects.find(e=>(e.spell||e.timing?.spell)?.wardTags?.includes(wardTag))?.name);
 const responses=collectDamageResponses([...conditionEffects(actor,token),...activeEffects]);
 const hasType=(values,type)=>values.includes(type)||values.includes('all');
 const validComponent=c=>Number.isSafeInteger(c.total)&&c.total>=0&&c.total<=100000&&Number.isSafeInteger(c.criticalBonus??0)&&(c.criticalBonus??0)>=0&&(c.criticalBonus??0)<=100000;
 if(!validHealingPoolCapture(request)||!validTemporaryHpCapture(request)||!validStabilizationCapture(request)||!validConditionalDamageCapture(request)||!Array.isArray(request.damage)||!Array.isArray(request.healing)||!Array.isArray(request.units)||!request.damage.every(validComponent)||!request.healing.every(validComponent)||!request.units.every(u=>Array.isArray(u.damage)&&u.damage.every(validComponent)))throw new Error('Invalid stored spell amounts.');
 if(request.healingPool)getHealingPoolAllocation(request,decisions);
 if(request.damagePool&&(!validComponent(request.damagePool)||!request.damagePool.choices.includes(decisions.$spell?.damageType)))throw new Error('Choose the damage type for the extra slot damage.');
 const units=request.units.length?request.units.filter(u=>u.targetId===targetId):[{id:targetId,damage:request.damage}];
 const eligibility=getSpellTargetEligibility({rules:request.rules||{},actor,token,choice:decisions[targetId]?.targetCreatureType||'',abilityScoreChoice:decisions[targetId]?.targetAbilityScore??null});
 const skipped=units.every(unit=>decisions[unit.id]?.outcome==='skip');
 if(eligibility.needsReview&&!skipped)throw Error(eligibility.reason);
 if(eligibility.eligible===false||skipped)return {damage:0,healing:0,temporaryHp:0,notes:skipped?'Target skipped.':[eligibility.reason,eligibility.reviewNote].filter(Boolean).join(' '),riders:[],modifiers:[],conditions:[],removesConditions:[],results:units.map(unit=>({unitId:unit.id,outcome:skipped?'skip':'automatic',adjustment:'normal',conditionStatus:'normal',damage:0,...(!skipped?{targetEligibility:eligibility.reason}:{})}))};
 if(ward)return {damage:0,healing:0,temporaryHp:0,notes:String(ward)+' negated all projectiles aimed at this creature.',riders:[],modifiers:[],conditions:[],removesConditions:[],results:units.map(u=>({unitId:u.id,outcome:'automatic',adjustment:'immune',conditionStatus:'normal',damage:0,ward:String(ward)}))};
 if(request.stabilization){const result=getStabilizationState(actor,token,decisions[targetId]||{});if(result.needsReview)throw Error(result.reason);return {stabilization:result.eligible,damage:0,healing:0,temporaryHp:0,notes:[eligibility.reviewNote,result.reviewNote,result.reason].filter(Boolean).join(' '),riders:[],modifiers:[],conditions:[],removesConditions:[],results:[{unitId:targetId,outcome:'automatic',adjustment:'normal',conditionStatus:'normal',damage:0,stabilization:result.eligible}]};}
 let conditional=null;
 let damage=0;const appliedConditions=new Set();const results=[];
 for(const unit of units){let outcome=decisions[unit.id]?.outcome||(['hit','critical','miss'].includes(request.attackRolls?.[unit.id]?.outcome)?request.attackRolls[unit.id].outcome:'')||(request.saveRolls?.[unit.id]?.outcome||'')||(!request.attack&&!request.save?'automatic':'');
  const automaticFailure=request.save&&(request.saveRolls?.[unit.id]?.mode==='automatic-failure'||!request.saveRolls?.[unit.id]&&getSavingThrowContext({ability:request.save.ability,actor,token,effects:activeEffects}).automaticFailure);
  if(automaticFailure&&outcome&&!['saved','failed-save','skip'].includes(outcome))throw new Error('Choose a valid saving throw result.');
  let saveRuleNote='';if(automaticFailure&&outcome!=='skip'){if(outcome==='saved'){if(decisions[unit.id]?.overrideAutomaticFailure!==true||typeof decisions[unit.id]?.overrideReason!=='string'||!decisions[unit.id].overrideReason.trim()||decisions[unit.id].overrideReason.length>500)throw new Error('This condition automatically fails the saving throw. Record a DM override reason to change it.');saveRuleNote='DM override of automatic failure: '+String(decisions[unit.id].overrideReason).trim().slice(0,500);}else{outcome='failed-save';saveRuleNote='An active condition automatically failed this saving throw.';}}
  if(request.save&&!request.saveRolls?.[unit.id]&&!automaticFailure&&['saved','failed-save'].includes(outcome)){const dice=getRollDiceModifiers(activeEffects,'saving-throw-die',{ability:request.save.ability});if(dice.length){if(decisions[unit.id]?.acknowledgeSaveModifiers!==true)throw new Error('Confirm that this external saving throw used its extra-die effects, or record a saving throw first.');saveRuleNote='External saving throw acknowledged '+dice.map(d=>d.name+' d'+d.sides).join(', ')+'.';}}
  const allowed=request.attack?['hit','critical','miss','skip']:request.save?['failed-save','saved','skip']:['automatic','skip'];
  if(!allowed.includes(outcome))throw new Error('Choose the hit or saving throw result for every target.');
  const success=outcome==='automatic'||outcome==='hit'||outcome==='critical'||outcome==='failed-save';
  const adjustment=decisions[unit.id]?.adjustment||'normal';if(!['normal','resistant','vulnerable','immune'].includes(adjustment))throw new Error('Choose a valid damage adjustment.');
  const conditionStatus=decisions[unit.id]?.conditionStatus||'normal';if(!['normal','immune'].includes(conditionStatus))throw new Error('Choose a valid condition immunity option.');
  const needsDamage=['hit','critical','failed-save','automatic'].includes(outcome)||outcome==='saved'&&request.save?.success==='half';conditional=request.conditionalDamage?(needsDamage?getConditionalDamageState(request,actor,token):{needsReview:false,alternative:false,reason:'No damage to resolve; damage die selection was not needed.'}):null;if(conditional?.needsReview)throw Error(conditional.reason);
  let amount=0;
  for(const component of (conditional?.alternative?request.conditionalDamage.damage:unit.damage)){let value=component.total+(request.damagePool&&component.damageType===decisions.$spell?.damageType?request.damagePool.total:0)+(outcome==='critical'?component.criticalBonus||0:0);
   if(outcome==='skip'||outcome==='miss'||outcome==='saved'&&request.save?.success!=='half')value=0;
   else if(outcome==='saved')value=Math.floor(value/2);
   const type=component.damageType.toLowerCase();const immune=hasType(list(actor,'damageImmunities'),type)||hasType(list(token,'damageImmunities'),type)||hasType(responses.immunity,type)||adjustment==='immune';
   const resist=hasType(list(actor,'damageResistances'),type)||hasType(list(token,'damageResistances'),type)||hasType(responses.resistance,type)||adjustment==='resistant';
   const vulnerable=hasType(list(actor,'damageVulnerabilities'),type)||hasType(list(token,'damageVulnerabilities'),type)||hasType(responses.vulnerability,type)||adjustment==='vulnerable';
   if(immune)value=0;else {if(resist)value=Math.floor(value/2);if(vulnerable)value*=2;}
   amount+=value;
  }
  damage+=amount;results.push({unitId:unit.id,outcome,adjustment,conditionStatus,damage:amount,...(eligibility.reviewNote?{targetFactReview:eligibility.reviewNote}:{}),...(conditional?{conditionalDamage:{alternative:conditional.alternative,reason:conditional.reason}}:{}),...(saveRuleNote?{saveRuleNote}:{})});
  for(const c of request.conditions){if(conditionStatus==='immune'||outcome==='skip'||c.when==='hit'&&!['hit','critical'].includes(outcome)||c.when==='failed-save'&&outcome!=='failed-save'||c.when==='always'&&!success)continue;const id=c.choice?decisions[unit.id]?.condition||c.id:c.id;if(!knownConditions.has(id)||c.choice&&!c.choice.includes(id))throw new Error('Choose a valid spell condition.');if(!(id==='poisoned'&&[...conditionEffects(actor,token),...activeEffects].some(e=>e.type==='condition'&&(e.definitionId||e.id)==='petrified'))&&!list(actor,'conditionImmunities').includes(id)&&!list(token,'conditionImmunities').includes(id))appliedConditions.add(id);}
 }
 for(let pass=0;pass<request.conditions.length;pass++)for(const condition of request.conditions)if(condition.requiresCondition&&!appliedConditions.has(condition.requiresCondition))appliedConditions.delete(condition.id);
 const rules=request.rules||getSpellBehaviorSpec({id:request.spellId}).params||{};const any=results.some(r=>r.outcome!=='skip');const creatureType=String(actor.creatureType||actor.type?.type||actor.type||actor.species?.creatureType||'').toLowerCase();const healingLife=request.healing.length&&any&&(!request.healingPool||getHealingPoolTargetAmount(request,targetId,decisions)>0)?getHealingEligibility(actor,token,decisions[targetId]||{},rules):{eligible:true,needsReview:false};if(healingLife.needsReview)throw Error(healingLife.reason);const cannotHeal=request.healing.length>0&&((rules.healingExcludedCreatureTypes||[]).includes(creatureType)||!healingLife.eligible);const healingBlock=request.healing.length?getHealingBlockReason(actor,{...effectContext,effects:activeEffects,token}):'';const canHeal=any&&!cannotHeal&&!healingBlock;let notes=healingBlock|| (cannotHeal?healingLife.reason||'This healing spell has no effect on '+creatureType+' creatures.':'');const knownTypes=new Set('aberration beast celestial construct dragon elemental fey fiend giant humanoid monstrosity ooze plant undead'.split(' '));if(rules.allowedCreatureTypes?.length&&knownTypes.has(creatureType)&&!rules.allowedCreatureTypes.includes(creatureType)){appliedConditions.clear();notes='This spell only affects '+rules.allowedCreatureTypes.join(', ')+'.';}if(knownTypes.has(creatureType)&&rules.excludedCreatureTypes?.includes(creatureType)){appliedConditions.clear();notes='This spell has no effect on '+creatureType+' creatures.';}const removal=request.chooseRemoval?[decisions[targetId]?.removeCondition||request.removesConditions[0]]:request.removesConditions;
 if(removal.some(id=>!request.removesConditions.includes(id)))throw new Error('Choose a condition this spell can end.');
 const riders=(request.riders||[]).filter(r=>results.some(v=>r.when==='hit'?['hit','critical'].includes(v.outcome):r.when==='failed-save'?v.outcome==='failed-save':v.outcome==='automatic'));
 const movement=request.forcedMovement?.profile||getSpellBehaviorSpec({id:request.spellId}).params?.forcedMovement;const forcedMovement=movement&&results.some(r=>movement.when==='hit'?['hit','critical'].includes(r.outcome):movement.when==='failed-save'?r.outcome==='failed-save':r.outcome==='automatic')?clone(movement):null;
 let poolRecovery=null;
 if(request.healingPool){const allocated=getHealingPoolTargetAmount(request,targetId,decisions);poolRecovery={allocated,recovered:0};if(canHeal&&allocated>0){const recovery=healingPoolTargetRecovery(actor,token,allocated);if(recovery.needsReview)throw Error(recovery.reason);poolRecovery.recovered=recovery.recovered;}notes=[notes,'Allocated '+allocated+' healing; restored '+poolRecovery.recovered+' HP.'].filter(Boolean).join(' ');}
 notes=[notes,healingLife.reviewNote,eligibility.reviewNote,conditional?.reason].filter(Boolean).join(' ');
 return {...(poolRecovery?{healingPoolRecovery:poolRecovery}:{}),...(forcedMovement?{forcedMovement}:{}),damage,notes,riders,modifiers:(request.rules?.modifierWhen==='failed-save'?results.some(r=>r.outcome==='failed-save'):any)?(request.modifiers||[]):[],removesConditions:(any&&!cannotHeal&&(!poolRecovery||poolRecovery.recovered>0))?removal:[],healing:poolRecovery?poolRecovery.recovered:(canHeal?1:0)*request.healing.reduce((sum,e)=>sum+e.total,0),temporaryHp:any?request.temporaryHp:0,conditions:[...appliedConditions],results};
}


export function isSpellOutcomeRequest(value) {
 if(value?.kind==='guided')return isGuidedSpellCast(value);
 const amount=c=>c&&Number.isSafeInteger(c.total)&&c.total>=0&&c.total<=100000&&typeof c.formula==='string'&&Number.isSafeInteger(c.criticalBonus??0)&&(c.criticalBonus??0)>=0&&(c.criticalBonus??0)<=100000;
 return Boolean(value&&validHealingPoolCapture(value)&&validTemporaryHpCapture(value)&&validStabilizationCapture(value)&&validConditionalDamageCapture(value)&&(!value.forcedMovement||validSpellForcedMovementCapture(value.forcedMovement))&&(!value.rules?.wardTag||value.rules.wardTag==='force-darts'&&!value.attack&&Array.isArray(value.units)&&value.units.length>0)&&validSavedSavingThrows(value.saveRolls,Array.isArray(value.targets)?value.targets.map(t=>t?.tokenId):[])&&(!value.saveRolls||Object.values(value.saveRolls).every(r=>r.ability===value.save?.ability))&&(!value.attackCategory||['weapon','spell'].includes(value.attackCategory))&&(!value.rollOnly||value.rollOnly===true&&value.attack&&value.damage?.length===0&&value.healing?.length===0)&&validSavedAttackRolls(value.attackRolls,Array.isArray(value.units)&&value.units.length?value.units.map(u=>u?.id):Array.isArray(value.targets)?value.targets.map(t=>t?.tokenId):[])&&(!value.riders||validSpellRiders(value.riders))&&(!value.areaInitialDamage||Array.isArray(value.areaInitialDamage)&&value.areaInitialDamage.length>0&&value.areaInitialDamage.length<=8&&value.areaInitialDamage.every(c=>amount(c)&&typeof c.damageType==='string')&&typeof value.areaInitialId==='string'&&value.areaInitialId.length>0&&value.areaInitialId.length<=150&&Array.isArray(value.areaCastTargetIds)&&value.areaCastTargetIds.length<=24&&Array.isArray(value.targets)&&value.targets.every(t=>t&&typeof t.tokenId==='string')&&value.areaCastTargetIds.every(id=>value.targets.some(t=>t.tokenId===id)))&&(!value.damagePool||amount(value.damagePool)&&Array.isArray(value.damagePool.choices)&&value.damagePool.choices.length>0&&value.damagePool.choices.length<=13&&value.damagePool.choices.every(t=>['acid','bludgeoning','cold','fire','force','lightning','necrotic','piercing','poison','psychic','radiant','slashing','thunder'].includes(t)))&&(!value.entity||['summon','transform'].includes(value.entity.mode)&&Number.isInteger(value.entity.durationSeconds)&&value.entity.durationSeconds>0&&value.entity.durationSeconds<=86400&&(value.entity.mode==='transform'||value.entityPlacement&&Number.isFinite(value.entityPlacement.x)&&Number.isFinite(value.entityPlacement.y)))&&(!value.modifiers||validSpellBuffModifiers(value.modifiers))&&(!value.rules?.modifierWhen||value.rules.modifierWhen==='failed-save')&&(!value.areaPlacement || Boolean(getSpellAreaProfile(value))&&isValidSpellArea(value.areaPlacement))&&[1,2,3].includes(value.schemaVersion)&&typeof value.id==='string'&&value.id.length>0&&value.id.length<=180&&['pending','applied','dismissed'].includes(value.status)
  &&Array.isArray(value.targets)&&value.targets.length>0&&value.targets.length<=24&&value.targets.every(t=>t&&typeof t.tokenId==='string'&&t.tokenId.length>0)
  &&Array.isArray(value.damage)&&value.damage.length<=8&&value.damage.every(c=>amount(c)&&typeof c.damageType==='string')
  &&Array.isArray(value.healing)&&value.healing.length<=4&&value.healing.every(amount)
  &&Array.isArray(value.units)&&value.units.length<=24&&value.units.every(u=>u&&typeof u.id==='string'&&value.targets.some(t=>t.tokenId===u.targetId)&&Array.isArray(u.damage)&&u.damage.length<=8&&u.damage.every(c=>amount(c)&&typeof c.damageType==='string'))
  &&validSpellTargetRules(value.rules||{})
  &&validSpellConditionDependencies(value.conditions)&&Array.isArray(value.conditions)&&value.conditions.length<=8&&value.conditions.every(c=>c&&validConditionDamageSave(c.damageSave)&&validSpellConditionModifiers(c.modifiers)&&knownConditions.has(c.id)&&['hit','failed-save','always'].includes(c.when)&&(!c.choice||Array.isArray(c.choice)&&c.choice.every(id=>knownConditions.has(id))))
  &&Array.isArray(value.removesConditions)&&value.removesConditions.every(id=>knownConditions.has(id)));
}
