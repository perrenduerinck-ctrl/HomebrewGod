import {activatedRiderMemory} from './activated-riders.mjs';
import {getDefaultSpellById} from '../../data/defaultSpells.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../../combat/characterCombatCommands.js';
import {createGuidedSpellCast} from '../../spells/guidedSpellCasts.js';
import {recordGuidedSpellDecision} from '../../spells/guidedSpellPersistence.js';
import {recordControlledCantripAction} from '../../spells/controlledCantripPersistence.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../../combat/actionEconomy.js';
export function controlledCantripMemory(spellId='mage-hand',{modeId='',level=null}={}){
 const m=activatedRiderMemory(),spell=getDefaultSpellById(spellId),source=m.read('characters','caster'),caster=m.read('tokens','caster-token');
 if(level!==null)source.level=level;
 source.magic.spellSources[1].selectedSpellIds.push(spell.id);source.magic.spellSources[1].spellStates[spell.id]={known:true,prepared:true};
 const slot=getCharacterSpellSlotOptions(source,spell).find(row=>row.castingSourceId==='warlock');
 const create=(extra={})=>createGuidedSpellCast({id:'controlled-cast',spell,source:{kind:'characters',id:'caster'},sourceToken:caster,requesterUid:'owner',resourceSelection:slot,castingStats:{sourceId:slot.castingSourceId,ability:slot.spellcastingAbility,modifier:slot.spellcastingModifier,attackBonus:slot.spellAttackBonus,saveDc:slot.spellSaveDc},declaration:{modeId:modeId||(spellId==='produce-flame'?'held-flame':spellId==='mage-hand'?'hand':spellId==='light'?'object-light':'lights'),intent:'Create the named effect at the actual mapped doorway.',targets:'Doorway object / location at map center.',point:{x:50,y:50}},context:{roomCode:'PROJECTILES',mapId:'map',sceneId:caster.sceneId,floorId:caster.floorId},castingContext:{worldTime:m.read().worldTime,initiative:m.read().initiativeState},...extra});
 async function pay(request=create()){return m.deps.runTransaction(m.deps.db,async tx=>{const ref='rooms/PROJECTILES/characters/caster',snap=await tx.get(ref),room=m.read(),actor=applyConfirmedSpellCast(snap.data(),spell,{...slot,outcomeRequest:request},{worldTime:room.worldTime}),turnRef='rooms/PROJECTILES/combatTurns/caster-token',turn=await tx.get(turnRef),synced=synchronizeActionEconomy(turn.exists()?turn.data():{},room.initiativeState,caster.id),economy=applyActionEconomyCommand(hydrateActorSpellTurnState(synced,actor.combat.spellTurnState,synced.turnKey),{type:'spell',resource:'action',spellLevel:0,actorUid:'owner'});actor.combat.spellTurnState=toActorSpellTurnState(economy);tx.update(ref,actor);tx.set(turnRef,toCombatTurnDocument(economy));});}
 const activate=(extra={})=>recordGuidedSpellDecision({...m.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'controlled-cast',commandId:'activate-control',outcome:'ongoing',summary:'The DM applied the light or hand marker to the actual doorway, checked all limits and recorded its initial location.',reviewedRules:true,...extra});
 const command=extra=>recordControlledCantripAction({...m.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'controlled-cast',commandId:'control-one',operation:spellId==='produce-flame'?'hurl':spellId==='mage-hand'?'control':spellId==='light'?'object-update':'move',summary:'The DM moved the actual map marker from the doorway to the adjacent table, within the spell limits.',reviewedRules:true,...extra});
 return {...m,spell,slot,create,pay,activate,command};
}
