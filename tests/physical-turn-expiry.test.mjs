import assert from 'node:assert/strict';
import test from 'node:test';
import {advanceSpellTurns} from '../combat/spellTurnClock.js';
import {capturePhysicalTurnExpiry,validPhysicalTurnExpiry,physicalTurnExpiryState} from '../combat/physicalTurnExpiry.js';
const hero={id:'hero',linkedCharacterId:'hero'},own={id:'own',linkedMonsterId:'ogre'},other={id:'other',linkedMonsterId:'ogre'},order=[hero,other,own].map(row=>({tokenId:row.id})),participants={hero:'characters:hero',own:'monsters:ogre',other:'monsters:ogre'};
const state=(id,n,active=true)=>({combatActive:active,currentCombatantId:id,turnCounter:n,initiativeOrder:order});
const start=()=>advanceSpellTurns(null,{},state('hero',0),{toToken:hero,participants});
const step=(clock,from,to,n)=>advanceSpellTurns(clock,state(from.id,n-1),state(to.id,n),{fromToken:from,toToken:to,participants});
const capture=(clock=start(),initiative=state('hero',0),options={})=>capturePhysicalTurnExpiry({clock,initiative,key:'monsters:ogre',tokenId:'own',phase:'ends',nextTurn:true,...options});
const context=(clock,initiative)=>({spellTurns:clock,initiative,worldTime:100});
for(const phase of ['starts','ends'])test('a different monster body cannot satisfy the '+phase+' boundary',()=>{
 const a=start(),expiry=capture(a,state('hero',0),{phase}),b=step(a,hero,other,1),c=step(b,other,own,2);
 const unrelated=phase==='starts'?context(b,state('other',1)):context(c,state('own',2));
 assert.equal(physicalTurnExpiryState(expiry,unrelated).expirationReason,'');assert.equal(physicalTurnExpiryState(expiry,unrelated).needsReview,false);
 const completed=phase==='starts'?context(c,state('own',2)):context(step(c,own,hero,3),state('hero',3));
 assert.equal(physicalTurnExpiryState(expiry,completed).expirationReason,'turn-duration-expired');
});
test('a same-template active monster cannot make another creature wait an extra turn',()=>{
 const clock=step(start(),hero,other,1),expiry=capture(clock,state('other',1));assert.equal(expiry.atCount,1);
});
test('casting during its own turn distinguishes this end from the next end',()=>{
 const a=step(step(start(),hero,other,1),other,own,2),next=capture(a,state('own',2)),current=capture(a,state('own',2),{nextTurn:false});
 assert.equal(next.atCount,2);assert.equal(current.atCount,1);
 const b=step(a,own,hero,3);assert.equal(physicalTurnExpiryState(next,context(b,state('hero',3))).expirationReason,'');assert.equal(physicalTurnExpiryState(current,context(b,state('hero',3))).expirationReason,'turn-duration-expired');
 const c=step(step(step(b,hero,other,4),other,own,5),own,hero,6);assert.equal(physicalTurnExpiryState(next,context(c,state('hero',6))).expirationReason,'turn-duration-expired');
});
test('capture rejects aggregate-only, unverified, invalid or overflowing history without altering input',()=>{
 const base=start(),before=JSON.stringify(base);
 for(const mutate of [clock=>delete clock.physicalTurns,clock=>delete clock.participants.own,clock=>clock.participants.own='monsters:other',clock=>clock.physicalTurns.version=99,clock=>clock.physicalTurns.tokens['token:own'].ends=Number.MAX_SAFE_INTEGER]){const clock=structuredClone(base);mutate(clock);assert.throws(()=>capture(clock),/turn|DM review/);}
 assert.equal(JSON.stringify(base),before);
});
test('restarted, missing, relinked or regressed history requires review rather than guessing expiry',()=>{
 const base=start(),expiry=capture(base),mutations=[clock=>delete clock.physicalTurns,clock=>clock.physicalTurns.version=99,clock=>clock.physicalTurns.generation++,clock=>delete clock.physicalTurns.tokens['token:own'],clock=>clock.participants.own='monsters:other',clock=>clock.revision=-1];
 for(const mutate of mutations){const clock=structuredClone(base);mutate(clock);const result=physicalTurnExpiryState(expiry,context(clock,state('hero',0)),{expiresAtWorldTime:1});assert.equal(result.needsReview,true);assert.equal(result.expirationReason,'');}
 const clock=structuredClone(base);clock.physicalTurns.tokens['token:own'].ends=4;const later=capture(clock);clock.physicalTurns.tokens['token:own'].ends=3;assert(physicalTurnExpiryState(later,context(clock,state('hero',0))).needsReview);
});
test('removing the bound body uses its time fallback even when another same-template body remains',()=>{
 const base=start(),expiry=capture(base),ctx=context(base,{...state('other',1),initiativeOrder:order.filter(row=>row.tokenId!=='own')});
 assert.equal(physicalTurnExpiryState(expiry,ctx,{expiresAtWorldTime:106}).expirationReason,'');ctx.worldTime=106;assert.equal(physicalTurnExpiryState(expiry,ctx,{expiresAtWorldTime:106}).expirationReason,'world-time-expired');
});
test('a different fight uses world time and cannot reuse another combat’s counters',()=>{
 const base=start(),expiry=capture(base),clock={...base,combatSerial:base.combatSerial+1},ctx={...context(clock,state('hero',0)),worldTime:106};assert.equal(physicalTurnExpiryState(expiry,ctx,{expiresAtWorldTime:106}).expirationReason,'world-time-expired');
});
test('navigation and order edits do not fabricate an ending',()=>{
 const a=start(),expiry=capture(a),b=step(a,hero,other,1),back=advanceSpellTurns(b,state('other',1),state('hero',0),{fromToken:other,toToken:hero,participants});
 assert.equal(physicalTurnExpiryState(expiry,context(back,state('hero',0))).expirationReason,'');
 const edit=advanceSpellTurns(b,state('other',1),{...state('own',1),initiativeOrder:[...order].reverse()},{fromToken:other,toToken:own,participants});assert.equal(physicalTurnExpiryState(expiry,context(edit,state('own',1))).expirationReason,'');
});
test('malformed saved thresholds and unknown fields cannot become a valid versioned ending',()=>{
 const expiry=capture();assert(validPhysicalTurnExpiry(expiry));
 for(const patch of [{version:99},{scope:'actor'},{tokenId:'bad/id'},{key:'characters:hero'},{atCount:expiry.baseline},{atCount:expiry.baseline+3},{physicalGeneration:0},{extra:true},{baseline:-1}]){const value={...expiry,...patch};assert.equal(validPhysicalTurnExpiry(value),false);assert.equal(physicalTurnExpiryState(value,{}).needsReview,true);}
});

