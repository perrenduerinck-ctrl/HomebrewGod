import {externalHitSpellMemory} from './external-hit-spells.mjs';
import {getWeaponHitSpellProfile} from '../../spells/spellWeaponHitSpellProfile.js';
import {createGuidedSpellCast} from '../../spells/guidedSpellCasts.js';
import {resolveMonsterSpellcastingStats} from '../../combat/monsterSpellcasting.js';
import {synchronizeActionEconomy,toActorSpellTurnState,toCombatTurnDocument} from '../../combat/actionEconomy.js';
// Exercise the actual catalog recipe and canonical resource functions.
export async function nextHitSpellMemory(options={}){
 const f=await externalHitSpellMemory('wrathful-smite',options),profile=getWeaponHitSpellProfile(f.spell),spell=f.spell,fresh=synchronizeActionEconomy({},f.read().initiativeState,f.caster.id);f.actor()[f.sourceField].spellTurnState=toActorSpellTurnState(fresh);f.store.set('rooms/PROJECTILES/combatTurns/caster-token',toCombatTurnDocument(fresh));
 const slot=f.selection,monsterStats=f.sourceKind==='monsters'?resolveMonsterSpellcastingStats(f.actor()):null,create=(extra={})=>createGuidedSpellCast({id:'next-hit-cast',spell,source:{kind:f.sourceKind,id:'caster'},sourceToken:f.caster,targets:[f.caster],requesterUid:f.sourceKind==='characters'?'owner':'dm',resourceSelection:slot,castingStats:{sourceId:slot.castingSourceId||'',ability:monsterStats?'cha':slot.spellcastingAbility,modifier:monsterStats?monsterStats.spellcastingModifier:slot.spellcastingModifier,saveDc:monsterStats?monsterStats.spellSaveDc:slot.spellSaveDc,attackBonus:monsterStats?monsterStats.spellAttackBonus:slot.spellAttackBonus},declaration:{intent:'Prepare the original next melee weapon hit; do not attack or deal damage now.',targets:'Only the original caster until the next eligible actual hit.'},context:{roomCode:f.deps.roomCode,mapId:'map',sceneId:f.caster.sceneId,floorId:f.caster.floorId},castingContext:{worldTime:f.read().worldTime,initiative:f.read().initiativeState},...extra}),pay=(request=create(),castingSpell=spell)=>f.pay(request,castingSpell);
 return{...f,spell,profile,slot,create,pay};
}
