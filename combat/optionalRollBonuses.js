import {validOptionalBonusProfile} from '../spells/spellOptionalBonus.js';
import {getRollDiceModifiers,validRecordedRollDice,resolveRollDice} from './rollDiceModifiers.js';
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const canonical=value=>JSON.stringify(value,(_key,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
export function optionalRollBonuses(effects=[],kind){
 const candidates=[];
 for(const effect of effects){
  const spell=effect.spell||effect.timing?.spell;
  if(spell?.optionalBonus===undefined&&!spell?.optionalBonusNeedsReview)continue;
  if(!validOptionalBonusProfile(spell.optionalBonus)||spell.optionalBonusNeedsReview)throw Error('A saved one-use roll bonus needs DM review.');
  if(spell.optionalBonus.kind!==kind)continue;
  candidates.push({...effect,modifiers:[{kind:kind+'-die',mode:'bonus',value:spell.optionalBonus.die}]});
 }
 const selected=getRollDiceModifiers(candidates,kind+'-die');
 if(selected.length>8)throw Error('Review the active one-use bonuses before rolling.');
 return selected.map(row=>{
  const effect=candidates.find(effect=>effect.id===row.effectId),spell=effect.spell||effect.timing.spell;
  return {...row,castId:spell.castId||'',createdAtMillis:effect.createdAtMillis,sourceActorKey:spell.concentrationActorKey||'',targetActorKey:spell.targetActorKey||'',concentrationStartedAtMillis:spell.concentrationStartedAtMillis||0};
 });
}
export function optionalRollPreview({kind,ability,bonus,dc=null,mode='normal',bonusDice=[],optionalBonuses=[],notes=[],externalTotal}){
 return {version:1,kind,ability,bonus,dc,mode,bonusDice,optionalBonuses,notes,...(externalTotal!==undefined?{externalTotal}:{})};
}
export function resolveOptionalRollChoice(preview,choice){
 const signature=canonical(preview),offers=preview.optionalBonuses||[];
 if(!offers.length){if(choice)throw Error('The optional bonus ended or the roll context changed. Review this roll again.');return null;}
 const missing=()=>Object.assign(Error('Choose whether to use a one-use bonus before recording this roll.'),{code:'optional-roll-choice-required',optionalRollPreview:preview});
 if(!choice)throw missing();
 if(choice.version!==1||choice.context!==signature)throw Object.assign(missing(),{message:'The roll context changed. Review the saved preview before recording it.'});
 if(!['before-roll','after-roll','declined'].includes(choice.timing)||!Array.isArray(choice.usedEffectIds)||choice.usedEffectIds.length>8||
    new Set(choice.usedEffectIds).size!==choice.usedEffectIds.length||choice.usedEffectIds.some(value=>!id(value)||!offers.some(row=>row.effectId===value))||
    (choice.usedEffectIds.length===0)!==(choice.timing==='declined')||!Array.isArray(choice.dice)||choice.dice.length!==(preview.mode==='external'?0:2)||choice.dice.some(value=>!Number.isInteger(value)||value<1||value>20)||preview.mode==='external'&&choice.timing==='before-roll')throw Error('Review the chosen optional bonus and saved dice.');
 const used=offers.filter(row=>choice.usedEffectIds.includes(row.effectId)),descriptors=[...preview.bonusDice,...used];
 resolveRollDice(descriptors,choice.extraDice);
 const extraDice=choice.extraDice.map(({effectId,spellId,name,kind,sides,sign,roll})=>({effectId,spellId,name,kind,sides,sign,roll}));
 return {dice:[...choice.dice],extraDice,metadata:{version:1,timing:choice.timing,offeredEffectIds:offers.map(row=>row.effectId),usedEffectIds:used.map(row=>row.effectId),used:used.map(row=>({...row,roll:choice.extraDice.find(die=>die.effectId===row.effectId).roll}))}};
}
export function validOptionalRollMetadata(value,extraDice=[],kind='saving-throw'){
 if(value===undefined)return true;
 if(!value||Object.keys(value).some(key=>!['version','timing','offeredEffectIds','usedEffectIds','used'].includes(key))||value.version!==1||
   !['before-roll','after-roll','declined'].includes(value.timing)||!Array.isArray(value.offeredEffectIds)||value.offeredEffectIds.length<1||value.offeredEffectIds.length>8||
   value.offeredEffectIds.some(row=>!id(row))||new Set(value.offeredEffectIds).size!==value.offeredEffectIds.length||
   !Array.isArray(value.usedEffectIds)||new Set(value.usedEffectIds).size!==value.usedEffectIds.length||value.usedEffectIds.some(row=>!value.offeredEffectIds.includes(row))||
   !Array.isArray(value.used)||value.used.length!==value.usedEffectIds.length||(value.usedEffectIds.length===0)!==(value.timing==='declined'))return false;
 return value.used.every((row,i)=>row&&Object.keys(row).every(key=>['effectId','spellId','name','kind','sides','sign','castId','createdAtMillis','sourceActorKey','targetActorKey','concentrationStartedAtMillis','roll'].includes(key))&&row.effectId===value.usedEffectIds[i]&&row.kind===kind+'-die'&&row.sign===1&&validRecordedRollDice([row],kind+'-die')&&
  typeof row.castId==='string'&&row.castId.length<=180&&Number.isFinite(row.createdAtMillis)&&row.createdAtMillis>=0&&
  typeof row.sourceActorKey==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(row.sourceActorKey)&&
  typeof row.targetActorKey==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(row.targetActorKey)&&Number.isFinite(row.concentrationStartedAtMillis)&&row.concentrationStartedAtMillis>=0&&
  extraDice.some(die=>die.effectId===row.effectId&&die.spellId===row.spellId&&die.kind===row.kind&&die.sides===row.sides&&die.sign===row.sign&&die.roll===row.roll));
}
export const optionalRollSignature=canonical;
