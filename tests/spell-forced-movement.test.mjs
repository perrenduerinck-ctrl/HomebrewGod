import test from 'node:test';import assert from 'node:assert/strict';
import {validForcedMovementProfile as valid,captureForcedMovementScale as scale,proposeSpellForcedMovement as propose} from '../spells/spellForcedMovement.js';
const profile={version:1,direction:'push',when:'failed-save',distanceFeet:10},origin={x:40,y:50,sizeCategory:'medium'},target={x:50,y:50,sizeCategory:'medium'},context={mapId:'map',sceneId:'',floorId:''},unit={feetPerPercentX:1,feetPerPercentY:1},plan=extra=>propose({profile,origin,target,scale:unit,context,...extra}),wall=(extra={})=>({id:'wall',name:'Hidden name',mapId:'map',type:'prop',blocksMovement:true,transform:{x:60,y:50,width:2,height:10,rotation:0},...extra});
const near=(a,b,t=.0002)=>assert(Math.abs(a-b)<t,`${a} != ${b}`);
test('push geometry preserves the spell distance, direction, elevation and saved inputs across rectangular maps',()=>{
 const args={origin:{x:40,y:40},target:{x:50,y:50,elevation:10,sizeCategory:'medium'},scale:{feetPerPercentX:1,feetPerPercentY:2}},before=structuredClone(args),p=plan(args);near(Math.hypot(p.to.x-50,(p.to.y-50)*2),10);near(p.to.x-50,p.to.y-50);assert.equal(p.to.elevation,10);assert.equal(p.requiresRouteConfirmation,true);assert.match(p.reviews.join(' '),/height/);assert.deepEqual(args,before);
 const captured=scale({width:2000,height:1000,pixelsPerSquare:100,feetPerSquare:5});assert.deepEqual(captured,{feetPerPercentX:1,feetPerPercentY:.5});assert.equal(scale({width:0,height:100,pixelsPerSquare:10,feetPerSquare:5}),null);
});
test('physical barriers stop the swept footprint while open doors, destroyed objects and other floors do not',()=>{
 const p=plan({objects:[wall()]});near(p.distanceFeet,6.4999);near(p.to.x,56.4999);assert.equal(p.shortened,true);assert.equal(p.reason,'Stopped before a physical barrier.');assert(!JSON.stringify(p).includes('Hidden name'));
 for(const obj of [wall({type:'door',stateId:'open'}),wall({type:'furniture',stateId:'destroyed'}),wall({floorId:'other'}),wall({mapId:'other'})])near(plan({objects:[obj]}).distanceFeet,10);
 const large=plan({objects:[wall()],target:{...target,sizeCategory:'large'}});near(large.distanceFeet,3.9999);
});
test('rotated obstacles use their swept polygon rather than its larger bounding rectangle',()=>{
 const ninety=wall({transform:{x:60,y:50,width:2,height:10,rotation:90}});near(plan({objects:[ninety]}).distanceFeet,2.4999);
 const diagonal=wall({transform:{x:60,y:50,width:2,height:10,rotation:45}});near(plan({objects:[diagonal]}).distanceFeet,3.5857,.001);
 const touching=wall({transform:{x:46.5,y:50,width:2,height:10,rotation:0}});near(plan({objects:[touching]}).distanceFeet,10);
});
test('the map boundary preserves the footprint and the ray; pulls stop beside the caster',()=>{
 const p=plan({origin:{...origin,x:85},target:{...target,x:95}});near(p.to.x,97.5);near(p.distanceFeet,2.5);assert.match(p.reason,/boundary/);
 const pull=plan({profile:{...profile,direction:'pull'},origin:{...origin,x:42},target});near(pull.to.x,47);near(pull.distanceFeet,3);assert.match(pull.reason,/beside/);
 assert.equal(plan({origin:{...origin,x:50}}).status,'needs-direction');
});
test('size limits and missing facts require a clear choice instead of inventing eligibility',()=>{
 const p=plan({profile:{...profile,maximumSize:'large'},target:{...target,sizeCategory:'huge'}});assert.equal(p.status,'ineligible');assert.equal(p.distanceFeet,0);assert.deepEqual(p.from,p.to);
 assert.match(plan({target:{x:50,y:50},profile:{...profile,maximumSize:'large'}}).reviews.join(' '),/Confirm/);
 for(const bad of [{...profile,distanceFeet:Infinity},{...profile,direction:'teleport'},{...profile,when:'whenever'},{...profile,maximumSize:'anything'}])assert.equal(valid(bad),false);
 for(const extra of [{distanceFeet:11},{distanceFeet:-1},{target:{...target,x:NaN}},{scale:{...unit,feetPerPercentX:0}},{targetSize:'anything'},{objects:Array.from({length:301},()=>wall())}])assert.throws(()=>plan(extra));
});

