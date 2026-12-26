import {clearConcentrationForSpell} from './concentrationChecks.js';
import {optionalRollBonuses,validOptionalRollMetadata} from './optionalRollBonuses.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {validRollDieModifier} from './rollDiceModifiers.js';
const actorKey=token=>token?.spellForm?token.spellForm.originalActorKind+':'+token.spellForm.originalActorId:token?.linkedCharacterId?'characters:'+token.linkedCharacterId:token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
export function savingThrowConsumedEffectIds(effects=[],ability){
 const ids=[];
 for(const effect of effects){const spell=effect.spell||effect.timing?.spell;if(spell?.consumeOn!=='saving-throw-made')continue;
  if(spell.saveConsumptionVersion!==1||spell.saveConsumptionNeedsReview)throw Error('This saved one-use saving throw effect needs DM review before rolling.');
  if(effect.modifiers?.some(modifier=>validRollDieModifier(modifier)&&modifier.kind==='saving-throw-die'&&(!modifier.ability||modifier.ability===ability)))ids.push(effect.id);
 }
 if(ids.some(id=>typeof id!=='string'||!id||id.length>180||id.includes('/'))||new Set(ids).size>100)throw Error('Review the one-use saving throw effect identities.');
 return [...new Set(ids)];
}
// Callers share mutable read-phase entries, then write them once with their roll.
// Original and currently selected token aliases lose the consumed effect index.
export async function prepareSavingThrowConsumption(tx,{db,doc,roomCode,effects,ability,actors,tokens,capture,optionalRoll=null,rollKind='saving-throw'}){
 if(optionalRoll?.mode==='automatic-success'){if(optionalRoll.optionalBonus||optionalRoll.extraDice?.length)throw Error('An automatic success cannot spend roll bonuses.');return {ids:[],write(){}};}
 const metadata=optionalRoll?.optionalBonus,offered=optionalRollBonuses(effects,rollKind);
 if(!validOptionalRollMetadata(metadata,optionalRoll?.extraDice||[],rollKind))throw Error('Review the saved optional bonus choice.');
 if(metadata?.used.some(row=>{const current=offered.find(value=>value.effectId===row.effectId);return !current||['spellId','castId','sides','sourceActorKey','targetActorKey','createdAtMillis','concentrationStartedAtMillis'].some(key=>row[key]!==current[key]);}))throw Error('The optional bonus source changed before it could be consumed.');
 const optionalIds=metadata?.usedEffectIds||[],ids=[...new Set([...(rollKind==='saving-throw'?savingThrowConsumedEffectIds(effects,ability):[]),...optionalIds])],consumed=effects.filter(effect=>ids.includes(effect.id));
 for(const effect of consumed){
  if(optionalIds.includes(effect.id)){const key=effect.spell?.concentrationActorKey;if(!/^(characters|monsters):[^/]{1,180}$/.test(key||''))throw Error('Review the original concentrating caster for this one-use bonus.');
   if(!actors.has(key)){const split=key.indexOf(':'),kind=key.slice(0,split),id=key.slice(split+1),ref=doc(db,'rooms',roomCode,kind,id),snap=await tx.get(ref);if(!snap.exists())throw Error('The original bonus caster no longer exists.');actors.set(key,{ref,value:cloneFirestoreData(snap.data()),kind,id,revision:Number(snap.data().revision)||0,touched:false});}
   const source=actors.get(key);if(source.value.visibility==='dm')throw Error('Private roll bonuses need a private DM workflow.');const state=source.kind==='characters'?(source.value.combat||={}):(source.value.spellcasting||={});
   capture?.({exists:()=>true,data:()=>({...source.value,revision:source.revision})},{sourceKind:source.kind,sourceActorId:source.id});
   if(!clearConcentrationForSpell(state,effect.spell.id,effect.spell.concentrationStartedAtMillis))throw Error('The original bonus concentration changed. Review this roll again.');source.touched=true;optionalRoll.notes?.push('Using '+effect.name+' ended that spell and its original concentration.');
  }
  const key=effect.spell?.targetActorKey||(effect.targetCharacterId?'characters:'+effect.targetCharacterId:'');
  if(key&&!/^(characters|monsters):[^/]{1,180}$/.test(key))throw Error('A saving throw effect has an invalid creature link.');
  if(key&&!actors.has(key)){const split=key.indexOf(':'),kind=key.slice(0,split),id=key.slice(split+1),ref=doc(db,'rooms',roomCode,kind,id),snap=await tx.get(ref);if(snap.exists())actors.set(key,{ref,value:cloneFirestoreData(snap.data()),kind,id,revision:Number(snap.data().revision)||0,touched:false});}
  if(effect.targetTokenId&&!tokens.has(effect.targetTokenId)){const ref=doc(db,'rooms',roomCode,'tokens',effect.targetTokenId),snap=await tx.get(ref);if(snap.exists())tokens.set(effect.targetTokenId,{ref,value:{...cloneFirestoreData(snap.data()),id:effect.targetTokenId},touched:false});}
  const owner=actors.get(key);if(owner){capture?.({exists:()=>true,data:()=>({...owner.value,revision:owner.revision})},{sourceKind:owner.kind,sourceActorId:owner.id});const state=owner.kind==='characters'?(owner.value.combat||={}):(owner.value.spellcasting||={});state.effectConditions={...(state.effectConditions||{})};delete state.effectConditions[effect.id];if(state.spellHealingBlocks)delete state.spellHealingBlocks[effect.id];owner.touched=true;}
  for(const token of tokens.values())if(!key||actorKey(token.value)===key){if(token.value.effectConditions?.[effect.id]){delete token.value.effectConditions[effect.id];token.touched=true;}}
 }
 return {ids,write(){for(const id of ids)tx.delete(doc(db,'rooms',roomCode,'effects',id));}};
}
