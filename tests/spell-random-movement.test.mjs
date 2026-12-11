import {spellEffectCacheVersion} from './fixtures/spell-effect-release-cache.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {validForcedMovementProfile,proposeSpellForcedMovement} from '../spells/spellForcedMovement.js';
import {randomMovementSpeedFacts,reviewRandomSpellMovement,assertRandomMovementReview,resolveRandomSpellMovement,rollRandomMovementDirection,assertRandomMovementPayment,nextRandomMovementRevision} from '../spells/spellRandomMovement.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {validateSpellBehavior} from '../spells/spellBehaviorPresets.js';

const clone=value=>structuredClone(value);
const profile={version:2,direction:'random-cardinal',when:'failed-save',distanceFeet:5,minimumSpeedFeet:5,blocked:'stay',opportunityAttacks:false};
const origin={x:40,y:50,elevation:0,sizeCategory:'medium'},target={id:'target',x:50,y:50,elevation:0,sizeCategory:'medium',movementSpeed:30,linkedCharacterId:'victim',currentHp:40,maxHp:40,movementRemaining:0};
const scale={feetPerPercentX:1,feetPerPercentY:2},context={mapId:'map',sceneId:'',floorId:''};
const args={profile,origin,target,scale,context};
const near=(actual,expected)=>assert(Math.abs(actual-expected)<.000001,`${actual} != ${expected}`);
const wall={id:'wall',revision:1,mapId:'map',blocksMovement:true,type:'prop',transform:{x:54,y:50,width:1,height:10,rotation:0}};
const spell=()=>({...clone(getDefaultSpellById('infestation')),behavior:{version:1,presets:['save-damage'],params:{maxTargets:1,forcedMovement:clone(profile)}}});

test('all four cardinal routes preserve feet, elevation and original inputs on rectangular maps',()=>{
 const before=clone(args),review=reviewRandomSpellMovement(args);
 const expected=[[50,47.5],[50,52.5],[55,50],[45,50]];
 for(const [index,plan] of review.plans.entries()){near(plan.to.x,expected[index][0]);near(plan.to.y,expected[index][1]);assert.equal(plan.directionRoll,index+1);assert.equal(plan.distanceFeet,5);assert.equal(plan.to.elevation,0);assert.equal(plan.opportunityAttacks,false);}
 assert.deepEqual(args,before);
 assert.deepEqual(reviewRandomSpellMovement({...args,origin:target}).plans.map(row=>row.to),review.plans.map(row=>row.to));
});

test('blocked random routes never shorten, choose another direction or cross a closed/rotated barrier',()=>{
 for(const object of [wall,{...wall,transform:{...wall.transform,rotation:45}}]){
  const plan=reviewRandomSpellMovement({...args,objects:[object]}).plans[2];assert.equal(plan.status,'blocked');assert.equal(plan.distanceFeet,0);assert.deepEqual(plan.to,plan.from);assert.match(plan.reason,/stays in place/);
 }
 const boundary=reviewRandomSpellMovement({...args,target:{...target,x:97}}).plans[2];assert.equal(boundary.status,'blocked');assert.equal(boundary.to.x,97);
 for(const object of [{...wall,type:'door',stateId:'open'},{...wall,type:'furniture',stateId:'destroyed'},{...wall,floorId:'other'}])assert.equal(reviewRandomSpellMovement({...args,objects:[object]}).plans[2].distanceFeet,5);
});

test('usable speed comes from current body/effects, never remaining movement or an invented default',()=>{
 assert.equal(randomMovementSpeedFacts({token:target}).speed,30);
 for(const condition of ['grappled','restrained','paralyzed','petrified','stunned','unconscious']){
  const facts=randomMovementSpeedFacts({token:target,logicalActor:{combat:{conditions:[condition]}},effects:[{modifiers:[{kind:'speed',mode:'bonus',value:10}]}]});assert.equal(facts.speed,0);assert.equal(facts.restricted,true);
 }
 assert.equal(randomMovementSpeedFacts({token:{...target,movementSpeed:10},effects:[{modifiers:[{kind:'speed',mode:'penalty',value:10}]}]}).speed,0);
 assert.equal(randomMovementSpeedFacts({token:target,actor:{combat:{conditions:['prone','incapacitated']}}}).speed,30);
 assert.throws(()=>randomMovementSpeedFacts({}),/unknown base walking speed/);
 assert.equal(randomMovementSpeedFacts({baseSpeedChoice:'25'}).speed,25);
 assert.equal(randomMovementSpeedFacts({token:target,baseSpeedChoice:999}).speed,30);
 assert.equal(randomMovementSpeedFacts({token:{movementSpeed:'30 ft.'}}).speed,30);
 assert.equal(randomMovementSpeedFacts({actor:{combat:{effectConditions:{old:'restrained'}}},token:target,inactiveEffectIds:['old']}).speed,30);
});

