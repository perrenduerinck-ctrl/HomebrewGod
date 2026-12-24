import test from 'node:test';
import assert from 'node:assert/strict';
import {buildMappedGuidedDeclaration} from '../spells/mappedGuidedDeclaration.js';
import {levelOneSenseMemory} from './fixtures/level1-senses.mjs';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {captureSocialCheckScope} from '../spells/spellSocialInfluence.js';
test('mapped single-mode sensing captures its actual mode and caster context before canonical payment',async()=>{
 for(const id of ['detect-magic','detect-evil-and-good','detect-poison-and-disease']){const f=levelOneSenseMemory(id),draft=buildMappedGuidedDeclaration({spell:f.spell,sourceToken:f.caster,selectedTokens:[f.caster],tokens:[f.caster],point:{x:10,y:10,elevation:0}}),request=f.create({declaration:draft.declaration,targets:draft.targets});assert.equal(request.guided.mode.mode.id,id==='detect-magic'?'magic-sense':id==='detect-evil-and-good'?'creature-sense':'poison-sense');assert.equal(draft.targets.length,0);assert.match(draft.declaration.targets,/actual caster/);await f.pay(request);assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);}
});
test('mapped multiple-effect spells require a real choice and retain their selected mode and actual point',()=>{
 const spell=getDefaultSpellById('produce-flame'),sourceToken={id:'caster',name:'Hero',linkedCharacterId:'hero'},point={x:20,y:30,elevation:5};assert.throws(()=>buildMappedGuidedDeclaration({spell,sourceToken,point}),/Choose the spell effect/);const result=buildMappedGuidedDeclaration({spell,sourceToken,point,modeId:'hurl-now'});assert.equal(result.declaration.modeId,'hurl-now');assert.deepEqual(result.declaration.point,point);assert.match(result.declaration.targets,/chosen map point/);assert.throws(()=>buildMappedGuidedDeclaration({spell,sourceToken,point,modeId:'invented'}),/Choose/);
});
test('mapped social choices bind the actual public creature and never substitute the caster or a relinked/private body',()=>{
 const spell=getDefaultSpellById('friends'),sourceToken={id:'caster',linkedCharacterId:'hero'},recipient={id:'recipient',name:'Companion',linkedCharacterId:'ally',visibility:'shared'},recipientScope=captureSocialCheckScope(recipient);for(const options of [{},{recipientScope},{recipientScope,nonhostileConfirmed:true,tokens:[{...recipient,visibility:'dm'}]},{recipientScope,nonhostileConfirmed:true,tokens:[{...recipient,linkedCharacterId:'someone-else'}]}])assert.throws(()=>buildMappedGuidedDeclaration({spell,sourceToken,...options}));const result=buildMappedGuidedDeclaration({spell,sourceToken,tokens:[recipient],recipientScope,nonhostileConfirmed:true});assert.deepEqual(result.targets,[recipient]);assert.equal(result.declaration.nonhostileConfirmed,true);assert.equal(result.declaration.targets,'Companion');
});
