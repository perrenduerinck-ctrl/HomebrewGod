import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../../combat/actionEconomy.js';
import {commandDefense} from '../../spells/spellDefensePersistence.js';
import {levelOneMemory} from './level1-playability.mjs';
import {LEVEL_ONE_DEFENSE_PROFILES} from '../../data/levelOneDefenseProfiles.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../../combat/characterCombatCommands.js';
import {createSpellOutcomeRequest} from '../../spells/spellOutcomes.js';
import {applySpellOutcome} from '../../spells/spellOutcomePersistence.js';
import {mutateActorDocument} from '../../combat/actorDocumentMutation.js';
import {prepareSpellRiderTurnCastingGuard} from '../../combat/spellRiderTurnCasting.js';
import {normalizeEffectInstance} from '../../effects/effectModel.js';
export function levelOneDefenseMemory({catalog=false}={}){
 const f=levelOneMemory('mage-armor'),profile=LEVEL_ONE_DEFENSE_PROFILES['mage-armor'],spell=catalog?f.spell:{...f.spell,id:'custom-armor',name:'Custom armor',behavior:{version:1,family:'buff-defense',presets:['typed-defense'],params:{defense:profile,maxTargets:1,targetLimit:{version:1}}}},caster=f.read('characters','caster'),source=caster.magic.spellSources[0];source.selectedSpellIds=[spell.id];source.spellStates={[spell.id]:{known:true,prepared:true,spellbook:true}};const target=f.read('characters','enemy');target.abilities={scores:{dex:14}};target.combat.armorClass=12;f.read('tokens','target-token').armorClass=12;
 const slot=getCharacterSpellSlotOptions(caster,spell).find(row=>row.kind==='normal'&&row.level===1),create=(extra={})=>createSpellOutcomeRequest({id:'armor-cast',spell,slot,casterToken:f.caster,tokens:[f.caster,f.target],target:{affectedTokens:[f.target]},castingContext:{worldTime:f.read().worldTime,initiative:f.read().initiativeState},...extra});
 const pay=async(request=create())=>f.deps.runTransaction(f.deps.db,async tx=>{const ref='rooms/PROJECTILES/characters/caster',snapshot=await tx.get(ref),turnRef='rooms/PROJECTILES/combatTurns/caster-token',turn=await tx.get(turnRef),room=await tx.get('rooms/PROJECTILES'),before=snapshot.data(),after=mutateActorDocument(before,{actorId:'caster',context:{room:room.data()},mutate:actor=>applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:request},{worldTime:room.data().worldTime})});await prepareSpellRiderTurnCastingGuard(tx,{...f.deps,before,after,sourceActorId:'caster',token:f.caster,room:room.data()});const synced=synchronizeActionEconomy(turn.exists()?turn.data():{},room.data().initiativeState,f.caster.id),economy=applyActionEconomyCommand(hydrateActorSpellTurnState(synced,before.combat.spellTurnState,synced.turnKey),{type:'spell',resource:'action',spellLevel:1,actorUid:'owner'});after.combat.spellTurnState=toActorSpellTurnState(economy);tx.update(ref,after);tx.set(turnRef,toCombatTurnDocument(economy));});
 const choice=()=>({outcome:'automatic',defenseReviewed:true,defenseNote:'The actual willing public creature is in touch range, with no body armor. DM verified its ordinary base AC, Dexterity and current shield.',defenseFacts:{willing:true,touching:true,wearingArmor:false,normalBaseAc:12,dexterityModifier:2,shieldBonus:0}});
 const apply=extra=>applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'armor-cast',decisions:{'target-token':choice()},...extra});
 const effects=()=>[...f.store].filter(([path])=>path.startsWith('rooms/PROJECTILES/effects/')).map(([path,value])=>normalizeEffectInstance({...value,id:path.split('/').at(-1)}));
 const command=(extra={})=>commandDefense({...f.deps,sourceKind:'characters',sourceActorId:'caster',eventId:f.read().spellDefenseEvents?.[0]?.id,commandId:'defense-end',operation:'end',ending:{cause:'dispel',note:'The DM recorded the actual original defense ending.'},...extra});
 return {...f,spell,slot,create,pay,choice,apply,effects,command};
}
