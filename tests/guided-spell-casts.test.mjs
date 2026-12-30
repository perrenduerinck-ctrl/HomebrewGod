import test from 'node:test';import assert from 'node:assert/strict';import {DEFAULT_SPELLS,getDefaultSpellById as spell} from '../data/defaultSpells.js';import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';import {createGuidedSpellRecord as capture,isGuidedSpellRecord as valid,decideGuidedSpellRecord as decide} from '../spells/guidedSpellCasts.js';
const args=(id='mage-hand')=>({id:'story-cast',spell:spell(id),source:{kind:'characters',id:'wizard'},requesterUid:'player',resourceSelection:{kind:spell(id).level?'normal':'cantrip',level:spell(id).level,castingSourceId:'wizard-main'},declaration:{...(getSpellBehavior(spell(id)).guidedModes?{modeId:getSpellBehavior(spell(id)).guidedModes.modes[0].id}:{}),...(getSpellBehavior(spell(id)).socialInfluence?{nonhostileConfirmed:true}:{}),intent:'Create the effect described at the table.',targets:'The doorway',point:{x:50,y:20}},context:{roomCode:'LOCAL'},...(getSpellBehavior(spell(id)).socialInfluence?{sourceToken:{id:'caster',linkedCharacterId:'wizard'},targets:[{id:'recipient',name:'Recipient',linkedCharacterId:'recipient'}]}:{})});
test('manual spells preserve an actual class resource and zero token targets without inventing HP results',()=>{const a=args(),r=capture(a);assert(valid(r));assert.equal(r.targets.length,0);assert.equal(r.context.sourceTokenId,'');assert.equal(r.resourceSelection.castingSourceId,'wizard-main');assert.equal(r.declaration.point.elevation,null);assert.equal(r.damage,undefined);assert.equal(r.conditions,undefined);assert.equal(r.spell.family,'environment');assert.equal(r.duration.seconds,60);assert.equal(a.resourceSelection.sourceId,undefined);});
test('all explicit catalog manual recipes can produce declarations while automatic recipes and broken automatic recipes cannot',()=>{const manual=DEFAULT_SPELLS.filter(s=>!getSpellBehavior(s).supported);assert.equal(manual.length,269);assert(!manual.some(spell=>spell.id==='faerie-fire'),'new outline casts use original cube/save and environmental decisions; old paid guided captures keep their own snapshot');assert(!manual.some(spell=>spell.id==='feather-fall'),'the falling reaction has an explicit protected descent and landing path; older paid guided captures retain their original flow');assert(!manual.some(spell=>spell.id==='expeditious-retreat'),'the bonus-Dash recipe has an explicit initial and later use path');assert(!manual.some(spell=>spell.id==='jump'),'the movement recipe has an explicit execution path');assert(!manual.some(spell=>spell.id==='armor-of-agathys'),'the versioned retaliation recipe has an explicit execution path');for(const s of manual)assert(valid(capture(args(s.id))),s.id);assert.throws(()=>capture(args('fireball')),/explicit valid manual/);const a=args();a.spell={...spell('fireball'),damage:[],damageDice:'invalid'};assert.throws(()=>capture(a),/explicit valid manual/);});
test('private sources/targets and a mismatched linked caster are rejected without copying unrelated actor data',()=>{for(const patch of [{sourceToken:{id:'secret',visibility:'dm'}},{targets:[{id:'hidden',collection:'dmTokens'}]},{sourceToken:{id:'other',linkedCharacterId:'other'}}])assert.throws(()=>capture({...args(),...patch}));const r=capture({...args(),sourceToken:{id:'token',linkedCharacterId:'wizard',privateNotes:'Do not copy'},actor:{privateNotes:'Do not copy'}});assert.equal(JSON.stringify(r).includes('privateNotes'),false);assert.equal(r.context.sourceTokenId,'token');});
test('DM decisions are explicit, replay safely, retain the actual selected resource and never return automatic effects',()=>{const r=capture(args('major-image')),command={commandId:'dm-1',byUid:'dm',outcome:'ongoing',summary:'The illusion appears as declared.',reviewedRules:true,atMillis:1};assert.throws(()=>decide(r,{...command,reviewedRules:false}),/review/);const a=decide(r,command);assert.equal(a.record.status,'active');assert.deepEqual(a.record.resourceSelection,r.resourceSelection);assert.equal(a.record.decisions.length,1);assert.equal(r.decisions.length,0);assert.equal(decide(a.record,command).alreadyRecorded,true);assert.throws(()=>decide(a.record,{...command,summary:'Another outcome'}),/another command/);const ended=decide(a.record,{commandId:'end',byUid:'dm',outcome:'end',summary:'Concentration ended.',atMillis:2}).record;assert.equal(ended.status,'completed');assert.equal(ended.decisions.length,2);assert.equal(ended.hp,undefined);assert.equal(ended.effects,undefined);});
test('cancellation retains selection, requires a reason and refuses silently rewriting a settled story',()=>{const r=capture(args('wish')),c={commandId:'cancel',byUid:'dm',outcome:'cancelled',summary:'The casting was interrupted.',atMillis:1};assert.throws(()=>decide(r,{...c,summary:''}),/shared summary/);const result=decide(r,c).record;assert.equal(result.status,'cancelled');assert.deepEqual(result.resourceSelection,r.resourceSelection);assert.throws(()=>decide(result,{...c,commandId:'second'}),/correction/);});

