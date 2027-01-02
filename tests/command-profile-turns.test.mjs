import test from 'node:test';
import assert from 'node:assert/strict';
import {LEVEL_ONE_COMMAND_PROFILES} from '../data/levelOneCommandProfiles.js';
import {validCommandProfile,commandLinkedTargets,commandTargetMaximum,captureCommandChoice,validCommandChoice,reviewCommandTarget} from '../spells/spellCommandProfile.js';
import {captureCommandTiming,validCommandTiming,commandTurnOpportunity} from '../spells/spellCommandTurns.js';
import {advanceSpellTurns} from '../combat/spellTurnClock.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
const profile=LEVEL_ONE_COMMAND_PROFILES.command;
function table({self=false}={}){
 const bodies={caster:{id:'caster',linkedCharacterId:'cleric'},recipient:{id:'recipient',linkedMonsterId:'shared'},copy:{id:'copy',linkedMonsterId:'shared'}},participants={caster:'characters:cleric',recipient:'monsters:shared',copy:'monsters:shared'},room={worldTime:100,initiativeState:{combatActive:true,currentCombatantId:self?'recipient':'caster',currentTurnIndex:self?1:2,turnCounter:0,roundNumber:1,initiativeOrder:['copy','recipient','caster'].map(tokenId=>({tokenId}))}};room.spellTurns=advanceSpellTurns(null,{},room.initiativeState,{toToken:bodies[room.initiativeState.currentCombatantId],participants});
 function next(id,{newRound=false}={}){const old=room.initiativeState,to={...old,currentCombatantId:id,currentTurnIndex:old.initiativeOrder.findIndex(row=>row.tokenId===id),turnCounter:old.turnCounter+1,roundNumber:old.roundNumber+(newRound?1:0)};room.spellTurns=advanceSpellTurns(room.spellTurns,old,to,{fromToken:bodies[old.currentCombatantId],toToken:bodies[id],participants});room.initiativeState=to;if(newRound)room.worldTime+=6;}
 return{room,next};
}
const review=extra=>reviewCommandTarget(profile,{actor:{creatureType:'humanoid',conditionImmunities:['charmed','frightened']},choices:{casterSight:true,understandsLanguage:true,directlyHarmful:false,note:'DM reviewed the actual word and shared language.',...extra}});

test('the actual 2014 Command profile preserves normal WIS/Action rules, higher-slot recipients and all-pairs range',()=>{
 const spell=getDefaultSpellById('command');assert.equal(spell.saveAbility,'wis');assert.equal(spell.castingTime,'1 action');assert.equal(spell.concentration,false);assert.match(spell.higherLevelDescription,/30 feet/);assert(validCommandProfile(profile));assert(Object.isFrozen(profile.commands));for(const level of[1,2,5,9])assert.equal(commandTargetMaximum(profile,level),level);assert.throws(()=>commandTargetMaximum(profile,0));assert.deepEqual(commandLinkedTargets(profile),{version:3,primaryRangeFeet:60,secondaryRangeFeet:30,allTargetsWithinRange:true,primaryRequiresSight:true,allPairsWithinRange:true});assert.equal(validCommandProfile({...profile,saveAbility:'cha'}),false);assert.equal(getSpellBehavior(spell).supported,false,'This foundation must not advertise a working default recipe.');
});
test('one actual word and a retained DM interpretation support standard and custom orders without inventing meaning',()=>{
 const choice=captureCommandChoice(profile,{word:' Acércate ',command:'approach'});assert.equal(choice.word,'Acércate');assert(validCommandChoice(JSON.parse(JSON.stringify(choice))));const custom=captureCommandChoice(profile,{word:'Sing',command:'custom',customInstructions:'The DM decides what this creature actually does on its next turn.'});assert(validCommandChoice(custom));for(const input of[{word:'run away',command:'flee'},{word:null,command:'halt'},{word:'Sing',command:'custom'},{word:'Halt',command:'halt',customInstructions:'Invented extra restriction'},{word:'Flee',command:'destroy'}])assert.throws(()=>captureCommandChoice(profile,input));assert.equal(validCommandChoice({...choice,word:'Two words'}),false);
});
test('language and harm stay explicit DM facts; charm/fear immunity alone never negates Command',()=>{
 assert.equal(review().eligible,true);assert.equal(review({understandsLanguage:false}).eligible,false);assert.equal(review({directlyHarmful:true}).eligible,false);assert.equal(review({casterSight:false}).eligible,false);assert.equal(review({understandsLanguage:undefined}).needsReview,true);assert.equal(review({note:''}).needsReview,true);assert.equal(reviewCommandTarget(profile,{actor:{creatureType:'undead'}}).eligible,false);assert.equal(reviewCommandTarget(profile,{actor:{},choices:{}}).needsReview,true);assert.equal(reviewCommandTarget(profile,{actor:{creatureType:'undead'},choices:{targetCreatureType:'humanoid'}}).needsReview,true);
});
test('a new round does not expire Command before its actual recipient next turn; casting and another monster copy do nothing immediate',()=>{
 const f=table(),timing=captureCommandTiming(f.room,'recipient','monsters:shared');assert(validCommandTiming(timing));assert.equal(commandTurnOpportunity(timing,f.room).kind,'waiting');f.next('copy',{newRound:true});assert.equal(f.room.worldTime,106);assert.equal(commandTurnOpportunity(timing,f.room).kind,'waiting');f.next('recipient');assert.equal(commandTurnOpportunity(timing,f.room).kind,'ready');f.next('caster');assert.equal(commandTurnOpportunity(timing,f.room).kind,'ended');
});
test('a current-recipient cast waits for its next turn rather than ending at the current turn boundary',()=>{
 const f=table({self:true}),timing=captureCommandTiming(f.room,'recipient','monsters:shared');assert.equal(timing.endsAt,2);f.next('caster');assert.equal(commandTurnOpportunity(timing,f.room).kind,'waiting');f.next('copy',{newRound:true});f.next('recipient');assert.equal(commandTurnOpportunity(timing,f.room).kind,'ready');f.next('caster');assert.equal(commandTurnOpportunity(timing,f.room).kind,'ended');
});
test('reload preserves the same physical timing; missing/replaced history asks for review and never fabricates a later command',()=>{
 const f=table(),timing=JSON.parse(JSON.stringify(captureCommandTiming(f.room,'recipient','monsters:shared')));f.next('recipient');assert.equal(commandTurnOpportunity(timing,f.room).kind,'ready');const before=structuredClone(timing);f.room.spellTurns.physicalTurns.generation++;assert.equal(commandTurnOpportunity(timing,f.room).kind,'review');assert.deepEqual(timing,before);delete f.room.spellTurns;assert.equal(commandTurnOpportunity(timing,f.room).kind,'review');const dm=captureCommandTiming(f.room,'recipient','monsters:shared');assert.equal(dm.mode,'dm');assert.equal(commandTurnOpportunity(dm,f.room).kind,'review');assert.throws(()=>commandTurnOpportunity({...timing,startsAt:timing.startsAt+1},f.room));
});
