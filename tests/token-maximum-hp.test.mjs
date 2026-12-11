import test from 'node:test';
import assert from 'node:assert/strict';
import {grantSpellMaximumHp} from '../spells/spellMaximumHp.js';
import {prepareTokenHpChange,validateTokenHpEditContext} from '../tokens/tokenHp.js';
const context=(editCurrent=true,editMaximum=false)=>({version:1,ownerKey:'monsters:ogre',formId:'',editCurrent,editMaximum});
function token(kind='reduction'){
  const row={id:'body',linkedMonsterId:'ogre',currentHp:100,maxHp:100,temporaryHp:9};
  grantSpellMaximumHp(row,{id:'effect',castId:'cast',spellId:kind==='reduction'?'harm':'aid',sourceActorKey:'characters:cleric',kind,amount:kind==='reduction'?56:10,startsAtWorldTime:100,expiresAtWorldTime:106,removalTags:['spell-ending']},{ownerKey:'tokens:body',bodyKey:'monsters:ogre',worldTime:100});
  row.hp={current:row.currentHp,maximum:row.maxHp};return row;
}
test('absolute physical HP edits use the restored maximum from the actual room time',()=>{
  const row=token(),before=structuredClone(row),result=prepareTokenHpChange(row,{tokenId:'body',worldTime:106,currentHp:80,maxHp:44,hpEditContext:context()});
  assert.equal(result.nextHp,80);assert.equal(result.patch.maxHp,100);assert.equal(result.patch.hp.maximum,100);assert.equal(result.patch.spellMaximumHp.entries.length,0);assert.deepEqual(row,before);assert.equal(result.patch.temporaryHp,undefined);
});
test('expiry clamping is separate from subsequent HP edits and cannot invent damage for concentration',()=>{
  const row=token('increase');row.currentHp=105;row.hp.current=105;
  const result=prepareTokenHpChange(row,{tokenId:'body',worldTime:106,currentHp:100});
  assert.equal(result.previousHp,100);assert.equal(result.nextHp,100);assert.equal(result.maximumHpChanged,true);
});
test('saving unrelated editor fields cannot restore stale HP or an older maximum',()=>{
  const row=token();Object.assign(row,prepareTokenHpChange(row,{tokenId:'body',worldTime:106,currentHp:30}).patch);
  const result=prepareTokenHpChange(row,{tokenId:'body',worldTime:112,currentHp:44,maxHp:44,hpEditContext:context(false,false)});
  assert.equal(result.nextHp,30);assert.equal(result.patch.maxHp,100);
});
test('changing an unmanaged maximum clamps HP without counting that clamp as manual damage',()=>{
  const result=prepareTokenHpChange({currentHp:70,maxHp:100},{tokenId:'unlinked',maxHp:50,currentHp:70,hpEditContext:{version:1,ownerKey:'unlinked',formId:'',editCurrent:false,editMaximum:true}});
  assert.equal(result.previousHp,50);assert.equal(result.nextHp,50);assert.equal(result.maximumHpChanged,true);
});
test('changing the base after all timed effects end preserves their history and does not heal',()=>{
  const row=token(),result=prepareTokenHpChange(row,{tokenId:'body',worldTime:106,currentHp:44,maxHp:120,hpEditContext:context(false,true)});
  assert.equal(result.patch.maxHp,120);assert.equal(result.nextHp,44);assert.equal(result.patch.spellMaximumHp.baseMaximum,120);assert.equal(result.patch.spellMaximumHp.history[0].entry.castId,'cast');
});
test('stale owners, body changes, unknown versions and unsupported clocks never mutate the supplied token',()=>{
  for(const patch of [{worldTime:null},{worldTime:99},{hpEditContext:{...context(),ownerKey:'monsters:other'}},{hpEditContext:{...context(),formId:'wolf'}},{hpEditContext:{...context(),version:2}},{currentHp:NaN},{maxHp:120,hpEditContext:context(false,true)}]){
    const row=token(),before=structuredClone(row);assert.throws(()=>prepareTokenHpChange(row,{tokenId:'body',worldTime:100,currentHp:10,...patch}));assert.deepEqual(row,before);
  }
  assert.throws(()=>validateTokenHpEditContext(null));assert.equal(validateTokenHpEditContext(undefined),null);
  assert.throws(()=>prepareTokenHpChange({linkedCharacterId:'hero',currentHp:10,maxHp:20},{tokenId:'body',currentHp:5}),/authoritative/);
});