test('non-slot cantrip resources retain level zero and unknown fields are rejected',()=>{const a=args();a.resourceSelection={kind:'atWill',level:0};const r=capture(a);assert.equal(r.resourceSelection.level,0);for(const mutate of [x=>x.privateNotes='no',x=>x.source.privateNotes='no',x=>x.spell.privateNotes='no',x=>x.context.ownerTokenData={},x=>x.declaration.hp=20]){const bad=structuredClone(r);mutate(bad);assert.equal(valid(bad),false);}});

test('a stored cast cannot claim resolution without a decision or reuse one history command twice',()=>{const r=capture(args('message')),bad=structuredClone(r);bad.status='completed';assert.equal(valid(bad),false);const settled=decide(r,{commandId:'one',byUid:'dm',outcome:'resolved',summary:'Resolved at the table.',reviewedRules:true,atMillis:2}).record;settled.decisions.push(structuredClone(settled.decisions[0]));assert.equal(valid(settled),false);assert.throws(()=>capture({...args(),source:{kind:'monsters',id:'private-caster',visibility:'dm'}}),/Private/);});

test('a guided cast snapshots the selected Bard or Cleric statistics and rejects another source statistics',async()=>{const {getCharacterSpellSlotOptions}=await import('../combat/characterCombatCommands.js'),actor={level:20,abilities:{scores:{cha:18,wis:10}},combat:{proficiencyBonus:6},magic:{spellSourceModelVersion:3,slots:{1:4},spellSources:[{sourceId:'bard',sourceType:'class',classId:'bard',sourceName:'Bard',spellcastingAbility:'cha',selectedSpellIds:['detect-magic'],spellStates:{'detect-magic':{known:true}}},{sourceId:'cleric',sourceType:'class',classId:'cleric',sourceName:'Cleric',spellcastingAbility:'wis',selectedSpellIds:['detect-magic'],spellStates:{'detect-magic':{prepared:true}}}]}};const options=getCharacterSpellSlotOptions(actor,spell('detect-magic')).filter(option=>option.kind==='normal');assert.equal(options.length,2);const rows=options.map(option=>capture({...args('detect-magic'),resourceSelection:option,castingStats:{sourceId:option.castingSourceId,ability:option.spellcastingAbility,modifier:option.spellcastingModifier,saveDc:option.spellSaveDc,attackBonus:option.spellAttackBonus}}));assert.deepEqual(rows.map(row=>row.castingStats.modifier),[4,0]);assert.deepEqual(rows.map(row=>row.castingStats.saveDc),[18,14]);actor.abilities.scores.cha=1;assert.equal(rows[0].castingStats.modifier,4);assert.throws(()=>capture({...args('detect-magic'),castingStats:{sourceId:'another-class'}}),/actual resource selection/);});


