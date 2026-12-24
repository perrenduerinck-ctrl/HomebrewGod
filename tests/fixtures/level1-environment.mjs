import {levelOneMemory} from './level1-playability.mjs';
import {createGuidedSpellCast} from '../../spells/guidedSpellCasts.js';
import {recordGuidedSpellDecision} from '../../spells/guidedSpellPersistence.js';
import {getSpellBehavior} from '../../spells/spellBehaviorPresets.js';
export function levelOneEnvironmentMemory(spellId='create-or-destroy-water',{slotLevel=1}={}){
 const f=levelOneMemory(spellId,{slotLevel}),modeId=getSpellBehavior(f.spell).guidedModes.modes[0].id;
 const create=(extra={})=>createGuidedSpellCast({id:'environment-cast',spell:f.spell,source:{kind:'characters',id:'caster'},sourceToken:f.caster,resourceSelection:f.slot,requesterUid:'owner',castingStats:{sourceId:f.slot.castingSourceId,ability:f.slot.spellcastingAbility,modifier:f.slot.spellcastingModifier,saveDc:f.slot.spellSaveDc,attackBonus:f.slot.spellAttackBonus},declaration:{modeId,intent:'Apply this actual declared environment change after reviewing original contents and range.',targets:'The actual open container or bounded point/area, on the recorded map and floor.',point:{x:10,y:10,elevation:0}},context:{roomCode:f.deps.roomCode,mapId:'map',sceneId:f.caster.sceneId,floorId:f.caster.floorId},castingContext:{worldTime:f.read().worldTime,initiative:f.read().initiativeState},...extra});
 const pay=request=>f.pay(request||create());
 const resolve=extra=>recordGuidedSpellDecision({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'environment-cast',commandId:'resolve-environment',outcome:'resolved',summary:'The DM reviewed the actual original contents, paid slot and declared area, applied the appropriate real changes and recorded the before/after result. Private facts remain private.',reviewedRules:true,...extra});
 return {...f,create,pay,resolve};
}