test('one d4 selects only its reviewed route, including blocked, low-speed and zero-HP outcomes',()=>{
 const review=reviewRandomSpellMovement({...args,objects:[wall]});
 for(let index=0;index<4;index++)assert.equal(rollRandomMovementDirection(()=>index/4),index+1);
 for(const value of [-.1,1,NaN,Infinity,'0'])assert.throws(()=>rollRandomMovementDirection(()=>value));
 const blocked=resolveRandomSpellMovement(review,profile,3);assert.equal(blocked.status,'blocked');assert.deepEqual(blocked.roll,{die:4,total:3});assert.equal(blocked.direction,'east');assert.deepEqual(blocked.to,blocked.from);
 assert.equal(resolveRandomSpellMovement(review,profile,1).status,'moved');
 for(const currentHp of [0,-1])assert.equal(resolveRandomSpellMovement(review,profile,1,{currentHp}).status,'ineligible');
 const slow=reviewRandomSpellMovement({...args,target:{...target,movementSpeed:4}});assert.equal(resolveRandomSpellMovement(slow,profile,1).status,'ineligible');
 assert.doesNotThrow(()=>assertRandomMovementReview(review,clone(review)));const changed=clone(review);changed.plans[0].to.y++;assert.throws(()=>assertRandomMovementReview(changed,review),/routes/);
});

test('new direction semantics reject ambiguous profiles, incompatible recipes and protocol downgrades',()=>{
 assert.equal(validForcedMovementProfile(profile),true);
 for(const patch of [{version:1},{distanceFeet:0},{minimumSpeedFeet:0},{opportunityAttacks:true},{blocked:'shorten'},{optional:true}])assert.equal(validForcedMovementProfile({...profile,...patch}),false);
 assert.throws(()=>proposeSpellForcedMovement(args),/one d4/);
 assert.deepEqual(validateSpellBehavior(spell()),[]);
 for(const patch of [{maxTargets:2},{healingPool:{version:1}},{riders:[]}])assert(validateSpellBehavior({...spell(),behavior:{...spell().behavior,params:{...spell().behavior.params,...patch}}}).length);
 const request=make();assert.equal(isSpellOutcomeRequest(request),true);assert.deepEqual(request.capabilities,['random-movement-v1']);
 for(const mutate of [r=>r.schemaVersion=1,r=>r.capabilities=[],r=>r.targets.push(clone(r.targets[0])),r=>r.damage.push(clone(r.damage[0])),r=>r.forcedMovement.profile.opportunityAttacks=true]){const bad=clone(request);mutate(bad);assert.equal(isSpellOutcomeRequest(bad),false);}
 assert.doesNotThrow(()=>assertRandomMovementPayment(request,'infestation',profile,{level:0}));
 assert.throws(()=>assertRandomMovementPayment(request,'infestation',profile,{level:1}),/selected resource changed/);
 assert.throws(()=>assertRandomMovementPayment(request,'infestation',profile,{level:0,visibility:'dm'}),/rules/);
 assert.equal(nextRandomMovementRevision({}),1);for(const value of [-1,'1',Infinity,Number.MAX_SAFE_INTEGER])assert.throws(()=>nextRandomMovementRevision({spellRandomMovementRevision:value}));
});

