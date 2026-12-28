import {activatedRiderMemory} from './activated-riders.mjs';
import {getDefaultSpellById} from '../../data/defaultSpells.js';
import {createSpellOutcomeRequest,queueSpellOutcome} from '../../spells/spellOutcomes.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../../combat/characterCombatCommands.js';
import {applySpellOutcome} from '../../spells/spellOutcomePersistence.js';
import {mutateActorDocument} from '../../combat/actorDocumentMutation.js';
import {prepareSpellRiderTurnCastingGuard} from '../../combat/spellRiderTurnCasting.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../../combat/actionEconomy.js';
import {normalizeEffectInstance} from '../../effects/effectModel.js';

export const retaliationHpProfile={version:2,amountSource:'temporary-hp-or-legacy-healing',expireWithEffect:true,retaliation:{version:1,trigger:'melee-hit',damageType:'cold',amountSource:'grant-maximum'}};
export function retaliationSpell({catalog=false}={}){
 const spell=getDefaultSpellById('armor-of-agathys');
 return catalog?spell:{...spell,id:'custom-agathys',name:'Custom icy armor',behavior:{version:1,presets:['temporary-hp'],params:{temporaryHp:retaliationHpProfile,selfOnly:{version:1},maxTargets:1}}};
}

export function temporaryHpRetaliationMemory({slotLevel=1,catalog=false}={}){
 const m=activatedRiderMemory(),spell=retaliationSpell({catalog}),source=m.read('characters','caster'),caster=m.read('tokens','caster-token');
 source.magic.slots={1:4,2:2};source.magic.spellSources[1].selectedSpellIds.push(spell.id);source.magic.spellSources[1].spellStates[spell.id]={known:true,prepared:true};source.combat.spellOutcomes=[];
 const slot=getCharacterSpellSlotOptions(source,spell).find(row=>row.level===slotLevel&&row.kind==='normal'&&row.castingSourceId==='warlock');
 if(!slot)throw Error('No selected spell slot');
 const create=(extra={})=>createSpellOutcomeRequest({id:'icy-armor',spell,slot,casterToken:caster,tokens:[caster,m.target],target:{affectedTokens:[caster]},mapId:'map',castingContext:{worldTime:m.read().worldTime,initiative:m.read().initiativeState},...extra});
 async function pay(request=create(),castingSpell=spell,selection=slot){return m.deps.runTransaction(m.deps.db,async tx=>{
  const ref='rooms/PROJECTILES/characters/caster',turnRef='rooms/PROJECTILES/combatTurns/caster-token',snap=await tx.get(ref),turn=await tx.get(turnRef),room=m.read(),before=snap.data(),after=mutateActorDocument(before,{actorId:'caster',context:{room},mutate:actor=>applyConfirmedSpellCast(actor,castingSpell,{...selection,outcomeRequest:request},{worldTime:room.worldTime})}),synced=synchronizeActionEconomy(turn.exists()?turn.data():{},room.initiativeState,caster.id),economy=applyActionEconomyCommand(hydrateActorSpellTurnState(synced,before.combat.spellTurnState,synced.turnKey),{type:'spell',resource:'action',spellLevel:selection.level,actorUid:'owner'});
  await prepareSpellRiderTurnCastingGuard(tx,{...m.deps,before,after,sourceActorId:'caster',token:caster,room});after.combat.spellTurnState=toActorSpellTurnState(economy);tx.update(ref,after);tx.set(turnRef,toCombatTurnDocument(economy));
 });}
 function attack({id='enemy-hit',type='melee',damage='7',units=0}={}){
  const spell={id:'actual-melee-hit',name:'Actual creature attack',level:0,range:'5 feet',castingTime:'1 action',duration:'Instantaneous',attackType:type,damage:[{dice:damage,damageType:'slashing'}],behavior:{version:1,presets:['attack-damage'],params:{maxTargets:1}}};
  const request=createSpellOutcomeRequest({id,spell,slot:{level:0,spellAttackBonus:5},casterToken:m.target,tokens:[caster],target:{affectedTokens:[caster]},castingContext:{worldTime:m.read().worldTime},mapId:'map'});
  if(units){request.units=Array.from({length:units},(_,index)=>({id:'hit-'+index,targetId:caster.id,damage:structuredClone(request.damage)}));request.damage=[];}
  queueSpellOutcome(m.read('characters','enemy'),request);return request;
 }
 const apply=extra=>applySpellOutcome({...m.applyDeps,requestId:'icy-armor',...extra}),hit=(request,decisions)=>applySpellOutcome({...m.applyDeps,sourceActorId:'enemy',requestId:request.id,decisions:decisions||Object.fromEntries((request.units.length?request.units:[{id:caster.id}]).map(row=>[row.id,{outcome:'hit',attackReviewNote:'Actual melee hit confirmed by the DM.'}]))});
 const effects=()=>[...m.store].filter(([path])=>path.startsWith('rooms/PROJECTILES/effects/')).map(([path,value])=>normalizeEffectInstance({...value,id:path.split('/').at(-1)}));
 return {...m,spell,slot,caster,create,pay,apply,attack,hit,effects};
}
