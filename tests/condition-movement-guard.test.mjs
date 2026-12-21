import {runActorTransaction} from '../combat/actorTransaction.js';
import {prepareSpellMovementJournal} from '../combat/spellMovementJournal.js';
import {getTerrainMovementRules,readSpellTerrainContext} from '../spells/spellTerrain.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {reviewConditionMovement,previewConditionMovement,prepareConditionMovementGuard} from '../combat/conditionMovementGuard.js';
import * as movement from '../combat/movementSystem.js';
import {normalizeInitiativeState} from '../combat/initiativeSystem.js';
import {readCombatEffects} from '../effects/combatEffects.js';
import {calculateEffectModifiers} from '../effects/effectModifiers.js';
import {getMovementCostRules} from '../combat/movementCostRules.js';

const copy=structuredClone,measurement={viewportWidth:1000,viewportHeight:500,pixelsPerSquare:50,feetPerSquare:5};
const mover={id:'affected',linkedCharacterId:'affected',ownerUid:'player',x:40,y:50,elevation:10,movementSpeed:30},origin={id:'origin',linkedCharacterId:'source',x:60,y:50,elevation:10};
const condition={id:'fear',definitionId:'frightened',sourceId:'origin',sourceActorKey:'characters:source'};
const command=(x=50,y=50)=>({type:'confirm-movement',tokenId:'affected',startPosition:{x:40,y:50,elevation:10},endPosition:{x,y,elevation:10},sceneId:'',floorId:'',measurement,costMultiplier:1});
const initiative={combatActive:true,currentCombatantId:'affected',turnCounter:1,roundNumber:1,initiativeOrder:[{tokenId:'affected',baseSpeed:30}]};
const app=await readFile(new URL('../app.js',import.meta.url),'utf8'),functionSource=app.slice(app.indexOf('async function commitMovementCommand('),app.indexOf('\nfunction canOperateCombatToken('));
function fixture({unknown=false,expired=false,retry=null,userUid='dm'}={}){
 const state=movement.synchronizeMovementState({},initiative,{activeToken:mover});
 const store=new Map([
  ['rooms/ROOM',{dmUid:'dm',worldTime:100,initiativeState:copy(initiative),...movement.toRoomMovementFields(state)}],
  ['rooms/ROOM/tokens/affected',copy(mover)],['rooms/ROOM/tokens/origin',copy(origin)],
  ['rooms/ROOM/characters/affected',{ownerUid:'player',revision:1,combat:{effectConditions:{fear:'frightened'}}}]
 ]);
 if(!unknown)store.set('rooms/ROOM/effects/fear',{id:'fear',definitionId:'frightened',type:'condition',name:'Frightened',roomCode:'ROOM',sourceId:'origin',targetTokenId:'affected',timing:{conditionBinding:{version:1,sourceTokenId:'origin',sourceActorKey:'characters:source',sourceVerified:true,targetTokenId:'affected',targetActorKey:'characters:affected'}},duration:expired?{mode:'world-time',value:1,unit:'seconds',expiresAtWorldTime:50}:{mode:'until-removed'}});
 let writes=0;
 const runTransaction=async(_,fn)=>{
  const attempt=async commit=>{let writing=false;const pending=[],tx={get:async ref=>{assert.equal(writing,false,'fear source reads must precede movement writes');return {id:ref.split('/').at(-1),exists:()=>store.has(ref),data:()=>copy(store.get(ref))};},update:(ref,value)=>{writing=true;pending.push(()=>store.set(ref,{...store.get(ref),...copy(value)}));}};const result=await fn(tx);if(commit){pending.forEach(fn=>fn());writes+=pending.length;}return result;};
  if(retry){await attempt(false);retry(store);}return attempt(true);
 };
 const deps={...movement,window:{},db:{},doc:(_, ...parts)=>parts.join('/'),serverTimestamp:()=>0,currentRoomCode:'ROOM',currentUser:{uid:userUid},currentRoomData:{},runTransaction,
  runActorTransaction,prepareSpellMovementJournal,normalizeInitiativeState,readCombatEffects,calculateEffectModifiers,getMovementCostRules,getTerrainMovementRules,readSpellTerrainContext,prepareConditionMovementGuard,
  spellOutcomePanelSystem:null,tokenSystem:{getRoomTokens:()=>[...store].filter(([path])=>path.includes('/tokens/')).map(([path,value])=>({...value,id:path.split('/').at(-1)}))}};
 const commit=Function(...Object.keys(deps),functionSource+'\nreturn commitMovementCommand;')(...Object.values(deps));
 return {store,state,writes:()=>writes,move:(value=command())=>commit({...value,turnKey:state.movementTurnKey},{})};
}

