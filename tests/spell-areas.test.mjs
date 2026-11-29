import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById as spell} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {captureSpellArea,tokenInsideSpellArea,spellAreaTrigger,spellAreaActive} from '../spells/spellAreas.js';
import {advanceSpellArea} from '../spells/spellAreaPersistence.js';
const clone=v=>structuredClone(v);
function fixture(id='moonbeam',level=3,{initialTargetIds=[],characterLevel=1}={}){
 const initialTokens=initialTargetIds.map(id=>({id,name:id,currentHp:40,maxHp:40,x:50,y:50,visibility:'shared'}));
 const geometry={shape:id==='create-bonfire'?'cube':id==='moonbeam'?'cylinder':'sphere',anchor:{x:500,y:300},sizeFeet:id==='flaming-sphere'?2.5:id==='create-bonfire'?5:5,sizePixels:50,verticalBounds:{minFeet:0,maxFeet:40}};
 const metrics={width:1000,height:600,tokenPixels:50};
 const request=createSpellOutcomeRequest({id:'cast',spell:spell(id),slot:{level,spellSaveDc:15},target:{geometry,affectedTokens:initialTokens},areaMetrics:metrics,casterToken:{id:'caster'},tokens:[{id:'caster',linkedCharacterId:'source'},...initialTokens],characterLevel,random:()=>.5,castingContext:{worldTime:100,initiative:{combatActive:true,turnCounter:4,currentCombatantId:'caster',initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]}}});
 request.concentrationStartedAtMillis=1;
 const store=new Map(Object.entries({'rooms/R':{dmUid:'dm',currentMap:{id:''},initiativeState:{combatActive:true,turnCounter:4,currentCombatantId:'caster',initiativeOrder:[{tokenId:'caster'},{tokenId:'target'}]}},'rooms/R/characters/source':{revision:1,combat:{currentHp:40,maxHp:40,concentration:{spellId:id,startedAtMillis:1},spellOutcomes:[request]}},'rooms/R/tokens/caster':{id:'caster',linkedCharacterId:'source',x:10,y:10},'rooms/R/tokens/target':{id:'target',name:'Target',currentHp:40,maxHp:40,x:50,y:50,visibility:'shared'}}));
 for(const token of initialTokens)store.set('rooms/R/tokens/'+token.id,token);
 const deps={db:{},doc:(_, ...parts)=>parts.join('/'),serverTimestamp:()=>0,roomCode:'R',userUid:'dm',sourceKind:'characters',sourceActorId:'source',context:{worldTime:100},runTransaction:async(_,fn)=>{
  let writing=false;const writes=[];const tx={get:async ref=>{assert(!writing,'all reads precede writes');return {exists:()=>store.has(ref),data:()=>clone(store.get(ref))};},update:(ref,v)=>{writing=true;writes.push(()=>store.set(ref,{...store.get(ref),...clone(v)}));},set:(ref,v)=>{writing=true;writes.push(()=>store.set(ref,clone(v)));},delete:ref=>{writing=true;writes.push(()=>store.delete(ref));}};const result=await fn(tx);writes.forEach(fn=>fn());return result;
 }};
 const state=()=>store.get('rooms/R/characters/source').combat;
 const transition=(counter,tokenId)=>Object.assign(store.get('rooms/R').initiativeState,{turnCounter:counter,currentCombatantId:tokenId});
 return {store,deps,state,request,transition,place:(decisions={})=>applySpellOutcome({...deps,requestId:'cast',decisions}),advance:extra=>advanceSpellArea({...deps,areaId:'cast',random:()=>.5,...extra}),apply:(requestId,decisions={})=>applySpellOutcome({...deps,requestId,decisions})};
}

