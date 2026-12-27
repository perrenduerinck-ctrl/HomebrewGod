import {rollSpellDice,validSavedSpellDiceRoll} from './spellDice.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const only=(value,keys)=>plain(value)&&Object.keys(value).every(key=>keys.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const exclusions=new Set(['unconscious','undead','charm-immunity','magical-sleep-immunity','cannot-see']);
const integer=(value,min,max)=>Number.isSafeInteger(value)&&value>=min&&value<=max;
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
export function validHitPointPoolProfile(value){
 return only(value,['version','baseLevel','baseDice','die','dicePerSlot','conditionId','exclusions','ending'])&&value.version===1&&integer(value.baseLevel,1,9)&&integer(value.baseDice,1,100)&&integer(value.die,2,1000)&&integer(value.dicePerSlot,0,100)&&value.baseDice+(9-value.baseLevel)*value.dicePerSlot<=100&&['unconscious','blinded'].includes(value.conditionId)&&Array.isArray(value.exclusions)&&value.exclusions.length<=5&&new Set(value.exclusions).size===value.exclusions.length&&value.exclusions.every(row=>exclusions.has(row))&&(value.conditionId==='unconscious'?value.ending==='damage-or-wake-action':value.ending==='source-next-turn-end');
}
export function hitPointPoolFormula(profile,slotLevel){
 if(!validHitPointPoolProfile(profile)||!integer(slotLevel,profile.baseLevel,9))throw Error('Review the hit-point pool profile and selected slot.');
 return (profile.baseDice+(slotLevel-profile.baseLevel)*profile.dicePerSlot)+'d'+profile.die;
}
export function captureHitPointPool(profile,slotLevel,{random=Math.random}={}){
 const formula=hitPointPoolFormula(profile,slotLevel);return {version:1,profile:structuredClone(profile),slotLevel,roll:rollSpellDice(formula,random)};
}
export function validHitPointPoolCapture(value){
 return only(value,['version','profile','slotLevel','roll'])&&value.version===1&&validHitPointPoolProfile(value.profile)&&integer(value.slotLevel,value.profile.baseLevel,9)&&only(value.roll,['formula','rolls','total'])&&value.roll.formula===hitPointPoolFormula(value.profile,value.slotLevel)&&validSavedSpellDiceRoll(value.roll);
}
// Callers supply fresh, explicitly known facts or a recorded DM ruling. A
// missing immunity/sight fact is never silently interpreted as false.
export function hitPointPoolEligibility(profile,facts={}){
 if(!validHitPointPoolProfile(profile)||!plain(facts))throw Error('Review the pool eligibility rules.');
 const checks=profile.exclusions.map(rule=>{
  if(rule==='undead')return {rule,known:typeof facts.creatureType==='string'&&['aberration','beast','celestial','construct','dragon','elemental','fey','fiend','giant','humanoid','monstrosity','ooze','plant','undead'].includes(facts.creatureType),excluded:facts.creatureType==='undead'};
  const key={'unconscious':'unconscious','charm-immunity':'charmImmune','magical-sleep-immunity':'magicalSleepImmune','cannot-see':'canSee'}[rule];
  return {rule,known:typeof facts[key]==='boolean',excluded:rule==='cannot-see'?facts[key]===false:facts[key]===true};
 });
 const excluded=checks.find(row=>row.known&&row.excluded);if(excluded)return {eligible:false,needsReview:false,reason:'Excluded: '+excluded.rule+'.'};
 const unknown=checks.filter(row=>!row.known);if(unknown.length)return {eligible:null,needsReview:true,reason:'Confirm '+unknown.map(row=>row.rule).join(', ')+' before allocating the pool.'};
 return {eligible:true,needsReview:false,reason:'The reviewed eligibility facts allow this creature.'};
}
function targetKey(row){return row.characterId?'characters:'+row.characterId:'token:'+row.tokenId;}
// This is a pure allocation plan, not permission to mutate HP or conditions.
// The transaction layer must re-read targets and preserve this whole decision.
export function allocateHitPointPool(capture,roster,{tieOrder=[]}={}){
 if(!validHitPointPoolCapture(capture))throw Error('The saved hit-point pool roll or profile changed.');
 if(!Array.isArray(roster)||roster.length>24||!Array.isArray(tieOrder)||tieOrder.length>24||new Set(tieOrder).size!==tieOrder.length)throw Error('Review a bounded, unique pool target list.');
 const tokens=new Set(),creatures=new Map();
 for(const row of roster){
  if(!only(row,['tokenId','characterId','monsterId','currentHp','eligibility'])||!id(row.tokenId)||tokens.has(row.tokenId)||row.characterId!==undefined&&row.characterId!==''&&!id(row.characterId)||row.monsterId!==undefined&&row.monsterId!==''&&!id(row.monsterId)||Boolean(row.characterId)===Boolean(row.monsterId)||!only(row.eligibility,['eligible','needsReview','reason'])||typeof row.eligibility.eligible!=='boolean'||row.eligibility.needsReview!==false||typeof row.eligibility.reason!=='string'||!row.eligibility.reason.trim()||row.eligibility.reason.length>600||row.eligibility.eligible&&!integer(row.currentHp,0,1000000))throw Error('Confirm unique physical targets, known HP and all eligibility facts before allocating this pool.');
  tokens.add(row.tokenId);const key=targetKey(row),old=creatures.get(key);
  if(old){if(old.currentHp!==row.currentHp||canonical(old.eligibility)!==canonical(row.eligibility))throw Error('Two tokens for the same creature disagree about HP or eligibility. Review their current body.');old.aliasTokenIds.push(row.tokenId);}
  else creatures.set(key,{...structuredClone(row),targetKey:key,aliasTokenIds:[row.tokenId]});
 }
 const eligible=[...creatures.values()].filter(row=>row.eligibility.eligible),keys=new Set(eligible.map(row=>row.targetKey));
 if(tieOrder.length&&(tieOrder.length!==keys.size||tieOrder.some(key=>!keys.has(key))))throw Error('The tie order must identify every eligible creature exactly once.');
 const rank=new Map(tieOrder.map((key,index)=>[key,index]));eligible.sort((a,b)=>a.currentHp-b.currentHp||(tieOrder.length?rank.get(a.targetKey)-rank.get(b.targetKey):a.targetKey.localeCompare(b.targetKey)));
 let remaining=capture.roll.total;const allocations=[];
 for(let index=0;index<eligible.length;){
  const hp=eligible[index].currentHp,group=[];while(index<eligible.length&&eligible[index].currentHp===hp)group.push(eligible[index++]);
  if(group.length>1&&remaining>=hp&&remaining<hp*group.length&&!tieOrder.length)throw Error('The pool ends inside an equal-HP group. Record the DM’s tie order before applying any conditions.');
  for(const row of group){const affected=row.currentHp<=remaining,spent=affected?row.currentHp:0;remaining-=spent;allocations.push({...row,status:affected?'affected':'insufficient-pool',spent,remaining});}
 }
 for(const row of creatures.values())if(!row.eligibility.eligible)allocations.push({...row,status:'excluded',spent:0,remaining});
 return {version:1,total:capture.roll.total,spent:capture.roll.total-remaining,remaining,conditionId:capture.profile.conditionId,allocations};
}
