import {captureDefenseReview} from '../spells/spellDefenseResolution.js';
import {createFallingEvent} from '../combat/fallingEvents.js';
import {reviewMobilityTarget} from '../spells/spellMobilityRequest.js';
import {reviewCharmTarget} from '../spells/spellCharm.js';
import {reviewHitPointPool} from '../spells/spellHitPointPoolResolution.js';
import {createTemplateGeometry} from '../battleMap/templateGeometry.js';
import {previewSpellTargetRecovery} from '../spells/spellRecoveryResolution.js';
import {temporaryHpPoolFacts} from '../spells/spellTemporaryHp.js';
import test from 'node:test';import assert from 'node:assert/strict';
import {DEFAULT_SPELLS,getDefaultSpellById as spell} from '../data/defaultSpells.js';
import {rollSpellDice,createSpellOutcomeRequest,getSpellOutcomeSupport,getSpellTargetAmounts,queueSpellOutcome} from '../spells/spellOutcomes.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {applyMonsterConcentrationEvent,resolveMonsterSpellcastingStats} from '../combat/monsterSpellcasting.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';import {getEffectExpirationReason} from '../effects/effectDuration.js';
import {createEffectRuntime} from '../effects/effectRuntime.js';import {defaultEffectRegistry} from '../effects/effectRegistry.js';
import {getSpellcasterBlockReason} from '../spells/spellCastingRules.js';
const clone=v=>structuredClone(v);
const makeRequest=(id='fireball',extra={})=>createSpellOutcomeRequest({id:'cast-1',spell:spell(id),slot:{level:Math.max(1,spell(id).level),spellcastingModifier:4,spellSaveDc:15,spellAttackBonus:7},target:{affectedTokens:[{id:'target'}],repeatAttackPoint:{x:50,y:50,elevation:0},linkedPrimaryTargetId:'target',outlineColor:'blue',geometry:getSpellOutcomeSupport(spell(id)).outline?createTemplateGeometry({shape:'cube',anchor:{x:400,y:400},sizeFeet:20,heightFeet:20,elevationFeet:0,pixelsPerSquare:50,feetPerSquare:5}):getSpellOutcomeSupport(spell(id)).hitPointPool?createTemplateGeometry({shape:spell(id).targeting.area.shape,anchor:{x:400,y:500},pointer:{x:500,y:500},sizeFeet:spell(id).targeting.area.radius||spell(id).targeting.area.length,pixelsPerSquare:50,feetPerSquare:5}):id==='thunderwave'?createTemplateGeometry({shape:'cube',anchor:{x:400,y:500},pointer:{x:500,y:500},sizeFeet:15,directionalCube:true,pixelsPerSquare:50,feetPerSquare:5}):{shape:'sphere',anchor:{x:500,y:500},sizePixels:600}},areaMetrics:{width:1000,height:1000,tokenPixels:50,pixelsPerSquare:50,feetPerSquare:5},casterToken:{id:'caster',linkedCharacterId:'source',x:40,y:50,elevation:0},tokens:[{id:'target',name:'Target',linkedCharacterId:'victim',x:50,y:50,elevation:0}],characterLevel:5,castingContext:{worldTime:100},random:()=>.5,...extra});
function fixture(request=makeRequest(),{retry=false,targetOverrides={},victimOverrides={}}={}){
 const caster={creatureType:'humanoid',roomCode:'OUTCOME',ownerUid:'player',revision:1,combat:{currentHp:40,maxHp:40,concentration:request.concentration?{spellId:request.spellId,startedAtMillis:1}:null,spellOutcomes:[{...request,concentrationStartedAtMillis:request.concentration?1:0}]}};
 const store=new Map(Object.entries({
  'rooms/OUTCOME':{dmUid:'dm'},
  'rooms/OUTCOME/characters/source':caster,
  'rooms/OUTCOME/characters/victim':{equipment:{items:[]},creatureType:'humanoid',abilities:{scores:{int:10}},roomCode:'OUTCOME',ownerUid:'player',revision:1,combat:{currentHp:40,maxHp:40,temporaryHp:5,concentration:{spellId:'bless',spellName:'Bless',startedAtMillis:2}},...victimOverrides},
  'rooms/OUTCOME/tokens/caster':{linkedCharacterId:'source'},
  'rooms/OUTCOME/tokens/target':{name:'Target',linkedCharacterId:'victim',currentHp:40,maxHp:40,...targetOverrides}
 }));
 const deps={db:{},doc:(_, ...parts)=>parts.join('/'),serverTimestamp:()=>0,roomCode:'OUTCOME',userUid:'dm',sourceKind:'characters',sourceActorId:'source',requestId:request.id,decisions:{target:{outcome:request.attack?'hit':request.save?'failed-save':'automatic',...(request.targetFacts?.requiresHearing?{targetFacts:{hearing:{value:true,reason:'The fixture DM confirmed this target can hear the caster.'}}}:{})}},context:{worldTime:100},runTransaction:async(_,fn)=>{
  const run=async commit=>{let writing=false;const writes=[];const transaction={get:async ref=>{assert.equal(writing,false,'all reads must precede every write');return {exists:()=>store.has(ref),data:()=>clone(store.get(ref))};},update:(ref,data)=>{writing=true;writes.push(()=>store.set(ref,{...store.get(ref),...clone(data)}));},set:(ref,data)=>{writing=true;writes.push(()=>store.set(ref,clone(data)));},delete:ref=>{writing=true;writes.push(()=>store.delete(ref));}};const result=await fn(transaction);if(commit)writes.forEach(fn=>fn());return result;};if(retry)await run(false);return await run(true);
 }};
 return {deps,store,apply:overrides=>applySpellOutcome({...deps,...overrides}),caster:()=>store.get('rooms/OUTCOME/characters/source'),victim:()=>store.get('rooms/OUTCOME/characters/victim'),token:()=>store.get('rooms/OUTCOME/tokens/target'),effects:()=>[...store].filter(([k])=>k.includes('/effects/')).map(([,v])=>v)};
}

test('spell dice accept bounded formulas, preserve rolls, and reject unsupported expressions',()=>{
 assert.deepEqual(rollSpellDice('2d8 + 4',()=>.5),{formula:'2d8 + 4',total:14,rolls:[5,5]});assert.equal(rollSpellDice('1d8 - 3',()=>0).total,0);
 for(const f of ['1d8 + MOD','2d6 + 2d6 fire','101d6','1d1001','-10 + nope'])assert.throws(()=>rollSpellDice(f));
});

test('all supported built-in spells build valid persisted outcomes across slot levels and cantrip tiers',()=>{
 const supported=DEFAULT_SPELLS.filter(s=>getSpellOutcomeSupport(s).supported&&!getSpellOutcomeSupport(s).interruption&&!getSpellOutcomeSupport(s).reactionDefense&&!getSpellOutcomeSupport(s).area&&!getSpellOutcomeSupport(s).entity);assert.equal(supported.length,87);assert(supported.some(spell=>spell.id==='faerie-fire'),'the outline spell participates in every slot/tier validation');assert(supported.some(spell=>spell.id==='feather-fall'),'the falling reaction participates in every slot/tier validation');assert(supported.some(spell=>spell.id==='expeditious-retreat'),'the bonus-Dash spell participates in every slot/tier validation');assert(supported.some(spell=>spell.id==='jump'),'the movement spell participates in every slot/tier validation');assert(supported.some(spell=>spell.id==='armor-of-agathys'),'the retaliation spell participates in every slot/tier validation');
 for(const s of supported)for(const level of (s.level===0?[0]:[s.level,9]))for(const characterLevel of [1,5,11,17]){
  const r=makeRequest(s.id,{slot:{level,spellcastingAbility:s.id==='spiritual-weapon'?'wis':'int',spellcastingModifier:-1,spellSaveDc:12,spellAttackBonus:4},characterLevel,...(getSpellOutcomeSupport(s).selfOnly?{casterToken:{id:'target',linkedCharacterId:'victim',x:50,y:50}}:{})});assert.ok(r,s.id);const actor={equipment:{items:[]},creatureType:r.charm?.profile.creatureType||'humanoid',conditionImmunities:[],magicalSleepImmune:false,abilities:{scores:{int:r.charm?.profile.maximumIntelligence??10}},combat:{currentHp:20,maxHp:20}},token={id:'target',linkedCharacterId:'victim',x:50,y:50,...(r.safeFall?{elevation:0}:{})},context={worldTime:100};const fallingRoom=r.safeFall?{worldTime:100,fallingEvents:[createFallingEvent({id:'catalog-fall',token,room:{worldTime:100},groundElevation:null,byUid:'dm',note:'The DM recorded this actual falling catalog-matrix recipient.'})]}:null;if(r.safeFall)r.safeFall.payment={atWorldTime:100,falls:[{eventId:'catalog-fall',tokenId:'target',targetActorKey:'characters:victim'}]};const decisions={target:{outcome:r.attack?'hit':r.save?'failed-save':'automatic',...(r.optionalBonus?{optionalBonusWilling:true,optionalBonusTouch:true}:{}),...(r.targetFacts?.requiresDamagingTarget?{targetFacts:{damagedCaster:{value:true,reason:'The fixture DM confirmed this visible target just damaged the caster within the spell range.'}}}:{}),...(r.targetFacts?.requiresHearing?{targetFacts:{hearing:{value:true,reason:'The fixture DM confirmed this target can hear the caster.'}}}:{}),...(r.maximumHpDamage?{diseaseImmunity:'susceptible'}:{}),...(r.healingPool?{healingAllocation:10}:{}),...(r.targetTypeEffects?{acknowledgeTargetTypeSave:true}:{}),...(r.recovery?{recoveryExpected:previewSpellTargetRecovery(r,'target',actor,token,context).expected}:{})},...(r.damagePool?{$spell:{damageType:r.damagePool.choices[0]}}:r.damageChoices?{$spell:Object.fromEntries(r.damageChoices.components.map(row=>['damageChoice'+row.index,row.types[0]]))}:{})};let hitPointPoolPlan;if(r.hitPointPool){decisions.target.poolCanSee='true';const reviewed=reviewHitPointPool(r,[{token,actor,effectContext:{context}}],decisions,{requireConfirmation:false});hitPointPoolPlan=reviewed.plan;decisions.target.outcome=reviewed.plan.allocations[0].status==='affected'?'automatic':'skip';}const defenseReview=r.defense?captureDefenseReview(r,{sourceToken:{id:'caster',linkedCharacterId:'source'},targetActor:actor,targetToken:token,room:{worldTime:100},choice:{defenseReviewed:true,defenseNote:'Original willing touch recipient, actual unarmored formula and shield reviewed.',defenseFacts:r.defense.profile.kind==='creature-ward'?{willing:true,touching:true}:{willing:true,touching:true,wearingArmor:false,normalBaseAc:12,dexterityModifier:2,shieldBonus:0}}}):null;const charmReview=r.charm?{...reviewCharmTarget(r.charm.profile,{actor,token,sourceToken:{id:'caster',linkedCharacterId:'source'},choices:{casterSight:{value:true,reason:'Actual caster sight confirmed.'},...(r.charm.profile.requiresTargetSight?{targetSight:{value:true,reason:'Actual target sight confirmed.'}}:{}),...(r.charm.profile.requiresTargetHearing?{hearing:{value:true,reason:'Actual target hearing confirmed.'}}:{}),...(r.charm.profile.fightingSaveAdvantage?{fighting:{value:false,reason:'No fighting by the caster or its companions.'}}:{})}}),note:'Original creature and actual sensory facts reviewed.'}:null;assert.doesNotThrow(()=>getSpellTargetAmounts(r,'target',decisions,actor,token,{context,...(r.mobility?{mobilityReview:reviewMobilityTarget(r,{sourceActor:{},sourceToken:{id:r.sourceTokenId,linkedCharacterId:r.sourceActorKey.slice(11)},targetActor:actor,targetToken:token,choice:{mobilityTouch:true,safeFallReviewed:true,safeFallNote:'The DM reviewed the original actual falling recipient.'},room:fallingRoom,worldTime:100,byUid:'dm'})}:{}),...(defenseReview?{defenseReview}:{}),...(charmReview?{charmReview}:{}),...(hitPointPoolPlan?{hitPointPoolPlan}:{})}),s.id);
 }
 assert.equal(Boolean(getSpellOutcomeSupport(spell('hunger-of-hadar')).area),true);assert.equal(getSpellOutcomeSupport(spell('mass-heal')).supported,true);
});

test('saved casts include their result request and duplicate queueing spends nothing twice',()=>{
 const s={...spell('fireball'),known:true},r=makeRequest(),caster={combat:{currentHp:40,maxHp:40},magic:{knownSpellIds:['fireball'],slots:{3:2}}};
 const next=applyConfirmedSpellCast(caster,s,{kind:'normal',level:3,outcomeRequest:r});assert.equal(next.magic.slotUsage.normal[3],1);assert.equal(next.combat.spellOutcomes[0].id,r.id);assert.equal(caster.combat.spellOutcomes,undefined);
 assert.throws(()=>applyConfirmedSpellCast(next,s,{kind:'normal',level:3,outcomeRequest:r}),/already recorded/);assert.equal(next.magic.slotUsage.normal[3],1);
});

test('saves, criticals, misses, resistance, immunity, and healing restrictions resolve without rerolling',()=>{
 const r=makeRequest();assert.equal(r.damage[0].total,32);
 assert.equal(getSpellTargetAmounts(r,'target',{target:{outcome:'saved'}},{damageResistances:['fire']}).damage,8);
 assert.equal(getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save'}},{damageImmunities:['fire']}).damage,0);
 const ray=makeRequest('ray-of-sickness');assert.equal(getSpellTargetAmounts(ray,'target',{target:{outcome:'miss'}}).damage,0);assert.deepEqual(getSpellTargetAmounts(ray,'target',{target:{outcome:'hit'}},{conditionImmunities:['poisoned']}).conditions,[]);assert.equal(getSpellTargetAmounts(ray,'target',{target:{outcome:'critical'}}).damage,20);
 assert.throws(()=>getSpellTargetAmounts(r,'target'),/Choose/);
 const cure=makeRequest('cure-wounds');assert.equal(getSpellTargetAmounts(cure,'target',{}, {type:'undead'}).healing,0);
 const invalid=clone(r);invalid.damage[0].total=Infinity;assert.throws(()=>getSpellTargetAmounts(invalid,'target'),/Invalid stored/);
});

test('split projectiles retain independent hit decisions and damage; magic missiles share their simultaneous damage roll',()=>{
 const targets=[{id:'target'},{id:'other'}],tokens=[{id:'target'},{id:'other'}];
 const rays=makeRequest('scorching-ray',{tokens,target:{affectedTokens:targets,projectiles:[{targetId:'target',damage:'2d6 fire',label:'Ray'},{targetId:'target',damage:'2d6 fire',label:'Ray'},{targetId:'other',damage:'2d6 fire',label:'Ray'}]}});
 const decisions={'projectile-0':{outcome:'hit'},'projectile-1':{outcome:'miss'},'projectile-2':{outcome:'critical'}};
 assert.equal(getSpellTargetAmounts(rays,'target',decisions).damage,8);assert.equal(getSpellTargetAmounts(rays,'other',decisions).damage,16);
 const missiles=makeRequest('magic-missile',{tokens,target:{affectedTokens:targets,projectiles:Array.from({length:3},(_,i)=>({targetId:i===2?'other':'target',damage:'1d4 + 1 force',label:'Dart'}))}});
 assert.deepEqual(missiles.units.map(u=>u.damage[0].total),[4,4,4]);assert.equal(getSpellTargetAmounts(missiles,'target').damage,8);
});

test('HP, temporary HP absorption, concentration, and the receipt are atomic and apply once through retries',async()=>{
 const f=fixture(makeRequest(),{retry:true});const result=await f.apply();assert.equal(result.alreadyApplied,false);assert.equal(f.victim().combat.currentHp,13);assert.equal(f.victim().combat.temporaryHp,0);assert.equal(f.victim().combat.pendingConcentrationCheck.dc,16);assert.equal(f.token().currentHp,13);assert.equal(f.caster().combat.spellOutcomes[0].status,'applied');
 const again=await f.apply();assert.equal(again.alreadyApplied,true);assert.equal(f.victim().combat.currentHp,13);
});

test('failed writes, wrong DM, stale links, moved rooms, and unresolved saves change nothing',async()=>{
 for(const overrides of [{userUid:'player'},{decisions:{}},{getCurrentScope:()=>({roomCode:'OTHER',userUid:'dm'})}]){const f=fixture();const before=clone([...f.store]);await assert.rejects(f.apply(overrides));assert.deepEqual([...f.store],before);}
 const f=fixture(undefined,{targetOverrides:{linkedCharacterId:'relinked'}});await assert.rejects(f.apply(),/changed map/);assert.equal(f.caster().combat.spellOutcomes[0].status,'pending');
 const missing=fixture();missing.store.delete('rooms/OUTCOME/tokens/target');await assert.rejects(missing.apply(),/no longer exists/);assert.equal(missing.victim().combat.currentHp,40);
});

test('paralysis is persisted as a real condition, ends target concentration, and follows the caster concentration instance',async()=>{
 const f=fixture(makeRequest('hold-person'));await f.apply();assert.equal(f.effects().length,1);const raw=f.effects()[0];assert.equal(raw.spell,undefined);assert.ok(raw.timing.spell);const effect=normalizeEffectInstance(raw);assert.equal(effect.definitionId,'paralyzed');assert.equal(effect.spell.repeatSave,'wis');assert.equal(effect.spell.saveDc,15);assert.equal(f.victim().combat.concentration,null);assert.equal(getSpellcasterBlockReason(f.victim()),'The caster is incapacitated and cannot cast spells.');
 assert.equal(getEffectExpirationReason(effect,{worldTime:100,concentrationByActor:{'characters:source':{spellId:'hold-person',startedAtMillis:1}}}),'');
 assert.equal(getEffectExpirationReason(effect,{worldTime:100,concentrationByActor:{'characters:source':null}}),'concentration-ended');
 assert.equal(getEffectExpirationReason(effect,{worldTime:100,concentrationByActor:{'characters:source':{spellId:'hold-person',startedAtMillis:2}}}),'concentration-ended');
 assert.ok(normalizeEffectInstance(effect).spell);const runtime=createEffectRuntime({registry:defaultEffectRegistry});runtime.hydrate([effect]);assert.equal(runtime.getForActor('characters:victim').length,1);runtime.removeEffect(effect.id);assert.equal(runtime.getForActor('characters:victim').length,0);
});

test('restoration removes only the selected condition and keeps other sources intact',async()=>{
 const r=makeRequest('lesser-restoration'),f=fixture(r,{victimOverrides:{roomCode:'OUTCOME',ownerUid:'player',revision:1,combat:{currentHp:40,maxHp:40,conditions:['Poisoned','Blinded'],effectConditions:{poison:'poisoned',blind:'blinded'}}},targetOverrides:{effectConditions:{poison:'poisoned',blind:'blinded'}}});
 for(const [id,definitionId] of [['poison','poisoned'],['blind','blinded']])f.store.set('rooms/OUTCOME/effects/'+id,{id,definitionId,targetTokenId:'target',type:'condition'});
 await f.apply({decisions:{target:{outcome:'automatic',removeCondition:'poisoned'}}});assert.deepEqual(f.victim().combat.conditions,['Blinded']);assert.deepEqual(f.victim().combat.effectConditions,{blind:'blinded'});assert.deepEqual(f.token().effectConditions,{blind:'blinded'});assert.equal(f.store.has('rooms/OUTCOME/effects/poison'),false);assert.equal(f.store.has('rooms/OUTCOME/effects/blind'),true);
});

test('monster normalization preserves pending spell requests and actor-linked condition sources',()=>{
 const monster={spellcasting:{concentration:{spellId:'bless',startedAtMillis:1},spellOutcomes:[makeRequest()],effectConditions:{spell:'poisoned'}}};const next=applyMonsterConcentrationEvent(monster,{type:'damage',amount:10,currentHp:20});assert.equal(next.spellcasting.spellOutcomes[0].id,'cast-1');assert.equal(next.spellcasting.effectConditions.spell,'poisoned');assert.equal(next.spellcasting.pendingConcentrationCheck.dc,10);
});

test('Ray of Sickness poison lasts through the caster next turn, not only the casting turn',async()=>{
 const r=makeRequest('ray-of-sickness',{castingContext:{worldTime:100,initiative:{combatActive:true,turnCounter:4,currentCombatantId:'caster',initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]}}}),f=fixture(r);await f.apply({decisions:{target:{outcome:'hit'}}});const effect=normalizeEffectInstance(f.effects()[0]);assert.equal(effect.duration.expiresAtTurnCounter,7);
 assert.equal(getEffectExpirationReason(effect,{initiative:{combatActive:true,turnCounter:5}}),'');assert.equal(getEffectExpirationReason(effect,{initiative:{combatActive:true,turnCounter:6}}),'');assert.equal(getEffectExpirationReason(effect,{initiative:{combatActive:true,turnCounter:7}}),'turn-duration-expired');
});

test('condition immunity can be adjudicated without suppressing a spell damage',()=>{
 const r=makeRequest('ray-of-sickness');const result=getSpellTargetAmounts(r,'target',{target:{outcome:'hit',conditionStatus:'immune'}});assert.equal(result.damage,10);assert.deepEqual(result.conditions,[]);assert.equal(result.results[0].conditionStatus,'immune');
 const hold=makeRequest('hold-person');assert.deepEqual(getSpellTargetAmounts(hold,'target',{target:{outcome:'failed-save'}},{type:'undead'}).conditions,[]);
});

test('self healing keeps the saved completion marker and clamps to maximum HP',async()=>{
 const r=makeRequest('cure-wounds',{target:{affectedTokens:[{id:'target'}]},tokens:[{id:'target',linkedCharacterId:'source'}]}),f=fixture(r,{targetOverrides:{linkedCharacterId:'source'}});f.store.get('rooms/OUTCOME/characters/source').combat.currentHp=35;
 await f.apply({decisions:{}});assert.equal(f.caster().combat.currentHp,40);assert.equal(f.caster().combat.spellOutcomes[0].status,'applied');assert.equal((await f.apply({decisions:{}})).alreadyApplied,true);
});

test('damage clears damage-ending spell conditions across linked token aliases',async()=>{
 const f=fixture();f.store.get('rooms/OUTCOME/characters/victim').combat.effectConditions={pattern:'incapacitated'};f.store.set('rooms/OUTCOME/tokens/original',{linkedCharacterId:'victim',effectConditions:{pattern:'incapacitated'}});f.store.set('rooms/OUTCOME/effects/pattern',{id:'pattern',definitionId:'incapacitated',targetTokenId:'original',spell:{targetActorKey:'characters:victim',endsOnDamage:true}});
 await f.apply();assert.deepEqual(f.store.get('rooms/OUTCOME/tokens/original').effectConditions,{});assert.deepEqual(f.victim().combat.effectConditions,{});assert.equal(f.store.has('rooms/OUTCOME/effects/pattern'),false);
});


test('monster healing uses its chosen casting ability instead of an unresolved MOD placeholder',()=>{
 const stats=resolveMonsterSpellcastingStats({abilities:{wis:18,int:8},spellcasting:{ability:'wis',saveDc:15,attackBonus:7}});assert.equal(stats.spellcastingModifier,4);
 const r=makeRequest('cure-wounds',{slot:{level:2,...stats}});assert.equal(r.healing[0].formula,'2d8 + 4');
 assert.equal(resolveMonsterSpellcastingStats({spellcasting:{ability:'wis'}}).spellcastingModifier,null);
});