import {captureSpellTurnAnchor,prepareSpellTurnExpiry} from '../combat/spellTurnClock.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {getEffectExpirationReason} from '../effects/effectDuration.js';
const cantripRiders=['chill-touch','frostbite','mind-sliver','ray-of-frost','shocking-grasp','vicious-mockery'].flatMap(id=>getSpellBehavior(getDefaultSpellById(id)).riders.map(rule=>({id,rule})));
for(const {id,rule}of cantripRiders)test('actual '+id+' / '+rule.id+' retains physical timing through capture and effect normalization',()=>{
 const sourceBound=rule.duration.includes('source'),source=sourceBound?own:hero,target=sourceBound?{tokenId:'hero',characterId:'hero'}:{tokenId:'own',monsterId:'ogre'},sourceActorKey=sourceBound?'monsters:ogre':'characters:hero',a=start(),initial=state('hero',0);
 const request=captureSpellTurnAnchor({turnTimingVersion:1,sourceTokenId:source.id,riders:[rule],targets:[target],castingContext:{worldTime:100}},{worldTime:100,spellTurns:a,initiativeState:initial},sourceActorKey),expiry=prepareSpellTurnExpiry(request,rule,target);
 assert(validPhysicalTurnExpiry(expiry));
 const record=normalizeEffectInstance({id:'effect-'+id+'-'+rule.id,name:id,type:'debuff',definitionId:'spell-rider',roomCode:'TEST',createdByUid:'dm',sourceId:source.id,targetTokenId:target.tokenId,duration:{mode:rule.duration,expiresAtWorldTime:106},modifiers:rule.modifiers,spell:{id,riderId:rule.id,sourceActorKey,targetActorKey:sourceBound?'characters:hero':'monsters:ogre',turnExpiry:expiry,...(rule.consumeOn?{consumeOn:rule.consumeOn,...(rule.saveConsumptionVersion?{saveConsumptionVersion:rule.saveConsumptionVersion}:{})}:{})}});
 assert.deepEqual(record.spell.turnExpiry,expiry);
 const reloaded=normalizeEffectInstance(JSON.parse(JSON.stringify(serializeEffectInstance(record))));assert.deepEqual(reloaded.spell.turnExpiry,expiry);if(rule.consumeOn==='saving-throw-made')assert.notEqual(reloaded.spell.saveConsumptionNeedsReview,true);
 const b=step(a,hero,other,1),c=step(b,other,own,2),starts=rule.duration.includes('start'),wrong=starts?context(b,state('other',1)):context(c,state('own',2));
 assert.equal(getEffectExpirationReason(record,wrong),'');
 const right=starts?context(c,state('own',2)):context(step(c,own,hero,3),state('hero',3));assert.equal(getEffectExpirationReason(record,right),'turn-duration-expired');assert.equal(getEffectExpirationReason(reloaded,wrong),'');assert.equal(getEffectExpirationReason(reloaded,right),'turn-duration-expired');
});
test('versioned capture retains only verified participating physical counters; character aliases keep actor timing',()=>{
 const a=start(),rule=getSpellBehavior(getDefaultSpellById('mind-sliver')).riders[0],request=captureSpellTurnAnchor({turnTimingVersion:1,sourceTokenId:'hero-alias',riders:[rule],targets:[{tokenId:'own',monsterId:'ogre'}]},{spellTurns:a,initiativeState:state('hero',0)},'characters:hero');
 assert.deepEqual(Object.keys(request.castingContext.spellTurns.physicalTurns.tokens).sort(),['token:own']);
 assert.deepEqual(request.castingContext.spellTurns.participants,{own:'monsters:ogre'});
 const expiry=prepareSpellTurnExpiry(request,rule,request.targets[0]);assert.equal(expiry.key,'characters:hero');assert.equal(expiry.threshold,2);assert.equal(expiry.version,undefined);
});
test('untracked or unknown versioned monster endings cannot fall back to a shared library threshold',()=>{
 const a=start(),rule=getSpellBehavior(getDefaultSpellById('frostbite')).riders[0],base={turnTimingVersion:1,sourceTokenId:'hero',riders:[rule],targets:[{tokenId:'own',monsterId:'ogre'}]};
 for(const mutate of [clock=>delete clock.physicalTurns,clock=>clock.physicalTurns.generation=0,clock=>clock.participants.own='monsters:other']){const clock=structuredClone(a);mutate(clock);assert.throws(()=>{const request=captureSpellTurnAnchor(base,{spellTurns:clock,initiativeState:state('hero',0)},'characters:hero');prepareSpellTurnExpiry(request,rule,request.targets[0]);},/physical|DM review|creature/);}
 assert.throws(()=>captureSpellTurnAnchor({...base,castingContext:{initiative:state('hero',0)}},{initiativeState:state('hero',0)},'characters:hero'),/physical.*DM review/);
 assert.throws(()=>captureSpellTurnAnchor({...base,turnTimingVersion:99},{spellTurns:a,initiativeState:state('hero',0)},'characters:hero'),/version|DM review/);
});


