import test from 'node:test';
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase/app';
import {getFirestore,doc,Timestamp,GeoPoint,Bytes} from 'firebase/firestore';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {applyConfirmedSpellCast,getCharacterSpellSlotOptions} from '../combat/characterCombatCommands.js';
import {applyConfirmedMonsterSpellCast} from '../combat/monsterSpellcasting.js';
import {mutateActorDocument} from '../combat/actorDocumentMutation.js';
import {advanceSpellTurns,prepareSpellTurnExpiry} from '../combat/spellTurnClock.js';
import {prepareSpellRiderTurnCastingGuard} from '../combat/spellRiderTurnCasting.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
const firebase=initializeApp({projectId:'demo-homebrew-god'},'rider-turn-models'),db=getFirestore(firebase);test.after(()=>deleteApp(firebase));
const sourceId='mage',caster={id:'caster',linkedCharacterId:sourceId,visibility:'shared',x:0,y:0},first={id:'first',linkedMonsterId:'ogre',visibility:'shared',x:10,y:0},second={...first,id:'second',x:11},order=[caster,second,first].map(t=>({tokenId:t.id})),initiative={combatActive:true,currentCombatantId:'caster',turnCounter:0,initiativeOrder:order},participants={caster:'characters:mage',first:'monsters:ogre',second:'monsters:ogre'};
function fixture(id='frostbite'){
 const spell=getDefaultSpellById(id),actor={level:1,combat:{currentHp:20,maxHp:20,savedAt:Timestamp.fromMillis(123456),savedPoint:new GeoPoint(1,2),savedRef:doc(db,'rooms','MODEL','characters','metadata'),savedBytes:Bytes.fromUint8Array(new Uint8Array([1,2,3]))},magic:{knownSpellIds:[id],slots:{1:2},slotUsage:{normal:{1:1}}}},slot={...getCharacterSpellSlotOptions(actor,spell)[0],spellSaveDc:13,spellAttackBonus:5},request=createSpellOutcomeRequest({id:'new-rider',spell,slot,casterToken:caster,tokens:[caster,first,second],target:{affectedTokens:[first]},mapId:'map',castingContext:{worldTime:90},random:()=>.5}),after=mutateActorDocument(actor,{actorId:sourceId,mutate:a=>applyConfirmedSpellCast(a,spell,{...slot,outcomeRequest:request})}),room={worldTime:100,currentMap:{id:'map'},initiativeState:structuredClone(initiative),spellTurns:advanceSpellTurns(null,{},initiative,{toToken:caster,participants})},tokens=new Map([caster,first,second].map(t=>[t.id,structuredClone(t)])),reads=[];
 const transaction={get:async path=>{reads.push(path);const value=tokens.get(path.split('/').at(-1));return {exists:()=>Boolean(value),data:()=>structuredClone(value)};}};
 const guard=(extra={})=>prepareSpellRiderTurnCastingGuard(transaction,{db:{},doc:(_,...parts)=>parts.join('/'),roomCode:'MODEL',before:actor,after,sourceActorId:sourceId,token:caster,room,...extra});
 return {spell,actor,slot,request,after,room,tokens,reads,guard};
}
function retained(actor){assert(actor.combat.savedAt instanceof Timestamp);assert.equal(actor.combat.savedAt.toMillis(),123456);assert(actor.combat.savedPoint instanceof GeoPoint);assert.equal(actor.combat.savedRef.path,'rooms/MODEL/characters/metadata');assert(actor.combat.savedBytes instanceof Bytes);assert.equal(actor.magic.slotUsage.normal[1],1);assert.equal(actor.id,undefined);}
for(const id of ['chill-touch','frostbite','mind-sliver','ray-of-frost','shocking-grasp','vicious-mockery'])test(id+' uses a real request, resource mutation and fresh captured turn without changing native actor data',async()=>{
 const f=fixture(id);assert(isSpellOutcomeRequest(f.request));assert.equal(f.request.turnTimingVersion,1);assert(f.request.capabilities.includes('rider-turn-timing-v1'));await f.guard();const saved=f.after.combat.spellOutcomes[0];assert(isSpellOutcomeRequest(saved));assert.equal(saved.castingContext.worldTime,100);assert(f.reads.some(path=>path.endsWith('/tokens/first')));for(const rule of getSpellBehavior(f.spell).riders){const expiry=prepareSpellTurnExpiry(saved,rule,saved.targets[0]);assert(expiry);if(rule.duration.includes('target')){assert.equal(expiry.version,2);assert.equal(expiry.tokenId,'first');assert.equal(expiry.atCount,1);}else assert.equal(expiry.key,'characters:mage');}retained(f.actor);retained(f.after);
});
test('fresh payment captures the current physical baseline once; paid requests never recapture it during a later mutation',async()=>{
 const f=fixture();f.room.spellTurns.physicalTurns.tokens['token:first'].ends=4;f.room.spellTurns.tokens['monsters:ogre']={starts:9,ends:7};await f.guard();let saved=f.after.combat.spellOutcomes[0];assert.equal(prepareSpellTurnExpiry(saved,getSpellBehavior(f.spell).riders[0],saved.targets[0]).atCount,5);const before=cloneFirestoreData(f.after),after=cloneFirestoreData(before),snapshot=JSON.stringify(saved);f.room.spellTurns.physicalTurns.tokens['token:first'].ends=9;await f.guard({before,after});saved=after.combat.spellOutcomes[0];assert.equal(JSON.stringify(saved),snapshot);retained(after);
});
test('relinked, hidden, removed, object and moved-floor targets stop the cast before any database write',async()=>{
 for(const change of [f=>f.tokens.delete('first'),f=>f.tokens.get('first').linkedMonsterId='other',f=>f.tokens.get('first').visibility='dm',f=>f.tokens.get('first').type='object',f=>f.tokens.get('first').floorId='upper']){const f=fixture();change(f);await assert.rejects(f.guard(),/target|creature|public/);assert.equal(f.actor.combat.spellOutcomes,undefined);retained(f.actor);}
});
test('missing or restarted physical history, absent initiative membership and changed source/map cannot silently fall back',async()=>{
 for(const change of [f=>delete f.room.spellTurns,f=>delete f.room.spellTurns.physicalTurns,f=>f.room.spellTurns.physicalTurns.version=99,f=>delete f.room.spellTurns.participants.first,f=>f.room.currentMap.id='other']){const f=fixture();change(f);await assert.rejects(f.guard(),/turn|history|map|review/);retained(f.actor);}
 const f=fixture();await assert.rejects(f.guard({token:{...caster,linkedCharacterId:'other'}}),/casting creature changed/);retained(f.actor);
});
test('outside combat uses fresh campaign time even if no combat clock exists',async()=>{
 const f=fixture();delete f.room.spellTurns;f.room.initiativeState={combatActive:false};f.room.worldTime=200;await f.guard();const saved=f.after.combat.spellOutcomes[0];assert.equal(saved.castingContext.worldTime,200);assert.equal(saved.castingContext.initiative.combatActive,false);retained(f.after);
});
test('dropping both new timing fields cannot authorize new character or monster resource use',()=>{
 const f=fixture(),bad=structuredClone(f.request);delete bad.turnTimingVersion;bad.capabilities=bad.capabilities.filter(cap=>cap!=='rider-turn-timing-v1');assert(isSpellOutcomeRequest(bad));assert.throws(()=>applyConfirmedSpellCast(f.actor,f.spell,{...f.slot,outcomeRequest:bad}),/before spending/);retained(f.actor);
 const monster={id:'source-monster',spellcasting:{enabled:true,ability:'int',spells:[{id:'frost-entry',sourceId:'frostbite',name:'Frostbite',level:0,usage:'daily',uses:2,usesUsed:1}]}},request=createSpellOutcomeRequest({id:'monster-rider',spell:f.spell,slot:{kind:'special',level:0,spellSaveDc:13},casterToken:{id:'monster-token',linkedMonsterId:monster.id},tokens:[first],target:{affectedTokens:[first]},random:()=>.5}),paid=applyConfirmedMonsterSpellCast(monster,{id:'frost-entry'},f.spell,{level:0,outcomeRequest:request});assert.equal(paid.spellcasting.spells[0].usesUsed,2);assert.equal(monster.spellcasting.spells[0].usesUsed,1);const legacy=structuredClone(request);delete legacy.turnTimingVersion;legacy.capabilities=legacy.capabilities.filter(cap=>cap!=='rider-turn-timing-v1');assert.throws(()=>applyConfirmedMonsterSpellCast(monster,{id:'frost-entry'},f.spell,{level:0,outcomeRequest:legacy}),/before spending/);assert.equal(monster.spellcasting.spells[0].usesUsed,1);
});