function make(extra={}){return createSpellOutcomeRequest({id:'random-cast',spell:spell(),slot:{level:0,spellSaveDc:15},casterToken:{...origin,id:'caster',linkedCharacterId:'source'},target:{affectedTokens:[{id:'target'}]},tokens:[target],mapId:'map',castingContext:{worldTime:100},areaMetrics:{width:1000,height:2000,pixelsPerSquare:50,feetPerSquare:5,tokenPixels:50},characterLevel:17,random:()=>0,...extra});}
function fixture({retry=false,hp=40,tokenPatch={},actorPatch={}}={}){
 const token={...clone(target),...clone(tokenPatch),currentHp:hp},request=make({tokens:[token]}),victim={roomCode:'TEST',ownerUid:'other',revision:1,combat:{currentHp:hp,maxHp:40},...clone(actorPatch)};
 const store=new Map(Object.entries(clone({'rooms/TEST':{dmUid:'dm',worldTime:100,currentMap:{id:'map'}},'rooms/TEST/characters/source':{roomCode:'TEST',ownerUid:'player',revision:1,combat:{currentHp:40,maxHp:40,spellOutcomes:[request]}},'rooms/TEST/characters/victim':victim,'rooms/TEST/tokens/caster':{...origin,id:'caster',linkedCharacterId:'source'},'rooms/TEST/tokens/target':token})));
 const deps={db:{},doc:(_db,...path)=>path.join('/'),serverTimestamp:()=>0,roomCode:'TEST',userUid:'dm',sourceKind:'characters',sourceActorId:'source',requestId:request.id,runTransaction:async(_db,operation)=>{const run=async commit=>{let writing=false;const writes=[];const result=await operation({get:async ref=>{assert.equal(writing,false,'all reads precede writes');return {exists:()=>store.has(ref),data:()=>clone(store.get(ref))};},update:(ref,value)=>{writing=true;writes.push(()=>store.set(ref,{...store.get(ref),...clone(value)}));},set:(ref,value)=>{writing=true;writes.push(()=>store.set(ref,clone(value)));},delete:ref=>{writing=true;writes.push(()=>store.delete(ref));}});if(commit)writes.forEach(fn=>fn());return result;};if(retry)await run(false);return run(true);}};
 const review=()=>reviewRandomSpellMovement({profile,origin:request.forcedMovement.origin,target:token,actor:victim,scale:request.forcedMovement.scale,context});
 const choice=()=>({outcome:'failed-save',forcedMoveAction:'move',forcedMoveConfirmed:true,forcedMoveSnapshot:{from:{x:token.x,y:token.y,elevation:token.elevation},formId:'',linkKey:'characters:victim',objectRefs:[],randomReview:review()}});
 return {store,deps,choice,request,token};
}

test('DM result commits damage, direction and position once across transaction retries and replay',async()=>{
 const f=fixture({retry:true});let draws=0;
 const result=await applySpellOutcome({...f.deps,decisions:{target:f.choice()},random:()=>{draws++;return .5;}});
 assert.equal(draws,1);assert.equal(result.results[0].damage,4);assert.equal(result.results[0].forcedMovement.direction,'east');assert.equal(result.results[0].forcedMovement.status,'moved');
 assert.equal(f.store.get('rooms/TEST/characters/victim').combat.currentHp,36);assert.equal(f.store.get('rooms/TEST/tokens/target').x,55);assert.equal(f.store.get('rooms/TEST/tokens/target').movementRemaining,0);assert.equal(f.store.get('rooms/TEST').spellRandomMovementRevision,1);
 const again=await applySpellOutcome({...f.deps,random:()=>{throw Error('must not reroll');}});assert.equal(again.alreadyApplied,true);assert.deepEqual(again.results,result.results);
});

test('damage still applies to an immobilized, poison-immune or freshly incapacitated target without moving it',async()=>{
 for(const options of [{hp:3},{tokenPatch:{movementSpeed:0}},{actorPatch:{combat:{currentHp:40,maxHp:40,conditions:['restrained']}}}]){
  const f=fixture(options),result=await applySpellOutcome({...f.deps,decisions:{target:f.choice()},random:()=>0});assert.equal(result.results[0].forcedMovement.status,'ineligible');assert.equal(f.store.get('rooms/TEST/tokens/target').y,50);assert.equal(f.store.get('rooms/TEST/characters/victim').combat.currentHp,Math.max(0,(options.hp||40)-4));
 }
 const immune=fixture({actorPatch:{damageImmunities:['poison']}}),result=await applySpellOutcome({...immune.deps,decisions:{target:immune.choice()},random:()=>0});assert.equal(result.results[0].damage,0);assert.equal(result.results[0].forcedMovement.status,'moved');
});

test('stale previews, changed privacy and malformed room authority fail without applying partial damage',async()=>{
 for(const mutate of [f=>f.store.get('rooms/TEST/tokens/target').x++,f=>f.store.get('rooms/TEST/tokens/target').movementSpeed=4,f=>f.store.get('rooms/TEST/tokens/target').visibility='dm',f=>f.store.get('rooms/TEST').spellRandomMovementRevision=-1]){
  const f=fixture(),choice=f.choice();mutate(f);const before=clone([...f.store]);await assert.rejects(applySpellOutcome({...f.deps,decisions:{target:choice},random:()=>0}));assert.deepEqual([...f.store],before);
 }
});