test('area coordinates survive map resize, include token footprints, and reject other floors and elevations',()=>{
 const area=captureSpellArea({shape:'cylinder',anchor:{x:500,y:300},sizePixels:50,verticalBounds:{minFeet:0,maxFeet:40}},{width:1000,height:600,tokenPixels:50});
 assert.equal(area.x,50);assert.equal(area.y,50);const zone={area,sceneId:'',floorId:''};
 assert(tokenInsideSpellArea(zone,{x:57,y:50}));assert(!tokenInsideSpellArea(zone,{x:60,y:50}));assert(!tokenInsideSpellArea(zone,{x:50,y:50,elevation:50}));assert(!tokenInsideSpellArea(zone,{x:50,y:50,floorId:'upstairs'}));assert(!tokenInsideSpellArea(zone,{x:50,y:50,visibility:'dm'}));
});

test('empty Moonbeam placements save an area without immediate damage or a saving throw',async()=>{
 const f=fixture();assert.deepEqual(f.request.damage,[]);assert.equal(f.request.save,null);await f.place();assert.equal(f.state().currentHp,40);assert.equal(f.store.get('rooms/R/tokens/target').currentHp,40);assert.equal(f.state().spellAreas[0].saveDc,15);assert.deepEqual(await f.advance(),[]);
 assert.equal(spellAreaTrigger(f.state().spellAreas[0],'start').formula,'3d10');
});

test('Moonbeam turn damage rolls once, applies once, and shares entry receipts across token aliases',async()=>{
 const f=fixture();await f.place();f.transition(5,'target');const ids=await f.advance();assert.equal(ids.length,1);const pending=f.state().spellOutcomes.find(r=>r.id===ids[0]);assert.equal(pending.damage[0].total,18);assert.equal(pending.save.dc,15);
 assert.deepEqual(await f.advance(),[]);assert.deepEqual(await f.advance({manualEntryTokenId:'target'}),[]);
 await f.apply(ids[0],{target:{outcome:'saved'}});await f.apply(ids[0]);assert.equal(f.store.get('rooms/R/tokens/target').currentHp,31);
});

test('Hunger of Hadar separates automatic cold start damage from acid end-save damage',async()=>{
 const f=fixture('hunger-of-hadar');await f.place();f.transition(5,'target');let ids=await f.advance();assert.equal(ids.length,1);let r=f.state().spellOutcomes.find(r=>r.id===ids[0]);assert.equal(r.save,null);assert.equal(r.damage[0].damageType,'cold');await f.apply(r.id);assert.equal(f.store.get('rooms/R/tokens/target').currentHp,32);
 f.transition(6,'caster');ids=await f.advance();assert.equal(ids.length,1);r=f.state().spellOutcomes.find(r=>r.id===ids[0]);assert.equal(r.save.ability,'dex');assert.equal(r.save.success,'none');assert.equal(r.damage[0].damageType,'acid');await f.apply(r.id,{target:{outcome:'saved'}});assert.equal(f.store.get('rooms/R/tokens/target').currentHp,32);assert.deepEqual(await f.advance(),[]);
});

test('moving Moonbeam uses a bounded action move and does not create entry damage',async()=>{
 const f=fixture();await f.place();assert.deepEqual(await f.advance({movePoint:{x:60,y:50}}),[]);assert.equal(f.state().spellAreas[0].area.x,60);assert.equal(f.state().spellOutcomes.length,1);
 await assert.rejects(f.advance({movePoint:{x:200,y:50}}),/point on the map/);await assert.rejects(f.advance({movePoint:{x:0,y:0}}),/60 feet/);
});

test('expiry, concentration recasts, stale casters, and DM permissions prevent new triggers',async()=>{
 for(const mode of ['expiry','concentration','floor','permission']){const f=fixture();await f.place();f.transition(5,'target');if(mode==='expiry'){await f.advance({context:{worldTime:160}});assert.equal(f.state().spellAreas[0].status,'ended');}if(mode==='concentration'){f.state().concentration.startedAtMillis=2;assert.deepEqual(await f.advance(),[]);}if(mode==='floor'){f.store.get('rooms/R/tokens/caster').floorId='other';assert.deepEqual(await f.advance(),[]);}if(mode==='permission')await assert.rejects(f.advance({userUid:'player'}),/Only the room DM/);assert.equal(f.state().spellOutcomes.length,1);}
});

