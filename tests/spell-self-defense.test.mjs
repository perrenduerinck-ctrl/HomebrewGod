import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior,validateSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {validSelfOnlyRequest} from '../spells/selfSpellTargets.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {applyConfirmedMonsterSpellCast} from '../combat/monsterSpellcasting.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {resolveTypedDamage} from '../combat/damageResponses.js';
import {advanceSpellTurns,captureSpellTurnAnchor,prepareSpellTurnExpiry} from '../combat/spellTurnClock.js';
import {getEffectExpirationReason} from '../effects/effectDuration.js';
import {castInterruptionSignature} from '../combat/castInterruptions.js';
import {validSpellOutcomeProtocol as publishedProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';
import {createSpellCastingSession} from '../battleMap/castingSession.js';
const spell=getDefaultSpellById('blade-ward'),behavior=getSpellBehavior(spell),rule=behavior.riders[0];
const caster={id:'caster',linkedCharacterId:'hero',visibility:'shared',x:10,y:10};
const actor={id:'hero',level:1,magic:{knownSpellIds:['blade-ward'],slots:{1:2}},combat:{currentHp:20,maxHp:20}};
const slot=getCharacterSpellSlotOptions(actor,spell)[0];
const request=(token=caster,target=token)=>createSpellOutcomeRequest({id:'ward',spell,slot,casterToken:token,tokens:[target],target:{affectedTokens:[target]},castingContext:{worldTime:100},random:()=>.5});
const effect=()=>normalizeEffectInstance({id:'ward-effect',definitionId:'spell-rider',roomCode:'WARD',sourceId:caster.id,targetTokenId:caster.id,name:'Blade Ward',type:'buff',createdAtMillis:1,modifiers:rule.modifiers});

test('the canonical defense has no damage, save, slot or concentration, and pays exactly its real cast',()=>{
 assert.deepEqual(validateSpellBehavior(spell),[]);assert(behavior.supported);assert.deepEqual(behavior.selfOnly,{version:1});assert.equal(rule.nextTurn,true);
 const pending=request();assert(isSpellOutcomeRequest(pending));assert.equal(pending.selfOnlyVersion,1);assert.equal(pending.schemaVersion,4);assert(pending.capabilities.includes('self-only-v1'));
 const paid=applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:pending});assert.equal(paid.combat.spellOutcomes.length,1);assert.equal(paid.magic.slotUsage?.normal?.[1]||0,0);assert.equal(paid.combat.concentration,undefined);assert.equal(actor.combat.spellOutcomes,undefined);
 assert.equal(getSpellTargetAmounts(pending,'caster').damage,0);
});
test('character aliases count as the same creature; a different creature never does',()=>{
 assert(isSpellOutcomeRequest(request(caster,{...caster,id:'alias'})));
 assert.throws(()=>request(caster,{...caster,id:'other',linkedCharacterId:'other'}),/self-only/);
});
test('the actual map targeting session retains only the caster, including separate monster bodies',()=>{
 for(const source of [caster,{id:'own',linkedMonsterId:'ogre'}]){
  const session=createSpellCastingSession({onConfirm:async()=>true});session.begin({spell,casterToken:source,slotOptions:[{...slot,remaining:1}]});
  const state=session.updateTarget({locked:true,affectedTokens:[source,{...source,id:'other',linkedCharacterId:source.linkedCharacterId?'enemy':undefined}]});assert.deepEqual(state.target.affectedTokens.map(row=>row.id),[source.id]);
 }
});
test('monster defense belongs only to the actual body, not a second copy of its template',()=>{
 const token={id:'ogre-a',linkedMonsterId:'ogre',visibility:'shared'},saved=request(token);
 assert(isSpellOutcomeRequest(saved));assert.throws(()=>request(token,{...token,id:'ogre-b'}),/self-only/);
 const monster={id:'ogre',spellcasting:{enabled:true,ability:'int',spells:[{id:'ward-entry',sourceId:'blade-ward',name:'Blade Ward',level:0,usage:'daily',uses:2,usesUsed:0}]}};
 const paid=applyConfirmedMonsterSpellCast(monster,{id:'ward-entry'},spell,{level:0,outcomeRequest:saved});assert.equal(paid.spellcasting.spells[0].usesUsed,1);assert.equal(monster.spellcasting.spells[0].usesUsed,0);
});
test('malformed self targets fail validation rather than throwing or downgrading to a generic effect',()=>{
 const saved=request();for(const patch of [{targets:[null]},{targets:[]},{targets:{}},{capabilities:'self-only-v1'},{selfOnlyVersion:9},{sourceActorKey:'characters:other'},{schemaVersion:3}])assert.equal(validSelfOnlyRequest({...saved,...patch}),false);
});
test('stripping the self-only protocol cannot authorize payment, while older explicit manual copies stay manual',()=>{
 const saved=request();delete saved.selfOnlyVersion;saved.capabilities=saved.capabilities.filter(cap=>cap!=='self-only-v1');
 assert.throws(()=>applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:saved}),/self-only/);
 const manual={...spell,behavior:{version:1,presets:['manual'],params:{}}};assert.equal(getSpellBehavior(manual).supported,false);
});
test('a self-only result cannot be resolved by an older client or changed inside a pending interruption',()=>{
 const saved=request();assert.equal(publishedProtocol(saved),false);const signature=castInterruptionSignature(saved),altered=structuredClone(saved);delete altered.selfOnlyVersion;assert.notEqual(castInterruptionSignature(altered),signature);
});
test('persisted scoped resistance halves only weapon B/P/S and never physical damage from spells',()=>{
 const record=normalizeEffectInstance(JSON.parse(JSON.stringify(serializeEffectInstance(effect()))));assert.equal(record.modifiers.length,3);
 for(const type of ['bludgeoning','piercing','slashing'])for(const category of ['weapon','spell','other'])assert.equal(resolveTypedDamage({amount:11,damageType:type,category,effects:[record]}).damage,category==='weapon'?5:11);
 assert.equal(resolveTypedDamage({amount:11,damageType:'fire',category:'weapon',effects:[record]}).damage,11);
 assert.throws(()=>resolveTypedDamage({amount:11,damageType:'slashing',effects:[record]}),error=>error.code==='damage-source-required');
});
test('the self-defense preset rejects blanket resistance, damage and incompatible timing',()=>{
 for(const edit of [s=>s.behavior.params.riders[0].modifiers[0].kind='damage-resistance',s=>s.behavior.params.riders[0].nextTurn=false,s=>s.behavior.params.maxTargets=2,s=>s.behavior.params.selfOnly.version=2]){const value=structuredClone(spell);value.behavior={version:1,presets:['self-defense'],params:{maxTargets:1,targetLimit:{version:1},selfOnly:{version:1},riders:structuredClone(behavior.riders)}};edit(value);assert(validateSpellBehavior(value).length);}
});
for(const monster of [false,true])test((monster?'physical monster':'character')+' ward survives this turn and expires at the end of the next own turn after reload',()=>{
 const source=monster?{id:'own',linkedMonsterId:'ogre'}:caster,other=monster?{id:'other',linkedMonsterId:'ogre'}:{id:'other',linkedCharacterId:'enemy'},key=monster?'monsters:ogre':'characters:hero',order=[source,other].map(t=>({tokenId:t.id})),participants={[source.id]:key,[other.id]:monster?'monsters:ogre':'characters:enemy'};
 const state=(token,n)=>({combatActive:true,currentCombatantId:token.id,turnCounter:n,initiativeOrder:order});
 let clock=advanceSpellTurns(null,{},state(source,0),{toToken:source,participants});
 const saved=captureSpellTurnAnchor(request(source),{worldTime:100,spellTurns:clock,initiativeState:state(source,0)},key),expiry=prepareSpellTurnExpiry(saved,rule,saved.targets[0]);
 const record=normalizeEffectInstance({...effect(),sourceId:source.id,targetTokenId:source.id,duration:{mode:rule.duration,expiresAtWorldTime:106},spell:{id:spell.id,sourceActorKey:key,targetActorKey:key,turnExpiry:expiry}}),reloaded=normalizeEffectInstance(JSON.parse(JSON.stringify(serializeEffectInstance(record))));
 const step=(from,to,n)=>{clock=advanceSpellTurns(clock,state(from,n-1),state(to,n),{fromToken:from,toToken:to,participants});return {worldTime:100,spellTurns:clock,initiative:state(to,n)};};
 assert.equal(getEffectExpirationReason(reloaded,step(source,other,1)),'');assert.equal(getEffectExpirationReason(reloaded,step(other,source,2)),'');assert.equal(getEffectExpirationReason(reloaded,step(source,other,3)),'turn-duration-expired');
});