test('guided cast events fit the shared cast envelope with zero targets and cannot acquire automatic effect fields',async()=>{const {createGuidedSpellCast:create,isGuidedSpellCast:validEvent,decideGuidedSpellCast:resolve}=await import('../spells/guidedSpellCasts.js'),input=args('message'),event=create({...input,castingContext:{worldTime:12,concentrationByActor:{secret:'Never copy this'},initiative:{combatActive:true,currentCombatantId:'token',turnCounter:2,initiativeOrder:[{tokenId:'token',name:'Never copy this'}]}}});assert(validEvent(event));assert.equal(event.targets.length,0);assert.equal(event.status,'pending');assert.equal(event.sourceActorKey,'characters:wizard');assert.equal(JSON.stringify(event).includes('Never copy this'),false);for(const patch of [{damage:[{total:10,formula:'1d6'}]},{attack:{type:'ranged'}},{conditions:[{id:'poisoned'}]},{spellId:'another'},{slotLevel:9}])assert.equal(validEvent({...event,...patch}),false);const settled=resolve(event,{commandId:'one',byUid:'dm',outcome:'resolved',summary:'The declared effect was resolved at the table.',reviewedRules:true,atMillis:100});assert.equal(settled.record.status,'applied');assert.equal(settled.record.resolvedAtMillis,100);assert.equal(settled.record.guided.status,'completed');assert.equal(event.status,'pending');});

import {readFile} from 'node:fs/promises';
import {createGuidedSpellCast,isGuidedSpellCast,decideGuidedSpellCast,stopGuidedSpellCast,guidedSpellCastEnding} from '../spells/guidedSpellCasts.js';
import {queueSpellOutcome,isSpellOutcomeRequest,getSpellTargetAmounts} from '../spells/spellOutcomes.js';
import {captureSpellTurnAnchor} from '../combat/spellTurnClock.js';
import {castInterruptionSignature,createCastInterruption,validCastInterruption,resolveCastFrame,assertCastInterruptionReleased} from '../combat/castInterruptions.js';
import {writeCastInterruption} from '../combat/castInterruptionPersistence.js';
const event=()=>createGuidedSpellCast({...args('major-image'),createdAtMillis:100,sourceToken:{id:'caster',linkedCharacterId:'wizard'},castingContext:{worldTime:10}});

test('old saved automatic interruptions keep their exact fingerprint and resume without migration',async()=>{
 const fixture=JSON.parse(await readFile(new URL('./fixtures/legacy-cast-interruption-signature.json',import.meta.url),'utf8'));
 assert.equal(castInterruptionSignature(fixture.input.request),fixture.signature);
 const stack=createCastInterruption(fixture.input);assert(validCastInterruption(stack));
 const released=resolveCastFrame(stack,{frameId:stack.id}).stack;assert.equal(released.status,'released');
 assert.doesNotThrow(()=>assertCastInterruptionReleased([released],fixture.input.sourceKind,fixture.input.sourceActorId,fixture.input.request));
});

test('a zero-target guided cast has an interruption bound to its actual actor, declaration and selected class statistics',()=>{
 const request=event(),input={id:'stack',sourceKind:'characters',sourceActorId:'wizard',request,sourceToken:{id:'caster',linkedCharacterId:'wizard'}};
 const stack=createCastInterruption(input);assert(validCastInterruption(stack));assert.equal(stack.frames[0].actorKey,'characters:wizard');
 const released=resolveCastFrame(stack,{frameId:stack.id}).stack;
 assert.doesNotThrow(()=>assertCastInterruptionReleased([released],'characters','wizard',request));
 for(const mutate of [r=>r.guided.declaration.intent='A changed effect',r=>r.guided.castingStats.modifier=9,r=>r.guided.resourceSelection.sourceId='another-resource']){const changed=structuredClone(request);mutate(changed);assert(isGuidedSpellCast(changed));assert.notEqual(castInterruptionSignature(changed),stack.signature);assert.throws(()=>assertCastInterruptionReleased([released],'characters','wizard',changed));}
 const wrong=structuredClone(request);wrong.guided.source.id='other';wrong.sourceActorKey='characters:other';assert(isGuidedSpellCast(wrong));assert.throws(()=>createCastInterruption({...input,request:wrong}),/source changed/);
 assert.throws(()=>createCastInterruption({...input,request:{...request,kind:undefined}}),/pending/);
});

