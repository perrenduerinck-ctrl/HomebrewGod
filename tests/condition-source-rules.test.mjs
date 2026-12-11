import test from 'node:test';
import assert from 'node:assert/strict';
import {conditionActorKey,collectConditionSources,conditionSourceRelation,reviewCharmedHarm,reviewFearVisibility,reviewFearMovement} from '../effects/conditionSourceRules.js';
import {getAttackRollContext,resolveAttackRoll} from '../combat/attackRolls.js';
import {calculateEffectModifiers,getAbilityCheckEffectContext} from '../effects/effectModifiers.js';
import {CORE_CONDITION_DEFINITIONS} from '../effects/effectRegistry.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
const source={id:'charmer',linkedCharacterId:'source',position:{x:0,y:0,z:0}},alias={...source,id:'alias'},stranger={id:'other',linkedCharacterId:'other'};
const charm={id:'effect',type:'condition',definitionId:'charmed',sourceId:'charmer',spell:{sourceActorKey:'characters:source'}},fear={...charm,definitionId:'frightened'};
const core=id=>({id,type:'condition',name:id});

test('a saved charm source is not duplicated by generated actor and token condition mirrors',()=>{
 const actor={combat:{effectConditions:{effect:'charmed'}}},token={effectConditions:{effect:'charmed'}},before=JSON.stringify({actor,token,charm});
 const rows=collectConditionSources({actor,token,effects:[core('charmed'),charm]});assert.equal(rows.length,1);assert.equal(rows[0].sourceActorKey,'characters:source');assert.equal(reviewCharmedHarm({conditions:rows,target:stranger}).needsReview,false);assert.equal(JSON.stringify({actor,token,charm}),before);
});
test('explicit legacy conditions without a source remain unresolved alongside a known saved source',()=>{
 const rows=collectConditionSources({actor:{conditions:['charmed'],combat:{effectConditions:{effect:'charmed'}}},effects:[charm]});assert.equal(rows.length,2);assert(reviewCharmedHarm({conditions:rows,target:stranger}).needsReview);
});
test('missing saved effect records require review, while a verified expired reference is excluded',()=>{
 const actor={combat:{effectConditions:{missing:'charmed',expired:'frightened'}}};const rows=collectConditionSources({actor,effects:[core('charmed'),core('frightened')],inactiveEffectIds:['expired']});assert.deepEqual(rows.map(row=>row.id),['missing']);assert(reviewCharmedHarm({conditions:rows,target:stranger}).needsReview);
 assert.deepEqual(collectConditionSources({actor:{combat:{effectConditions:{effect:'charmed'}}},effects:[core('charmed'),charm],inactiveEffectIds:['effect']}),[]);
});
test('a standalone legacy condition definition requires review and cannot invent a source',()=>{
 const rows=collectConditionSources({effects:[core('charmed')]});assert.equal(rows.length,1);assert.equal(rows[0].sourceId,'');assert(reviewCharmedHarm({conditions:rows,target:stranger}).needsReview);
});
test('multiple independent charm sources remain distinct, including two effects with the same condition',()=>{
 const second={...charm,id:'another-effect',sourceId:'another-charmer',spell:{sourceActorKey:'monsters:second'}};const rows=collectConditionSources({effects:[charm,second]});assert.equal(rows.length,2);assert(reviewCharmedHarm({conditions:rows,target:{id:'another-charmer',linkedMonsterId:'second'}}).blocked);assert(reviewCharmedHarm({conditions:rows,target:alias}).blocked);
});
test('harmful targeting follows the charmer actor across token aliases without blocking help or other creatures',()=>{
 const before=JSON.stringify(charm);assert(reviewCharmedHarm({conditions:[charm],target:alias}).blocked);assert.equal(reviewCharmedHarm({conditions:[charm],target:stranger}).blocked,false);assert.equal(reviewCharmedHarm({conditions:[charm],target:alias,harmful:false}).blocked,false);assert.equal(JSON.stringify(charm),before);
});
test('original actor identity survives transformation into an independent monster form',()=>{
 const transformed={id:'form-token',linkedMonsterId:'form-actor',spellForm:{originalActorKind:'characters',originalActorId:'source'}};assert.equal(conditionActorKey(transformed),'characters:source');assert(reviewCharmedHarm({conditions:[charm],target:transformed}).blocked);
});
test('unknown or deleted charm sources require a decision rather than permitting an attack by default',()=>{
 for(const row of [{definitionId:'charmed'},{definitionId:'charmed',sourceId:'deleted'}])assert(reviewCharmedHarm({conditions:[row],target:stranger}).needsReview);
});
test('older token-only records need review instead of silently binding a source to its current linked actor',()=>{
 const old={definitionId:'charmed',sourceId:'charmer'};assert(reviewCharmedHarm({conditions:[old],target:alias,tokens:[source]}).needsReview);assert(reviewCharmedHarm({conditions:[old],target:stranger,tokens:[source]}).needsReview);
});
test('a reused source token cannot transfer a saved charm to another linked actor',()=>{
 assert.equal(conditionSourceRelation(charm,{id:'charmer',linkedCharacterId:'other'},[{id:'charmer',linkedCharacterId:'other'}]),'other');assert.equal(conditionSourceRelation(charm,{id:'charmer'},[{id:'charmer'}]),'unknown');
});
test('only validated source identities are retained from imported condition data',()=>{
 const rows=collectConditionSources({effects:[{...charm,sourceId:'bad/path',spell:{sourceActorKey:'users:private'},privateNotes:'never copy'}]});assert.equal(rows[0].sourceId,'');assert.equal(rows[0].sourceActorKey,'');assert.equal(JSON.stringify(rows).includes('never copy'),false);
});
test('fear check disadvantage follows visibility, including several sources and invalid facts',()=>{
 assert.deepEqual(reviewFearVisibility({conditions:[fear],visibility:{'characters:source':false}}),{mode:'normal',needsReview:false});assert.deepEqual(reviewFearVisibility({conditions:[fear]}),{mode:'normal',needsReview:true});assert(reviewFearVisibility({conditions:[fear],visibility:{'characters:source':'false'}}).needsReview);assert.deepEqual(reviewFearVisibility({conditions:[fear,{...fear,sourceId:'other',spell:{sourceActorKey:'characters:other'}}],visibility:{'characters:source':false,'characters:other':true}}),{mode:'disadvantage',needsReview:false});
});
const move=(path,extra={})=>reviewFearMovement({conditions:[fear],tokens:[source],path:path.map(([x,y=0,z=0])=>({x,y,z})),...extra});
test('fear stops every approaching segment, even when the final destination is farther away',()=>{
 assert(move([[10],[5]]).blocked);assert(move([[10],[-20]]).blocked);assert(move([[10],[20],[15]]).blocked);assert.equal(move([[10],[20],[30]]).blocked,false);
});
test('fear movement respects elevation and distinguishes voluntary movement from forced movement',()=>{
 assert(move([[0,0,10],[0,0,5]]).blocked);assert.equal(move([[0,0,10],[0,0,15]]).blocked,false);assert.equal(move([[10],[5]],{willing:false}).blocked,false);
});
test('missing, ambiguous, off-map and cross-floor fear sources require review',()=>{
 assert(move([[10],[20]],{tokens:[]}).needsReview);assert(move([[10],[20]],{tokens:[{...alias,id:'one'},{...alias,id:'two'}]}).needsReview);assert(move([[10],[20]],{floorId:'upper'}).needsReview);assert(move([[10],[20]],{mapId:'different'}).needsReview);
});
test('only one unambiguous replacement alias can supply a deleted source position',()=>{
 assert(move([[10],[5]],{tokens:[alias]}).blocked);assert(move([[10],[5]],{tokens:[alias,{...alias,id:'another'}]}).needsReview);
});
test('malformed or unbounded routes cannot silently bypass condition checks',()=>{
 for(const path of [[],[{x:1,y:2,z:3}],[{x:0,y:0,z:0},{x:Infinity,y:0,z:0}],[{x:0,y:0,z:0},{x:1e308,y:0,z:0}]])assert.throws(()=>reviewFearMovement({conditions:[fear],path}));
});