test('reconnecting after missed turns queues only the current start, without inventing old end events',async()=>{
 const f=fixture('hunger-of-hadar');await f.place();f.transition(12,'target');const ids=await f.advance();assert.equal(ids.length,1);assert.equal(f.state().spellOutcomes.find(r=>r.id===ids[0]).areaTrigger.phase,'start');assert.deepEqual(await f.advance(),[]);
});

test('linked aliases cannot duplicate Moonbeam entry damage, and restarting combat has a new receipt scope',async()=>{
 const f=fixture();f.store.get('rooms/R/tokens/target').linkedCharacterId='victim';await f.place();f.transition(5,'target');assert.equal((await f.advance()).length,1);
 f.store.set('rooms/R/tokens/alias',{...f.store.get('rooms/R/tokens/target'),id:'alias'});assert.deepEqual(await f.advance({manualEntryTokenId:'alias'}),[]);
 f.store.get('rooms/R').initiativeState.combatActive=false;await f.advance();f.store.get('rooms/R').initiativeState.combatActive=true;f.transition(5,'target');assert.equal((await f.advance()).length,1);
});
test('pending area damage cannot apply after expiry and invalid area metadata is rejected',async()=>{
 const f=fixture();await f.place();f.transition(5,'target');const [id]=await f.advance();f.store.get('rooms/R').worldTime=160;await assert.rejects(f.apply(id,{target:{outcome:'failed-save'}}),/ended/);delete f.store.get('rooms/R').worldTime;const invalid=clone(f.request);invalid.areaPlacement.radiusX=-1;assert.equal(isSpellOutcomeRequest(invalid),false);
 const source=f.store.get('rooms/R/characters/source');source.combat.spellAreas[0].status='ended';await assert.rejects(f.apply(id,{target:{outcome:'failed-save'}}),/ended/);assert.equal(f.store.get('rooms/R/tokens/target').currentHp,40);
});

test('Cloudkill uses a ten-minute zone, scales poison damage, and drifts only once on caster turn',async()=>{
 const f=fixture('cloudkill',6);await f.place();const zone=f.state().spellAreas[0];assert.equal(zone.expiresAtWorldTime,700);assert.equal(spellAreaTrigger(zone,'start').formula,'6d8');f.transition(5,'target');await f.advance();f.transition(6,'caster');await f.advance();const moved=f.state().spellAreas[0].area.x;assert(moved>50);await f.advance();assert.equal(f.state().spellAreas[0].area.x,moved);
});