test('successful saves, explicit skips, manual resolution and dismissal avoid random movement',async()=>{
 for(const outcome of ['saved','skip']){const f=fixture(),r=await applySpellOutcome({...f.deps,decisions:{target:{outcome}},random:()=>{throw Error('unexpected d4');}});assert.equal(r.results[0].damage,0);assert.equal(f.store.get('rooms/TEST').spellRandomMovementRevision,undefined);}
 const f=fixture(),r=await applySpellOutcome({...f.deps,decisions:{target:{outcome:'failed-save',forcedMoveAction:'manual',forcedMoveReason:'Climbing target: the DM resolved the actual rolled direction and support.'}},random:()=>{throw Error('manual');}});assert.equal(r.results[0].forcedMovement.status,'manual');assert.equal(r.results[0].damage,4);
 const dismissed=fixture();assert.equal((await applySpellOutcome({...dismissed.deps,dismiss:true,random:()=>{throw Error('dismissed');}})).dismissed,true);
});

test('canonical and renamed copies retain random movement while old manual copies remain guided',async()=>{
 const {createIndependentSpellCopy}=await import('../spells/spellCreator.js'),{getSpellBehavior}=await import('../spells/spellBehaviorPresets.js'),{isInterruptibleSpellCast,castInterruptionSignature}=await import('../combat/castInterruptions.js');
 const canonical=getDefaultSpellById('infestation');assert.equal(getSpellBehavior(canonical).supported,true);
 const independent=createIndependentSpellCopy(canonical);independent.id='parasitic-swarm';independent.name='Parasitic Swarm';assert.deepEqual(validateSpellBehavior(independent),[]);
 const request=make({spell:independent});assert(isSpellOutcomeRequest(request));assert(isInterruptibleSpellCast(request));assert.equal(request.damage[0].formula,'4d6');assert.deepEqual(request.forcedMovement.profile,profile);
 const changed=clone(request);changed.forcedMovement.profile.distanceFeet=10;changed.forcedMovement.profile.minimumSpeedFeet=10;assert.notEqual(castInterruptionSignature(request),castInterruptionSignature(changed));
 const old={...clone(canonical),id:'old-infestation-copy',behavior:{version:1,presets:['manual'],params:{}}};assert.equal(getSpellBehavior(old).supported,false);assert.equal(make({spell:old}),null);
});

test('monster daily and at-will casts retain their actual usage without spending slots for movement',async()=>{
 const {applyConfirmedMonsterSpellCast}=await import('../combat/monsterSpellcasting.js');
 for(const usage of ['daily','atWill']){
  const reference={id:'infestation-reference',sourceId:'infestation'},actor={id:'mage',spellcasting:{enabled:true,ability:'int',spells:[{...reference,source:'library',name:'Infestation',level:0,usage,uses:2}]}},request=make({spell:getDefaultSpellById('infestation'),casterToken:{...origin,id:'caster',linkedMonsterId:'mage'}}),selection={kind:'special',level:0,sourceId:reference.id,outcomeRequest:request},paid=applyConfirmedMonsterSpellCast(actor,reference,getDefaultSpellById('infestation'),selection);
  assert.equal(paid.spellcasting.spells[0].usesUsed||0,usage==='daily'?1:0);assert.equal(paid.spellcasting.spellOutcomes[0].damage[0].formula,'4d6');
  const bad=clone(request);bad.forcedMovement.profile.blocked='shorten';assert.throws(()=>applyConfirmedMonsterSpellCast(actor,reference,getDefaultSpellById('infestation'),{...selection,outcomeRequest:bad}),/random-movement spell rules/);
 }
});

test('known death prevents movement even if an inconsistent HP mirror is positive',async()=>{
 const f=fixture({actorPatch:{dead:true}}),result=await applySpellOutcome({...f.deps,decisions:{target:f.choice()},random:()=>.5});assert.equal(result.results[0].forcedMovement.status,'ineligible');assert.equal(f.store.get('rooms/TEST/tokens/target').x,50);
});

