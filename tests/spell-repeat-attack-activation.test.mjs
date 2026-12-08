import test from 'node:test';
import assert from 'node:assert/strict';
import {createRepeatAttackState} from '../spells/spellRepeatAttacks.js';
import {planRepeatAttackActivation} from '../spells/spellRepeatAttackActivation.js';
import {synchronizeActionEconomy,applyActionEconomyCommand,toCombatTurnDocument,toActorSpellTurnState} from '../combat/actionEconomy.js';
const copy=structuredClone;
function fixture({actorKind='characters',profile={},state={}}={}){
 const sourceToken={id:'caster',linkedCharacterId:'cleric',x:0,y:0,sceneId:'other-scene',floorId:'other-floor',elevation:100},target={id:'victim',linkedCharacterId:'patient',x:57,y:50,elevation:0,sceneId:'scene',floorId:'floor'},context={worldTime:106,mapId:'map',initiative:{combatActive:true,currentCombatantId:'caster',turnCounter:1,roundNumber:1},activeActorKey:actorKind+':cleric'};
 if(actorKind==='monsters'){delete sourceToken.linkedCharacterId;sourceToken.linkedMonsterId='cleric';}
 const weapon=createRepeatAttackState({id:'weapon',castId:'paid',spellId:'spiritual-weapon',spellName:'Spiritual Weapon',slotLevel:4,sourceActorKey:actorKind+':cleric',sourceTokenId:'caster',mapId:'map',sceneId:'scene',floorId:'floor',profile:{version:1,action:'bonus-action',moveFeet:20,reachFeet:5,placementRequiresSight:false,moveRequiresSight:false,recast:'same-spell-replaces',...profile},placement:{x:50,y:50,elevation:0},metrics:{width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5},stats:{castingSourceId:'cleric-class',ability:'wis',abilityModifier:4,attackBonus:8},damage:{formula:'2d8 + 4',damageType:'force'},worldTime:100,durationSeconds:60,...state}),field=actorKind==='characters'?'combat':'spellcasting',actor={[field]:{spellRepeatAttacks:[weapon]},magic:{slotUsage:{normal:{4:1}}}},declaration={effectId:'weapon',commandId:'one',expectedRevision:0,destination:{x:55,y:50,elevation:0},targetTokenId:'victim'};
 return {actor,field,weapon,sourceToken,target,context,declaration,actorKind,actorId:'cleric',userUid:'dm',atMillis:1000,random:()=>.5};
}

test('one bonus activation queues an attack with no new spell or slot and keeps the fixed weapon range origin',()=>{
 const f=fixture(),before=copy(f.actor),result=planRepeatAttackActivation(f);assert.equal(result.economy.bonusActionsRemaining,0);assert.equal(result.economy.actionsRemaining,1);assert.equal(result.economy.spellCastCount,0);assert.equal(result.economy.bonusActionSpellCast,false);assert.equal(result.economy.bonusSpellRestrictionBlocked,false);assert.equal(result.requestId,'attack-one');assert.equal(result.actor.magic.slotUsage.normal[4],1);assert.equal(result.actor.combat.spellOutcomes.length,1);assert.equal(result.actor.combat.spellOutcomes[0].damage[0].total,14);assert.deepEqual(result.actor.combat.spellOutcomes[0].repeatAction.origin,{x:55,y:50,elevation:0});assert.deepEqual(f.actor,before);assert.equal(result.actor.combat.currentHp,undefined);
});

test('an existing-spell bonus activation remains allowed after a leveled action spell without changing casting flags',()=>{
 const f=fixture(),cast=applyActionEconomyCommand(synchronizeActionEconomy({},f.context.initiative,'caster'),{type:'spell',resource:'action',spellLevel:3});f.savedEconomy=toCombatTurnDocument(cast);f.actor.combat.spellTurnState=toActorSpellTurnState(cast);const result=planRepeatAttackActivation(f);assert.equal(result.economy.actionsRemaining,0);assert.equal(result.economy.bonusActionsRemaining,0);assert.equal(result.economy.spellCastCount,1);assert.equal(result.economy.bonusSpellRestrictionBlocked,true);assert.equal(result.economy.bonusActionSpellCast,false);
});

test('unavailable actions and off-turn use fail without moving the weapon, spending slots or queueing damage',()=>{
 for(const resource of ['bonus','action']){const f=fixture({profile:{action:resource==='bonus'?'bonus-action':'action'}}),spent=applyActionEconomyCommand(synchronizeActionEconomy({},f.context.initiative,'caster'),{type:'other',resource});f.savedEconomy=toCombatTurnDocument(spent);const before=copy(f.actor);assert.throws(()=>planRepeatAttackActivation(f),/No .* remains/);assert.deepEqual(f.actor,before);}
 const f=fixture();assert.throws(()=>planRepeatAttackActivation({...f,context:{...f.context,activeActorKey:'characters:other'}}),/caster’s turn/);assert.throws(()=>planRepeatAttackActivation({...f,context:{...f.context,initiative:{...f.context.initiative,currentCombatantId:'other'}}}),/only tracked/);
});