test('removing and readding a body retains its previous ending and never grants a fresh baseline',()=>{
 const a=start(),b=step(a,hero,other,1),ownStarted=step(b,other,own,2),onceEnded=step(ownStarted,own,hero,3),later=capture(onceEnded,state('hero',3)),shorter=order.filter(row=>row.tokenId!=='own'),removed=advanceSpellTurns(onceEnded,state('hero',3),{...state('other',4),initiativeOrder:shorter},{fromToken:hero,toToken:other,participants:{hero:participants.hero,other:participants.other}});
 assert.equal(removed.physicalTurns.tokens['token:own'].ends,1);
 const readded=advanceSpellTurns(removed,{...state('other',4),initiativeOrder:shorter},state('own',5),{fromToken:other,toToken:own,participants});assert.equal(readded.physicalTurns.generation,a.physicalTurns.generation);assert.equal(physicalTurnExpiryState(later,context(readded,state('own',5))).expirationReason,'');
 const ended=step(readded,own,hero,6);assert.equal(physicalTurnExpiryState(later,context(ended,state('hero',6))).expirationReason,'turn-duration-expired');
});

test('missing initiative state requires review even when another counter suggests the effect ended',()=>{
 const clock=start(),expiry=capture(clock);clock.physicalTurns.tokens['token:own'].ends=10;
 for(const initiative of [{},{combatActive:true},{combatActive:'true',initiativeOrder:order}])assert.equal(physicalTurnExpiryState(expiry,context(clock,initiative)).needsReview,true);
});

