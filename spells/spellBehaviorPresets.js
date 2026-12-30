import {validMobilityPreset} from './spellMobilityRequest.js';
import {validOutlinePreset} from './spellOutlineRequest.js';
import {validWeaponBuffPreset} from './spellWeaponBuffRequest.js';
import {validDefensePreset} from './spellDefenseRequest.js';
import {validCharmPreset} from './spellCharm.js';
import {validHitPointPoolDefinition} from './spellHitPointPoolRequest.js';
import {validSocialInfluenceDefinition} from './spellSocialInfluence.js';
import {validRiderActivationDefinition} from './spellRiderActivation.js';
import {getWeaponCantripProfile} from './weaponCantrips.js';
import {validChargedProjectileProfile} from './chargedProjectiles.js';
import {validHeldWeaponProfile} from './heldWeaponEnchantments.js';
import {validSelfOnlyProfile} from './selfSpellTargets.js';
import {validOptionalBonusProfile} from './spellOptionalBonus.js';
import {validSpellGuidedModes} from './spellGuidedModes.js';
import {validGuidedEnvironmentDefinition} from './guidedEnvironmentBounds.js';
import {validGuidedCompanionDefinition} from './guidedCompanionDefinition.js';
import {validSpellConsumableDefinition} from './spellConsumableDefinition.js';
import {validSpellSaveEndingDefinition} from './spellSaveEnding.js';
import {validSpellSaveRulesProfile} from './spellSaveRules.js';
import {validSpellTargetFactsProfile} from './spellTargetFacts.js';
import {validSpellTargetLimitProfile} from './spellTargetLimits.js';
import {validSpellRecoveryDefinition} from './spellRecovery.js';
import {validDelayedDamageProfile} from './spellDelayedDamage.js';
import {validMaximumHpDamageDefinition} from './spellMaximumHpDamage.js';
import {validRepeatAttackProfile} from './spellRepeatAttacks.js';
import {validPeriodicHealingProfile} from './periodicHealing.js';
import {validSpellTerrainProfile} from './spellTerrain.js';
import {validLinkedTargetsProfile,spellLinkedPrimaryRange} from './spellLinkedTargets.js';
import {validMovementDamageProfile} from './spellMovementDamage.js';
import {validSpellFollowUps} from './spellFollowUps.js';
import {validSpellGuidedAlternatives} from './spellGuidedAlternatives.js';
import {validSpellConditionDuration} from './spellConditionDuration.js';
import {validSpellTargetTypeEffects} from './spellTargetTypeEffects.js';
import {validSpellDamageChoiceDefinition} from './spellDamageChoices.js';
import {validHealingPoolProfile,validHealingPoolDefinition} from './spellHealingPool.js';
import {validTemporaryHpProfile,getTemporaryHpAmountTable,getTemporaryHpSpellDuration} from './spellTemporaryHp.js';
import {validConditionalDamageProfile,conditionalDamageFormulas} from './spellConditionalDamage.js';
import {validConditionDamageSave} from '../effects/conditionDamageEvents.js';
import {validSpellConditionModifiers,validSpellTargetRules,validSpellConditionDependencies} from './spellConditionRules.js';
import {baseSpellDurationSeconds,validateSpellDurationProfile,resolveSpellDuration} from './spellDuration.js';
import {validInterruptionSpellDefinition} from '../data/spellInterruptionProfiles.js';
import {validForcedMovementProfile} from './spellForcedMovement.js';
import {validReactionDefenseProfile} from '../data/spellReactionProfiles.js';
import {validSpellBuffModifiers} from '../combat/rollDiceModifiers.js';
import {validSpellRiders} from './spellRiders.js';
import {isSupportedSpellDice} from './spellDice.js';
import {SPELL_FAMILY_BY_ID,SPELL_BEHAVIOR_FAMILIES} from '../data/spellBehaviorCatalog.js';
import {SPELL_EXECUTION_RECIPES} from '../data/spellExecutionRecipes.js';

export const SPELL_BEHAVIOR_VERSION=1;
export const SPELL_BEHAVIOR_PRESETS=Object.freeze({
 'attack-damage': {label:'Spell attack damage',damage:true,gate:'attack'},
 'save-damage': {label:'Saving throw damage',damage:true,gate:'save'},
 'automatic-damage': {label:'Automatic damage',damage:true,gate:'automatic'},
 'projectile-attack': {label:'Separate projectile attacks',damage:true,gate:'attack',projectiles:true},
 'projectile-automatic': {label:'Automatic projectiles',damage:true,gate:'automatic',projectiles:true},
 'transform-save':{label:'Transform into a chosen stat block',entity:true,gate:'save'},
 summon: {label:'Summon a chosen stat block',entity:true,gate:'automatic'},
 'spell-interruption':{label:'Interrupt a spell being cast',interruption:true,gate:'reaction'},
 'reaction-defense':{label:'Defensive reaction to a saved hit or projectile',reactionDefense:true,gate:'reaction'},
 'turn-rider':{label:'Timed one-use attack benefit',gate:'automatic'},
 'mobility-buff':{label:'Timed creature movement benefit',gate:'automatic'},
 'outline-on-save':{label:'Saved visible outline and light',gate:'save'},
 'weapon-buff':{label:'Lasting bonus damage on weapon hits',gate:'automatic'},
 'typed-defense':{label:'Versioned creature defense',gate:'automatic'},
 buff: {label:'Timed bonuses and defenses',buff:true,gate:'automatic'},
 'self-defense': {label:'Self-only timed weapon defense',gate:'automatic'},
 'optional-bonus': {label:'Optional one-use roll bonus',gate:'automatic',optionalBonus:true},
 'save-movement': {label:'Forced movement after a failed save',gate:'save'},
 'debuff-on-save': {label:'Timed penalties after a failed save',buff:true,gate:'save'},
 'temporary-hp': {label:'Temporary hit points with duration',temporaryHp:true,gate:'automatic'},
 stabilization: {label:'Stabilize a living creature at zero HP',stabilization:true,gate:'automatic'},
 healing: {label:'Immediate healing',healing:true,gate:'automatic'},
 'healing-pool':{label:'Distribute one healing pool',healing:true,healingPool:true,gate:'automatic'},
 restoration: {label:'Remove conditions',restoration:true,gate:'automatic'},
 'condition-on-hit': {label:'Condition after a hit',condition:'hit',gate:'attack'},
 'condition-on-save': {label:'Condition after a failed save',condition:'failed-save',gate:'save'},
 'condition-always': {label:'Apply a condition',condition:'always',gate:'automatic'},
 'recurring-area': {label:'Persistent area with turn triggers',area:true,gate:'area'},
 manual: {label:'Manual or special rules',gate:'manual'}
});
export const CREATOR_BEHAVIOR_PRESETS=Object.freeze(['attack-damage','save-damage','automatic-damage','healing','healing-pool','temporary-hp','stabilization','buff','debuff-on-save','condition-on-save','condition-always','reaction-defense','spell-interruption','manual']);
const clone=v=>structuredClone(v);
const abilities=new Set(['str','dex','con','int','wis','cha']);
const conditions=new Set('blinded charmed deafened frightened grappled incapacitated invisible paralyzed petrified poisoned prone restrained stunned unconscious'.split(' '));
const damageTypes=new Set('acid bludgeoning cold fire force lightning necrotic piercing poison psychic radiant slashing thunder'.split(' '));
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
const records=v=>Array.isArray(v)?v:plain(v)?[v]:[];
const hasAmount=(entries)=>entries.some(e=>e?.dice||e?.amount||Object.keys(e?.atSlotLevel||{}).length||Object.keys(e?.atCharacterLevel||{}).length);
const hasSave=s=>abilities.has(s.targeting?.save?.ability||s.save?.ability||s.saveAbility);
const hasAttack=s=>['melee','ranged'].includes(s.targeting?.attack?.type||s.attack?.type||s.attackType);

