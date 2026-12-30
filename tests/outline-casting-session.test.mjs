import test from 'node:test';import assert from 'node:assert/strict';
import {createSpellCastingSession} from '../battleMap/castingSession.js';import {outlineMemory} from './fixtures/outline-spells.mjs';
test('outline sessions require an actual color, retain it on target refresh and lock it with the paid declaration',async()=>{
 const f=outlineMemory({phased:true});let captured;
 const session=createSpellCastingSession({onConfirm:async value=>{captured=value;return {paid:true};}});
 session.begin({spell:f.spell,casterToken:f.caster,characterId:'caster',slotOptions:[f.slot]});
 const target={locked:true,validRange:true,validTarget:true,affectedTokens:[f.target],availableTokens:[f.target],geometry:f.geometry};session.updateTarget(target);
 assert.equal(session.getState().canConfirm,false);assert.equal((await session.confirm(f.slot)).ok,false);assert.match(session.getState().confirmationError,/blue, green or violet/);
 assert.throws(()=>session.setOutlineColor('red'),/blue, green or violet/);session.setOutlineColor('green');assert.equal(session.getState().canConfirm,true);session.updateTarget(target);assert.equal(session.getState().target.outlineColor,'green');
 assert.equal((await session.confirm(f.slot)).ok,true);assert.equal(captured.target.outlineColor,'green');session.setOutlineColor('blue');assert.equal(session.getState().outlineColor,'green');session.reset();assert.equal(session.getState().outlineColor,'');
});
