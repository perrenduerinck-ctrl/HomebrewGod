import test from 'node:test';
import assert from 'node:assert/strict';
import {repeatAttackPlacementPoint,repeatAttackPlacementCandidates} from '../spells/spellRepeatAttackTargeting.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellTemplateInstruction} from '../battleMap/spellTemplates.js';
import {createSpellCastingSession} from '../battleMap/castingSession.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
const profile={version:1,action:'bonus-action',moveFeet:20,reachFeet:5,placementRequiresSight:false,moveRequiresSight:false,recast:'same-spell-replaces'};
const spell=()=>({...structuredClone(getDefaultSpellById('spiritual-weapon')),behavior:{version:1,presets:['attack-damage'],params:{initialDamage:true,maxTargets:1,repeatAttack:profile}}});
const metrics={width:1000,height:500,pixelsPerSquare:50,feetPerSquare:5},placement={x:55,y:50,elevation:10},caster={id:'caster',linkedCharacterId:'cleric',sceneId:'scene',floorId:'floor',x:50,y:50,elevation:10},token={id:'victim',linkedCharacterId:'patient',name:'Patient',x:57.5,y:50,elevation:10,sceneId:'scene',floorId:'floor'};
const candidates=(tokens=[token],extra={})=>repeatAttackPlacementCandidates(profile,{placement,metrics,tokens,sceneId:'scene',floorId:'floor',...extra});
function session(){let saved=null;const s=createSpellCastingSession({onConfirm:args=>{saved=createSpellOutcomeRequest({id:'placement-cast',...args,tokens:[token],mapId:'map',areaMetrics:metrics,castingContext:{worldTime:100},random:()=>.5});return true;}});s.begin({spell:spell(),casterToken:caster,slotOptions:[{kind:'normal',level:2,remaining:1,castingSourceId:'cleric-class',spellcastingAbility:'wis',spellcastingModifier:4,spellAttackBonus:8}]});s.updateTarget({locked:true,validRange:true,validTarget:true,repeatAttackPoint:placement,availableTokens:candidates()});return {s,saved:()=>saved};}

test('placing a supported spell weapon uses a point marker without requiring a creature or an unoccupied square',()=>{
 const instruction=createSpellTemplateInstruction(spell());assert.equal(instruction.supported,true);assert.equal(instruction.repeatAttackPlacement,true);assert.equal(instruction.singleTarget,false);assert.equal(instruction.placementOnly,undefined);assert.equal(instruction.rangeFeet,60);assert.match(instruction.manualResolution,/optionally/);assert.equal(createSpellTemplateInstruction(getDefaultSpellById('spiritual-weapon')).repeatAttackPlacement,true);assert.equal(createSpellTemplateInstruction({...getDefaultSpellById('spiritual-weapon'),behavior:{version:1,presets:['manual'],params:{}}}).repeatAttackPlacement,undefined);
});

test('map placement uses the shared percent coordinate space, non-square map dimensions, elevation and zoom',()=>{
 const geometry={anchor:{x:550,y:250}};for(const point of [repeatAttackPlacementPoint(geometry,metrics,10),repeatAttackPlacementPoint({anchor:{x:1100,y:500}},{...metrics,width:2000,height:1000,pixelsPerSquare:100},10)]){assert(Math.abs(point.x-placement.x)<1e-8);assert.equal(point.y,placement.y);assert.equal(point.elevation,placement.elevation);}
 for(const [g,m,e] of [[{anchor:{x:1001,y:250}},metrics,10],[geometry,{...metrics,pixelsPerSquare:0},10],[geometry,metrics,NaN],[geometry,{...metrics,height:0},10],[null,metrics,10]])assert.equal(repeatAttackPlacementPoint(g,m,e),null);
});

test('optional first targets use weapon footprint reach rather than distance from the caster',()=>{
 assert.equal(candidates()[0].repeatAttackDistanceFeet,0);assert.equal(candidates([{...token,x:62.5}])[0].repeatAttackDistanceFeet,5);assert.equal(candidates([{...token,x:62.6}]).length,0);assert.equal(candidates([{...token,x:65,sizeCategory:'large'}])[0].repeatAttackDistanceFeet,5);assert.equal(candidates([{...token,y:65}])[0].repeatAttackDistanceFeet,5);assert.equal(candidates([{...token,elevation:20}])[0].repeatAttackElevationReview,true);
 const edge={x:100,y:50,elevation:0};assert.equal(candidates([{...token,x:100,elevation:0}],{placement:edge})[0].id,'victim');
});

test('private, object, unknown-size and other-floor records do not appear in public target choices',()=>{
 for(const patch of [{visibility:'dm'},{collection:'dmTokens'},{type:'object'},{linkedObjectId:'statue'},{sizeCategory:'unknown'},{sceneId:'other'},{floorId:'other'},{x:NaN}])assert.deepEqual(candidates([{...token,...patch}]),[]);assert.deepEqual(candidates(null),[]);assert.deepEqual(candidates([token],{metrics:{}}),[]);
});

test('a real session can pay once and capture a placed weapon without selecting an initial target',async()=>{
 const f=session(),preview=f.s.preview({kind:'normal',level:2});assert.deepEqual(preview.affectedTokens,[]);assert.equal(preview.targetSelection.valid,true);assert.equal(preview.targetSelection.mode,'repeat-attack');const result=await f.s.confirm({kind:'normal',level:2});assert.equal(result.ok,true);assert.deepEqual(f.saved().targets,[]);assert.deepEqual(f.saved().repeatAttack.state.initialPoint,placement);assert.equal(f.saved().repeatAttack.state.stats.castingSourceId,'cleric-class');assert.equal(f.saved().repeatAttack.state.damage.formula,'1d8 + 4');
});

test('a selected first target survives point refreshes but cannot silently retarget after moving out of reach',async()=>{
 const f=session();f.s.setCreatureTargets(['victim']);assert.equal(f.s.preview({kind:'normal',level:2}).affectedTokens[0].id,'victim');f.s.updateTarget({locked:true,repeatAttackPoint:placement,availableTokens:[]});const preview=f.s.preview({kind:'normal',level:2});assert.equal(preview.targetSelection.valid,false);assert.match(preview.targetSelection.reason,/no longer/);assert.equal((await f.s.confirm({kind:'normal',level:2})).ok,false);assert.equal(f.saved(),null);f.s.setCreatureTargets([]);assert.equal((await f.s.confirm({kind:'normal',level:2})).ok,true);assert.deepEqual(f.saved().targets,[]);
});

test('missing placement, too many first targets or invalid map range cannot confirm or spend a resource',async()=>{
 const f=session();f.s.updateTarget({locked:true,availableTokens:candidates()});assert.equal((await f.s.confirm({kind:'normal',level:2})).ok,false);f.s.updateTarget({locked:true,repeatAttackPoint:placement,availableTokens:candidates()});f.s.setCreatureTargets(['victim','other']);assert.equal((await f.s.confirm({kind:'normal',level:2})).ok,false);f.s.setCreatureTargets([]);f.s.updateTarget({locked:true,validRange:false,repeatAttackPoint:placement,availableTokens:candidates()});assert.equal((await f.s.confirm({kind:'normal',level:2})).ok,false);assert.equal(f.saved(),null);
});