test('the typed outcome queue retains active story casts through later casts and refuses automatic result handling',()=>{
 const request=event(),active=decideGuidedSpellCast(request,{commandId:'start',byUid:'dm',outcome:'ongoing',summary:'The declared image remains.',reviewedRules:true,atMillis:200}).record;
 let actor={combat:{spellOutcomes:[active]}};
 for(let i=0;i<12;i++){const r=event();r.id=r.guided.id='later-'+i;actor=queueSpellOutcome(actor,r);actor.combat.spellOutcomes.find(row=>row.id===r.id).status='applied';actor.combat.spellOutcomes.find(row=>row.id===r.id).guided=decide(r.guided,{commandId:'done-'+i,byUid:'dm',outcome:'resolved',summary:'Resolved.',reviewedRules:true,atMillis:300}).record;}
 assert(actor.combat.spellOutcomes.some(row=>row.id===active.id&&row.guided.status==='active'));
 assert(isSpellOutcomeRequest(request));assert.throws(()=>getSpellTargetAmounts(request,'anything'),/DM decision/);
 assert.equal(isSpellOutcomeRequest({...request,guided:{}}),false);assert.throws(()=>queueSpellOutcome({}, {...request,guided:{}}),/Invalid/);
});

test('guided snapshots accept durable public turn anchors and reject injected or invalid nested context',()=>{
 const anchored=captureSpellTurnAnchor(event(),{worldTime:30,initiativeState:{combatActive:true,currentCombatantId:'caster',turnCounter:5,initiativeOrder:[{tokenId:'caster'}]},spellTurns:{schemaVersion:1,combatSerial:2,revision:3,activeKey:'characters:wizard',tokens:{'characters:wizard':{starts:2,ends:1}}}},'characters:wizard');
 assert(isGuidedSpellCast(anchored));assert.equal(anchored.castingContext.spellTurns.tokens['characters:wizard'].starts,2);
 for(const mutate of [r=>r.castingContext.initiative.privateNotes='no',r=>r.castingContext.initiative.turnCounter=-1,r=>r.castingContext.initiative.initiativeOrder.push({tokenId:'other',name:'secret'}),r=>r.castingContext.spellTurns.tokens['characters:wizard'].starts=Infinity,r=>r.castingContext.spellTurns.tokens['characters:wizard'].privateNotes='no']){const bad=structuredClone(anchored);mutate(bad);assert.equal(isGuidedSpellCast(bad),false);}
});

test('countering or cancelling through the interruption writer retains valid guided history and clears only its own concentration',()=>{
 for(const outcome of ['countered','dismissed']){
  const request=event(),stack=createCastInterruption({id:'stack',sourceKind:'characters',sourceActorId:'wizard',request,sourceToken:{id:'caster',linkedCharacterId:'wizard'}});stack.status=outcome;
  const state={concentration:{spellId:request.spellId,startedAtMillis:123},spellOutcomes:[request]};request.concentrationStartedAtMillis=123;
  const writes=[],tx={update:(ref,value)=>writes.push({ref,value})};
  writeCastInterruption(tx,{sourceKind:'characters',userUid:'dm',serverTimestamp:()=>0,roomCode:'ROOM'}, {rows:[],request,actorState:state,sourceRef:'source',sourceSnap:{data:()=>({revision:1})},roomRef:'room'},stack);
  assert(isGuidedSpellCast(request));assert.equal(request.status,'dismissed');assert.equal(request.guided.status,outcome==='countered'?'countered':'cancelled');assert.equal(request.guided.decisions[0].byUid,'dm');assert.equal(state.concentration,null);assert.equal(writes.length,2);
 }
});

test('timed and concentration endings remain recorded, idempotent and separate from automatic effects',()=>{
 const request=event();request.concentrationStartedAtMillis=123;
 const state={concentration:{spellId:request.spellId,startedAtMillis:123}};
 assert.equal(guidedSpellCastEnding(request,state,{worldTime:609}),null);
 assert.equal(guidedSpellCastEnding(request,state,{worldTime:610}).outcome,'expired');
 assert.equal(guidedSpellCastEnding(request,{concentration:{spellId:'other',startedAtMillis:123}},{worldTime:10}).outcome,'concentration-ended');
 assert.equal(guidedSpellCastEnding({...request,castingContext:{...request.castingContext,worldTime:null}},state,{worldTime:9999}),null);
 const decision={commandId:'expiry',byUid:'dm',outcome:'expired',summary:'The recorded duration expired.',atMillis:999};
 const stopped=stopGuidedSpellCast(request,decision);assert(isGuidedSpellCast(stopped.record));assert.equal(stopped.record.guided.status,'expired');assert.equal(stopped.record.status,'dismissed');assert.equal(guidedSpellCastEnding(stopped.record,{},{}),null);assert.equal(stopGuidedSpellCast(stopped.record,decision).alreadyRecorded,true);
 assert.throws(()=>stopGuidedSpellCast(stopped.record,{...decision,commandId:'other'}),/already ended/);
 assert.throws(()=>decide(request.guided,{...decision}),/shared summary/);
 const invalid=structuredClone(stopped.record);invalid.guided.decisions.unshift({commandId:'prior',byUid:'dm',outcome:'resolved',summary:'Already done.',atMillis:1});assert.equal(isGuidedSpellCast(invalid),false);
});