export function getSpellBehaviorSpec(spell={}) {
 if(spell.behavior!=null)return clone(spell.behavior);
 const spec=clone((Object.hasOwn(SPELL_EXECUTION_RECIPES,spell.id)?SPELL_EXECUTION_RECIPES[spell.id]:null)||{version:1,presets:['manual'],params:{}});
 if(Object.hasOwn(SPELL_FAMILY_BY_ID,spell.id))spec.family=SPELL_FAMILY_BY_ID[spell.id];return spec;
}
export const spellBehaviorDurationSeconds=baseSpellDurationSeconds;
export function getPresetSpellDuration(spell={},slotLevel=spell.level){return resolveSpellDuration(spell,slotLevel,getSpellBehaviorSpec(spell)?.params?.duration??null);}
export function normalizeSpellBehavior(value) {return value==null?null:clone(value);}
function compiledConditions(spell,spec){
 if(Array.isArray(spec?.params?.conditions))return clone(spec.params.conditions);
 const preset=(Array.isArray(spec?.presets)?spec.presets:[]).map(id=>SPELL_BEHAVIOR_PRESETS[id]).find(p=>p?.condition);
 if(!preset)return [];
 return records(spell.effects).filter(e=>e.type==='condition').map(e=>({id:e.condition||e.id,when:preset.condition}));
}
export function validateSpellBehavior(spell={}) {
 const spec=getSpellBehaviorSpec(spell),errors=[];
 if(!plain(spec)||spec.version!==1||!Array.isArray(spec.presets)||!spec.presets.length||spec.presets.length>5)return ['Choose a valid spell behavior preset (version 1).'];
 if(spec.presets.some(id=>!Object.hasOwn(SPELL_BEHAVIOR_PRESETS,id)))return ['The spell uses an unknown behavior preset.'];
 if(spec.family!=null&&!Object.hasOwn(SPELL_BEHAVIOR_FAMILIES,spec.family))errors.push('Choose a known spell behavior family.');
 if(new Set(spec.presets).size!==spec.presets.length)errors.push('A behavior preset can appear only once.');
 const presets=spec.presets.map(id=>SPELL_BEHAVIOR_PRESETS[id]),params=spec.params??{};
 if(!plain(params))return ['Spell preset settings must be an object.'];
 if(params.duration!=null){errors.push(...validateSpellDurationProfile(params.duration,spell));if(!spec.presets.includes('manual'))errors.push('Slot-dependent duration currently requires guided DM handling.');}
 if(spec.presets.includes('manual')){
  if(params.socialInfluence!==undefined&&!validSocialInfluenceDefinition(spell,params))errors.push('Social influence requires one isolated concentrating Self cantrip and its one-minute target-bound profile.');
  if(params.weaponCantrip!==undefined&&!getWeaponCantripProfile(spell))errors.push('Weapon cantrips require their known action, melee weapon, duration and isolated profile.');
  if(params.chargedProjectiles!==undefined&&(!validChargedProjectileProfile(params.chargedProjectiles)||Number(spell.level)!==0||spell.concentration||spell.targeting?.duration?.concentration||!/^1 minute$/i.test(spell.duration||'')||params.guidedModes||params.heldWeapon||params.duration||records(spell.healing).length||records(spell.effects).some(row=>row.type!=='damage')))errors.push('Enchanted projectiles require their known one-minute cantrip profile without combined effects.');
  if(params.heldWeapon!==undefined&&(!validHeldWeaponProfile(params.heldWeapon)||Number(spell.level)!==0||spell.concentration||spell.targeting?.duration?.concentration||!/^1 minute$/i.test(spell.duration||'')||params.guidedModes||params.duration||records(spell.damage).length||records(spell.healing).length||records(spell.effects).length))errors.push('Held-weapon enchantments require their known cantrip profile without combined outcomes.');
  if(params.guidedModes!==undefined&&(!validSpellGuidedModes(params.guidedModes)||!validGuidedEnvironmentDefinition(spell,params.guidedModes)||!validGuidedCompanionDefinition(spell,params.guidedModes)||!validSpellConsumableDefinition(spell,params.guidedModes)||params.guidedModes.modes.some(mode=>mode.duration.concentration!==Boolean(spell.concentration||spell.targeting?.duration?.concentration))))errors.push('Named spell effects require a valid bounded mode profile matching the original range, placement, duration and effects.');
 for(const key of Object.keys(params))if(!['duration','manualRules','guidedModes','heldWeapon','chargedProjectiles','weaponCantrip','socialInfluence'].includes(key))errors.push('Unknown manual spell preset setting: '+key+'.');
  if(params.manualRules!=null&&(!Array.isArray(params.manualRules)||params.manualRules.length>24||params.manualRules.some(rule=>typeof rule!=='string'||rule.length>3000)))errors.push('Manual rules must be a bounded list of instructions.');
  return spec.presets.length===1?errors:[...errors,'Manual handling cannot be combined with automated presets.'];
 }
 if((params.mobility!==undefined||spec.presets.includes('mobility-buff'))&&!validMobilityPreset(spell,params,spec.presets))errors.push('Movement benefits require one supported isolated duration, target and original profile.');
 if((params.outline!==undefined||spec.presets.includes('outline-on-save'))&&!validOutlinePreset(spell,params,spec.presets))errors.push('Outlining requires one isolated supported cube, Dexterity save, duration and color profile.');
 if(!validSpellSaveEndingDefinition(spell,params,spec.presets))errors.push('Successful-save spell endings require one concentrated creature condition with a repeat or damage save.');
 const effectKeys=Object.keys(params).filter(key=>key!=='targetLimit');
 if(params.targetLimit!==undefined&&(!validSpellTargetLimitProfile(params.targetLimit)||!Number.isInteger(params.maxTargets)||params.maxTargets<1||params.maxTargets>24||params.projectiles||params.area||params.entity||params.terrain||params.followUps||params.repeatAttack||params.periodicHealing||params.healingPool||params.temporaryHp||spec.presets.includes('manual')))errors.push('Target limits require bounded immediate results without areas, projectiles, persistent entities or resource pools.');
 if(params.targetFacts!==undefined&&(!validSpellTargetFactsProfile(params.targetFacts)||params.maxTargets!==1||presets.some(p=>p.healing||p.temporaryHp||p.entity||p.area||p.projectiles)||params.area||params.entity||params.terrain||params.followUps||params.repeatAttack||params.periodicHealing||params.delayedDamage||params.maximumHpDamage||params.targetFacts?.metalArmorAdvantage&&!presets.some(p=>p.gate==='attack')))errors.push('Target facts require one immediate creature result; metal-armor advantage requires a spell attack.');
 if(params.targetFacts?.version===2&&(spec.presets.length!==1||spec.presets[0]!=='save-damage'||!hasSave(spell)||!/reaction/i.test(spell.castingTime||'')||spell.concentration||!/^instantaneous$/i.test(spell.duration||'')))errors.push('Damage-trigger facts require one instantaneous reaction save-damage spell.');
 if(params.saveRules!==undefined&&(!validSpellSaveRulesProfile(params.saveRules)||(spell.targeting?.save?.ability||spell.save?.ability||spell.saveAbility)!==(params.saveRules.version===1?'dex':'wis')||!presets.some(p=>p.gate==='save')))errors.push('The cover-only rule requires a Dexterity save; the deafened-success rule requires a Wisdom save.');
 if(spec.presets.includes('save-movement')&&(spec.presets.length!==1||!params.forcedMovement||params.forcedMovement.when!=='failed-save'||params.maxTargets!==1||!/^instantaneous$/i.test(String(spell.duration||''))||spell.damage?.length||spell.healing?.length||spell.damageDice||spell.healingDice||records(spell.effects).some(effect=>effect.type!=='saving-throw')||spell.concentration||spell.targeting?.duration?.concentration||effectKeys.some(key=>!['maxTargets','forcedMovement','manualRules','guidedAlternatives'].includes(key))))errors.push('Save-and-move requires one instantaneous, non-damaging creature save, a failed-save movement rule and no combined effects.');
 if(params.optionalBonus!==undefined||spec.presets.includes('optional-bonus')){const duration=getPresetSpellDuration(spell,Number(spell.level)||0);if(spec.presets.length!==1||spec.presets[0]!=='optional-bonus'||!validOptionalBonusProfile(params.optionalBonus)||params.maxTargets!==1||duration.kind!=='timed'||duration.seconds!==60||!duration.concentration||hasAttack(spell)||hasSave(spell)||records(spell.damage).length||records(spell.healing).length||records(spell.effects).length||effectKeys.some(key=>!['optionalBonus','maxTargets','manualRules'].includes(key)))errors.push('A one-use bonus requires one willing creature, one concentration minute, a valid check/save die and no combined outcomes.');}
 if(params.selfOnly!==undefined&&!validSelfOnlyProfile(params.selfOnly))errors.push('Self-only targeting needs a known version.');
 if(spec.presets.includes('self-defense')&&(spec.presets.length!==1||!validSelfOnlyProfile(params.selfOnly)||params.maxTargets!==1||spell.concentration||hasSave(spell)||hasAttack(spell)||records(spell.damage).length||records(spell.healing).length||records(spell.effects).length||!validSpellRiders(params.riders)||!params.riders.length||params.riders.some(row=>row.when!=='always'||row.duration!=='until-end-source-turn'||row.nextTurn!==true||row.consumeOn||row.modifiers.some(modifier=>modifier.kind!=='scoped-damage-resistance'))||effectKeys.some(key=>!['selfOnly','maxTargets','riders','manualRules'].includes(key))))errors.push('Self defense requires one self-only timed resistance rider and no combined effects.');
 const gates=new Set(presets.map(p=>p.gate));if(gates.size>1)errors.push('Combine presets with the same hit, save, or automatic resolution rule.');
 if(presets.some(p=>p.gate==='attack')&&!hasAttack(spell)&&!presets.some(p=>p.projectiles))errors.push('This preset requires a melee or ranged spell attack.');
 if(presets.some(p=>p.gate==='save')&&!hasSave(spell))errors.push('This preset requires a saving throw ability.');
 if(gates.has('attack')&&hasSave(spell)||gates.has('save')&&hasAttack(spell))errors.push('Choose one attack or saving-throw rule, or use manual handling for a multi-step spell.');
 if(gates.has('save')&&!['none','half'].includes(spell.targeting?.save?.success||spell.save?.success||spell.saveSuccess||'none'))errors.push('A successful save must cause half damage or no effect.');
 if(gates.has('automatic')&&(hasSave(spell)||hasAttack(spell)))errors.push('Automatic spells cannot also require an attack or saving throw.');
 if(presets.some(p=>p.damage)&&!presets.some(p=>p.projectiles)&&!hasAmount(records(spell.damage).concat(spell.damageDice?[{dice:spell.damageDice}]:[])))errors.push('This preset requires a damage amount or scaling table.');
 if(presets.some(p=>p.damage)&&!presets.some(p=>p.projectiles)){const entries=records(spell.damage).length?records(spell.damage):spell.damageDice?[{damageType:spell.damageType}]:[];if(entries.some((e,index)=>!damageTypes.has(String(e.damageType||e.type||'').toLowerCase())&&!(validSpellDamageChoiceDefinition(spell,params.damageChoices)&&params.damageChoices.components.some(row=>row.index===index))))errors.push('Damage presets require a supported damage type for each component.');}
 const amountRecords=[...(presets.some(p=>p.damage)&&!presets.some(p=>p.projectiles)?records(spell.damage).concat(spell.damageDice?[{dice:spell.damageDice}]:[]):[]),...(presets.some(p=>p.healing)?records(spell.healing):[])];
 for(const entry of amountRecords){const formulas=[entry.dice||entry.amount,...Object.values(entry.atSlotLevel||{}),...Object.values(entry.atCharacterLevel||{})].filter(v=>v!=null&&v!=='');if(formulas.some(f=>!isSupportedSpellDice(params.conditionalDamage?conditionalDamageFormulas(f,params.conditionalDamage)?.base:f,{allowModifier:true})))errors.push('Preset amounts must use bounded dice formulas such as 2d6 + MOD.');}
 if(presets.some(p=>p.healing)&&!hasAmount(records(spell.healing)))errors.push('This preset requires a healing amount or scaling table.');
 if(presets.some(p=>p.healing&&!params.periodicHealing||p.damage&&!params.initialDamage)&&spell.duration&&!/^instantaneous$/i.test(spell.duration))errors.push('Immediate damage or healing presets require Instantaneous duration. Use a recurring preset for later effects.');
 if(params.maxTargets!=null&&(!Number.isInteger(params.maxTargets)||params.maxTargets<1||params.maxTargets>24))errors.push('Preset target count must be between 1 and 24.');
 for(const key of Object.keys(params))if(!['outline','mobility','weaponBuff','defense','charm','hitPointPool','conditions','removesConditions','chooseRemoval','maxTargets','targetLimit','targetFacts','saveRules','saveEnding','projectiles','area','initialDamage','manualRules','riders','healingExcludedCreatureTypes','allowedCreatureTypes','excludedCreatureTypes','abilityScoreLimit','modifiers','entity','damagePool','targets','wardTag','reactionDefense','forcedMovement','interruption','conditionalDamage','temporaryHp','healingPool','damageChoices','targetTypeEffects','guidedAlternatives','followUps','movementDamage','linkedTargets','terrain','periodicHealing','repeatAttack','maximumHpDamage','delayedDamage','recovery','optionalBonus','selfOnly'].includes(key))errors.push('Unknown spell preset setting: '+key+'.');
 if(params.delayedDamage!==undefined&&(!validDelayedDamageProfile(params.delayedDamage)||Number(spell.level)!==params.delayedDamage.baseLevel||spell.targeting?.area||spell.areaOfEffect||spell.targeting?.target?.type&&spell.targeting.target.type!=='creature'||spell.condition||spell.conditions?.length||spell.followupSaveAbility||spell.summonForms?.length||Object.keys(spell.temporaryHpBySlotLevel||{}).length||records(spell.effects).some(effect=>effect.type!=='damage')||spec.presets.length!==1||spec.presets[0]!=='attack-damage'||params.maxTargets!==1||!hasAttack(spell)||hasSave(spell)||!/^instantaneous$/i.test(spell.duration||'')||spell.concentration||spell.targeting?.duration?.concentration||records(spell.damage).length!==1||String(spell.damage[0]?.damageType||'').toLowerCase()!==params.delayedDamage.damageType||records(spell.healing).length||spell.healingDice||effectKeys.some(key=>!['delayedDamage','maxTargets','manualRules'].includes(key))))errors.push('Delayed damage requires one instantaneous spell attack, one matching damage type, one creature and compatible saved rules.');
 if(params.repeatAttack!==undefined){const duration=getPresetSpellDuration(spell,Number(spell.level)||1);if(!validRepeatAttackProfile(params.repeatAttack)||spec.presets.length!==1||spec.presets[0]!=='attack-damage'||params.initialDamage!==true||params.maxTargets!==1||records(spell.damage).length!==1||duration.kind!=='timed'||!Number.isSafeInteger(duration.seconds)||duration.seconds<6||duration.seconds>86400||spell.targeting?.range?.type!=='distance'||!Number.isFinite(spell.targeting.range.feet)||spell.targeting.range.feet<=0||effectKeys.some(key=>!['repeatAttack','maxTargets','initialDamage','manualRules','targets'].includes(key)))errors.push('A repeat-attack weapon requires one melee spell attack, one damage component, a timed duration, point casting range and compatible target rules.');if((spell.targeting?.attack?.type||spell.attackType)!=='melee')errors.push('The floating repeat-attack preset requires a melee spell attack.');}
 if(params.periodicHealing!==undefined){const duration=getPresetSpellDuration(spell,Number(spell.level)||1);if(!validPeriodicHealingProfile(params.periodicHealing)||spec.presets.length!==1||spec.presets[0]!=='healing'||params.maxTargets!==1||duration.kind!=='timed'||duration.concentration||!Number.isSafeInteger(duration.seconds)||duration.seconds<6||duration.seconds>86400||effectKeys.some(key=>!['periodicHealing','maxTargets','manualRules','followUps'].includes(key)))errors.push('Recurring healing requires one creature, initial healing, a supported non-concentration duration and compatible secondary rules.');}
 if(params.terrain?.version===3&&(spell.concentration===true||spell.targeting?.duration?.concentration===true||Number(spell.level)<1||(spell.targeting?.save?.ability||spell.save?.ability||spell.saveAbility)!=='dex'||JSON.stringify(compiledConditions(spell,spec))!==JSON.stringify([{id:'prone',when:'failed-save',duration:'until-removed'}])))errors.push('Recurring ground saves currently require a nonconcentration leveled spell with Dexterity saves and ordinary prone.');
 if((params.weaponBuff!==undefined||spec.presets.includes('weapon-buff'))&&!validWeaponBuffPreset(spell,params,spec.presets))errors.push('Weapon bonuses require one isolated self-only lasting hit-bonus profile.');
 if((params.defense!==undefined||spec.presets.includes('typed-defense'))&&!validDefensePreset(spell,params,spec.presets))errors.push('Typed defenses require an isolated matching touch/willing profile and one target.');
 if(params.charm!==undefined&&!validCharmPreset(spell,params,spec.presets,compiledConditions(spell,spec)))errors.push('A charm requires its isolated matching creature, duration, conditions, target count and geometry rules.');
 if(params.hitPointPool!==undefined&&(!validHitPointPoolDefinition(spell,params.hitPointPool,compiledConditions(spell,spec))||spec.presets.length!==1||spec.presets[0]!=='condition-always'||effectKeys.some(key=>!['hitPointPool','maxTargets','conditions','manualRules'].includes(key))))errors.push('Hit-point condition pools require their isolated matching timed condition and area profile.');
 if(params.terrain!==undefined){const timed=[2,3].includes(params.terrain?.version),duration=timed?getPresetSpellDuration(spell,Number(spell.level)||1):null,conditions=compiledConditions(spell,spec),compatible=timed?spec.presets.length===1&&spec.presets[0]==='condition-on-save'&&duration.kind==='timed'&&duration.concentration===Boolean(spell.concentration)&&Number.isSafeInteger(duration.seconds)&&duration.seconds>0&&duration.seconds<=86400&&conditions.length>0&&conditions.every(row=>row.when==='failed-save'):spec.presets.length===1&&spec.presets[0]==='save-damage'&&spell.concentration!==true;if(!validSpellTerrainProfile(params.terrain)||!['sphere','cylinder','cube'].includes(spell.targeting?.area?.shape||spell.areaOfEffect?.type)||!compatible||effectKeys.some(key=>!(timed?['terrain','conditions','maxTargets','manualRules']:['terrain','maxTargets','manualRules']).includes(key)))errors.push('Ground terrain requires a supported area: immediate save damage with a caster-turn ending, or a timed initial save condition with matching concentration.');}
 if(params.charm===undefined&&params.linkedTargets!==undefined&&(!validLinkedTargetsProfile(params.linkedTargets)||spellLinkedPrimaryRange(spell)!==params.linkedTargets.primaryRangeFeet||spec.presets.length!==1||spec.presets[0]!=='save-damage'||!params.targets||effectKeys.some(key=>!['linkedTargets','targets','maxTargets','manualRules','guidedAlternatives'].includes(key))))errors.push('Linked targets require one immediate save-damage preset, a primary range matching the spell, bounded secondary range and target-count scaling.');
 if(params.forcedMovement&&(!validForcedMovementProfile(params.forcedMovement)||presets.some(p=>p.projectiles)||!presets.some(p=>p.gate===(params.forcedMovement.when==='hit'?'attack':params.forcedMovement.when==='failed-save'?'save':'automatic'))))errors.push('Forced movement requires a supported bounded direction and the matching hit/save trigger.');
 if(params.forcedMovement?.version===3&&(spec.presets.length!==1||spec.presets[0]!=='save-damage'||params.maxTargets!==1||(spell.targeting?.save?.success||spell.saveSuccess)!=='half'||records(spell.damage).length!==1||effectKeys.some(key=>!['forcedMovement','maxTargets','targetLimit','manualRules','saveRules'].includes(key))))errors.push('Reaction movement requires one save-damage target, half damage on success and compatible immediate rules.');
 if(params.forcedMovement?.version===2&&(spec.presets.length!==1||!spec.presets.includes('save-damage')||params.maxTargets!==1||(spell.targeting?.save?.success||spell.saveSuccess)!=='none'||records(spell.damage).length!==1||effectKeys.some(key=>!['forcedMovement','maxTargets','manualRules'].includes(key))))errors.push('Random movement requires one failed-save damage component, one target, no successful-save damage and no combined outcomes.');
 if(params.wardTag!=null&&(params.wardTag!=='force-darts'||!spec.presets.includes('projectile-automatic')))errors.push('A projectile ward tag requires automatic projectiles and a supported ward.');
 if(presets.some(p=>p.reactionDefense)&&(!validReactionDefenseProfile(params.reactionDefense)||spec.presets.length!==1||!String(spell.castingTime||'').toLowerCase().includes('reaction')||!/^self$/i.test(String(spell.range||spell.targeting?.range?.value||''))||spell.concentration||spell.targeting?.duration?.concentration||spellBehaviorDurationSeconds(spell)!==6))errors.push('Defensive reactions require one valid profile, a reaction casting time, Self range, one round duration and no concentration.');
 if(presets.some(p=>p.reactionDefense)&&(hasAttack(spell)||hasSave(spell)||hasAmount(records(spell.damage).concat(spell.damageDice?[{dice:spell.damageDice}]:[]))||hasAmount(records(spell.healing))||spell.healingDice||effectKeys.some(k=>!['reactionDefense','manualRules'].includes(k))))errors.push('A defensive reaction cannot also contain attack, save, damage, healing or other result settings. Use another matching preset or manual handling for those effects.');
 if(params.reactionDefense&&!presets.some(p=>p.reactionDefense))errors.push('A defensive reaction profile requires its matching preset.');
 if(presets.some(p=>p.interruption)&&(!validInterruptionSpellDefinition(spell,params.interruption)||spec.presets.length!==1||effectKeys.some(key=>!['interruption','manualRules'].includes(key))))errors.push('Spell interruptions require a legacy 2014 level 3 or higher spell, one reaction, 60 feet, a creature target, Instantaneous duration and only its interruption settings.');
 if(Object.hasOwn(params,'interruption')&&!presets.some(p=>p.interruption))errors.push('An interruption profile requires its matching preset.');
 if(presets.some(p=>p.stabilization)&&(spec.presets.length!==1||hasAttack(spell)||hasSave(spell)||spell.damage?.length||spell.healing?.length||spell.damageDice||spell.healingDice||spell.effects?.length||spell.targeting?.duration?.concentration||!/^instantaneous$/i.test(String(spell.duration||''))||spell.concentration||effectKeys.some(key=>!['excludedCreatureTypes','maxTargets','manualRules'].includes(key))||!['undead','construct'].every(type=>params.excludedCreatureTypes?.includes(type))))errors.push('Stabilization requires one instantaneous, non-damaging preset, undead/construct exclusions and no combined effects.');
 if(params.healingPool!==undefined&&!presets.some(p=>p.healingPool))errors.push('Healing-pool settings require their matching preset.');
 if(presets.some(p=>p.healingPool)&&(!validHealingPoolProfile(params.healingPool)||!validHealingPoolDefinition(spell,params.healingPool)||spec.presets.some(id=>!['healing-pool','restoration'].includes(id))||spell.damage?.length||spell.damageDice||spell.condition||spell.conditions?.length||spell.concentration||spell.targeting?.duration?.concentration||records(spell.effects).some(effect=>effect.type!=='healing')||effectKeys.some(key=>!['healingPool','maxTargets','targets','removesConditions','manualRules','healingExcludedCreatureTypes','recovery'].includes(key))))errors.push('A healing pool requires bounded complete healing formulas, instantaneous non-concentration healing, and only optional restoration.');
 if(params.temporaryHp!==undefined&&!presets.some(p=>p.temporaryHp))errors.push('Temporary-HP settings require their matching preset.');
 const retaliationHp=params.temporaryHp?.version===2;
 if(retaliationHp){const table=getTemporaryHpAmountTable(spell,params.temporaryHp),damage=records(spell.damage),effects=records(spell.effects),same=entry=>entry?.damageType==='cold'&&!Object.keys(entry.atCharacterLevel||{}).length&&Object.keys(entry.atSlotLevel||{}).length===Object.keys(table||{}).length&&Object.entries(table||{}).every(([level,value])=>String(entry.atSlotLevel?.[level])===value);if(records(spell.healing).length||spell.healingDice||!table||!Object.values(table).every(value=>/^[1-9][0-9]{0,4}$/.test(value))||damage.length!==1||!same(damage[0])||effects.some(value=>value.type!=='damage'||!same(value))||params.selfOnly?.version!==1||!/^Self$/i.test(spell.range||'')||!/^1 action$/i.test(spell.castingTime||''))errors.push('Retaliation requires matching flat cold and temporary-HP slot amounts on one self-only action spell.');}
 if(presets.some(p=>p.temporaryHp)&&(spec.presets.length!==1||!params.temporaryHp||!validTemporaryHpProfile(params.temporaryHp)||!getTemporaryHpAmountTable(spell,params.temporaryHp)||!getTemporaryHpSpellDuration(spell,params.temporaryHp)||params.maxTargets!==1||spell.concentration||spell.targeting?.duration?.concentration||!retaliationHp&&spell.damage?.length||spell.damageDice||spell.condition||spell.conditions?.length||Object.keys(spell.scaling?.atCharacterLevel||{}).length||records(spell.healing).some(value=>Object.keys(value.atCharacterLevel||{}).length)||!retaliationHp&&records(spell.effects).some(value=>!['healing','temporary-hp'].includes(value.type))||effectKeys.some(key=>!['temporaryHp','maxTargets','manualRules','selfOnly'].includes(key))))errors.push('Temporary HP requires one non-concentration preset, one creature, bounded slot amounts, a duration of up to one day, and no combined effects.');
 const creatureTypes=new Set('aberration beast celestial construct dragon elemental fey fiend giant humanoid monstrosity ooze plant undead'.split(' '));
 for(const key of ['healingExcludedCreatureTypes','allowedCreatureTypes','excludedCreatureTypes'])if(params[key]!=null&&(!Array.isArray(params[key])||params[key].some(v=>!creatureTypes.has(v))))errors.push('Use known creature types in '+key+'.');
 if(presets.some(p=>p.buff)&&(!params.modifiers?.length||!validSpellBuffModifiers(params.modifiers)))errors.push('Buff presets require supported modifiers.');
 if(presets.some(p=>p.entity)&&(!params.entity||!['summon','transform'].includes(params.entity.mode)||!Number.isInteger(params.entity.durationSeconds)||params.entity.durationSeconds<1||params.entity.durationSeconds>86400||params.entity.mode==='summon'&&(!plain(params.entity.countCr)||!Object.keys(params.entity.countCr).length||Object.keys(params.entity.countCr).length>4||Object.entries(params.entity.countCr).some(([n,cr])=>![1,2,4,8].includes(Number(n))||!Number.isFinite(cr)||cr<0||cr>30))))errors.push('Summon presets require bounded creature counts, challenge ratings, and duration.');
 if(params.targets&&(!Number.isInteger(params.targets.baseCount)||params.targets.baseCount<1||params.targets.baseCount>24||!Number.isInteger(params.targets.baseLevel)||params.targets.baseLevel<0||params.targets.baseLevel>9||!Number.isInteger(params.targets.perSlot)||params.targets.perSlot<0||params.targets.perSlot>8||params.targets.initialSelection!==undefined&&!['captured','empty'].includes(params.targets.initialSelection)))errors.push('Creature selection requires bounded target counts and slot scaling.');
 if(params.recovery!==undefined&&!validSpellRecoveryDefinition(spell,params.recovery,params,spec.presets))errors.push('Disease recovery requires explicit instantaneous restoration, compatible healing, bounded public creature targets and no combined effects.');
 if(params.maximumHpDamage!==undefined&&(!validMaximumHpDamageDefinition(spell,params.maximumHpDamage)||spec.presets.length!==1||spec.presets[0]!=='save-damage'||params.maxTargets!==1||effectKeys.some(key=>!['maximumHpDamage','maxTargets','manualRules'].includes(key))))errors.push('Maximum-HP damage requires one compatible save-damage spell, one creature, explicit recovery and immunity rules, and no combined effects.');
 if(!validConditionalDamageProfile(params.conditionalDamage)||params.conditionalDamage&&(!presets.some(p=>p.damage)||records(spell.damage).length!==1||params.area||params.entity||params.damagePool||params.projectiles||params.forcedMovement))errors.push('Conditional damage requires one ordinary damage component and a supported alternate die.');
 if(params.damageChoices!==undefined&&(!validSpellDamageChoiceDefinition(spell,params.damageChoices)||!presets.some(p=>p.damage)||presets.some(p=>p.healing||p.temporaryHp||p.entity||p.area||p.projectiles)||params.conditionalDamage||params.damagePool))errors.push('Damage type choices require valid ordinary damage components and compatible immediate damage presets.');
 if(params.movementDamage!==undefined&&(!validMovementDamageProfile(params.movementDamage)||spec.presets.length!==1||!spec.presets.includes('save-damage')||params.maxTargets!==1||params.forcedMovement?.direction!=='pull'||params.forcedMovement?.when!=='failed-save'||params.forcedMovement?.optional!==true||params.forcedMovement?.path!=='spatial'||(spell.targeting?.save?.success||spell.saveSuccess)!=='none'||effectKeys.some(key=>!['movementDamage','forcedMovement','maxTargets','manualRules'].includes(key))))errors.push('Movement-dependent damage requires one failed-save spatial pull, an optional distance, no damage on a successful save, one target and no combined effects.');
 if(params.forcedMovement?.path==='spatial'&&!params.movementDamage)errors.push('Spatial movement currently requires its explicit movement-dependent damage profile.');
 if(params.followUps!==undefined){const targeted=params.followUps?.version===2,compatible=params.followUps?.version===3?Boolean(params.outline)&&params.followUps.durationSeconds===60&&params.followUps.concentration===true:targeted?presets.some(p=>p.damage||p.healing)&&!spell.targeting?.area:presets.some(p=>p.damage)&&!presets.some(p=>p.healing)&&['sphere','cylinder','cube','cone'].includes(spell.targeting?.area?.shape||spell.areaOfEffect?.type);if(!validSpellFollowUps(params.followUps)||!compatible||presets.some(p=>p.temporaryHp||p.area||p.entity||p.projectiles||p.reactionDefense||p.interruption))errors.push('Secondary effects require compatible bounded area tasks or saved-target tasks with explicit timing.');}
 if(params.guidedAlternatives!==undefined&&(!validSpellGuidedAlternatives(params.guidedAlternatives)||!presets.some(p=>p.damage)&&!spec.presets.includes('save-movement')&&!spec.presets.includes('turn-rider')||presets.some(p=>p.healing||p.temporaryHp||p.area||p.entity||p.projectiles||p.reactionDefense||p.interruption)))errors.push('Guided alternatives require bounded declared modes on a supported immediate damage or save-and-move recipe.');
 if(params.targetTypeEffects!==undefined&&(!validSpellTargetTypeEffects(params.targetTypeEffects)||!spec.presets.includes('save-damage')||presets.some(p=>p.healing||p.temporaryHp||p.entity||p.area||p.projectiles)||params.conditionalDamage||params.damagePool||params.damageChoices||hasAttack(spell)))errors.push('Creature-type effects require valid immediate save damage and compatible result settings.');
 if(params.damagePool){const p=params.damagePool;if(!presets.some(x=>x.damage)||!Number.isInteger(p.baseLevel)||p.baseLevel<1||p.baseLevel>9||!Number.isInteger(p.die)||p.die<2||p.die>100||!Number.isInteger(p.dicePerSlot)||p.dicePerSlot<1||p.dicePerSlot>10||!Array.isArray(p.choices)||!p.choices.length||p.choices.some(t=>!damageTypes.has(t)))errors.push('Extra damage requires a bounded slot-scaling pool and damage type choices.');}
 if(params.entity?.countMultipliers&&(!plain(params.entity.countMultipliers)||Object.entries(params.entity.countMultipliers).some(([level,count])=>!Number.isInteger(Number(level))||Number(level)<1||Number(level)>9||!Number.isInteger(count)||count<1||count>4)))errors.push('Summon slot scaling requires bounded creature multipliers.');
 if(spec.presets.includes('turn-rider')&&(spec.presets.length!==1||!params.riders?.length||hasAttack(spell)||hasSave(spell)||spell.damage?.length||spell.healing?.length||spell.effects?.length||spell.conditions?.length||effectKeys.some(key=>!['riders','maxTargets','manualRules','guidedAlternatives'].includes(key))))errors.push('Turn-rider benefits need isolated timed riders, with no attack, damage, healing or combined effects.');
 if(!validRiderActivationDefinition(spell,params))errors.push('Delayed one-use attack benefits require one concentrating cantrip, a one-round duration and one source-bound next-turn rider.');
 if(params.riders&&(!validSpellRiders(params.riders)||params.riders.some(r=>!presets.some(p=>p.gate===(r.when==='hit'?'attack':r.when==='failed-save'?'save':'automatic')))))errors.push('Timed spell effects require supported modifiers, turn endings and matching hit/save triggers.');
 if(params.manualRules!=null&&(!Array.isArray(params.manualRules)||params.manualRules.length>10||params.manualRules.some(s=>typeof s!=='string'||!s.trim()||s.length>500)))errors.push('Manual rule guidance must use bounded, readable text.');
 if(!validSpellTargetRules(params))errors.push('Use bounded, compatible creature types and ability-score limits.');
 const entries=compiledConditions(spell,spec);
 if(!validSpellConditionDependencies(entries))errors.push('Condition prerequisites must name another condition in this spell without cycles.');
 if(entries.some(condition=>!validConditionDamageSave(condition?.damageSave)))errors.push('Damage-triggered saves require a supported ability and roll mode.');
 if(entries.some(condition=>!validSpellConditionModifiers(condition?.modifiers)))errors.push('Use supported additional condition rules.');
 if(presets.some(p=>p.condition)&&!entries.length)errors.push('This preset requires a condition.');
 if(entries.length>8||entries.some(c=>!plain(c)||!conditions.has(c.id)||!presets.some(p=>p.condition===c.when)||c.choice&&(!Array.isArray(c.choice)||!c.choice.length||c.choice.some(id=>!conditions.has(id)))||c.repeatSave&&!abilities.has(c.repeatSave)||c.escapeCheck&&!abilities.has(c.escapeCheck)||c.repeatWhen&&!['end-turn-out-of-sight'].includes(c.repeatWhen)))errors.push('Use supported conditions and the trigger required by the preset.');
 if(entries.some(c=>!validSpellConditionDuration(c,spell)))errors.push('Choose a supported explicit condition duration or a timed spell duration; instantaneous spells must specify when their conditions end.');
 if(presets.some(p=>p.restoration)&&(!Array.isArray(params.removesConditions)||!params.removesConditions.length||params.removesConditions.some(id=>!conditions.has(id))))errors.push('Restoration requires a list of conditions it can remove.');
 if(presets.some(p=>p.projectiles)){
  const p=params.projectiles,tables=p?[p.countBySlotLevel,p.countByCharacterLevel].filter(Boolean):[];
  if(!p||!['shared','independent'].includes(p.roll)||!/^\d+d\d+(?:\s*\+\s*\d+)?\s+\w+$/.test(p.damage||'')||!damageTypes.has(String(p.damage||'').split(/\s+/).at(-1))||tables.length!==1||!tables.every(t=>plain(t)&&Object.keys(t).length>0&&Object.entries(t).every(([level,count])=>Number.isInteger(Number(level))&&Number(level)>=1&&Number(level)<=20&&Number.isInteger(count)&&count>=1&&count<=24)))errors.push('Projectile presets require valid damage and one bounded projectile-count table.');
 }
 if(presets.some(p=>p.area)){
  const area=params.area;
  if(!area||!Number.isInteger(area.durationSeconds)||area.durationSeconds<1||area.durationSeconds>86400||!['turn','phase'].includes(area.receiptGroup)||!plain(area.triggers)||!Object.keys(area.triggers).length||Object.entries(area.triggers).some(([phase,t])=>!['start','end','enter','cast','ram'].includes(phase)||!Number.isInteger(t.die)||t.die<2||t.die>1000||!Number.isInteger(t.baseDice)||t.baseDice<1||t.baseDice>100||!damageTypes.has(t.damageType)||t.dicePerSlot!=null&&(!Number.isInteger(t.dicePerSlot)||t.dicePerSlot<0||t.baseDice+9*t.dicePerSlot>100)||t.baseLevel!=null&&(!Number.isInteger(t.baseLevel)||t.baseLevel<0||t.baseLevel>9)||t.saveAbility&&!abilities.has(t.saveAbility)||t.saveAbility&&!['none','half'].includes(t.saveSuccess)))errors.push('Area presets require supported turn triggers, damage, duration, and receipt rules.');
  for(const t of Object.values(area?.triggers||{})){if(t.radiusExtraFeet!=null&&(!Number.isFinite(t.radiusExtraFeet)||t.radiusExtraFeet<0||t.radiusExtraFeet>100))errors.push('Trigger proximity must be a bounded distance.');if(t.diceByCharacterLevel&&(!plain(t.diceByCharacterLevel)||!Object.keys(t.diceByCharacterLevel).length||Object.entries(t.diceByCharacterLevel).some(([level,dice])=>!Number.isInteger(Number(level))||Number(level)<1||Number(level)>20||!Number.isInteger(dice)||dice<1||dice>100)))errors.push('Cantrip area dice require bounded character-level scaling.');}
  if(area?.damageChoices&&(!Array.isArray(area.damageChoices)||!area.damageChoices.length||area.damageChoices.some(t=>!damageTypes.has(t))))errors.push('Area damage choices must use supported damage types.');
  if(area?.speedMultiplier!=null&&(!Number.isFinite(area.speedMultiplier)||area.speedMultiplier<=0||area.speedMultiplier>1))errors.push('Aura speed multiplier must be greater than zero and no more than one.');
  if(area?.moveFeet!=null&&(!Number.isFinite(area.moveFeet)||area.moveFeet<=0||area.moveFeet>1000))errors.push('Area movement must have a positive, bounded distance.');
  if(area?.creatureOnly!=null&&typeof area.creatureOnly!=='boolean')errors.push('Creature-only area targeting must be true or false.');
  if(area?.moveFeet&&area.moveAction!=null&&!['action','bonus-action'].includes(area.moveAction))errors.push('Area movement requires an action or bonus action.');
  const seconds=spellBehaviorDurationSeconds(spell);if(seconds==null||seconds!==area?.durationSeconds)errors.push('The area preset duration must match the spell duration.');
  if(!spell.concentration&&!spell.targeting?.duration?.concentration)errors.push('The current recurring-area preset requires concentration.');
  if(!['sphere','cylinder','cube'].includes(spell.targeting?.area?.shape||spell.areaOfEffect?.type))errors.push('The current recurring-area preset requires a sphere, cylinder or cube.');
 }
 return errors;
}
export function getSpellBehavior(spell={}) {
 const spec=getSpellBehaviorSpec(spell),errors=validateSpellBehavior(spell),ids=Array.isArray(spec?.presets)?spec.presets:['manual'];
 const presets=ids.map(id=>SPELL_BEHAVIOR_PRESETS[id]).filter(Boolean),params=plain(spec?.params)?spec.params:{};
 const family=(Object.hasOwn(SPELL_BEHAVIOR_FAMILIES,spec?.family)?spec.family:null)|| (presets.some(p=>p.area)?'recurring-area':presets.some(p=>p.temporaryHp)?'temporary-hp':presets.some(p=>p.healing||p.restoration||p.stabilization)?'healing-restoration':presets.some(p=>p.condition)?'condition-control':presets.some(p=>p.damage)?'direct-damage':presets.some(p=>p.reactionDefense)?'buff-defense':'special');
 return {...(params.socialInfluence?{socialInfluence:clone(params.socialInfluence)}:{}),...(params.weaponCantrip?{weaponCantrip:clone(params.weaponCantrip)}:{}),...(params.chargedProjectiles?{chargedProjectiles:clone(params.chargedProjectiles)}:{}),...(params.heldWeapon?{heldWeapon:clone(params.heldWeapon)}:{}),...(params.selfOnly?{selfOnly:clone(params.selfOnly)}:{}),...(params.optionalBonus?{optionalBonus:clone(params.optionalBonus)}:{}),...(params.guidedModes?{guidedModes:clone(params.guidedModes)}:{}),version:1,family,familyLabel:SPELL_BEHAVIOR_FAMILIES[family].label,presets:ids,spec,errors,
  ...(params.outline!==undefined?{outline:clone(params.outline)}:{}),...(params.mobility!==undefined?{mobility:clone(params.mobility)}:{}),interruption:clone(params.interruption||null),forcedMovement:clone(params.forcedMovement||null),supported:errors.length===0&&!ids.includes('manual'),reactionDefense:clone(params.reactionDefense||null),damage:presets.some(p=>p.damage),healing:presets.some(p=>p.healing),healingPool:clone(params.healingPool||null),temporaryHp:presets.some(p=>p.temporaryHp),temporaryHpProfile:clone(params.temporaryHp||null),temporaryHpDurationSeconds:getTemporaryHpSpellDuration(spell,params.temporaryHp),entity:clone(params.entity||null),manualRules:clone(params.manualRules||[]),riders:clone(params.riders||[]),modifiers:clone(params.modifiers||[]),
  conditions:compiledConditions(spell,spec).filter(plain),removesConditions:clone(params.removesConditions||[]),chooseRemoval:params.chooseRemoval===true,maxTargets:params.maxTargets||24,...(params.targetLimit?{targetLimit:clone(params.targetLimit)}:{}),
  ...(params.weaponBuff?{weaponBuff:clone(params.weaponBuff)}:{}),...(params.defense?{defense:clone(params.defense)}:{}),...(params.charm?{charm:clone(params.charm)}:{}),...(params.hitPointPool?{hitPointPool:clone(params.hitPointPool)}:{}),recovery:clone(params.recovery||null),delayedDamage:clone(params.delayedDamage||null),maximumHpDamage:clone(params.maximumHpDamage||null),repeatAttack:clone(params.repeatAttack||null),periodicHealing:clone(params.periodicHealing||null),terrain:clone(params.terrain||null),linkedTargets:clone(params.linkedTargets||null),movementDamage:clone(params.movementDamage||null),followUps:clone(params.followUps||null),stabilization:presets.some(p=>p.stabilization),guidedAlternatives:clone(params.guidedAlternatives||null),...(params.targetFacts?{targetFacts:clone(params.targetFacts)}:{}),...(params.saveRules?{saveRules:clone(params.saveRules)}:{}),...(params.saveEnding?{saveEnding:clone(params.saveEnding)}:{}),targetTypeEffects:clone(params.targetTypeEffects||null),damageChoices:clone(params.damageChoices||null),conditionalDamage:clone(params.conditionalDamage||null),targets:clone(params.targets||null),damagePool:clone(params.damagePool||null),area:clone(params.area||null),projectiles:clone(params.projectiles||null),rules:{...(params.abilityScoreLimit?{abilityScoreLimit:clone(params.abilityScoreLimit)}:{}),...(params.excludedCreatureTypes?{excludedCreatureTypes:clone(params.excludedCreatureTypes)}:{}),...(params.wardTag?{wardTag:params.wardTag}:{}),...(ids.includes('debuff-on-save')?{modifierWhen:'failed-save'}:{}),healingExcludedCreatureTypes:clone(params.healingExcludedCreatureTypes||[]),allowedCreatureTypes:clone(params.allowedCreatureTypes||[])}};
}