import {calculateEffectModifiers} from '../effects/effectModifiers.js';
test('timed buff results update shared modifiers, do not stack same-spell recasts, and expire with concentration',async()=>{
 const r=makeRequest('shield-of-faith'),f=fixture(r);await f.apply();assert.equal(calculateEffectModifiers({base:{ac:14,speed:30},effects:f.effects()}).ac,16);assert.equal(f.victim().combat.currentHp,40);
 const next=structuredClone(r);next.id='buff-recast';next.concentrationStartedAtMillis=1;f.caster().combat.spellOutcomes.push(next);await f.apply({requestId:next.id});assert.equal(f.effects().length,1);assert.equal(calculateEffectModifiers({base:{ac:14},effects:f.effects()}).ac,16);
 const effect=normalizeEffectInstance(f.effects()[0]);assert.equal(getEffectExpirationReason(effect,{worldTime:100,concentrationByActor:{'characters:source':null}}),'concentration-ended');
});
test('barkskin uses an AC floor and longstrider uses a speed bonus rather than overwriting base statistics',async()=>{
 const bark=fixture(makeRequest('barkskin'));await bark.apply();assert.equal(calculateEffectModifiers({base:{ac:12},effects:bark.effects()}).ac,16);assert.equal(calculateEffectModifiers({base:{ac:19},effects:bark.effects()}).ac,19);
 const stride=fixture(makeRequest('longstrider'));await stride.apply();assert.equal(calculateEffectModifiers({base:{speed:30},effects:stride.effects()}).speed,40);
});

test('same-spell buffs from different casters suppress rather than stack and resume after removal',()=>{
 const effect=(id,time)=>({id,type:'buff',createdAtMillis:time,spell:{id:'shield-of-faith'},modifiers:[{kind:'ac',mode:'bonus',value:2}]});
 const first=effect('first',1),second=effect('second',2);assert.equal(calculateEffectModifiers({base:{ac:14},effects:[first,second]}).ac,16);assert.equal(calculateEffectModifiers({base:{ac:14},effects:[first]}).ac,16);
});

test('Flame Strike keeps fire and radiant separate, rolls extra damage once and applies it to the chosen type before saves and defenses',()=>{
 const r=makeRequest('flame-strike',{slot:{level:7,spellSaveDc:15}});assert.deepEqual(r.damage.map(d=>[d.damageType,d.total]),[['fire',16],['radiant',16]]);assert.equal(r.damagePool.total,8);assert.throws(()=>getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save'}}),/Choose the damage type/);
 assert.equal(getSpellTargetAmounts(r,'target',{$spell:{damageType:'fire'},target:{outcome:'failed-save'}},{damageImmunities:['fire']}).damage,16);assert.equal(getSpellTargetAmounts(r,'target',{$spell:{damageType:'radiant'},target:{outcome:'failed-save'}},{damageImmunities:['fire']}).damage,24);assert.equal(getSpellTargetAmounts(r,'target',{$spell:{damageType:'radiant'},target:{outcome:'saved'}},{damageResistances:['radiant']}).damage,14);assert.equal(makeRequest('flame-strike').damagePool,undefined);
});

test('timed spell conditions and buffs keep their duration when summons change the initiative size',async()=>{
 for(const id of ['shield-of-faith','hold-person']){const r=makeRequest(id,{castingContext:{worldTime:100,initiative:{combatActive:true,turnCounter:1,currentCombatantId:'caster',initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]}}}),f=fixture(r);await f.apply();const effect=normalizeEffectInstance(f.effects()[0]);assert.equal(effect.duration.mode,'world-time');assert.equal(getEffectExpirationReason(effect,{worldTime:106,initiative:{combatActive:true,turnCounter:1000}}),'');assert.equal(getEffectExpirationReason(effect,{worldTime:id==='hold-person'?160:700,initiative:{combatActive:true,turnCounter:1000}}),'world-time-expired');}
});

import {formTokenPatch,entityFormStats} from '../spells/spellEntities.js';
test('creature forms replace all movement modes, including stationary swimmers and flying beasts',()=>{
 const beast={name:'Beast',type:'beast',cr:.25,hp:11,ac:13,abilities:{dex:15}};
 const wolf=formTokenPatch({...beast,speed:'40 ft.'},'wolf');assert.deepEqual(wolf.movementSpeeds,{walk:40});assert.equal(wolf.initiativeBonus,2);
 const eagle=formTokenPatch({...beast,speed:'10 ft., fly 80 ft.'},'eagle');assert.deepEqual(eagle.movementSpeeds,{walk:10,fly:80});assert.equal(eagle.walkingSpeed,10);
 const fish=entityFormStats({...beast,speed:{walk:0,swim:40}});assert.deepEqual(fish.movementSpeeds,{walk:0,swim:40});assert.equal(fish.speed,0);
});

test('timed hit effects apply through immunity on hits and use the catalog caster or target ending',async()=>{
 const initiative={combatActive:true,turnCounter:4,currentCombatantId:'caster',initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]};
 const {calculateEffectModifiers}=await import('../effects/effectModifiers.js');
 for(const [id,kind] of [['ray-of-frost','speed'],['shocking-grasp','reaction-restriction']]){
  const r=makeRequest(id,{castingContext:{initiative,worldTime:100}});assert.equal(r.riders[0].modifiers[0].kind,kind);
  assert.deepEqual(getSpellTargetAmounts(r,'target',{target:{outcome:'miss'}},{equipment:{items:[]}}).riders,[]);
  const f=fixture(r,{retry:true,victimOverrides:{combat:{currentHp:40,maxHp:40},damageImmunities:['cold','lightning']}});f.store.get('rooms/OUTCOME').initiativeState=initiative;await f.apply();assert.equal(f.victim().combat.currentHp,40);assert.equal(f.effects().length,1);
  const record=normalizeEffectInstance(f.effects()[0]);assert.equal(record.type,'debuff');assert.equal(record.duration.mode,id==='shocking-grasp'?'until-start-target-turn':'until-start-source-turn');assert.equal(record.duration.expiresAtTurnCounter,id==='shocking-grasp'?5:6);assert.equal(record.spell.targetActorKey,'characters:victim');
  const modifiers=calculateEffectModifiers({base:{speed:30},effects:[record]});assert.equal(kind==='speed'?modifiers.speed:modifiers.reactionRestricted,kind==='speed'?20:true);
  await f.apply();assert.equal(f.effects().length,1);assert.equal(getEffectExpirationReason(record,{initiative:{...initiative,turnCounter:5,currentCombatantId:'target'},worldTime:106}),id==='shocking-grasp'?'turn-duration-expired':'');assert.equal(getEffectExpirationReason(record,{initiative:{...initiative,turnCounter:6},worldTime:106}),'turn-duration-expired');
 }
});

test('duplicate Ray of Frost effects do not stack and out-of-combat effects expire after six campaign seconds',async()=>{
 const {calculateEffectModifiers}=await import('../effects/effectModifiers.js');const f=fixture(makeRequest('ray-of-frost'));await f.apply();const one=normalizeEffectInstance(f.effects()[0]),two={...one,id:'other-effect',createdAtMillis:one.createdAtMillis+1};
 assert.equal(calculateEffectModifiers({base:{speed:30},effects:[one,two]}).speed,20);assert.equal(calculateEffectModifiers({base:{speed:5},effects:[one]}).speed,0);assert.equal(getEffectExpirationReason(one,{worldTime:105}),'');assert.equal(getEffectExpirationReason(one,{worldTime:106}),'world-time-expired');
 const late=fixture(makeRequest('shocking-grasp'));await late.apply({context:{worldTime:106}});assert.equal(late.effects().length,0);
});

test('saved hit effects resolve after renaming without enabling unknown or mismatched modifier recipes',async()=>{
 const {isSpellOutcomeRequest}=await import('../spells/spellOutcomes.js');const r=makeRequest('ray-of-frost');assert(isSpellOutcomeRequest(r));assert.equal(isSpellOutcomeRequest({...r,riders:[{...r.riders[0],modifiers:[{kind:'speed',mode:'set',value:999}]}]}),false);
 const s={...spell('ray-of-frost'),id:'winter-needle',name:'Winter Needle',behavior:getSpellOutcomeSupport(spell('ray-of-frost')).spec};const copy=makeRequest('ray-of-frost',{spell:s});const f=fixture(copy);await f.apply();assert.equal(f.effects()[0].timing.spell.id,'winter-needle');assert.equal(f.effects()[0].name,'Winter Needle');
});

test('authoritative combat effect reads follow actor aliases and ignore expired or relinked records',async()=>{
 const {readCombatEffects}=await import('../effects/combatEffects.js');const f=fixture(makeRequest('shocking-grasp'));await f.apply();const token={id:'alias',linkedCharacterId:'victim'};let effects;
 await f.deps.runTransaction({},async tx=>{effects=await readCombatEffects(tx,{...f.deps,token,context:{worldTime:100}});});assert.equal(effects.length,1);
 await f.deps.runTransaction({},async tx=>{effects=await readCombatEffects(tx,{...f.deps,token,context:{worldTime:106}});});assert.equal(effects.length,0);
 await f.deps.runTransaction({},async tx=>{effects=await readCombatEffects(tx,{...f.deps,token:{...token,linkedCharacterId:'source'},context:{worldTime:100}});});assert.equal(effects.length,0);
});

test('caster turn endings for hit effects do not expire early when summons add initiative entries',async()=>{
 const initial={combatActive:true,turnCounter:4,currentCombatantId:'caster',initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]};const f=fixture(makeRequest('ray-of-frost',{castingContext:{initiative:initial,worldTime:100}}));await f.apply();const record=normalizeEffectInstance(f.effects()[0]),expanded={...initial,initiativeOrder:[{tokenId:'caster'},{tokenId:'target'},{tokenId:'summon'}],turnCounter:6,currentCombatantId:'summon'};
 assert.equal(getEffectExpirationReason(record,{initiative:expanded,worldTime:100}),'');assert.equal(getEffectExpirationReason(record,{initiative:{...initial,turnCounter:5,initiativeOrder:[{tokenId:'caster'}]},worldTime:100}),'turn-duration-expired');assert.equal(getEffectExpirationReason(record,{initiative:{...expanded,turnCounter:7,currentCombatantId:'caster'},worldTime:106}),'turn-duration-expired');
});

test('Chill Touch prevents spell and sheet healing, keeps its source across reload, and ends cleanly',async()=>{
 const {applyGameplayAction}=await import('../characterSheet/gameplayState.js'),{getHealingBlockReason}=await import('../effects/healingRules.js'),{prepareConditionMutation}=await import('../effects/conditionPersistence.js');
 const f=fixture(makeRequest('chill-touch'),{retry:true,victimOverrides:{combat:{currentHp:20,maxHp:40}}});await f.apply();let victim=f.victim();const hp=victim.combat.currentHp;assert.equal(f.effects().length,1);assert.match(getHealingBlockReason(victim),/Chill Touch/);assert.equal(applyGameplayAction(victim,{type:'heal',amount:10}).changed,false);assert.equal(victim.combat.currentHp,hp);
 const heal=makeRequest('cure-wounds');assert.equal(getSpellTargetAmounts(heal,'target',{},victim).healing,0);assert.equal(getSpellTargetAmounts(heal,'target',{},victim,{}, {context:{worldTime:106}}).healing,9);
 const record=normalizeEffectInstance(f.effects()[0]);await f.deps.runTransaction({},async tx=>{const prepared=await prepareConditionMutation(tx,{...f.deps,record,remove:true});prepared.write();});victim=f.victim();assert.equal(getHealingBlockReason(victim),'');assert.equal(applyGameplayAction(victim,{type:'heal',amount:10}).changed,true);assert.equal(victim.combat.currentHp,hp+10);
 const miss=fixture(makeRequest('chill-touch'));await miss.apply({decisions:{target:{outcome:'miss'}}});assert.equal(miss.effects().length,0);
});

test('spell healing honors active unlinked-token healing restrictions and ignores expired ones',()=>{
 const r=makeRequest('cure-wounds'),effect={name:'Chill Touch',duration:{mode:'world-time',expiresAtWorldTime:106},modifiers:[{kind:'healing-restriction',mode:'restricted'}]};assert.equal(getSpellTargetAmounts(r,'target',{}, {},{creatureType:'humanoid'}, {effects:[effect],context:{worldTime:100}}).healing,0);assert.equal(getSpellTargetAmounts(r,'target',{}, {},{creatureType:'humanoid'}, {effects:[effect],context:{worldTime:106}}).healing,9);
});

test('damage results honor condition-based and active-effect defenses including resistance to all damage',()=>{
 const r=makeRequest('fireball');assert.equal(getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save'}},{combat:{conditions:['Petrified']}}).damage,16);assert.equal(getSpellTargetAmounts(r,'target',{target:{outcome:'saved'}},{damageResistances:['all']}).damage,8);
 const immunity={modifiers:[{kind:'damage-immunity',mode:'set',damageType:'fire'}],duration:{mode:'world-time',expiresAtWorldTime:106}};assert.equal(getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save'}},{},{},{effects:[immunity],context:{worldTime:100}}).damage,0);assert.equal(getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save'}},{},{},{effects:[immunity],context:{worldTime:106}}).damage,32);
});

test('recorded attacks honor condition advantages, cancellation, proximity criticals and unknown-fact guidance',async()=>{
 const {getAttackRollContext:c,resolveAttackRoll:r}=await import('../combat/attackRolls.js');
 const context=c({attacker:{conditions:['Poisoned']},target:{conditions:['Restrained']}});assert.equal(context.rollMode,'normal');
 const paralysed=c({target:{conditions:['Paralyzed']},targetToken:{armorClass:15},withinFiveFeet:true});assert.equal(paralysed.rollMode,'advantage');assert.equal(r({dice:[3,12],bonus:4,context:paralysed}).outcome,'critical');
 const prone=c({target:{conditions:['Prone']},targetToken:{armorClass:10}});assert.throws(()=>r({dice:[10,2],bonus:4,context:prone}),/Confirm/);assert.equal(r({dice:[10,2],bonus:4,context:prone,rollMode:'normal'}).total,14);
 assert.equal(r({dice:[1,20],bonus:100,context:{rollMode:'normal',armorClass:1,criticalOnHit:false,notes:[]}}).outcome,'miss');assert.equal(r({dice:[20,1],bonus:-10,context:{rollMode:'normal',armorClass:99,criticalOnHit:false,notes:[]}}).outcome,'critical');
});

test('one recorded attack consumes its next-attack benefit once, saves its dice through retry, and supplies the default outcome',async()=>{
 const {recordAttackRoll}=await import('../combat/attackRollPersistence.js'),{isSpellOutcomeRequest}=await import('../spells/spellOutcomes.js');const f=fixture(makeRequest('guiding-bolt'),{retry:true});f.token().armorClass=12;
 const record=normalizeEffectInstance({id:'next-attack',definitionId:'spell-rider',name:'Guiding Bolt',type:'debuff',roomCode:'OUTCOME',sourceId:'caster',targetTokenId:'target',targetCharacterId:'victim',duration:{mode:'until-removed'},modifiers:[{kind:'incoming-attack-roll',mode:'advantage'}],spell:{id:'guiding-bolt',castId:'prior-cast',riderId:'next-attack',consumeOn:'attack-against-target',targetActorKey:'characters:victim'}});
 f.store.set('rooms/OUTCOME/effects/next-attack',record);f.victim().combat.effectConditions={'next-attack':'spell-rider'};f.token().effectConditions={'next-attack':'spell-rider'};let rolls=0;
 const result=await recordAttackRoll({...f.deps,unitId:'target',options:{nearbyThreat:false},random:()=>{rolls++;return .5;}});assert.equal(rolls,2);assert.equal(result.roll.mode,'advantage');assert.equal(result.roll.total,18);assert.equal(f.effects().length,0);assert.equal(f.victim().combat.effectConditions['next-attack'],undefined);
 const again=await recordAttackRoll({...f.deps,unitId:'target',random:()=>0});assert.equal(again.alreadyRolled,true);assert.deepEqual(again.roll.dice,result.roll.dice);const saved=f.caster().combat.spellOutcomes[0];assert(isSpellOutcomeRequest(saved));assert.equal(isSpellOutcomeRequest({...saved,attackRolls:{target:{...result.roll,total:999}}}),false);await f.apply({decisions:{}});assert.equal(f.caster().combat.spellOutcomes[0].results[0].results[0].outcome,'hit');
});

test('durable source/target turn endings survive order changes, actor aliases and navigation without duplicate turns',async()=>{
 const {advanceSpellTurns:advance,captureSpellTurnAnchor:capture,prepareSpellTurnExpiry:expiry}=await import('../combat/spellTurnClock.js');
 const caster={id:'caster',linkedCharacterId:'source'},target={id:'target',linkedCharacterId:'victim'},summon={id:'summon',linkedMonsterId:'wolf'},init={combatActive:true,turnCounter:0,currentCombatantId:'caster',initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]};
 let clock=advance(null,{},init,{toToken:caster});assert.equal(clock.tokens['characters:source'].starts,1);const request=capture(makeRequest('guiding-bolt'),{spellTurns:clock,worldTime:100,initiativeState:init},'characters:source');const anchor=expiry(request,{duration:'until-end-source-turn',nextTurn:true},request.targets[0]);assert.equal(anchor.threshold,2);
 const record={sourceId:'caster',duration:{mode:'until-end-source-turn',expiresAtTurnCounter:3,expiresAtWorldTime:106},spell:{turnExpiry:anchor}},context=(state,c)=>({initiative:state,spellTurns:c,worldTime:106});
 const turn1={...init,turnCounter:1,currentCombatantId:'target',initiativeOrder:[...init.initiativeOrder,{tokenId:'summon'}]};clock=advance(clock,init,turn1,{fromToken:caster,toToken:target});assert.equal(getEffectExpirationReason(record,context(turn1,clock)),'');const turn2={...turn1,turnCounter:2,currentCombatantId:'summon'};clock=advance(clock,turn1,turn2,{fromToken:target,toToken:summon});assert.equal(getEffectExpirationReason(record,context(turn2,clock)),'');
 const turn3={...turn2,turnCounter:3,currentCombatantId:'caster'};clock=advance(clock,turn2,turn3,{fromToken:summon,toToken:caster});assert.equal(getEffectExpirationReason(record,context(turn3,clock)),'');const turn4={...turn3,turnCounter:4,currentCombatantId:'target'};clock=advance(clock,turn3,turn4,{fromToken:caster,toToken:target});assert.equal(getEffectExpirationReason(record,context(turn4,clock)),'turn-duration-expired');
 const before=structuredClone(clock.tokens);clock=advance(clock,turn4,turn3,{fromToken:target,toToken:caster});clock=advance(clock,turn3,turn4,{fromToken:caster,toToken:target});assert.deepEqual(clock.tokens,before);
 const alias={id:'caster-alias',linkedCharacterId:'source'},turn5={...turn4,turnCounter:5,currentCombatantId:'caster-alias',initiativeOrder:[{tokenId:'caster-alias'},{tokenId:'target'}]};clock=advance(clock,turn4,turn5,{fromToken:target,toToken:alias});assert.equal(clock.tokens['characters:source'].starts,3);
 const targetExpiry=expiry(request,{duration:'until-end-target-turn',nextTurn:true},request.targets[0]);assert.equal(targetExpiry.key,'characters:victim');assert.equal(targetExpiry.threshold,1);
});

test('turn capture retains only cast participants and excludes private token identities',async()=>{
 const {advanceSpellTurns,captureSpellTurnAnchor}=await import('../combat/spellTurnClock.js');const privateToken={id:'secret',visibility:'dm',linkedMonsterId:'secret-monster'},init={combatActive:true,turnCounter:0,currentCombatantId:'secret',initiativeOrder:[{tokenId:'secret',name:'Secret dragon'}]};const clock=advanceSpellTurns(null,{},init,{toToken:privateToken});assert.equal(JSON.stringify(clock).includes('secret'),false);
 const request=captureSpellTurnAnchor(makeRequest(),{spellTurns:{...clock,tokens:{'characters:source':{starts:2,ends:1},'characters:victim':{starts:1,ends:1},'characters:bystander':{starts:3,ends:2}}},worldTime:100,initiativeState:init},'characters:source');assert.deepEqual(Object.keys(request.castingContext.spellTurns.tokens).sort(),['characters:source','characters:victim']);assert.equal(JSON.stringify(request.castingContext).includes('Secret dragon'),false);
});

test('catalog next-attack riders distinguish spell and weapon attacks, consume on misses and survive copies',async()=>{
 const {getAttackRollContext}=await import('../combat/attackRolls.js');
 for(const [id,weaponOnly] of [['frostbite',true],['vicious-mockery',false]]){
  const f=fixture(makeRequest(id));await f.apply();const effect=normalizeEffectInstance(f.effects()[0]);assert.equal(effect.spell.consumeOn,'attack-made');
  const args={attacker:f.victim(),attackerToken:{id:'alias',linkedCharacterId:'victim'},targetToken:{id:'caster',linkedCharacterId:'source'},attackerEffects:[effect]};
  assert.equal(getAttackRollContext({...args,category:'weapon'}).rollMode,'disadvantage');assert.deepEqual(getAttackRollContext({...args,category:'weapon'}).consumeEffectIds,[effect.id]);assert.equal(getAttackRollContext({...args,category:'spell'}).consumeEffectIds.length,weaponOnly?0:1);
 }
 const f=fixture(makeRequest('guiding-bolt'),{retry:true});await f.apply();const effectId=f.effects()[0].id,hp=f.victim().combat.currentHp,request={...makeRequest('fire-bolt'),id:'external-miss'};f.caster().combat.spellOutcomes.push(request);
 await assert.rejects(f.apply({requestId:request.id,decisions:{target:{outcome:'miss'}}}),/Confirm.*next-attack/);assert.equal(f.effects().length,1);assert.equal(f.victim().combat.currentHp,hp);
 await f.apply({requestId:request.id,decisions:{target:{outcome:'miss',acknowledgeModifiers:true}}});assert.equal(f.effects().length,0);assert.equal(f.victim().combat.currentHp,hp);const roll=f.caster().combat.spellOutcomes.find(r=>r.id===request.id).attackRolls.target;assert.equal(roll.external,true);assert.deepEqual(roll.consumedEffectIds,[effectId]);assert.equal((await f.apply({requestId:request.id})).alreadyApplied,true);
 const {isSpellOutcomeRequest}=await import('../spells/spellOutcomes.js');assert(isSpellOutcomeRequest(f.caster().combat.spellOutcomes.find(r=>r.id===request.id)));assert.equal(isSpellOutcomeRequest({...request,attackRolls:{target:{...roll,bonus:NaN}}}),false);
});

test('Chill Touch undead penalty follows caster aliases, leaves unrelated attacks unchanged, and asks about unknown types atomically',async()=>{
 const {getAttackRollContext}=await import('../combat/attackRolls.js');const f=fixture(makeRequest('chill-touch'),{victimOverrides:{creatureType:'undead'}});await f.apply();assert.equal(f.effects().length,2);const effects=f.effects().map(normalizeEffectInstance),args={attacker:f.victim(),attackerToken:{id:'target',linkedCharacterId:'victim'},attackerEffects:effects};
 assert.equal(getAttackRollContext({...args,targetToken:{id:'caster-alias',linkedCharacterId:'source'}}).rollMode,'disadvantage');assert.equal(getAttackRollContext({...args,targetToken:{id:'other',linkedCharacterId:'other'}}).rollMode,'normal');assert.deepEqual(getAttackRollContext({...args,targetToken:{id:'caster-alias',linkedCharacterId:'source'}}).consumeEffectIds,[]);
 const unknown=fixture(makeRequest('chill-touch'),{victimOverrides:{creatureType:''}});await assert.rejects(unknown.apply(),/Confirm the target creature type/);assert.equal(unknown.victim().combat.currentHp,40);assert.equal(unknown.effects().length,0);await unknown.apply({decisions:{target:{outcome:'hit',riderCreatureType:'other'}}});assert.equal(unknown.effects().length,1);
});

