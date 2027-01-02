import {projectCommandEffects} from '../spells/spellCommandCombat.js';
import {applyMonsterConcentrationEvent} from '../combat/monsterSpellcasting.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {advanceSpellTurns} from '../combat/spellTurnClock.js';
import {captureConditionRepeatTiming as capture,conditionRepeatOpportunity as opportunity,validConditionRepeatTiming} from '../effects/conditionRepeatSaves.js';
import {normalizeConditionRepeatMetadata as publishedNormalize,conditionRepeatOpportunity as publishedOpportunity} from './fixtures/condition-repeat-pr115.mjs';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {conditionEffectMatchesToken,findConditionTargetToken,conditionActorKey,collectConditionSources} from '../effects/conditionSourceRules.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {conditionEffects,activeCombatEffects,getCombatActionBlockReason} from '../effects/combatRules.js';
import {getSavingThrowContext} from '../combat/savingThrows.js';
import {calculateEffectModifiers} from '../effects/effectModifiers.js';

const hero={id:'hero',linkedCharacterId:'healer'},first={id:'first',linkedMonsterId:'ogre'},second={id:'second',linkedMonsterId:'ogre'},participants={hero:'characters:healer',first:'monsters:ogre',second:'monsters:ogre'},order=Object.keys(participants).map(tokenId=>({tokenId}));
const state=(currentCombatantId,turnCounter,combatActive=true)=>({currentCombatantId,turnCounter,combatActive,initiativeOrder:order});
const start=()=>advanceSpellTurns(undefined,state('',0,false),state('hero',0),{toToken:hero,participants});
const step=(clock,from,to,n)=>advanceSpellTurns(clock,state(from.id,n-1),state(to.id,n),{fromToken:from,toToken:to,participants});
const room=clock=>({worldTime:100,initiativeState:state('hero',clock.highWaterTurnCounter),spellTurns:clock});
const effect=(clock,token=first)=>normalizeEffectInstance({id:'hold-'+token.id,roomCode:'ROOM',definitionId:'paralyzed',type:'condition',name:'Hold Monster',sourceId:'hero',targetTokenId:token.id,createdAtMillis:1,duration:{mode:'until-removed'},spell:{id:'hold-monster',castId:'cast-'+token.id,targetActorKey:'monsters:ogre',sourceActorKey:'characters:healer',repeatSave:'wis',saveDc:15,repeatSaveTiming:capture(room(clock),'monsters:ogre',0,token.id)}});

test('new monster repeat saves capture and serialize their exact physical token and generation',()=>{
 const clock=start(),record=effect(clock);assert.equal(record.spell.repeatSaveTiming.version,2);assert.equal(record.spell.repeatSaveTiming.tokenId,'first');assert.equal(record.spell.repeatSaveTiming.endCount,0);assert.equal(record.spell.repeatSaveTiming.generation,clock.physicalTurns.generation);
 assert.deepEqual(normalizeEffectInstance(serializeEffectInstance(record)).spell.repeatSaveTiming,record.spell.repeatSaveTiming);
 assert.deepEqual(publishedNormalize(record.spell),{repeatSaveTimingNeedsReview:true});assert.throws(()=>publishedOpportunity({...record,spell:{...record.spell,...publishedNormalize(record.spell)}},room(clock)),/DM review/);
});

test('only the affected copy ending its turn offers a repeat save and a failed save cannot replay that turn',()=>{
 const initial=start(),one=effect(initial),two=effect(initial,second),a=step(initial,hero,first,1),b=step(a,first,second,2);
 assert.equal(opportunity(one,room(a)),null);const pending=opportunity(one,room(b));assert.equal(pending.phase,'end-turn');assert.equal(pending.needsReview,false);assert.equal(opportunity(two,room(b)),null);
 const failed={...one,spell:{...one.spell,repeatSaveTiming:pending.nextTiming}},c=step(b,second,hero,3);
 assert.equal(opportunity(failed,room(c)),null);assert.equal(opportunity(two,room(c)).endCount,1);
});

test('a physical reconnect keeps missed turns distinct and reviewed one at a time',()=>{
 let clock=start();const record=effect(clock);for(const [from,to,n]of [[hero,first,1],[first,second,2],[second,hero,3],[hero,first,4],[first,second,5]])clock=step(clock,from,to,n);
 const a=opportunity(record,room(clock));assert.equal(a.missed,true);assert.equal(a.endCount,1);assert.equal(a.needsReview,true);
 const b=opportunity({...record,spell:{...record.spell,repeatSaveTiming:a.nextTiming}},room(clock));assert.equal(b.endCount,2);assert.equal(b.missed,false);assert.notEqual(a.id,b.id);
});