export function getPresetProjectileProfile(spell,slotLevel,characterLevel){
 const behavior=getSpellBehavior(spell),p=behavior.projectiles;if(!behavior.supported||!p)return null;
 const table=p.countBySlotLevel||p.countByCharacterLevel,level=p.countBySlotLevel?Math.min(9,Math.max(1,Number(slotLevel)||1)):Math.max(1,Number(characterLevel)||1);
 const thresholds=Object.keys(table).map(Number).sort((a,b)=>a-b);const threshold=thresholds.filter(n=>n<=level).at(-1)??thresholds[0];
 return Object.freeze({count:table[threshold],label:p.label||'Projectile',damage:p.damage,separateAttacks:behavior.presets.includes('projectile-attack'),roll:p.roll});
}

export function getPresetTargetCount(spell,slotLevel){const targets=getSpellBehavior(spell).targets;return targets?Math.min(24,targets.baseCount+Math.max(0,Number(slotLevel)-targets.baseLevel)*targets.perSlot):null;}

export function getPresetEntity(spell,slotLevel){const entity=getSpellBehavior(spell).entity;if(!entity)return null;if(entity.mode==='summon'&&entity.countMultipliers){const eligible=Object.entries(entity.countMultipliers).filter(([level])=>Number(level)<=Number(slotLevel)).sort((a,b)=>Number(b[0])-Number(a[0]));const multiplier=eligible[0]?.[1]||1;entity.countCr=Object.fromEntries(Object.entries(entity.countCr).map(([count,cr])=>[Number(count)*multiplier,cr]));}return entity;}

// Older saved built-in projectile requests predate ward tags. Read the current
// data recipe without renaming or rewriting the saved cast or its dice.
export function getSpellRequestWardTag(request={}){
 if(request.attack||!request.units?.length)return '';
 const tag=request.rules?.wardTag??getSpellBehaviorSpec({id:request.spellId}).params?.wardTag;
 return tag==='force-darts'?tag:'';
}

export function getPresetTargetLimit(spell,slotLevel){const behavior=getSpellBehavior(spell);return behavior.supported&&behavior.targetLimit?{version:1,maximum:Math.min(behavior.maxTargets,getPresetTargetCount(spell,slotLevel)||behavior.maxTargets)}:null;}
