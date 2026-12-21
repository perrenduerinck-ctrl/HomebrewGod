import {chargedProjectileMemory,projectileCaster,projectileTarget} from './charged-projectiles.mjs';
import {getDefaultSpellById} from '../../data/defaultSpells.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../../combat/characterCombatCommands.js';
import {heldWeaponSignature} from '../../spells/heldWeaponEnchantments.js';
import {collectCharacterActions} from '../../characterSheet/index.js';
import {createWeaponAttackRequest} from '../../combat/weaponAttackRequests.js';
export const baseWeaponChoice={mode:'one-hand',reviewed:true,note:'One held staff; base damage only, with no additional hit riders.'};
export function weaponDamageMemory({enchanted=false,modifier=null,requestId='weapon-hit',item={}}={}) {
 const memory=chargedProjectileMemory(),source=memory.read('characters','caster');source.abilities.scores.str=12;source.combat.proficiencyBonus=3;
 source.equipment.items=[{id:'staff',name:'Quarterstaff',category:'weapon',weaponType:'simple melee',damageDice:'1d6',versatileDamageDice:'1d8',damageType:'bludgeoning',attackAbility:'str',magicalAttackBonus:2,magicalDamageBonus:2,proficient:true,equipped:true,quantity:1,...item}];
 if(modifier!==null){source.abilities.scores.str=10+modifier*2;source.equipment.items[0].magicalAttackBonus=0;source.equipment.items[0].magicalDamageBonus=0;}
 let actor=source;
 if(enchanted){const spell=getDefaultSpellById('shillelagh');source.magic.spellSources[0].selectedSpellIds.push(spell.id);source.magic.spellSources[0].spellStates[spell.id]={known:true,prepared:true};actor=applyConfirmedSpellCast(source,spell,{...getCharacterSpellSlotOptions(source,spell)[0],heldWeapon:{version:1,id:'staff-enchantment',itemId:'staff',itemSignature:heldWeaponSignature(source.equipment.items[0]),holdingConfirmed:true,woodConfirmed:true}},{worldTime:100});memory.store.set('rooms/PROJECTILES/characters/caster',actor);}
 const action=collectCharacterActions(actor)[0],request=createWeaponAttackRequest({id:requestId,action:{kind:'weapon',raw:action},casterToken:projectileCaster,targetIds:[projectileTarget.id],tokens:[projectileTarget],castingContext:{worldTime:100},mapId:'map'});actor.combat.spellOutcomes=[request];
 return {...memory,source:actor,request,rollDeps:{...memory.deps,sourceKind:'characters',sourceActorId:'caster',requestId,unitId:projectileTarget.id},applyDeps:{...memory.deps,sourceKind:'characters',sourceActorId:'caster',requestId}};
}
