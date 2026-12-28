import {activatedRiderMemory} from './activated-riders.mjs';
import {getDefaultSpellById} from '../../data/defaultSpells.js';
import {LEVEL_ONE_MOBILITY_PROFILES} from '../../data/levelOneMobilityProfiles.js';
import {createSpellOutcomeRequest} from '../../spells/spellOutcomes.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../../combat/characterCombatCommands.js';
import {applySpellOutcome} from '../../spells/spellOutcomePersistence.js';
import {mutateActorDocument} from '../../combat/actorDocumentMutation.js';
import {prepareSpellRiderTurnCastingGuard} from '../../combat/spellRiderTurnCasting.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../../combat/actionEconomy.js';
import {normalizeEffectInstance} from '../../effects/effectModel.js';

export function mobilityMemory({catalog=false,slotLevel=1}={}){
 const m=activatedRiderMemory(),original=getDefaultSpellById('jump'),spell=catalog?original:{...original,id:'custom-leap',name:'Custom leaping spell',behavior:{version:1,family:'movement',presets:['mobility-buff'],params:{mobility:LEVEL_ONE_MOBILITY_PROFILES.jump,maxTargets:1,targetLimit:{version:1}}}},source=m.read('characters','caster'),caster=m.read('tokens','caster-token'),target=m.read('tokens','target-token');
 source.magic.slots={1:4,2:2};source.magic.spellSources[0].selectedSpellIds.push(spell.id);source.magic.spellSources[0].spellStates[spell.id]={known:true,prepared:true};source.combat.spellOutcomes=[];m.read('characters','enemy').abilities={scores:{str:11}};
 const slot=getCharacterSpellSlotOptions(source,spell).find(row=>row.kind==='normal'&&row.level===slotLevel&&row.castingSourceId==='druid');if(!slot)throw Error('No actual movement-spell slot');
 const create=(extra={})=>createSpellOutcomeRequest({id:'jump-cast',spell,slot,casterToken:caster,tokens:[caster,target],target:{affectedTokens:[target]},mapId:'map',castingContext:{worldTime:m.read().worldTime,initiative:m.read().initiativeState},...extra});
 async function pay(request=create(),castingSpell=spell,selection=slot){return m.deps.runTransaction(m.deps.db,async tx=>{const ref='rooms/PROJECTILES/characters/caster',turnRef='rooms/PROJECTILES/combatTurns/caster-token',snap=await tx.get(ref),turn=await tx.get(turnRef),room=m.read(),before=snap.data(),after=mutateActorDocument(before,{actorId:'caster',context:{room},mutate:actor=>applyConfirmedSpellCast(actor,castingSpell,{...selection,outcomeRequest:request},{worldTime:room.worldTime})}),synced=synchronizeActionEconomy(turn.exists()?turn.data():{},room.initiativeState,caster.id),economy=applyActionEconomyCommand(hydrateActorSpellTurnState(synced,before.combat.spellTurnState,synced.turnKey),{type:'spell',resource:'action',spellLevel:selection.level,actorUid:'owner'});await prepareSpellRiderTurnCastingGuard(tx,{...m.deps,before,after,sourceActorId:'caster',token:caster,room});after.combat.spellTurnState=toActorSpellTurnState(economy);tx.update(ref,after);tx.set(turnRef,toCombatTurnDocument(economy));});}
 const apply=(extra={})=>applySpellOutcome({...m.applyDeps,requestId:'jump-cast',decisions:{[target.id]:{mobilityTouch:true,mobilityNote:'The actual selected creature is in physical touch range.'}},...extra}),effects=()=>[...m.store].filter(([path])=>path.startsWith('rooms/PROJECTILES/effects/')).map(([path,value])=>normalizeEffectInstance({...value,id:path.split('/').at(-1)}));
 return {...m,spell,slot,caster,target,create,pay,apply,effects};
}
