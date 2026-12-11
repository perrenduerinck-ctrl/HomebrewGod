import {spellEffectCacheVersion} from './fixtures/spell-effect-release-cache.mjs';
import {repeatAttackProximity,captureRepeatAttackCaster,validRepeatAttackCaster} from '../spells/spellRepeatAttackSource.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRepeatAttackState,planRepeatAttackUse} from '../spells/spellRepeatAttacks.js';
import {createRepeatAttackUseRequest,validRepeatAttackUseRequest,assertRepeatAttackUseCommand,repeatAttackUseIntent} from '../spells/spellRepeatAttackUse.js';
import {isSpellOutcomeRequest,getSpellTargetAmounts,queueSpellOutcome} from '../spells/spellOutcomes.js';
import {isInterruptibleSpellCast} from '../combat/castInterruptions.js';
const copy=structuredClone;
const context={worldTime:106,initiative:{combatActive:true,currentCombatantId:'caster'},activeActorKey:'characters:cleric'};
const sourceToken={id:'caster',linkedCharacterId:'cleric',x:50,y:50,elevation:0,sceneId:'scene',floorId:'floor'};
const target={id:'victim',linkedCharacterId:'patient',name:'Patient',x:57,y:50,elevation:0,sceneId:'scene',floorId:'floor'};
const initial=(extra={})=>createRepeatAttackState({id:'weapon',castId:'paid-cast',spellId:'spiritual-weapon',spellName:'Spiritual Weapon',slotLevel:4,sourceActorKey:'characters:cleric',sourceTokenId:'caster',mapId:'map',sceneId:'scene',floorId:'floor',profile:{version:1,action:'bonus-action',moveFeet:20,reachFeet:5,placementRequiresSight:false,moveRequiresSight:false,recast:'same-spell-replaces'},placement:{x:50,y:50,elevation:0},metrics:{width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5},stats:{castingSourceId:'cleric-class',ability:'wis',abilityModifier:4,attackBonus:8},damage:{formula:'2d8 + 4',damageType:'force'},worldTime:100,durationSeconds:60,...extra});
function fixture(extra={}){
 const state=initial(extra),declaration={effectId:state.id,commandId:'command',expectedRevision:0,destination:{x:55,y:50,elevation:0},targetTokenId:target.id},intent=repeatAttackUseIntent(declaration),plan=planRepeatAttackUse(state,{...declaration,requestId:'attack-command',target,context,intent,actorState:{concentration:state.concentration}});
 return {state,plan,intent,request:createRepeatAttackUseRequest({sourceToken,state:plan.state,commandId:'command',target,castingContext:context,createdAtMillis:1000,random:()=>.5})};
}

test('later attacks retain their paid slot level, class statistics, weapon origin and verifiable damage dice',()=>{
 const {request,plan}=fixture();assert(isSpellOutcomeRequest(request));assert(validRepeatAttackUseRequest(request));assertRepeatAttackUseCommand(request,plan.state);assert.equal(request.slotLevel,4);assert.equal(request.attack.bonus,8);assert.equal(request.damage[0].total,14);assert.equal(request.damage[0].criticalBonus,10);assert.deepEqual(request.damage[0].criticalRoll.rolls,[5,5]);assert.equal(request.repeatAction.definition.stats.castingSourceId,'cleric-class');assert.deepEqual(request.repeatAction.origin,{x:55,y:50,elevation:0});assert.equal(request.repeatAction.definition.commands,undefined);assert.equal(request.repeatAction.definition.point,undefined);assert.equal(request.concentration,false);assert.equal(isInterruptibleSpellCast(request),false);
 const amounts=getSpellTargetAmounts(request,target.id,{[target.id]:{outcome:'critical'}},{},{...target});assert.equal(amounts.damage,24);
 const actor={combat:{spellRepeatAttacks:[copy(plan.state)]},magic:{slotUsage:{normal:{4:1}}}},queued=queueSpellOutcome(actor,request);assert.equal(queued.magic.slotUsage.normal[4],1);assert.equal(queued.combat.spellOutcomes.length,1);
});