test('weapon attack requests preserve nonattack monster actions and consume only matching effects',async()=>{
 const {createWeaponAttackRequest:create}=await import('../combat/weaponAttackRequests.js'),{recordAttackRoll}=await import('../combat/attackRollPersistence.js');assert.equal(create({action:{kind:'monster-action',raw:{name:'Breath',saveDc:14}},casterToken:{id:'caster'},targetIds:['a','b'],tokens:[]}),null);
 const f=fixture(makeRequest('frostbite'));await f.apply();f.store.get('rooms/OUTCOME/tokens/caster').armorClass=20;
 const request=create({id:'weapon-roll',action:{kind:'weapon',id:'sword',raw:{name:'Sword',attackBonus:7}},casterToken:{id:'target'},targetIds:['caster'],tokens:[{id:'caster',linkedCharacterId:'source'}]});f.victim().combat.spellOutcomes=[request];
 const result=await recordAttackRoll({...f.deps,sourceActorId:'victim',requestId:request.id,unitId:'caster',random:()=>0});assert.equal(result.roll.mode,'disadvantage');assert.equal(result.roll.outcome,'miss');assert.equal(f.effects().length,0);assert.equal(Object.keys(f.victim().combat.effectConditions).length,0);
 assert.throws(()=>create({action:{kind:'weapon'},casterToken:{id:'caster'},targetIds:[],tokens:[]}),/Choose one target/);
});

test('actor-anchored riders resolve when the caster uses a token alias outside initiative',async()=>{
 const {advanceSpellTurns,captureSpellTurnAnchor}=await import('../combat/spellTurnClock.js');const initial={combatActive:true,turnCounter:1,currentCombatantId:'caster-alias',initiativeOrder:[{tokenId:'caster-alias'},{tokenId:'target'}]},clock=advanceSpellTurns(null,{},initial,{toToken:{id:'caster-alias',linkedCharacterId:'source'}}),request=captureSpellTurnAnchor(makeRequest('guiding-bolt'),{spellTurns:clock,initiativeState:initial,worldTime:100},'characters:source'),f=fixture(request);f.store.set('rooms/OUTCOME',{dmUid:'dm',spellTurns:clock,initiativeState:initial,worldTime:100});await f.apply();const effect=normalizeEffectInstance(f.effects()[0]);assert.equal(effect.spell.turnExpiry.threshold,2);assert.equal(getEffectExpirationReason(effect,{spellTurns:clock,initiative:initial,worldTime:100}),'');
});

test('saving throw conditions apply automatic Strength/Dexterity failures and only their listed roll penalties',async()=>{
 const {getSavingThrowContext:context,resolveSavingThrow:resolve,validSavedSavingThrows:valid}=await import('../combat/savingThrows.js');
 for(const condition of ['Paralyzed','Petrified','Stunned','Unconscious'])for(const ability of ['str','dex']){const c=context({actor:{combat:{conditions:[condition]}},ability}),r=resolve({dice:[20,20],dc:10,context:c});assert.equal(r.outcome,'failed-save');assert.equal(r.mode,'automatic-failure');assert(valid({target:r},['target']));}
 const restrained=context({ability:'dex',bonus:3,actor:{conditions:['Restrained']}});assert.equal(restrained.rollMode,'disadvantage');assert.equal(context({ability:'wis',bonus:3,actor:{conditions:['Restrained']}}).rollMode,'normal');assert.equal(context({ability:'con',bonus:3,actor:{conditions:['Poisoned']}}).rollMode,'normal');
 const r=resolve({dice:[20,2],dc:12,context:restrained});assert.equal(r.total,5);assert.equal(r.outcome,'failed-save');assert(valid({target:r},['target']));assert.equal(valid({target:{...r,total:99}},['target']),false);
 const cancellation=context({ability:'dex',bonus:3,actor:{conditions:['Restrained']},effects:[{modifiers:[{kind:'saving-throw',mode:'advantage',ability:'dex'}]}]});assert.equal(cancellation.rollMode,'normal');
 assert.equal(resolve({dice:[1,20],dc:10,context:context({ability:'con',bonus:12})}).outcome,'saved');assert.equal(resolve({dice:[20,1],dc:30,context:context({ability:'con',bonus:0})}).outcome,'failed-save');assert.throws(()=>resolve({dice:[12,1],dc:15,context:context({ability:'wis'})}),/Confirm.*bonus/);
});

test('saved saving throws use canonical class proficiency and explicit monster save bonuses without inventing unknown statistics',async()=>{
 const {getActorSavingThrowBonus:bonus}=await import('../combat/savingThrowBonuses.js');const actor={level:20,abilities:{scores:{wis:18,dex:10}},combat:{proficiencyBonus:6},proficiencies:{savingThrows:['Wisdom']}};assert.equal(bonus(actor,'characters','wis'),10);assert.equal(bonus(actor,'characters','dex'),0);assert.equal(bonus({},'characters','con'),null);assert.equal(bonus({abilities:{con:18},savingThrows:['CON +10']},'monsters','con'),10);assert.equal(bonus({abilities:{dex:14}},'monsters','dex'),2);assert.equal(bonus({abilities:{dex:14},savingThrows:['DEX ???']},'monsters','dex'),null);
});

test('saving throw records are atomic, keep dice through retries/reloads and supply the default outcome without changing HP',async()=>{
 const {recordSavingThrow}=await import('../combat/savingThrowPersistence.js'),{isSpellOutcomeRequest}=await import('../spells/spellOutcomes.js');const f=fixture(makeRequest('fireball'),{retry:true,victimOverrides:{abilities:{scores:{dex:14}},combat:{currentHp:40,maxHp:40,proficiencyBonus:3},proficiencies:{savingThrows:['Dexterity']}}});let calls=0;
 const result=await recordSavingThrow({...f.deps,targetId:'target',random:()=>{calls++;return .5;}});assert.equal(calls,2);assert.equal(result.roll.bonus,5);assert.equal(result.roll.total,16);assert.equal(result.roll.outcome,'saved');assert.equal(f.victim().combat.currentHp,40);assert.equal((await recordSavingThrow({...f.deps,targetId:'target',random:()=>0})).alreadyRolled,true);const saved=f.caster().combat.spellOutcomes[0];assert(isSpellOutcomeRequest(saved));assert.equal(isSpellOutcomeRequest({...saved,saveRolls:{target:{...result.roll,ability:'con'}}}),false);assert.equal(isSpellOutcomeRequest({...saved,saveRolls:{target:{...result.roll,total:99}}}),false);await f.apply({decisions:{}});assert.equal(f.victim().combat.currentHp,24);
 const unknown=fixture(makeRequest('fireball'));await assert.rejects(recordSavingThrow({...unknown.deps,targetId:'target'}),/Confirm.*bonus/);assert.equal(unknown.caster().combat.spellOutcomes[0].saveRolls,undefined);await recordSavingThrow({...unknown.deps,targetId:'target',options:{bonus:2},random:()=>.5});assert.equal(unknown.caster().combat.spellOutcomes[0].saveRolls.target.bonus,2);
});

test('automatic save failures apply to externally adjudicated spells and require an explained DM correction to override',async()=>{
 const r=makeRequest('fireball'),actor={conditions:['Paralyzed']};assert.equal(getSpellTargetAmounts(r,'target',{},actor).results[0].outcome,'failed-save');assert.throws(()=>getSpellTargetAmounts(r,'target',{target:{outcome:'saved'}},actor),/override reason/);assert.equal(getSpellTargetAmounts(r,'target',{target:{outcome:'skip'}},actor).damage,0);
 const result=getSpellTargetAmounts(r,'target',{target:{outcome:'saved',overrideAutomaticFailure:true,overrideReason:'Campaign house rule'}},actor);assert.equal(result.damage,16);assert.match(result.results[0].saveRuleNote,/Campaign house rule/);
});

test('recorded automatic save failures need no invented bonus and rejected/canceled/changed contexts write nothing',async()=>{
 const {recordSavingThrow}=await import('../combat/savingThrowPersistence.js');const f=fixture(makeRequest('fireball'),{victimOverrides:{conditions:['Stunned']}}),result=await recordSavingThrow({...f.deps,targetId:'target',random:()=>.99});assert.equal(result.roll.mode,'automatic-failure');assert.equal(result.roll.bonus,null);await f.apply({decisions:{}});assert.equal(f.victim().combat.currentHp,13);
 for(const mutation of [f=>f.token().linkedCharacterId='different',f=>f.token().floorId='upstairs',f=>f.caster().combat.spellOutcomes[0].status='dismissed']){const g=fixture(makeRequest('fireball'));mutation(g);await assert.rejects(recordSavingThrow({...g.deps,targetId:'target',options:{bonus:2}}));assert.equal(g.caster().combat.spellOutcomes[0].saveRolls,undefined);assert.equal(g.victim().combat.currentHp,40);}
});

test('Petrified targets grant attack advantage and are immune to poison damage and poisoning',async()=>{
 const {getAttackRollContext}=await import('../combat/attackRolls.js');const target={combat:{conditions:['Petrified']}};assert.equal(getAttackRollContext({target}).rollMode,'advantage');const outcome=getSpellTargetAmounts(makeRequest('ray-of-sickness'),'target',{target:{outcome:'hit'}},target);assert.equal(outcome.damage,0);assert.deepEqual(outcome.conditions,[]);
});

test('actor transaction recovery retries only a verified stale DM revision and preserves genuine permission failures',async()=>{
 const {runActorTransaction}=await import('../combat/actorTransaction.js');let revision=5,operations=0,writes=0,attempts=0;const denied=()=>Object.assign(new Error('denied'),{code:'permission-denied'}),doc=(_, ...parts)=>parts.join('/'),db={},scope={roomCode:'ROOM',userUid:'dm'};
 const snapshot=value=>({exists:()=>true,data:()=>structuredClone(value)});
 const deps={db,doc,...scope,sourceKind:'characters',sourceActorId:'source',getCurrentScope:()=>scope,runTransaction:async(_,fn)=>{attempts++;let updating=false;const result=await fn({get:async ref=>snapshot(ref==='rooms/ROOM'?{dmUid:'dm'}:{revision}),update:()=>{updating=true;}});if(updating&&writes++===0){revision++;throw denied();}return result;}};
 const result=await runActorTransaction(deps,async(tx,capture)=>{operations++;const s=await tx.get(doc(db,'rooms','ROOM','characters','source'));capture(s);tx.update('actor',{revision:s.data().revision+1});return 'saved';});assert.equal(result,'saved');assert.equal(operations,2);assert.equal(attempts,3);
 operations=0;await assert.rejects(runActorTransaction({...deps,runTransaction:async(_,fn)=>{const result=await fn({get:async ref=>snapshot(ref==='rooms/ROOM'?{dmUid:'dm'}:{revision}),update:()=>{throw denied();}});return result;}},async(tx,capture)=>{operations++;capture(await tx.get('actor'));tx.update('actor',{});}),/denied/);assert.equal(operations,1);
});

async function standingFixture({tracked=true,retry=true}={}){
 const {synchronizeMovementState}=await import('../combat/movementSystem.js');const f=fixture(makeRequest('sapping-sting'),{retry,targetOverrides:{id:'target',ownerUid:'player',x:20,y:50,movementSpeed:30}});await f.apply();const room=f.store.get('rooms/OUTCOME');if(tracked){room.initiativeState={combatActive:true,roundNumber:1,turnCounter:1,currentCombatantId:'target',initiativeOrder:[{tokenId:'target'}]};room.movementState=synchronizeMovementState({},room.initiativeState,{activeToken:f.token()});}return f;
}
test('standing removes saved and legacy prone with one movement payment, even after repeated DM resolution',async()=>{
 const {submitStandingRequest,resolveStandingRequest}=await import('../combat/standingPersistence.js');const f=await standingFixture();f.token().conditions=['Prone','poisoned'];f.victim().conditions=['prone'];const submitted=await submitStandingRequest({...f.deps,tokenId:'target',requestId:'stand-now'});assert.equal(submitted.direct,true);const args={...f.deps,sourceKind:submitted.sourceKind,sourceActorId:submitted.sourceActorId,directRequest:submitted.request};const result=await resolveStandingRequest(args);assert.equal(result.request.cost,15);assert.equal(f.store.get('rooms/OUTCOME').movementState.movementSpent,15);assert.equal(f.effects().length,0);assert.deepEqual(f.token().conditions,['poisoned']);assert.deepEqual(f.victim().conditions,[]);assert.deepEqual(f.victim().combat.effectConditions,{});assert.equal((await resolveStandingRequest(args)).alreadyResolved,true);assert.equal(f.store.get('rooms/OUTCOME').movementState.movementSpent,15);
});
test('queued standing can be canceled or rejected after a turn change without spending movement',async()=>{
 const {submitStandingRequest,resolveStandingRequest,cancelStandingRequest}=await import('../combat/standingPersistence.js');
 for(const cancel of [true,false]){const f=await standingFixture(),submitted=await submitStandingRequest({...f.deps,userUid:'player',tokenId:'target',requestId:'queued-stand'});assert.equal(submitted.direct,false);const args={...f.deps,sourceActorId:'victim',requestId:'queued-stand'};if(cancel)await cancelStandingRequest({...args,userUid:'player'});else f.store.get('rooms/OUTCOME').initiativeState.turnCounter++;
 const result=await resolveStandingRequest(args);assert.equal(cancel?result.alreadyResolved:result.rejected,true);assert.equal(f.effects().length,1);assert.equal(f.store.get('rooms/OUTCOME').movementState.movementSpent,0);}
});
test('an owner-writable request cannot gain DM authority by forging its requester UID',async()=>{
 const {submitStandingRequest,resolveStandingRequest}=await import('../combat/standingPersistence.js');const f=await standingFixture();await submitStandingRequest({...f.deps,userUid:'player',tokenId:'target',requestId:'forged-dm'});f.victim().combat.standRequests[0].requesterUid='dm';f.token().ownerUid='dm';const result=await resolveStandingRequest({...f.deps,sourceActorId:'victim',requestId:'forged-dm'});assert.equal(result.rejected,true);assert.equal(f.effects().length,1);assert.equal(f.store.get('rooms/OUTCOME').movementState.movementSpent,0);
});
test('a DM can stand a generic public token outside tracked combat without inventing a movement budget',async()=>{
 const {submitStandingRequest,resolveStandingRequest}=await import('../combat/standingPersistence.js');const f=fixture();delete f.token().linkedCharacterId;f.token().conditions=['prone'];const submitted=await submitStandingRequest({...f.deps,tokenId:'target',requestId:'generic-stand'});assert.equal(submitted.sourceActorId,'');const result=await resolveStandingRequest({...f.deps,sourceKind:'',sourceActorId:'',directRequest:submitted.request});assert.equal(result.request.cost,null);assert.deepEqual(f.token().conditions,[]);assert.equal(f.store.get('rooms/OUTCOME').movementState,undefined);
});


test('standing worker resumes saved intent, serializes snapshots and reports only authoritative own completions',async()=>{
 const {createStandingController}=await import('../combat/standingController.js'),{createStandingRequest}=await import('../combat/standingRequests.js');
 let role=true,uid='dm',roomCode='WORK',receipts=[],calls=[],notices=[],release;
 const request=createStandingRequest({id:'worker-stand',token:{id:'target',linkedCharacterId:'hero'},room:{},userUid:'owner'});
 const actor={id:'hero',kind:'characters',value:{ownerUid:'owner',revision:1,combat:{standRequests:[request]}}};
 const worker=createStandingController({getRoomCode:()=>roomCode,getUserUid:()=>uid,getIsDm:()=>role,getActors:()=>[actor],getReceipts:()=>receipts,getTokens:()=>[{id:'target',linkedCharacterId:'hero'},{id:'alias',linkedCharacterId:'hero'},{id:'secret',visibility:'dm',linkedCharacterId:'hero'}],resolve:async args=>{calls.push(args);await new Promise(r=>release=r);request.status='applied';return {request};},onResolved:r=>notices.push(r)});
 const first=worker.reconcile();await worker.reconcile();assert.equal(calls.length,1);assert.deepEqual(calls[0].aliasTokenIds,['target','alias']);release();await first;await new Promise(r=>setImmediate(r));assert.equal(calls.length,1);assert.equal(notices.length,1);
 worker.stop();role=false;uid='owner';request.status='pending';await worker.reconcile();request.status='applied';request.cost=999;await worker.reconcile();assert.equal(notices.length,1);
 receipts=[{...request,cost:15,message:'Stood up using 15 feet of movement.'}];await worker.reconcile();assert.equal(notices.length,2);assert.equal(notices[1].request.cost,15);await worker.reconcile();assert.equal(notices.length,2);
 // A forged requester on somebody else's character cannot create self-feedback.
 actor.value.ownerUid='other';request.status='pending';await worker.reconcile();request.status='rejected';await worker.reconcile();assert.equal(notices.length,2);worker.stop();
});

test('standing worker skips malformed intent, retries explicitly and suppresses feedback after room changes',async()=>{
 const {createStandingController}=await import('../combat/standingController.js'),{createStandingRequest}=await import('../combat/standingRequests.js');
 let roomCode='ONE',calls=0,errors=0,notices=0,release;const request=createStandingRequest({id:'retry-stand',token:{id:'target',linkedCharacterId:'hero'},room:{},userUid:'owner'}),actor={id:'hero',kind:'characters',value:{ownerUid:'owner',revision:1,combat:{standRequests:[{id:'malformed',status:'pending'}]}}};
 const worker=createStandingController({getRoomCode:()=>roomCode,getUserUid:()=>'dm',getIsDm:()=>true,getActors:()=>[actor],getTokens:()=>[],resolve:async()=>{calls++;if(calls===1)throw new Error('Permission denied');await new Promise(r=>release=r);return {request};},onError:()=>errors++,onResolved:()=>notices++});
 await worker.reconcile();await worker.reconcile();assert.equal(calls,0);assert.equal(errors,1);
 actor.value.combat.standRequests=[request];await worker.reconcile();await worker.reconcile();assert.equal(calls,1);assert.equal(errors,2);
 const retry=worker.retry();assert.equal(calls,2);roomCode='TWO';worker.stop();release();await retry;assert.equal(notices,0);worker.stop();
});


test('standing follows an original transformed actor and clears public aliases without touching unrelated or hidden tokens',async()=>{
 const {submitStandingRequest,resolveStandingRequest}=await import('../combat/standingPersistence.js');const f=await standingFixture();
 delete f.token().linkedCharacterId;f.token().linkedMonsterId='wolf';f.token().spellForm={id:'wolf-form',originalActorKind:'characters',originalActorId:'victim'};f.victim().combat.activeSpellForm={id:'wolf-form'};
 f.store.set('rooms/OUTCOME/monsters/wolf',{revision:1,spellcasting:{}});
 f.store.set('rooms/OUTCOME/tokens/alias',{id:'alias',linkedCharacterId:'victim',conditions:['prone','poisoned'],effectConditions:{[f.effects()[0].id]:'prone'}});
 f.store.set('rooms/OUTCOME/tokens/other',{id:'other',linkedCharacterId:'other',conditions:['prone']});
 f.store.set('rooms/OUTCOME/tokens/secret',{id:'secret',visibility:'dm',linkedCharacterId:'victim',conditions:['prone']});
 const submitted=await submitStandingRequest({...f.deps,tokenId:'target',requestId:'form-stand'});assert.equal(submitted.sourceActorId,'victim');await resolveStandingRequest({...f.deps,sourceKind:'characters',sourceActorId:'victim',directRequest:submitted.request,aliasTokenIds:['alias','other','secret']});
 assert.deepEqual(f.store.get('rooms/OUTCOME/tokens/alias').conditions,['poisoned']);assert.deepEqual(f.store.get('rooms/OUTCOME/tokens/alias').effectConditions,{});assert.deepEqual(f.store.get('rooms/OUTCOME/tokens/other').conditions,['prone']);assert.deepEqual(f.store.get('rooms/OUTCOME/tokens/secret').conditions,['prone']);assert.equal(f.victim().combat.activeSpellForm.id,'wolf-form');assert.equal(f.effects().length,0);
});

test('standing rechecks speed and remaining movement after request creation and exposes no private requests',async()=>{
 const {submitStandingRequest,resolveStandingRequest}=await import('../combat/standingPersistence.js');
 for(const changed of ['grappled','spent']){const f=await standingFixture();await submitStandingRequest({...f.deps,userUid:'player',tokenId:'target',requestId:'changed-stand'});if(changed==='grappled')f.token().conditions=['grappled'];else f.store.get('rooms/OUTCOME').movementState={...f.store.get('rooms/OUTCOME').movementState,movementSpent:20,movementRemaining:10};const before=f.store.get('rooms/OUTCOME').movementState.movementSpent,result=await resolveStandingRequest({...f.deps,sourceActorId:'victim',requestId:'changed-stand'});assert.equal(result.rejected,true);assert.equal(f.store.get('rooms/OUTCOME').movementState.movementSpent,before);assert.equal(f.effects().length,1);}
 const f=await standingFixture();f.token().visibility='dm';await assert.rejects(submitStandingRequest({...f.deps,tokenId:'target'}),/private DM controls/);assert.equal(f.victim().combat.standRequests,undefined);
});


test('standing uses the currently verified aura speed instead of a stale normal movement budget',async()=>{
 const {submitStandingRequest,resolveStandingRequest}=await import('../combat/standingPersistence.js');const f=await standingFixture();
 Object.assign(f.store.get('rooms/OUTCOME/tokens/caster'),{x:20,y:50});f.caster().combat.concentration={spellId:'spirit-guardians',startedAtMillis:1};f.caster().combat.spellAreas=[{id:'guardian-zone',spellId:'spirit-guardians',spellName:'Spirit Guardians',status:'active',sourceTokenId:'caster',sceneId:'',floorId:'',createdAtMillis:1,concentrationStartedAtMillis:1,expiresAtWorldTime:700,area:{shape:'ellipse',x:20,y:50,radiusX:20,radiusY:20,halfTokenX:0,halfTokenY:0}}];
 const areaSources=[{kind:'characters',id:'source'}],submitted=await submitStandingRequest({...f.deps,areaSources,tokenId:'target',requestId:'aura-stand'}),result=await resolveStandingRequest({...f.deps,areaSources,sourceKind:'characters',sourceActorId:'victim',directRequest:submitted.request});assert.equal(result.request.cost,7);assert.equal(f.store.get('rooms/OUTCOME').movementState.baseSpeed,15);assert.equal(f.store.get('rooms/OUTCOME').movementState.movementRemaining,8);
});


test('Bless and Bane apply their own timed dice, gate Bane on the save, and scale creature counts',async()=>{
 const {getPresetTargetCount}=await import('../spells/spellBehaviorPresets.js');
 for(const id of ['bless','bane']){const f=fixture(makeRequest(id),{retry:true});await f.apply();assert.equal(f.effects().length,1);assert.equal(f.effects()[0].modifiers.length,2);assert.equal(f.effects()[0].modifiers[0].mode,id==='bless'?'bonus':'penalty');assert.equal(f.effects()[0].duration.expiresAtWorldTime,160);assert.equal(getPresetTargetCount(spell(id),1),3);assert.equal(getPresetTargetCount(spell(id),4),6);assert.match(normalizeEffectInstance(f.effects()[0]).spell.concentrationActorKey,/characters:source/);}
 const saved=fixture(makeRequest('bane'));await saved.apply({decisions:{target:{outcome:'saved'}}});assert.equal(saved.effects().length,0);
});

