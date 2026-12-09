import {addRepeatAttackMarker} from '../spells/spellRepeatAttackMarkers.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRepeatAttackState} from '../spells/spellRepeatAttacks.js';
import {activateRepeatSpellAttack} from '../spells/spellRepeatAttackPersistence.js';
const copy=structuredClone;
async function fixture(){
 const weapon=createRepeatAttackState({id:'weapon',castId:'paid',spellId:'spiritual-weapon',spellName:'Spiritual Weapon',slotLevel:2,sourceActorKey:'characters:cleric',sourceTokenId:'caster',mapId:'map',sceneId:'scene',floorId:'floor',profile:{version:1,action:'bonus-action',moveFeet:20,reachFeet:5,placementRequiresSight:false,moveRequiresSight:false,recast:'same-spell-replaces'},placement:{x:50,y:50,elevation:0},metrics:{width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5},stats:{castingSourceId:'cleric-class',ability:'wis',abilityModifier:4,attackBonus:8},damage:{formula:'1d8 + 4',damageType:'force'},worldTime:100,durationSeconds:60});
 const store=new Map([['rooms/ROOM',{dmUid:'dm',worldTime:106,currentMap:{id:'map'},initiativeState:{combatActive:true,currentCombatantId:'caster',turnCounter:1,roundNumber:1}}],['rooms/ROOM/characters/cleric',{ownerUid:'owner',revision:1,combat:{spellRepeatAttacks:[weapon]},magic:{slotUsage:{normal:{2:1}}}}],['rooms/ROOM/characters/patient',{revision:1,combat:{currentHp:40,maxHp:40}}],['rooms/ROOM/tokens/caster',{linkedCharacterId:'cleric',x:50,y:50,elevation:0,sceneId:'scene',floorId:'floor'}],['rooms/ROOM/tokens/victim',{linkedCharacterId:'patient',x:57,y:50,elevation:0,sceneId:'scene',floorId:'floor'}]]),writes=[],reads=[];
 store.get('rooms/ROOM').spellRepeatAttackMarkers=await addRepeatAttackMarker(store.get('rooms/ROOM'),weapon);
 const d={db:{},doc:(_,...path)=>path.join('/'),serverTimestamp:()=>0,roomCode:'ROOM',userUid:'dm',sourceKind:'characters',sourceActorId:'cleric',declaration:{effectId:'weapon',commandId:'one',expectedRevision:0,destination:{x:55,y:50,elevation:0},targetTokenId:'victim'},random:()=>.5,runTransaction:async(_db,fn)=>{let writing=false;const pending=[],result=await fn({get:async ref=>{assert.equal(writing,false,'all reads precede writes');reads.push(ref);return {exists:()=>store.has(ref),data:()=>copy(store.get(ref))};},update:(ref,patch)=>{writing=true;pending.push(()=>{writes.push(ref);store.set(ref,{...store.get(ref),...copy(patch)});});},set:(ref,value)=>{writing=true;pending.push(()=>{writes.push(ref);store.set(ref,copy(value));});}});pending.forEach(write=>write());return result;}};
 return {store,d,writes,reads,source:()=>store.get('rooms/ROOM/characters/cleric'),room:()=>store.get('rooms/ROOM'),token:()=>store.get('rooms/ROOM/tokens/caster'),target:()=>store.get('rooms/ROOM/tokens/victim')};
}

test('the DM activation atomically records the origin, action cost, saved attack and real authority revision',async()=>{
 const f=await fixture(),result=await activateRepeatSpellAttack(f.d);assert.deepEqual(result,{alreadyApplied:false,requestId:'attack-one',effectId:'weapon',revision:1});assert.equal(f.source().revision,2);assert.equal(f.source().combat.spellOutcomes[0].damage[0].total,9);assert.equal(f.source().magic.slotUsage.normal[2],1);assert.equal(f.source().combat.spellRepeatAttacks[0].point.x,55);assert.equal(f.source().combat.spellRepeatAttacks[0].commands.length,1);assert.equal(f.store.get('rooms/ROOM/combatTurns/caster').bonusActionsRemaining,0);assert.equal(f.store.get('rooms/ROOM/characters/patient').combat.currentHp,40);assert.equal(f.room().spellRepeatAttackRevision,1);assert.deepEqual(new Set(f.writes),new Set(['rooms/ROOM','rooms/ROOM/characters/cleric','rooms/ROOM/combatTurns/caster']));
 assert(!JSON.stringify(f.source()).includes('undefined'));assert.equal(Object.hasOwn(f.source().combat.spellOutcomes[0].castingContext,'spellTurns'),false);
});

test('an identical lost-response retry reads only authority and the caster and never rolls or charges again',async()=>{
 const f=await fixture();await activateRepeatSpellAttack(f.d);f.target().x=90;f.room().worldTime=200;f.store.delete('rooms/ROOM/tokens/caster');f.writes.length=0;f.reads.length=0;const result=await activateRepeatSpellAttack({...f.d,random:()=>{throw Error('replay must not roll');}});assert.deepEqual(result,{alreadyApplied:true,requestId:'attack-one'});assert.deepEqual(f.writes,[]);assert.deepEqual(new Set(f.reads),new Set(['rooms/ROOM','rooms/ROOM/characters/cleric']));assert.equal(f.source().combat.spellOutcomes.length,1);
});