test('original casting concentration is not restarted or required to finish an already launched attack',()=>{
 const {request,plan}=fixture({spellId:'arcane-sword',spellName:'Arcane Sword',concentration:{spellId:'arcane-sword',startedAtMillis:1}});assert.equal(request.concentration,false);assert.equal(request.repeatAction.definition.concentration.startedAtMillis,1);const ended=copy(plan.state);ended.status='ended';assertRepeatAttackUseCommand(request,ended);assert.equal(getSpellTargetAmounts(request,target.id,{[target.id]:{outcome:'hit'}},{},target).damage,14);
});

test('later attack origin remains fixed after another activation and the request excludes the growing history',()=>{
 const {request,plan}=fixture(),moved=planRepeatAttackUse(plan.state,{commandId:'next',expectedRevision:1,destination:{x:60,y:50,elevation:0},target:null,requestId:'',context:{...context,worldTime:112}}).state;assertRepeatAttackUseCommand(request,moved);assert.deepEqual(request.repeatAction.origin,{x:55,y:50,elevation:0});assert.equal(request.repeatAction.command.id,'command');assert.equal(request.repeatAction.definition.commands,undefined);
});

test('forged bonuses, origins, targets, slot levels, dice and extra outcomes cannot use the later-attack capability',()=>{
 const changes=[r=>r.slotLevel=2,r=>r.attack.bonus=30,r=>r.repeatAction.origin.x=80,r=>r.repeatAction.command.requestId='other',r=>r.repeatAction.command.atWorldTime=160,r=>r.targets[0].characterId='other',r=>r.targets.push(copy(r.targets[0])),r=>r.damage[0].formula='20d8',r=>r.damage[0].total=100,r=>r.damage[0].rolls=[8,8],r=>r.damage[0].criticalBonus=100,r=>r.damage[0].criticalRoll.rolls=[8,8],r=>r.capabilities=[],r=>r.schemaVersion=3,r=>r.concentration=true,r=>r.repeatAttack={},r=>r.periodicHealing={},r=>r.healing=[{formula:'1',rolls:[],total:1}],r=>r.rules.allowedCreatureTypes=['humanoid'],r=>r.save={ability:'dex',dc:20},r=>r.units=[{id:'extra'}],r=>r.repeatAction.definition.commands=[],r=>r.repeatAction.target.formId='new-form',r=>r.repeatAction.kind='unknown'];
 for(const change of changes){const {request}=fixture();change(request);assert.equal(isSpellOutcomeRequest(request),false,change.toString());}
});

test('a saved attack cannot attach itself to another command or changed immutable spell',()=>{
 const {request,plan}=fixture();for(const change of [s=>s.commands=[],s=>s.damage.formula='3d8 + 4',s=>s.stats.castingSourceId='bard',s=>s.slotLevel=6,s=>s.revision=0,s=>s.commands[0].intent='other']){const changed=copy(plan.state);change(changed);assert.throws(()=>assertRepeatAttackUseCommand(request,changed),/recorded active spell action/);}
});

test('declarations have stable exact input identity for reconnects, with bounded and validated values',()=>{
 const {intent}=fixture(),input={effectId:'weapon',commandId:'command',expectedRevision:0,destination:{x:55,y:50,elevation:0},targetTokenId:'victim'};assert.equal(repeatAttackUseIntent(input),intent);assert.notEqual(repeatAttackUseIntent({...input,targetTokenId:'other'}),intent);assert.notEqual(repeatAttackUseIntent({...input,expectedRevision:1}),intent);for(const extra of [{commandId:'x'.repeat(174)},{destination:{x:101,y:50,elevation:0}},{destination:{x:55,y:50,elevation:NaN}},{reviewedElevation:'yes'},{expectedRevision:-1},{targetTokenId:'bad/id'},{reviewNote:'x'.repeat(501)}])assert.throws(()=>repeatAttackUseIntent({...input,...extra}),/declaration/);
});

