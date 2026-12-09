import test from 'node:test';
import assert from 'node:assert/strict';
import {validRepeatAttackProfile,createRepeatAttackState,validRepeatAttackState,repeatAttackEnding,repeatAttackIdentity,settleRepeatAttackCast,replaceSameSpellRepeatAttacks,repeatAttackTargetDistance,planRepeatAttackUse} from '../spells/spellRepeatAttacks.js';
const copy=structuredClone;
const profile={version:1,action:'bonus-action',moveFeet:20,reachFeet:5,placementRequiresSight:false,moveRequiresSight:false,recast:'same-spell-replaces'};
const make=extra=>createRepeatAttackState({id:'floating-weapon',castId:'paid-cast',spellId:'spiritual-weapon',spellName:'Spiritual Weapon',slotLevel:2,sourceActorKey:'characters:cleric',sourceTokenId:'caster',mapId:'map',sceneId:'scene',floorId:'floor',profile,placement:{x:50,y:50,elevation:0},metrics:{width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5},stats:{castingSourceId:'cleric-class',ability:'wis',abilityModifier:4,attackBonus:8},damage:{formula:'1d8 + 4',damageType:'force'},worldTime:100,durationSeconds:60,...extra});
const context={worldTime:106,initiative:{combatActive:true,currentCombatantId:'caster'},activeActorKey:'characters:cleric'};
const target=(extra={})=>({id:'target',x:57,y:50,elevation:0,sceneId:'scene',floorId:'floor',visibility:'shared',...extra});
const use=(state=make(),extra={})=>planRepeatAttackUse(state,{commandId:'activation',expectedRevision:state.revision,destination:{x:55,y:50,elevation:0},target:target(),requestId:'saved-attack',context,...extra});

