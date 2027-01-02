import {LEVEL_ONE_TURN_BUFF_PROFILES} from '../data/levelOneTurnBuffProfiles.js';
const canonical=value=>JSON.stringify(value,(_key,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const actor=v=>typeof v==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(v);
const exact=(v,keys)=>Boolean(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)));
export function validTurnBuffProfile(value){return Boolean(value&&Object.values(LEVEL_ONE_TURN_BUFF_PROFILES).some(profile=>canonical(profile)===canonical(value)));}
export function validTurnBuffDefinition(spell,profile){
 return Boolean(validTurnBuffProfile(profile)&&canonical(LEVEL_ONE_TURN_BUFF_PROFILES[spell?.id])===canonical(profile)&&spell.level===1&&spell.mechanicsEdition==='2014'&&/^1 action$/i.test(spell.castingTime||'')&&!spell.attackType&&!spell.saveAbility&&!spell.ritual&&spell.concentration===true&&spell.targeting?.range?.type==='touch'&&spell.targeting?.target?.type==='creature'&&spell.targeting.area===null&&spell.targeting.duration?.type==='timed'&&spell.targeting.duration.amount===1&&spell.targeting.duration.unit==='minute'&&spell.targeting.duration.concentration===true&&!spell.damage?.length&&!spell.healing?.length&&!spell.conditions?.length&&!spell.summonForms?.length&&!spell.temporaryHp&&!Object.keys(spell.temporaryHpBySlotLevel||{}).length);
}
export function turnBuffTargetMaximum(profile,slotLevel){if(!validTurnBuffProfile(profile)||!Number.isInteger(slotLevel)||slotLevel<1||slotLevel>9)throw Error('Choose the original turn-buff profile and paid spell level.');return profile.targetsPerSlot*slotLevel;}
const fields=['version','profile','spellId','castId','sourceActorKey','sourceTokenId','targetActorKey','targetTokenId','slotLevel','castingModifier','amount','startedAtWorldTime','expiresAtWorldTime','concentrationStartedAtMillis','willingAtCasting','touchingAtCasting'];
export function validTurnBuffCapture(cap){
 return exact(cap,fields)&&cap.version===1&&cap.spellId==='heroism'&&validTurnBuffProfile(cap.profile)&&id(cap.castId)&&[cap.sourceActorKey,cap.targetActorKey].every(actor)&&[cap.sourceTokenId,cap.targetTokenId].every(id)&&Number.isInteger(cap.slotLevel)&&cap.slotLevel>=1&&cap.slotLevel<=9&&Number.isInteger(cap.castingModifier)&&Math.abs(cap.castingModifier)<=100&&cap.amount===Math.max(0,cap.castingModifier)&&Number.isFinite(cap.startedAtWorldTime)&&cap.startedAtWorldTime>=0&&cap.startedAtWorldTime<=Number.MAX_SAFE_INTEGER-cap.profile.durationSeconds&&cap.expiresAtWorldTime===cap.startedAtWorldTime+cap.profile.durationSeconds&&Number.isSafeInteger(cap.concentrationStartedAtMillis)&&cap.concentrationStartedAtMillis>0&&cap.willingAtCasting===true&&cap.touchingAtCasting===true;
}
export function captureTurnBuff(value){
 const profile=value?.profile,cap={version:1,...Object.fromEntries(fields.filter(k=>!['version','amount','expiresAtWorldTime'].includes(k)).map(k=>[k,value?.[k]])),amount:Math.max(0,value?.castingModifier),expiresAtWorldTime:value?.startedAtWorldTime+profile?.durationSeconds};
 if(!validTurnBuffCapture(cap))throw Error('Review the original willing touch recipient, paid slot, casting modifier, concentration and turn-buff deadline.');return structuredClone(cap);
}
export function assertTurnBuffActive(cap,{targetActorKey,targetTokenId,worldTime,concentration}={}){
 if(!validTurnBuffCapture(cap)||targetActorKey!==cap.targetActorKey||!id(targetTokenId)||targetActorKey.startsWith('monsters:')&&targetTokenId!==cap.targetTokenId)throw Error('Use the original turn-buff recipient and actual physical creature.');
 if(!Number.isFinite(worldTime)||worldTime<cap.startedAtWorldTime||worldTime>=cap.expiresAtWorldTime)throw Error('The original turn-buff duration ended or needs a clock review.');
 if(concentration?.spellId!==cap.spellId||concentration.startedAtMillis!==cap.concentrationStartedAtMillis)throw Error('The original turn-buff concentration ended.');return cap;
}
export function normalizeTurnBuffMetadata(spell={}){
 if(spell.turnBuff===undefined&&!spell.turnBuffNeedsReview)return{};
 return validTurnBuffCapture(spell.turnBuff)&&!spell.turnBuffNeedsReview?{turnBuff:structuredClone(spell.turnBuff)}:{turnBuff:null,turnBuffNeedsReview:true};
}

// Callers supply only currently active Effects after the usual duration and
// concentration checks. Character aliases are one creature; monster copies are not.
export function turnBuffConditionImmunities(effects=[],{targetActorKey='',tokenId=''}={}){
 const immune=new Set();for(const effect of effects){const spell=effect?.spell||effect?.timing?.spell||{};if(spell.turnBuff===undefined&&!spell.turnBuffNeedsReview)continue;const cap=spell.turnBuff;
  if(spell.turnBuffNeedsReview||!validTurnBuffCapture(cap)||effect.type!=='buff'||effect.sourceId!==cap.sourceTokenId||effect.targetTokenId!==cap.targetTokenId||spell.id!==cap.spellId||spell.castId!==cap.castId||spell.sourceActorKey!==cap.sourceActorKey||spell.targetActorKey!==cap.targetActorKey||spell.concentrationActorKey!==cap.sourceActorKey||spell.concentrationStartedAtMillis!==cap.concentrationStartedAtMillis||effect.duration?.mode!=='world-time'||effect.duration.expiresAtWorldTime!==cap.expiresAtWorldTime)throw Error('Review the original turn-buff immunity, recipient and concentration deadline.');
  if(targetActorKey!==cap.targetActorKey||cap.targetActorKey.startsWith('monsters:')&&tokenId!==cap.targetTokenId)continue;for(const condition of cap.profile.conditionImmunities)immune.add(condition);
 }return [...immune];
}
