import {prepareLinkedTargetCastingGuard} from '../../spells/spellLinkedTargets.js';
import {prepareSpellTerrainCastingGuard} from '../../spells/spellTerrain.js';
import {getSpellActionResource} from '../../spells/spellCastingRules.js';
import {prepareSpellRiderTurnCastingGuard} from '../../combat/spellRiderTurnCasting.js';
import {activatedRiderMemory} from './activated-riders.mjs';
import {getDefaultSpellById} from '../../data/defaultSpells.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../../combat/characterCombatCommands.js';
import {createSpellOutcomeRequest} from '../../spells/spellOutcomes.js';
import {mutateActorDocument} from '../../combat/actorDocumentMutation.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../../combat/actionEconomy.js';
export function levelOneMemory(spellId,{slotLevel=1}={}){
 const m=activatedRiderMemory(),source=m.read('characters','caster'),target=m.read('tokens','target-token'),caster=m.read('tokens','caster-token'),spell=getDefaultSpellById(spellId),cleric=['cure-wounds','healing-word','inflict-wounds','guiding-bolt','detect-evil-and-good','detect-poison-and-disease','bane','bless','shield-of-faith','create-or-destroy-water','purify-food-and-drink'].includes(spellId),classId=cleric?'cleric':spellId==='animal-friendship'?'druid':['arms-of-hadar','hellish-rebuke'].includes(spellId)?'warlock':spellId==='dissonant-whispers'?'bard':'wizard',ability=cleric||spellId==='animal-friendship'?'wis':['arms-of-hadar','hellish-rebuke','dissonant-whispers'].includes(spellId)?'cha':'int';
 source.level=5;source.abilities.scores.int=16;source.magic={spellSourceModelVersion:3,slots:{1:4,2:3},spellSources:[{sourceId:classId,sourceType:'class',classId,sourceName:classId,spellcastingAbility:ability,selectedSpellIds:[spellId],spellStates:{[spellId]:{known:true,prepared:true}}}]};source.combat.spellOutcomes=[];
 const victim=m.read('characters','enemy');victim.creatureType='humanoid';victim.combat.currentHp=10;victim.combat.maxHp=30;
 const slot=getCharacterSpellSlotOptions(source,spell).find(row=>row.kind==='normal'&&row.level===slotLevel&&row.castingSourceId===classId);
 if(!slot)throw Error('No canonical '+classId+' level-'+slotLevel+' option for '+spellId);
 const create=(extra={})=>createSpellOutcomeRequest({id:'level1-cast',spell,slot,casterToken:caster,tokens:[caster,target],target:{affectedTokens:[target],...(spellId==='magic-missile'?{projectiles:Array.from({length:slotLevel+2},()=>({targetId:target.id,damage:'1d4 + 1 force',label:'Dart'}))}:{})},characterLevel:5,castingContext:{worldTime:m.read().worldTime,initiative:m.read().initiativeState,spellTurns:m.read().spellTurns},mapId:'map',random:()=>.5,...extra});
 async function pay(request=create()){
  return m.deps.runTransaction(m.deps.db,async tx=>{const ref='rooms/PROJECTILES/characters/caster',turnRef='rooms/PROJECTILES/combatTurns/caster-token',snap=await tx.get(ref),turn=await tx.get(turnRef),room=m.read(),before=snap.data(),after=mutateActorDocument(before,{actorId:'caster',context:{room},mutate:actor=>applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:request},{worldTime:room.worldTime})}),synced=synchronizeActionEconomy(turn.exists()?turn.data():{},room.initiativeState,caster.id),economy=applyActionEconomyCommand(hydrateActorSpellTurnState(synced,before.combat.spellTurnState,synced.turnKey),{type:'spell',resource:getSpellActionResource(spell),spellLevel:slotLevel,actorUid:'owner'});await prepareLinkedTargetCastingGuard(tx,{...m.deps,before,after,sourceActorId:'caster',sourceTokenId:caster.id,room});prepareSpellTerrainCastingGuard(before,after,{sourceActorId:'caster',token:caster,room});await prepareSpellRiderTurnCastingGuard(tx,{...m.deps,before,after,sourceActorId:'caster',token:caster,room});after.combat.spellTurnState=toActorSpellTurnState(economy);tx.update(ref,after);tx.set(turnRef,toCombatTurnDocument(economy));});
 }
 return {...m,spell,slot,caster,target,create,pay};
}