test('extra dice choose one potent copy per spell and preserve independent bonus and penalty dice',async()=>{
 const {getRollDiceModifiers:g,createRollDiceRecorder:r,resolveRollDice:total,validRecordedRollDice:v}=await import('../combat/rollDiceModifiers.js');
 const e=(id,spellId,sides,mode='bonus',createdAtMillis=1)=>({id,name:spellId,createdAtMillis,spell:{id:spellId},modifiers:[{kind:'attack-roll-die',mode,value:sides}]});const effects=[e('older','bless',4),e('newer','bless',4,'bonus',2),e('small','bless',2,'bonus',3),e('bane','bane',4,'penalty')],chosen=g(effects,'attack-roll-die');assert.deepEqual(chosen.map(d=>d.effectId),['bane','newer']);let draws=0;const record=r(()=>{draws++;return .5;}),dice=record(chosen);assert.equal(total(chosen,dice),0);assert.deepEqual(record([...chosen]),dice);assert.equal(draws,2);const renamed=record(chosen.map(d=>({...d,name:'Renamed effect'})));assert.equal(draws,2);assert.equal(renamed[0].name,'Renamed effect');assert.deepEqual(renamed.map(d=>d.roll),dice.map(d=>d.roll));assert(v(dice));assert.equal(v([{...dice[0],roll:5}]),false);assert.equal(v([dice[0],dice[0]]),false);assert.throws(()=>total(chosen,[]),/current extra-die/);assert.equal(g(effects,'saving-throw-die').length,0);
});

test('a recorded weapon attack saves Bless once across retries, includes its die in the total, and retains natural attack rules',async()=>{
 const {recordAttackRoll}=await import('../combat/attackRollPersistence.js'),{createWeaponAttackRequest}=await import('../combat/weaponAttackRequests.js'),{validSavedAttackRolls,resolveAttackRoll,getAttackRollContext}=await import('../combat/attackRolls.js');const f=fixture(makeRequest('bless'),{retry:true});await f.apply();f.store.get('rooms/OUTCOME/tokens/caster').armorClass=14;
 const request=createWeaponAttackRequest({id:'blessed-weapon',action:{kind:'weapon',id:'sword',raw:{name:'Sword',attackBonus:0}},casterToken:{id:'target'},targetIds:['caster'],tokens:[{id:'caster',linkedCharacterId:'source'}]});f.victim().combat.spellOutcomes=[request];let draws=0;const args={...f.deps,sourceActorId:'victim',requestId:request.id,unitId:'caster',random:()=>{draws++;return .5;}};const result=await recordAttackRoll(args);assert.equal(draws,3);assert.equal(result.roll.total,14);assert.equal(result.roll.outcome,'hit');assert.equal(result.roll.extraDice[0].roll,3);assert.match(result.roll.notes.join(' '),/Bless d4: \+3/);assert(validSavedAttackRolls({caster:result.roll},['caster']));assert.equal(validSavedAttackRolls({caster:{...result.roll,total:99}},['caster']),false);assert.deepEqual((await recordAttackRoll({...args,random:()=>0})).roll,result.roll);assert.equal(f.effects().length,1);
 const context=getAttackRollContext({targetToken:{armorClass:1}});assert.equal(resolveAttackRoll({dice:[1,20],bonus:100,context}).outcome,'miss');
});

test('saving throw extra dice persist separately, affect the saved outcome, and never overturn automatic failure',async()=>{
 const {recordSavingThrow}=await import('../combat/savingThrowPersistence.js'),{validSavedSavingThrows}=await import('../combat/savingThrows.js');const f=fixture(makeRequest('fireball'),{retry:true});const effect=normalizeEffectInstance({id:'save-blessing',definitionId:'spell-buff',name:'Bless',type:'buff',roomCode:'OUTCOME',sourceId:'caster',targetTokenId:'target',targetCharacterId:'victim',duration:{mode:'until-removed'},modifiers:[{kind:'saving-throw-die',mode:'bonus',value:4}],spell:{id:'bless',targetActorKey:'characters:victim'}});f.store.set('rooms/OUTCOME/effects/save-blessing',effect);f.victim().combat.effectConditions={'save-blessing':'spell-buff'};let draws=0;const result=await recordSavingThrow({...f.deps,targetId:'target',options:{bonus:2},random:()=>{draws++;return .5;}});assert.equal(draws,3);assert.equal(result.roll.total,16);assert.equal(result.roll.outcome,'saved');assert.equal(result.roll.extraDice[0].roll,3);assert(validSavedSavingThrows({target:result.roll},['target']));assert.equal(validSavedSavingThrows({target:{...result.roll,extraDice:[{...result.roll.extraDice[0],sign:0}]}},['target']),false);
 const stopped=fixture(makeRequest('fireball'),{retry:true});stopped.victim().combat.conditions=['paralyzed'];stopped.store.set('rooms/OUTCOME/effects/save-blessing',effect);stopped.victim().combat.effectConditions={'save-blessing':'spell-buff'};draws=0;const failed=await recordSavingThrow({...stopped.deps,targetId:'target',options:{bonus:2},random:()=>{draws++;return .5;}});assert.equal(failed.roll.mode,'automatic-failure');assert.equal(failed.roll.extraDice,undefined);assert.equal(draws,2);
});


test('external attacks and saves require acknowledgment of extra dice and keep their effects active',async()=>{
 const {createWeaponAttackRequest}=await import('../combat/weaponAttackRequests.js');const f=fixture(makeRequest('bless'));await f.apply();const request=createWeaponAttackRequest({id:'external-blessed',action:{kind:'weapon',id:'sword',raw:{name:'Sword',attackBonus:2}},casterToken:{id:'target'},targetIds:['caster'],tokens:[{id:'caster',linkedCharacterId:'source'}]});f.victim().combat.spellOutcomes=[request];const args={...f.deps,sourceActorId:'victim',requestId:request.id,decisions:{caster:{outcome:'miss'}}};await assert.rejects(applySpellOutcome(args),/extra-die effects/);await applySpellOutcome({...args,decisions:{caster:{outcome:'miss',acknowledgeModifiers:true}}});assert.equal(f.effects().length,1);assert.match(f.victim().combat.spellOutcomes[0].attackRolls.caster.notes.join(' '),/acknowledged Bless/);
 const r=makeRequest('fireball'),effect={id:'bless-die',name:'Bless',modifiers:[{kind:'saving-throw-die',mode:'bonus',value:4}],spell:{id:'bless'}};assert.throws(()=>getSpellTargetAmounts(r,'target',{target:{outcome:'saved'}},{},{},{effects:[effect]}),/external saving throw/);const result=getSpellTargetAmounts(r,'target',{target:{outcome:'saved',acknowledgeSaveModifiers:true}},{},{},{effects:[effect]});assert.match(result.results[0].saveRuleNote,/acknowledged Bless d4/);
});


test('extra-die records remain bounded and readable with many distinct effects',async()=>{
 const {getRollDiceModifiers:g,createRollDiceRecorder:r}=await import('../combat/rollDiceModifiers.js'),{getSavingThrowContext:c,resolveSavingThrow:s,validSavedSavingThrows:v}=await import('../combat/savingThrows.js'),{normalizeEffectModifier:n}=await import('../effects/effectModel.js');const effects=Array.from({length:24},(_,i)=>({id:'die-'+i,name:'Long effect name '.repeat(7),modifiers:[{kind:'saving-throw-die',mode:'bonus',value:4}]})),context=c({ability:'wis',bonus:0,effects}),extraDice=r(()=>.5)(context.bonusDice),roll=s({dice:[1,20],dc:50,context,extraDice});assert.equal(roll.total,73);assert(v({target:roll},['target']));assert(roll.notes.every(note=>note.length<=1000));assert.throws(()=>g([...effects,{...effects[0],id:'one-too-many'}],'saving-throw-die'),/Too many/);assert.equal(n({kind:'attack-roll-die',mode:'set',value:4}),null);assert.equal(n({kind:'saving-throw-die',mode:'bonus',value:4,ability:'fire'}),null);
});


async function reactionFixture({armorClass=12}={}){
 const f=fixture(makeRequest('guiding-bolt'),{retry:true,targetOverrides:{ownerUid:'player'}});f.store.get('rooms/OUTCOME').worldTime=100;f.store.get('rooms/OUTCOME/tokens/caster').id='caster';f.token().id='target';f.token().armorClass=armorClass;const {recordAttackRoll}=await import('../combat/attackRollPersistence.js');await recordAttackRoll({...f.deps,unitId:'target',options:{nearbyThreat:false},random:()=>.5});return f;
}
test('saved reaction windows pause HP resolution, accept only an owner response, and resume without rerolling',async()=>{
 const {openAttackReactionWindow:open,submitReactionChoice:submit,resolveReactionWindow:resolve}=await import('../combat/reactionWindowPersistence.js');const f=await reactionFixture(),args={...f.deps,unitId:'target',windowId:'hit-window'},created=await open(args);assert.equal(created.window.status,'open');assert.equal((await open(args)).alreadyOpen,true);await assert.rejects(f.apply({decisions:{}}),/paused for a reaction/);assert.equal(f.victim().combat.currentHp,40);
 await assert.rejects(submit({...f.deps,userUid:'intruder',windowId:'hit-window'}),/do not own/);const choice=await submit({...f.deps,userUid:'player',windowId:'hit-window',choiceId:'pass-1'});assert.equal((await submit({...f.deps,userUid:'player',windowId:'hit-window',choiceId:'duplicate'})).alreadySubmitted,true);const before=structuredClone(f.caster().combat.spellOutcomes[0].attackRolls.target);await assert.rejects(resolve({...f.deps,userUid:'player',windowId:'hit-window',choiceId:choice.choice.id}),/Only the current room DM/);await resolve({...f.deps,windowId:'hit-window',choiceId:choice.choice.id});assert.deepEqual(f.caster().combat.spellOutcomes[0].attackRolls.target,before);await f.apply({decisions:{}});assert(f.victim().combat.currentHp<40);assert.equal((await resolve({...f.deps,windowId:'hit-window'})).alreadyResolved,true);
});
test('a recorded defense adjustment recalculates the saved attack, records its reason and leaves its dice intact',async()=>{
 const {openAttackReactionWindow:open,resolveReactionWindow:resolve}=await import('../combat/reactionWindowPersistence.js');const f=await reactionFixture(),before=structuredClone(f.caster().combat.spellOutcomes[0].attackRolls.target);await open({...f.deps,unitId:'target',windowId:'defense-window'});await resolve({...f.deps,windowId:'defense-window',decision:'manual',reason:'Shield resolved by the DM; resulting armor class confirmed.',adjustment:{armorClass:25}});const after=f.caster().combat.spellOutcomes[0].attackRolls.target;assert.deepEqual(after.dice,before.dice);assert.equal(after.total,before.total);assert.equal(after.outcome,'miss');assert.equal(after.armorClass,25);await assert.rejects(f.apply({decisions:{target:{outcome:'hit'}}}),/reaction changed this attack outcome/);await f.apply({decisions:{}});assert.equal(f.victim().combat.currentHp,40);assert.match(after.notes.join(' '),/Reaction adjustment/);
});
test('cancelled or stale reaction intent spends nothing, private tokens never open a shared pause, and dismissal closes it',async()=>{
 const {openAttackReactionWindow:open,submitReactionChoice:submit,cancelReactionChoice:cancel,resolveReactionWindow:resolve}=await import('../combat/reactionWindowPersistence.js');let f=await reactionFixture();await open({...f.deps,unitId:'target',windowId:'cancel-window'});await submit({...f.deps,userUid:'player',windowId:'cancel-window',choiceId:'cancel-intent',decision:'request',message:'Use a defensive reaction'});await cancel({...f.deps,userUid:'player',sourceActorId:'victim',choiceId:'cancel-intent'});assert.equal((await resolve({...f.deps,windowId:'cancel-window',choiceId:'cancel-intent'})).alreadyResolved,true);await assert.rejects(f.apply({decisions:{}}),/paused/);await f.apply({dismiss:true});assert.equal(f.store.get('rooms/OUTCOME').reactionWindows[0].status,'cancelled');assert.equal(f.victim().combat.currentHp,40);
 f=await reactionFixture();f.token().visibility='dm';await assert.rejects(open({...f.deps,unitId:'target'}),/Private reactions/);assert.equal(f.store.get('rooms/OUTCOME').reactionWindows,undefined);
 f=await reactionFixture();await open({...f.deps,unitId:'target',windowId:'stale-window'});f.token().floorId='different-floor';const result=await resolve({...f.deps,windowId:'stale-window'});assert.equal(result.window.status,'expired');assert.equal(f.victim().combat.currentHp,40);
});
test('reaction adjustments preserve natural criticals and require an explicit outcome for external rolls',async()=>{
 const {recalculateReactionAttack:r}=await import('../combat/reactionWindows.js');const roll={dice:[20,1],natural:20,bonus:2,total:22,mode:'normal',outcome:'critical',armorClass:12,notes:[]};assert.equal(r(roll,{armorClass:30,reason:'A defense increased armor class.'}).outcome,'critical');assert.throws(()=>r({...roll,external:true},{armorClass:30,reason:'External attack.'}),/new outcome/);assert.equal(r({...roll,external:true},{externalOutcome:'miss',reason:'DM confirmed the external attack now misses.'}).outcome,'miss');assert.throws(()=>r(roll,{armorClass:20,reason:''}),/reason/);
});


async function defenseFixture(){
 const f=await reactionFixture({armorClass:15});f.victim().magic={knownSpellIds:['shield'],slots:{1:2}};const room=f.store.get('rooms/OUTCOME');room.initiativeState={combatActive:true,roundNumber:1,turnCounter:1,currentCombatantId:'caster',initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]};const {advanceSpellTurns}=await import('../combat/spellTurnClock.js');room.spellTurns=advanceSpellTurns(null,{},room.initiativeState,{toToken:{id:'caster',linkedCharacterId:'source'},participants:{caster:'characters:source',target:'characters:victim'}});const {openAttackReactionWindow}=await import('../combat/reactionWindowPersistence.js');await openAttackReactionWindow({...f.deps,unitId:'target',windowId:'shield-hit'});return f;
}
test('a defensive reaction spends one selected spell use and reaction, creates Shield, and recalculates the original hit atomically',async()=>{
 const {getReactionDefenseOptions}=await import('../combat/reactionDefenses.js'),{resolveReactionDefense:resolve}=await import('../combat/reactionDefensePersistence.js');const f=await defenseFixture();f.victim().combat.longCasting={id:'timed',mode:'elapsed',status:'casting'};f.victim().combat.concentration={spellId:'casting:timed',startedAtMillis:4};const option=getReactionDefenseOptions({actor:f.victim(),kind:'characters',token:f.token()})[0];assert(option);const before=structuredClone(f.caster().combat.spellOutcomes[0].attackRolls.target),result=await resolve({...f.deps,windowId:'shield-hit',optionKey:option.key});assert.equal(result.roll.outcome,'miss');assert.deepEqual(result.roll.dice,before.dice);assert.equal(result.roll.total,before.total);assert.equal(result.roll.armorClass,20);assert.equal(f.victim().magic.slotUsage.normal[1],1);assert.equal(f.store.get('rooms/OUTCOME/combatTurns/target').reactionAvailable,false);assert.equal(f.victim().combat.longCasting.status,'casting');assert.equal(f.victim().combat.concentration.spellId,'casting:timed');assert.equal(f.effects().length,1);await f.apply({decisions:{}});assert.equal(f.victim().combat.currentHp,40);assert.equal((await resolve({...f.deps,windowId:'shield-hit',optionKey:option.key})).alreadyResolved,true);assert.equal(f.victim().magic.slotUsage.normal[1],1);
 const room=f.store.get('rooms/OUTCOME'),{advanceSpellTurns}=await import('../combat/spellTurnClock.js'),next={...room.initiativeState,turnCounter:2,currentCombatantId:'target'};room.spellTurns=advanceSpellTurns(room.spellTurns,room.initiativeState,next,{fromToken:{id:'caster',linkedCharacterId:'source'},toToken:{id:'target',linkedCharacterId:'victim'},participants:room.spellTurns.participants});room.initiativeState=next;assert.equal(getEffectExpirationReason(normalizeEffectInstance(f.effects()[0]),{initiative:next,worldTime:100,spellTurns:room.spellTurns}),'turn-duration-expired');
});
test('a player can request a canonical defensive resource but cannot authorize it or forge the selected spell',async()=>{
 const {getReactionDefenseOptions}=await import('../combat/reactionDefenses.js'),{resolveReactionDefense:resolve}=await import('../combat/reactionDefensePersistence.js'),{submitReactionChoice}=await import('../combat/reactionWindowPersistence.js');const f=await defenseFixture(),option=getReactionDefenseOptions({actor:f.victim(),kind:'characters',token:f.token()})[0];await submitReactionChoice({...f.deps,userUid:'player',windowId:'shield-hit',decision:'cast-defense',optionKey:option.key,choiceId:'shield-choice'});await assert.rejects(resolve({...f.deps,userUid:'player',windowId:'shield-hit',optionKey:option.key,choiceId:'shield-choice'}),/Only the current room DM/);await assert.rejects(resolve({...f.deps,windowId:'shield-hit',optionKey:'forged-resource',choiceId:'shield-choice'}),/selected resource changed/);assert.equal(f.victim().magic.slotUsage,undefined);await resolve({...f.deps,windowId:'shield-hit',optionKey:option.key,choiceId:'shield-choice'});assert.equal(f.victim().combat.reactionChoices[0].status,'resolved');
});
test('defensive reactions recheck restrictions, slots, initiative and armor changes without partial payment',async()=>{
 const {getReactionDefenseOptions}=await import('../combat/reactionDefenses.js'),{resolveReactionDefense:resolve}=await import('../combat/reactionDefensePersistence.js');for(const changed of ['reaction','slots','condition','armor','turn']){const f=await defenseFixture(),option=getReactionDefenseOptions({actor:f.victim(),kind:'characters',token:f.token()})[0];if(changed==='reaction')f.store.set('rooms/OUTCOME/combatTurns/target',{combatActive:true,tokenId:'target',reactionAvailable:false,turnKey:'reaction:1:1:target'});if(changed==='slots')f.victim().magic.slotUsage={normal:{1:2}};if(changed==='condition')f.victim().combat.conditions=['incapacitated'];if(changed==='armor')f.token().armorClass=18;if(changed==='turn')f.store.get('rooms/OUTCOME').initiativeState.turnCounter++;const before=structuredClone([...f.store]);await assert.rejects(resolve({...f.deps,windowId:'shield-hit',optionKey:option.key}));assert.deepEqual([...f.store],before);}
});


test('a monster defensive spell uses its own entry and shared pool in the same saved reaction transaction',async()=>{
 const f=await defenseFixture(),{openAttackReactionWindow}=await import('../combat/reactionWindowPersistence.js'),{getReactionDefenseOptions}=await import('../combat/reactionDefenses.js'),{resolveReactionDefense}=await import('../combat/reactionDefensePersistence.js');delete f.token().linkedCharacterId;f.token().linkedMonsterId='defender-mage';f.caster().combat.spellOutcomes[0].targets[0].characterId='';f.caster().combat.spellOutcomes[0].targets[0].monsterId='defender-mage';const mage={roomCode:'OUTCOME',ownerUid:'dm',revision:1,spellcasting:{enabled:true,slotPools:{1:{maximum:2,used:0}},spells:[{id:'monster-shield',source:'library',sourceId:'shield',name:'Shield',level:1,range:'Self',castingTime:'1 reaction',usage:'slot'}]}};f.store.set('rooms/OUTCOME/monsters/defender-mage',mage);f.store.get('rooms/OUTCOME').reactionWindows=[];{const room=f.store.get('rooms/OUTCOME'),{advanceSpellTurns}=await import('../combat/spellTurnClock.js');room.spellTurns=advanceSpellTurns(null,{},room.initiativeState,{toToken:{...f.store.get('rooms/OUTCOME/tokens/'+room.initiativeState.currentCombatantId),id:room.initiativeState.currentCombatantId},participants:{caster:'characters:source',target:'monsters:defender-mage'}});}await openAttackReactionWindow({...f.deps,unitId:'target',windowId:'monster-shield'});const option=getReactionDefenseOptions({actor:mage,kind:'monsters',token:f.token()})[0];assert(option);await resolveReactionDefense({...f.deps,windowId:'monster-shield',optionKey:option.key});const saved=f.store.get('rooms/OUTCOME/monsters/defender-mage');assert.equal(saved.spellcasting.slotPools[1].used,1);assert.equal(saved.magic,undefined);assert.equal(f.caster().combat.spellOutcomes[0].attackRolls.target.outcome,'miss');
});


test('reaction defenses retain canonical feat free-use mirrors and spend an explicitly selected Pact slot separately',async()=>{
 const {getReactionDefenseOptions}=await import('../combat/reactionDefenses.js'),{resolveReactionDefense}=await import('../combat/reactionDefensePersistence.js');let f=await defenseFixture();f.victim().magic={spellSourceModelVersion:3,spellSources:[{sourceId:'feat:ward',sourceType:'feat',sourceName:'Ward Training',featId:'ward-training',selectedSpellIds:['shield'],canUseSpellSlots:false,spellRecords:[{spellId:'shield',maximumUses:1,currentUses:1,canUseSpellSlots:false,recharge:'longRest'}]}],slots:{1:2},slotUsage:{normal:{1:0}}};f.victim().featMechanics={customUntouched:true};let option=getReactionDefenseOptions({actor:f.victim(),kind:'characters',token:f.token()}).find(o=>o.selection.kind==='special');assert(option);await resolveReactionDefense({...f.deps,windowId:'shield-hit',optionKey:option.key});assert.equal(f.victim().magic.spellSources[0].spellRecords[0].currentUses,0);assert.equal(f.victim().magic.slotUsage.normal[1],0);assert.equal(f.victim().featMechanics.customUntouched,true);assert.equal(f.victim().featMechanics.spellcasting.length,1);
 f=await defenseFixture();f.victim().magic.pactMagicSources=[{classEntryId:'warlock-main',className:'Warlock',slotLevel:1,maximumUses:1}];option=getReactionDefenseOptions({actor:f.victim(),kind:'characters',token:f.token()}).find(o=>o.selection.kind==='pact');assert(option);await resolveReactionDefense({...f.deps,windowId:'shield-hit',optionKey:option.key});assert.equal(f.victim().magic.slotUsage.pactSources['warlock-main'],1);assert.equal(f.victim().magic.slotUsage.normal?.[1]||0,0);
});