import {getSpellBehaviorSpec} from '../spells/spellBehaviorPresets.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {validSpellOutcomeProtocol as publishedProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';
import {castInterruptionSignature} from '../combat/castInterruptions.js';
function versionedRequest(){
 const canonical=getDefaultSpellById('frostbite'),behavior=getSpellBehaviorSpec(canonical);delete behavior.params.targetLimit;behavior.params.maxTargets=24;
 const old=createSpellOutcomeRequest({id:'physical-turn-contract',spell:{...canonical,behavior},slot:{kind:'cantrip',level:0,spellSaveDc:13},casterToken:hero,tokens:[hero],target:{affectedTokens:[hero]},random:()=>.5});
 return {...old,sourceActorKey:'characters:hero',schemaVersion:4,turnTimingVersion:1,capabilities:['rider-turn-timing-v1']};
}
test('versioned rider timing negotiates independently of other new capabilities and older readers reject it',()=>{
 const request=versionedRequest();assert(isSpellOutcomeRequest(request));assert.equal(publishedProtocol(request),false);
 for(const patch of [{turnTimingVersion:99},{capabilities:[]},{capabilities:['unknown-turns']},{riders:[]}])assert.equal(isSpellOutcomeRequest({...request,...patch}),false);
 const stripped=structuredClone(request);delete stripped.turnTimingVersion;assert.equal(isSpellOutcomeRequest(stripped),false);
 const downgraded=structuredClone(request);delete downgraded.turnTimingVersion;delete downgraded.capabilities;downgraded.schemaVersion=1;assert(isSpellOutcomeRequest(downgraded));assert(publishedProtocol(downgraded));
});
test('a timing declaration is part of the immutable interruption identity',()=>{
 const request=versionedRequest(),signature=castInterruptionSignature(request),stripped=structuredClone(request);delete stripped.turnTimingVersion;assert.notEqual(castInterruptionSignature(stripped),signature);assert.equal(castInterruptionSignature(structuredClone(request)),signature);
});
test('a captured timing packet cannot include an unrelated creature’s physical counters',()=>{
 const a=start(),request=captureSpellTurnAnchor(versionedRequest(),{spellTurns:a,initiativeState:state('hero',0)},'characters:hero');assert(isSpellOutcomeRequest(request));
 const bad=structuredClone(request);bad.castingContext.spellTurns.physicalTurns.tokens['token:unrelated']={starts:1,ends:0};bad.castingContext.spellTurns.participants.unrelated='monsters:ogre';assert.equal(isSpellOutcomeRequest(bad),false);
 const malformed=structuredClone(request);malformed.castingContext.spellTurns.physicalTurns.version=99;assert.equal(isSpellOutcomeRequest(malformed),false);
});