test('the actual movement command refuses approaching a visible or unseen fear source before any position or budget writes',async()=>{
 const f=fixture(),before=copy([...f.store]);await assert.rejects(f.move(),/moves closer/);assert.deepEqual([...f.store],before);assert.equal(f.writes(),0);
});
test('moving away from a verified source spends movement once without rewriting the source token',async()=>{
 const f=fixture(),before=copy(f.store.get('rooms/ROOM/tokens/origin')),result=await f.move(command(30));assert.equal(result.state.movementSpent,10);assert.equal(f.store.get('rooms/ROOM/tokens/affected').x,30);assert.deepEqual(f.store.get('rooms/ROOM/tokens/origin'),before);
});
test('the movement budget override remains voluntary and cannot bypass fear',async()=>{
 const f=fixture();await assert.rejects(f.move({...command(),force:true}),/moves closer/);assert.equal(f.writes(),0);
});
test('known expired fear mirrors do not keep preventing movement',async()=>{
 const f=fixture({expired:true}),result=await f.move();assert.equal(result.state.movementSpent,10);assert.equal(f.store.get('rooms/ROOM/characters/affected').combat.effectConditions.fear,'frightened');
});
test('a missing record, deleted origin or relinked origin needs explicit DM review instead of an invented source',async()=>{
 for(const setup of [()=>fixture({unknown:true}),()=>{const f=fixture();f.store.delete('rooms/ROOM/tokens/origin');return f;},()=>{const f=fixture();f.store.get('rooms/ROOM/tokens/origin').linkedCharacterId='other';return f;}]){const f=setup(),before=copy([...f.store]);await assert.rejects(f.move(command(30)),/position is unknown/);assert.deepEqual([...f.store],before);}
});
test('a single fresh alias resolves the original source after its token was removed',async()=>{
 const f=fixture();f.store.delete('rooms/ROOM/tokens/origin');f.store.set('rooms/ROOM/tokens/alias',{...origin,id:'alias'});await assert.rejects(f.move(),/moves closer/);const result=await f.move(command(30));assert.equal(result.state.movementSpent,10);
});
test('ambiguous source aliases and sources on another floor need DM review',async()=>{
 for(const two of [true,false]){const f=fixture();if(two){f.store.delete('rooms/ROOM/tokens/origin');for(const id of ['one','two'])f.store.set('rooms/ROOM/tokens/'+id,{...origin,id});}else f.store.get('rooms/ROOM/tokens/origin').floorId='upstairs';await assert.rejects(f.move(command(30)),/position is unknown/);assert.equal(f.writes(),0);}
});
test('a source moving during a transaction retry invalidates an earlier permissible path',async()=>{
 const f=fixture({retry:store=>{store.get('rooms/ROOM/tokens/origin').x=20;}});await assert.rejects(f.move(command(30)),/moves closer/);assert.equal(f.writes(),0);assert.equal(f.store.get('rooms/ROOM/tokens/affected').x,40);
});
test('fear distances use the map aspect ratio and actual elevation, and cannot be bypassed by spoofing path height',()=>{
 const r=reviewConditionMovement({token:mover,conditions:[condition],tokens:[origin],command:command(40,70)});assert.equal(r.blocked,false);
 const malicious=command(50);malicious.endPosition.elevation=1000;assert.throws(()=>reviewConditionMovement({token:mover,conditions:[condition],tokens:[origin],command:malicious}),/elevation changed/);
 const passedSource=command(90);assert(reviewConditionMovement({token:mover,conditions:[condition],tokens:[origin],command:passedSource}).blocked);
});
test('blocked previews clear earlier valid previews so an old path cannot accidentally be confirmed',async()=>{
 const f=fixture(),effects=[{...condition,type:'condition',targetTokenId:'affected',spell:{sourceActorKey:'characters:source'}}],system=movement.createMovementSystem({initialState:f.state,getInitiativeState:()=>initiative,getTokens:()=>[mover,origin],getIsDm:()=>true,validateMovement:(token,value)=>previewConditionMovement({token,effects,tokens:[mover,origin],command:value})});
 system.previewMove(command(30));assert(system.getState().pendingMovement);assert.throws(()=>system.previewMove(command(50)),/moves closer/);assert.equal(system.getState().pendingMovement,null);await assert.rejects(system.confirmMove(),/no movement preview/);
});
test('movement confirmation rechecks token map and floor changes',async()=>{
 const f=fixture({expired:true});f.store.get('rooms/ROOM/tokens/affected').floorId='different';await assert.rejects(f.move(command(30)),/changed map or floor/);assert.equal(f.writes(),0);
});
test('ordinary movements without fear retain their existing no-source behavior',()=>{
 assert.deepEqual(reviewConditionMovement({token:mover,conditions:[],command:{}}),{blocked:false,needsReview:false});
});

test('the actual movement command rejects a stale starting elevation outside spell terrain without spending movement',async()=>{
 const f=fixture({expired:true,userUid:'player'});f.store.get('rooms/ROOM/tokens/affected').elevation=20;const before=copy([...f.store]);await assert.rejects(f.move(command(30)),/token moved on another client/i);assert.deepEqual([...f.store],before);assert.equal(f.writes(),0);const current=command(30);current.startPosition.elevation=20;current.endPosition.elevation=20;const result=await f.move(current);assert.equal(result.state.movementSpent,10);assert.equal(f.store.get('rooms/ROOM/tokens/affected').elevation,20);assert.equal(f.store.get('rooms/ROOM/tokens/affected').x,30);
});