import {followSpellArea,spellAuraEffects,observedSpellAreaEntry} from '../spells/spellAreas.js';
import {calculateEffectModifiers} from '../effects/effectModifiers.js';
test('Spirit Guardians follows source position and elevation without dealing movement damage, remembers exclusions and chooses its damage type',async()=>{
 const f=fixture('spirit-guardians',4);Object.assign(f.store.get('rooms/R/tokens/caster'),{x:50,y:50});await assert.rejects(f.place(),/damage type/);await f.place({$spell:{damageType:'necrotic'}});let zone=f.state().spellAreas[0];assert(zone.excludedTargets.includes('caster'));assert.equal(spellAreaTrigger(zone,'start').formula,'4d8');assert.equal(spellAreaTrigger(zone,'start').damageType,'necrotic');
 Object.assign(f.store.get('rooms/R/tokens/caster'),{x:70,y:50,elevation:10});Object.assign(f.store.get('rooms/R/tokens/target'),{x:70,y:50,elevation:10});assert.deepEqual(await f.advance(),[]);zone=f.state().spellAreas[0];assert.equal(zone.area.x,70);assert.equal(zone.area.verticalBounds.minFeet,10);assert.equal(f.state().spellOutcomes.length,1);
 f.transition(5,'target');const [id]=await f.advance();assert(id);assert.equal(f.state().spellOutcomes.find(r=>r.id===id).damage[0].damageType,'necrotic');assert.deepEqual(await f.advance({manualEntryTokenId:'target'}),[]);await f.apply(id,{target:{outcome:'saved'}});assert.equal(f.store.get('rooms/R/tokens/target').currentHp,30);
 const excluded={...zone,excludedTargets:['characters:friend']};assert(!tokenInsideSpellArea(excluded,{id:'friend-alias',linkedCharacterId:'friend',x:70,y:50,elevation:10}));assert.deepEqual(spellAuraEffects([excluded],{id:'friend-alias',linkedCharacterId:'friend',x:70,y:50,elevation:10}),[]);
});
test('aura speed modifiers follow live position, do not stack with a second copy, and apply after Longstrider',()=>{
 const f=fixture('spirit-guardians');const area=f.request.areaPlacement,zone={id:'aura',spellId:'spirit-guardians',spellName:'Guardians',area,sceneId:'',floorId:'',sourceElevation:0,createdAtMillis:1};const followed=followSpellArea(zone,{x:60,y:50,elevation:0});const target={id:'target',x:60,y:50},effects=spellAuraEffects([followed,{...followed,id:'second',createdAtMillis:2}],target);effects.push({id:'stride',type:'buff',spell:{id:'longstrider'},modifiers:[{kind:'speed',mode:'bonus',value:10}]});assert.equal(calculateEffectModifiers({base:{speed:30},effects}).speed,20);assert.deepEqual(spellAuraEffects([followed],{...target,x:90}),[]);
});
test('observed committed movement into or through an area queues entry once without requiring the endpoint inside',async()=>{
 const f=fixture();await f.place();const from={id:'target',x:20,y:50},to={x:80,y:50,elevation:0};Object.assign(f.store.get('rooms/R/tokens/target'),to);const zone=f.state().spellAreas[0];assert(observedSpellAreaEntry(zone,from,{...from,...to}));assert(!observedSpellAreaEntry(zone,{...from,y:70},{...from,...to,y:70}));assert(!observedSpellAreaEntry(zone,{...from,floorId:'up'},{...from,...to}));assert(!observedSpellAreaEntry(zone,{...from,x:50},{...from,...to}));
 const ids=await f.advance({manualEntryTokenId:'target',observedEntry:{from,to}});assert.equal(ids.length,1);assert.deepEqual(await f.advance({manualEntryTokenId:'target',observedEntry:{from,to}}),[]);await f.apply(ids[0],{target:{outcome:'failed-save'}});assert.equal(f.store.get('rooms/R/tokens/target').currentHp,22);
});

test('adding many summon turns does not shorten a new area lifetime before campaign time expires',async()=>{
 const f=fixture('cloudkill',5);await f.place();const zone=f.state().spellAreas[0];f.store.get('rooms/R').initiativeState.initiativeOrder.push(...Array.from({length:32},(_,i)=>({tokenId:'summon-'+i})));assert(spellAreaActive(zone,f.state(),{worldTime:106,initiative:{combatActive:true,turnCounter:1000}}));assert(!spellAreaActive(zone,f.state(),{worldTime:700,initiative:{combatActive:true,turnCounter:1000}}));
});