test('changed declarations, expired spells, unavailable actions and invalid scope leave every record unchanged',async()=>{
 const f=await fixture();await activateRepeatSpellAttack(f.d);const before=copy([...f.store]);await assert.rejects(activateRepeatSpellAttack({...f.d,declaration:{...f.d.declaration,targetTokenId:'other'}}),/different declaration/);assert.deepEqual([...f.store],before);
 for(const change of [f=>f.room().worldTime=160,f=>f.token().linkedCharacterId='other',f=>f.room().currentMap.id='other',f=>f.source().combat.conditions=['stunned']]){const g=await fixture();change(g);const original=copy([...g.store]);await assert.rejects(activateRepeatSpellAttack(g.d));assert.deepEqual([...g.store],original);}
 const g=await fixture();await assert.rejects(activateRepeatSpellAttack({...g.d,getCurrentScope:()=>({roomCode:'OTHER',userUid:'dm'})}),/room or account changed/);assert.equal(g.writes.length,0);
});

test('private raw and original body records stop public automation before copying facts or spending an action',async()=>{
 for(const path of ['characters/cleric','characters/patient','tokens/caster','tokens/victim']){const f=await fixture();f.store.get('rooms/ROOM/'+path).visibility='dm';const original=copy([...f.store]);await assert.rejects(activateRepeatSpellAttack(f.d),/private/);assert.deepEqual([...f.store],original);}
 const f=await fixture();f.target().linkedCharacterId=undefined;f.target().linkedMonsterId='wolf';f.target().spellForm={id:'form',originalActorKind:'characters',originalActorId:'patient'};f.store.set('rooms/ROOM/monsters/wolf',{spellcasting:{},visibility:'shared'});f.store.get('rooms/ROOM/characters/patient').combat.activeSpellForm={id:'bear'};f.store.get('rooms/ROOM/characters/patient').visibility='dm';await assert.rejects(activateRepeatSpellAttack(f.d),/private/);assert.equal(f.writes.length,0);
});

test('known charm-source restrictions are read before spending the bonus action or queueing a harmful attack',async()=>{
 const f=await fixture();f.source().combat.effectConditions={charm:'charmed'};f.store.set('rooms/ROOM/effects/charm',{id:'charm',definitionId:'charmed',type:'condition',name:'Charmed',roomCode:'ROOM',sourceId:'victim',targetTokenId:'caster',targetCharacterId:'cleric',modifiers:[],duration:{mode:'permanent'},timing:{conditionBinding:{version:1,sourceTokenId:'victim',targetTokenId:'caster',targetActorKey:'characters:cleric',sourceActorKey:'characters:patient',sourceVerified:true}}});const original=copy([...f.store]);await assert.rejects(activateRepeatSpellAttack(f.d),/cannot attack the creature that charmed it/);assert.deepEqual([...f.store],original);
 f.store.get('rooms/ROOM/effects/charm').timing.conditionBinding.sourceActorKey='characters:another-charmer';await activateRepeatSpellAttack(f.d);assert.equal(f.source().combat.spellOutcomes.length,1);
});

test('source-form incapacity is enforced while the original actor owns the persistent spell',async()=>{
 for(const incapacitated of [false,true]){const f=await fixture();delete f.token().linkedCharacterId;f.token().linkedMonsterId='bear';f.token().spellForm={id:'bear',originalActorKind:'characters',originalActorId:'cleric'};f.source().combat.activeSpellForm={id:'bear'};f.store.set('rooms/ROOM/monsters/bear',{revision:1,spellcasting:{},conditions:incapacitated?['stunned']:[]});if(incapacitated){await assert.rejects(activateRepeatSpellAttack(f.d),/prevents actions/);assert.equal(f.writes.length,0);}else{await activateRepeatSpellAttack(f.d);assert.equal(f.source().combat.spellOutcomes.length,1);}}
});

test('explicit DM authority and a fresh room/account are required even for movement without an attack',async()=>{
 const f=await fixture(),declaration={...f.d.declaration,targetTokenId:''};await assert.rejects(activateRepeatSpellAttack({...f.d,declaration,userUid:'owner'}),/Only the room DM/);assert.equal(f.writes.length,0);await activateRepeatSpellAttack({...f.d,declaration,random:()=>{throw Error('movement must not roll');}});assert.equal(f.source().combat.spellOutcomes,undefined);assert.equal(f.source().combat.spellRepeatAttacks[0].point.x,55);assert.equal(f.room().spellRepeatAttackRevision,1);
});

test('an optimistic transaction retry reuses its original normal and critical dice',async()=>{
 const f=await fixture(),original=f.d.runTransaction;let attempts=0,draws=0;
 f.d.runTransaction=async(db,operation)=>{
  if(attempts++===0){const before=copy([...f.store]);await original(db,operation);f.store.clear();for(const [key,value] of before)f.store.set(key,value);f.writes.length=0;}
  return original(db,operation);
 };
 await activateRepeatSpellAttack({...f.d,random:()=>draws++/8});assert.equal(draws,2);const request=f.source().combat.spellOutcomes[0];assert.deepEqual(request.damage[0].rolls,[1]);assert.deepEqual(request.damage[0].criticalRoll.rolls,[2]);assert.equal(f.source().combat.spellRepeatAttacks[0].commands.length,1);assert.equal(f.source().magic.slotUsage.normal[2],1);assert.equal(f.room().spellRepeatAttackRevision,1);
});
