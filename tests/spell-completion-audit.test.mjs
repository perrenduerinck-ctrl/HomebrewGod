import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DEFAULT_SPELLS,getDefaultSpellById} from '../data/defaultSpells.js';
import {auditSpellCompletion,renderSpellCompletion} from '../scripts/audit-spell-completion.mjs';
import {createGuidedSpellCast,decideGuidedSpellCast,guidedSpellCastEnding} from '../spells/guidedSpellCasts.js';
const review=JSON.parse(fs.readFileSync(new URL('../data/spellCompletionAudit.json',import.meta.url),'utf8'));

test('an executable turn-buff recipe cannot be erased or promoted without its pending lifecycle evidence',()=>{const erased=structuredClone(review),row=erased.spells.find(r=>r.id==='heroism');row.status='not-started';assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,erased),/Retain existing executable work/);row.status='playable';row.playability.requirements.persistence={state:'unreviewed',evidence:'Synthetic missing lifecycle verification.'};assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,erased),/essential mechanic/);});
test('the level audit accounts for the whole actual catalog and retains higher-level work advances past the checked cantrip milestone',()=>{const audit=auditSpellCompletion(DEFAULT_SPELLS,review);assert.equal(audit.total,368);assert.deepEqual(audit.levels.map(level=>level.total),[45,57,57,47,39,41,31,20,16,15]);assert.equal(audit.currentLevel,1);assert.equal(audit.counts.complete,0);assert.equal(audit.supportedRecipes,98);assert.equal(audit.levels[1].spells.find(row=>row.id==='jump').status,'playable');assert.equal(audit.levels[1].spells.find(row=>row.id==='armor-of-agathys').status,'playable');assert.deepEqual(audit.levels[1].counts,{'not-started':5,partial:0,playable:52,advanced:0,complete:0});assert.deepEqual(audit.levels[0].counts,{'not-started':0,partial:0,playable:45,advanced:0,complete:0});assert.equal(audit.levels[6].spells.find(row=>row.id==='harm').status,'partial');assert.equal(renderSpellCompletion(audit).size,12);});
test('missing or repeated spells and changed definitions cannot silently disappear from the milestone checklist',()=>{const missing=structuredClone(review);missing.spells=missing.spells.filter(row=>row.id!=='booming-blade');assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,missing),/silently skipped/);const repeated=structuredClone(review);repeated.spells.push(repeated.spells[0]);assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,repeated),/repeated/);const changed=DEFAULT_SPELLS.map(spell=>spell.id==='acid-splash'?{...spell,range:'600 feet'}:spell);assert.throws(()=>auditSpellCompletion(changed,review),/Re-audit/);});
test('a result recipe cannot be promoted to Complete using its support flag or omitted lifecycle evidence',()=>{const forged=structuredClone(review),row=forged.spells.find(row=>row.id==='fire-bolt');row.status='complete';assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,forged),/blocked/);row.missingMechanics=[];row.sharedBlockers=[];row.playability.deferredFeatures=[];assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,forged),/lifecycle evidence/);row.verification={casting:'one passing result'};assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,forged),/resources/);});

test('dedicated mechanical workflows may eventually complete without a generic recipe, subject to every lifecycle and release gate',()=>{
 const future=structuredClone(review),row=future.spells.find(row=>row.id==='booming-blade');row.status='complete';row.missingMechanics=[];row.sharedBlockers=[];row.playability.deferredFeatures=[];
 // Synthetic evidence exercises the tracker contract; the actual audit remains
 // Partial and this test does not claim the current spell has passed these gates.
 row.verification=Object.fromEntries(['casting','resources','targeting','effects','duration','cleanup','release'].map(axis=>[axis,'Synthetic future '+axis+' evidence']));
 assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,future),/dedicated execution path/);
 row.verification.executionPath='unreviewed.js';assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,future),/dedicated execution path/);
 row.verification.executionPath='spells/weaponCantrips.js';assert.equal(auditSpellCompletion(DEFAULT_SPELLS,future).counts.complete,1);
 delete row.verification.cleanup;assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,future),/cleanup/);
 row.verification.cleanup='Synthetic future cleanup';delete row.verification.release;assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,future),/live-release evidence/);
});
test('existing executable work cannot be reset to Not started and a generic mechanical declaration is not automatically DM-guided',()=>{const erased=structuredClone(review);erased.spells.find(row=>row.id==='ray-of-frost').status='not-started';assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,erased),/Retain existing executable work/);const mechanical=structuredClone(review),row=mechanical.spells.find(row=>row.id==='blade-ward');row.playability.resolutionMode='dm-guided';row.limitations=['Only a generic declaration exists.'];assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,mechanical),/working declaration/);});
test('the three currently guided cantrips have real decision, recording and cleanup paths without fabricated HP outcomes',()=>{for(const id of ['encode-thoughts','mending','message']){const spell=getDefaultSpellById(id),event=createGuidedSpellCast({id:'review-'+id,spell,source:{kind:'characters',id:'story-caster'},sourceToken:{id:'caster-token',linkedCharacterId:'story-caster'},requesterUid:'owner',resourceSelection:{kind:'cantrip',level:0,sourceId:'class-source',castingSourceId:'class-source'},castingStats:{ability:'int',modifier:3,saveDc:13,attackBonus:5},declaration:{intent:'The DM will decide the described narrative result.',targets:'The declared story recipient or object'},context:{roomCode:'ROOM'},castingContext:{worldTime:100}});assert.deepEqual(event.damage,[]);assert.deepEqual(event.conditions,[]);const decision=decideGuidedSpellCast(event,{commandId:'reviewed',byUid:'dm',outcome:'resolved',summary:'The DM recorded the actual story result.',reviewedRules:true,atMillis:200}).record;assert.equal(decision.guided.status,'completed');assert.equal(decision.guided.decisions.length,1);if(event.guided.duration.kind==='timed'){const active=decideGuidedSpellCast(event,{commandId:'active',byUid:'dm',outcome:'ongoing',summary:'The described effect remains active.',reviewedRules:true,atMillis:200}).record;assert.equal(guidedSpellCastEnding(active,{}, {worldTime:100+active.guided.duration.seconds}).outcome,'expired');}}});