test('ordinary roll-mode choices cannot bypass a known charmer or an unresolved source',()=>{
 const blocked=getAttackRollContext({attackerEffects:[charm],targetToken:alias});
 for(const rollMode of ['auto','normal','advantage','disadvantage'])assert.throws(()=>resolveAttackRoll({dice:[20,20],bonus:5,context:blocked,rollMode,conditionReview:'An override cannot turn a known charmer into another creature.'}),/cannot attack/);
 const unknown=getAttackRollContext({attacker:{conditions:['charmed']},targetToken:stranger});
 for(const rollMode of ['auto','normal','advantage','disadvantage'])assert.throws(()=>resolveAttackRoll({dice:[20,20],bonus:5,context:unknown,rollMode}),/source is unknown/);
 const roll=resolveAttackRoll({dice:[20,10],bonus:5,context:unknown,conditionReview:'The DM identified the charmer as a different creature.'});assert.match(roll.notes.join(' '),/DM charm-source review: The DM identified/);
});

async function readConditionContext({expired=false,missing=false,wrongTarget=false}={}){
 const actor={combat:{effectConditions:{effect:'charmed'}}},token={id:'affected',linkedCharacterId:'affected',effectConditions:{effect:'charmed'}},store=new Map([['rooms/ROOM/characters/affected',actor]]);
 if(!missing)store.set('rooms/ROOM/effects/effect',{...charm,name:'Charmed',roomCode:'ROOM',targetTokenId:'affected',targetCharacterId:'affected',spell:{...charm.spell,targetActorKey:wrongTarget?'characters:other':'characters:affected'},duration:expired?{mode:'world-time',value:1,unit:'seconds',expiresAtWorldTime:10}:{mode:'until-removed'}});
 const before=JSON.stringify([...store]),result=await readCombatEffectContext({get:async ref=>({exists:()=>store.has(ref),data:()=>structuredClone(store.get(ref))})},{db:{},doc:(_, ...parts)=>parts.join('/'),roomCode:'ROOM',token,context:{worldTime:100}});
 assert.equal(JSON.stringify([...store]),before);return {actor,token,result};
}
test('fresh reads exclude verified expired or mis-targeted condition mirrors without changing saved history',async()=>{
 for(const flags of [{expired:true},{wrongTarget:true}]){const {actor,token,result}=await readConditionContext(flags);assert.deepEqual(result.inactiveEffectIds,['effect']);assert.deepEqual(result.conditionSources,[]);const context=getAttackRollContext({attacker:actor,attackerToken:token,attackerEffects:result.effects,attackerInactiveEffectIds:result.inactiveEffectIds,attackerConditionSources:result.conditionSources,targetToken:alias});assert.equal(context.charmRestriction.blocked,false);assert.equal(context.charmRestriction.needsReview,false);assert.equal(resolveAttackRoll({dice:[20,10],bonus:5,context}).outcome,'critical');}
});
test('a missing effect record is distinct from an expired condition and still needs review',async()=>{
 const {actor,token,result}=await readConditionContext({missing:true});assert.deepEqual(result.inactiveEffectIds,[]);const context=getAttackRollContext({attacker:actor,attackerToken:token,attackerEffects:result.effects,attackerConditionSources:result.conditionSources,targetToken:stranger});assert(context.charmRestriction.needsReview);
});

