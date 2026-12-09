import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {reviewInitialRepeatAttack} from '../spells/spellRepeatAttackResults.js';
import {repeatAttackReviewRequirements,refreshRepeatAttackReview,setRepeatAttackReviewField,renderRepeatAttackReviewControls} from '../spells/spellRepeatAttackReviewControls.js';
const token={id:'target',linkedCharacterId:'patient',x:57,y:50,elevation:10,sceneId:'scene',floorId:'floor'};
function request({empty=false,sight=true}={}){const spell={...structuredClone(getDefaultSpellById('spiritual-weapon')),behavior:{version:1,presets:['attack-damage'],params:{maxTargets:1,initialDamage:true,repeatAttack:{version:1,action:'bonus-action',moveFeet:20,reachFeet:5,placementRequiresSight:sight,moveRequiresSight:sight,recast:'same-spell-replaces'}}}};return createSpellOutcomeRequest({id:'review-cast',spell,slot:{kind:'normal',level:2,spellcastingAbility:'wis',spellcastingModifier:4,spellAttackBonus:8},casterToken:{id:'caster',linkedCharacterId:'cleric',sceneId:'scene',floorId:'floor',x:50,y:50,elevation:0},tokens:[token],target:{affectedTokens:empty?[]:[token],repeatAttackPoint:{x:55,y:50,elevation:0}},areaMetrics:{width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5},mapId:'map',castingContext:{worldTime:100},random:()=>.5});}

test('review fields satisfy the real bound sight and vertical-reach requirements',()=>{
 const r=request(),decision={};assert.deepEqual(repeatAttackReviewRequirements(r,[token]),{facts:r.repeatAttack.initialTargets,sight:true,elevation:true,changed:false});setRepeatAttackReviewField(r,decision,[token],'repeatPlacementSightReviewed',true);setRepeatAttackReviewField(r,decision,[token],'repeatElevationReviewed',true);setRepeatAttackReviewField(r,decision,[token],'repeatContextReview','The DM verified the visible original placement and the creature’s vertical reach.');assert.equal(reviewInitialRepeatAttack(r,decision,[token]).elevationReviewed,true);assert.match(renderRepeatAttackReviewControls(r,decision,[token],true),/checked/);
});

test('changed public facts clear earlier approvals and require a new bound explanation',()=>{
 const r=request(),decision={};for(const field of ['repeatPlacementSightReviewed','repeatElevationReviewed'])setRepeatAttackReviewField(r,decision,[token],field,true);setRepeatAttackReviewField(r,decision,[token],'repeatContextReview','First context.');const moved={...token,x:60};refreshRepeatAttackReview(r,decision,[moved]);assert.equal(decision.repeatPlacementSightReviewed,undefined);assert.equal(decision.repeatContextReview,undefined);assert.equal(decision.repeatTargetFacts,undefined);assert.match(renderRepeatAttackReviewControls(r,decision,[moved],true),/earlier approvals were cleared/);assert.throws(()=>reviewInitialRepeatAttack(r,decision,[moved]),/placement was visible/);for(const field of ['repeatPlacementSightReviewed','repeatElevationReviewed','repeatChangedTargetReviewed'])setRepeatAttackReviewField(r,decision,[moved],field,true);setRepeatAttackReviewField(r,decision,[moved],'repeatContextReview','The DM reviewed the attack before the creature moved.');assert.equal(reviewInitialRepeatAttack(r,decision,[moved]).changedTargetReviewed,true);
});

test('Firestore map-key ordering does not invent a moved-target review or erase unchanged drafts',()=>{
 const r=request();r.repeatAttack.initialTargets=r.repeatAttack.initialTargets.map(row=>Object.fromEntries(Object.entries(row).reverse()));const decision={};setRepeatAttackReviewField(r,decision,[token],'repeatContextReview','Stable draft.');decision.repeatTargetFacts=decision.repeatTargetFacts.map(row=>Object.fromEntries(Object.entries(row).reverse()));const info=refreshRepeatAttackReview(r,decision,[token]);assert.equal(info.changed,false);assert.equal(decision.repeatContextReview,'Stable draft.');assert.equal(decision.repeatReviewChanged,undefined);
});

test('missing or private targets cannot be acknowledged or copied into review facts',()=>{
 const r=request(),decision={};setRepeatAttackReviewField(r,decision,[token],'repeatContextReview','Old context.');const privateToken={...token,visibility:'dm',x:99,name:'Secret target'};assert.match(renderRepeatAttackReviewControls(r,decision,[privateToken],true),/no longer public/);assert.equal(decision.repeatTargetFacts,undefined);assert.equal(decision.repeatContextReview,undefined);assert.throws(()=>setRepeatAttackReviewField(r,decision,[privateToken],'repeatPlacementSightReviewed',true),/no longer public/);assert(!renderRepeatAttackReviewControls(r,decision,[privateToken],true).includes('Secret target'));
});

test('zero-target casting needs no attack outcome and only shows a sight review when its profile requires one',()=>{
 const empty=request({empty:true,sight:false}),html=renderRepeatAttackReviewControls(empty,{},[],true);assert.match(html,/without dealing damage/);assert(!html.includes('textarea'));assert(!html.includes('checkbox'));const visible=request({empty:true,sight:true}),decision={};setRepeatAttackReviewField(visible,decision,[],'repeatPlacementSightReviewed',true);setRepeatAttackReviewField(visible,decision,[],'repeatContextReview','The original empty placement was visible.');assert.doesNotThrow(()=>reviewInitialRepeatAttack(visible,decision,[]));assert.deepEqual(decision.repeatTargetFacts,[]);
});

test('player controls cannot supply review facts and draft text is bounded and escaped',()=>{
 const r=request(),decision={};assert(!renderRepeatAttackReviewControls(r,{},[token],false).includes('input'));assert(!renderRepeatAttackReviewControls(r,{},[token],false).includes('textarea'));for(const [field,value] of [['unknown',true],['repeatPlacementSightReviewed','true'],['repeatContextReview','x'.repeat(501)]])assert.throws(()=>setRepeatAttackReviewField(r,decision,[token],field,value),/valid spell-weapon/);setRepeatAttackReviewField(r,decision,[token],'repeatContextReview','</textarea><script>bad()</script>');assert(!renderRepeatAttackReviewControls(r,decision,[token],true).includes('<script>'));
});

test('target relinking and floor changes cannot be acknowledged through a placement review',()=>{
 const r=request();for(const change of [{linkedCharacterId:'another-creature'},{floorId:'another-floor'},{sceneId:'another-scene'}]){const decision={};assert.match(renderRepeatAttackReviewControls(r,decision,[{...token,...change}],true),/changed its linked creature, scene or floor/);assert.throws(()=>setRepeatAttackReviewField(r,decision,[{...token,...change}],'repeatChangedTargetReviewed',true),/linked creature/);assert.equal(decision.repeatTargetFacts,undefined);}
});