import {validSpellRiderTurnCapture,assertSpellRiderTurnPayment} from '../spells/spellRiderTurnCapture.js';
test('malformed captured participant links are invalid instead of crashing the result panel',()=>{
 const a=start(),request=captureSpellTurnAnchor(versionedRequest(),{spellTurns:a,initiativeState:state('hero',0)},'characters:hero');
 for(const value of [null,7,{},[],false]){const bad=structuredClone(request);bad.castingContext.spellTurns.participants.hero=value;assert.equal(validSpellRiderTurnCapture(bad),false);assert.equal(isSpellOutcomeRequest(bad),false);}
 for(const value of [undefined,null,7,'monsters:'])assert.equal(validSpellRiderTurnCapture({...request,sourceActorKey:value}),false);
});
test('a legacy readable packet cannot downgrade a new timed-rider resource payment',()=>{
 const request=versionedRequest(),spell=getDefaultSpellById('frostbite'),rules=getSpellBehavior(spell).riders,options={slotLevel:0,visibility:'shared'};
 assert.doesNotThrow(()=>assertSpellRiderTurnPayment(request,spell.id,rules,options));
 const mutations=[r=>delete r.turnTimingVersion,r=>r.turnTimingVersion=99,r=>r.capabilities=[],r=>r.slotLevel=1,r=>r.spellId='other-spell',r=>r.riders[0].duration='until-start-target-turn'];
 for(const mutate of mutations){const bad=structuredClone(request);mutate(bad);assert.throws(()=>assertSpellRiderTurnPayment(bad,spell.id,rules,options),/before spending/);}
 const legacy=structuredClone(request);delete legacy.turnTimingVersion;delete legacy.capabilities;legacy.schemaVersion=1;assert(isSpellOutcomeRequest(legacy));assert.throws(()=>assertSpellRiderTurnPayment(legacy,spell.id,rules,options),/before spending/);
 assert.throws(()=>assertSpellRiderTurnPayment(request,spell.id,rules,{...options,visibility:'dm'}),/before spending/);
 assert.doesNotThrow(()=>assertSpellRiderTurnPayment(null,spell.id,rules,options));
 assert.doesNotThrow(()=>assertSpellRiderTurnPayment({kind:'guided'},spell.id,rules,options));
});


import {getHealingBlockState,summarizeHealingBlock} from '../effects/healingRules.js';
test('Chill Touch healing prevention uses the retained physical source ending after a saved-summary reload',()=>{
 const a=start(),rule=getSpellBehavior(getDefaultSpellById('chill-touch')).riders.find(row=>row.id==='no-healing'),expiry=capture(a,state('hero',0),{phase:'starts'}),record=normalizeEffectInstance({id:'healing-block',roomCode:'TEST',definitionId:'spell-rider',name:'Chill Touch',type:'debuff',sourceId:'own',targetTokenId:'hero',targetCharacterId:'hero',duration:{mode:rule.duration,expiresAtWorldTime:106},modifiers:rule.modifiers,spell:{id:'chill-touch',riderId:rule.id,sourceActorKey:'monsters:ogre',targetActorKey:'characters:hero',turnExpiry:expiry}}),summary=JSON.parse(JSON.stringify(summarizeHealingBlock(record))),actor={combat:{currentHp:10,spellHealingBlocks:{'healing-block':summary}}};
 const b=step(a,hero,other,1),c=step(b,other,own,2);assert.equal(getHealingBlockState(actor,{token:hero,context:context(b,state('other',1))}).blocked,true);assert.equal(getHealingBlockState(actor,{token:hero,context:context(c,state('own',2))}).blocked,false);
});
test('unknown saved physical expiry cannot be normalized into a misleading legacy automatic ending',()=>{
 const expiry=capture(),input={id:'unknown-timer',roomCode:'TEST',definitionId:'spell-rider',name:'Mind Sliver',type:'debuff',sourceId:'own',targetTokenId:'hero',duration:{mode:'until-end-source-turn',expiresAtTurnCounter:1,expiresAtWorldTime:1},modifiers:[{kind:'saving-throw-die',mode:'penalty',value:4}],spell:{id:'mind-sliver',riderId:'next-save',consumeOn:'saving-throw-made',saveConsumptionVersion:1,sourceActorKey:'monsters:ogre',turnExpiry:{...expiry,version:99}}};
 const record=normalizeEffectInstance(input),reloaded=normalizeEffectInstance(JSON.parse(JSON.stringify(serializeEffectInstance(record))));assert.equal(reloaded.spell.turnExpiryNeedsReview,true);assert.equal(reloaded.spell.saveConsumptionNeedsReview,true);assert.equal(getEffectExpirationReason(reloaded,{...context(start(),state('hero',5)),worldTime:200}),'');
});

