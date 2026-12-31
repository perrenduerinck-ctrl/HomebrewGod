import {weaponDamageMemory} from './weapon-hit-damage.mjs';
import {getDefaultSpellById} from '../../data/defaultSpells.js';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../../combat/characterCombatCommands.js';
import {createSpellOutcomeRequest} from '../../spells/spellOutcomes.js';
import {prepareSpellRiderTurnCastingGuard} from '../../combat/spellRiderTurnCasting.js';
import {mutateActorDocument} from '../../combat/actorDocumentMutation.js';
import {applySpellOutcome} from '../../spells/spellOutcomePersistence.js';
import {advanceSpellTurns} from '../../combat/spellTurnClock.js';
import {cloneFirestoreData} from '../../shared/firestoreData.js';
export function activatedRiderMemory({weaponDamageOptions={}}={}){
 const m=weaponDamageMemory(weaponDamageOptions),spell=getDefaultSpellById('true-strike'),source=m.source,room=m.read(),caster=m.read('tokens','caster-token'),target=m.read('tokens','target-token');
 source.magic.spellSources[1].selectedSpellIds.push(spell.id);source.magic.spellSources[1].spellStates[spell.id]={known:true,prepared:true};source.combat.spellOutcomes=[];
 const order=[caster,target].map(token=>({tokenId:token.id}));room.initiativeState={combatActive:true,currentCombatantId:caster.id,turnCounter:0,roundNumber:1,initiativeOrder:order};room.spellTurns=advanceSpellTurns(null,{},room.initiativeState,{toToken:caster,participants:{'caster-token':'characters:caster','target-token':'characters:enemy'}});
 const slot=getCharacterSpellSlotOptions(source,spell).find(row=>row.castingSourceId==='warlock');
 const create=(extra={})=>createSpellOutcomeRequest({id:'true-strike-cast',spell,slot,casterToken:caster,tokens:[caster,target],target:{affectedTokens:[target]},castingContext:{worldTime:room.worldTime,initiative:room.initiativeState,spellTurns:room.spellTurns},mapId:'map',random:()=>.5,...extra});
 async function pay(request=create()){return m.deps.runTransaction(m.deps.db,async tx=>{const ref='rooms/PROJECTILES/characters/caster',snap=await tx.get(ref),roomSnap=await tx.get('rooms/PROJECTILES'),before=snap.data(),after=mutateActorDocument(before,{actorId:'caster',context:{room:roomSnap.data()},mutate:actor=>applyConfirmedSpellCast(actor,spell,{...slot,outcomeRequest:request},{worldTime:roomSnap.data().worldTime})});await prepareSpellRiderTurnCastingGuard(tx,{...m.deps,before,after,sourceActorId:'caster',token:caster,room:roomSnap.data()});tx.update(ref,after);});}
 async function apply(extra={}){return applySpellOutcome({...m.applyDeps,requestId:'true-strike-cast',...extra});}
 function nextTurn(tokenId){const room=m.read(),before=cloneFirestoreData(room.initiativeState),next={...before,currentCombatantId:tokenId,turnCounter:before.turnCounter+1},from={...m.read('tokens',before.currentCombatantId),id:before.currentCombatantId},to={...m.read('tokens',tokenId),id:tokenId};room.spellTurns=advanceSpellTurns(room.spellTurns,before,next,{fromToken:from,toToken:to});room.initiativeState=next;}
 return {...m,spell,slot,caster,target,create,pay,apply,nextTurn,effectId:'spell-true-strike-cast-0-first-next-turn-attack'};
}
