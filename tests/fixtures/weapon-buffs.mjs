import {getSpellActionResource} from '../../spells/spellCastingRules.js';
import {activatedRiderMemory} from './activated-riders.mjs';
import {getDefaultSpellById} from '../../data/defaultSpells.js';
import {LEVEL_ONE_WEAPON_BUFF_PROFILES} from '../../data/levelOneWeaponBuffProfiles.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../../combat/characterCombatCommands.js';
import {createSpellOutcomeRequest} from '../../spells/spellOutcomes.js';
import {applySpellOutcome} from '../../spells/spellOutcomePersistence.js';
import {mutateActorDocument} from '../../combat/actorDocumentMutation.js';
import {prepareSpellRiderTurnCastingGuard} from '../../combat/spellRiderTurnCasting.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../../combat/actionEconomy.js';
import {normalizeEffectInstance} from '../../effects/effectModel.js';
export function weaponBuffMemory({slotLevel=1,catalog=false}={}){
 const m=activatedRiderMemory(),profile=LEVEL_ONE_WEAPON_BUFF_PROFILES['divine-favor'],spell=catalog?getDefaultSpellById('divine-favor'):{...getDefaultSpellById('divine-favor'),id:'custom-divine-favor',name:'Custom divine weapon bonus',behavior:{version:1,family:'buff-defense',presets:['weapon-buff'],params:{weaponBuff:profile,selfOnly:{version:1},targetLimit:{version:1},maxTargets:1}}},source=m.read('characters','caster'),caster=m.read('tokens','caster-token');
 source.level=5;source.abilities.scores.cha=16;source.magic={spellSourceModelVersion:3,slots:{1:4,2:2},spellSources:[{sourceId:'paladin',sourceType:'class',classId:'paladin',sourceName:'Paladin',spellcastingAbility:'cha',selectedSpellIds:[spell.id],spellStates:{[spell.id]:{known:true,prepared:true}}}]};source.combat.spellOutcomes=[];
 const slot=getCharacterSpellSlotOptions(source,spell).find(row=>row.kind==='normal'&&row.level===slotLevel&&row.castingSourceId==='paladin');if(!slot)throw Error('No canonical Paladin slot for the weapon bonus');
 const create=(extra={})=>createSpellOutcomeRequest({id:'weapon-buff-cast',spell,slot,casterToken:caster,tokens:[caster,m.target],target:{affectedTokens:[caster]},castingContext:{worldTime:m.read().worldTime,initiative:m.read().initiativeState,spellTurns:m.read().spellTurns},mapId:'map',...extra});
 async function pay(request=create(),castingSpell=spell,selection=slot){return m.deps.runTransaction(m.deps.db,async tx=>{const ref='rooms/PROJECTILES/characters/caster',turnRef='rooms/PROJECTILES/combatTurns/caster-token',snap=await tx.get(ref),turn=await tx.get(turnRef),room=m.read(),before=snap.data(),after=mutateActorDocument(before,{actorId:'caster',context:{room},mutate:actor=>applyConfirmedSpellCast(actor,castingSpell,{...selection,outcomeRequest:request},{worldTime:room.worldTime})}),synced=synchronizeActionEconomy(turn.exists()?turn.data():{},room.initiativeState,caster.id),economy=applyActionEconomyCommand(hydrateActorSpellTurnState(synced,before.combat.spellTurnState,synced.turnKey),{type:'spell',resource:getSpellActionResource(castingSpell),spellLevel:selection.level,actorUid:'owner'});await prepareSpellRiderTurnCastingGuard(tx,{...m.deps,before,after,sourceActorId:'caster',token:caster,room});after.combat.spellTurnState=toActorSpellTurnState(economy);tx.update(ref,after);tx.set(turnRef,toCombatTurnDocument(economy));});}
 const apply=extra=>applySpellOutcome({...m.applyDeps,requestId:'weapon-buff-cast',...extra}),effects=()=>[...m.store].filter(([path])=>path.startsWith('rooms/PROJECTILES/effects/')).map(([path,value])=>normalizeEffectInstance({...value,id:path.split('/').at(-1)}));
 return {...m,spell,slot,caster,create,pay,apply,effects};
}