import {getAttackRollContext} from '../combat/attackRolls.js';
test('source-only attack penalties follow the actual monster body while character aliases still share the creature',()=>{
 const effect={id:'undead-attacks',sourceId:'own',modifiers:[{kind:'attack-roll',mode:'disadvantage',against:'source'}],spell:{sourceActorKey:'monsters:ogre'}};
 assert.equal(getAttackRollContext({attackerEffects:[effect],targetToken:own,category:'weapon'}).rollMode,'disadvantage');assert.equal(getAttackRollContext({attackerEffects:[effect],targetToken:other,category:'weapon'}).rollMode,'normal');
 const character={...effect,sourceId:'hero',spell:{sourceActorKey:'characters:hero'}};assert.equal(getAttackRollContext({attackerEffects:[character],targetToken:{id:'hero-alias',linkedCharacterId:'hero'},category:'weapon'}).rollMode,'disadvantage');
});
test('uncertain weapon-attack and healing endings ask for review without blocking an unrelated spell attack',()=>{
 const expiry={key:'monsters:ogre',tokenId:'own',phase:'ends',threshold:1,combatSerial:1,revision:1},record={id:'legacy-attack',name:'Frostbite',sourceId:'hero',targetTokenId:'own',duration:{mode:'until-end-target-turn',expiresAtWorldTime:106},modifiers:[{kind:'attack-roll',mode:'disadvantage',attackCategory:'weapon'}],spell:{id:'frostbite',riderId:'next-weapon-attack',targetActorKey:'monsters:ogre',turnExpiry:expiry}},ctx=context(start(),state('hero',0));
 assert(getAttackRollContext({attackerEffects:[record],category:'weapon',timingContext:ctx}).timingReview);assert.equal(getAttackRollContext({attackerEffects:[record],category:'spell',timingContext:ctx}).timingReview,undefined);
 const block={...record,name:'Chill Touch',targetTokenId:'hero',spell:{...record.spell,targetActorKey:'characters:hero'},modifiers:[{kind:'healing-restriction',mode:'restricted'}]},healingState=getHealingBlockState({combat:{currentHp:10}},{token:hero,effects:[block],context:ctx});assert.equal(healingState.needsReview,true);assert.equal(healingState.blocked,false);assert.match(healingState.reason,/turn ending needs DM review/);
});

test('new timing snapshots do not copy a private current combatant or unrelated turn identities',()=>{
 const clock=start(),initiative={...state('private-caster',3),initiativeOrder:[...order,{tokenId:'private-caster',name:'Hidden name'}]},request=captureSpellTurnAnchor({turnTimingVersion:1,sourceTokenId:'hero',riders:getSpellBehavior(getDefaultSpellById('frostbite')).riders,targets:[{tokenId:'own',monsterId:'ogre'}]},{spellTurns:clock,initiativeState:initiative},'characters:hero');assert.equal(request.castingContext.initiative.currentCombatantId,'');assert.equal(JSON.stringify(request.castingContext).includes('private-caster'),false);assert.equal(JSON.stringify(request.castingContext).includes('Hidden name'),false);
});