test('a repeat attack retains captured class statistics, dice, point, map scale and original cast identity',()=>{
 const state=make();assert(validRepeatAttackState(state));assert.equal(state.scale.feetPerPercentX,1);const result=use(state);assert.equal(result.state.castId,'paid-cast');assert.deepEqual(result.attack.stats,{castingSourceId:'cleric-class',ability:'wis',abilityModifier:4,attackBonus:8});assert.deepEqual(result.attack.damage,{formula:'1d8 + 4',damageType:'force'});assert.deepEqual(result.cost,{resource:'bonus',countsAsSpellCast:false});assert.equal(result.state.revision,1);assert.deepEqual(state.point,{x:50,y:50,elevation:0});assert.equal(state.commands.length,0);
});
test('strict profiles and saved states refuse unknown rules, unresolved formula modifiers and malformed command histories',()=>{
 for(const change of [p=>p.version=2,p=>p.moveFeet=121,p=>p.reachFeet=0,p=>p.action='reaction',p=>p.moveRequiresSight='yes',p=>p.extra=true]){const value=copy(profile);change(value);assert.equal(validRepeatAttackProfile(value),false);}
 for(const change of [s=>s.stats.ability='unknown',s=>s.stats.abilityModifier=NaN,s=>s.damage.formula='1d8 + MOD',s=>s.scale.extra=true,s=>s.expiresAtWorldTime=100,s=>s.commands=[{id:'x'}]]){const state=make();change(state);assert.equal(validRepeatAttackState(state),false);}
 assert.throws(()=>createRepeatAttackState({}),/duration/);assert.throws(()=>planRepeatAttackUse(undefined),/Review/);
});
test('movement uses the captured map scale and three-dimensional distance, while one activation may move without attacking',()=>{
 assert.equal(use(make(),{destination:{x:70,y:50,elevation:0},target:null,requestId:''}).state.point.x,70);assert.throws(()=>use(make(),{destination:{x:70,y:50,elevation:1}}),/no more than 20/);const result=use(make(),{destination:{x:50,y:50,elevation:20},target:null,requestId:''});assert.equal(result.attack,null);assert.equal(result.cost.resource,'bonus');assert.throws(()=>use(make(),{destination:{x:50,y:50,elevation:0},target:null,requestId:''}),/movement or an attack/);
});
test('the same saved activation replays without another cost and cannot be changed into another attack',()=>{
 const result=use(),replay=use(result.state,{expectedRevision:0});assert.equal(replay.alreadyPlanned,true);assert.equal(replay.requestId,'saved-attack');assert.equal(replay.cost,undefined);assert.equal(replay.attack,undefined);assert.equal(replay.state.commands.length,1);assert.throws(()=>use(result.state,{destination:{x:56,y:50,elevation:0}}),/already records another/);assert.throws(()=>use(result.state,{commandId:'other',requestId:'saved-attack'}),/belongs to another/);assert.throws(()=>use(result.state,{commandId:'other',requestId:'other',expectedRevision:0}),/moved or changed/);
});
test('reach is measured from the floating weapon and respects known creature footprints',()=>{
 const state=make();assert.equal(repeatAttackTargetDistance(state,target({x:57.5})).horizontalFeet,5);assert.throws(()=>use(state,{destination:state.point,target:target({x:58})}),/outside the weapon/);assert(use(state,{destination:state.point,target:target({x:60,sizeCategory:'large'})}).attack);for(const extra of [{visibility:'dm'},{floorId:'other'},{sceneId:'other'},{type:'object'},{x:NaN},{sizeCategory:'unknown'}])assert.throws(()=>use(state,{target:target(extra)}),/public creature|footprint/);
});
test('unknown vertical extent requires an explicit bound decision instead of assuming creature height',()=>{
 const state=make(),high=target({elevation:10});assert.throws(()=>use(state,{target:high}),/vertical reach/);assert.throws(()=>use(state,{target:high,reviewedElevation:true}),/vertical reach/);const result=use(state,{target:high,reviewedElevation:true,reviewNote:'The DM checked the giant’s actual vertical extent at this position.'});assert.equal(result.attack.targetTokenId,'target');assert.throws(()=>use(result.state,{target:target({elevation:20}),reviewedElevation:true,reviewNote:'The DM checked the giant’s actual vertical extent at this position.'}),/already records another/);
});
test('required destination sight distinguishes blocked sight from unknown facts and retains spell differences',()=>{
 const state=make({profile:{...profile,moveRequiresSight:true}});assert.throws(()=>use(state),/visible destination/);assert.throws(()=>use(state,{moveSight:'blocked',reviewNote:'A wall blocks sight.'}),/visible destination/);assert(use(state,{moveSight:'visible'}).attack);assert(use(state,{moveSight:'unknown',reviewNote:'The DM checked an unmodeled opening to the destination.'}).attack);assert(use(make(),{moveSight:'unknown'}).attack);
});
test('duration, exact concentration identity, campaign time and actual source turn gate further activations',()=>{
 const state=make({spellId:'arcane-sword',concentration:{spellId:'arcane-sword',startedAtMillis:1}});assert.equal(repeatAttackEnding(state,{concentration:{spellId:'arcane-sword',startedAtMillis:2}},context),'concentration-ended');assert.equal(repeatAttackEnding(state,{concentration:state.concentration},{worldTime:160}),'duration-ended');assert.throws(()=>use(state),/concentration-ended/);assert.throws(()=>use(make(),{context:{worldTime:99}}),/campaign time/);assert.throws(()=>use(make(),{context:{...context,activeActorKey:'characters:other'}}),/caster’s turn/);assert(use(state,{actorState:{concentration:state.concentration}}).attack);
});
test('active command history is never evicted to make an old paid activation replayable',()=>{
 let state=make();for(let i=0;i<64;i++)state=use(state,{commandId:'command-'+i,requestId:'attack-'+i,destination:state.point,target:target()}).state;assert.equal(state.commands.length,64);assert.throws(()=>use(state,{commandId:'sixty-five',requestId:'attack-sixty-five'}),/history limit/);const first=planRepeatAttackUse(state,{commandId:'command-0',requestId:'attack-0',destination:{x:50,y:50,elevation:0},target:target(),expectedRevision:0,context});assert.equal(first.alreadyPlanned,true);assert.equal(first.state.commands.length,64);
});
test('an existing command cannot silently change its affected creature or form even at the same coordinates',()=>{
 const first=use(make(),{target:target({linkedCharacterId:'patient'})});assert.throws(()=>use(first.state,{target:target({linkedCharacterId:'other'})}),/already records another/);assert.throws(()=>use(first.state,{target:target({linkedMonsterId:'wolf',spellForm:{id:'wolf'}})}),/already records another/);assert.throws(()=>use(make(),{target:target({linkedObjectId:'statue'})}),/public creature/);
});
test('a paid weapon stays pending until its original cast is applied and a dismissed or expired cast cannot arm it',()=>{
 const pending=make({pending:true});assert(validRepeatAttackState(pending));assert.throws(()=>use(pending),/initial-cast-pending/);const active=settleRepeatAttackCast(pending,pending,{status:'applied',worldTime:106});assert.equal(active.state.status,'active');assert(use(active.state).attack);assert.equal(settleRepeatAttackCast(active.state,pending,{status:'applied',worldTime:112}).changed,false);for(const decision of [{status:'dismissed',worldTime:106},{status:'applied',worldTime:160}]){const ended=settleRepeatAttackCast(pending,pending,decision).state;assert.equal(ended.status,'ended');assert.equal(settleRepeatAttackCast(ended,pending,{status:'applied',worldTime:170}).state.status,'ended');}const broken=copy(pending);delete broken.commands;assert.equal(validRepeatAttackState(broken),false);
});
test('the initial placement stays immutable while later movement changes only the current point',()=>{
 const pending=make({pending:true}),armed=settleRepeatAttackCast(pending,pending,{status:'applied',worldTime:106}).state,moved=use(armed).state;assert.equal(repeatAttackIdentity(moved),repeatAttackIdentity(pending));assert.deepEqual(moved.initialPoint,{x:50,y:50,elevation:0});const changed=copy(pending);changed.initialPoint.x=51;changed.point.x=51;assert.throws(()=>settleRepeatAttackCast(armed,changed,{status:'applied',worldTime:112}),/original pending cast/);
});
test('a recast replaces only the same spell, preserves unrelated active weapons and replays registration safely',()=>{
 const old=make(),other=make({id:'sword',castId:'sword-cast',spellId:'arcane-sword'}),incoming=make({id:'second',castId:'second-cast',pending:true}),result=replaceSameSpellRepeatAttacks([old,other],incoming);assert.deepEqual(result.endedIds,[old.id]);assert.deepEqual(result.states.map(state=>state.id),['sword','second']);assert.equal(replaceSameSpellRepeatAttacks(result.states,incoming).alreadyRegistered,true);const changed=copy(incoming);changed.stats.abilityModifier=5;assert.throws(()=>replaceSameSpellRepeatAttacks(result.states,changed),/different saved weapon/);assert.equal(old.status,'active');
});
test('recasting refuses ambiguous saved identities instead of dropping another active spell',()=>{
 const old=make(),incoming=make({id:'new',castId:'new',pending:true});assert.throws(()=>replaceSameSpellRepeatAttacks([old,copy(old)],incoming),/bounded active spell list/);assert.throws(()=>replaceSameSpellRepeatAttacks([old,{...copy(old),id:'different'}],incoming),/bounded active spell list/);
});