test('an identical committed declaration returns its old receipt before changed turn, target, conditions or clock',()=>{
 const f=fixture(),first=planRepeatAttackActivation(f),replayed=planRepeatAttackActivation({...f,actor:first.actor,savedEconomy:toCombatTurnDocument(first.economy),target:{...f.target,x:90},context:{...f.context,worldTime:200,activeActorKey:'characters:other'},effects:[{type:'condition',id:'stunned'}]});assert.deepEqual(replayed,{alreadyApplied:true,requestId:'attack-one'});assert.equal(first.actor.combat.spellOutcomes.length,1);assert.throws(()=>planRepeatAttackActivation({...f,actor:first.actor,declaration:{...f.declaration,targetTokenId:'other'}}),/different declaration/);
});

test('movement without an attack spends one action and creates no damage, slot payment or random roll',()=>{
 const f=fixture(),declaration={...f.declaration};delete declaration.targetTokenId;const result=planRepeatAttackActivation({...f,declaration,target:null,random:()=>{throw Error('movement must not roll');}});assert.equal(result.request,null);assert.equal(result.requestId,'');assert.equal(result.economy.bonusActionsRemaining,0);assert.equal(result.state.point.x,55);assert.equal(result.actor.combat.spellOutcomes,undefined);assert.equal(result.actor.magic.slotUsage.normal[4],1);
});

test('incapacitating effects prevent activating spells while expired mirrored effects no longer block them',()=>{
 for(const condition of ['incapacitated','stunned','paralyzed','petrified','unconscious']){const f=fixture();f.actor.combat.conditions=[condition];assert.throws(()=>planRepeatAttackActivation(f),/prevents actions/);}
 const f=fixture();f.actor.combat.effectConditions={old:'stunned'};assert.throws(()=>planRepeatAttackActivation(f),/prevents actions/);assert(planRepeatAttackActivation({...f,inactiveEffectIds:['old']}).request);
 const actual=fixture();actual.actor.conditions=['stunned'];assert.throws(()=>planRepeatAttackActivation({...actual,inactiveEffectIds:['old']}),/prevents actions/);
});

test('existing non-concentration spell control does not require casting through rage, silence or a transformed body',()=>{
 const f=fixture();f.actor.combat.conditions=['deafened'];f.actor.combat.rage={active:true};f.sourceToken={...f.sourceToken,linkedCharacterId:undefined,linkedMonsterId:'bear',spellForm:{id:'bear-form',originalActorKind:'characters',originalActorId:'cleric'}};assert(planRepeatAttackActivation(f).request);
});

test('full pending result queues and unknown saved weapon data fail without mutating the actor',()=>{
 const f=fixture();f.actor.combat.spellOutcomes=Array.from({length:24},(_,i)=>({id:'pending-'+i,status:'pending'}));const before=copy(f.actor);assert.throws(()=>planRepeatAttackActivation(f),/Resolve the pending spell results/);assert.deepEqual(f.actor,before);const unknown=fixture();unknown.actor.combat.spellRepeatAttacks.push({version:99,id:'unknown'});assert.throws(()=>planRepeatAttackActivation(unknown),/list needs DM review/);assert.equal(unknown.actor.combat.spellRepeatAttacks.length,2);
});

test('duration, concentration and pending initial results prevent new activations without erasing their state',()=>{
 const f=fixture();assert.throws(()=>planRepeatAttackActivation({...f,context:{...f.context,worldTime:160}}),/duration-ended/);for(const status of ['pending','ended']){const other=fixture({state:{pending:status==='pending'}});other.actor.combat.spellRepeatAttacks[0].status=status;assert.throws(()=>planRepeatAttackActivation(other),/initial-cast-pending|already-ended/);}
 const concentrated=fixture({state:{concentration:{spellId:'spiritual-weapon',startedAtMillis:1}}});assert.throws(()=>planRepeatAttackActivation(concentrated),/concentration-ended/);concentrated.actor.combat.concentration={spellId:'spiritual-weapon',startedAtMillis:1};assert(planRepeatAttackActivation(concentrated).request);
});

test('public monsters and exploration share the reducer without inventing a combat ledger outside initiative',()=>{
 const f=fixture({actorKind:'monsters'}),result=planRepeatAttackActivation({...f,context:{...f.context,initiative:{combatActive:false}}});assert.equal(result.economy,null);assert.equal(result.actor.spellcasting.spellOutcomes.length,1);assert.equal(result.actor.spellcasting.spellTurnState,undefined);assert.equal(result.actor.magic.slotUsage.normal[4],1);
});

test('private casters or targets and changed map or actor links cannot enter public automation',()=>{
 for(const change of [f=>f.actor.visibility='dm',f=>f.sourceToken.visibility='dm',f=>f.target.visibility='dm',f=>f.sourceToken.linkedCharacterId='other',f=>f.context.mapId='other']){const f=fixture();change(f);const before=copy(f.actor);assert.throws(()=>planRepeatAttackActivation(f),/public|map changed/);assert.deepEqual(f.actor,before);}
});
