import {levelOneMemory} from './level1-playability.mjs';
import {createGuidedSpellCast} from '../../spells/guidedSpellCasts.js';
import {recordGuidedSpellDecision} from '../../spells/guidedSpellPersistence.js';
import {recordControlledCantripAction} from '../../spells/controlledCantripPersistence.js';
import {getSpellBehavior} from '../../spells/spellBehaviorPresets.js';
export function levelOneSenseMemory(spellId='detect-magic'){
 const m=levelOneMemory(spellId),modeId=getSpellBehavior(m.spell).guidedModes.modes[0].id;
 const create=(extra={})=>createGuidedSpellCast({id:'sense-cast',spell:m.spell,source:{kind:'characters',id:'caster'},sourceToken:m.caster,resourceSelection:m.slot,requesterUid:'owner',castingStats:{sourceId:m.slot.castingSourceId,ability:m.slot.spellcastingAbility,modifier:m.slot.spellcastingModifier,saveDc:m.slot.spellSaveDc,attackBonus:m.slot.spellAttackBonus},declaration:{modeId,intent:'Sense the actual surroundings within the listed range and barriers.',targets:'The actual caster and its surroundings; secret facts remain private.'},context:{roomCode:m.deps.roomCode,mapId:'map',sceneId:m.caster.sceneId,floorId:m.caster.floorId},castingContext:{worldTime:m.read().worldTime,initiative:m.read().initiativeState},...extra});
 const pay=request=>m.pay(request||create());
 const activate=extra=>recordGuidedSpellDecision({...m.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'sense-cast',commandId:'activate-sense',outcome:'ongoing',summary:'The DM checked the actual caster, range and barriers. Concentration sense is active; no secret targets are disclosed.',reviewedRules:true,...extra});
 const observe=extra=>recordControlledCantripAction({...m.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'sense-cast',commandId:'observation-one',operation:spellId==='detect-magic'?'presence':'observe',summary:'The DM checked the actual surroundings and recorded only the safe shared result.',reviewedRules:true,...extra});
 return {...m,create,pay,activate,observe};
}
