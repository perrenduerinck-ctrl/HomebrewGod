import test from 'node:test';
import assert from 'node:assert/strict';
import {CANTRIP_GUIDED_MODES} from '../data/cantripGuidedModes.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior,validateSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {validSpellGuidedModes} from '../spells/spellGuidedModes.js';
import {createGuidedSpellCast,isGuidedSpellCast,decideGuidedSpellCast,activateGuidedSpellMode,guidedSpellCastEnding,assertGuidedSpellPayment} from '../spells/guidedSpellCasts.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {castInterruptionSignature} from '../combat/castInterruptions.js';
import {createSpellCastingSession} from '../battleMap/castingSession.js';

const make=(spellId,modeId,id='effect',extra={})=>createGuidedSpellCast({
 id,spell:getDefaultSpellById(spellId),source:{kind:'characters',id:'mage'},sourceToken:{id:'caster',linkedCharacterId:'mage'},
 requesterUid:'owner',resourceSelection:{kind:'cantrip',level:0},declaration:{intent:'Use the selected effect.',targets:'The marked object in the room.',modeId},
 context:{roomCode:'ROOM'},castingContext:{worldTime:100},createdAtMillis:1000,...extra
});
const decision=(outcome='ongoing',id='decision')=>({commandId:id,byUid:'dm',atMillis:2000,outcome,summary:'Checked the chosen mode and recorded the actual change.',reviewedRules:true});
const activate=(rows,index)=>{
 const next=decideGuidedSpellCast(rows[index],decision('ongoing','activate-'+index)).record;
 return activateGuidedSpellMode(rows,index,next,{commandId:'activate-'+index,byUid:'dm',atMillis:2000,worldTime:101});
};

for(const [spellId,profile]of Object.entries(CANTRIP_GUIDED_MODES))for(const mode of profile.modes){
 test(spellId+' / '+mode.id+' records the actual mode, duration, decision and cleanup without inventing map changes',()=>{
  assert(validSpellGuidedModes(profile));assert.deepEqual(validateSpellBehavior(getDefaultSpellById(spellId)),[]);
  const event=make(spellId,mode.id);assert(isGuidedSpellCast(event));assert.equal(event.guided.schemaVersion,4);
  assert.equal(event.guided.mode.mode.id,mode.id);assert.equal(event.guided.duration.seconds,mode.duration.seconds);
  assert.deepEqual(event.damage,[]);assert.deepEqual(event.conditions,[]);assert.equal(event.spellDuration,mode.duration.label);
  const lasting=mode.duration.kind!=='instantaneous';
  assert.throws(()=>decideGuidedSpellCast(event,decision(lasting?'resolved':'ongoing')),/instantaneous mode/);
  const next=decideGuidedSpellCast(event,decision(lasting?'ongoing':'resolved')).record;
  assert.equal(next.guided.status,lasting?'active':'completed');
  if(mode.duration.kind==='timed'){
   assert.equal(guidedSpellCastEnding(next,{}, {worldTime:100+mode.duration.seconds-1}),null);
   assert.equal(guidedSpellCastEnding(next,{}, {worldTime:100+mode.duration.seconds}).outcome,'expired');
  }else assert.equal(guidedSpellCastEnding(next,{}, {worldTime:100000}),null);
  assert.equal(event.guided.status,'awaiting-dm');
 });
}

test('named mode selection is required; stale or edited profiles cannot spend a resource',()=>{
 assert.throws(()=>make('shape-water',''),/specific spell effect/);
 assert.throws(()=>make('shape-water','unknown'),/specific spell effect/);
 assert.throws(()=>make('shape-water','freeze','missing',{declaration:{intent:'Freeze.',modeId:'freeze'}}),/actual object/);
 const event=make('shape-water','freeze'),spell=getDefaultSpellById('shape-water'),option={kind:'cantrip',level:0};
 assert.doesNotThrow(()=>assertGuidedSpellPayment(event,spell,option,{sourceKind:'characters',sourceActorId:'mage'}));
 const edited=structuredClone(event);edited.guided.mode.mode.instructions='Different effect';
 assert.notEqual(castInterruptionSignature(edited),castInterruptionSignature(event));
 assert.throws(()=>assertGuidedSpellPayment(edited,spell,option,{sourceKind:'characters',sourceActorId:'mage'}),/named spell effect changed/);
 const broken=structuredClone(event);broken.guided.duration.seconds=1;assert.equal(isGuidedSpellCast(broken),false);
 const custom={...spell,id:'custom',behavior:{version:1,presets:['manual'],params:{manualRules:[]}}};
 assert.equal(getSpellBehavior(custom).guidedModes,undefined);
});

