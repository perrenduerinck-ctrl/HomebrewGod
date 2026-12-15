import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {createSpellOutcomeRequest,isSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {getSpellBehavior,getSpellBehaviorSpec,getPresetTargetLimit,validateSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {validSpellTargetLimitCapture} from '../spells/spellTargetLimits.js';
import {validLinkedTargetsProfile,linkedTargetSelection,prepareLinkedTargetCastingGuard} from '../spells/spellLinkedTargets.js';
import {applyConfirmedSpellCast,getCharacterSpellSlotOptions} from '../combat/characterCombatCommands.js';
import {applyConfirmedMonsterSpellCast} from '../combat/monsterSpellcasting.js';
import {createSpellCastingSession} from '../battleMap/castingSession.js';
import {castInterruptionSignature} from '../combat/castInterruptions.js';
import {createIndependentSpellCopy} from '../spells/spellCreator.js';
import {normalizeHomebrewSpell,homebrewSpellToCharacterCopy} from '../spells/spellModel.js';
const singles='chill-touch fire-bolt frostbite infestation lightning-lure mind-sliver poison-spray primal-savagery ray-of-frost sacred-flame sapping-sting shocking-grasp spare-the-dying toll-the-dead vicious-mockery'.split(' ');
const metrics={width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5};
const caster={id:'caster',linkedCharacterId:'mage',x:0,y:0,elevation:0,visibility:'shared'};
const first={id:'first',linkedMonsterId:'ogre',name:'First ogre',x:5,y:0,elevation:0,visibility:'shared'},second={...first,id:'second',name:'Second ogre',x:10};
const spell=id=>getDefaultSpellById(id);
const editable=id=>({...structuredClone(spell(id)),behavior:getSpellBehaviorSpec(spell(id))});
const event=(id,targets=[first],extra={})=>createSpellOutcomeRequest({id:'cast-'+id,spell:spell(id),slot:{kind:'cantrip',level:0,spellSaveDc:13,spellAttackBonus:5,spellcastingModifier:3},casterToken:caster,tokens:[caster,...targets],target:{affectedTokens:targets,linkedPrimaryTargetId:targets[0]?.id},areaMetrics:metrics,castingContext:{worldTime:100},random:()=>.5,...extra});
const hero=id=>({id:'mage',combat:{currentHp:20,maxHp:20},magic:{knownSpellIds:[id],slots:{1:2},slotUsage:{normal:{1:1}}}});
const pay=(actor,s,r)=>applyConfirmedSpellCast(actor,s,{...getCharacterSpellSlotOptions(actor,s)[0],outcomeRequest:r});
for(const id of singles)test(id+': one creature is enforced before rolls, payment or saved effects',()=>{
 const s=spell(id);assert.equal(getSpellBehavior(s).supported,true);assert.deepEqual(getPresetTargetLimit(s,0),{version:1,maximum:1});const r=event(id);assert(isSpellOutcomeRequest(JSON.parse(JSON.stringify(r))));assert.equal(r.targets.length,1);assert.equal(r.maxTargets,1);assert(r.capabilities.includes('target-limit-v1'));
 let rolls=0;assert.throws(()=>event(id,[first,second],{random:()=>{rolls++;return .5;}}),/no more than 1 creature/);assert.equal(rolls,0);
 const malformed=structuredClone(r);malformed.targets.push({...r.targets[0],tokenId:'second'});assert.equal(validSpellTargetLimitCapture(malformed),false);assert.equal(isSpellOutcomeRequest(malformed),false);assert.throws(()=>getSpellTargetAmounts(malformed,'first',{}),/Invalid stored/);
});
test('character payment preserves spent slots and rejects altered, missing or stale target contracts before changing the source',()=>{
 const s=spell('fire-bolt'),actor=hero(s.id),before=structuredClone(actor),r=event(s.id),paid=pay(actor,s,r);assert.equal(paid.magic.slotUsage.normal[1],1);assert.equal(paid.combat.spellOutcomes.length,1);assert.deepEqual(actor,before);
 for(const mutate of [r=>{r.targetLimit.maximum=2;r.maxTargets=2;},r=>delete r.targetLimit,r=>r.capabilities=r.capabilities.filter(x=>x!=='target-limit-v1'),r=>r.targetLimit.extra=true,r=>r.targetLimit.version=2,r=>r.slotLevel=1]){const bad=structuredClone(r);mutate(bad);assert.throws(()=>pay(actor,s,bad),/target limit|Invalid spell|resource/);assert.deepEqual(actor,before);}
 const changed=editable(s.id);changed.behavior.params.maxTargets=2;assert.throws(()=>pay(actor,changed,r),/target limit/);
});
test('monster at-will and daily cantrips use the same validated target contract and spend only their own resource',()=>{
 for(const usage of ['atWill','daily']){const s=spell('fire-bolt'),reference={id:'known-fire',source:'library',sourceId:s.id,name:s.name,level:0,usage,uses:2},actor={id:'monster-mage',spellcasting:{enabled:true,ability:'int',saveDc:13,attackBonus:5,slotPools:{1:{maximum:2,used:1}},spells:[reference]}},r=event(s.id,[first],{casterToken:{...caster,linkedCharacterId:'',linkedMonsterId:'monster-mage'}}),before=structuredClone(actor),selection={kind:'special',level:0,sourceId:reference.id},paid=applyConfirmedMonsterSpellCast(actor,reference,s,{...selection,outcomeRequest:r});assert.equal(paid.spellcasting.slotPools[1].used,1);assert.equal(paid.spellcasting.spellOutcomes.length,1);assert.equal(paid.spellcasting.spells[0].usesUsed||0,usage==='daily'?1:0);const bad=structuredClone(r);bad.targetLimit.maximum=2;bad.maxTargets=2;assert.throws(()=>applyConfirmedMonsterSpellCast(actor,reference,s,{...selection,outcomeRequest:bad}),/target limit/);assert.deepEqual(actor,before);}
});
test('Acid Splash captures one or two nearby creatures, both within range, with no invented sight requirement',()=>{
 const a={...first,x:55},b={...second,x:60},s=spell('acid-splash'),r=event(s.id,[a,b]);assert.deepEqual(r.targetLimit,{version:1,maximum:2});assert.equal(r.linkedTargets.version,2);assert(r.capabilities.includes('linked-targets-v2'));assert.equal(r.linkedTargets.profile.primaryRequiresSight,false);assert(isSpellOutcomeRequest(r));assert.equal(r.targets.length,2);assert(isSpellOutcomeRequest(event(s.id,[a])));
 for(const targets of [[{...a,x:61},b],[{...a,x:60},{...b,x:64}],[a,{...b,x:61}],[a,{...b,x:55,y:3,elevation:4.001}],[a,b,{...b,id:'third',x:56}]])assert.throws(()=>event(s.id,targets),/range|within|no more than/);
 assert(isSpellOutcomeRequest(event(s.id,[a,{...b,x:55,y:3,elevation:4}])));assert.throws(()=>event(s.id,[a,b],{areaMetrics:null}),/scale|mapped/);
 for(const change of [r=>r.linkedTargets.version=1,r=>r.linkedTargets.profile.allTargetsWithinRange=false,r=>r.capabilities=r.capabilities.filter(x=>x!=='linked-targets-v2')]){const bad=structuredClone(r);change(bad);assert.equal(isSpellOutcomeRequest(bad),false);}
 const actor=hero(s.id),paid=pay(actor,s,r);assert.equal(paid.magic.slotUsage.normal[1],1);assert.equal(paid.combat.spellOutcomes.length,1);assert.equal(getSpellTargetAmounts(r,'first',{first:{outcome:'failed-save'}},{combat:{currentHp:20,maxHp:20}}).damage,4);
});
test('separate monster bodies may share a template, while character aliases remain one creature',()=>{
 const r=event('acid-splash',[first,second]);assert.equal(r.targets[0].monsterId,r.targets[1].monsterId);assert(isSpellOutcomeRequest(r));
 const a={...first,linkedMonsterId:'',linkedCharacterId:'patient'},b={...second,linkedMonsterId:'',linkedCharacterId:'patient'};assert.throws(()=>event('acid-splash',[a,b]),/same creature/);
 const one=event('fire-bolt',[a,b]);assert.equal(one.targets.length,1);
 const v1=event('chain-lightning',[first,second],{slot:{level:6,spellSaveDc:13}});assert.equal(v1.linkedTargets.version,1);assert(isSpellOutcomeRequest(v1));assert.equal(v1.targetLimit,undefined);
});
test('the Acid Splash selector disables out-of-range secondaries and allows two different monsters from one template',async()=>{
 let paid=0;const s=spell('acid-splash'),profile=getSpellBehavior(s).linkedTargets,candidates=[{id:'first',distanceFromCasterFeet:60,linkedActorKey:'monsters:ogre',linkedPointFeet:{x:60,y:0,elevation:0}},{id:'second',distanceFromCasterFeet:55,linkedActorKey:'monsters:ogre',linkedPointFeet:{x:55,y:0,elevation:0}},{id:'outside',distanceFromCasterFeet:64,linkedActorKey:'monsters:ogre',linkedPointFeet:{x:64,y:0,elevation:0}}],base={profile,primaryTokenId:'first',candidates,maxTargets:2};assert.equal(linkedTargetSelection({...base,ids:['second']}).valid,true);const invalid=linkedTargetSelection({...base,ids:['outside']});assert.equal(invalid.valid,false);assert.match(invalid.reason,/60 feet of the caster/);
 const session=createSpellCastingSession({onConfirm:async()=>{paid++;return true;}});session.begin({spell:s,casterToken:caster,slotOptions:[{kind:'cantrip',level:0,remaining:1}]});session.updateTarget({locked:false,validRange:false,validTarget:false,availableTokens:candidates,affectedTokens:[]});session.setLinkedPrimaryTarget('first');session.setCreatureTargets(['outside']);assert.equal((await session.confirm({kind:'cantrip',level:0})).ok,false);assert.equal(paid,0);session.setCreatureTargets(['second']);assert.equal((await session.confirm({kind:'cantrip',level:0})).ok,true);assert.equal(paid,1);
});
test('the fresh-read casting guard rejects moved, elevated, private or relinked Acid Splash targets before payment',async()=>{
 const r=event('acid-splash',[first,second]),store=new Map([caster,first,second].map(t=>['rooms/ROOM/tokens/'+t.id,structuredClone(t)])),tx={get:async path=>({exists:()=>store.has(path),data:()=>store.get(path)})},deps={db:{},doc:(_db,...p)=>p.join('/'),roomCode:'ROOM',before:{combat:{}},after:{combat:{spellOutcomes:[r]}},actorKind:'characters',sourceActorId:'mage',sourceTokenId:'caster',room:{}};await prepareLinkedTargetCastingGuard(tx,deps);
 for(const patch of [{x:11},{elevation:1},{visibility:'dm'},{linkedMonsterId:'other'}]){store.set('rooms/ROOM/tokens/second',{...second,...patch});await assert.rejects(prepareLinkedTargetCastingGuard(tx,deps),/moved|private|changed/);store.set('rooms/ROOM/tokens/second',structuredClone(second));}
});
test('old chains, saved result packets and independent homebrew definitions are retained without implicit upgrades',()=>{
 const chain=spell('chain-lightning'),old=structuredClone(chain);assert.equal(getSpellBehavior(chain).linkedTargets.version,1);assert.equal(getPresetTargetLimit(chain,9),null);const distant=event(chain.id,[{...first,x:75},{...second,x:90}],{slot:{level:6,spellSaveDc:13},areaMetrics:{...metrics,width:2000}});assert(isSpellOutcomeRequest(distant));assert.equal(distant.linkedTargets.profile.allTargetsWithinRange,undefined);assert.deepEqual(chain,old);
 const original=spell('acid-splash'),snapshot=structuredClone(original),saved=normalizeHomebrewSpell({...createIndependentSpellCopy(original),name:'Twin Corrosion'}),copy=homebrewSpellToCharacterCopy(saved,{idFactory:()=> 'twin-corrosion'});assert.equal(getSpellBehavior(copy).supported,true);assert.deepEqual(getPresetTargetLimit(copy,0),{version:1,maximum:2});assert.equal(getSpellBehavior(copy).linkedTargets.version,2);assert.deepEqual(original,snapshot);
 const legacy=editable('fire-bolt');delete legacy.behavior.params.targetLimit;legacy.behavior.params.maxTargets=24;const r=event(legacy.id,[first,second],{spell:legacy}),before=JSON.stringify(r);assert(isSpellOutcomeRequest(JSON.parse(before)));assert.equal(r.targetLimit,undefined);assert.equal(r.maxTargets,24);assert.equal(JSON.stringify(r),before);assert.throws(()=>pay(hero(legacy.id),spell('fire-bolt'),r),/target limit/);
});
test('target contracts reject incompatible presets and are bound to Counterspell interruption identity',()=>{
 const s=editable('fire-bolt');for(const bad of [{version:2},{version:1,extra:true}]){s.behavior.params.targetLimit=bad;assert(validateSpellBehavior(s).some(x=>/Target limits/.test(x)));assert.throws(()=>pay(hero(s.id),s,event('fire-bolt')),/target limit/);const legacy=editable(s.id);delete legacy.behavior.params.targetLimit;assert.throws(()=>pay(hero(s.id),s,event(s.id,[first],{spell:legacy})),/target limit/);}const projectiles=editable('eldritch-blast');projectiles.behavior.params.targetLimit={version:1};projectiles.behavior.params.maxTargets=4;assert(validateSpellBehavior(projectiles).some(x=>/Target limits/.test(x)));
 const r=event('fire-bolt'),signature=castInterruptionSignature(r),changed=structuredClone(r);changed.targetLimit.maximum=2;changed.maxTargets=2;assert.notEqual(castInterruptionSignature(changed),signature);const acid=event('acid-splash',[first,second]),altered=structuredClone(acid);altered.linkedTargets.profile.primaryRequiresSight=true;assert.notEqual(castInterruptionSignature(acid),castInterruptionSignature(altered));
});
