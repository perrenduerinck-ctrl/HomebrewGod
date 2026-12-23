import {levelOneMemory} from './level1-playability.mjs';
import {createGuidedSpellCast} from '../../spells/guidedSpellCasts.js';
import {applyLongCastingCommand} from '../../combat/longCasting.js';
import {getCharacterSpellSlotOptions} from '../../combat/characterCombatCommands.js';
import {recordGuidedSpellDecision} from '../../spells/guidedSpellPersistence.js';
import {recordControlledCantripAction} from '../../spells/controlledCantripPersistence.js';
export function levelOneWardMemory(){
 const f=levelOneMemory('alarm');f.read().initiativeState={combatActive:false};
 const context=time=>({roomCode:f.deps.roomCode,room:{currentMap:{id:'map'},worldTime:time},token:f.caster,initiative:{combatActive:false}});
 const create=(extra={})=>createGuidedSpellCast({id:'ward-cast',spell:f.spell,source:{kind:'characters',id:'caster'},sourceToken:f.caster,resourceSelection:f.slot,castingStats:{sourceId:f.slot.castingSourceId,ability:f.slot.spellcastingAbility,modifier:f.slot.spellcastingModifier,saveDc:f.slot.spellSaveDc,attackBonus:f.slot.spellAttackBonus},requesterUid:'owner',declaration:{modeId:'mental-ward',intent:'Ward the actual east door. The caster and identified companions are exempt.',targets:'East door, map / scene / floor as captured; the fixed door and exemptions were reviewed.',point:{x:10,y:10,elevation:0}},context:{roomCode:f.deps.roomCode,mapId:'map',sceneId:f.caster.sceneId,floorId:f.caster.floorId},castingContext:{worldTime:f.read().worldTime,initiative:f.read().initiativeState},...extra});
 const casting=(command,time,actor=f.read('characters','caster'))=>applyLongCastingCommand(actor,command,context(time));
 async function finish({id='ward-cast',ritual=false,modeId='mental-ward'}={}){
  const actor=f.read('characters','caster'),slot=ritual?getCharacterSpellSlotOptions(actor,f.spell).find(row=>row.kind==='ritual'):f.slot,time=f.read().worldTime;
  const start=casting({type:'start',attemptId:id+'-attempt',mode:'elapsed',spell:f.spell,selection:slot},time);
  // Reload the paid attempt before completion, preserving its original scope/time.
  f.store.set('rooms/PROJECTILES/characters/caster',JSON.parse(JSON.stringify(start)));
  f.read().worldTime=time+start.combat.longCasting.requiredSeconds;
  const request=create({id,resourceSelection:slot,declaration:{modeId,intent:'Ward the actual east door; the caster and named companions are exempt.',targets:'Fixed east door within 30 feet. Exemptions and original map/floor were reviewed.',point:{x:10,y:10,elevation:0}}});
  const done=casting({type:'complete',attemptId:id+'-attempt',outcomeRequest:request},f.read().worldTime);
  f.store.set('rooms/PROJECTILES/characters/caster',done);return request;
 }
 const activate=(extra={})=>recordGuidedSpellDecision({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'ward-cast',commandId:'activate-ward',outcome:'ongoing',summary:'The DM reviewed the fixed east door within 30 feet, exclusions and selected notification; the actual ward marker was placed.',reviewedRules:true,...extra});
 const observe=(extra={})=>recordControlledCantripAction({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'ward-cast',commandId:'entry-one',operation:'trigger-review',summary:'The DM checked a Tiny-or-larger entry, exemptions and notification range; only the safe result is recorded here.',reviewedRules:true,...extra});
 return {...f,create,casting,finish,activate,observe};
}