test('damage ends a real Hypnotic Pattern before movement, while the reviewed geometry remains fixed',async()=>{
 const f=fixture(),source=f.store.get('rooms/TEST/characters/source'),hypno=createSpellOutcomeRequest({id:'hypno-cast',spell:getDefaultSpellById('hypnotic-pattern'),slot:{level:3,spellSaveDc:15},casterToken:{id:'caster',linkedCharacterId:'source'},target:{affectedTokens:[{id:'target'}]},tokens:[target],castingContext:{worldTime:100},random:()=>0});
 hypno.concentrationStartedAtMillis=1;source.combat.concentration={spellId:'hypnotic-pattern',startedAtMillis:1};source.combat.spellOutcomes.push(hypno);
 await applySpellOutcome({...f.deps,requestId:hypno.id,decisions:{target:{outcome:'failed-save'}}});
 const actor=f.store.get('rooms/TEST/characters/victim'),token=f.store.get('rooms/TEST/tokens/target'),effects=[...f.store].filter(([path])=>path.includes('/effects/')).map(([,value])=>value),request=f.request;
 assert(effects.length>=2);const review=reviewRandomSpellMovement({profile,origin:request.forcedMovement.origin,target:token,actor,effects,scale:request.forcedMovement.scale,context});assert.equal(review.speed.speed,0);
 const choice=f.choice();choice.forcedMoveSnapshot.randomReview=review;
 const result=await applySpellOutcome({...f.deps,decisions:{target:choice},random:()=>.5});assert.equal(result.results[0].forcedMovement.status,'moved');assert.equal(result.results[0].forcedMovement.speedBeforeDamage,0);assert.equal(result.results[0].forcedMovement.speedAfterDamage,30);assert.equal(f.store.get('rooms/TEST/tokens/target').x,55);assert.equal([...f.store].filter(([path])=>path.includes('/effects/')).length,0);
});

test('temporary HP absorbs damage before checking whether the creature can still move',async()=>{
 const f=fixture({hp:3,actorPatch:{combat:{currentHp:3,maxHp:40,temporaryHp:10}}}),result=await applySpellOutcome({...f.deps,decisions:{target:f.choice()},random:()=>.5});assert.equal(result.results[0].forcedMovement.status,'moved');assert.equal(f.store.get('rooms/TEST/characters/victim').combat.currentHp,3);assert.equal(f.store.get('rooms/TEST/characters/victim').combat.temporaryHp,6);
});

test('random-movement modules and the later app entry retain their checked cache versions and legacy aliases',async()=>{
 const {readFile}=await import('node:fs/promises'),html=await readFile(new URL('../index.html',import.meta.url),'utf8'),imports=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
 const paths=['app.js','combat/characterCombatCommands.js','combat/monsterSpellcasting.js','data/spellExecutionRecipes.js','monsters/spellcastingEditor.js','spells/spellBehaviorPresets.js','spells/spellCastingRules.js','spells/spellCreator.js','spells/spellForcedMovement.js','spells/spellForcedMovementPanel.js','spells/spellOutcomePanel.js','spells/spellOutcomePersistence.js','spells/spellOutcomeProtocol.js','spells/spellOutcomes.js','spells/spellPresetInventory.js','spells/spellRandomMovement.js','spells/spellRandomMovementPersistence.js'];
 for(const path of paths){const key='./'+path;assert.equal(imports[key],key+'?v='+spellEffectCacheVersion(path,(["app.js","tokens/index.js","characterSheet/gameplayState.js","spells/periodicHealingPersistence.js","spells/spellEntities.js","spells/spellOutcomePanel.js","spells/spellOutcomePersistence.js","spells/spellTargetHealing.js"].includes(path)?'maximum-hp-core-20261209':'random-movement-20261209')));for(const value of Object.values(imports).filter(value=>value.split('?')[0]===key))assert.equal(value,imports[key]);}
 assert.equal(html.match(/src="(\.\/app\.js\?v=[^"]+)"/)[1],imports['./app.js']);
});

test('monster damage, rest and hydration preserve manual conditions and unfamiliar saved condition records',async()=>{
 const {normalizeMonsterSpellcasting}=await import('../monsters/spellcastingEditor.js'),{applyMonsterConcentrationEvent,restoreMonsterSpellResources}=await import('../combat/monsterSpellcasting.js'),{getSpellcasterBlockReason}=await import('../spells/spellCastingRules.js');
 const conditions=['paralyzed',{id:'custom-table-condition',name:'Custom table condition',note:'Keep this saved ruling.'}],actor={spellcasting:{conditions:clone(conditions),spells:[]}};
 assert.deepEqual(normalizeMonsterSpellcasting(actor.spellcasting).conditions,conditions);
 for(const next of [applyMonsterConcentrationEvent(actor,{type:'damage',amount:4,currentHp:20}),restoreMonsterSpellResources(actor,'long')]){assert.deepEqual(next.spellcasting.conditions,conditions);assert.match(getSpellcasterBlockReason(next,{actorKind:'monster'}),/condition|incapacitated/i);}
 assert.deepEqual(actor.spellcasting.conditions,conditions);
});