test('legacy aggregate timing switches only after an explicitly reviewed DM opportunity',()=>{
 const initial=start(),record=structuredClone(effect(initial)),current=step(step(initial,hero,first,1),first,second,2);
 record.spell={...record.spell,repeatSaveTiming:{version:1,mode:'combat',sequence:0,combatSerial:initial.combatSerial,endCount:0}};
 const pending=opportunity(record,room(current));assert.equal(pending.phase,'dm');assert.equal(pending.reason,'legacy-monster-turns');assert(pending.needsReview);assert.equal(pending.nextTiming.version,2);assert.equal(pending.nextTiming.endCount,1);
 assert.equal(opportunity({...record,spell:{...record.spell,repeatSaveTiming:pending.nextTiming}},room(current)),null);
});

test('missing or replaced histories are reviewable and changed observations invalidate an earlier confirmation',()=>{
 const initial=start(),record=effect(initial),missing=structuredClone(initial);delete missing.physicalTurns;
 const a=opportunity(record,room(missing));assert(a.needsReview);assert.equal(a.reason,'unknown-target-turn');assert.equal(a.nextTiming.mode,'dm');
 const replaced=structuredClone(initial);replaced.physicalTurns.generation++;const b=opportunity(record,room(replaced));assert.equal(b.reason,'physical-turn-history-restarted');assert.notEqual(a.id,b.id);
 replaced.physicalTurns.generation++;assert.notEqual(opportunity(record,room(replaced)).id,b.id);
});

test('foreign physical bindings, unfamiliar versions and sequence overflow cannot create a save',()=>{
 const clock=start(),record=effect(clock);assert.throws(()=>opportunity({...record,targetTokenId:'second'},room(clock)),/another physical creature/);
 for(const change of [row=>row.version=99,row=>delete row.tokenId,row=>row.generation=0,row=>row.sequence=-1,row=>row.other=true]){const timing=structuredClone(record.spell.repeatSaveTiming);change(timing);assert.equal(validConditionRepeatTiming(timing),false);}
 const overflow={...record,spell:{...record.spell,repeatSaveTiming:{...record.spell.repeatSaveTiming,sequence:Number.MAX_SAFE_INTEGER}}};assert.throws(()=>opportunity(overflow,room(clock)),/sequence needs DM review/);
});

test('token selection keeps monster copies separate while retaining original character aliases and form ownership',()=>{
 const record=effect(start());assert.equal(findConditionTargetToken(record,[second,first]).id,'first');assert.equal(findConditionTargetToken(record,[second]),null);assert.equal(findConditionTargetToken(record,[second,{...first,visibility:'dm'}]),null);
 assert.equal(conditionEffectMatchesToken(record,second),false);assert.equal(conditionEffectMatchesToken(record,first),true);
 const alias={id:'hero-alias',linkedCharacterId:'healer'},character={...record,targetTokenId:'hero',spell:{targetActorKey:'characters:healer'}};assert.equal(findConditionTargetToken(character,[alias]).id,'hero-alias');assert.equal(findConditionTargetToken(character,[alias,hero]).id,'hero');
 const form={...first,linkedMonsterId:'wolf-body',spellForm:{id:'wolf-body',originalActorKind:'monsters',originalActorId:'ogre'}};assert(conditionEffectMatchesToken(record,form));assert(!conditionEffectMatchesToken(record,{...form,id:'second'}));
});

test('foreign monster effect indexes cannot impose another copy’s synthetic conditions or automatic save failures',()=>{
 const actor={spellcasting:{effectConditions:{hold:'paralyzed',fear:'frightened'}}},unaffected={...second,effectConditions:{}};
 assert.deepEqual(conditionEffects(actor,unaffected),[]);assert.equal(getCombatActionBlockReason({actor,token:unaffected,resource:'action'}),'');assert.equal(getSavingThrowContext({ability:'dex',actor,token:unaffected,bonus:0}).automaticFailure,false);
 assert.deepEqual(collectConditionSources({actor,token:unaffected}),[]);
 const affected={...first,effectConditions:{hold:'paralyzed'}};assert.equal(getSavingThrowContext({ability:'dex',actor,token:affected,bonus:0}).automaticFailure,true);
 assert.equal(getSavingThrowContext({ability:'dex',actor:{conditions:['paralyzed']},token:unaffected,bonus:0}).automaticFailure,true);
});