test('lasting caps are checked at DM activation; instant modes do not occupy a lasting slot',()=>{
 let rows=[make('shape-water','freeze','one'),make('shape-water','shape','two'),make('shape-water','appearance','three')];
 rows=activate(rows,0);rows=activate(rows,1);const before=structuredClone(rows);
 assert.throws(()=>activate(rows,2),/already has 2 lasting effects/);assert.deepEqual(rows,before);
 rows[0]=decideGuidedSpellCast(rows[0],decision('end','end-first')).record;
 rows=activate(rows,2);assert.equal(rows[2].guided.status,'active');
 const instant=make('shape-water','move','move');
 const settled=decideGuidedSpellCast(instant,decision('resolved','resolve-move')).record;
 assert.equal(activateGuidedSpellMode([...rows,instant],3,settled).at(-1).guided.status,'completed');
});

test('a new illusion only replaces the old one after a recorded successful DM resolution',()=>{
 let rows=[make('minor-illusion','sound','old'),make('minor-illusion','image','new')];
 rows=activate(rows,0);assert.equal(rows[0].guided.status,'active');
 // Payment, an unresolved pending cast or a countered cast has not removed it.
 assert.equal(rows[1].guided.status,'awaiting-dm');
 const next=activate(rows,1);assert.equal(next[0].guided.status,'completed');assert.equal(next[1].guided.status,'active');
 assert.match(next[0].guided.decisions.at(-1).summary,/Replaced by/);assert.equal(rows[0].guided.status,'active');
});

test('Druidcraft does not invent a one-effect cap absent from its catalog rules',()=>{
 let rows=[make('druidcraft','weather','first'),make('druidcraft','weather','second')];
 rows=activate(rows,0);rows=activate(rows,1);
 assert.equal(rows.filter(row=>row.guided.status==='active').length,2);
 assert.equal(rows[0].guided.mode.maxActive,null);
});

test('expired effects release capacity with history; legacy saved declarations remain readable',()=>{
 let rows=[make('shape-water','freeze','one'),make('shape-water','shape','two'),make('shape-water','appearance','three')];
 rows=activate(rows,0);rows=activate(rows,1);
 const next=decideGuidedSpellCast(rows[2],decision()).record;
 const expired=activateGuidedSpellMode(rows,2,next,{commandId:'later',byUid:'dm',atMillis:4000000,worldTime:3700});
 assert.equal(expired[0].guided.status,'expired');assert.equal(expired[1].guided.status,'expired');
 const legacy=structuredClone(rows[0]);delete legacy.guided.mode;legacy.guided.schemaVersion=2;
 assert(isGuidedSpellCast(legacy));assert.equal(legacy.guided.duration.seconds,3600);
 assert.throws(()=>assertGuidedSpellPayment(legacy,getDefaultSpellById('shape-water'),{kind:'cantrip',level:0},{sourceKind:'characters',sourceActorId:'mage'}),/specific spell effect/);
});

test('canonical character payment retains mode and does not consume slots for a cantrip',()=>{
 const spell=getDefaultSpellById('shape-water'),actor={id:'mage',level:1,magic:{knownSpellIds:[spell.id]},combat:{currentHp:20,maxHp:20}};
 const slot=getCharacterSpellSlotOptions(actor,spell)[0];
 const request=make(spell.id,'freeze','paid',{resourceSelection:slot,castingStats:{ability:slot.spellcastingAbility||'',modifier:slot.spellcastingModifier??null,saveDc:slot.spellSaveDc??null,attackBonus:slot.spellAttackBonus??null}});
 const paid=applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:request});
 assert.equal(paid.combat.spellOutcomes[0].guided.mode.mode.id,'freeze');assert.equal(actor.combat.spellOutcomes,undefined);
 assert.deepEqual(paid.combat.spellSlots,actor.combat.spellSlots);
});

test('Word of Radiance starts with no chosen victims and only resolves the selected creatures',()=>{
 const session=createSpellCastingSession({onConfirm:async()=>true});
 session.begin({spell:getDefaultSpellById('word-of-radiance'),casterToken:{id:'caster'},slotOptions:[{kind:'cantrip',level:0,remaining:1}]});
 session.updateTarget({locked:true,affectedTokens:[{id:'ally'},{id:'foe'}],availableTokens:[{id:'ally'},{id:'foe'}]});
 assert.deepEqual(session.preview().targetSelection.ids,[]);assert.equal(session.preview().targetSelection.valid,false);
 session.setCreatureTargets(['foe']);assert.deepEqual(session.preview().affectedTokens.map(row=>row.id||row.tokenId),['foe']);
});