test('Create Bonfire keeps a square footprint, survives resize, and detects crossing a corner of its cube',async()=>{
 const geometry={shape:'cube',anchor:{x:500,y:300},sizePixels:100,verticalBounds:{minFeet:0,maxFeet:5}},area=captureSpellArea(geometry,{width:1000,height:600,tokenPixels:0}),zone={area,sceneId:'',floorId:''};assert.equal(area.shape,'box');assert.equal(area.radiusX,5);assert(tokenInsideSpellArea(zone,{x:54.9,y:58.1}));assert(!tokenInsideSpellArea({...zone,area:{...area,shape:'ellipse'}},{x:54.9,y:58.1}));assert(observedSpellAreaEntry(zone,{id:'t',x:40,y:58},{id:'t',x:60,y:58}));assert(!observedSpellAreaEntry(zone,{id:'t',x:40,y:59},{id:'t',x:60,y:59}));assert(!tokenInsideSpellArea(zone,{x:50,y:50,elevation:6}));assert(isSpellOutcomeRequest(fixture('create-bonfire',0).request));
});
test('Bonfire appearance damage saves one roll at total character level and applies once after the separate save',async()=>{
 const f=fixture('create-bonfire',0,{initialTargetIds:['target'],characterLevel:11});assert.equal(f.request.areaInitialDamage[0].formula,'3d8');assert.equal(f.request.areaInitialDamage[0].total,15);f.store.get('rooms/R/tokens/target').x=95;await f.place();assert.equal(f.store.get('rooms/R/tokens/target').currentHp,40);const pending=f.state().spellOutcomes.filter(r=>r.status==='pending');assert.equal(pending.length,1);assert.equal(pending[0].areaTrigger.phase,'cast');assert.equal(pending[0].damage[0].total,15);assert.equal(pending[0].save.ability,'dex');await f.place();assert.equal(f.state().spellOutcomes.filter(r=>r.status==='pending').length,1);await f.apply(pending[0].id,{target:{outcome:'failed-save'}});await f.apply(pending[0].id);assert.equal(f.store.get('rooms/R/tokens/target').currentHp,25);
});
test('an empty appearance placement never invents a captured target, even if the caster subsequently enters it',async()=>{
 const f=fixture('create-bonfire',0);Object.assign(f.store.get('rooms/R/tokens/caster'),{x:50,y:50});await f.place();assert.equal(f.state().spellOutcomes.filter(r=>r.status==='pending').length,0);
});
test('Insect Plague shares its saved appearance roll and distinguishes entry from end-turn triggers',async()=>{
 const f=fixture('insect-plague',6,{initialTargetIds:['target','second']});await f.place();const initial=f.state().spellOutcomes.filter(r=>r.status==='pending');assert.equal(initial.length,1);assert.equal(initial[0].targets.length,2);assert.deepEqual(initial[0].damage,f.request.areaInitialDamage);assert.equal(initial[0].damage[0].formula,'5d10');await f.apply(initial[0].id,{target:{outcome:'saved'},second:{outcome:'failed-save'}});assert.equal(f.store.get('rooms/R/tokens/target').currentHp,25);f.store.get('rooms/R/tokens/target').x=40;f.transition(5,'target');assert.deepEqual(await f.advance(),[]);const to={x:50,y:50,elevation:0};f.store.get('rooms/R/tokens/target').x=50;const entered=await f.advance({manualEntryTokenId:'target',observedEntry:{from:{x:40,y:50},to}});assert.equal(entered.length,1);assert.deepEqual(await f.advance({manualEntryTokenId:'target'}),[]);f.transition(6,'caster');const ended=await f.advance();assert.equal(ended.length,1);assert.equal(f.state().spellOutcomes.find(r=>r.id===ended[0]).areaTrigger.phase,'end');
});
test('Flaming Sphere combines movement and one ram with the shared bonus-action ledger and duplicate command receipt',async()=>{
 const f=fixture('flaming-sphere',3);await f.place();f.store.get('rooms/R/tokens/target').x=80;const command={movePoint:{x:80,y:50},ramTokenId:'target',moveCommandId:'first-move'};const ids=await f.advance(command);assert.equal(ids.length,1);assert.equal(f.store.get('rooms/R/combatTurns/caster').bonusActionsRemaining,0);assert.equal(f.store.get('rooms/R/combatTurns/caster').actionsRemaining,1);assert.equal(f.state().spellOutcomes.find(r=>r.id===ids[0]).damage[0].formula,'3d6');assert.deepEqual(await f.advance(command),ids);assert.equal(f.state().spellOutcomes.filter(r=>r.status==='pending').length,1);await assert.rejects(f.advance({movePoint:{x:70,y:50},moveCommandId:'extra'}),/No Bonus Action/);assert.equal(f.state().spellAreas[0].area.x,80);f.transition(5,'target');await assert.rejects(f.advance({movePoint:{x:70,y:50}}),/caster turn/);
});
test('Flaming Sphere end-turn proximity extends five feet beyond its actual footprint; moving onto someone is not entry damage',async()=>{
 const f=fixture('flaming-sphere',2);await f.place();f.store.get('rooms/R/tokens/target').x=60;assert(!tokenInsideSpellArea(f.state().spellAreas[0],f.store.get('rooms/R/tokens/target')));f.transition(5,'target');assert.deepEqual(await f.advance(),[]);f.transition(6,'caster');const ids=await f.advance();assert.equal(ids.length,1);assert.equal(f.state().spellOutcomes.find(r=>r.id===ids[0]).areaTrigger.phase,'end');assert.equal(f.state().spellOutcomes.find(r=>r.id===ids[0]).damage[0].formula,'2d6');assert.deepEqual(await f.advance(),[]);
});
test('failed ram destinations spend nothing, and ordinary Moonbeam movement spends an action rather than a bonus action',async()=>{
 const sphere=fixture('flaming-sphere');await sphere.place();await assert.rejects(sphere.advance({movePoint:{x:10,y:50},ramTokenId:'target'}),/must touch/);assert.equal(sphere.store.has('rooms/R/combatTurns/caster'),false);assert.equal(sphere.state().spellAreas[0].area.x,50);const beam=fixture();await beam.place();await beam.advance({movePoint:{x:60,y:50}});assert.equal(beam.store.get('rooms/R/combatTurns/caster').actionsRemaining,0);assert.equal(beam.store.get('rooms/R/combatTurns/caster').bonusActionsRemaining,1);await assert.rejects(beam.advance({movePoint:{x:65,y:50}}),/No Action/);
});
test('Incendiary Cloud uses ten d8 appearance and end-turn fire damage with its own drifting area',async()=>{
 const f=fixture('incendiary-cloud',8,{initialTargetIds:['target']});await f.place();const initial=f.state().spellOutcomes.find(r=>r.status==='pending');assert.equal(initial.damage[0].formula,'10d8');assert.equal(initial.damage[0].damageType,'fire');assert.equal(initial.save.ability,'dex');f.transition(5,'target');assert.deepEqual(await f.advance(),[]);f.transition(6,'caster');const end=await f.advance();assert.equal(end.length,1);const a=f.state().spellAreas[0].area;assert(a.x>50&&a.y>50);assert.deepEqual(await f.advance(),[]);
});

