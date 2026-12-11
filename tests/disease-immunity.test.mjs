import test from 'node:test';
import assert from 'node:assert/strict';
import {getDiseaseImmunityContext as context} from '../effects/diseaseImmunity.js';
import {DEFAULT_CLASSES,validateDefaultClassCollection} from '../data/defaultClasses.js';

const feature=(classId,featureId)=>Object.values(DEFAULT_CLASSES[classId].featuresByLevel).flat().find(row=>row.id===featureId);
const fixture=(classId='paladin',classLevel=3,featureId='divine-health')=>{
  const row={...feature(classId,featureId).effects.find(row=>row.type==='diseaseImmunity'),classEntryId:'first',classId,classLevel,featureId};
  return {actorKey:'characters:hero',token:{id:'body',linkedCharacterId:'hero'},actor:{id:'hero',classProgression:{classes:[{entryId:'first',classId,level:classLevel}]},classMechanics:{passiveEffects:[row]}}};
};

test('legacy class features declare disease immunity at their own class levels',()=>{
  for(const [classId,level,featureId] of [['paladin',3,'divine-health'],['monk',10,'purity-of-body']]){
    const value=fixture(classId,level,featureId),before=structuredClone(value);
    assert.equal(context(value).status,'immune');assert.deepEqual(value,before);
    assert.equal(context(value).sources[0].featureId,featureId);
    value.actor.classProgression.classes[0].level--;value.actor.classMechanics.passiveEffects[0].classLevel--;
    assert.equal(context(value).status,'review');
  }
  assert.match(feature('paladin','divine-health').summary,/immune to disease/i);
  assert.match(feature('monk','purity-of-body').summary,/poison/i);
});

test('catalog validation rejects unsupported disease-immunity declarations',()=>{
  for(const patch of [{version:2},{minimumClassLevel:0},{minimumClassLevel:21},{minimumClassLevel:3.5}]){
    const classes=structuredClone(DEFAULT_CLASSES);
    const rule=Object.values(classes.paladin.featuresByLevel).flat().find(row=>row.id==='divine-health').effects[0];
    Object.assign(rule,patch);const result=validateDefaultClassCollection(classes);
    assert.equal(result.valid,false);assert.ok(result.errors.some(error=>error.includes('disease-immunity version and class level')));
  }
});

test('total level, class display names and poison/necrotic immunity never invent disease immunity',()=>{
  for(const actor of [{level:20,className:'Paladin',combat:{damageImmunities:['poison','necrotic']}},{classProgression:{classes:[{classId:'paladin',level:19}]}},{classMechanics:{passiveEffects:[{type:'damageImmunity',damageType:'poison'}]}}])assert.equal(context({actor,actorKey:'characters:hero'}).status,'review');
});

test('removed, changed, duplicated and stale class provenance needs review',()=>{
  for(const change of [v=>v.actor.classProgression.classes=[],v=>v.actor.classProgression.classes.push({...v.actor.classProgression.classes[0]}),v=>v.actor.classProgression.classes[0].entryId='other',v=>v.actor.classProgression.classes[0].classId='fighter',v=>v.actor.classProgression.classes[0].level=2,v=>delete v.actor.classMechanics.passiveEffects[0].version,v=>v.actor.classMechanics.passiveEffects[0].version=2,v=>v.actor.classMechanics.passiveEffects[0].minimumClassLevel=21,v=>v.actor.classMechanics.passiveEffects='old']){
    const value=fixture();change(value);assert.equal(context(value).status,'review',change.toString());
  }
});

test('current physical body declarations are explicit and versioned',()=>{
  for(const immune of [true,false]){
    assert.equal(context({actorKey:'monsters:ogre',actor:{combat:{diseaseImmunity:{version:1,immune}}},token:{id:'ogre-body',linkedMonsterId:'ogre'}}).immune,immune);
    assert.equal(context({token:{id:'unlinked',diseaseImmunity:{version:1,immune}}}).immune,immune);
  }
  for(const fact of [true,false,{immune:true},{version:2,immune:false},{version:1,immune:'false'},{version:1,immune:false,extra:true}])assert.equal(context({token:{id:'unlinked',diseaseImmunity:fact}}).status,'review');
});

test('a verified class immunity wins over a stale negative declaration',()=>{
  const value=fixture();value.actor.combat={diseaseImmunity:{version:1,immune:false}};
  assert.equal(context(value).immune,true);
  value.actor.classProgression.classes=[];assert.equal(context(value).status,'review');
});

test('a monster library fact cannot be borrowed by another token or a transformed body',()=>{
  for(const patch of [{token:{id:'body',linkedCharacterId:'other'}},{actorKey:'monsters:hero'},{actor:{id:'other'}},{token:{id:'body',linkedCharacterId:'hero',spellForm:{id:'wolf'}}},{token:{id:'body',linkedCharacterId:'hero',visibility:'dm'}},{token:{id:'body',linkedCharacterId:'hero',linkedMonsterId:'ogre'}},{token:{linkedCharacterId:'hero'}}])assert.equal(context({...fixture(),...patch}).status,'review');
  assert.equal(context({token:{id:'body',linkedCharacterId:'hero',diseaseImmunity:{version:1,immune:true}}}).status,'review');
  assert.equal(context().status,'review');
});