test('transaction effect reads exclude a condition on the other physical creature without losing actor history',async()=>{
 const record=effect(start()),actor={revision:1,spellcasting:{effectConditions:{[record.id]:'paralyzed'}}},store=new Map([['rooms/ROOM/monsters/ogre',actor],['rooms/ROOM/effects/'+record.id,record]]),tx={get:async path=>({exists:()=>store.has(path),data:()=>store.get(path)})},deps={db:{},doc:(_,...parts)=>parts.join('/'),roomCode:'ROOM',context:{}};
 const own=await readCombatEffectContext(tx,{...deps,token:{...first,effectConditions:{[record.id]:'paralyzed'}}}),other=await readCombatEffectContext(tx,{...deps,token:second});
 assert(own.effects.some(row=>row.definitionId==='paralyzed'));assert.deepEqual(other.effects,[]);assert.deepEqual(other.inactiveEffectIds,[record.id]);assert.deepEqual(actor.spellcasting.effectConditions,{[record.id]:'paralyzed'});
});

test('the actual application effect getter filters shared runtime indexes by physical creature',async()=>{
 const source=await readFile(new URL('../app.js',import.meta.url),'utf8'),body=source.slice(source.indexOf('function getGameplayEffectsForToken('),source.indexOf('\nfunction getEffectiveTokenStats('));
 const one={id:'first-buff',targetTokenId:'first',type:'buff',spell:{targetActorKey:'monsters:ogre'},modifiers:[{kind:'ac',mode:'bonus',value:2}]},two={...one,id:'second-buff',targetTokenId:'second',modifiers:[{kind:'ac',mode:'bonus',value:5}]},records=[one,two];
 const getter=new Function('tokenSystem','conditionActorKey','conditionEffectMatchesToken','activeCombatEffects','spellOutcomePanelSystem','gameplayEffectRuntime','spellAuraEffects','projectCommandEffects','currentRoomData',body+';return getGameplayEffectsForToken;')({getRoomTokens:()=>[first,second]},conditionActorKey,conditionEffectMatchesToken,activeCombatEffects,{getActorForToken:()=>({spellcasting:{effectConditions:{other:'paralyzed'}}}),getAreas:()=>[]},{getForToken:id=>records.filter(row=>row.targetTokenId===id),getForActor:()=>records},()=>[],projectCommandEffects,{});
 assert.deepEqual(getter('first').map(row=>row.id),['first-buff']);assert.deepEqual(getter('second').map(row=>row.id),['second-buff']);
 assert.equal(calculateEffectModifiers({base:{ac:10},effects:getter('first')}).ac,12);assert.equal(calculateEffectModifiers({base:{ac:10},effects:getter('second')}).ac,15);
});

test('ordinary multi-target casts retain two physical copies while deduplicating character aliases',()=>{
 const make=tokens=>createSpellOutcomeRequest({id:'two-monsters',spell:getDefaultSpellById('hold-monster'),slot:{level:6,spellSaveDc:15},casterToken:hero,tokens,target:{affectedTokens:tokens},castingContext:{worldTime:100},random:()=>0});
 const both=make([first,second]);assert(isSpellOutcomeRequest(both));assert.deepEqual(both.targets.map(row=>row.tokenId),['first','second']);
 assert.equal(make([hero,{...hero,id:'alias'}]).targets.length,1);
 const form={id:'form-token',linkedMonsterId:'wolf',spellForm:{id:'wolf',originalActorKind:'characters',originalActorId:'healer'}};assert.equal(make([hero,form]).targets.length,1);
});

test('a concentration event preserves unrelated saved monster spellcasting details',()=>{
 const actor={spellcasting:{concentration:{spellId:'bless',startedAtMillis:1},legacySavedDetails:{label:'Imported campaign details'},futureVersionField:{version:2,value:'retained'}}},before=structuredClone(actor),next=applyMonsterConcentrationEvent(actor,{type:'condition',condition:'paralyzed'});
 assert.deepEqual(actor,before);assert.equal(next.spellcasting.concentration,null);assert.deepEqual(next.spellcasting.legacySavedDetails,actor.spellcasting.legacySavedDetails);assert.deepEqual(next.spellcasting.futureVersionField,actor.spellcasting.futureVersionField);
});

test('ordinary preview calculations reject effects bound to another physical copy',()=>{
 const spell=getDefaultSpellById('sacred-flame'),request=createSpellOutcomeRequest({id:'foreign-effect-preview',spell,slot:{level:0,spellSaveDc:15},casterToken:hero,tokens:[second],target:{affectedTokens:[second]},random:()=>0}),foreign=effect(start());
 const amounts=getSpellTargetAmounts(request,second.id,{[second.id]:{outcome:'saved'}},{spellcasting:{}},second,{effects:[foreign]});assert.equal(amounts.damage,0);
});