test('directional self cubes keep their origin at a face, aim from the caster and share vertical bounds with preview geometry',async()=>{
 const {createTemplateGeometry:g}=await import('../battleMap/templateGeometry.js'),{getDefaultSpellById:spell}=await import('../data/defaultSpells.js'),{createSpellTemplateInstruction}=await import('../battleMap/spellTemplates.js');const options={shape:'cube',sizeFeet:15,pixelsPerSquare:10,feetPerSquare:5,anchor:{x:100,y:100},pointer:{x:1000,y:100},elevationFeet:20,directionalCube:true};const east=g(options);near(east.bounds.minX,100);near(east.bounds.maxX,130);near(east.anchor.x,115);assert.deepEqual(east.verticalBounds,{minFeet:20,maxFeet:35,heightFeet:15});const south=g({...options,pointer:{x:100,y:1000}});near(south.bounds.minY,100);near(south.bounds.maxY,130);const centered=g({...options,directionalCube:false});near(centered.anchor.x,1000);assert.equal(createSpellTemplateInstruction(spell('thunderwave')).directionalCube,true);assert.equal(spell('thunderwave').excludeCaster,true);
});

test('movement persistence requires confirmation, retains legacy manual resolution and rejects changed forms or links',async()=>{
 const {prepareSpellForcedMovement:prepare}=await import('../spells/spellForcedMovementPersistence.js');const entry={token:{x:50,y:50,sizeCategory:'medium',linkedCharacterId:'hero',currentHp:20}},request={forcedMovement:{profile,origin,scale:unit}},snapshot={from:{x:50,y:50,elevation:0},to:{x:60,y:50,elevation:0},formId:'',linkKey:'characters:hero',objectRefs:[]},decision={forcedMoveAction:'move',forcedMoveConfirmed:true,forcedMoveSnapshot:snapshot};const args={request,entry,rule:profile,actor:{},decision};
 await assert.rejects(prepare({}, {...args,decision:{}}),/Preview and confirm/);assert.equal(entry.token.x,50);
 await assert.rejects(prepare({}, {...args,request:{forcedMovement:{profile,origin:null,scale:null}}}),/older cast/);
 await assert.rejects(prepare({}, {...args,decision:{...decision,forcedMoveSnapshot:{...snapshot,linkKey:'characters:other'}}}),/moved or changed form/);
 await assert.rejects(prepare({}, {...args,entry:{token:{...entry.token,spellForm:{id:'new-form'}}}}),/moved or changed form/);
 await assert.rejects(prepare({}, {...args,entry:{token:{...entry.token,spellForm:{id:'new-form'}}},damage:20}),/revert the form/);
 await assert.rejects(prepare({}, {...args,decision:{forcedMoveAction:'manual',forcedMoveReason:' '}}),/Record why/);
 assert.deepEqual(await prepare({}, {...args,request:{},decision:{forcedMoveAction:'manual',forcedMoveReason:'The DM places the returning original creature.'}}),{status:'manual',reason:'The DM places the returning original creature.',distanceFeet:0});assert.equal(entry.token.x,50);
});
test('a confirmed proposal changes only position and respects an authoritative creature size',async()=>{
 const {prepareSpellForcedMovement:prepare}=await import('../spells/spellForcedMovementPersistence.js');const token={x:50,y:50,elevation:12,sizeCategory:'medium',linkedCharacterId:'hero',currentHp:30,movementRemaining:7},entry={token},decision={forcedMoveAction:'move',forcedMoveConfirmed:true,forcedMoveSnapshot:{from:{x:50,y:50,elevation:12},to:{x:60,y:50,elevation:12},formId:'',linkKey:'characters:hero',objectRefs:[]}},args={request:{forcedMovement:{profile,origin,scale:unit}},entry,actor:{},rule:profile,decision};
 const result=await prepare({},args);assert.equal(result.status,'moved');assert.equal(entry.token.x,60);assert.equal(entry.token.elevation,12);assert.equal(entry.token.currentHp,30);assert.equal(entry.token.movementRemaining,7);
 await assert.rejects(prepare({}, {...args,entry:{token:{x:50,y:50,linkedCharacterId:'hero'}},rule:{...profile,maximumSize:'large'},decision:{...decision,forcedMoveSnapshot:{...decision.forcedMoveSnapshot,from:{x:50,y:50,elevation:0}}}}),/Confirm this creature/);
});
