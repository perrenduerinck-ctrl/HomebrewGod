// Legacy 2014 Basic Rules / SRD 5.1, verified against:
// https://www.dndbeyond.com/sources/dnd/basic-rules-2014/spells
// Year-based entries use 365 days; these snapshots keep a fixed elapsed duration.
const hour=3600,day=86400;
const timed=(slotLevel,seconds,concentration=false)=>({slotLevel,seconds,concentration,ending:'timed'});
const lasting=(slotLevel,ending='until-dispelled')=>({slotLevel,seconds:null,concentration:false,ending});
const profile=(...levels)=>({version:1,rulesEdition:'2014',levels});
const linear=(baseLevel,baseSeconds,perSlot)=>profile(...Array.from({length:10-baseLevel},(_,i)=>timed(baseLevel+i,baseSeconds+i*perSlot)));
export const SPELL_DURATION_PROFILES=Object.freeze({
 'hunters-mark':profile(timed(1,hour,true),timed(3,8*hour,true),timed(5,day,true)),
 'animal-messenger':linear(2,day,2*day),
 'bestow-curse':profile(timed(3,60,true),timed(4,600,true),timed(5,8*hour),timed(7,day),lasting(9)),
 'magic-circle':linear(3,hour,hour),
 'major-image':profile(timed(3,600,true),lasting(6)),
 'dominate-beast':profile(timed(4,60,true),timed(5,600,true),timed(6,hour,true),timed(7,8*hour,true)),
 'dominate-person':profile(timed(5,60,true),timed(6,600,true),timed(7,hour,true),timed(8,8*hour,true)),
 geas:profile(timed(5,30*day),timed(7,365*day),lasting(9,'until-ended')),
 'planar-binding':profile(timed(5,day),timed(6,10*day),timed(7,30*day),timed(8,180*day),timed(9,366*day)),
 'mass-suggestion':profile(timed(6,day),timed(7,10*day),timed(8,30*day),timed(9,366*day)),
 'dominate-monster':profile(timed(8,hour,true),timed(9,8*hour,true))
});