test('general ability-check statistics distinguish visible fear, unseen fear and missing visibility facts',()=>{
 const effects=[CORE_CONDITION_DEFINITIONS.find(row=>row.id==='frightened')];
 assert.deepEqual(getAbilityCheckEffectContext({effects,ability:'wis',fearSourceVisible:true}),{rollMode:'disadvantage',needsReview:false});
 assert.deepEqual(getAbilityCheckEffectContext({effects,ability:'wis',fearSourceVisible:false}),{rollMode:'normal',needsReview:false});
 assert.deepEqual(getAbilityCheckEffectContext({effects,ability:'wis'}),{rollMode:'normal',needsReview:true});
 const stats=calculateEffectModifiers({base:{speed:30,ac:15},effects,fearSourceVisible:false});assert.equal(stats.abilityCheck,'normal');assert.equal(stats.abilityCheckNeedsReview,false);assert.equal(stats.speed,30);assert.equal(calculateEffectModifiers({effects}).abilityCheckNeedsReview,true);
 const poisoned=CORE_CONDITION_DEFINITIONS.find(row=>row.id==='poisoned');assert.equal(getAbilityCheckEffectContext({effects:[...effects,poisoned],fearSourceVisible:false}).rollMode,'disadvantage');
 const advantage={id:'check-buff',modifiers:[{kind:'ability-check',mode:'advantage'}]};assert.equal(getAbilityCheckEffectContext({effects:[...effects,advantage],fearSourceVisible:true}).rollMode,'normal');assert.equal(getAbilityCheckEffectContext({effects:[...effects,advantage],fearSourceVisible:false}).rollMode,'advantage');
 assert.throws(()=>getAbilityCheckEffectContext({effects,fearSourceVisible:'yes'}),/Confirm whether/);
});

