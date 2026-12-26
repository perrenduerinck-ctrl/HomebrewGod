import {readPhysicalSpellTurn} from '../combat/physicalSpellTurns.js';
const integer=value=>Number.isSafeInteger(value)&&value>=0;
const abilities=new Set(['str','dex','con','int','wis','cha']);
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const tokenId=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const participates=(clock,key)=>Boolean(key&&(clock?.activeKey===key||Object.values(clock?.participants||{}).includes(key)));
export function validConditionRepeatTiming(value){
 return Boolean(plain(value)&&(value.saveEndingVersion===undefined||value.saveEndingVersion===1)&&[1,2].includes(value.version)&&['combat','dm'].includes(value.mode)&&integer(value.sequence)&&Object.keys(value).every(key=>['version','mode','sequence','saveEndingVersion',...(value.version===2?['tokenId']:[]),...(value.mode==='combat'?['combatSerial','endCount',...(value.version===2?['generation']:[])]:[])].includes(key))&&(value.version!==2||tokenId(value.tokenId))&&(value.mode!=='combat'||integer(value.combatSerial)&&integer(value.endCount)&&(value.version!==2||integer(value.generation)&&value.generation>0)));
}
export function normalizeConditionRepeatMetadata(spell={}){
 if(spell.repeatSaveTiming===undefined&&spell.repeatSaveTimingNeedsReview!==true)return {};
 return spell.repeatSaveTimingNeedsReview===true||!validConditionRepeatTiming(spell.repeatSaveTiming)||(spell.saveEndingVersion===1)!==(spell.repeatSaveTiming?.saveEndingVersion===1)?{repeatSaveTimingNeedsReview:true}:{repeatSaveTiming:structuredClone(spell.repeatSaveTiming)};
}
export function captureConditionRepeatTiming(context={},targetActorKey='',sequence=0,targetTokenId=''){
 if(!integer(sequence))throw Error('The repeat-save sequence needs DM review.');
 const clock=context.spellTurns,initiative=context.initiativeState||context.initiative||{};
 if(typeof targetActorKey==='string'&&targetActorKey.startsWith('monsters:')){
  if(!tokenId(targetTokenId))return {version:1,mode:'dm',sequence};
  const turn=readPhysicalSpellTurn(context,targetTokenId),base={version:2,tokenId:targetTokenId,sequence};
  return initiative.combatActive&&turn?{...base,mode:'combat',combatSerial:turn.combatSerial,endCount:turn.ends,generation:turn.generation}:{...base,mode:'dm'};
 }
 if(initiative.combatActive&&clock?.schemaVersion===1&&participates(clock,targetActorKey)&&integer(clock.combatSerial)&&integer(clock.tokens?.[targetActorKey]?.ends??0))return {version:1,mode:'combat',sequence,combatSerial:clock.combatSerial,endCount:clock.tokens?.[targetActorKey]?.ends??0};
 return {version:1,mode:'dm',sequence};
}
export function conditionRepeatOpportunity(record,room={}){
 const spell=record?.spell||record?.timing?.spell;
 if(!spell||!abilities.has(spell.repeatSave)||spell.escapeCheck)throw Error('Choose a condition that offers a repeat saving throw.');
 if(spell.repeatWhen&&!['end-turn-out-of-sight'].includes(spell.repeatWhen))throw Error('This saved repeat-save trigger needs DM review before rolling.');
 if(spell.repeatSaveTimingNeedsReview||spell.repeatSaveTiming!==undefined&&!validConditionRepeatTiming(spell.repeatSaveTiming))throw Error('This saved repeat-save schedule needs DM review before rolling.');
 const timing=spell.repeatSaveTiming,clock=room.spellTurns,active=(room.initiativeState||room.initiative)?.combatActive===true,key=spell.targetActorKey,physicalTarget=typeof key==='string'&&key.startsWith('monsters:'),boundToken=record.targetTokenId;
 if(timing?.version===2&&(!physicalTarget||timing.tokenId!==boundToken))throw Error('The repeat-save schedule belongs to another physical creature. Review this condition with the DM.');
 if((timing?.sequence||0)>=Number.MAX_SAFE_INTEGER)throw Error('The repeat-save sequence needs DM review before rolling.');
 const physical=physicalTarget&&tokenId(boundToken)?readPhysicalSpellTurn(room,boundToken):null;
 const verified=timing?.mode==='combat'&&active&&(physicalTarget?timing.version===2&&physical&&physical.combatSerial===timing.combatSerial&&physical.generation===timing.generation:clock?.schemaVersion===1&&participates(clock,key)&&clock.combatSerial===timing.combatSerial);
 let phase='dm',endCount=null,combatSerial=null,needsReview=true,missed=false,nextTiming,reason='untracked-opportunity';
 if(verified){
  const ends=physicalTarget?physical.ends:clock.tokens?.[key]?.ends??0;
  if(!integer(ends)||ends<timing.endCount)throw Error('The saved turn counter changed backwards. Review this repeat save with the DM.');
  if(ends===timing.endCount)return null;
  phase='end-turn';endCount=timing.endCount+1;combatSerial=timing.combatSerial;missed=ends>endCount;needsReview=missed;reason=missed?'missed-target-turn':'target-end';
  nextTiming={...timing,endCount,sequence:timing.sequence+1};
 }else{
  reason=!active?'outside-combat':physicalTarget&&timing?.version!==2?'legacy-monster-turns':physicalTarget&&!physical?'unknown-target-turn':physicalTarget&&timing?.mode==='combat'&&physical.combatSerial===timing.combatSerial&&physical.generation!==timing.generation?'physical-turn-history-restarted':timing?.combatSerial!==clock?.combatSerial?'combat-restarted':'untracked-opportunity';
  nextTiming=captureConditionRepeatTiming(room,key,(timing?.sequence||0)+1,boundToken);
 }
 if(spell.saveEndingVersion===1)nextTiming={...nextTiming,saveEndingVersion:1};
 const identity=['condition-repeat',record.id,record.createdAtMillis,spell.castId||'',phase,timing?.sequence||0,combatSerial,endCount];
 // Published character receipt IDs stay stable. A physical review also binds
 // the observed counter, invalidating confirmation if that history changes.
 if(physicalTarget)identity.push(boundToken||'',reason,physical?.combatSerial??null,physical?.generation??null,physical?.ends??null);
 const id=JSON.stringify(identity);
 return {id,phase,endCount,combatSerial,needsReview,missed,reason,outOfSightRequired:spell.repeatWhen==='end-turn-out-of-sight',nextTiming};
}

export function describeConditionRepeatReview(opportunity={}){
 if(opportunity.missed)return 'The affected creature has missed repeat saves.';
 return ({'legacy-monster-turns':'This older condition combines the turns of copies using the same monster template.','physical-turn-history-restarted':'The affected creature’s turn history was replaced.','unknown-target-turn':'The affected creature has no verified turn counter.','combat-restarted':'This condition belongs to an earlier or untracked fight.','outside-combat':'The affected creature is outside tracked combat.'})[opportunity.reason]||'The original repeat-save opportunity cannot be verified.';
}
