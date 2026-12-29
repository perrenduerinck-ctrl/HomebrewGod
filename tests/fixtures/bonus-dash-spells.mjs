import {activatedRiderMemory} from './activated-riders.mjs';
import {getDefaultSpellById} from '../../data/defaultSpells.js';
import {LEVEL_ONE_MOBILITY_PROFILES} from '../../data/levelOneMobilityProfiles.js';
import {createSpellOutcomeRequest} from '../../spells/spellOutcomes.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../../combat/characterCombatCommands.js';
import {mutateActorDocument} from '../../combat/actorDocumentMutation.js';
import {prepareSpellRiderTurnCastingGuard} from '../../combat/spellRiderTurnCasting.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../../combat/actionEconomy.js';
import {applySpellOutcome} from '../../spells/spellOutcomePersistence.js';
import {normalizeEffectInstance} from '../../effects/effectModel.js';
export function bonusDashMemory({slotLevel=1,catalog=false}={}){
 const f=activatedRiderMemory(),original=getDefaultSpellById('expeditious-retreat'),spell=catalog?original:{...original,id:'custom-rapid-movement',name:'Custom rapid movement',behavior:{version:1,family:'movement',presets:['mobility-buff'],params:{mobility:LEVEL_ONE_MOBILITY_PROFILES['expeditious-retreat'],maxTargets:1,targetLimit:{version:1},selfOnly:{version:1}}}},source=f.read('characters','caster'),caster=f.read('tokens','caster-token');caster.movementSpeed=30;source.magic.slots={1:4,2:2};source.magic.spellSources=[{sourceId:'wizard',sourceType:'class',classId:'wizard',sourceName:'Wizard',spellcastingAbility:'int',selectedSpellIds:[spell.id],spellStates:{[spell.id]:{known:true,prepared:true}}}];source.combat.spellOutcomes=[];
 const slot=getCharacterSpellSlotOptions(source,spell).find(row=>row.kind==='normal'&&row.level===slotLevel&&row.castingSourceId==='wizard');if(!slot)throw Error('No actual bonus-Dash spell slot');
 const create=()=>createSpellOutcomeRequest({id:'expeditious-cast',spell,slot,casterToken:caster,tokens:[caster],target:{affectedTokens:[caster]},mapId:'map',castingContext:{worldTime:f.read().worldTime,initiative:f.read().initiativeState}});
 async function pay(request=create()){return f.deps.runTransaction(f.deps.db,async tx=>{const ref='rooms/PROJECTILES/characters/caster',turnRef='rooms/PROJECTILES/combatTurns/caster-token',snap=await tx.get(ref),turn=await tx.get(turnRef),room=f.read(),before=snap.data(),after=mutateActorDocument(before,{actorId:'caster',context:{room},mutate:actor=>applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:request},{worldTime:room.worldTime})}),synced=synchronizeActionEconomy(turn.exists()?turn.data():{},room.initiativeState,caster.id),economy=applyActionEconomyCommand(hydrateActorSpellTurnState(synced,before.combat.spellTurnState,synced.turnKey),{type:'spell',resource:'bonus',spellLevel:slot.level,actorUid:'owner'});await prepareSpellRiderTurnCastingGuard(tx,{...f.deps,before,after,sourceActorId:'caster',token:caster,room});after.combat.spellTurnState=toActorSpellTurnState(economy);tx.update(ref,after);tx.set(turnRef,toCombatTurnDocument(economy));});}
 return {...f,spell,slot,caster,create,pay,apply:extra=>applySpellOutcome({...f.applyDeps,requestId:'expeditious-cast',...extra}),effects:()=>[...f.store].filter(([path])=>path.startsWith('rooms/PROJECTILES/effects/')).map(([path,value])=>normalizeEffectInstance({...value,id:path.split('/').at(-1)}))};
}