// These contract tests mutate copies only; they never promote actual catalog rows.
test('Playable requires essential evidence, not a recipe support flag',()=>{
 const forged=structuredClone(review),row=forged.spells.find(row=>row.id==='harm');row.status='playable';assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,forged),/essential mechanic/);
 const changed=structuredClone(review),ready=changed.spells.find(row=>row.id==='acid-splash');delete ready.playability.requirements.persistence;assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,changed),/persistence/);
 ready.playability.requirements.persistence={state:'not-applicable',evidence:'No persistence claimed.'};assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,changed),/cannot be irrelevant/);
});
test('optional enforcement does not block Playable; Complete retains strict gates',()=>{
 const copy=structuredClone(review),row=copy.spells.find(row=>row.id==='acid-splash');row.playability.deferredFeatures.push('Optional ammunition tracking, future setting disabled by default.');assert.equal(auditSpellCompletion(DEFAULT_SPELLS,copy).counts.playable,103);
 row.status='complete';assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,copy),/blocked/);
});
test('strict audit is preserved and DM-guided is a resolution method under five ranks',()=>{
 const legacy=JSON.parse(fs.readFileSync(new URL('../data/spellCompletionLegacyAudit.json',import.meta.url),'utf8'));
 assert.equal(legacy.schemaVersion,1);assert.equal(legacy.spells.length,368);assert.equal(legacy.spells.find(row=>row.id==='mending').status,'dm-guided');
 const audit=auditSpellCompletion(DEFAULT_SPELLS,review);assert.equal(audit.primaryMilestone,'playable');assert.equal(audit.playableOrBetter,103);assert.equal(audit.completePercent,0);assert.equal(audit.dmGuidedWorkflows,23);assert.equal(audit.pendingEssentialReviews,265);
 assert.equal(review.spells.find(row=>row.id==='mending').status,'playable');assert.equal(review.spells.find(row=>row.id==='mending').playability.resolutionMode,'dm-guided');
 for(const row of review.spells)for(const code of row.reviewedCode)assert.ok(fs.existsSync(new URL('../'+code,import.meta.url)),row.id+': '+code);
});

test('the next level opens at Playable even when optional work and Complete remain unfinished',()=>{
 const future=structuredClone(review);
 // Synthetic future evidence tests milestone logic, not the current implementation.
 for(const row of future.spells.filter(row=>row.level===0)){row.status='playable';row.missingMechanics=[];row.playability.essentialBlockers=[];for(const axis of Object.keys(row.playability.requirements))row.playability.requirements[axis]={state:'verified',evidence:'Synthetic future essential evidence for '+axis};}
 const audit=auditSpellCompletion(DEFAULT_SPELLS,future);assert.equal(audit.currentLevel,1);assert.equal(audit.levels[0].ready,true);assert.equal(audit.counts.complete,0);assert(audit.levels[0].spells.some(row=>row.playability.deferredFeatures.length));
});
test('dedicated controls cannot be erased and Advanced requires its own evidence',()=>{
 const erased=structuredClone(review);erased.spells.find(row=>row.id==='mage-hand').status='not-started';assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,erased),/Retain existing executable work/);
 const advanced=structuredClone(review);advanced.spells.find(row=>row.id==='acid-splash').status='advanced';assert.throws(()=>auditSpellCompletion(DEFAULT_SPELLS,advanced),/Advanced requires/);
});
