import {SPELL_DURATION_PROFILES} from './spellDurationProfiles.js';
import {COUNTERSPELL_2014_PROFILE} from './spellInterruptionProfiles.js';
import {SPELL_REACTION_PROFILES} from './spellReactionProfiles.js';
// Shared executable recipes. Spell IDs select data here, never branches in the resolver.
const words=value=>value.split(/\s+/).filter(Boolean);
const recipes={};
const assign=(ids,presets,params={})=>{for(const id of words(ids))recipes[id]={version:1,presets,params};};
assign('chill-touch fire-bolt ray-of-frost shocking-grasp guiding-bolt inflict-wounds',['attack-damage']);
recipes['ray-of-frost'].params={riders:[{id:'slowed',when:'hit',duration:'until-start-source-turn',modifiers:[{kind:'speed',mode:'penalty',value:10}]}]};
recipes['shocking-grasp'].params={riders:[{id:'no-reactions',when:'hit',duration:'until-start-source-turn',modifiers:[{kind:'reaction-restriction',mode:'restricted'}]}]};
recipes['chill-touch'].params={riders:[{id:'no-healing',when:'hit',duration:'until-start-source-turn',modifiers:[{kind:'healing-restriction',mode:'restricted'}]}]};
recipes['guiding-bolt'].params={riders:[{id:'next-attack',when:'hit',duration:'until-end-source-turn',nextTurn:true,consumeOn:'attack-against-target',modifiers:[{kind:'incoming-attack-roll',mode:'advantage'}]}]};
for(const id of ['chill-touch','guiding-bolt'])recipes[id].params={...recipes[id].params,initialDamage:true};
recipes['chill-touch'].params.riders.push({id:'undead-attacks',when:'hit',duration:'until-end-source-turn',nextTurn:true,creatureTypes:['undead'],modifiers:[{kind:'attack-roll',mode:'disadvantage',against:'source'}]});
assign('acid-splash frostbite poison-spray sacred-flame vicious-mockery burning-hands dissonant-whispers thunderwave shatter fireball lightning-bolt cone-of-cold finger-of-death',['save-damage']);
recipes.frostbite.params={riders:[{id:'next-weapon-attack',when:'failed-save',duration:'until-end-target-turn',nextTurn:true,consumeOn:'attack-made',modifiers:[{kind:'attack-roll',mode:'disadvantage',attackCategory:'weapon'}]}]};
recipes['vicious-mockery'].params={riders:[{id:'next-attack',when:'failed-save',duration:'until-end-target-turn',nextTurn:true,consumeOn:'attack-made',modifiers:[{kind:'attack-roll',mode:'disadvantage'}]}]};
assign('cure-wounds healing-word mass-cure-wounds mass-healing-word heal',['healing'],{healingExcludedCreatureTypes:['undead','construct']});
for(const id of ['mass-cure-wounds','mass-healing-word'])recipes[id].params={...recipes[id].params,maxTargets:6};
recipes.heal={...recipes.heal,presets:['healing','restoration'],params:{...recipes.heal.params,removesConditions:['blinded','deafened']}};
assign('lesser-restoration',['restoration'],{removesConditions:['blinded','deafened','paralyzed','poisoned'],chooseRemoval:true});
const conditions=(id,presets,entries,params={})=>{recipes[id]={version:1,presets,params:{...params,conditions:entries}};};
conditions('ray-of-sickness',['attack-damage','condition-on-hit'],[{id:'poisoned',when:'hit',duration:'until-end-source-turn',nextSourceTurn:true}]);
conditions('hold-person',['condition-on-save'],[{id:'paralyzed',when:'failed-save',repeatSave:'wis'}],{allowedCreatureTypes:['humanoid']});
conditions('hold-monster',['condition-on-save'],[{id:'paralyzed',when:'failed-save',repeatSave:'wis'}]);
conditions('blindness-deafness',['condition-on-save'],[{id:'blinded',when:'failed-save',choice:['blinded','deafened'],repeatSave:'con'}]);
conditions('charm-person',['condition-on-save'],[{id:'charmed',when:'failed-save'}],{allowedCreatureTypes:['humanoid']});
conditions('entangle',['condition-on-save'],[{id:'restrained',when:'failed-save',escapeCheck:'str'}]);
conditions('grease',['condition-on-save'],[{id:'prone',when:'failed-save',duration:'until-removed'}]);
conditions('hypnotic-pattern',['condition-on-save'],[{id:'charmed',when:'failed-save',endsOnDamage:true},{id:'incapacitated',when:'failed-save',endsOnDamage:true}]);
conditions('hideous-laughter',['condition-on-save'],[{id:'prone',when:'failed-save',duration:'until-removed'},{id:'incapacitated',when:'failed-save',repeatSave:'wis'}]);
conditions('greater-invisibility',['condition-always'],[{id:'invisible',when:'always'}]);
recipes['eldritch-blast']={version:1,presets:['projectile-attack'],params:{projectiles:{label:'Beam',damage:'1d10 force',countByCharacterLevel:{1:1,5:2,11:3,17:4},roll:'independent'}}};
recipes['magic-missile']={version:1,presets:['projectile-automatic'],params:{wardTag:'force-darts',projectiles:{label:'Dart',damage:'1d4 + 1 force',countBySlotLevel:{1:3,2:4,3:5,4:6,5:7,6:8,7:9,8:10,9:11},roll:'shared'}}};
recipes['scorching-ray']={version:1,presets:['projectile-attack'],params:{projectiles:{label:'Ray',damage:'2d6 fire',countBySlotLevel:{2:3,3:4,4:5,5:6,6:7,7:8,8:9,9:10},roll:'independent'}}};
const beamTrigger={die:10,baseDice:2,baseLevel:2,dicePerSlot:1,damageType:'radiant',saveAbility:'con',saveSuccess:'half'};
recipes.moonbeam={version:1,presets:['recurring-area'],params:{area:{durationSeconds:60,triggers:{start:beamTrigger,enter:beamTrigger},receiptGroup:'turn',moveFeet:60,moveAction:'action',notes:'Shapechanger disadvantage and reversion use normal adjudication. Moving the area onto a creature is not entry.'}}};
recipes['hunger-of-hadar']={version:1,presets:['recurring-area'],params:{area:{durationSeconds:60,triggers:{start:{die:6,baseDice:2,damageType:'cold'},end:{die:6,baseDice:2,damageType:'acid',saveAbility:'dex',saveSuccess:'none'}},receiptGroup:'phase',notes:'Blindness and difficult terrain use the condition and movement controls.'}}};
assign('primal-savagery',['attack-damage']);
assign('sword-burst thunderclap word-of-radiance hellish-rebuke circle-of-death',['save-damage']);
conditions('sapping-sting',['save-damage','condition-on-save'],[{id:'prone',when:'failed-save',duration:'until-removed'}]);
conditions('fear',['condition-on-save'],[{id:'frightened',when:'failed-save',repeatSave:'wis',repeatWhen:'end-turn-out-of-sight'}]);
for(const [id,modifiers] of Object.entries({'shield-of-faith':[{kind:'ac',mode:'bonus',value:2}],barkskin:[{kind:'ac',mode:'minimum',value:16}],longstrider:[{kind:'speed',mode:'bonus',value:10}]}))recipes[id]={version:1,presets:['buff'],params:{modifiers}};
for(const [id,mode,preset] of [['bless','bonus','buff'],['bane','penalty','debuff-on-save']])recipes[id]={version:1,presets:[preset],params:{modifiers:['attack-roll-die','saving-throw-die'].map(kind=>({kind,mode,value:4})),targets:{baseCount:3,baseLevel:1,perSlot:1}}};
const poisonFog={die:8,baseDice:5,baseLevel:5,dicePerSlot:1,damageType:'poison',saveAbility:'con',saveSuccess:'half'};
recipes.cloudkill={version:1,presets:['recurring-area'],params:{area:{durationSeconds:600,triggers:{start:poisonFog,enter:poisonFog},receiptGroup:'turn',driftFeet:10,notes:'Fog drifts away from its caster on the caster turn. Heavy obscurity, wind dispersal, and sinking require DM adjudication.'}}};
recipes['conjure-animals']={version:1,presets:['summon'],params:{entity:{mode:'summon',countCr:{1:2,2:1,4:.5,8:.25},countMultipliers:{3:1,5:2,7:3,9:4},durationSeconds:3600}}};
recipes.polymorph={version:1,presets:['transform-save'],params:{entity:{mode:'transform',durationSeconds:3600},maxTargets:1}};
recipes['flame-strike']={version:1,presets:['save-damage'],params:{damagePool:{baseLevel:5,die:6,dicePerSlot:1,choices:['fire','radiant']}}};
recipes['prayer-of-healing']={version:1,presets:['healing'],params:{maxTargets:6,healingExcludedCreatureTypes:['undead','construct'],targets:{baseCount:6,baseLevel:2,perSlot:0}}};
recipes['mass-healing-word'].params.targets={baseCount:6,baseLevel:3,perSlot:0};
recipes.longstrider.params.targets={baseCount:1,baseLevel:1,perSlot:1};
const guardianTrigger={die:8,baseDice:3,baseLevel:3,dicePerSlot:1,damageType:'radiant',saveAbility:'wis',saveSuccess:'half'};
recipes['spirit-guardians']={version:1,presets:['recurring-area'],params:{area:{durationSeconds:600,triggers:{start:guardianTrigger,enter:guardianTrigger},receiptGroup:'turn',followSource:true,excludeCreatures:true,damageChoices:['radiant','necrotic'],speedMultiplier:.5,notes:'The aura follows its caster. Choose the damage type allowed by alignment and exclude creatures visible when cast. Entering once per turn and starting a turn share one receipt; moving the aura onto a creature does not cause entry damage.'}}};
const sphereFire={die:6,baseDice:2,baseLevel:2,dicePerSlot:1,damageType:'fire',saveAbility:'dex',saveSuccess:'half'};
recipes['flaming-sphere']={version:1,presets:['recurring-area'],params:{area:{creatureOnly:true,durationSeconds:60,triggers:{ram:sphereFire,end:{...sphereFire,radiusExtraFeet:5}},receiptGroup:'phase',moveFeet:30,moveAction:'bonus-action',notes:'Move up to 30 feet and optionally ram one creature using one bonus action. The sphere stops at its ram target. End-turn damage applies within 5 feet of the sphere. Barriers, pits, ignition and lighting remain DM adjudication.'}}};
const bonfireFlame={die:8,baseDice:1,diceByCharacterLevel:{1:1,5:2,11:3,17:4},damageType:'fire',saveAbility:'dex',saveSuccess:'none'};
recipes['create-bonfire']={version:1,presets:['recurring-area'],params:{area:{creatureOnly:true,durationSeconds:60,triggers:{cast:bonfireFlame,enter:bonfireFlame,end:bonfireFlame},receiptGroup:'phase',notes:'Appearance, first entry each turn, and ending a turn are separate triggers. The bonfire occupies a 5-foot cube on the ground. Ignition and ground suitability require DM adjudication.'}}};
const insectBites={die:10,baseDice:4,baseLevel:5,dicePerSlot:1,damageType:'piercing',saveAbility:'con',saveSuccess:'half'};
recipes['insect-plague']={version:1,presets:['recurring-area'],params:{area:{creatureOnly:true,durationSeconds:600,triggers:{cast:insectBites,enter:insectBites,end:insectBites},receiptGroup:'phase',notes:'Appearance, first entry each turn, and ending a turn are separate triggers. Difficult terrain, light obscurity and spreading around corners remain DM adjudication.'}}};
const incendiaryEmbers={die:8,baseDice:10,damageType:'fire',saveAbility:'dex',saveSuccess:'half'};
recipes['incendiary-cloud']={version:1,presets:['recurring-area'],params:{area:{creatureOnly:true,durationSeconds:60,triggers:{cast:incendiaryEmbers,enter:incendiaryEmbers,end:incendiaryEmbers},receiptGroup:'phase',driftFeet:10,notes:'Appearance, first entry each turn, and ending a turn are separate triggers. The cloud drifts away from its caster at the start of the caster turn. Wind dispersal, heavy obscurity and spreading around corners require DM adjudication.'}}};
for(const [ids,rules] of [
 ['dissonant-whispers','The reaction and required movement on a failed save remain DM adjudication.'],
 ['thunderwave','Unattended-object movement and the audible boom remain DM adjudication.'],
 ['shocking-grasp','Advantage against metal armor remains DM adjudication.'],
 ['finger-of-death','Creating and controlling an undead creature after a qualifying death remains DM adjudication.'],
 ['fire-bolt','Ignition and object-specific effects remain DM adjudication.']
])for(const id of words(ids))recipes[id].params={...recipes[id].params,manualRules:[rules]};
recipes.shield={version:1,presets:['reaction-defense'],params:{reactionDefense:SPELL_REACTION_PROFILES.shield}};
recipes.counterspell={version:1,presets:['spell-interruption'],params:{interruption:COUNTERSPELL_2014_PROFILE}};
recipes.thunderwave.params={...recipes.thunderwave.params,forcedMovement:{version:1,direction:'push',when:'failed-save',distanceFeet:10}};
for(const [id,duration] of Object.entries(SPELL_DURATION_PROFILES))assign(id,['manual'],{duration:structuredClone(duration)});
export const SPELL_EXECUTION_RECIPES=Object.freeze(recipes);
