import {levelOneMemory} from './level1-playability.mjs';
import {createGuidedSpellCast} from '../../spells/guidedSpellCasts.js';
import {recordGuidedSpellDecision} from '../../spells/guidedSpellPersistence.js';
import {recordControlledCantripAction} from '../../spells/controlledCantripPersistence.js';
import {getSpellBehavior} from '../../spells/spellBehaviorPresets.js';
export function levelOneIllusionMemory(spellId='disguise-self',{slotLevel=1}={}){
 const f=levelOneMemory(spellId,{slotLevel}),modeId=getSpellBehavior(f.spell).guidedModes.modes[0].id;
 const create=(extra={})=>createGuidedSpellCast({id:'illusion-cast',spell:f.spell,source:{kind:'characters',id:'caster'},sourceToken:f.caster,resourceSelection:f.slot,requesterUid:'owner',castingStats:{sourceId:f.slot.castingSourceId,ability:f.slot.spellcastingAbility,modifier:f.slot.spellcastingModifier,saveDc:f.slot.spellSaveDc,attackBonus:f.slot.spellAttackBonus},declaration:{modeId,intent:spellId==='disguise-self'?'Appear one foot taller wearing a blue cloak, with the same limbs.':'Create a silent image of a wooden chest inside a 15-foot cube.',targets:spellId==='disguise-self'?'The actual caster; original appearance retained by the DM.':'Point on the current floor within 60 feet; marker at 30,40.',point:spellId==='silent-image'?{x:30,y:40,elevation:0}:null},context:{roomCode:f.deps.roomCode,mapId:'map',sceneId:f.caster.sceneId,floorId:f.caster.floorId},castingContext:{worldTime:f.read().worldTime,initiative:f.read().initiativeState},...extra});
 const pay=request=>f.pay(request||create());
 const decide=extra=>recordGuidedSpellDecision({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'illusion-cast',commandId:'activate-illusion',outcome:'ongoing',summary:'DM checked the actual appearance/image limits and original location. The illusion is active; no observer belief is invented.',reviewedRules:true,...extra});
 const control=extra=>recordControlledCantripAction({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'illusion-cast',commandId:'observer-review',operation:'observer-review',summary:'The public observer physically inspected the illusion and discerned it. Other observers are unchanged; no examination action or roll was required.',reviewedRules:true,...extra});
 return {...f,create,pay,decide,control};
}
