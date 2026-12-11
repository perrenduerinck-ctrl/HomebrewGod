import {spellEffectCacheVersion} from './fixtures/spell-effect-release-cache.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {grantSpellMaximumHp} from '../spells/spellMaximumHp.js';
import {readCharacterMaximumHp,rebaseCharacterMaximumHp} from '../spells/spellMaximumHpCharacter.js';
import {createAbilitiesStep} from '../characterCreator/steps/abilitiesStep.js';
import {createCharacterPersistence} from '../characterCreator/persistence.base.js';
import {readFile} from 'node:fs/promises';

const effect=(patch={})=>({id:'aid-effect',castId:'aid-cast',spellId:'aid',sourceActorKey:'monsters:priest',kind:'increase',amount:10,startsAtWorldTime:100,expiresAtWorldTime:200,removalTags:['spell-ending'],...patch});
const hero=()=>({id:'hero',abilities:{scores:{str:10,dex:10,con:10,int:10,wis:10,cha:10}},combat:{currentHp:40,maxHp:100,temporaryHp:7,conditions:['poisoned']},maxHp:100,currentHp:40,unknown:{keep:true}});
const grant=(actor,row=effect())=>grantSpellMaximumHp(actor.combat,row,{worldTime:100,ownerKey:'characters:hero'});

test('cached creator modules and legacy aliases resolve to the complete maximum-HP foundation',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const imports=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
 for(const path of ['./characterCreator/index.js','./characterCreator/persistence.base.js','./characterCreator/steps/abilitiesStep.js','./spells/spellMaximumHp.js','./spells/spellMaximumHpCharacter.js','./app.js','./tokens/index.js','./characterSheet/gameplayState.js','./spells/periodicHealingPersistence.js','./spells/spellEntities.js','./spells/spellOutcomePanel.js','./spells/spellOutcomePersistence.js','./spells/spellTargetHealing.js']){
  const aliases=Object.entries(imports).filter(([key])=>key===path||key.startsWith(path+'?'));
  assert.ok(aliases.length,path);for(const [key,value] of aliases)assert.equal(value,path+'?v='+spellEffectCacheVersion(path,'maximum-hp-core-20261209'),key);
 }
 const pkg=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
 assert.ok(pkg.scripts['test:unit'].includes('tests/spell-maximum-hp.test.mjs'));assert.ok(pkg.scripts['test:unit'].includes('tests/spell-maximum-hp-character.test.mjs'));assert.ok(pkg.scripts['test:unit'].includes('tests/spell-maximum-hp-gameplay.test.mjs'));assert.ok(pkg.scripts['test:browser'].includes('tests/spell-maximum-hp-character.spec.mjs'));
});

function abilities(actor){
 const messages=[];
 const step=createAbilitiesStep({getCreatorState:()=>({draft:actor}),getSelectedClassTemplate:()=>({id:'fighter'}),calculateCharacterHp:()=>({maximumHp:120}),normalizeHpCalculation:value=>value,calculateAbilityModifier:()=>0,getSection13AbilityScore:()=>10,getAbilityScore:()=>10,applyCompatibilityAliases:()=>{},markDraftChanged:()=>{},renderCreatorView:()=>{},setStatus:message=>messages.push(message),cleanString:value=>String(value??'').trim(),safeNumber:(value,fallback)=>Number.isFinite(Number(value))?Number(value):fallback,ABILITY_DEFINITIONS:['str','dex','con','int','wis','cha'].map(id=>({id}))});
 return {step,messages};
}

test('the actual suggested-HP action preserves spell adjustments, wounds and the original expiry',()=>{
 const actor=hero();grant(actor);const {step}=abilities(actor),row=structuredClone(actor.combat.spellMaximumHp.entries[0]);
 assert.equal(step.compatibility.applySection13SuggestedHp(),120);assert.equal(actor.combat.maxHp,130);assert.equal(actor.combat.currentHp,40);assert.deepEqual(actor.combat.spellMaximumHp.entries[0],row);
});

test('the actual abilities action and completion guidance expose a conflicting maximum-HP ledger',()=>{
 const actor=hero();grant(actor);actor.combat.maxHp=140;actor.builder={validation:{abilitiesTouched:true}};actor.abilities={scores:Object.fromEntries(['str','dex','con','int','wis','cha'].map(id=>[id,10]))};
 const {step,messages}=abilities(actor),before=structuredClone(actor);
 step.handleStepClick({action:'calculate-character-hp'});
 assert.match(messages.at(-1),/HP maximum needs review/);assert.equal(step.isStepComplete(),false);assert.ok(step.getStepWarnings().some(message=>message.includes('HP maximum needs review')));assert.deepEqual(actor,before);
});