async function wardFixture(){
 const f=await defenseFixture();f.store.get('rooms/OUTCOME').reactionWindows=[];
 const targets=[{id:'target',linkedCharacterId:'victim'},{id:'alias',linkedCharacterId:'victim'},{id:'other',linkedCharacterId:'other'}],r=makeRequest('magic-missile',{tokens:targets,target:{affectedTokens:targets,projectiles:targets.map(t=>({targetId:t.id,damage:'1d4 + 1 force',label:'Dart'}))}});
 f.caster().combat.spellOutcomes=[r];f.store.set('rooms/OUTCOME/tokens/alias',{linkedCharacterId:'victim',currentHp:40,maxHp:40});f.store.set('rooms/OUTCOME/tokens/other',{linkedCharacterId:'other',currentHp:40,maxHp:40});f.store.set('rooms/OUTCOME/characters/other',{ownerUid:'other',roomCode:'OUTCOME',revision:1,combat:{currentHp:40,maxHp:40}});
 const {openAttackReactionWindow}=await import('../combat/reactionWindowPersistence.js');await openAttackReactionWindow({...f.deps,unitId:'target',windowId:'shield-ward'});return f;
}
test('Shield wards every automatic dart aimed at one creature, including linked token aliases, while other targets take damage',async()=>{
 const f=await wardFixture(),{getReactionDefenseOptions}=await import('../combat/reactionDefenses.js'),{resolveReactionDefense}=await import('../combat/reactionDefensePersistence.js');await assert.rejects(f.apply({decisions:{}}),/paused/);const option=getReactionDefenseOptions({actor:f.victim(),kind:'characters',token:f.token()})[0];await resolveReactionDefense({...f.deps,windowId:'shield-ward',optionKey:option.key});await f.apply({decisions:{}});assert.equal(f.victim().combat.currentHp,40);assert.equal(f.victim().combat.temporaryHp,5);assert.equal(f.store.get('rooms/OUTCOME/characters/other').combat.currentHp,36);const results=f.caster().combat.spellOutcomes[0].results;assert.equal(results[0].damage,0);assert.equal(results[1].damage,0);assert.equal(results[2].damage,4);assert.match(results[0].notes,/Shield negated all projectiles/);assert.deepEqual(normalizeEffectInstance(f.effects()[0]).spell.wardTags,['force-darts']);
});
test('an active Shield wards later missiles without payment, expires on the actual next turn, and a saved interruption survives delayed application',async()=>{
 const f=await wardFixture(),{getReactionDefenseOptions}=await import('../combat/reactionDefenses.js'),{resolveReactionDefense}=await import('../combat/reactionDefensePersistence.js'),{advanceSpellTurns}=await import('../combat/spellTurnClock.js');const option=getReactionDefenseOptions({actor:f.victim(),kind:'characters',token:f.token()})[0];await resolveReactionDefense({...f.deps,windowId:'shield-ward',optionKey:option.key});const room=f.store.get('rooms/OUTCOME'),request=f.caster().combat.spellOutcomes[0],later={...structuredClone(request),id:'later-darts'};f.caster().combat.spellOutcomes.push(later);await f.apply({requestId:later.id,decisions:{}});assert.equal(f.victim().magic.slotUsage.normal[1],1);assert.equal(f.victim().combat.currentHp,40);
 const previous=room.initiativeState;room.initiativeState={...previous,turnCounter:2,currentCombatantId:'target'};room.spellTurns=advanceSpellTurns(room.spellTurns,previous,room.initiativeState,{fromToken:{id:'caster',linkedCharacterId:'source'},toToken:{id:'target',linkedCharacterId:'victim'}});await f.apply({decisions:{}});assert.equal(f.victim().combat.currentHp,40);assert.match(f.caster().combat.spellOutcomes[0].results[0].notes,/Shield negated/);
 const third={...structuredClone(request),id:'unprotected-darts'};f.caster().combat.spellOutcomes.push(third);await assert.rejects(f.apply({requestId:third.id,decisions:{}}),/paused for a defensive reaction/);const renewed=f.store.get('rooms/OUTCOME').reactionWindows.find(w=>w.requestId===third.id&&w.status==='open');const {resolveReactionWindow}=await import('../combat/reactionWindowPersistence.js');await resolveReactionWindow({...f.deps,windowId:renewed.id});await f.apply({requestId:third.id,decisions:{}});assert.equal(f.victim().combat.temporaryHp,0);assert.equal(f.victim().combat.currentHp,37);
});
test('a changed projectile allocation invalidates its saved ward and no resource is spent',async()=>{
 const f=await wardFixture(),{getReactionDefenseOptions}=await import('../combat/reactionDefenses.js'),{resolveReactionDefense}=await import('../combat/reactionDefensePersistence.js');f.caster().combat.spellOutcomes[0].units[0].damage[0].total++;const before=clone([...f.store]),option=getReactionDefenseOptions({actor:f.victim(),kind:'characters',token:f.token()})[0];await assert.rejects(resolveReactionDefense({...f.deps,windowId:'shield-ward',optionKey:option.key}),/changed/);assert.deepEqual([...f.store],before);
});

test('fresh DM checks automatically pause known defenses, deduplicate retries, and never let the apply button bypass the pause',async()=>{
 const f=await defenseFixture(),{offerAvailableDefenseWindows:offer}=await import('../combat/reactionOpportunities.js'),{resolveReactionWindow}=await import('../combat/reactionWindowPersistence.js');f.store.get('rooms/OUTCOME').reactionWindows=[];const before=clone(f.caster().combat.spellOutcomes[0].attackRolls.target);await assert.rejects(f.apply({decisions:{}}),/paused for a defensive reaction/);const windows=f.store.get('rooms/OUTCOME').reactionWindows;assert.equal(windows.length,1);assert.equal((await offer(f.deps)).opened,0);assert.equal(f.victim().magic.slotUsage,undefined);await assert.rejects(offer({...f.deps,userUid:'player'}),/Only the current room DM/);await resolveReactionWindow({...f.deps,windowId:windows[0].id});await f.apply({decisions:{}});assert.deepEqual(f.caster().combat.spellOutcomes[0].attackRolls.target,before);
});
test('Shield recalculates every already-recorded projectile hit on its creature without rerolling or spending twice',async()=>{
 const f=await defenseFixture(),{openAttackReactionWindow:open}=await import('../combat/reactionWindowPersistence.js'),{getReactionDefenseOptions}=await import('../combat/reactionDefenses.js'),{resolveReactionDefense}=await import('../combat/reactionDefensePersistence.js'),{recordAttackRoll}=await import('../combat/attackRollPersistence.js');f.store.get('rooms/OUTCOME').reactionWindows=[];const r=makeRequest('scorching-ray',{target:{affectedTokens:[{id:'target'}],projectiles:Array.from({length:3},()=>({targetId:'target',damage:'2d6 fire',label:'Ray'}))}});f.caster().combat.spellOutcomes=[r];for(const unit of r.units)await recordAttackRoll({...f.deps,unitId:unit.id,options:{nearbyThreat:false},random:()=>.5});const rolls=clone(f.caster().combat.spellOutcomes[0].attackRolls);await open({...f.deps,unitId:'projectile-0',windowId:'ray-shield'});const option=getReactionDefenseOptions({actor:f.victim(),kind:'characters',token:f.token()})[0];await resolveReactionDefense({...f.deps,windowId:'ray-shield',optionKey:option.key});const saved=f.caster().combat.spellOutcomes[0];assert.deepEqual(Object.values(saved.attackRolls).map(r=>r.outcome),['miss','miss','miss']);for(const [id,roll] of Object.entries(saved.attackRolls))assert.deepEqual(roll.dice,rolls[id].dice);assert.equal(f.victim().magic.slotUsage.normal[1],1);await f.apply({decisions:{}});assert.equal(f.victim().combat.currentHp,40);
});

test('externally rolled hits have an explicit saved event before Shield can spend a resource, and unrecorded hits cannot bypass its opportunity',async()=>{
 const f=await defenseFixture(),{recordAttackRoll}=await import('../combat/attackRollPersistence.js'),{getReactionDefenseOptions}=await import('../combat/reactionDefenses.js'),{resolveReactionDefense}=await import('../combat/reactionDefensePersistence.js');f.store.get('rooms/OUTCOME').reactionWindows=[];delete f.caster().combat.spellOutcomes[0].attackRolls;const before=clone([...f.store]);await assert.rejects(f.apply({decisions:{target:{outcome:'hit'}}}),/Record this external hit/);assert.deepEqual([...f.store],before);const external=await recordAttackRoll({...f.deps,unitId:'target',options:{externalOutcome:'hit'},random:()=>{throw new Error('No dice should be invented.');}});assert.equal(external.roll.total,null);await assert.rejects(f.apply({decisions:{}}),/paused/);const window=f.store.get('rooms/OUTCOME').reactionWindows[0],option=getReactionDefenseOptions({actor:f.victim(),kind:'characters',token:f.token()})[0];const paused=clone([...f.store]);await assert.rejects(resolveReactionDefense({...f.deps,windowId:window.id,optionKey:option.key}),/new outcome/);assert.deepEqual([...f.store],paused);await resolveReactionDefense({...f.deps,windowId:window.id,optionKey:option.key,externalOutcome:'miss'});assert.equal(f.caster().combat.spellOutcomes[0].attackRolls.target.total,null);await f.apply({decisions:{}});assert.equal(f.victim().combat.currentHp,40);
});

test('unapplied reaction receipts are never evicted by unrelated reactions and completed casts retain their receipt copy',async()=>{
 const {addReactionWindow}=await import('../combat/reactionWindows.js'),{resolveReactionWindow}=await import('../combat/reactionWindowPersistence.js');const f=await defenseFixture();let room=f.store.get('rooms/OUTCOME');const base=room.reactionWindows[0];room.reactionWindows=Array.from({length:48},(_,i)=>({...base,id:'unapplied-'+i,status:'closed'}));assert.throws(()=>addReactionWindow(room,{...base,id:'new'}),/saved defenses have been kept/);assert.equal(room.reactionWindows.length,48);room.reactionWindows=[base];await resolveReactionWindow({...f.deps,windowId:base.id});await f.apply({decisions:{}});room=f.store.get('rooms/OUTCOME');assert.equal(room.reactionWindows[0].archived,true);assert.equal(f.caster().combat.spellOutcomes[0].reactions[0].resolution.decision,'pass');const extra=addReactionWindow({...room,reactionWindows:Array.from({length:40},(_,i)=>({...base,id:'archived-'+i,status:'closed',archived:true}))},{...base,id:'later'});assert.equal(extra.rows.length,17);
});

test('legacy saved built-in darts without a ward tag still use the data recipe without rewriting their rolls',async()=>{
 const f=await wardFixture();f.store.get('rooms/OUTCOME').reactionWindows=[];const r=f.caster().combat.spellOutcomes[0];delete r.rules.wardTag;const units=clone(r.units),{offerAvailableDefenseWindows}=await import('../combat/reactionOpportunities.js'),{getReactionDefenseOptions}=await import('../combat/reactionDefenses.js'),{resolveReactionDefense}=await import('../combat/reactionDefensePersistence.js');assert.equal((await offerAvailableDefenseWindows(f.deps)).opened,1);const w=f.store.get('rooms/OUTCOME').reactionWindows[0],option=getReactionDefenseOptions({actor:f.victim(),kind:'characters',token:f.token()})[0];await resolveReactionDefense({...f.deps,windowId:w.id,optionKey:option.key});await f.apply({decisions:{}});assert.deepEqual(f.caster().combat.spellOutcomes[0].units,units);assert.equal(f.victim().combat.currentHp,40);assert.equal(f.caster().combat.spellOutcomes[0].rules.wardTag,undefined);
});

test('an independently named defensive copy uses its own validated profile, spell identity and canonical resource',async()=>{
 const f=await defenseFixture(),{createIndependentSpellCopy}=await import('../spells/spellCreator.js'),{getReactionDefenseOptions}=await import('../combat/reactionDefenses.js'),{resolveReactionDefense}=await import('../combat/reactionDefensePersistence.js');const custom=createIndependentSpellCopy(spell('shield'));custom.id='silver-aegis';custom.name='Silver Aegis';custom.behavior.params.reactionDefense.armorClassBonus=3;f.victim().magic.knownSpellIds.push(custom.id);f.victim().magic.customSpells=[custom];const options=getReactionDefenseOptions({actor:f.victim(),kind:'characters',token:f.token()}),option=options.find(o=>o.spell.id===custom.id);assert(option);await resolveReactionDefense({...f.deps,windowId:'shield-hit',optionKey:option.key});assert.equal(f.caster().combat.spellOutcomes[0].attackRolls.target.armorClass,18);assert.equal(normalizeEffectInstance(f.effects()[0]).spell.id,custom.id);assert.equal(f.victim().magic.slotUsage.normal[1],1);
});

async function pushFixture(){const request=makeRequest('thunderwave',{mapId:'push-map',casterToken:{id:'caster',x:40,y:50,sizeCategory:'medium'},areaMetrics:{width:1000,height:1000,tokenPixels:50,pixelsPerSquare:50,feetPerSquare:5}}),f=fixture(request,{retry:true,targetOverrides:{x:50,y:50,sizeCategory:'medium'}});f.store.get('rooms/OUTCOME').currentMap={id:'push-map'};f.store.get('rooms/OUTCOME').movementState={movementSpent:15,movementRemaining:15,activeTokenId:'target'};const decision={outcome:'failed-save',forcedMoveAction:'move',forcedMoveConfirmed:true,forcedMoveSnapshot:{from:{x:50,y:50,elevation:0},to:{x:60,y:50,elevation:0},formId:'',linkKey:'characters:victim',objectRefs:[]}};return {f,decision};}
test('Thunderwave damage and its confirmed push commit together once without spending turn movement',async()=>{
 const {f,decision}=await pushFixture(),ledger=clone(f.store.get('rooms/OUTCOME').movementState),before=clone([...f.store]);await assert.rejects(f.apply({decisions:{target:{outcome:'failed-save'}}}),/Preview and confirm/);assert.deepEqual([...f.store],before);await f.apply({decisions:{target:decision}});assert.equal(f.token().x,60);assert.equal(f.victim().combat.currentHp,35);assert.deepEqual(f.store.get('rooms/OUTCOME').movementState,ledger);assert.equal(f.caster().combat.spellOutcomes[0].results[0].forcedMovement.distanceFeet,10);assert.equal((await f.apply({decisions:{target:decision}})).alreadyApplied,true);assert.equal(f.token().x,60);
});
test('pushes recheck physical barriers, target positions and object revisions before either HP or position changes',async()=>{
 const {f,decision}=await pushFixture();f.store.set('rooms/OUTCOME/objects/door',{id:'door',mapId:'push-map',revision:1,type:'door',stateId:'closed',transform:{x:60,y:50,width:2,height:10,rotation:0}});decision.forcedMoveSnapshot.objectRefs=[{id:'door',collection:'objects',revision:1}];const original=clone([...f.store]);await assert.rejects(f.apply({decisions:{target:decision}}),/destination changed/);assert.deepEqual([...f.store],original);const {proposeSpellForcedMovement}=await import('../spells/spellForcedMovement.js'),capture=f.caster().combat.spellOutcomes[0].forcedMovement,proposal=proposeSpellForcedMovement({profile:capture.profile,origin:capture.origin,target:f.token(),scale:capture.scale,objects:[f.store.get('rooms/OUTCOME/objects/door')],context:{mapId:'push-map'}});decision.forcedMoveSnapshot.to=proposal.to;await f.apply({decisions:{target:decision}});assert(Math.abs(f.token().x-56.4999)<.001);
 const changed=await pushFixture();changed.f.token().x=51;const state=clone([...changed.f.store]);await assert.rejects(changed.f.apply({decisions:{target:changed.decision}}),/target moved/);assert.deepEqual([...changed.f.store],state);
});
test('successful saves do not push, immunity does not prevent failed-save movement, and legacy casts require a recorded DM choice',async()=>{
 let {f,decision}=await pushFixture();await f.apply({decisions:{target:{outcome:'saved'}}});assert.equal(f.token().x,50);
 ({f,decision}=await pushFixture());f.victim().damageImmunities=['thunder'];await f.apply({decisions:{target:decision}});assert.equal(f.token().x,60);assert.equal(f.victim().combat.currentHp,40);
 ({f}=await pushFixture());delete f.caster().combat.spellOutcomes[0].forcedMovement;await assert.rejects(f.apply({decisions:{target:{outcome:'failed-save',forcedMoveAction:'manual'}}}),/Record why/);await f.apply({decisions:{target:{outcome:'failed-save',forcedMoveAction:'manual',forcedMoveReason:'Legacy cast: the DM resolved its displacement on the map.'}}});assert.equal(f.token().x,50);assert.equal(f.victim().combat.currentHp,35);assert.equal(f.caster().combat.spellOutcomes[0].results[0].forcedMovement.status,'manual');
});


function attachCharmForAttack(f,{known=true,legacy=false,sourceTokenId='target',expired=false}={}){
 const actor=f.caster();actor.combat.effectConditions={...(actor.combat.effectConditions||{}),'charm-guard':'charmed'};const token=f.store.get('rooms/OUTCOME/tokens/caster');token.effectConditions={...(token.effectConditions||{}),'charm-guard':'charmed'};
 f.store.set('rooms/OUTCOME/effects/charm-guard',{id:'charm-guard',definitionId:'charmed',name:'Charmed',type:'condition',roomCode:'OUTCOME',sourceId:known?sourceTokenId:'',targetTokenId:'caster',targetCharacterId:'source',createdAtMillis:1,duration:expired?{mode:'world-time',value:1,unit:'seconds',expiresAtWorldTime:50}:{mode:'until-removed'},spell:{id:'charm-person',targetActorKey:'characters:source',...(!legacy&&known?{sourceActorKey:'characters:victim'}:{})}});
}

test('charmed attackers cannot record rolled or external attacks against their known charmer, and no state is consumed',async()=>{
 const {recordAttackRoll}=await import('../combat/attackRollPersistence.js');
 for(const options of [{},{rollMode:'normal'},{rollMode:'advantage'},{externalOutcome:'hit'},{externalOutcome:'miss'}]){
  const f=fixture(makeRequest('fire-bolt'));attachCharmForAttack(f);const before=clone([...f.store]);await assert.rejects(recordAttackRoll({...f.deps,unitId:'target',options:{...options,conditionReview:'This does not override a known source.'},random:()=>.5}),/cannot attack/);assert.deepEqual([...f.store],before);
 }
});

test('direct external outcome application cannot bypass a current charm restriction or change HP',async()=>{
 const f=fixture(makeRequest('fire-bolt'));attachCharmForAttack(f);const before=clone([...f.store]);await assert.rejects(f.apply(),/cannot attack/);assert.deepEqual([...f.store],before);
});

test('a missing charm source requires an explicit DM review for rolled and directly adjudicated attacks',async()=>{
 const {recordAttackRoll}=await import('../combat/attackRollPersistence.js');for(const external of [false,true]){const f=fixture(makeRequest('fire-bolt'));attachCharmForAttack(f,{known:false});const options={nearbyThreat:false,...(external?{externalOutcome:'hit'}:{})};await assert.rejects(recordAttackRoll({...f.deps,unitId:'target',options,random:()=>.5}),/source is unknown/);const result=await recordAttackRoll({...f.deps,unitId:'target',options:{...options,conditionReview:'The DM confirms the charmer is another creature.'},random:()=>.5});assert.match(result.roll.notes.join(' '),/DM charm-source review/);assert.equal(f.victim().combat.currentHp,40);}
 const f=fixture(makeRequest('fire-bolt'));attachCharmForAttack(f,{known:false});await assert.rejects(f.apply(),/source is unknown/);await f.apply({decisions:{target:{outcome:'hit',conditionReview:'The DM confirmed a different creature caused the charm.'}}});assert.match(f.caster().combat.spellOutcomes[0].attackRolls.target.notes.join(' '),/DM charm-source review/);assert(f.victim().combat.currentHp<40);
});

test('a later charm does not erase or reroll an attack event that was already recorded',async()=>{
 const {recordAttackRoll}=await import('../combat/attackRollPersistence.js'),f=fixture(makeRequest('fire-bolt'));f.token().armorClass=12;const first=await recordAttackRoll({...f.deps,unitId:'target',options:{nearbyThreat:false},random:()=>.9});attachCharmForAttack(f);const repeated=await recordAttackRoll({...f.deps,unitId:'target',random:()=>{throw Error('Do not reroll a recorded attack.');}});assert.equal(repeated.alreadyRolled,true);assert.deepEqual(repeated.roll,first.roll);await f.apply();assert(f.victim().combat.currentHp<40);
});

test('expired charm conditions do not block an attack even when the generated actor mirror awaits cleanup',async()=>{
 const {recordAttackRoll}=await import('../combat/attackRollPersistence.js'),f=fixture(makeRequest('fire-bolt'));attachCharmForAttack(f,{expired:true});f.store.get('rooms/OUTCOME').worldTime=100;f.token().armorClass=12;const result=await recordAttackRoll({...f.deps,unitId:'target',options:{nearbyThreat:false},random:()=>.9});assert.equal(result.roll.outcome,'hit');assert.equal(f.caster().combat.effectConditions['charm-guard'],'charmed');
});

test('a player cannot claim a DM charm-source review when recording an attack',async()=>{
 const {recordAttackRoll}=await import('../combat/attackRollPersistence.js'),f=fixture(makeRequest('fire-bolt'));attachCharmForAttack(f,{known:false});const before=clone([...f.store]);await assert.rejects(recordAttackRoll({...f.deps,userUid:'player',unitId:'target',options:{conditionReview:'A forged DM decision.'}}),/Only the current room DM/);assert.deepEqual([...f.store],before);
});


test('an origin token read to resolve an older condition alias is not rewritten as part of another creature attack',async()=>{
 const {recordAttackRoll}=await import('../combat/attackRollPersistence.js'),f=fixture(makeRequest('fire-bolt'));attachCharmForAttack(f,{legacy:true,sourceTokenId:'old-charmer'});const origin={linkedCharacterId:'third-creature',updatedAtMillis:77,effectConditions:{persistent:'poisoned'}};f.store.set('rooms/OUTCOME/tokens/old-charmer',clone(origin));f.token().armorClass=12;await recordAttackRoll({...f.deps,unitId:'target',options:{nearbyThreat:false,conditionReview:'The DM verified this older source refers to a different creature.'},random:()=>.9});assert.deepEqual(f.store.get('rooms/OUTCOME/tokens/old-charmer'),origin);
});

test('a prohibited attack is rejected before drawing new attack dice',async()=>{
 const {recordAttackRoll}=await import('../combat/attackRollPersistence.js'),f=fixture(makeRequest('fire-bolt'));attachCharmForAttack(f);let calls=0;await assert.rejects(recordAttackRoll({...f.deps,unitId:'target',random:()=>{calls++;return .5;}}),/cannot attack/);assert.equal(calls,0);
});

test('creature-type presets exclude undead from Hold Monster without applying HP or conditions',async()=>{
 const r=makeRequest('hold-monster'),f=fixture(r,{victimOverrides:{creatureType:'undead'}});await f.apply();assert.equal(f.victim().combat.currentHp,40);assert.deepEqual(f.victim().combat.effectConditions,{});assert.equal(f.effects().length,0);assert.match(f.caster().combat.spellOutcomes[0].results[0].notes,/no effect on undead/);
});