import {applyConfirmedSpellCast,getCharacterSpellSlotOptions} from '../combat/characterCombatCommands.js';
import {applyConfirmedMonsterSpellCast,resolveMonsterSpellcastingStats} from '../combat/monsterSpellcasting.js';
const wizard=()=>({id:'wizard',level:10,abilities:{scores:{int:18}},combat:{proficiencyBonus:4},magic:{spellSourceModelVersion:3,slots:{3:3},spellSources:[{sourceId:'wizard-main',sourceType:'class',classId:'wizard',sourceName:'Wizard',spellcastingAbility:'int',selectedSpellIds:['major-image'],spellStates:{'major-image':{prepared:true}}}]}});
function paymentCast(actor=wizard()){
 const definition=spell('major-image'),option=getCharacterSpellSlotOptions(actor,definition).find(row=>row.kind==='normal');
 const request=createGuidedSpellCast({...args('major-image'),resourceSelection:option,castingStats:{ability:option.spellcastingAbility,modifier:option.spellcastingModifier,saveDc:option.spellSaveDc,attackBonus:option.spellAttackBonus}});
 return {definition,option,request};
}
test('canonical character payment queues one class-bound declaration and rejects stale definitions, statistics and another resource',()=>{
 const actor=wizard(),{definition,option,request}=paymentCast(actor),original=structuredClone(actor);
 const paid=applyConfirmedSpellCast(actor,definition,{...option,outcomeRequest:request});assert.deepEqual(actor,original);assert.equal(paid.magic.slotUsage.normal[3],1);assert.equal(paid.combat.spellOutcomes.length,1);assert.equal(paid.combat.spellOutcomes[0].concentrationStartedAtMillis,paid.combat.concentration.startedAtMillis);assert(isGuidedSpellCast(paid.combat.spellOutcomes[0]));
 for(const patch of [r=>r.guided.resourceSelection.sourceId='another',r=>r.guided.castingStats.modifier=8,r=>r.guided.spell.rules='Changed rules.',r=>{r.guided.source.id='other';r.sourceActorKey='characters:other';}]){const bad=structuredClone(request);patch(bad);assert.throws(()=>applyConfirmedSpellCast(actor,definition,{...option,outcomeRequest:bad}));assert.deepEqual(actor,original);}
 const changed=structuredClone(actor);changed.abilities.scores.int=8;assert.throws(()=>applyConfirmedSpellCast(changed,definition,{...option,outcomeRequest:request}),/statistics changed/);
 assert.throws(()=>captureSpellTurnAnchor(request,{spellTurns:{schemaVersion:1}},'characters:another'),/casting creature/);
});

test('canonical monster payment retains the precise spell reference and actual monster statistics',()=>{
 const definition=spell('major-image'),actor={id:'mage',abilities:{int:18},spellcasting:{enabled:true,ability:'int',saveDc:16,attackBonus:8,slotPools:{3:{maximum:2,used:0}},spells:[{id:'image-reference',source:'library',sourceId:definition.id,name:definition.name,level:3,usage:'slot'}]}},reference={id:'image-reference',sourceId:definition.id},option={kind:'slot',level:3,sourceId:reference.id},stats=resolveMonsterSpellcastingStats(actor);
 const request=createGuidedSpellCast({...args('major-image'),source:{kind:'monsters',id:'mage'},resourceSelection:option,castingStats:{ability:'int',modifier:stats.spellcastingModifier,saveDc:stats.spellSaveDc,attackBonus:stats.spellAttackBonus}});
 const paid=applyConfirmedMonsterSpellCast(actor,reference,definition,{...option,outcomeRequest:request});assert.equal(paid.spellcasting.slotPools[3].used,1);assert.equal(actor.spellcasting.slotPools[3].used,0);assert(isGuidedSpellCast(paid.spellcasting.spellOutcomes[0]));
 const bad=structuredClone(request);bad.guided.resourceSelection.sourceId='other-reference';assert.throws(()=>applyConfirmedMonsterSpellCast(actor,reference,definition,{...option,outcomeRequest:bad}),/resource selection/);
});

