// Duration profiles are data: copying a spell retains its upcasting rules.
export const MAX_SPELL_DURATION_SECONDS=3153600000;
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
const keys=(value,allowed)=>Object.keys(value).every(key=>allowed.includes(key));
const units={second:1,seconds:1,round:6,rounds:6,minute:60,minutes:60,hour:3600,hours:3600,day:86400,days:86400};
export function baseSpellDurationSeconds(spell={}){
 const duration=spell.targeting?.duration;
 if(duration?.type==='timed'&&Number(duration.amount)>0&&units[duration.unit])return Number(duration.amount)*units[duration.unit];
 const match=String(spell.duration||'').match(/(\d+)\s*(second|round|minute|hour|day)s?/i);
 return match?Number(match[1])*units[match[2].toLowerCase()]:null;
}
export function validateSpellDurationProfile(profile,spell={}){
 if(!plain(profile)||!keys(profile,['version','rulesEdition','levels'])||profile.version!==1||!['2014','2024','homebrew'].includes(profile.rulesEdition)||!Array.isArray(profile.levels)||!profile.levels.length||profile.levels.length>9)return ['Choose a valid version 1 duration profile.'];
 const edition=String(spell.mechanicsEdition||spell.rulesEdition||'');
 const errors=[];
 if(profile.rulesEdition!=='homebrew'&&edition!==profile.rulesEdition)errors.push('The duration profile must match the spell rules edition.');
 let previous=0;
 for(const row of profile.levels){
  if(!plain(row)||!keys(row,['slotLevel','seconds','concentration','ending'])||!Number.isInteger(row.slotLevel)||row.slotLevel<1||row.slotLevel>9||row.slotLevel<=previous||typeof row.concentration!=='boolean'||!['timed','until-dispelled','until-ended'].includes(row.ending)||(row.ending==='timed'? !Number.isInteger(row.seconds)||row.seconds<=0||row.seconds>MAX_SPELL_DURATION_SECONDS:row.seconds!==null))return [...errors,'Duration steps need increasing slot levels, a bounded duration and a concentration choice.'];
  previous=row.slotLevel;
 }
 if(profile.levels[0].slotLevel!==Number(spell.level))errors.push('The first duration step must match the spell level.');
 if(profile.levels[0].seconds!==baseSpellDurationSeconds(spell)||profile.levels[0].concentration!==(spell.concentration===true||spell.targeting?.duration?.concentration===true))errors.push('The first duration step must match the base duration and concentration.');
 return errors;
}
export function formatSpellDuration({seconds,ending}){
 if(ending==='until-dispelled')return 'Until dispelled';
 if(ending==='until-ended')return 'Until ended';
 for(const [unit,size] of [['day',86400],['hour',3600],['minute',60],['second',1]])if(seconds%size===0)return (seconds/size)+' '+unit+(seconds/size===1?'':'s');
 return 'Special';
}
export function resolveSpellDuration(spell={},slotLevel=spell.level,profile=null){
 const seconds=baseSpellDurationSeconds(spell),concentration=spell.concentration===true||spell.targeting?.duration?.concentration===true;
 if(profile==null)return {kind:/^instantaneous$/i.test(String(spell.duration||''))?'instantaneous':seconds?'timed':'special',seconds:seconds||null,concentration,label:String(spell.duration||'Special')};
 const errors=validateSpellDurationProfile(profile,spell);if(errors.length)throw Error(errors.join(' '));
 if(!Number.isInteger(slotLevel)||slotLevel<spell.level||slotLevel>9)throw Error('Choose a valid slot level for the duration profile.');
 const row=profile.levels.filter(step=>step.slotLevel<=slotLevel).at(-1);
 return {kind:row.ending==='timed'?'timed':'special',seconds:row.seconds,concentration:row.concentration,label:formatSpellDuration(row)};
}