test('creature-only hazards do not queue damage for unlinked map objects',async()=>{
 const f=fixture('create-bonfire',0,{initialTargetIds:['target']});f.store.get('rooms/R/tokens/target').type='object';await f.place();assert.equal(f.state().spellOutcomes.filter(r=>r.status==='pending').length,0);assert(!tokenInsideSpellArea(f.state().spellAreas[0],f.store.get('rooms/R/tokens/target')));f.transition(5,'target');await f.advance();f.transition(6,'caster');assert.deepEqual(await f.advance(),[]);
});

test('appearance captures deduplicate linked token aliases and reject malformed saved target lists safely',()=>{
 const request=createSpellOutcomeRequest({id:'bonfire-alias',spell:spell('create-bonfire'),slot:{level:0,spellSaveDc:15},casterToken:{id:'caster'},tokens:[{id:'caster'},{id:'first',linkedCharacterId:'same'},{id:'alias',linkedCharacterId:'same'}],target:{geometry:{shape:'cube',anchor:{x:50,y:50},sizePixels:5,sizeFeet:5},affectedTokens:[{id:'first'},{id:'alias'}]},areaMetrics:{width:100,height:100,tokenPixels:2},characterLevel:5,random:()=>.5});assert.equal(request.targets.length,1);assert.deepEqual(request.areaCastTargetIds,['first']);assert(isSpellOutcomeRequest(request));assert.equal(isSpellOutcomeRequest({...request,targets:null}),false);assert.equal(isSpellOutcomeRequest({...request,targets:[null]}),false);assert.equal(isSpellOutcomeRequest({...request,areaInitialDamage:[]}),false);
});

test('Flaming Sphere keeps its real sphere geometry while requiring empty placement',async()=>{
 const {createSpellTemplateInstruction}=await import('../battleMap/spellTemplates.js');const sphere=createSpellTemplateInstruction(spell('flaming-sphere'));assert.equal(sphere.templateShape,'sphere');assert.equal(sphere.sizeFeet,2.5);assert.equal(sphere.placementOnly,true);const summon=createSpellTemplateInstruction(spell('conjure-animals'));assert.equal(summon.templateShape,'circle');assert.equal(summon.placementOnly,true);
});