test('a monster charmer binds to its physical source rather than every copy of its template',()=>{
 const original={id:'monster-origin',linkedMonsterId:'ogre',position:{x:0,y:0,z:0}},copy={...original,id:'monster-copy'},condition={definitionId:'charmed',sourceId:original.id,spell:{sourceActorKey:'monsters:ogre'}};
 assert(reviewCharmedHarm({conditions:[condition],target:original,tokens:[original,copy]}).blocked);
 assert.deepEqual(reviewCharmedHarm({conditions:[condition],target:copy,tokens:[original,copy]}),{blocked:false,needsReview:false,sourceIds:[]});
 assert(reviewCharmedHarm({conditions:[condition],target:copy,tokens:[copy]}).needsReview);
 const form={...original,linkedMonsterId:'wolf',spellForm:{id:'wolf',originalActorKind:'monsters',originalActorId:'ogre'}};assert(reviewCharmedHarm({conditions:[condition],target:form,tokens:[form,copy]}).blocked);
});

test('a missing monster fear source cannot borrow another template copy’s position',()=>{
 const condition={definitionId:'frightened',sourceId:'monster-origin',spell:{sourceActorKey:'monsters:ogre'}},copy={id:'monster-copy',linkedMonsterId:'ogre',position:{x:0,y:0,z:0}},path=[{x:10,y:0,z:0},{x:20,y:0,z:0}];
 assert.deepEqual(reviewFearMovement({conditions:[condition],tokens:[copy],path}),{blocked:false,needsReview:true,sourceIds:[]});
 const original={...copy,id:'monster-origin',position:{x:30,y:0,z:0}};assert(reviewFearMovement({conditions:[condition],tokens:[original,copy],path}).blocked);
});

test('monster fear visibility needs a fact for the exact source, retaining character alias facts',()=>{
 const condition={definitionId:'frightened',sourceId:'monster-origin',spell:{sourceActorKey:'monsters:ogre'}};
 assert.deepEqual(reviewFearVisibility({conditions:[condition],visibility:{'monster-origin':true}}),{mode:'disadvantage',needsReview:false});
 assert.deepEqual(reviewFearVisibility({conditions:[condition],visibility:{'monster-origin':false}}),{mode:'normal',needsReview:false});
 assert.deepEqual(reviewFearVisibility({conditions:[condition],visibility:{'monsters:ogre':true}}),{mode:'normal',needsReview:true});
 const unverified={definitionId:'frightened',sourceId:'monster-origin',sourceBindingVersion:1,sourceVerified:false};assert(reviewFearVisibility({conditions:[unverified],visibility:{'monster-origin':false}}).needsReview);
});