test('unknown creature types require an explicit choice and cannot override a freshly known type',()=>{
 const r=makeRequest('hold-monster');assert.throws(()=>getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save'}}),/Confirm the target creature type/);
 assert.deepEqual(getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save',targetCreatureType:'undead'}}).conditions,[]);
 assert.deepEqual(getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save',targetCreatureType:'humanoid'}}).conditions,['paralyzed']);
 assert.throws(()=>getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save',targetCreatureType:'humanoid'}},{creatureType:'undead'}),/type changed/);
 assert.deepEqual(getSpellTargetAmounts(r,'target',{target:{outcome:'skip'}}).conditions,[]);
});

test('type exclusions are shared preset rules for independent spells, not a Hold Monster name branch',async()=>{
 const {getSpellBehaviorSpec,validateSpellBehavior}=await import('../spells/spellBehaviorPresets.js');const copied={...spell('fireball'),id:'copied-exclusion',name:'Construct-safe blast',behavior:getSpellBehaviorSpec(spell('fireball'))};copied.behavior.params.excludedCreatureTypes=['construct'];assert.deepEqual(validateSpellBehavior(copied),[]);
 const r=makeRequest('fireball',{spell:copied}),amounts=getSpellTargetAmounts(r,'target',{}, {creatureType:'construct'});assert.equal(amounts.damage,0);assert.deepEqual(amounts.riders,[]);assert.deepEqual(amounts.modifiers,[]);assert.deepEqual(amounts.removesConditions,[]);assert.match(amounts.notes,/no effect on construct/);
});

test('Hypnotic Pattern stores its speed restriction on the damage-ending condition and restores movement after damage',async()=>{
 const {calculateEffectModifiers}=await import('../effects/effectModifiers.js'),f=fixture(makeRequest('hypnotic-pattern'));await f.apply();let active=f.effects().map(normalizeEffectInstance);assert.equal(calculateEffectModifiers({base:{speed:30},effects:active}).speed,0);assert.equal(calculateEffectModifiers({base:{speed:30},effects:[...active,{id:'haste',modifiers:[{kind:'speed',mode:'bonus',value:30}]}]}).speed,0);
 const condition=active.find(effect=>effect.definitionId==='incapacitated');assert.equal(condition.spell.endsOnDamage,true);assert.equal(normalizeEffectInstance(JSON.parse(JSON.stringify(condition))).modifiers.some(modifier=>modifier.kind==='speed'&&modifier.mode==='maximum'&&modifier.value===0),true);
 const damage={...makeRequest('fire-bolt'),id:'later-hit'};f.caster().combat.spellOutcomes.push(damage);await f.apply({requestId:'later-hit',decisions:{target:{outcome:'hit'}}});active=f.effects().map(normalizeEffectInstance);assert.deepEqual(f.victim().combat.effectConditions,{});assert.equal(calculateEffectModifiers({base:{speed:30},effects:active}).speed,30);
});

test('Hideous Laughter prevents standing without changing crawling speed or ordinary Incapacitated',async()=>{
 const {calculateEffectModifiers}=await import('../effects/effectModifiers.js'),{getStandingAvailability}=await import('../combat/standingRequests.js'),{getMovementCostRules}=await import('../combat/movementCostRules.js'),{conditionEffects}=await import('../effects/combatRules.js'),{prepareConditionMutation}=await import('../effects/conditionPersistence.js');const f=fixture(makeRequest('hideous-laughter'));await f.apply();let effects=f.effects().map(normalizeEffectInstance);assert.equal(calculateEffectModifiers({base:{speed:30},effects}).speed,30);assert.equal(getMovementCostRules({effects,mode:'walk'}).costMultiplier,2);assert.equal(getStandingAvailability({actor:f.victim(),token:f.token(),effects}).available,false);
 const incapacitated=effects.find(effect=>effect.definitionId==='incapacitated');await f.deps.runTransaction({},async tx=>{const prepared=await prepareConditionMutation(tx,{...f.deps,record:incapacitated,remove:true});tx.delete('rooms/OUTCOME/effects/'+incapacitated.id);prepared.write();});effects=f.effects().map(normalizeEffectInstance);assert.equal(getStandingAvailability({actor:f.victim(),token:f.token(),effects}).available,true);assert.equal(conditionEffects(f.victim(),f.token()).some(effect=>effect.id==='prone'),true);assert.equal(getStandingAvailability({actor:{conditions:['prone','incapacitated']},token:{movementSpeed:30}}).available,true);
});

test('invalid condition modifiers and contradictory type rules cannot enter saved spell requests',async()=>{
 const {isSpellOutcomeRequest}=await import('../spells/spellOutcomes.js');for(const modifier of [{kind:'standing-restriction',mode:'bonus',value:1},{kind:'speed',mode:'maximum',value:Infinity},{kind:'hp',mode:'set',value:0},{kind:'speed',mode:'maximum',value:-1}]){const r=makeRequest('hypnotic-pattern');r.conditions[0].modifiers=[modifier];assert.equal(isSpellOutcomeRequest(r),false);}
 for(const rules of [{excludedCreatureTypes:['fiction']},{excludedCreatureTypes:['undead','undead']},{allowedCreatureTypes:['undead'],excludedCreatureTypes:['undead']}]){const r=makeRequest('hold-monster');r.rules={...r.rules,...rules};assert.equal(isSpellOutcomeRequest(r),false);}
});

test('a creature immune to the prerequisite charm receives neither Hypnotic Pattern condition nor its speed restriction',async()=>{
 const f=fixture(makeRequest('hypnotic-pattern'),{victimOverrides:{creatureType:'humanoid',conditionImmunities:['charmed']}});await f.apply();assert.deepEqual(f.victim().combat.effectConditions,{});assert.deepEqual(f.effects(),[]);
});

test('removing a prerequisite condition atomically ends only its own cast dependent effects',async()=>{
 const {prepareConditionMutation}=await import('../effects/conditionPersistence.js'),f=fixture(makeRequest('hypnotic-pattern'));await f.apply();const effects=f.effects().map(normalizeEffectInstance),parent=effects.find(effect=>effect.definitionId==='charmed'),child=effects.find(effect=>effect.definitionId==='incapacitated');assert.equal(child.spell.dependsOnCondition,'charmed');
 const other={...f.effects().find(effect=>effect.definitionId==='incapacitated'),id:'another-cast-child',timing:{...f.effects().find(effect=>effect.definitionId==='incapacitated').timing,spell:{...child.spell,castId:'different-cast'}}};f.store.set('rooms/OUTCOME/effects/another-cast-child',other);f.victim().combat.effectConditions['another-cast-child']='incapacitated';f.token().effectConditions['another-cast-child']='incapacitated';
 await f.deps.runTransaction({},async tx=>{const prepared=await prepareConditionMutation(tx,{...f.deps,record:parent,remove:true});tx.delete('rooms/OUTCOME/effects/'+parent.id);prepared.write();});assert.equal(f.store.has('rooms/OUTCOME/effects/'+parent.id),false);assert.equal(f.store.has('rooms/OUTCOME/effects/'+child.id),false);assert.equal(f.store.has('rooms/OUTCOME/effects/another-cast-child'),true);assert.deepEqual(f.victim().combat.effectConditions,{'another-cast-child':'incapacitated'});assert.deepEqual(f.token().effectConditions,{'another-cast-child':'incapacitated'});
});

test('condition prerequisite cycles, missing parents and unsafe modifiers are rejected in saved and custom presets',async()=>{
 const {isSpellOutcomeRequest}=await import('../spells/spellOutcomes.js'),{validateSpellBehavior,getSpellBehaviorSpec}=await import('../spells/spellBehaviorPresets.js');
 for(const change of [rows=>rows[0].requiresCondition='incapacitated',rows=>rows[1].requiresCondition='not-present',rows=>rows[1].requiresCondition='incapacitated',rows=>rows[1].requiresCondition=null]){const r=makeRequest('hypnotic-pattern');change(r.conditions);assert.equal(isSpellOutcomeRequest(r),false);const custom={...spell('hypnotic-pattern'),id:'custom-invalid-condition',behavior:getSpellBehaviorSpec(spell('hypnotic-pattern'))};custom.behavior.params.conditions=r.conditions;assert(validateSpellBehavior(custom).some(error=>error.includes('prerequisites')));}
});

test('ability-score target requirements enforce the exact Intelligence boundary using known scores',()=>{
 const r=makeRequest('hideous-laughter');assert.deepEqual(r.rules.abilityScoreLimit,{ability:'int',minimum:5});
 for(const score of [0,1,4,5,10,30,100]){const result=getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save'}},{abilities:{scores:{int:score}}});assert.deepEqual(result.conditions,score<5?[]:['prone','incapacitated']);if(score<5)assert.match(result.notes,new RegExp('INT '+score));}
 assert.deepEqual(getSpellTargetAmounts(r,'target',{}, {abilities:{int:'4'}}).conditions,[]);
});

test('unknown ability scores need an explicit DM fact and the fact is retained in saved results',async()=>{
 const r=makeRequest('hideous-laughter');assert.throws(()=>getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save'}},{}),/Confirm the target's INT score/);
 const f=fixture(r,{victimOverrides:{abilities:{}}}),before=clone([...f.store]);await assert.rejects(f.apply(),/Confirm the target's INT score/);assert.deepEqual([...f.store],before);await f.apply({decisions:{target:{outcome:'failed-save',targetAbilityScore:'10'}}});assert.equal(Object.keys(f.victim().combat.effectConditions).length,2);assert.match(f.caster().combat.spellOutcomes[0].results[0].notes,/DM confirmed target INT score: 10/);
});

test('fresh authoritative scores cannot be overridden by a stale DM choice or a cached token score',()=>{
 const r=makeRequest('hideous-laughter');assert.throws(()=>getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save',targetAbilityScore:18}},{abilities:{scores:{int:3}}}),/score changed to 3/);
 assert.throws(()=>getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save'}},{abilities:{scores:{int:null},int:18},stats:{int:18}},{linkedCharacterId:'victim',abilities:{int:18}}),/Confirm the target's INT score/);
 assert.throws(()=>getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save'}},{},{linkedMonsterId:'victim',abilities:{int:18}}),/Confirm the target's INT score/);
 assert.deepEqual(getSpellTargetAmounts(r,'target',{}, {},{abilities:{int:4}}).conditions,[]);
});

test('invalid or absent score decisions do not become an invented ten and skipped targets need no fact',()=>{
 const r=makeRequest('hideous-laughter');for(const choice of ['',null,undefined,-1,101,1.5,'ten',true,{},[10]])assert.throws(()=>getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save',targetAbilityScore:choice}},{}),/Confirm/);
 assert.deepEqual(getSpellTargetAmounts(r,'target',{target:{outcome:'skip'}}).conditions,[]);const zero=getSpellTargetAmounts(r,'target',{target:{targetAbilityScore:0}},{});assert.deepEqual(zero.conditions,[]);assert.match(zero.notes,/DM confirmed target INT score: 0/);
});

test('independent target ability presets support minimum and maximum bounds without matching spell names',async()=>{
 const {getSpellBehaviorSpec}=await import('../spells/spellBehaviorPresets.js'),custom={...spell('hideous-laughter'),id:'bounded-custom-control',name:'Measured Resolve',behavior:getSpellBehaviorSpec(spell('hideous-laughter'))};custom.behavior.params.abilityScoreLimit={ability:'wis',minimum:8,maximum:12};const r=makeRequest('hideous-laughter',{spell:custom});for(const score of [7,8,12,13])assert.deepEqual(getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save'}},{abilities:{wis:score}}).conditions,score>=8&&score<=12?['prone','incapacitated']:[]);
});

test('unsafe ability-score limits cannot enter templates or saved requests',async()=>{
 const {isSpellOutcomeRequest}=await import('../spells/spellOutcomes.js'),{getSpellBehaviorSpec,validateSpellBehavior}=await import('../spells/spellBehaviorPresets.js');for(const limit of [null,{},[],{ability:'int'},{ability:'speed',minimum:5},{ability:'int',minimum:101},{ability:'int',minimum:5.5},{ability:'int',minimum:8,maximum:3},{ability:'int',minimum:5,unhandled:true}]){const r=makeRequest('hideous-laughter');r.rules.abilityScoreLimit=limit;assert.equal(isSpellOutcomeRequest(r),false);const custom={...spell('hideous-laughter'),id:'bad-limit',behavior:getSpellBehaviorSpec(spell('hideous-laughter'))};custom.behavior.params.abilityScoreLimit=limit;assert(validateSpellBehavior(custom).some(error=>error.includes('ability-score')));}
});

test('unsafe damage-triggered save profiles cannot enter templates or saved requests',async()=>{
 const {isSpellOutcomeRequest}=await import('../spells/spellOutcomes.js'),{getSpellBehaviorSpec,validateSpellBehavior}=await import('../spells/spellBehaviorPresets.js');for(const value of [null,{},[],{ability:'wis'},{ability:'speed',rollMode:'advantage'},{ability:'wis',rollMode:'roll-twice'},{ability:'wis',rollMode:'advantage',extra:true}]){const request=makeRequest('hideous-laughter');request.conditions.find(value=>value.id==='incapacitated').damageSave=value;assert.equal(isSpellOutcomeRequest(request),false);const custom={...spell('hideous-laughter'),id:'invalid-damage-save',behavior:getSpellBehaviorSpec(spell('hideous-laughter'))};custom.behavior.params.conditions.find(value=>value.id==='incapacitated').damageSave=value;assert(validateSpellBehavior(custom).some(message=>message.includes('Damage-triggered saves')));}
});


test('conditional damage saves both cantrip dice across every tier and chooses from fresh HP',()=>{
 for(const [level,count] of [[1,1],[5,2],[11,3],[17,4]]){
  const r=makeRequest('toll-the-dead',{characterLevel:level});
  assert.equal(r.damage[0].formula,count+'d8');assert.equal(r.conditionalDamage.damage[0].formula,count+'d12');
  const full={combat:{currentHp:40,maxHp:40,temporaryHp:12}},hurt={combat:{currentHp:39,maxHp:40,temporaryHp:12}},choose=(actor,token={})=>getSpellTargetAmounts(r,'target',{target:{outcome:'failed-save'}},actor,token);
  assert.equal(choose(full).damage,count*5);assert.equal(choose(hurt).damage,count*7);
  assert.equal(choose(full,{linkedCharacterId:'victim',currentHp:1,maxHp:40}).damage,count*5,'canonical character beats stale token');
  assert.equal(choose(hurt,{linkedCharacterId:'victim',currentHp:40,maxHp:40}).damage,count*7);
  assert.equal(choose(full,{linkedCharacterId:'victim',spellForm:{id:'beast'},currentHp:3,maxHp:12}).damage,count*7,'active form uses form HP');
  assert.equal(choose({combat:{currentHp:1,maxHp:1}},{linkedMonsterId:'monster',currentHp:40,maxHp:40}).damage,count*5);
  assert.equal(getSpellTargetAmounts(r,'target',{target:{outcome:'saved'}}).damage,0,'successful no-damage saves need no HP fact');
  assert.equal(getSpellTargetAmounts(r,'target',{target:{outcome:'skip'}}).damage,0);
  assert.equal(choose({...hurt,damageImmunities:['necrotic']}).damage,0);
  assert.equal(choose({...hurt,damageResistances:['necrotic']}).damage,Math.floor(count*7/2));
 }
});

test('conditional damage refuses unknown, impossible or explicitly empty authoritative HP',()=>{
 const r=makeRequest('toll-the-dead'),choice={target:{outcome:'failed-save'}};
 for(const combat of [{},{currentHp:null,maxHp:40},{currentHp:40,maxHp:null},{currentHp:-1,maxHp:40},{currentHp:41,maxHp:40},{currentHp:0,maxHp:0},{currentHp:'',maxHp:40},{currentHp:1.5,maxHp:40},{currentHp:40,maxHp:Infinity}])assert.throws(()=>getSpellTargetAmounts(r,'target',choice,{combat},{linkedCharacterId:'victim',currentHp:40,maxHp:40}),/current and maximum target HP/);
 assert.throws(()=>getSpellTargetAmounts(r,'target',choice,{}, {linkedMonsterId:'m',currentHp:null,maxHp:40,hp:{current:10,maximum:40}}),/current and maximum target HP/);
 assert.equal(getSpellTargetAmounts(r,'target',choice,{combat:{currentHp:'39',maxHp:'40'}}).damage,14);
 assert.equal(getSpellTargetAmounts(r,'target',choice,{combat:{currentHp:0,maxHp:40}}).damage,14);
});

test('conditional damage applies once after HP changes and records the selected roll through retries',async()=>{
 const r=makeRequest('toll-the-dead'),f=fixture(r,{retry:true});
 f.victim().combat.currentHp=39;f.token().currentHp=40;
 await f.apply();assert.equal(f.victim().combat.currentHp,30);assert.equal(f.victim().combat.temporaryHp,0);assert.equal(f.token().currentHp,30);
 const saved=f.caster().combat.spellOutcomes[0];assert.deepEqual(saved.conditionalDamage,r.conditionalDamage);assert.match(JSON.stringify(saved),/missing HP/);
 f.victim().combat.currentHp=40;await f.apply();assert.equal(f.victim().combat.currentHp,40,'replaying the applied cast cannot damage again');
 const full=fixture(makeRequest('toll-the-dead'));await full.apply();assert.equal(full.victim().combat.currentHp,35,'temporary HP does not make full HP count as injured');
 const unknown=fixture(makeRequest('toll-the-dead'));delete unknown.victim().combat.maxHp;const before=clone([...unknown.store]);await assert.rejects(unknown.apply(),/current and maximum target HP/);assert.deepEqual([...unknown.store],before);
});

test('Arms of Hadar blocks reactions only on failed saves, including damage immunity, until the target turn',async()=>{
 const {calculateEffectModifiers}=await import('../effects/effectModifiers.js');
 const initiative={combatActive:true,turnCounter:4,currentCombatantId:'caster',initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]};
 const r=makeRequest('arms-of-hadar',{slot:{level:3,spellSaveDc:15},castingContext:{initiative,worldTime:100}});
 assert.equal(r.damage[0].formula,'4d6');assert.equal(r.save.ability,'str');assert.equal(spell('arms-of-hadar').excludeCaster,true);
 const saved=getSpellTargetAmounts(r,'target',{target:{outcome:'saved'}});assert.equal(saved.damage,8);assert.deepEqual(saved.riders,[]);
 const f=fixture(r,{retry:true,victimOverrides:{damageImmunities:['necrotic']}});f.store.get('rooms/OUTCOME').initiativeState=initiative;await f.apply();assert.equal(f.victim().combat.currentHp,40);assert.equal(f.effects().length,1);
 const effect=normalizeEffectInstance(JSON.parse(JSON.stringify(f.effects()[0])));assert.equal(calculateEffectModifiers({base:{},effects:[effect]}).reactionRestricted,true);assert.equal(effect.duration.expiresAtTurnCounter,5);
 assert.equal(getEffectExpirationReason(effect,{initiative,worldTime:100}),'');assert.equal(getEffectExpirationReason(effect,{initiative:{...initiative,turnCounter:5,currentCombatantId:'target'},worldTime:106}),'turn-duration-expired');
 await f.apply();assert.equal(f.effects().length,1);
 const outside=fixture(makeRequest('arms-of-hadar'));await outside.apply();assert.equal(getEffectExpirationReason(normalizeEffectInstance(outside.effects()[0]),{worldTime:106}),'world-time-expired');
});


test('stabilization uses fresh living zero-HP character state without healing or removing unconsciousness',async()=>{
 const r=makeRequest('spare-the-dying');assert.equal(r.stabilization,true);const f=fixture(r,{retry:true});f.victim().combat={currentHp:0,maxHp:40,temporaryHp:5,conditions:['unconscious'],deathSaves:{successes:1,failures:2}};
 await f.apply({decisions:{target:{outcome:'automatic'}}});assert.equal(f.victim().combat.currentHp,0);assert.equal(f.victim().combat.temporaryHp,5);assert.equal(f.victim().combat.stable,true);assert.deepEqual(f.victim().combat.deathSaves,{successes:0,failures:0});assert.deepEqual(f.victim().combat.conditions,['unconscious']);assert.match(JSON.stringify(f.caster().combat.spellOutcomes[0].results),/stable at 0 HP/);
 await f.apply();assert.equal(f.victim().combat.stable,true);
 const {applyGameplayAction}=await import('../characterSheet/gameplayState.js');assert.equal(applyGameplayAction(f.victim(),{type:'adjust-death-save',kind:'failure',delta:1}).changed,false);
 applyGameplayAction(f.victim(),{type:'damage',amount:1});assert.equal(f.victim().combat.stable,false);assert.equal(f.victim().combat.currentHp,0);assert.equal(f.victim().combat.temporaryHp,4);
});

test('stabilization preserves dead, healed, immune and skipped targets and never accepts missing HP',async()=>{
 for(const overrides of [{creatureType:'undead'},{creatureType:'construct'},{dead:true},{combat:{currentHp:0,maxHp:40,deathSaves:{failures:3}}},{combat:{currentHp:0,maxHp:40,conditions:['dead']}},{combat:{currentHp:2,maxHp:40}}]){
  const f=fixture(makeRequest('spare-the-dying'),{victimOverrides:overrides});await f.apply({decisions:{target:{outcome:'automatic'}}});assert.notEqual(f.victim().combat.stable,true);assert.match(JSON.stringify(f.caster().combat.spellOutcomes[0].results),/no effect|dead/);
 }
 const unknown=fixture(makeRequest('spare-the-dying'));delete unknown.victim().combat.currentHp;const before=clone([...unknown.store]);await assert.rejects(unknown.apply(),/current and maximum target HP/);assert.deepEqual([...unknown.store],before);
 const skipped=fixture(makeRequest('spare-the-dying'));await skipped.apply({decisions:{target:{outcome:'skip'}}});assert.notEqual(skipped.victim().combat.stable,true);
});

test('stability clears after healing and later damage cannot restore an old stable episode',async()=>{
 const {applyGameplayAction,ensureGameplayState}=await import('../characterSheet/gameplayState.js');const actor={combat:{currentHp:0,maxHp:40,stable:true,deathSaves:{successes:0,failures:0}}};
 applyGameplayAction(actor,{type:'heal',amount:1});assert.equal(actor.combat.stable,false);assert.equal(actor.combat.currentHp,1);applyGameplayAction(actor,{type:'damage',amount:1});assert.equal(actor.combat.stable,false);
 actor.combat.stable=true;applyGameplayAction(actor,{type:'set-current-hp',amount:1});assert.equal(actor.combat.stable,false);
 actor.combat.currentHp=0;actor.combat.deathSaves={successes:2,failures:1};applyGameplayAction(actor,{type:'adjust-death-save',kind:'success',delta:1});assert.equal(actor.combat.stable,true);assert.deepEqual(actor.combat.deathSaves,{successes:0,failures:0});
 const legacy={combat:{currentHp:5,maxHp:40,deathSaves:{successes:1,failures:2}}};ensureGameplayState(legacy);assert.deepEqual(legacy.combat.deathSaves,{successes:1,failures:2},'normalizing old data does not erase manual counters');assert.equal(Object.hasOwn(legacy.combat,'stable'),false);
});

test('monster stabilization requires recorded living adjudication and fresh known death overrides it',async()=>{
 const {getStabilizationState,stabilizeCreatureState}=await import('../spells/spellStabilization.js');const actor={spellcasting:{}},token={linkedMonsterId:'monster',currentHp:0,maxHp:20};
 assert.equal(getStabilizationState(actor,token).needsLivingReview,true);assert.equal(getStabilizationState(actor,token,{targetLiving:'living'}).eligible,true);assert.equal(getStabilizationState(actor,token,{targetLiving:'dead'}).eligible,false);assert.equal(getStabilizationState({...actor,dead:true},token,{targetLiving:'living'}).eligible,false);
 stabilizeCreatureState(actor.spellcasting);const damaged=applyMonsterConcentrationEvent(actor,{type:'damage',amount:1,currentHp:0});assert.equal(damaged.spellcasting.stable,false);const healed=applyMonsterConcentrationEvent(actor,{type:'hp',currentHp:1});assert.equal(healed.spellcasting.stable,false);assert.equal(actor.spellcasting.stable,true,'source remains unchanged');
 assert.equal(getStabilizationState(actor,{...token,spellForm:{id:'form'}},{targetLiving:'living'}).needsReview,true);
});


test('temporary-HP effect cleanup clears its exact canonical pool and cannot erase a replacement or relinked creature',async()=>{
 const {prepareConditionMutation}=await import('../effects/conditionPersistence.js'),{serializeEffectInstance}=await import('../effects/effectModel.js');
 for(const mode of ['owned','replacement','manual','relinked','corrupt']){
  const f=fixture(),grant={version:1,effectId:'owned-pool',castId:'pool-cast',maximum:9,expiresAtWorldTime:3700},record=normalizeEffectInstance({id:'owned-pool',definitionId:'spell-temporary-hp',name:'Borrowed Vigor',type:'buff',roomCode:'OUTCOME',sourceId:'caster',targetTokenId:'target',targetCharacterId:'victim',createdByUid:'dm',duration:{mode:'world-time',expiresAtWorldTime:3700},spell:{id:'borrowed-vigor',castId:'pool-cast',targetActorKey:'characters:victim',temporaryHpPool:true}});
  f.store.set('rooms/OUTCOME/effects/owned-pool',serializeEffectInstance(record));f.victim().combat.temporaryHp=7;f.victim().combat.temporaryHpGrant=structuredClone(grant);f.victim().combat.effectConditions={'owned-pool':'spell-temporary-hp'};Object.assign(f.token(),{temporaryHp:7,temporaryHpGrant:structuredClone(grant),effectConditions:{'owned-pool':'spell-temporary-hp'}});
  if(mode==='replacement')f.victim().combat.temporaryHpGrant={...grant,effectId:'new-pool',castId:'new-cast'};
  if(mode==='manual')f.victim().combat.temporaryHpGrant=null;
  if(mode==='relinked')Object.assign(f.token(),{linkedCharacterId:'other',temporaryHp:19});
  if(mode==='corrupt')f.victim().combat.temporaryHpGrant.version=2;
  const remove=()=>f.deps.runTransaction(f.deps.db,async transaction=>{const prepared=await prepareConditionMutation(transaction,{...f.deps,record,remove:true});transaction.delete('rooms/OUTCOME/effects/owned-pool');prepared.write();});
  if(mode==='corrupt'){await assert.rejects(remove(),/Review/);assert.equal(f.victim().combat.temporaryHp,7);assert.equal(f.effects().length,1);continue;}
  await remove();assert.equal(f.effects().length,0);assert.equal(f.victim().combat.temporaryHp,['owned','relinked'].includes(mode)?0:7);assert.equal(f.token().temporaryHp,mode==='owned'?0:mode==='relinked'?19:7);
 }
});

test('automatic temporary-HP cleanup rereads trusted records, preserves active pools and recovers after expiry',async()=>{
 const {endTemporaryHpEffect}=await import('../spells/spellTemporaryHpPersistence.js'),{serializeEffectInstance}=await import('../effects/effectModel.js'),f=fixture();f.store.get('rooms/OUTCOME').worldTime=100;
 const grant={version:1,effectId:'owned-pool',castId:'pool-cast',maximum:9,expiresAtWorldTime:3700},record=normalizeEffectInstance({id:'owned-pool',definitionId:'spell-temporary-hp',name:'Borrowed Vigor',type:'buff',roomCode:'OUTCOME',sourceId:'caster',targetTokenId:'target',targetCharacterId:'victim',createdByUid:'dm',duration:{mode:'world-time',expiresAtWorldTime:3700},spell:{id:'borrowed-vigor',castId:'pool-cast',targetActorKey:'characters:victim',temporaryHpPool:true}});f.store.set('rooms/OUTCOME/effects/owned-pool',serializeEffectInstance(record));Object.assign(f.victim().combat,{temporaryHp:7,temporaryHpGrant:grant,effectConditions:{'owned-pool':'spell-temporary-hp'}});Object.assign(f.token(),{temporaryHp:7,temporaryHpGrant:structuredClone(grant),effectConditions:{'owned-pool':'spell-temporary-hp'}});
 const end=extra=>endTemporaryHpEffect({...f.deps,effectId:'owned-pool',...extra});assert.equal((await end()).ended,false);assert.equal(f.effects().length,1);await assert.rejects(end({userUid:'player'}),/Only the current room DM/);assert.equal(f.victim().combat.temporaryHp,7);
 f.store.get('rooms/OUTCOME').worldTime=3700;assert.equal((await end()).ended,true);assert.equal(f.victim().combat.temporaryHp,0);assert.equal(f.victim().combat.temporaryHpGrant,null);assert.equal(f.effects().length,0);assert.equal((await end()).alreadyEnded,true);
});


const makeTemporaryHpRequest=(extra={})=>makeRequest('false-life',{spell:{...clone(spell('false-life')),id:'borrowed-vigor',name:'Borrowed Vigor',behavior:{version:1,presets:['temporary-hp'],params:{maxTargets:1,temporaryHp:{version:1,amountSource:'temporary-hp-or-legacy-healing',expireWithEffect:true}}}},...extra});

const applyTemporaryHp=(f,choice,extra={})=>f.apply({decisions:{target:{outcome:'automatic',temporaryHpChoice:choice,temporaryHpExpected:temporaryHpPoolFacts(f.token().linkedCharacterId?f.victim().combat:f.token(),{worldTime:f.store.get('rooms/OUTCOME').worldTime}).facts}},...extra});

test('temporary HP results require a replacement decision, record one owned grant and never heal',async()=>{
 const request=makeTemporaryHpRequest(),f=fixture(request,{retry:true});f.store.get('rooms/OUTCOME').worldTime=100;const before=clone([...f.store]);await assert.rejects(f.apply(),/keep.*replace/);assert.deepEqual([...f.store],before);
 await applyTemporaryHp(f,'replace');assert.equal(f.victim().combat.currentHp,40);assert.equal(f.victim().combat.temporaryHp,7);assert.equal(f.token().temporaryHp,7);assert.equal(f.victim().combat.temporaryHpGrant.effectId,request.temporaryHpPool.effectId);assert.equal(f.effects().length,1);const record=normalizeEffectInstance(f.effects()[0]);assert.equal(record.spell.temporaryHpPool,true);assert.equal(record.duration.expiresAtWorldTime,3700);assert.deepEqual(f.caster().combat.spellOutcomes[0].temporaryHpRoll,request.temporaryHpRoll);await f.apply();assert.equal(f.victim().combat.temporaryHp,7);assert.equal(f.effects().length,1);
 const keep=fixture(makeTemporaryHpRequest());keep.store.get('rooms/OUTCOME').worldTime=100;await applyTemporaryHp(keep,'keep');assert.equal(keep.victim().combat.temporaryHp,5);assert.equal(keep.effects().length,0);assert.equal(keep.caster().combat.spellOutcomes[0].results[0].temporaryHp,0);
});

test('replacing a pool removes only its old backing effect; old completion cannot end the new grant',async()=>{
 const first=makeTemporaryHpRequest(),f=fixture(first);f.store.get('rooms/OUTCOME').worldTime=100;await applyTemporaryHp(f,'replace');
 const next=makeTemporaryHpRequest({id:'second-pool',slot:{level:2}});queueSpellOutcome(f.caster(),next);await applyTemporaryHp(f,'replace',{requestId:next.id});assert.equal(f.victim().combat.temporaryHp,12);assert.equal(f.effects().length,1);assert.equal(f.effects()[0].id,next.temporaryHpPool.effectId);assert.equal(f.victim().combat.temporaryHpGrant.castId,next.id);assert.equal(Object.hasOwn(f.victim().combat.effectConditions,first.temporaryHpPool.effectId),false);
 const {endTemporaryHpEffect}=await import('../spells/spellTemporaryHpPersistence.js');assert.equal((await endTemporaryHpEffect({...f.deps,effectId:first.temporaryHpPool.effectId})).alreadyEnded,true);assert.equal(f.victim().combat.temporaryHp,12);
});

test('temporary HP expiry and unknown or rewound clocks do not overwrite an existing pool',async()=>{
 for(const time of [undefined,99]){const f=fixture(makeTemporaryHpRequest());if(time!==undefined)f.store.get('rooms/OUTCOME').worldTime=time;const before=clone([...f.store]);await assert.rejects(applyTemporaryHp(f,'replace'),/room time changed|Room time is before/);assert.deepEqual([...f.store],before);}
 const expired=fixture(makeTemporaryHpRequest());expired.store.get('rooms/OUTCOME').worldTime=3700;await applyTemporaryHp(expired,'replace');assert.equal(expired.victim().combat.temporaryHp,5);assert.equal(expired.effects().length,0);assert.match(expired.caster().combat.spellOutcomes[0].results[0].notes,/expired/);
});

test('room-monster temporary HP is token-owned and expires without inventing actor HP',async()=>{
 const request=makeTemporaryHpRequest({tokens:[{id:'target',linkedMonsterId:'victim'}]}),f=fixture(request);f.store.get('rooms/OUTCOME').worldTime=100;delete f.token().linkedCharacterId;f.token().linkedMonsterId='victim';f.store.set('rooms/OUTCOME/monsters/victim',{name:'Monster victim',roomCode:'OUTCOME',ownerUid:'dm',revision:1,spellcasting:{}});await f.apply();assert.equal(f.token().temporaryHp,7);assert.equal(f.token().currentHp,40);assert.equal(f.token().temporaryHpGrant.effectId,request.temporaryHpPool.effectId);assert.equal(f.store.get('rooms/OUTCOME/monsters/victim').spellcasting.temporaryHpGrant,undefined);
 const {endTemporaryHpEffect}=await import('../spells/spellTemporaryHpPersistence.js');f.store.get('rooms/OUTCOME').worldTime=3700;assert.equal((await endTemporaryHpEffect({...f.deps,effectId:request.temporaryHpPool.effectId})).ended,true);assert.equal(f.token().temporaryHp,0);assert.equal(f.token().temporaryHpGrant,null);assert.equal(f.token().currentHp,40);
});


test('temporary-HP duration edits update owned expiry atomically and reject moving the grant',async()=>{
 const {prepareConditionMutation}=await import('../effects/conditionPersistence.js'),f=fixture(makeTemporaryHpRequest());f.store.get('rooms/OUTCOME').worldTime=100;await applyTemporaryHp(f,'replace');const old=normalizeEffectInstance(f.effects()[0]),edit=normalizeEffectInstance({...old,duration:{...old.duration,expiresAtWorldTime:7300}});
 await f.deps.runTransaction(f.deps.db,async transaction=>{const prepared=await prepareConditionMutation(transaction,{...f.deps,record:edit});prepared.write();});assert.equal(f.victim().combat.temporaryHpGrant.expiresAtWorldTime,7300);assert.equal(f.token().temporaryHpGrant.expiresAtWorldTime,7300);assert.equal(f.victim().combat.temporaryHp,7);
 await assert.rejects(f.deps.runTransaction(f.deps.db,async transaction=>{const prepared=await prepareConditionMutation(transaction,{...f.deps,record:normalizeEffectInstance({...old,sourceId:'different-caster'})});prepared.write();}),/new temporary-HP grant/);
 const malformed=normalizeEffectInstance({...old,duration:{mode:'world-time',expiresAtWorldTime:Infinity}});assert.equal(malformed.spell.temporaryHpNeedsReview,true);assert.equal(malformed.spell.temporaryHpPool,undefined);await assert.rejects(f.deps.runTransaction(f.deps.db,async transaction=>{const prepared=await prepareConditionMutation(transaction,{...f.deps,record:malformed});prepared.write();}),/new temporary-HP grant|known expiry/);assert.equal(f.victim().combat.temporaryHp,7);
});


test('a stale replacement choice cannot erase a newer pool, even at the same HP amount',async()=>{
 const f=fixture(makeTemporaryHpRequest());f.store.get('rooms/OUTCOME').worldTime=100;const expected=temporaryHpPoolFacts(f.victim().combat,{worldTime:100}).facts;f.victim().combat.temporaryHpGrant={version:1,effectId:'newer-pool',castId:'newer-cast',maximum:5,expiresAtWorldTime:4000};const before=clone([...f.store]);await assert.rejects(f.apply({decisions:{target:{outcome:'automatic',temporaryHpChoice:'replace',temporaryHpExpected:expected}}}),/pool changed/);assert.deepEqual([...f.store],before);await applyTemporaryHp(f,'replace');assert.equal(f.victim().combat.temporaryHp,7);
});

test('temporary HP cleanup follows a transformed monster original pool and manual removal prevents restoration',async()=>{
 const {endTemporaryHpEffect}=await import('../spells/spellTemporaryHpPersistence.js'),{serializeEffectInstance}=await import('../effects/effectModel.js'),{prepareConditionMutation}=await import('../effects/conditionPersistence.js');
 for(const mode of ['active','exhausted','remove']){
  const f=fixture(),grant={version:1,effectId:'body-pool',castId:'body-cast',maximum:9,expiresAtWorldTime:3700};f.store.get('rooms/OUTCOME').worldTime=100;
  const form={id:'wolf',originalActorKind:'monsters',originalActorId:'victim'};Object.assign(f.token(),{linkedCharacterId:null,linkedMonsterId:'wolf',spellForm:form,temporaryHp:0});f.store.set('rooms/OUTCOME/monsters/victim',{roomCode:'OUTCOME',ownerUid:'dm',revision:1,spellcasting:{effectConditions:{'body-pool':'spell-temporary-hp'},activeSpellForm:{...form,bodyHp:40,bodyTemporaryHp:mode==='exhausted'?0:9,bodyTemporaryHpGrant:mode==='exhausted'?null:grant}}});
  const record=normalizeEffectInstance({id:'body-pool',definitionId:'spell-temporary-hp',name:'Body vigor',type:'buff',roomCode:'OUTCOME',sourceId:'caster',targetTokenId:'target',createdByUid:'dm',duration:{mode:'world-time',expiresAtWorldTime:3700},spell:{id:'body-vigor',castId:'body-cast',targetActorKey:'monsters:victim',temporaryHpPool:true}});f.store.set('rooms/OUTCOME/effects/body-pool',serializeEffectInstance(record));
  if(mode==='remove')await f.deps.runTransaction(f.deps.db,async tx=>{const prepared=await prepareConditionMutation(tx,{...f.deps,record,remove:true});prepared.write();tx.delete('rooms/OUTCOME/effects/body-pool');});
  else assert.equal((await endTemporaryHpEffect({...f.deps,effectId:'body-pool'})).ended,mode==='exhausted');
  const body=f.store.get('rooms/OUTCOME/monsters/victim').spellcasting.activeSpellForm;assert.equal(body.bodyHp,40);assert.equal(body.bodyTemporaryHp,mode==='active'?9:0);assert.equal(body.bodyTemporaryHpGrant?.castId,mode==='active'?'body-cast':undefined);assert.equal(f.effects().length,mode==='active'?1:0);assert.equal(f.token().temporaryHp,0);
 }
});

const healingPoolSpell=()=>({...clone(spell('mass-heal')),id:'shared-recovery',name:'Shared Recovery',behavior:{version:1,presets:['healing-pool','restoration'],params:{maxTargets:24,healingPool:{version:1,allocation:'per-target',restoration:'healed-targets'},removesConditions:['blinded','deafened']}}});
const makeHealingPoolRequest=(extra={})=>makeRequest('mass-heal',{spell:healingPoolSpell(),...extra});

test('a healing pool applies a single recorded budget across fresh targets and never spends it twice',async()=>{
 const request=makeHealingPoolRequest({tokens:[{id:'target',linkedCharacterId:'victim'},{id:'other',linkedCharacterId:'other'}],target:{affectedTokens:[{id:'target'},{id:'other'}]}}),f=fixture(request,{retry:true});assert.equal(request.schemaVersion,3);Object.assign(f.victim().combat,{currentHp:10,maxHp:1000,conditions:['blinded','poisoned']});
 f.store.set('rooms/OUTCOME/characters/other',{roomCode:'OUTCOME',ownerUid:'player',revision:1,combat:{currentHp:100,maxHp:1000,conditions:['deafened','poisoned']}});f.store.set('rooms/OUTCOME/tokens/other',{linkedCharacterId:'other',currentHp:1,maxHp:2});
 const decisions={target:{healingAllocation:200},other:{healingAllocation:500}},result=await f.apply({decisions});assert.equal(f.victim().combat.currentHp,210);assert.equal(f.store.get('rooms/OUTCOME/characters/other').combat.currentHp,600);assert.deepEqual(f.victim().combat.conditions,['poisoned']);assert.deepEqual(f.store.get('rooms/OUTCOME/characters/other').combat.conditions,['poisoned']);assert.equal(result.results.reduce((sum,row)=>sum+row.healing,0),700);assert.equal(f.caster().combat.spellOutcomes[0].healingPoolAllocation.remaining,0);
 await f.apply({decisions});assert.equal(f.victim().combat.currentHp,210);assert.equal(f.store.get('rooms/OUTCOME/characters/other').combat.currentHp,600);
});

test('missing or oversized healing allocations reject the entire result without partial HP or condition edits',async()=>{
 for(const healingAllocation of [undefined,-1,1.5,701,'10']){const f=fixture(makeHealingPoolRequest());Object.assign(f.victim().combat,{currentHp:1,conditions:['blinded']});const before=clone([...f.store]);await assert.rejects(f.apply({decisions:{target:{healingAllocation}}}),/whole-number|exceeds/);assert.deepEqual([...f.store],before);}
 const f=fixture(makeHealingPoolRequest());await f.apply({dismiss:true});assert.equal(f.caster().combat.spellOutcomes[0].status,'dismissed');assert.equal(f.victim().combat.currentHp,40);
});

test('pool restoration requires actual recovery and blocked or unused allocation is not silently reassigned',async()=>{
 for(const mode of ['full','blocked','zero','healed']){const f=fixture(makeHealingPoolRequest());Object.assign(f.victim().combat,{currentHp:mode==='full'?40:10,conditions:['blinded','deafened']});if(mode==='blocked')f.victim().combat.spellHealingBlocks={block:{name:'Healing prevention',duration:{mode:'until-removed'},modifiers:[{kind:'healing-restriction',mode:'restricted'}]}};
  const result=await f.apply({decisions:{target:{healingAllocation:mode==='zero'?0:700}}}),row=result.results[0];assert.equal(row.healing,mode==='healed'?30:0);assert.equal(f.victim().combat.currentHp,mode==='full'||mode==='healed'?40:10);assert.deepEqual(f.victim().combat.conditions,mode==='healed'?[]:['blinded','deafened']);assert.equal(row.healingPoolRecovery.allocated,mode==='zero'?0:700);assert.equal(f.caster().combat.spellOutcomes[0].healingPoolAllocation.remaining,mode==='zero'?700:0);
 }
});

test('pool requests reject downgraded protocols, forged saved dice and combined automation',async()=>{
 const {isSpellOutcomeRequest}=await import('../spells/spellOutcomes.js'),{getSpellBehavior}=await import('../spells/spellBehaviorPresets.js'),request=makeHealingPoolRequest();assert.equal(isSpellOutcomeRequest(request),true);
 for(const mutate of [r=>r.schemaVersion=1,r=>r.schemaVersion=2,r=>delete r.healingPool,r=>r.healing[0].total=701,r=>r.healing[0].rolls=[1],r=>r.healingPool.extra=true,r=>r.healingPool.restoration='all-targets',r=>r.conditions=[{id:'blinded',when:'always'}]]){const bad=clone(request);mutate(bad);assert.equal(isSpellOutcomeRequest(bad),false);assert.throws(()=>getSpellTargetAmounts(bad,'target',{target:{healingAllocation:10}},{combat:{currentHp:10,maxHp:40}},{linkedCharacterId:'victim'}),/Invalid stored|saved healing-pool/);}
 for(const mutate of [s=>s.behavior.presets.push('healing'),s=>s.behavior.params.healingPool.version=2,s=>s.healing[0].atSlotLevel={9:'100000 + 1'},s=>{s.healing=[{dice:'60000'},{dice:'60000'}];s.scaling.healingAtSlotLevel={};},s=>s.duration='1 hour',s=>s.concentration=true]){const bad=healingPoolSpell();mutate(bad);assert.equal(getSpellBehavior(bad).supported,false);}
});

test('all ordinary healing outcomes protect known death and zero-HP monster decisions are recorded',async()=>{
 for(const id of ['cure-wounds','heal','mass-heal']){
  const r=makeRequest(id),f=fixture(r);Object.assign(f.victim().combat,{currentHp:0,deathSaves:{successes:0,failures:3},conditions:['unconscious','blinded']});await f.apply({decisions:{target:{outcome:'automatic',healingAllocation:700,targetLiving:'living'}}});assert.equal(f.victim().combat.currentHp,0);assert.equal(f.victim().combat.deathSaves.failures,3);assert.deepEqual(f.victim().combat.conditions,['unconscious','blinded']);assert.match(f.caster().combat.spellOutcomes[0].results[0].notes,/dead creature/);
 }
 const r=makeRequest('cure-wounds',{tokens:[{id:'target',linkedMonsterId:'victim'}]}),f=fixture(r);delete f.token().linkedCharacterId;Object.assign(f.token(),{linkedMonsterId:'victim',currentHp:0,maxHp:40});f.store.set('rooms/OUTCOME/monsters/victim',{creatureType:'humanoid',roomCode:'OUTCOME',ownerUid:'dm',revision:1,spellcasting:{}});const before=clone([...f.store]);await assert.rejects(f.apply(),/before ordinary healing/);assert.deepEqual([...f.store],before);await f.apply({decisions:{target:{outcome:'automatic',targetLiving:'living'}}});assert.equal(f.token().currentHp,r.healing.reduce((sum,row)=>sum+row.total,0));assert.match(f.caster().combat.spellOutcomes[0].results[0].notes,/DM confirmed.*0 HP/);
});

test('explicit condition timers reject invented endings and downgrade attempts rather than guessing one minute',async()=>{
 const {validSpellConditionTimer,resolveSpellConditionDuration}=await import('../spells/spellConditionDuration.js'),{validateSpellBehavior}=await import('../spells/spellBehaviorPresets.js'),{isSpellOutcomeRequest}=await import('../spells/spellOutcomes.js');
 for(const duration of ['tomorrow','1 minute','until-next-week',60,null,{version:1,value:0,unit:'minutes'},{version:1,value:10000,unit:'seconds'},{version:1,value:1,unit:'weeks'},{version:2,value:1,unit:'minutes'},{version:1,value:1,unit:'minutes',extra:true}]){assert.equal(validSpellConditionTimer(duration),false);const s={...spell('sunburst'),behavior:{version:1,presets:['save-damage','condition-on-save'],params:{conditions:[{id:'blinded',when:'failed-save',duration}]}}};assert(validateSpellBehavior(s).length);assert.equal(createSpellOutcomeRequest({spell:s,casterToken:{id:'caster'}}),null);assert.throws(()=>resolveSpellConditionDuration({spellDuration:'Instantaneous'},{duration}),/needs DM review/);}
 const r=makeRequest('blindness-deafness');assert.equal(r.schemaVersion,4);assert.deepEqual(r.capabilities,['condition-timing-v1']);assert.deepEqual(r.conditions[0].duration,{version:1,value:1,unit:'minutes'});assert.equal(isSpellOutcomeRequest({...r,schemaVersion:1}),false);assert.equal(isSpellOutcomeRequest({...r,capabilities:[]}),false);assert.equal(isSpellOutcomeRequest({...r,conditions:[{...r.conditions[0],duration:undefined}]}),false);
});

test('Sunburst-shaped copied presets combine initial type saves with explicit blind duration and ordinary repeat saves',async()=>{
 const s={...spell('sunburst'),id:'copied-sunburst',behavior:{version:1,presets:['save-damage','condition-on-save'],params:{targetTypeEffects:{version:1,rules:[{creatureTypes:['undead','ooze'],saveMode:'disadvantage'}]},conditions:[{id:'blinded',when:'failed-save',duration:{version:1,value:1,unit:'minutes'},repeatSave:'con'}],maxTargets:24}}},request=makeRequest('sunburst',{spell:s}),f=fixture(request,{retry:true,victimOverrides:{creatureType:'ooze',combat:{currentHp:200,maxHp:200,temporaryHp:0}}});
 assert.deepEqual(request.capabilities,['target-type-effects-v1','condition-timing-v1']);await f.apply({decisions:{target:{outcome:'failed-save',acknowledgeTargetTypeSave:true}}});const effect=f.effects()[0];assert.equal(effect.duration.unit,'minutes');assert.equal(effect.duration.value,1);assert.equal(effect.duration.expiresAtWorldTime,160);assert.equal(effect.timing.spell.repeatSave,'con');assert.equal(effect.modifiers.some(modifier=>modifier.kind==='saving-throw'&&modifier.mode==='disadvantage'),false);assert.equal(getEffectExpirationReason(effect,{worldTime:159}),'');assert.equal(getEffectExpirationReason(effect,{worldTime:160}),'world-time-expired');assert.equal(f.victim().combat.currentHp,152);await f.apply();assert.equal(f.effects().length,1);assert.equal(f.victim().combat.currentHp,152);assert.equal(getSpellOutcomeSupport(spell('sunburst')).supported,true);
});

test('inherited long condition durations use exact effect units instead of being clipped to 9999 seconds',async()=>{
 const base=spell('blindness-deafness'),s={...base,duration:'8 hours',targeting:{...base.targeting,duration:{type:'timed',amount:8,unit:'hours',text:'8 hours'}}},request=makeRequest('blindness-deafness',{spell:s}),f=fixture(request);assert.deepEqual(request.conditions[0].duration,{version:1,value:8,unit:'hours'});await f.apply();assert.equal(f.effects()[0].duration.expiresAtWorldTime,28900);assert.equal(getEffectExpirationReason(f.effects()[0],{worldTime:10099}),'');assert.equal(getEffectExpirationReason(f.effects()[0],{worldTime:28900}),'world-time-expired');
});

test('legacy valid timers stay readable but ambiguous and previously clipped condition snapshots require review',async()=>{
 const {isSpellOutcomeRequest}=await import('../spells/spellOutcomes.js'),request=makeRequest('blindness-deafness');request.schemaVersion=1;delete request.capabilities;request.conditions=request.conditions.map(({duration,...row})=>row);assert.equal(isSpellOutcomeRequest(request),true);const f=fixture(request);await f.apply();assert.equal(f.effects()[0].duration.expiresAtWorldTime,160);
 for(const spellDuration of ['Instantaneous','Special','tomorrow','8 hours']){const bad={...request,spellDuration};assert.equal(isSpellOutcomeRequest(bad),false);const g=fixture(bad);await assert.rejects(g.apply(),/pending|Invalid|review|manual resolution/);assert.equal(g.victim().combat.currentHp,40);assert.equal(g.effects().length,0);}
});

test('condition timing does not inherit partial, fractional or contradictory duration text',async()=>{
 const {validSpellConditionDuration:valid,captureSpellConditionDurations:capture}=await import('../spells/spellConditionDuration.js'),condition={id:'blinded',when:'failed-save'};
 for(const duration of ['a trap in 1 minute','1.5 minutes','1 minute and 1 hour','1 minute later','0 minutes','Instantaneous']){assert.equal(valid(condition,{duration}),false,duration);assert.throws(()=>capture([condition],{duration}),/supported duration/);}
 assert.equal(valid(condition,{duration:'Instantaneous',targeting:{duration:{type:'timed',amount:1,unit:'minute'}}}),false);assert.equal(valid(condition,{duration:'1 minute',targeting:{duration:{type:'timed',amount:2,unit:'minute'}}}),false);assert.equal(valid(condition,{duration:'1 minute',targeting:{duration:{type:'instantaneous'}}}),false);
 for(const duration of ['1 minute','Up to 1 minute','Concentration, up to 1 minute','Concentration, 1 minute'])assert.deepEqual(capture([condition],{duration})[0].duration,{version:1,value:1,unit:'minutes'});
});

test('condition timing descriptions identify expiry and repeat-save restrictions without exposing configuration',async()=>{
 const {describeSpellConditionTiming:describe}=await import('../spells/spellConditionDuration.js');assert.equal(describe({duration:{version:1,value:2,unit:'minutes'},repeatSave:'con'}),'2 minutes from casting; CON save at the end of each turn to end');assert.equal(describe({duration:'until-removed'}),'until removed');assert.equal(describe({duration:'until-end-source-turn',nextSourceTurn:true}),'until the caster’s next turn ends');assert.equal(describe({duration:'until-start-target-turn'},{castingContext:{initiative:{combatActive:false}}}),'6 seconds outside combat');assert.match(describe({repeatSave:'wis',repeatWhen:'end-turn-out-of-sight'},{spellDuration:'1 minute'}),/out of sight of the caster/);assert.match(describe({duration:'tomorrow'}),/needs DM review/);assert.match(describe(null),/needs DM review/);
});

import {validSpellRiders,describeSpellRider,assertSavingThrowRiderPayment} from '../spells/spellRiders.js';
import {captureSpellTurnAnchor} from '../combat/spellTurnClock.js';
import {validSpellOutcomeProtocol} from '../spells/spellOutcomeProtocol.js';
const nextSaveRider=()=>({id:'next-save',when:'failed-save',duration:'until-end-source-turn',nextTurn:true,consumeOn:'saving-throw-made',saveConsumptionVersion:1,modifiers:[{kind:'saving-throw-die',mode:'penalty',value:4}]});
const nextSaveSpell=()=>({...spell('mind-sliver'),id:'custom-next-save-rider',name:'Custom next-save spell',behavior:{version:1,presets:['save-damage'],params:{maxTargets:1,initialDamage:true,riders:[nextSaveRider()]}}});
const nextSaveRoom=(ends=0,activeKey='characters:source')=>({worldTime:100,initiativeState:{combatActive:true,currentCombatantId:activeKey==='characters:source'?'caster-alias':'target',initiativeOrder:[{tokenId:'caster-alias'},{tokenId:'target'}],turnCounter:5+ends},spellTurns:{schemaVersion:1,combatSerial:3,revision:5+ends,activeKey,participants:{'caster-alias':'characters:source',target:'characters:victim'},tokens:{'characters:source':{starts:ends+1,ends},'characters:victim':{starts:1,ends:0}}}});
function nextSaveRequest(room=nextSaveRoom()){return captureSpellTurnAnchor(makeRequest('mind-sliver',{spell:nextSaveSpell()}),room,'characters:source');}
test('next-save riders require a supported die, explicit consumption version and next-source-turn ending',()=>{
 assert.equal(validSpellRiders([nextSaveRider()]),true);assert.match(describeSpellRider(nextSaveRider()),/Subtract 1d4 from the next saving throw until the end of the caster next turn/);
 for(const mutate of [r=>delete r.saveConsumptionVersion,r=>r.saveConsumptionVersion=2,r=>r.nextTurn=false,r=>r.duration='until-end-target-turn',r=>r.consumeOn='attack-made',r=>r.modifiers.push({kind:'speed',mode:'penalty',value:10}),r=>r.modifiers[0].value=1]){const row=nextSaveRider();mutate(row);assert.equal(validSpellRiders([row]),false);}
 const ability=nextSaveRider();ability.modifiers[0].ability='con';assert.equal(validSpellRiders([ability]),true);assert.match(describeSpellRider(ability),/next CON saving throw/);assert.equal(getSpellOutcomeSupport(spell('mind-sliver')).supported,true);
});
test('next-save declarations require a new capability and reject downgrades before character or monster payment',async()=>{
 const s=nextSaveSpell(),r=nextSaveRequest();assert.equal(getSpellOutcomeSupport(s).supported,true);assert.equal(r.schemaVersion,4);assert.deepEqual(r.capabilities,['rider-save-consumption-v1','rider-turn-timing-v1']);assert.equal(validSpellOutcomeProtocol(r),true);assert.doesNotThrow(()=>assertSavingThrowRiderPayment(r,s.id,s.behavior.params.riders));
 for(const mutate of [r=>r.schemaVersion=1,r=>r.capabilities=[],r=>r.riders[0].modifiers[0].value=6,r=>r.riders=[]]){const bad=clone(r);mutate(bad);assert.throws(()=>assertSavingThrowRiderPayment(bad,s.id,s.behavior.params.riders),/next-save effect rules changed/);const actor={magic:{knownSpellIds:[s.id]},combat:{currentHp:20,maxHp:20}};assert.throws(()=>applyConfirmedSpellCast(actor,s,{kind:'cantrip',level:0,outcomeRequest:bad}),/next-save effect rules changed/);assert.equal(actor.combat.spellOutcomes,undefined);}
 const downgraded=clone(r);downgraded.schemaVersion=1;delete downgraded.capabilities;assert.equal(validSpellOutcomeProtocol(downgraded),false);const {applyConfirmedMonsterSpellCast}=await import('../combat/monsterSpellcasting.js');const monster={spellcasting:{enabled:true,spells:[{id:'custom-entry',sourceId:s.id,name:s.name,usage:'atWill',level:0}]}};const bad=clone(r);bad.riders=[];assert.throws(()=>applyConfirmedMonsterSpellCast(monster,{id:'custom-entry'},s,{outcomeRequest:bad}),/next-save effect rules changed/);
});
test('next-save rider application anchors to the original caster actor, survives its current turn and unrelated summon turns',async()=>{
 const room=nextSaveRoom(),f=fixture(nextSaveRequest(room),{retry:true});Object.assign(f.store.get('rooms/OUTCOME'),room);await f.apply();assert.equal(f.effects().length,1);const effect=normalizeEffectInstance(f.effects()[0]);assert.equal(effect.spell.consumeOn,'saving-throw-made');assert.equal(effect.spell.saveConsumptionVersion,1);assert.equal(effect.spell.turnExpiry.key,'characters:source');assert.equal(effect.spell.turnExpiry.threshold,2);assert.equal(effect.spell.turnExpiry.tokenId,'caster');assert.equal(getEffectExpirationReason(effect,{worldTime:100,initiative:nextSaveRoom(1).initiativeState,spellTurns:nextSaveRoom(1).spellTurns}),'');const summon=nextSaveRoom(1);summon.initiativeState.currentCombatantId='new-summon';summon.initiativeState.turnCounter+=30;assert.equal(getEffectExpirationReason(effect,{worldTime:100,initiative:summon.initiativeState,spellTurns:summon.spellTurns}),'');const next=nextSaveRoom(2);assert.equal(getEffectExpirationReason(effect,{worldTime:100,initiative:next.initiativeState,spellTurns:next.spellTurns}),'turn-duration-expired');assert.equal((await f.apply()).alreadyApplied,true);assert.equal(f.effects().length,1);
});
test('an off-turn next-save cast expires after the next caster ending rather than an extra full round',async()=>{
 const room=nextSaveRoom(0,'characters:victim'),f=fixture(nextSaveRequest(room));Object.assign(f.store.get('rooms/OUTCOME'),room);await f.apply();const effect=normalizeEffectInstance(f.effects()[0]);assert.equal(effect.spell.turnExpiry.threshold,1);const next=nextSaveRoom(1);assert.equal(getEffectExpirationReason(effect,{worldTime:100,initiative:next.initiativeState,spellTurns:next.spellTurns}),'turn-duration-expired');
});
test('an untracked combat next-save effect rejects damage, receipt and effect writes together instead of guessing its ending',async()=>{
 const request=nextSaveRequest();delete request.castingContext.spellTurns;const f=fixture(request),before=clone([...f.store]);await assert.rejects(f.apply(),/tracked caster turn/);assert.deepEqual([...f.store],before);
});
test('a failed save against a next-save spell applies its rider even when its damage is immune; a successful save does not',async()=>{
 const room=nextSaveRoom(),f=fixture(nextSaveRequest(room),{victimOverrides:{damageImmunities:['psychic']}});Object.assign(f.store.get('rooms/OUTCOME'),room);await f.apply();assert.equal(f.victim().combat.currentHp,40);assert.equal(f.effects().length,1);const other=fixture(nextSaveRequest(room));Object.assign(other.store.get('rooms/OUTCOME'),room);await other.apply({decisions:{target:{outcome:'saved'}}});assert.equal(other.effects().length,0);
});

test('next-save effects already expired at resolution leave damage intact and record why no effect was added',async()=>{
 const room=nextSaveRoom(),f=fixture(nextSaveRequest(room)),current=nextSaveRoom(2);Object.assign(f.store.get('rooms/OUTCOME'),current);const result=await f.apply();assert.equal(f.effects().length,0);assert.equal(result.results[0].damage,f.caster().combat.spellOutcomes[0].damage[0].total);assert.match(result.results[0].notes,/expired before/);
});
test('outside-combat next-save effects retain the explicit six-campaign-second fallback and require a valid saved expiry',async()=>{
 const f=fixture(makeRequest('mind-sliver',{spell:nextSaveSpell()}));Object.assign(f.store.get('rooms/OUTCOME'),{worldTime:100});await f.apply();const effect=normalizeEffectInstance(f.effects()[0]);assert.equal(effect.duration.mode,'world-time');assert.equal(effect.duration.expiresAtWorldTime,106);assert.equal(effect.spell.saveConsumptionNeedsReview,undefined);assert.equal(getEffectExpirationReason(effect,{worldTime:106}),'world-time-expired');const malformed=clone(f.effects()[0]);malformed.duration.expiresAtWorldTime=null;assert.equal(normalizeEffectInstance(malformed).spell.saveConsumptionNeedsReview,true);
});
test('missing, altered or unfamiliar saved caster-turn metadata becomes reviewable rather than an indefinite next-save penalty',async()=>{
 const room=nextSaveRoom(),f=fixture(nextSaveRequest(room));Object.assign(f.store.get('rooms/OUTCOME'),room);await f.apply();for(const mutate of [s=>delete s.turnExpiry,s=>s.turnExpiry.phase='starts',s=>s.turnExpiry.threshold=0,s=>s.turnExpiry.key='characters:other',s=>s.turnExpiry.revision='5']){const input=clone(f.effects()[0]);mutate(input.timing.spell);const record=normalizeEffectInstance(input);assert.equal(record.spell.saveConsumptionNeedsReview,true);const {savingThrowConsumedEffectIds}=await import('../combat/savingThrowConsumption.js');assert.throws(()=>savingThrowConsumedEffectIds([record],'int'),/needs DM review/);}
});

function linkedAmountFixture(){
 const request=makeRequest('chain-lightning',{target:{linkedPrimaryTargetId:'target',affectedTokens:[{id:'target'},{id:'chain-other'}]},tokens:[{id:'target',linkedCharacterId:'victim',x:50,y:50},{id:'chain-other',linkedMonsterId:'chain-other',x:60,y:50}]}),f=fixture(request,{retry:true,targetOverrides:{currentHp:100,maxHp:100,x:50,y:50},victimOverrides:{abilities:{scores:{dex:10}},damageResistances:['lightning'],combat:{currentHp:100,maxHp:100,temporaryHp:0}}});
 f.store.set('rooms/OUTCOME/tokens/chain-other',{id:'chain-other',name:'Secondary',linkedMonsterId:'chain-other',x:60,y:50,currentHp:100,maxHp:100});f.store.set('rooms/OUTCOME/monsters/chain-other',{roomCode:'OUTCOME',ownerUid:'dm',revision:1,abilities:{dex:10},spellcasting:{}});return f;
}
test('linked damage resolves one shared roll against separate saves and defenses without changing after ordinary movement',async()=>{
 const f=linkedAmountFixture(),before=clone([...f.store]);await assert.rejects(f.apply(),/Confirm primary target visibility/);assert.deepEqual([...f.store],before);f.token().x=99;f.store.get('rooms/OUTCOME/tokens/chain-other').y=99;const result=await f.apply({decisions:{$spell:{acknowledgeLinkedTargets:true},target:{outcome:'failed-save'},'chain-other':{outcome:'saved'}}});assert.equal(result.results.length,2);assert.equal(f.victim().combat.currentHp,75);assert.equal(f.store.get('rooms/OUTCOME/tokens/chain-other').currentHp,75);assert.equal(f.caster().combat.spellOutcomes[0].damage[0].total,50);assert.equal(f.caster().combat.spellOutcomes[0].linkedTargetReview.confirmedPrimaryVisibility,true);const snapshot=clone([...f.store]);assert.equal((await f.apply()).alreadyApplied,true);assert.deepEqual([...f.store],snapshot);
});
test('linked saving throws require DM review and bind the recorded primary/secondary geometry',async()=>{
 const {recordSavingThrow}=await import('../combat/savingThrowPersistence.js'),f=linkedAmountFixture(),before=clone([...f.store]);await assert.rejects(recordSavingThrow({...f.deps,targetId:'target',random:()=>.5}),/Confirm primary target visibility/);assert.deepEqual([...f.store],before);const saved=await recordSavingThrow({...f.deps,targetId:'target',options:{acknowledgeLinkedTargets:true},random:()=>.5});assert.match(saved.roll.notes.join(' '),/DM confirmed primary visibility/);const request=f.caster().combat.spellOutcomes[0];request.linkedTargets.primaryTokenId='chain-other';assert.equal((await import('../spells/spellOutcomes.js')).isSpellOutcomeRequest(request),true);const changed=clone([...f.store]);await assert.rejects(f.apply({decisions:{$spell:{acknowledgeLinkedTargets:true},'chain-other':{outcome:'saved'}}}),/changed after the DM recorded/);assert.deepEqual([...f.store],changed);
});

function terrainFixture({empty=false,expired=false}={}){
 const request=makeRequest('ice-storm',empty?{target:{geometry:{shape:'cylinder',anchor:{x:500,y:500},sizePixels:200,verticalBounds:{minFeet:0,maxFeet:40,heightFeet:40}},affectedTokens:[]}}:{}),f=fixture(request,{retry:true});f.store.set('rooms/OUTCOME',{dmUid:'dm',worldTime:expired?106:100});return {request,...f};
}

test('ground terrain commits with mixed damage once and review failure leaves both HP and area unchanged',async()=>{
 const f=terrainFixture(),before=clone([...f.store]);await assert.rejects(f.apply(),/Confirm the mapped ground/);assert.deepEqual([...f.store],before);const decisions={target:{outcome:'failed-save'},$spell:{terrainReviewed:true,terrainElevation:0}},result=await f.apply({decisions});assert.equal(result.terrainResult.status,'active');assert.equal(f.victim().combat.currentHp,19);assert.equal(f.token().currentHp,19);assert.equal(f.store.get('rooms/OUTCOME').spellTerrains.length,1);const area=clone(f.store.get('rooms/OUTCOME').spellTerrains[0]);assert.equal((await f.apply({decisions})).alreadyApplied,true);assert.deepEqual(f.store.get('rooms/OUTCOME').spellTerrains,[area]);assert.equal(f.caster().combat.spellOutcomes[0].terrainResult.reviewedByUid,'dm');
});

test('an empty ground area still activates, while delayed terrain expiration never suppresses the original damage',async()=>{
 const empty=terrainFixture({empty:true});await empty.apply({decisions:{$spell:{terrainReviewed:true,terrainElevation:0}}});assert.equal(empty.store.get('rooms/OUTCOME').spellTerrains.length,1);assert.equal(empty.caster().combat.spellOutcomes[0].results.length,0);assert.equal(empty.victim().combat.currentHp,40);
 const late=terrainFixture({expired:true}),result=await late.apply({decisions:{target:{outcome:'saved'},$spell:{terrainReviewed:true,terrainElevation:0}}});assert.equal(result.terrainResult.status,'expired-before-resolution');assert.equal(late.store.get('rooms/OUTCOME').spellTerrains,undefined);assert.equal(late.victim().combat.currentHp,32);
});

test('full or malformed active terrain refuses the entire result before damage writes',async()=>{
 const f=terrainFixture(),decision={$spell:{terrainReviewed:true,terrainElevation:0},target:{outcome:'failed-save'}},{prepareSpellTerrain}=await import('../spells/spellTerrain.js'),zone=prepareSpellTerrain(f.request,decision.$spell,{worldTime:100},'dm');f.store.get('rooms/OUTCOME').spellTerrains=Array.from({length:64},(_,i)=>({...zone,id:'terrain-existing-'+i}));let before=clone([...f.store]);await assert.rejects(f.apply({decisions:decision}),/Resolve existing spell terrain/);assert.deepEqual([...f.store],before);f.store.get('rooms/OUTCOME').spellTerrains=[{...zone,area:{}}];before=clone([...f.store]);await assert.rejects(f.apply({decisions:decision}),/DM review/);assert.deepEqual([...f.store],before);
});


test('canonical Mind Sliver scales with total character level while keeping its Intelligence save and one-use rider',()=>{
 for(const [level,dice] of [[1,1],[5,2],[11,3],[17,4],[20,4]]){const request=makeRequest('mind-sliver',{characterLevel:level,slot:{kind:'cantrip',level:0,spellSaveDc:18}});assert.equal(request.damage[0].formula,dice+'d6');assert.equal(request.damage[0].damageType,'psychic');assert.equal(request.save.ability,'int');assert.equal(request.save.dc,18);assert.equal(request.maxTargets,1);assert.equal(request.riders[0].consumeOn,'saving-throw-made');assert.equal(request.riders[0].modifiers[0].value,4);assert.deepEqual(request.capabilities,['rider-save-consumption-v1','target-limit-v1','rider-turn-timing-v1']);assert.deepEqual(request.targetLimit,{version:1,maximum:1});assert.equal(getSpellTargetAmounts(request,'target',{target:{outcome:'saved'}}).damage,0);}
});

test('canonical Mind Sliver commits damage and its secondary effect together, with immunity and a successful save handled separately',async()=>{
 for(const outcome of ['failed-save','saved'])for(const immune of [false,true]){const room=nextSaveRoom(),request=captureSpellTurnAnchor(makeRequest('mind-sliver',{characterLevel:17,slot:{kind:'cantrip',level:0,spellSaveDc:18}}),room,'characters:source'),f=fixture(request,{victimOverrides:{damageImmunities:immune?['psychic']:[]}});Object.assign(f.store.get('rooms/OUTCOME'),room);const result=await f.apply({decisions:{target:{outcome}}});assert.equal(f.effects().length,outcome==='failed-save'?1:0);assert.equal(result.results[0].damage,!immune&&outcome==='failed-save'?16:0);assert.equal(f.victim().combat.currentHp,!immune&&outcome==='failed-save'?29:40);if(f.effects().length){const effect=normalizeEffectInstance(f.effects()[0]);assert.equal(effect.spell.id,'mind-sliver');assert.equal(effect.spell.turnExpiry.threshold,2);assert.equal(effect.spell.consumeOn,'saving-throw-made');}assert.equal((await f.apply()).alreadyApplied,true);}
});

test('a renamed Mind Sliver copy keeps its complete recipe while an older explicitly manual copy remains independent',async()=>{
 const {createIndependentSpellCopy}=await import('../spells/spellCreator.js'),{getSpellBehavior}=await import('../spells/spellBehaviorPresets.js'),{normalizeHomebrewSpell,homebrewSpellToCharacterCopy}=await import('../spells/spellModel.js');const original=spell('mind-sliver'),before=clone(original),copy=createIndependentSpellCopy(original);copy.name='Independent Psychic Splinter';const saved=normalizeHomebrewSpell(copy),character=homebrewSpellToCharacterCopy(saved,{idFactory:()=> 'psychic-splinter'}),request=makeRequest('mind-sliver',{spell:character,slot:{kind:'cantrip',level:0,spellSaveDc:15}});assert.equal(request.spellId,character.id);assert.equal(request.riders[0].saveConsumptionVersion,1);assert.equal(getSpellBehavior(character).spec.params.initialDamage,true);assert.deepEqual(original,before);const legacy={...clone(original),id:'legacy-mind-sliver',behavior:{version:1,presets:['manual'],params:{}}};assert.equal(getSpellOutcomeSupport(legacy).supported,false);assert.deepEqual(getSpellBehavior(legacy).riders,[]);
});

test('canonical character and monster cantrips cannot drop or change Mind Sliver’s next-save declaration before payment',async()=>{
 const {applyConfirmedMonsterSpellCast}=await import('../combat/monsterSpellcasting.js');const original=spell('mind-sliver'),request=makeRequest('mind-sliver',{slot:{kind:'cantrip',level:0,spellSaveDc:15}}),actor={magic:{knownSpellIds:['mind-sliver'],slots:{1:2},slotUsage:{normal:{1:1}}},combat:{}},before=clone(actor),paid=applyConfirmedSpellCast(actor,{...original,known:true},{kind:'cantrip',level:0,outcomeRequest:request});assert.deepEqual(actor,before);assert.deepEqual(paid.magic.slotUsage,actor.magic.slotUsage);assert.equal(paid.combat.spellOutcomes[0].spellId,'mind-sliver');const monster={spellcasting:{enabled:true,spells:[{id:'sliver-entry',sourceId:'mind-sliver',name:'Mind Sliver',usage:'atWill',level:0}]}},monsterPaid=applyConfirmedMonsterSpellCast(monster,{id:'sliver-entry'},original,{outcomeRequest:request});assert.equal(monsterPaid.spellcasting.spellOutcomes[0].spellId,'mind-sliver');for(const mutate of [r=>r.riders=[],r=>r.riders[0].modifiers[0].value=6,r=>r.capabilities=[]]){const bad=clone(request);mutate(bad);assert.throws(()=>applyConfirmedSpellCast(actor,{...original,known:true},{kind:'cantrip',level:0,outcomeRequest:bad}),/next-save effect rules changed/);assert.throws(()=>applyConfirmedMonsterSpellCast(monster,{id:'sliver-entry'},original,{outcomeRequest:bad}),/next-save effect rules changed/);}
});
