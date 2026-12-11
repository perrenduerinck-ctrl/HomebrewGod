import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceSpellTurns,prepareSpellTurnTransition,normalizeSpellTurns} from '../combat/spellTurnClock.js';
import {normalizePhysicalSpellTurns,readPhysicalSpellTurn} from '../combat/physicalSpellTurns.js';
import {createPeriodicHealingSchedule,periodicHealingOpportunity,advancePeriodicHealingSchedule,validPeriodicHealingSchedule} from '../spells/periodicHealing.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {activatePeriodicHealing,assertPeriodicHealingPayment,preparePeriodicHealingCastingGuard} from '../spells/periodicHealingCapture.js';
import {validSpellOutcomeProtocol as publishedProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';

const hero={id:'hero',linkedCharacterId:'healer'},first={id:'first',linkedMonsterId:'ogre'},second={id:'second',linkedMonsterId:'ogre'};
const participants={hero:'characters:healer',first:'monsters:ogre',second:'monsters:ogre'};
const order=Object.keys(participants).map(tokenId=>({tokenId}));
const state=(id,turnCounter,combatActive=true)=>({combatActive,currentCombatantId:id,turnCounter,initiativeOrder:order});
const start=()=>advanceSpellTurns(undefined,state('',0,false),state('hero',0),{toToken:hero,participants});
const next=(clock,from,to,count)=>advanceSpellTurns(clock,state(from.id,count-1),state(to.id,count),{fromToken:from,toToken:to,participants});
const room=(clock,id='hero',worldTime=100)=>({worldTime,spellTurns:clock,initiativeState:state(id,clock.highWaterTurnCounter)});
const profile={version:1,amount:1,intervalSeconds:6,trigger:'target-start',stacking:'same-spell-highest'};
const schedule=(clock,token=first)=>createPeriodicHealingSchedule({id:'healing-'+token.id,castId:'cast-'+token.id,spellId:'regenerate',spellName:'Regenerate',sourceActorKey:'characters:healer',targetActorKey:'monsters:ogre',targetTokenId:token.id,profile,worldTime:100,durationSeconds:3600,createdAtMillis:1,room:room(clock)});
const spell=()=>({...structuredClone(getDefaultSpellById('regenerate')),behavior:{version:1,presets:['healing'],params:{maxTargets:1,periodicHealing:profile}}});
const request=clock=>createSpellOutcomeRequest({id:'physical-regen',spell:spell(),slot:{kind:'normal',level:7,spellcastingModifier:4},casterToken:hero,tokens:[first,second],target:{affectedTokens:[first]},castingContext:{worldTime:100,initiative:state('hero',0),spellTurns:clock},random:()=>0});

test('actual initiative transitions retain legacy counters and count separate physical monster turns',()=>{
 const initial=start(),before=structuredClone(initial),a=next(initial,hero,first,1),b=next(a,first,second,2);
 assert.deepEqual(initial,before);assert.equal(b.tokens['monsters:ogre'].starts,2);
 assert.deepEqual(b.physicalTurns.tokens['token:first'],{starts:1,ends:1});assert.deepEqual(b.physicalTurns.tokens['token:second'],{starts:1,ends:0});
 assert.equal(readPhysicalSpellTurn(room(b,'second'),'first').active,false);assert.equal(readPhysicalSpellTurn(room(b,'second'),'second').active,true);
 assert.equal(normalizeSpellTurns(b).physicalTurns.generation,initial.physicalTurns.generation);
});

test('each monster receives only its own start healing, and replay cannot grant another tick',()=>{
 const initial=start(),one=schedule(initial),two=schedule(initial,second),a=next(initial,hero,first,1);
 const event=periodicHealingOpportunity(one,room(a,'first'));assert.equal(event.kind,'heal');assert.equal(event.amount,1);assert.equal(periodicHealingOpportunity(two,room(a,'first')).kind,'none');
 const advanced=advancePeriodicHealingSchedule(one,event).schedule,b=next(a,first,second,2);
 assert.equal(periodicHealingOpportunity(advanced,room(b,'second')).kind,'none');assert.equal(periodicHealingOpportunity(two,room(b,'second')).kind,'heal');
 assert.equal(periodicHealingOpportunity(advanced,room(a,'first')).kind,'none');assert.equal(periodicHealingOpportunity(one,room(b,'second')).reason,'target-start-already-passed');
});

test('order edits and backward navigation do not fabricate physical starts',()=>{
 const a=next(start(),hero,first,1),b=advanceSpellTurns(a,state('first',1),{...state('second',1),initiativeOrder:[...order].reverse()},{fromToken:first,toToken:second,participants});
 assert.deepEqual(b.physicalTurns,a.physicalTurns);
 const backwards=advanceSpellTurns(b,state('second',1),state('hero',0),{fromToken:second,toToken:hero,participants});
 assert.deepEqual(backwards.physicalTurns,a.physicalTurns);
});

test('replaced or unknown physical clocks cannot reuse an earlier schedule cursor',()=>{
 const initial=start(),one=schedule(initial),a=next(initial,hero,first,1),lost={...a};delete lost.physicalTurns;
 assert.equal(periodicHealingOpportunity(one,room(lost,'first')).reason,'unknown-target-turn');
 const rebuilt=next(lost,first,second,2);assert(rebuilt.physicalTurns.generation>initial.physicalTurns.generation);
 assert.equal(periodicHealingOpportunity(one,room(rebuilt,'second')).reason,'physical-turn-history-restarted');
 assert.equal(periodicHealingOpportunity(one,room({...a,physicalTurns:{version:99}},'first')).kind,'review');
 assert.throws(()=>normalizePhysicalSpellTurns({version:99}),/DM review/);
 const bad=structuredClone(one);bad.cursor.physicalGeneration=-1;assert.equal(validPeriodicHealingSchedule(bad),false);
});

test('an older monster schedule requires combat review while its world-time healing stays usable',()=>{
 const clock=start(),legacy=schedule(clock);legacy.version=1;delete legacy.cursor.physicalGeneration;
 assert(validPeriodicHealingSchedule(legacy));assert.equal(periodicHealingOpportunity(legacy,room(next(clock,hero,first,1),'first')).reason,'legacy-monster-turns');
 legacy.cursor.mode='world';assert.equal(periodicHealingOpportunity(legacy,{worldTime:106}).kind,'heal');
});

test('a new fight uses its own generation; missed starts after reconnect still require review',()=>{
 const initial=start(),one=schedule(initial),a=next(initial,hero,first,1),b=next(a,first,second,2),c=next(b,second,hero,3),d=next(c,hero,first,4);
 const missed=periodicHealingOpportunity(one,room(d,'first',106));assert.equal(missed.kind,'review');assert.equal(missed.ticks,2);
 const ended=advanceSpellTurns(d,state('first',4),state('',4,false),{fromToken:first,participants}),restarted=advanceSpellTurns(ended,state('',4,false),state('first',0),{toToken:first,participants});
 const fresh=periodicHealingOpportunity(one,room(restarted,'first',106));assert.equal(fresh.ticks,1);assert.equal(fresh.kind,'heal');assert(restarted.physicalTurns.generation>initial.physicalTurns.generation);
});

test('fresh token reads keep hidden creatures and their metadata out of both public counter maps',async()=>{
 const secret={id:'secret',linkedMonsterId:'hidden-template',visibility:'dm',name:'Secret name'},values=new Map([hero,first,second,secret].map(token=>[token.id,token]));
 const clock=await prepareSpellTurnTransition({get:async ref=>({exists:()=>values.has(ref),data:()=>values.get(ref)})},{db:{},doc:(_,...parts)=>parts.at(-1),roomCode:'ROOM',previous:state('',0,false),next:{...state('hero',0),initiativeOrder:[...order,{tokenId:'secret'}]}});
 assert.equal(clock.physicalTurns.tokens['token:first'].starts,0);assert.equal(clock.participants.secret,undefined);assert.equal(clock.physicalTurns.tokens['token:secret'],undefined);
 assert(!JSON.stringify(clock).includes('hidden-template'));assert(!JSON.stringify(clock).includes('Secret name'));
});

test('monster captures negotiate new semantics and activation retains the payment-time physical cursor',async()=>{
 const clock=start(),cast=request(clock);assert(isSpellOutcomeRequest(cast));assert.equal(cast.periodicHealing.version,2);assert.deepEqual(cast.capabilities,['periodic-healing-v2','physical-target-scope-v1']);assert.equal(publishedProtocol(cast),false);
 assertPeriodicHealingPayment(cast,spell(),{level:7});
 const after={combat:{spellOutcomes:[cast]}},a=next(clock,hero,first,1),fresh=room(a,'first',106);
 await preparePeriodicHealingCastingGuard({get:async ref=>({exists:()=>true,data:()=>ref.includes('/tokens/')?first:{visibility:'shared',spellcasting:{}}})},{db:{},doc:(_,...parts)=>parts.join('/'),roomCode:'ROOM',before:{combat:{}},after,sourceActorId:'healer',token:hero,room:fresh});
 const saved=activatePeriodicHealing(cast,{token:first,userUid:'dm',room:fresh});assert.equal(saved.version,2);assert.equal(saved.cursor.starts,1);assert.equal(saved.cursor.physicalGeneration,a.physicalTurns.generation);assert.equal(periodicHealingOpportunity(saved,fresh).kind,'none');
 const legacy=structuredClone(cast);legacy.periodicHealing.version=1;delete legacy.periodicHealing.targets[0].turn.generation;legacy.capabilities=['periodic-healing-v1'];delete legacy.targetScopeVersion;
 assert(isSpellOutcomeRequest(legacy));assert(publishedProtocol(legacy));assert.throws(()=>assertPeriodicHealingPayment(legacy,spell(),{level:7}),/rules.*changed/);
});

test('an aggregate library counter cannot authorize a new monster payment or capture',()=>{
 const clock=start();delete clock.physicalTurns;assert.throws(()=>request(clock),/Track this creature/);
});

test('removing and readding a combatant retains its counter while absence pauses its healing',()=>{
 const initial=start(),one=schedule(initial),a=next(initial,hero,first,1),healed=advancePeriodicHealingSchedule(one,periodicHealingOpportunity(one,room(a,'first'))).schedule;
 const shorter=order.filter(row=>row.tokenId!=='first'),removed=advanceSpellTurns(a,state('first',1),{...state('second',1),initiativeOrder:shorter},{fromToken:first,toToken:second,participants:{hero:participants.hero,second:participants.second}});
 assert.equal(removed.physicalTurns.tokens['token:first'].starts,1);assert.equal(periodicHealingOpportunity(healed,room(removed,'second')).reason,'unknown-target-turn');
 const readded=advanceSpellTurns(removed,{...state('second',1),initiativeOrder:shorter},state('first',2),{fromToken:second,toToken:first,participants});
 assert.equal(readded.physicalTurns.generation,a.physicalTurns.generation);assert.equal(readded.physicalTurns.tokens['token:first'].starts,2);assert.equal(periodicHealingOpportunity(healed,room(readded,'first')).amount,1);
});

test('malformed v2 actor identities return invalid instead of crashing the saved-effects panel',()=>{
 const row=schedule(start());for(const value of [undefined,null,7,{},[]])assert.equal(validPeriodicHealingSchedule({...row,targetActorKey:value}),false);
});
