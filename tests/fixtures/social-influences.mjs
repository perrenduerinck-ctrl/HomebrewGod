import {activatedRiderMemory} from './activated-riders.mjs';
import {getDefaultSpellById} from '../../data/defaultSpells.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../../combat/characterCombatCommands.js';
import {mutateActorDocument} from '../../combat/actorDocumentMutation.js';
import {createGuidedSpellCast} from '../../spells/guidedSpellCasts.js';
import {recordGuidedSpellDecision} from '../../spells/guidedSpellPersistence.js';
import {prepareSocialCastingGuard} from '../../spells/spellSocialInfluence.js';
import {commandSocialInfluence} from '../../spells/socialInfluencePersistence.js';

export function socialInfluenceMemory(){
 const m=activatedRiderMemory(),spell=getDefaultSpellById('friends'),source=m.read('characters','caster'),caster=m.read('tokens','caster-token'),recipient=m.read('tokens','target-token');
 source.magic.spellSources[1].selectedSpellIds.push(spell.id);source.magic.spellSources[1].spellStates[spell.id]={known:true,prepared:true};
 const slot=getCharacterSpellSlotOptions(source,spell).find(row=>row.castingSourceId==='warlock');
 const create=(extra={})=>createGuidedSpellCast({id:'friends-cast',spell,source:{kind:'characters',id:'caster'},sourceToken:caster,requesterUid:'owner',resourceSelection:slot,castingStats:{sourceId:slot.castingSourceId,ability:slot.spellcastingAbility,modifier:slot.spellcastingModifier,attackBonus:slot.spellAttackBonus,saveDc:slot.spellSaveDc},targets:[recipient],declaration:{intent:'Speak with this nonhostile creature and request assistance.',targets:'The reviewed creature on the map.',nonhostileConfirmed:true},context:{roomCode:'PROJECTILES',mapId:'map',sceneId:caster.sceneId,floorId:caster.floorId},castingContext:{worldTime:m.read().worldTime,initiative:m.read().initiativeState},...extra});
 async function pay(request=create()){
  return m.deps.runTransaction(m.deps.db,async tx=>{
   const ref='rooms/PROJECTILES/characters/caster',snap=await tx.get(ref),room=await tx.get('rooms/PROJECTILES'),before=snap.data(),after=mutateActorDocument(before,{actorId:'caster',context:{room:room.data()},mutate:actor=>applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:request},{worldTime:room.data().worldTime})});
   await prepareSocialCastingGuard(tx,{...m.deps,before,after});tx.update(ref,after);return after;
  });
 }
 const decision=extra=>recordGuidedSpellDecision({...m.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'friends-cast',commandId:'activate-friends',outcome:'ongoing',summary:'The recipient is not hostile; the declared one-minute influence is active.',reviewedRules:true,...extra});
 const command=extra=>commandSocialInfluence({...m.deps,eventId:'social-friends-cast',sourceKind:'characters',sourceActorId:'caster',operation:'check',commandId:'social-check',check:{description:'Persuade this creature to provide directions.',bonus:6,dc:15},...extra});
 return {...m,spell,slot,caster,recipient,create,pay,decision,command};
}