test('a full guided queue refuses another cast without evicting active declarations or pending results',()=>{
 const active=decideGuidedSpellCast(event(),{commandId:'start',byUid:'dm',outcome:'ongoing',summary:'Active.',reviewedRules:true}).record;
 const actor={combat:{spellOutcomes:[]}};
 for(let i=0;i<20;i++){const row=structuredClone(active);row.id=row.guided.id='lasting-'+i;row.guided.spell.rules='x'.repeat(30000);actor.combat.spellOutcomes.push(row);}
 const before=structuredClone(actor.combat.spellOutcomes);assert.throws(()=>queueSpellOutcome(actor,event()),/Existing casts were retained/);assert.deepEqual(actor.combat.spellOutcomes,before);
});


test('editing an older monster preserves unknown statistics instead of changing them from blank strings to zero',()=>{
 const unknown=resolveMonsterSpellcastingStats({spellcasting:{ability:'int',saveDc:'',attackBonus:''}});
 assert.deepEqual(unknown,{spellcastingModifier:null,spellSaveDc:null,spellAttackBonus:null});
 const actual=resolveMonsterSpellcastingStats({abilities:{int:8},spellcasting:{ability:'int',saveDc:'12',attackBonus:0}});
 assert.deepEqual(actual,{spellcastingModifier:-1,spellSaveDc:12,spellAttackBonus:0});
});


test('shared guided declarations reject private source actors, private collections and mixed private targets',async()=>{
 const {isPublicGuidedSpellContext}=await import('../spells/guidedSpellCasts.js');assert.equal(isPublicGuidedSpellContext({source:{id:'actor'},sourceToken:{id:'caster'},targets:[{id:'public'}]}),true);
 for(const input of [{source:{visibility:'dm'}},{sourceToken:{collection:'dmTokens'}},{sourceToken:{visibility:'dm'}},{targets:[{id:'public'},{id:'private',visibility:'dm'}]},{targets:[{id:'private',collection:'dmTokens'}]}])assert.equal(isPublicGuidedSpellContext(input),false);
});


test('an already-paid legacy Harm declaration keeps its manual decision and selected resource',()=>{
 const input=args('harm');input.spell={...structuredClone(input.spell),behavior:{version:1,presets:['manual'],params:{}}};const paid=capture(input);assert(valid(paid));assert.equal(getSpellBehavior(spell('harm')).supported,true);assert.throws(()=>capture(args('harm')),/explicit valid manual/);
 const settled=decide(paid,{commandId:'legacy-harm',byUid:'dm',outcome:'resolved',summary:'The previously declared Harm outcome was resolved at the table.',reviewedRules:true,atMillis:100});assert.equal(settled.record.resourceSelection.level,6);assert.equal(settled.record.resourceSelection.castingSourceId,'wizard-main');assert.equal(settled.record.damage,undefined);assert.equal(settled.record.decisions.length,1);
});

test('an older paid guided Faerie Fire capture retains its recorded effect and cleanup after the catalog upgrade',()=>{const a=args('faerie-fire');a.spell={...a.spell,behavior:{version:1,family:'buff-defense',presets:['manual'],params:{}}};const original=capture(a),paid=structuredClone(original);assert(valid(original));assert.equal(original.spell.id,'faerie-fire');const active=decide(original,{commandId:'old-outline',byUid:'dm',outcome:'ongoing',summary:'The original failed-save creature and chest carry blue outlines and ten-foot dim light; prior torch lighting stays.',reviewedRules:true,atMillis:1000}).record;assert.equal(active.status,'active');assert.deepEqual(original,paid);const ended=decide(active,{commandId:'old-outline-cleanup',byUid:'dm',outcome:'end',summary:'The original concentration ended. Removed only the recorded blue outlines and restored prior lighting.',reviewedRules:true,atMillis:2000}).record;assert.equal(ended.status,'completed');assert.equal(ended.decisions.length,2);assert.deepEqual(ended.resourceSelection,paid.resourceSelection);assert.equal(ended.duration.seconds,60);assert.equal(ended.duration.concentration,true);assert(valid(ended));});