test('the actual creator save recalculation retains the baseline and active maximum-HP adjustment',()=>{
 const actor={...hero(),classProgression:{totalLevel:10,classes:[]},equipment:{items:[],currency:{},currencySources:{}},magic:{}};grant(actor);
 const persistence=createCharacterPersistence({registerCharacterCreatorAction:()=>{},recalculateAbilityTotals:()=>{},repairContainerState:value=>value,normalizeCurrencyMap:value=>value,normalizeCurrencySourceMap:value=>value,backfillBackgroundCurrencySources:()=>{},getGenericProficiencyBonus:()=>4,calculateArmorClassOptions:()=>({selected:{total:10}}),calculateCharacterHp:()=>({maximumHp:120}),normalizeHpCalculation:value=>value,calculateCharacterHitDice:()=>[],calculateCharacterInitiative:()=>({total:0}),getSpellcastingSummary:()=>({multiclass:{},classes:[]}),isCharacterNonSpellcaster:()=>true,applyCompatibilityAliases:()=>{},cloneData:structuredClone,cleanString:value=>String(value??'').trim(),safeNumber:(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback});
 persistence.syncSection18DerivedValues(actor);assert.equal(actor.combat.maxHp,130);assert.equal(actor.combat.currentHp,40);assert.equal(actor.combat.spellMaximumHp.baseMaximum,120);assert.equal(actor.combat.spellMaximumHp.entries[0].expiresAtWorldTime,200);
 const combat=structuredClone(actor.combat);persistence.syncSection18DerivedValues(actor);assert.deepEqual(actor.combat,combat);
 actor.combat.spellMaximumHp.version=99;const ledger=structuredClone(actor.combat.spellMaximumHp);assert.throws(()=>persistence.syncSection18DerivedValues(actor),/HP maximum needs review/);assert.deepEqual(actor.combat.spellMaximumHp,ledger);assert.equal(actor.combat.maxHp,130);assert.equal(actor.combat.currentHp,40);
});

test('the creator reads an unadjusted base without normalizing or modifying legacy saves',()=>{
 for(const actor of [{},hero(),{combat:{maxHp:'80',currentHp:3}},{maxHp:33}]){
  const before=structuredClone(actor),result=readCharacterMaximumHp(actor);
  assert.equal(result.needsReview,false);assert.equal(result.ledger,null);assert.deepEqual(actor,before);
 }
});

test('a creator recalculation changes the base while retaining active maximum-HP effects and wounds',()=>{
 const actor=hero();grant(actor);const original=structuredClone(actor.combat.spellMaximumHp.entries);
 assert.equal(readCharacterMaximumHp(actor).baseMaximum,100);
 const result=rebaseCharacterMaximumHp(actor,120,{restoreCurrent:true});
 assert.equal(result.needsReview,false);assert.equal(result.spellAdjusted,true);assert.equal(actor.combat.maxHp,130);assert.equal(actor.maxHp,130);assert.equal(actor.currentHp,40);assert.equal(actor.combat.currentHp,40);
 assert.equal(actor.combat.spellMaximumHp.baseMaximum,120);assert.equal(actor.combat.spellMaximumHp.asOfWorldTime,100);assert.deepEqual(actor.combat.spellMaximumHp.entries,original);assert.equal(actor.combat.temporaryHp,7);assert.deepEqual(actor.unknown,{keep:true});
});

test('legacy suggested-HP behavior remains explicit, while base changes alone do not heal',()=>{
 const actor=hero();rebaseCharacterMaximumHp(actor,110);assert.equal(actor.combat.currentHp,40);assert.equal(actor.combat.maxHp,110);assert.equal(actor.combat.spellMaximumHp,undefined);
 rebaseCharacterMaximumHp(actor,120,{restoreCurrent:true});assert.equal(actor.combat.currentHp,120);assert.equal(actor.currentHp,120);
 actor.combat.currentHp=0;grant(actor,effect({kind:'reduction',amount:20}));rebaseCharacterMaximumHp(actor,150,{restoreCurrent:true});assert.equal(actor.combat.currentHp,0);assert.equal(actor.combat.maxHp,130);
});

test('reopening a saved character is idempotent and cannot refresh spell duration or absorb a bonus',()=>{
 const actor=hero();grant(actor);const before=structuredClone(actor);
 for(let index=0;index<5;index++)rebaseCharacterMaximumHp(actor,readCharacterMaximumHp(actor).baseMaximum);
 // Root mirrors are synchronized, but the spell ledger remains byte-for-byte.
 assert.deepEqual(actor.combat,before.combat);assert.equal(actor.maxHp,110);assert.equal(actor.combat.spellMaximumHp.entries[0].expiresAtWorldTime,200);
});

test('unknown, conflicting and foreign body identities preserve the saved state for review',()=>{
 const actor=hero();grant(actor);
 for(const change of [row=>delete row.id,row=>row.id='other',row=>row.docId='other',row=>row.id='bad/path',row=>row.combat.maxHp=120,row=>row.combat.spellMaximumHp.version=9]){
  const bad=structuredClone(actor);change(bad);const before=structuredClone(bad);
  assert.equal(readCharacterMaximumHp(bad).needsReview,true);assert.equal(rebaseCharacterMaximumHp(bad,140).needsReview,true);assert.deepEqual(bad,before);
 }
});

test('invalid recalculation preserves even otherwise valid spell state without partial mutation',()=>{
 const actor=hero();grant(actor);const before=structuredClone(actor);
 for(const value of [undefined,null,0,-1,1.2,NaN,Infinity,'120',1000001]){
  assert.equal(rebaseCharacterMaximumHp(actor,value).needsReview,true);assert.deepEqual(actor,before);
 }
});
