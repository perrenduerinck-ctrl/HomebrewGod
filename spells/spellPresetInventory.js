import {validSpellFollowUps} from './spellFollowUps.js';
import {validSpellGuidedAlternatives} from './spellGuidedAlternatives.js';
import {describeSpellConditionModifiers} from './spellConditionRules.js';
import {SPELL_BEHAVIOR_FAMILIES} from '../data/spellBehaviorCatalog.js';
import {getSpellBehavior,SPELL_BEHAVIOR_PRESETS} from './spellBehaviorPresets.js';
const remaining={
 'direct-damage':'Damage recipe needs a review of special targets, mixed damage, and secondary effects.',
 'weapon-rider':'Needs weapon-hit linkage, delayed triggers, and attack/action integration.',
 'recurring-area':'Needs entry/turn/exit triggers, area lifecycle, and spell-specific effects.',
 'recurring-action':'Needs later action or delayed-event tracking and resource/action checks.',
 'healing-restoration':'Needs healing/restoration choices, pools, consumption, or special recovery rules.',
 'temporary-hp':'Needs temporary/max HP duration, refresh/retaliation rules, and cleanup.',
 resurrection:'Needs death state, time limits, components, and recovery penalties.',
 'condition-control':'Needs target restrictions, conditions, repeat saves/contests, and ending triggers.',
 'buff-defense':'Needs bonuses/defenses, stacking, duration, and ending triggers.',
 aura:'Needs moving aura membership, exclusions, turn triggers, and modifiers.',
 retaliation:'Needs incoming-hit events, damage choices, and retaliation timing.',
 movement:'Needs destinations, distance/path checks, passenger choices, and movement modes.',
 summon:'Needs creature selection, tokens, stat blocks, initiative, control, and cleanup.',
 transformation:'Needs replacement/restoration of statistics and form-specific options.',
 illusion:'Needs illusion placement, investigation/saves, visibility, and ending rules.',
 information:'Needs targets, range, information/communication outcomes, and DM adjudication.',
 environment:'Needs object/terrain creation or manipulation and duration/persistence rules.',
 'ward-trigger':'Needs stored trigger conditions, delayed outcomes, and dispelling/cleanup.',
 'spell-interference':'Needs spell/action identification, level checks, and cancellation/removal.',
 special:'Needs an explicit sequence of special rules and choices.'
};
const notes={
 'lightning-lure':'One creature within 15 feet makes a Strength save. On failure choose a checked spatial pull up to 10 feet; damage uses the actual ending distance within 5 feet, after movement. Shorter pulls, mapped elevation, barriers, changed caster/target positions and replay are checked. The DM confirms sight, occupants, support, falling and unmodeled terrain; private targets require DM resolution.',
 sunburst: 'Creature damage, initial undead/ooze save disadvantage, one-minute blindness and end-turn Constitution saves are supported. A saved-area secondary task records the DM darkness ruling without another payment. It does not automatically edit map lighting; private targets and groups over 24 still need DM resolution.',
 blight:'Creature targets use Constitution-save damage, undead/construct exclusions and plant disadvantage/maximum damage. Select Plant object (DM) before payment for magical or nonmagical non-creature plants; the original resource, class statistics, declaration and DM outcome are retained. Guided alternatives apply no automatic object HP. Private casting, unmodeled range/sight and components still require DM resolution.',
 'false-life':'Saved slot-scaled temporary HP never heals or stacks. The DM explicitly keeps or replaces an existing pool. Owned grants expire, disappear when exhausted, and cannot erase a newer or manually replaced pool. Character HP takes precedence over token copies. New grants to active forms, private and unlinked targets require DM resolution.',
 'spare-the-dying':'Stabilizes a linked living creature at zero HP, resets death-save counters, preserves unconsciousness and prevents ordinary death-save adjustments while stable. Fresh known death and undead/construct exclusions cannot be overridden. Monsters require a recorded living-creature confirmation. Ordinary death saves, natural recovery, private/unlinked targets and active forms remain DM work.',
 'arms-of-hadar':'Strength-save damage scales by slot, halves on a successful save, and blocks reactions only after a failed save until the target next turn. The caster is excluded from its sphere.',
 'toll-the-dead':'Cantrip scaling retains separate saved d8 and d12 rolls. Current and maximum target HP select the die at resolution; fresh linked-character HP takes precedence over token copies. Unknown HP requires review. Existing approved dice-choice formulas remain readable.',
 'hypnotic-pattern':'Charm, its dependent incapacity and speed 0 are supported. Charm immunity prevents the linked effects; damage or removing the charm ends its dependent incapacity. Another creature spending an action to wake the target remains DM adjudication. Older saved effect snapshots need review before using newly added restrictions.',
 'hideous-laughter':'Prone, incapacity, the standing restriction and manual repeat-save controls are supported. Crawling retains its normal speed and cost. Targets require Intelligence 5 or higher; unknown scores need a saved DM choice. Tracked linked-creature damage queues a saved Wisdom save with advantage and current modifiers after any required DM confirmation of player-entered damage. Unknown save bonuses require DM confirmation; untracked damage and older saved effect snapshots need review.',
 'hold-monster':'Known undead targets are excluded. Unknown creature types require a DM choice; fresh known types cannot be overridden by a stale choice. Paralysis and manual repeat-save controls are supported. Older saved casts lacking the exclusion need DM review.',
 fear:'Source-scoped fear attacks/checks and voluntary paths use condition controls. Dropping held items, the required Dash and choosing the safest route remain DM adjudication.',
 counterspell:'During initiative, public spells with saved automatic results or guided declarations pause for registered reactions. Owners request, pass or withdraw; DM approval spends the selected resource and reaction together. Saved Counterspell chains, class-aware checks and cancellation retain their payments. Sight and unknown range need DM confirmation. Private casting, exploration, casts without saved results or declarations and other rules editions need DM resolution.',
 thunderwave:'A failed save proposes a 10-foot push away from the saved caster origin. The DM checks the footprint and route; known physical objects and map edges stop the proposal. HP and the checked position commit together without spending movement. Unattended objects, sound, unmodeled terrain and a form changing size need DM resolution.',
 shield:'During initiative, a saved incoming hit or Magic Missile opens a public reaction. A DM approval spends one selected spell resource and reaction, adds nonstacking +5 AC until the next caster turn and recalculates recorded attacks without rerolling. All Magic Missile darts on the protected creature are negated. External attacks require a confirmed outcome. Private events and non-initiative casting still need DM resolution. Counterspell uses its separate saved casting window.',
 'magic-missile':'Slot-scaled darts share their damage roll. Shield blocks every dart assigned to its protected creature, including linked aliases; other targets are unaffected.',
 bless:'Timed d4 bonuses apply to saved spell/weapon attack rolls and saved saving throws. Copies of the same spell do not stack. External rolls require acknowledgment; separate concentration-check controls still use DM adjudication.',
 bane:'A failed Charisma save applies timed d4 penalties to saved attack rolls and saving throws. Copies do not stack; target count scales by slot. External rolls require acknowledgment; separate concentration checks remain DM adjudication.',
 'chill-touch':'Hit damage and healing prevention until the caster next turn are supported, including character sheet healing. Undead targets also have disadvantage against the caster through the end of the caster next turn; unknown creature types require a DM choice.',
 'guiding-bolt':'Hit damage and next-attack advantage through the end of the caster next turn are supported. Spell and weapon rolls consume it once, including a miss; external rolls require a DM acknowledgment.',
 frostbite:'Failed-save damage and disadvantage on the next weapon attack through the end of the target next turn are supported. Spell attacks leave this penalty available.',
 'vicious-mockery':'Failed-save damage and disadvantage on the next attack through the end of the target next turn are supported. Record the attack roll or acknowledge an external roll.',
 'ray-of-frost':'Hit damage and a nonstacking 10-foot speed reduction until the caster next turn are supported. The reduction applies to Dash and DM-controlled movement modes; players need the DM to switch modes under speed effects.',
 'shocking-grasp':'Hit damage and reaction prevention until the caster next turn are supported. Advantage against metal armor remains DM adjudication.',
 'destructive-wave':'Choose creatures within 30 feet and choose radiant or necrotic secondary damage. Separate component defenses and save halves apply; failed saves also apply prone until it ends normally. Larger groups still need grouped DM resolution.',
 'flame-strike':'Separate fire/radiant components are supported; choose which type receives the extra slot damage.',
 'meteor-swarm':'Fire and bludgeoning amounts are structured separately. Four-area placement and overlap deduplication still need a reviewed recipe.',
 disintegrate:'Targeting and slot scaling are structured. Object/force targeting and disintegration/zero-HP rules still need a reviewed recipe.',
 'acid-arrow':'Initial hit, miss damage, and delayed acid damage are separate triggers.',
 'spirit-guardians':'Follows the caster, remembers exclusions, chooses radiant/necrotic damage, halves affected speed, and resolves start/entry triggers. Choose the type allowed by alignment.',
 'flaming-sphere':'Move and optionally ram using one bonus action; end-turn damage checks creatures within 5 feet of the sphere. Barriers, pits, ignition and lighting remain DM adjudication.',
 'hypnotic-pattern':'Cube targeting and conditions are supported; damage ends both conditions. Wake-up actions and unlisted ending rules need DM adjudication.',
 'mass-heal':'Distributes one saved 700-point pool across up to 24 selected targets. The whole allocation is checked before any HP changes; excess or blocked healing is never silently reassigned. Tracked blindness and deafness end only for creatures that regain HP. Diseases, untracked causes and larger groups require DM resolution.',
 'armor-of-agathys':'Temporary HP, duration, and retaliation are linked; direct cold damage on cast is incorrect.',
 'aura-of-vitality':'Healing uses later bonus actions, not an immediate cast-wide heal.'
};
const shapeExpectations={'hypnotic-pattern':'cube','spirit-guardians':'sphere','flaming-sphere':'sphere','create-bonfire':'cube','major-image':'cube'};
const familyTrigger={ 'weapon-rider':'weapon hit / later event','recurring-area':'area entry / turn / exit','recurring-action':'later action / delayed event',aura:'aura membership / turn','ward-trigger':'stored trigger',retaliation:'incoming hit',summon:'placement / creature lifecycle',resurrection:'revival sequence',information:'cast / adjudicated information',environment:'cast / object or terrain lifecycle',illusion:'cast / interaction',transformation:'cast / form lifecycle',movement:'cast / movement or destination',special:'special sequence'};
export function classifySpellPreset(spell){
 const b=getSpellBehavior(spell),params=b.spec?.params||{};
 const shape=spell.targeting?.area?.shape||spell.areaOfEffect?.type||spell.targeting?.target?.type||'unspecified';
 const triggers=b.interruption?['another creature casting a spell']:b.reactionDefense?['incoming hit / wardable projectile']:b.area?Object.keys(b.area.triggers):b.presets.includes('manual')?[familyTrigger[b.family]||((spell.attackType||spell.targeting?.attack)?'attack / hit':(spell.saveAbility||spell.targeting?.save)?'saving throw':'cast / ongoing effect')]:b.presets.map(id=>SPELL_BEHAVIOR_PRESETS[id]?.condition||SPELL_BEHAVIOR_PRESETS[id]?.gate).filter(Boolean);
 const outcomes=[...(b.movementDamage?['move before damage; ending distance limit '+b.movementDamage.withinFeet+' feet']:[]),...(validSpellFollowUps(b.followUps)?['saved-area secondary tasks: '+b.followUps.tasks.map(task=>task.label).join(', ')]:[]),...(validSpellGuidedAlternatives(b.guidedAlternatives)?['declared alternatives: '+b.guidedAlternatives.alternatives.map(row=>row.label).join(', ')]:[]),...(b.targetTypeEffects?['creature-type save and damage rules']:[]),...(b.stabilization?['stabilization at 0 HP']:[]),...(b.interruption?['saved cast interruption, resource payment and ability check']:[]),...(b.forcedMovement?['forced movement']:[]),...(b.reactionDefense?['reaction, resource payment, AC defense and projectile ward']:[]),...(b.damage||spell.damage?.length?['damage']:[]),...(b.healing||spell.healing?.length?['healing']:[]),...(b.conditions.length?['conditions: '+b.conditions.map(c=>c.id).join(', ')]:[]),...b.conditions.flatMap(condition=>describeSpellConditionModifiers(condition.modifiers||[])),...(b.rules.abilityScoreLimit?['target '+b.rules.abilityScoreLimit.ability.toUpperCase()+': '+[...(b.rules.abilityScoreLimit.minimum!=null?['at least '+b.rules.abilityScoreLimit.minimum]:[]),...(b.rules.abilityScoreLimit.maximum!=null?['at most '+b.rules.abilityScoreLimit.maximum]:[])].join(' and ')]:[]),...(b.rules.excludedCreatureTypes?.length?['excludes: '+b.rules.excludedCreatureTypes.join(', ')]:[]),...(b.removesConditions.length?['restoration']:[]),...(b.riders.length?['timed secondary effects']:[])];
 if(b.family==='temporary-hp')outcomes.splice(0,outcomes.length,'temporary / maximum HP');
 if(!outcomes.length)outcomes.push(SPELL_BEHAVIOR_FAMILIES[b.family].label.toLowerCase());
 const scaling=[];
 const components=[...(spell.damage||[]),...(spell.healing||[])];
 if(Object.keys(spell.temporaryHpBySlotLevel||{}).length>1||components.some(c=>Object.keys(c.atSlotLevel||{}).length>1)||Object.keys(spell.scaling?.atSlotLevel||{}).length>1||params.projectiles?.countBySlotLevel||params.damagePool||params.targets?.perSlot||params.entity?.countMultipliers||b.area&&Object.values(b.area.triggers).some(t=>t.dicePerSlot))scaling.push('slot level');
 if(components.some(c=>Object.keys(c.atCharacterLevel||{}).length>1)||Object.keys(spell.scaling?.atCharacterLevel||{}).length>1||params.projectiles?.countByCharacterLevel||b.area&&Object.values(b.area.triggers).some(t=>t.diceByCharacterLevel))scaling.push('character level');
 const warnings=[...b.errors];if(shapeExpectations[spell.id]&&shape!==shapeExpectations[spell.id])warnings.push('Structured targeting needs review: expected '+shapeExpectations[spell.id]+', currently '+shape+'.');
 return {id:spell.id,name:spell.name,level:spell.level,family:b.family,familyLabel:b.familyLabel,shape,triggers:[...new Set(triggers)],outcomes,duration:spell.duration||'Unspecified',concentration:Boolean(spell.concentration),scaling:scaling.length?scaling:['fixed / text rules'],classes:[...(spell.classes||[])],presets:b.presets,coverage:b.supported?'supported-results':'manual',remaining:(notes[spell.id]|| (b.manualRules.length?'Supported listed results. '+b.manualRules.join(' '):''))||(b.entity?'Independent chosen stat blocks, tokens, duration and concentration cleanup are supported. Summons gain grouped initiative; transformations use form HP and overflow/reversion. The DM controls creature combat.':null)||(b.supported?'HP/listed conditions or area triggers are supported. Attack/save adjudication and unlisted special rules remain manual.':remaining[b.family]),warnings};
}
export function buildSpellPresetInventory(spells){
 const rows=spells.map(classifySpellPreset).sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name));
 const groups=Object.entries(SPELL_BEHAVIOR_FAMILIES).map(([id,f])=>({id,label:f.label,total:rows.filter(r=>r.family===id).length,supported:rows.filter(r=>r.family===id&&r.coverage==='supported-results').length}));
 return {schemaVersion:1,total:rows.length,supportedResults:rows.filter(r=>r.coverage==='supported-results').length,manual:rows.filter(r=>r.coverage==='manual').length,groups,spells:rows};
}
