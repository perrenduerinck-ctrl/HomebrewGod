// Frozen published PR115 condition-repeat implementation, 20c07f17159c0121868f7d4057bf9e88f2aee06d.
const integer=value=>Number.isSafeInteger(value)&&value>=0;
const abilities=new Set(['str','dex','con','int','wis','cha']);
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const participates=(clock,key)=>Boolean(key&&(clock?.activeKey===key||Object.values(clock?.participants||{}).includes(key)));
export function validConditionRepeatTiming(value){
 return Boolean(plain(value)&&value.version===1&&['combat','dm'].includes(value.mode)&&integer(value.sequence)&&Object.keys(value).every(key=>['version','mode','sequence',...(value.mode==='combat'?['combatSerial','endCount']:[])].includes(key))&&(value.mode!=='combat'||integer(value.combatSerial)&&integer(value.endCount)));
}
export function normalizeConditionRepeatMetadata(spell={}){
 if(spell.repeatSaveTiming===undefined&&spell.repeatSaveTimingNeedsReview!==true)return {};
 return spell.repeatSaveTimingNeedsReview===true||!validConditionRepeatTiming(spell.repeatSaveTiming)?{repeatSaveTimingNeedsReview:true}:{repeatSaveTiming:structuredClone(spell.repeatSaveTiming)};
}
export function captureConditionRepeatTiming(context={},targetActorKey='',sequence=0){
 const clock=context.spellTurns,initiative=context.initiativeState||context.initiative||{};
 if(initiative.combatActive&&clock?.schemaVersion===1&&participates(clock,targetActorKey)&&integer(clock.combatSerial)&&integer(clock.tokens?.[targetActorKey]?.ends??0))return {version:1,mode:'combat',sequence,combatSerial:clock.combatSerial,endCount:clock.tokens?.[targetActorKey]?.ends??0};
 return {version:1,mode:'dm',sequence};
}
export function conditionRepeatOpportunity(record,room={}){
 const spell=record?.spell||record?.timing?.spell;
 if(!spell||!abilities.has(spell.repeatSave)||spell.escapeCheck)throw Error('Choose a condition that offers a repeat saving throw.');
 if(spell.repeatWhen&&!['end-turn-out-of-sight'].includes(spell.repeatWhen))throw Error('This saved repeat-save trigger needs DM review before rolling.');
 if(spell.repeatSaveTimingNeedsReview||spell.repeatSaveTiming!==undefined&&!validConditionRepeatTiming(spell.repeatSaveTiming))throw Error('This saved repeat-save schedule needs DM review before rolling.');
 const timing=spell.repeatSaveTiming,clock=room.spellTurns,active=(room.initiativeState||room.initiative)?.combatActive===true,key=spell.targetActorKey;
 let phase='dm',endCount=null,combatSerial=null,needsReview=true,missed=false,nextTiming;
 if(timing?.mode==='combat'&&active&&clock?.schemaVersion===1&&participates(clock,key)&&clock.combatSerial===timing.combatSerial){
  const ends=clock.tokens?.[key]?.ends??0;if(!integer(ends)||ends<timing.endCount)throw Error('The saved turn counter changed backwards. Review this repeat save with the DM.');
  if(ends===timing.endCount)return null;
  phase='end-turn';endCount=timing.endCount+1;combatSerial=clock.combatSerial;missed=ends>endCount;needsReview=missed;
  nextTiming={...timing,endCount,sequence:timing.sequence+1};
 }else nextTiming=captureConditionRepeatTiming(room,key,(timing?.sequence||0)+1);
 const id=JSON.stringify(['condition-repeat',record.id,record.createdAtMillis,spell.castId||'',phase,timing?.sequence||0,combatSerial,endCount]);
 return {id,phase,endCount,combatSerial,needsReview,missed,outOfSightRequired:spell.repeatWhen==='end-turn-out-of-sight',nextTiming};
}
