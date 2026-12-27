import test from 'node:test';
import assert from 'node:assert/strict';
import {LEVEL_ONE_CHARM_PROFILES} from '../data/levelOneCharmProfiles.js';
import {validCharmProfile,validCharmDefinition,charmConditions,charmLinkedTargets,reviewCharmTarget,charmSaveEffects,charmEndingDecision,charmSocialBenefit} from '../spells/spellCharm.js';
import {captureLinkedTargets,validLinkedTargetCapture} from '../spells/spellLinkedTargets.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {SRD_SPELL_DETAILS} from '../data/defaultSpellDetails.js';
import {repairSpellCatalogData} from '../data/spellCatalogRepairs.js';
import {getSavingThrowContext,resolveSavingThrow} from '../combat/savingThrows.js';
import {getAbilityCheckContext,resolveAbilityCheck} from '../combat/abilityChecks.js';
const humanoid=LEVEL_ONE_CHARM_PROFILES['charm-person'],beast=LEVEL_ONE_CHARM_PROFILES['animal-friendship'];
const source={id:'source',linkedCharacterId:'caster',x:50,y:50},recipient={id:'recipient',linkedCharacterId:'recipient-actor',x:60,y:50};
const yes={value:true,reason:'The DM checked the actual original casting situation.'},no={value:false,reason:'The DM checked that this is not occurring.'};
const view=(profile=humanoid,extra={})=>reviewCharmTarget(profile,{sourceToken:source,token:recipient,actor:{creatureType:profile.creatureType,abilities:{scores:{int:profile.maximumIntelligence??10}}},choices:{casterSight:yes,...(profile.requiresTargetSight?{targetSight:yes}:{}),...(profile.requiresTargetHearing?{hearing:yes}:{}),...(profile.fightingSaveAdvantage?{fighting:no}:{})},...extra});
const metrics={width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5};
const group=(profile,targets)=>captureLinkedTargets({profile,casterToken:source,targets,primaryTokenId:targets[0].id,metrics,maxTargets:9});
test('two charm profiles describe distinct actual catalog durations, creatures, senses and aftermath without accepting extra rules',()=>{
 for(const [id,p]of Object.entries(LEVEL_ONE_CHARM_PROFILES)){assert(validCharmProfile(p));assert(validCharmDefinition(getDefaultSpellById(id),p,charmConditions()));assert.equal(validCharmProfile({...p,version:99}),false);assert.equal(validCharmProfile({...p,consumeMaterial:true}),false);assert.equal(validCharmDefinition({...getDefaultSpellById(id),concentration:true},p,charmConditions()),false);assert.equal(validCharmDefinition({...getDefaultSpellById(id),level:2},p,charmConditions()),false);assert.equal(validCharmDefinition(getDefaultSpellById(id),p,[{id:'charmed',when:'always'}]),false);}
 assert.equal(humanoid.durationSeconds,3600);assert.equal(beast.durationSeconds,86400);assert.equal(beast.maximumIntelligence,3);assert.equal(humanoid.awarenessOnEnd,true);assert.equal(beast.awarenessOnEnd,false);
});
test('Animal Friendship restores omitted canonical upcasting without changing its raw source or independent homebrew',()=>{
 assert.equal(SRD_SPELL_DETAILS.find(s=>s.id==='animal-friendship').higherLevel,'');assert.match(getDefaultSpellById('animal-friendship').higherLevelDescription,/additional beast/);assert.equal(getDefaultSpellById('animal-friendship').targeting.duration.amount,24);const custom={id:'my-animal-magic',higherLevel:'My campaign-specific rule.',material:'Keep this item.'};assert.deepEqual(repairSpellCatalogData(custom),custom);const sameId={...custom,id:'animal-friendship'};assert.deepEqual(repairSpellCatalogData(sameId),sameId);
});
test('humanoids and low-Intelligence beasts are reviewed independently, without guessing unknown creature facts',()=>{
 assert.equal(view().eligible,true);assert.equal(view(beast).eligible,true);assert.equal(view(humanoid,{actor:{creatureType:'undead'}}).eligible,false);assert.equal(view(beast,{actor:{creatureType:'beast',abilities:{scores:{int:4}}}}).eligible,false);assert.throws(()=>view(beast,{actor:{creatureType:'beast'}}),/INT score/);assert.throws(()=>view(humanoid,{actor:{}}),/creature type/);assert.equal(view(beast,{actor:{creatureType:'beast'},choices:{targetAbilityScore:3,casterSight:yes,targetSight:yes,hearing:yes}}).eligible,true);
});
test('sight, hearing and the fighting situation require an actual bounded DM decision',()=>{
 assert.throws(()=>view(humanoid,{choices:{}}),/caster can see/);assert.throws(()=>view(humanoid,{choices:{casterSight:yes}}),/companions are fighting/);assert.throws(()=>view(beast,{choices:{casterSight:yes,targetSight:yes}}),/hear/);assert.throws(()=>view(humanoid,{choices:{casterSight:{value:true,reason:''},fighting:no}}),/DM reason/);assert.throws(()=>view(humanoid,{choices:{casterSight:yes,fighting:no,hearing:yes}}),/does not require target hearing/);assert.throws(()=>view(beast,{choices:{casterSight:yes,targetSight:yes,hearing:yes,fighting:no}}),/no fighting-based/);
});
test('known blindness and deafness prevent inapplicable charm without being contradicted by a checkbox',()=>{
 const deaf={creatureType:'beast',abilities:{scores:{int:2}},combat:{conditions:['deafened']}};assert.equal(view(beast,{actor:deaf,choices:{casterSight:yes,targetSight:yes}}).eligible,false);assert.throws(()=>view(beast,{actor:deaf}),/known.*changed/);const blind={creatureType:'beast',abilities:{scores:{int:2}},combat:{conditions:['blinded']}};assert.equal(view(beast,{actor:blind,choices:{casterSight:yes}}).eligible,false);assert.equal(view(humanoid,{sourceActor:{combat:{conditions:['blinded']}},choices:{}}).eligible,false);
});
test('ended sensory mirrors and an unrelated physical monster’s condition cannot reject a current creature',()=>{
 const actor={creatureType:'beast',abilities:{scores:{int:2}},combat:{effectConditions:{old:'deafened'}}};assert.equal(view(beast,{actor,inactiveEffectIds:['old']}).eligible,true);const token={...recipient,linkedCharacterId:'',linkedMonsterId:'beast-template'},other={id:'other',type:'condition',definitionId:'deafened',targetTokenId:'another-body',spell:{targetActorKey:'monsters:beast-template'}};assert.equal(view(beast,{token,effects:[other]}).eligible,true);
});
test('private, relinked mixed objects and transformed bodies never enter shared charm review',()=>{
 for(const patch of [{visibility:'dm'},{collection:'dmTokens'},{type:'object'},{linkedObjectId:'box'},{spellForm:{originalActorKind:'characters',originalActorId:'recipient-actor'}},{linkedMonsterId:'also-linked'}])assert.throws(()=>view(humanoid,{token:{...recipient,...patch}}),/public creature/);assert.throws(()=>view(humanoid,{actor:{visibility:'dm'}}),/public creature/);
});
test('fighting grants real Wisdom save advantage and ordinary disadvantage cancels it',()=>{
 const review=view(humanoid,{choices:{casterSight:yes,fighting:yes}}),effects=charmSaveEffects(review),context=getSavingThrowContext({ability:'wis',bonus:0,effects}),roll=resolveSavingThrow({context,dice:[2,18],dc:12});assert.equal(roll.mode,'advantage');assert.equal(roll.total,18);assert.equal(roll.outcome,'saved');const cancel=getSavingThrowContext({ability:'wis',bonus:0,effects:[...effects,{modifiers:[{kind:'saving-throw',ability:'wis',mode:'disadvantage'}]}]});assert.equal(cancel.rollMode,'normal');assert.deepEqual(charmSaveEffects(view()),[]);assert.deepEqual(charmSaveEffects(view(beast)),[]);assert.throws(()=>charmSaveEffects({version:1,eligible:false,saveAdvantage:false}),/eligibility/);
});
test('Charm Person needs every pair within thirty feet, rather than only a central primary target',()=>{
 const p=charmLinkedTargets(humanoid),primary={...recipient,x:50},left={id:'left',linkedMonsterId:'person',x:21,y:50},right={id:'right',linkedMonsterId:'person',x:79,y:50};assert.throws(()=>group(p,[primary,left,right]),/Every pair/);assert.doesNotThrow(()=>group(p,[primary,{...left,x:40},{...right,x:69}]));assert.equal(p.version,3);assert.equal(p.allPairsWithinRange,true);
});
test('Animal Friendship does not invent a between-target thirty-foot limit, but every beast stays in caster range',()=>{
 const p=charmLinkedTargets(beast),left={id:'left',linkedMonsterId:'beast',x:20,y:50},right={id:'right',linkedMonsterId:'beast',x:80,y:50};assert.doesNotThrow(()=>group(p,[left,right]));assert.throws(()=>group(p,[{...left,x:50},{...right,x:81}]),/within 30 feet of the caster/);assert.equal(p.version,2);
});
test('pairwise captures include elevation, distinct identities and strict known versions',()=>{
 const p=charmLinkedTargets(humanoid),a={...recipient,x:50},b={id:'other',linkedMonsterId:'person',x:79,y:50,elevation:10};assert.throws(()=>group(p,[a,b]),/Every pair/);const captured=group(p,[a,{...b,elevation:0}]),request={linkedTargets:captured,sourceCollection:'tokens',sourceActorKey:'characters:caster',maxTargets:9,targets:captured.targets.map(row=>({tokenId:row.tokenId,collection:'tokens'})),save:{ability:'wis'},attack:null,units:[],healing:[],temporaryHp:0};assert(validLinkedTargetCapture(request));assert.equal(validLinkedTargetCapture({...request,linkedTargets:{...captured,version:99}}),false);assert.throws(()=>group(p,[a,{...a,id:'alias'}]),/same creature/);assert.doesNotThrow(()=>group(p,[{...a,linkedCharacterId:'',linkedMonsterId:'same-template'},{...b,elevation:0,linkedMonsterId:'same-template'}]));
});
test('harm and natural endings retain explicit awareness only for the spell that actually requires it',()=>{
 assert.throws(()=>charmEndingDecision(humanoid,{cause:'companion-harm',note:'Companion harmed the target.'}),/awareness/);assert.equal(charmEndingDecision(humanoid,{cause:'companion-harm',note:'Companion harmed the target; the DM informed it that it was charmed.',awarenessRecorded:true}).awarenessRecorded,true);assert.equal(charmEndingDecision(beast,{cause:'caster-harm',note:'The caster harmed this beast.'}).awarenessRecorded,false);assert.throws(()=>charmEndingDecision(beast,{cause:'any-damage',note:'An unrelated creature dealt damage.'}),/actual charm ending/);
});
const charmRecord=()=>({id:'charm-effect',name:'Charm Person',type:'condition',definitionId:'charmed',sourceId:source.id,targetTokenId:recipient.id,spell:{sourceActorKey:'characters:caster',targetActorKey:'characters:recipient-actor',charm:{version:1,profile:humanoid}}});
test('the charmer social check benefit is scoped to its actual recipient, including character aliases',()=>{
 const record=charmRecord(),benefit=charmSocialBenefit({record,sourceToken:{...source,id:'caster-alias'},targetToken:{...recipient,id:'recipient-alias'}}),context=getAbilityCheckContext({ability:'cha',bonus:3,effects:[benefit],directedTarget:recipient});assert.equal(context.rollMode,'advantage');assert.equal(resolveAbilityCheck({context,dice:[2,18],dc:15}).total,21);assert.equal(getAbilityCheckContext({ability:'cha',bonus:3,effects:[benefit],directedTarget:{id:'unrelated',linkedCharacterId:'someone-else'}}).rollMode,'normal');assert.equal(getAbilityCheckContext({ability:'wis',bonus:3,effects:[benefit]}).rollMode,'normal');assert.throws(()=>charmSocialBenefit({record,sourceToken:{...source,linkedCharacterId:'wrong'},targetToken:recipient}),/original source/);
});
test('a monster template cannot borrow another physical charmer or recipient and unknown charm metadata needs review',()=>{
 const record=charmRecord();record.spell.sourceActorKey='monsters:template';const monster={...source,linkedCharacterId:'',linkedMonsterId:'template'};assert.doesNotThrow(()=>charmSocialBenefit({record,sourceToken:monster,targetToken:recipient}));assert.throws(()=>charmSocialBenefit({record,sourceToken:{...monster,id:'another-body'},targetToken:recipient}),/original source/);record.spell.charm.version=99;assert.throws(()=>charmSocialBenefit({record,sourceToken:monster,targetToken:recipient}),/original source/);
});

test('pairwise target previews reject opposite secondaries and preserve earlier linked versions',async()=>{
 const {linkedTargetSelection}=await import('../spells/spellLinkedTargets.js');const candidates=[['first',0],['left',-20],['right',20]].map(([id,x])=>({id,linkedActorKey:'characters:'+id,distanceFromCasterFeet:Math.abs(x),linkedPointFeet:{x,y:0,elevation:0}}));const args={primaryTokenId:'first',ids:['left','right'],candidates,maxTargets:3};assert.equal(linkedTargetSelection({...args,profile:charmLinkedTargets(humanoid)}).valid,false);assert.match(linkedTargetSelection({...args,profile:charmLinkedTargets(humanoid)}).reason,/every other/);const selected=linkedTargetSelection({...args,ids:['left'],profile:charmLinkedTargets(humanoid)});assert.equal(selected.valid,true);assert.equal(selected.options.find(row=>row.id==='right').secondaryEligible,false);assert.equal(selected.allPairsWithinRange,true);assert.equal(linkedTargetSelection({...args,profile:{version:1,primaryRangeFeet:30,secondaryRangeFeet:30}}).valid,true);
});
