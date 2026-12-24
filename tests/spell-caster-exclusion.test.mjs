import {createTemplateGeometry} from '../battleMap/templateGeometry.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {spellTargetIsCaster,validSpellCasterExclusionCapture} from '../spells/spellCasterExclusion.js';
import {applyConfirmedSpellCast,getCharacterSpellSlotOptions} from '../combat/characterCombatCommands.js';
import {castInterruptionSignature} from '../combat/castInterruptions.js';
import {createSpellCastingSession} from '../battleMap/castingSession.js';
import {validSpellOutcomeProtocol as publishedProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';

const caster={id:'caster',linkedCharacterId:'mage'};
const alias={id:'alias',linkedCharacterId:'mage'};
const other={id:'other',linkedMonsterId:'ogre'};
const another={id:'another',linkedMonsterId:'ogre'};
const make=(id,targets=[other],source=caster)=>createSpellOutcomeRequest({
  id:'cast-'+id,spell:getDefaultSpellById(id),slot:{kind:getDefaultSpellById(id).level?'normal':'cantrip',level:getDefaultSpellById(id).level,spellSaveDc:13},
  casterToken:source,tokens:targets,target:{affectedTokens:targets,...(id==='thunderwave'?{geometry:createTemplateGeometry({shape:'cube',anchor:{x:400,y:500},pointer:{x:500,y:500},sizeFeet:15,directionalCube:true,pixelsPerSquare:50,feetPerSquare:5})}:{})},
  areaMetrics:{width:1000,height:1000,tokenPixels:50,pixelsPerSquare:50,feetPerSquare:5},random:()=>.5
});

test('caster exclusion distinguishes character aliases and separate monster bodies',()=>{
  assert(spellTargetIsCaster(alias,caster));
  assert(!spellTargetIsCaster(another,other));
  for(const id of ['sword-burst','thunderclap','thunderwave','arms-of-hadar']){
    assert.equal(getDefaultSpellById(id).excludeCaster,true,id);
    assert.throws(()=>make(id,[caster]),/cannot target its caster/);
    assert.throws(()=>make(id,[alias]),/cannot target its caster/);
    const request=make(id,[other,another]);
    assert(isSpellOutcomeRequest(request));
    assert(validSpellCasterExclusionCapture(request));
    assert.equal(request.targets.length,2);
    assert.equal(request.casterExclusionVersion,1);
    assert(request.capabilities.includes('caster-exclusion-v1'));
    assert.equal(publishedProtocol(request),false);
    assert(getSpellTargetAmounts(request,'other',{other:{outcome:'failed-save'}},{},other).damage>0);
  }
  assert(isSpellOutcomeRequest(make('sword-burst',[another],other)));
});

test('payment, saved results and interruptions reject changed exclusion contracts',()=>{
  const spell=getDefaultSpellById('sword-burst'),request=make(spell.id);
  const actor={id:'mage',level:1,magic:{knownSpellIds:[spell.id]},combat:{currentHp:20,maxHp:20}};
  const slot=getCharacterSpellSlotOptions(actor,spell)[0];
  const paid=applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:request});
  assert.equal(paid.combat.spellOutcomes[0].casterExclusionVersion,1);
  const missing=structuredClone(request);delete missing.casterExclusionVersion;
  missing.capabilities=missing.capabilities.filter(value=>value!=='caster-exclusion-v1');
  assert.throws(()=>applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:missing}),/caster exclusion/);
  const changed=structuredClone(request);changed.sourceActorKey='characters:another';
  assert.notEqual(castInterruptionSignature(request),castInterruptionSignature(changed));
  assert.throws(()=>applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:changed}),/caster exclusion/);
  for(const patch of [{tokenId:'caster'},{tokenId:'alias',characterId:'mage'}]){
    const bad=structuredClone(request);Object.assign(bad.targets[0],patch);
    assert.equal(isSpellOutcomeRequest(bad),false);
    assert.throws(()=>getSpellTargetAmounts(bad,'other'),/Invalid stored/);
  }
  assert.equal(actor.combat.spellOutcomes,undefined);
});

test('the targeting session excludes the caster before preview and retains other targets',()=>{
  const session=createSpellCastingSession({onConfirm:async()=>true});
  session.begin({spell:getDefaultSpellById('sword-burst'),casterToken:caster,slotOptions:[{kind:'cantrip',level:0,remaining:1}]});
  const state=session.updateTarget({locked:true,affectedTokens:[caster,other]});
  assert.deepEqual(state.target.affectedTokens.map(row=>row.id),['other']);
});
