import test from'node:test';import assert from'node:assert/strict';
import{weaponHitSpellMemory}from'./fixtures/weapon-hit-spells.mjs';
import{weaponHitSpellChoices,resolveWeaponHitSpellChoice}from'../spells/spellWeaponHitSelection.js';
import{buildMappedGuidedDeclaration}from'../spells/mappedGuidedDeclaration.js';
import{getSpellBehavior,getPresetTargetCount}from'../spells/spellBehaviorPresets.js';
const context=f=>({profile:getSpellBehavior(f.spell).weaponHitSpell,room:f.read(),requests:f.read('characters','caster').combat.spellOutcomes,sourceToken:f.caster,tokens:[f.caster,f.target]});
test('actual mapped after-hit selection overrides the Self preview with only the original hit victim and pays the selected class once',async()=>{
 for(const id of['searing-smite','ensnaring-strike']){const f=await weaponHitSpellMemory(id),c=context(f),[choice]=weaponHitSpellChoices(c);assert(choice);assert.equal(getPresetTargetCount(f.spell,1),null);const draft=buildMappedGuidedDeclaration({spell:f.spell,sourceToken:f.caster,selectedTokens:[f.caster],tokens:c.tokens,weaponHitSelection:{...c,choice:choice.trigger,immediateHitReviewed:true,originalCostReviewed:true}});assert.deepEqual(draft.targets,[f.target]);assert.equal(draft.weaponHitSpellTrigger.requestId,f.request.id);await f.pay(f.create(draft));assert.equal(f.read('characters','caster').magic.slotUsage.normal[1],1);}
});
test('opening recorded hits never creates a hit or accepts a miss, missing receipt or changed selected target',async()=>{
 const f=await weaponHitSpellMemory(),c=context(f),before=structuredClone(c),choice=weaponHitSpellChoices(c)[0].trigger;assert.deepEqual(c,before);assert.throws(()=>resolveWeaponHitSpellChoice({...c,choice}),/Confirm/);
 for(const alter of[c=>c.requests[0].status='applied',c=>c.room.weaponHitReceipts=[],c=>c.tokens[1].linkedCharacterId='someone-else',c=>c.requests[0].attackRolls['target-token'].outcome='miss']){const changed=structuredClone(c);alter(changed);assert.equal(weaponHitSpellChoices(changed).length,0);assert.throws(()=>resolveWeaponHitSpellChoice({...changed,choice,immediateHitReviewed:true,originalCostReviewed:true}),/changed|eligible/);}
});