test('only a committed attack command with matching current target facts can create a request',()=>{
 const {plan}=fixture();assert.throws(()=>createRepeatAttackUseRequest({sourceToken,state:initial(),commandId:'command',target,castingContext:context}),/matching spell action/);for(const extra of [{target:{...target,x:58}},{target:{...target,linkedCharacterId:'other'}},{target:{...target,spellForm:{id:'new-body'}}},{target:{...target,visibility:'dm'}},{castingContext:{worldTime:112}}])assert.throws(()=>createRepeatAttackUseRequest({sourceToken,state:plan.state,commandId:'command',target,castingContext:context,...extra}),/changed|public attack target|matching spell action/);
});

test('the complete repeat-attack module cohort is available together to reloaded browsers',async()=>{
 const {readFile}=await import('node:fs/promises'),html=await readFile(new URL('../index.html',import.meta.url),'utf8'),imports=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
 for(const path of ['spells/spellRepeatAttacks.js','spells/spellRepeatAttackCapture.js','spells/spellRepeatAttackResults.js','spells/spellRepeatAttackUse.js','spells/spellRepeatAttackActivation.js','spells/spellRepeatAttackPersistence.js','spells/spellOutcomes.js','spells/spellOutcomeProtocol.js','spells/spellOutcomePersistence.js','effects/combatRules.js'])assert.equal(imports['./'+path],'./'+path+'?v='+spellEffectCacheVersion(path,(path==='spells/spellOutcomePersistence.js'?'maximum-hp-core-20261209':['spells/spellOutcomes.js','spells/spellOutcomeProtocol.js'].includes(path)?'random-movement-20261209':'repeat-attacks-20261209')));
});

test('weapon proximity uses captured footprints, exact five-foot bounds and explicit unknown vertical extent',()=>{
 const {request}=fixture();assert.equal(repeatAttackProximity(request),true);const original=copy(request);request.repeatAction.target.x=62.5;assert.equal(repeatAttackProximity(request),true);request.repeatAction.target.x=62.5001;assert.equal(repeatAttackProximity(request),false);request.repeatAction.target.x=57;request.repeatAction.target.elevation=10;assert.equal(repeatAttackProximity(request),null);assert.equal(repeatAttackProximity(request,true),true);assert.equal(repeatAttackProximity(request,false),false);request.repeatAction.target.x=70;request.repeatAction.target.elevation=0;request.repeatAction.target.sizeCategory='gargantuan';assert.equal(repeatAttackProximity(request),true);assert.deepEqual(original.repeatAction.origin,request.repeatAction.origin);
});
test('caster proximity keeps the saved caster position and cannot bridge another scene or floor',()=>{
 const {request}=fixture();request.repeatAction.rules.proximity='caster';request.repeatAction.caster.x=20;assert.equal(repeatAttackProximity(request),false);request.repeatAction.caster.x=55;assert.equal(repeatAttackProximity(request),true);request.repeatAction.caster.floorId='other';assert.equal(repeatAttackProximity(request),false);assert.equal(validRepeatAttackUseRequest({...request,repeatAction:{...request.repeatAction,rules:{version:99,proximity:'caster'}}}),false);
});
test('captured caster bodies retain real pose and reject private, missing or mismatched transformation identities',()=>{
 const token={...copy(sourceToken),linkedCharacterId:null,linkedMonsterId:'bear',spellForm:{id:'bear',originalActorKind:'characters',originalActorId:'cleric'},x:20,sceneId:'other-scene',floorId:'other-floor'},before=copy(token),snapshot=captureRepeatAttackCaster(token);assert(validRepeatAttackCaster(snapshot));assert.equal(snapshot.actorKey,'characters:cleric');assert.equal(snapshot.bodyKey,'monsters:bear');assert.equal(snapshot.x,20);assert.deepEqual(token,before);for(const extra of [{visibility:'dm'},{linkedMonsterId:'another-body'},{x:NaN},{spellForm:{id:'bear',originalActorKind:'characters',originalActorId:'unrelated/actor'}}])assert.throws(()=>captureRepeatAttackCaster({...token,...extra}),/public caster/);
});
