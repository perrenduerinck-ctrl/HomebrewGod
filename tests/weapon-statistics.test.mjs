import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateWeaponStatistics,formatWeaponDamage} from '../combat/weaponStatistics.js';
import {collectCharacterActions} from '../characterSheet/index.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {applyConfirmedSpellCast,getCharacterSpellSlotOptions} from '../combat/characterCombatCommands.js';
import {heldWeaponSignature} from '../spells/heldWeaponEnchantments.js';

const staff=()=>({id:'staff',name:'Quarterstaff',category:'weapon',weaponType:'simple melee',damageDice:'1d6',versatileDamageDice:'1d8',damageType:'bludgeoning',equipped:true,quantity:1});
function hero(item=staff()) { return {id:'hero',level:17,classProgression:{totalLevel:17},abilities:{scores:{str:12,dex:18,wis:20}},proficiencies:{weapons:['simple weapons']},equipment:{items:[item]},combat:{proficiencyBonus:6},classMechanics:{combatProfiles:[],attackModifiers:[]}}; }
const monk={type:'martialArts',classLevel:17,dieByLevel:{1:'d4',5:'d6',11:'d8',17:'d10'}};
const rage={type:'rage',classLevel:16,damageBonusByLevel:{1:2,9:3,16:4}};
test('sheet weapon actions share ability, proficiency and signed damage with the creator calculator',()=>{
 const item={...staff(),finesse:true,magicalBonus:2},actor=hero(item),before=structuredClone(actor),stats=calculateWeaponStatistics(actor,item),action=collectCharacterActions(actor).find(row=>row.id==='staff');
 assert.equal(stats.abilityId,'dex');assert.equal(stats.attackBonus,12);assert.equal(stats.damageModifier,6);assert.equal(stats.magical,true);assert.equal(action.attackBonus,stats.attackBonus);assert.equal(action.damage,'1d6+6');assert.deepEqual(action.weaponStatistics,stats);assert.deepEqual(actor,before);
});
test('Monk weapon dice and ability selection are removed by actual armor and shield restrictions',()=>{
 const item=staff(),actor=hero(item);actor.classMechanics.combatProfiles=[monk];let stats=calculateWeaponStatistics(actor,item);assert.equal(stats.attackBonus,10);assert.equal(stats.damageDice,'1d10');assert.equal(stats.martialArtsApplied,true);
 actor.equipment.items.push({id:'shield',equipped:true,isShield:true});stats=calculateWeaponStatistics(actor,item);assert.equal(stats.abilityId,'str');assert.equal(stats.damageDice,'1d6');assert.match(stats.martialArtsRestriction,/shield/);
 actor.equipment.items[1]={id:'armor',equipped:true,baseArmorClass:11,armorCategory:'light'};assert.equal(calculateWeaponStatistics(actor,item).martialArtsEligible,false);
});
test('Rage and conditional weapon features use the same equipment constraints on every weapon action',()=>{
 const item=staff(),actor=hero(item);actor.classMechanics.combatProfiles=[rage];actor.combat.classFeatureStates={rageActive:true};actor.classMechanics.attackModifiers=[{type:'weaponDamageBonus',value:2,requires:{oneHandedMeleeWeapon:true,noOtherWeapon:true}},{type:'weaponMagicBonus',value:1,requiresItemTarget:true,targetItemId:'staff'}];
 let stats=calculateWeaponStatistics(actor,item);assert.equal(stats.rageDamageBonus,4);assert.equal(stats.damageModifier,8);assert.equal(stats.magical,true);assert.equal(collectCharacterActions(actor)[0].damage,'1d6+8');
 actor.equipment.items.push({...staff(),id:'second'});assert.equal(calculateWeaponStatistics(actor,item).damageModifier,6);
 actor.equipment.items.push({id:'plate',equipped:true,armorCategory:'heavy'});stats=calculateWeaponStatistics(actor,item);assert.equal(stats.rageDamageBonus,0);assert.equal(stats.damageModifier,2);
});
test('a real non-physical homebrew attack ability uses its own score and authored totals remain intact',()=>{
 const item={...staff(),attackAbility:'wis'},actor=hero(item);assert.equal(calculateWeaponStatistics(actor,item).attackBonus,11);assert.equal(calculateWeaponStatistics(actor,item).damageModifier,5);assert.equal(collectCharacterActions(actor)[0].attackBonus,11);
 item.attackBonus=15;assert.equal(calculateWeaponStatistics(actor,item).attackBonus,15);assert.equal(collectCharacterActions(actor)[0].attackBonus,15);actor.abilities.scores.wis=6;assert.equal(formatWeaponDamage(calculateWeaponStatistics(actor,item)),'1d6-2');
});
test('Shillelagh changes the selected ability once, removes incompatible Rage, and retains larger Monk dice',()=>{
 const item={...staff(),attackAbility:'str',magicalAttackBonus:2,magicalDamageBonus:2},actor=hero(item),spell=getDefaultSpellById('shillelagh');actor.classMechanics.combatProfiles=[monk,rage];actor.magic={spellSourceModelVersion:3,spellSources:[{sourceId:'druid',sourceType:'class',classId:'druid',sourceName:'Druid',spellcastingAbility:'wis',selectedSpellIds:['shillelagh'],spellStates:{shillelagh:{known:true,prepared:true}}}]};
 const slot=getCharacterSpellSlotOptions(actor,spell)[0],paid=applyConfirmedSpellCast(actor,spell,{...slot,heldWeapon:{version:1,id:'enchanted',itemId:item.id,itemSignature:heldWeaponSignature(item),holdingConfirmed:true,woodConfirmed:true}},{worldTime:100});paid.combat.classFeatureStates={rageActive:true};const context={worldTime:100,characterId:'hero'},stats=calculateWeaponStatistics(paid,item,context),action=collectCharacterActions(paid,undefined,context)[0];
 assert.equal(stats.abilityId,'wis');assert.equal(stats.attackBonus,13);assert.equal(stats.damageModifier,7);assert.equal(stats.rageDamageBonus,0);assert.equal(stats.damageDice,'1d10');assert.equal(action.attackBonus,13);assert.equal(action.damage,'1d10+7');assert.equal(stats.magical,true);
 const ordinary=calculateWeaponStatistics(paid,item,{worldTime:160,characterId:'hero'});assert.equal(ordinary.abilityId,'str');assert.equal(ordinary.damageModifier,7);assert.equal(ordinary.heldWeaponEnchantmentId,undefined);
});
test('feat unarmed dice and targeted modifiers remain distinct from conditional extra-hit riders',()=>{
 const item={...staff(),id:'unarmed',name:'Unarmed Strike',damageDice:'1',weaponType:''},actor=hero(item);actor.featMechanics={combatProfiles:[{type:'unarmedDamage',die:'d6'}],attackModifiers:[{type:'weaponDamageBonus',value:4,requiresItemTarget:true,targetItemId:'other'}]};actor.classMechanics.combatProfiles=[{type:'sneakAttack',classLevel:17,diceByLevel:{1:'1d6',17:'9d6'}}];let stats=calculateWeaponStatistics(actor,item);assert.equal(stats.damageDice,'1d6');assert.equal(stats.damageModifier,1);assert.equal(stats.sneakAttackEligible,false);
 item.finesse=true;stats=calculateWeaponStatistics(actor,item);assert.equal(stats.sneakAttackDice,'9d6');assert.equal(stats.damageDice,'1d6');assert.equal(stats.damageModifier,4);
});
