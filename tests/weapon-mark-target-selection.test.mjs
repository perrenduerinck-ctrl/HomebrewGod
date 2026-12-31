import test from 'node:test';
import assert from 'node:assert/strict';
import {createSpellCastingSession} from '../battleMap/castingSession.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
test('one checked current quarry can confirm without an unrelated template lock; stale or multiple selections cannot',()=>{
 const session=createSpellCastingSession();session.begin({spell:getDefaultSpellById('hunters-mark'),characterId:'ranger',characterName:'Ranger',casterToken:{id:'caster',linkedCharacterId:'ranger'},slotOptions:[{kind:'normal',level:1,remaining:2}]});
 const quarry={id:'quarry',name:'Quarry'},other={id:'other',name:'Other'};session.updateTarget({locked:false,validRange:true,validTarget:false,availableTokens:[quarry,other],affectedTokens:[]});assert.equal(session.getState().canConfirm,false);
 session.setCreatureTargets(['quarry']);assert.equal(session.getState().canConfirm,true);assert.equal(session.preview({kind:'normal',level:1}).targetSelection.valid,true);
 session.updateTarget({locked:false,validTarget:false,availableTokens:[quarry,other],affectedTokens:[]});assert.equal(session.getState().canConfirm,true);
 session.updateTarget({locked:false,validTarget:false,availableTokens:[other],affectedTokens:[]});assert.equal(session.getState().canConfirm,false);
 session.setCreatureTargets(['quarry','other']);assert.equal(session.getState().canConfirm,false);session.setCreatureTargets([]);assert.equal(session.getState().canConfirm,false);session.setCreatureTargets(['other']);assert.equal(session.getState().canConfirm,true);
});
