import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior,validateSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {heldWoodWeapons,heldWeaponSignature,activeHeldWeaponEnchantments,reconcileHeldWeaponEnchantments,applyHeldWeaponAttack,getHeldWeaponProfile} from '../spells/heldWeaponEnchantments.js';
import {mutateActorDocument} from '../combat/actorDocumentMutation.js';
import {createWeaponAttackRequest} from '../combat/weaponAttackRequests.js';
import {isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {recordAttackRoll} from '../combat/attackRollPersistence.js';
import {collectCharacterActions} from '../characterSheet/index.js';
import {validSpellOutcomeProtocol as publishedProtocol} from './fixtures/spell-outcome-protocol-pr115.mjs';
import {castInterruptionSignature} from '../combat/castInterruptions.js';
import {createFreshActionEconomy,applyActionEconomyCommand} from '../combat/actionEconomy.js';
import {prepareCharacterDraftCopy} from '../characterCreator/draftValues.js';
const spell=getDefaultSpellById('shillelagh');
function actor(){return {id:'hero',ownerUid:'owner',revision:1,level:5,abilities:{scores:{str:12,dex:10,wis:16,cha:18}},equipment:{items:[{id:'staff',name:'Quarterstaff',category:'weapon',attackAbility:'str',damageDice:'1d6',versatileDamageDice:'1d8',damageType:'bludgeoning',magicalAttackBonus:2,magicalDamageBonus:2,proficient:true,equipped:true,quantity:1}]},combat:{currentHp:30,maxHp:30,proficiencyBonus:3},magic:{spellSourceModelVersion:3,spellSources:['druid','bard'].map(classId=>({sourceId:classId,sourceType:'class',classId,sourceName:classId,spellcastingAbility:classId==='bard'?'cha':'wis',selectedSpellIds:['shillelagh'],spellStates:{shillelagh:{known:true,prepared:true}}}))}};}
function choice(source,id='cast-1',sourceId='druid'){return {...getCharacterSpellSlotOptions(source,spell).find(row=>row.castingSourceId===sourceId),heldWeapon:{version:1,id,itemId:'staff',itemSignature:heldWeaponSignature(source.equipment.items[0]),holdingConfirmed:true,woodConfirmed:true}};}
const cast=(source=actor(),id='cast-1',sourceId='druid',worldTime=100)=>applyConfirmedSpellCast(source,spell,choice(source,id,sourceId),{worldTime});
test('the actual catalog profile registers one held weapon without a slot, concentration or inventory rewriting',()=>{
 const source=actor(),before=structuredClone(source),paid=cast(source);assert.deepEqual(source,before);assert.deepEqual(paid.equipment,source.equipment);assert.equal(paid.combat.heldWeaponEnchantments[0].ability,'wis');assert.equal(paid.combat.heldWeaponEnchantments[0].modifier,3);assert.equal(paid.combat.heldWeaponEnchantments[0].expiresAtWorldTime,160);assert.equal(paid.combat.concentration,undefined);assert.equal(paid.magic.slotUsage,undefined);assert.deepEqual(getSpellBehavior(spell).errors,[]);
});
test('the chosen actual class source determines ability and ignores forged display statistics',()=>{
 const source=actor(),selection=choice(source,'bard-cast','bard');selection.spellcastingAbility='str';selection.spellcastingModifier=20;const paid=applyConfirmedSpellCast(source,spell,selection,{worldTime:100}),row=paid.combat.heldWeaponEnchantments[0];assert.equal(row.ability,'cha');assert.equal(row.modifier,4);assert.equal(row.castingSourceId,'bard');
});
test('the existing casting economy charges one bonus action and applies its normal spell restriction',()=>{
 const state=createFreshActionEconomy({combatActive:true,currentCombatantId:'caster',turnCounter:1,roundNumber:1},'caster'),paid=applyActionEconomyCommand(state,{type:'spell',resource:'bonus',spellLevel:0,castingKind:'bonus-action'});assert.equal(paid.bonusActionsRemaining,0);assert.equal(paid.actionsRemaining,1);assert.equal(paid.bonusActionSpellCast,true);assert.throws(()=>applyActionEconomyCommand(paid,{type:'spell',resource:'bonus',spellLevel:0}),/Bonus Action/);
});
test('missing selection, stale weapon, unconfirmed holding, unknown time and transformed/private sources cannot pay',()=>{
 for(const change of [s=>delete s.heldWeapon,s=>s.heldWeapon.itemSignature='stale',s=>s.heldWeapon.holdingConfirmed=false,s=>s.heldWeapon.woodConfirmed=false]){const source=actor(),selection=choice(source);change(selection);assert.throws(()=>applyConfirmedSpellCast(source,spell,selection,{worldTime:100}));assert.equal(source.combat.heldWeaponEnchantments,undefined);}
 assert.throws(()=>applyConfirmedSpellCast(actor(),spell,choice(actor())),/held wooden/);
 for(const patch of [{visibility:'dm'},{combat:{activeSpellForm:{id:'form'}}}]){const source={...actor(),...patch};assert.throws(()=>cast(source));}
});
test('greatclubs, stacks, stowed, metal, ranged and unequipped items are never mistaken for a qualifying held weapon',()=>{
 for(const patch of [{name:'Greatclub',id:'greatclub'},{quantity:2},{containerId:'bag'},{material:'metal'},{ranged:true},{equipped:false}]){const source=actor();Object.assign(source.equipment.items[0],patch);assert.equal(heldWoodWeapons(source).length,0);}
});
test('recasting ends the previous weapon enchantment and retains its record; duplicate casting cannot be paid again',()=>{
 const paid=cast(),again=cast(paid,'cast-2','bard',110);assert.equal(again.combat.heldWeaponEnchantments.length,2);assert.equal(again.combat.heldWeaponEnchantments[0].endedReason,'recast');assert.equal(activeHeldWeaponEnchantments(again,{worldTime:110})[0].ability,'cha');assert.throws(()=>cast(paid),/already paid/);
});
test('expiry and releasing the weapon stop mechanics, with irreversible release through the actual actor mutation helper',()=>{
 const paid=cast();assert.equal(activeHeldWeaponEnchantments(paid,{worldTime:159}).length,1);assert.equal(activeHeldWeaponEnchantments(paid,{worldTime:160}).length,0);assert.equal(activeHeldWeaponEnchantments(paid,{}).length,0);
 const released=mutateActorDocument(paid,{actorId:'hero',context:{room:{worldTime:110}},mutate:a=>{a.equipment.items[0].equipped=false;return a;}});assert.equal(released.combat.heldWeaponEnchantments[0].endedReason,'weapon-released-or-changed');released.equipment.items[0].equipped=true;assert.equal(activeHeldWeaponEnchantments(released,{worldTime:111}).length,0);
 const expired=structuredClone(paid);reconcileHeldWeaponEnchantments(paid,expired,{worldTime:160});assert.equal(expired.combat.heldWeaponEnchantments[0].endedReason,'duration-expired');
});
test('a stale character save retains receipts and cannot silently alter or reactivate their captured source',()=>{
 const paid=cast(),stale=structuredClone(paid);delete stale.combat.heldWeaponEnchantments;reconcileHeldWeaponEnchantments(paid,stale,{worldTime:101});assert.equal(stale.combat.heldWeaponEnchantments.length,1);
 const forged=structuredClone(paid);forged.combat.heldWeaponEnchantments[0].modifier=10;assert.throws(()=>reconcileHeldWeaponEnchantments(paid,forged,{worldTime:101}),/End and recast/);
});
test('copying the character never transfers an active enchantment to another creature',()=>{
 const paid=cast(),copied=structuredClone(paid);copied.id='different-character';assert.equal(activeHeldWeaponEnchantments(copied,{worldTime:101}).length,0);reconcileHeldWeaponEnchantments(paid,copied,{worldTime:101});assert.equal(copied.combat.heldWeaponEnchantments[0].endedReason,'source-creature-changed');
});
test('actual draft copying preserves the original held-weapon record and ends only the copied instance',async()=>{
 const source={...cast(),roomCode:'ROOM'},before=structuredClone(source),copy=await prepareCharacterDraftCopy({db:{},doc:(_,...parts)=>parts.join('/'),getDoc:async()=>({exists:()=>true,data:()=>source}),roomCode:'ROOM',userUid:'owner',sourceCharacterId:'hero',character:source,getCurrentScope:()=>({roomCode:'ROOM',userUid:'owner'})});assert.equal(copy.combat.heldWeaponEnchantments[0].endedReason,'character-copied');assert.deepEqual(source,before);
});
test('shared weapon statistics preserve proficiency and magic, use d8, remove incompatible rage and retain permitted larger monk dice',()=>{
 const paid=cast(),item=paid.equipment.items[0],base={abilityId:'str',attackBonus:6,damageModifier:5,damageDice:'1d6',rageDamageBonus:2,breakdown:'Old STR breakdown'},result=applyHeldWeaponAttack(paid,item,base,{worldTime:100});assert.equal(result.attackBonus,8);assert.equal(result.damageModifier,5);assert.equal(result.rageDamageBonus,0);assert.equal(result.damageDice,'1d8');assert.equal(result.magical,true);assert.match(result.breakdown,/WIS/);assert.equal(applyHeldWeaponAttack(paid,item,base,{worldTime:160}),base);assert.equal(applyHeldWeaponAttack(paid,item,{...base,damageDice:'1d10',martialArtsApplied:true},{worldTime:100}).damageDice,'1d10');assert.equal(applyHeldWeaponAttack(paid,item,base,{worldTime:100,preferCastingAbility:false}).abilityId,'str');
});
test('new held-item attack metadata is versioned; older clients reject it and interruptions bind its weapon',()=>{
 const source=actor(),caster={id:'caster',linkedCharacterId:'hero'},target={id:'target',linkedCharacterId:'enemy'},action=collectCharacterActions(source).find(a=>a.contentKind==='weapon'),request=createWeaponAttackRequest({id:'attack',action:{kind:'weapon',raw:action},casterToken:caster,targetIds:['target'],tokens:[target]});assert(isSpellOutcomeRequest(request));assert.equal(request.heldWeaponAttack.itemId,'staff');assert.equal(publishedProtocol(request),false);const bad=structuredClone(request);bad.heldWeaponAttack.itemId='other';assert.notEqual(castInterruptionSignature(request),castInterruptionSignature(bad));delete bad.heldWeaponAttack.version;assert.equal(isSpellOutcomeRequest(bad),false);
});
test('actual saved weapon attacks use fresh Shillelagh statistics and retain one recorded roll',async()=>{
 const source=cast(),caster={id:'caster',linkedCharacterId:'hero'},target={id:'target',linkedCharacterId:'enemy'},action=collectCharacterActions(source).find(a=>a.contentKind==='weapon'),request=createWeaponAttackRequest({id:'attack',action:{kind:'weapon',raw:action},casterToken:caster,targetIds:['target'],tokens:[target]});source.combat.spellOutcomes=[request];
 const store=new Map([['rooms/ROOM',{dmUid:'dm',worldTime:100}],['rooms/ROOM/characters/hero',source],['rooms/ROOM/characters/enemy',{revision:1,combat:{currentHp:30,maxHp:30}}],['rooms/ROOM/tokens/caster',caster],['rooms/ROOM/tokens/target',{...target,armorClass:15}]]),deps={db:{},doc:(_,...p)=>p.join('/'),roomCode:'ROOM',userUid:'dm',sourceKind:'characters',sourceActorId:'hero',requestId:'attack',unitId:'target',serverTimestamp:()=>0,random:()=>.5,runTransaction:async(_,fn)=>{const writes=[];let writing=false;const result=await fn({get:async path=>{assert(!writing);return {exists:()=>store.has(path),data:()=>structuredClone(store.get(path))};},update:(path,patch)=>{writing=true;writes.push(()=>store.set(path,{...store.get(path),...structuredClone(patch)}));},delete:path=>{writing=true;writes.push(()=>store.delete(path));}});writes.forEach(fn=>fn());return result;}};
 const first=await recordAttackRoll(deps);assert.equal(first.roll.bonus,8);assert.equal(first.roll.total,19);assert.equal(first.roll.heldWeaponEnchantmentId,'cast-1');assert(first.roll.notes.some(s=>s.includes('1d8')));assert((await recordAttackRoll(deps)).alreadyRolled);assert.equal(store.get('rooms/ROOM/characters/enemy').combat.currentHp,30);
 const legacy=structuredClone(request);delete legacy.heldWeaponAttack;delete legacy.capabilities;legacy.schemaVersion=1;legacy.id='legacy-staff';store.get('rooms/ROOM/characters/hero').combat.spellOutcomes.push(legacy);await assert.rejects(recordAttackRoll({...deps,requestId:legacy.id}),/older weapon attack/);
 const other={...structuredClone(legacy),id:'legacy-unarmed',spellId:'weapon:unarmed-strike'};store.get('rooms/ROOM/characters/hero').combat.spellOutcomes.push(other);const ordinary=await recordAttackRoll({...deps,requestId:other.id});assert.equal(ordinary.roll.bonus,request.attack.bonus);assert.equal(ordinary.roll.heldWeaponEnchantmentId,undefined);
});
test('explicit old manual homebrew copies retain their semantics; incompatible profile durations fail validation',()=>{
 const manual={...spell,behavior:{version:1,presets:['manual'],params:{}}};assert.equal(getHeldWeaponProfile(manual),null);assert.equal(getSpellBehavior(manual).heldWeapon,undefined);const bad={...spell,duration:'1 hour'};assert(validateSpellBehavior(bad).length);assert.equal(getHeldWeaponProfile(bad),null);const invalid=choice(actor());delete invalid.heldWeapon;assert.throws(()=>applyConfirmedSpellCast(actor(),bad,invalid,{worldTime:100}),/held wooden/);
});
test('private manual casting does not invent a shared automatic weapon enchantment',()=>{
 const source=cast(),selection={...choice(source)};delete selection.heldWeapon;const manual=applyConfirmedSpellCast(source,spell,selection,{worldTime:110,privateCasting:true});assert.equal(manual.combat.heldWeaponEnchantments.length,1);assert.equal(manual.combat.heldWeaponEnchantments[0].endedReason,'dm-ended');assert.equal(source.combat.heldWeaponEnchantments[0].status,'active');
});
