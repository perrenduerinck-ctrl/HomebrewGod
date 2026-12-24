import test from 'node:test';
import assert from 'node:assert/strict';
import {createTemplateGeometry} from '../battleMap/templateGeometry.js';
import {captureSpellFollowUpArea,isValidSpellArea} from '../spells/spellAreas.js';
import {validSpellFollowUpArea} from '../spells/spellFollowUps.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehaviorSpec} from '../spells/spellBehaviorPresets.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {validSpellOutcomeProtocol as oldProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';
const metrics={width:1000,height:800,tokenPixels:50,pixelsPerSquare:50,feetPerSquare:5};
const followUps={version:1,tasks:[{id:'environment',label:'Review actual environment',scope:'cast-area',instructions:'The DM checks and records actual changes in the original area.',prompts:['I reviewed the original area and actual changes.']}]};
function fixture(shape,empty=false){const base=getDefaultSpellById(shape==='cone'?'burning-hands':'thunderwave'),behavior=getSpellBehaviorSpec(base),spell={...base,behavior:{...behavior,params:{...behavior.params,followUps}}},geometry=createTemplateGeometry({shape,anchor:{x:100,y:100},pointer:{x:200,y:200},sizeFeet:15,directionalCube:shape==='cube',pixelsPerSquare:50,feetPerSquare:5}),caster={id:'caster',linkedCharacterId:'caster',x:10,y:12.5,visibility:'shared'},target={id:'target',linkedCharacterId:'target',x:18,y:22.5,visibility:'shared'};const request=createSpellOutcomeRequest({id:'shape-cast',spell,slot:{level:1,spellSaveDc:15,spellcastingModifier:3},casterToken:caster,tokens:[caster,target],target:{affectedTokens:empty?[]:[target],geometry},areaMetrics:metrics,mapId:'original-map',castingContext:{worldTime:100},random:()=>.5});return {geometry,request};}
for(const shape of ['cone','cube'])test('secondary '+shape+' capture retains real placement, rotation and size without granting recurring-area support',()=>{
 const {geometry,request}=fixture(shape),area=request.followUps.area;assert(isSpellOutcomeRequest(request));assert.equal(area.shape,shape==='cone'?'cone':'oriented-box');assert(Math.abs(area.x-geometry.anchor.x/10)<1e-10);assert(Math.abs(area.y-geometry.anchor.y/8)<1e-10);assert.equal(area.directionRadians,Math.PI/4);assert.equal(area.angleDegrees,geometry.angleDegrees);assert.equal(area.lengthFeet,15);assert.equal(isValidSpellArea(area),false);assert.equal(validSpellFollowUpArea(area),true);assert(request.capabilities.includes('area-follow-up-shape-v1'));assert.equal(oldProtocol(request),false);
 const stripped=structuredClone(request);stripped.capabilities=stripped.capabilities.filter(row=>row!=='area-follow-up-shape-v1');assert.equal(isSpellOutcomeRequest(stripped),false);assert.equal(request.mapId,'original-map');
});
test('empty cone/cube casts retain an environmental decision rather than silently discarding object-only outcomes',()=>{for(const shape of ['cone','cube']){const {request}=fixture(shape,true);assert.deepEqual(request.targets,[]);assert.equal(request.followUps.tasks.length,1);assert(isSpellOutcomeRequest(request));}});
test('saved directional shapes reject unknown geometry, extra fields and invalid bounds',()=>{
 for(const shape of ['cone','cube']){const {geometry}=fixture(shape),area=captureSpellFollowUpArea(geometry,metrics);for(const patch of [{directionRadians:Infinity},{directionRadians:Math.PI+1},{lengthFeet:0},{lengthFeet:1001},{radiusX:0},{hiddenTokenName:'must not be copied'},{shape:'triangle'}])assert.equal(validSpellFollowUpArea({...area,...patch}),false);assert.equal(validSpellFollowUpArea({...area,angleDegrees:shape==='cone'?0:90}),false);assert.equal(captureSpellFollowUpArea({...geometry,directionRadians:NaN},metrics),null);}
});
