import {validTemporaryHpRetaliationProfile,validTemporaryHpRetaliationCapture} from './spellTemporaryHpRetaliation.js';
import {isSupportedSpellDice} from './spellDice.js';
import {baseSpellDurationSeconds} from './spellDuration.js';

const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&value===value.trim()&&!value.includes('/');
const amount=value=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0&&value<=100000;
const clock=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1000000000000;

export function validTemporaryHpFormula(formula){
 if(!['number','string'].includes(typeof formula)||String(formula).length>240||!isSupportedSpellDice(formula))return false;
 let minimum=0,maximum=0;for(const term of String(formula).replace(/\s/g,'').toLowerCase().match(/[+-]?[^+-]+/g)||[]){const sign=term[0]==='-'?-1:1,part=term.replace(/^[+-]/,'');if(part.includes('d')){const [count,faces]=part.split('d').map(Number);minimum+=sign*(sign>0?count:count*faces);maximum+=sign*(sign>0?count*faces:count);}else{minimum+=sign*Number(part);maximum+=sign*Number(part);}}
 return minimum>=-100000&&maximum<=100000;
}
function validTemporaryHpRoll(roll){
 if(!roll||!validTemporaryHpFormula(roll.formula)||!Array.isArray(roll.rolls))return false;
 let total=0,index=0;for(const term of String(roll.formula).replace(/\s/g,'').toLowerCase().match(/[+-]?[^+-]+/g)||[]){const sign=term[0]==='-'?-1:1,part=term.replace(/^[+-]/,'');if(part.includes('d')){const [count,faces]=part.split('d').map(Number);for(let n=0;n<count;n++){const value=roll.rolls[index++];if(!Number.isInteger(value)||value<1||value>faces)return false;total+=sign*value;}}else total+=sign*Number(part);}
 return index===roll.rolls.length&&roll.total===Math.max(0,total);
}

export function validTemporaryHpProfile(value){
 return value===undefined||Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(key=>['version','amountSource','expireWithEffect',...(value.version===2?['retaliation']:[])].includes(key))&&[1,2].includes(value.version)&&(value.version===1||validTemporaryHpRetaliationProfile(value.retaliation))&&value.amountSource==='temporary-hp-or-legacy-healing'&&value.expireWithEffect===true);
}

// Older saved False Life copies used healing tables for their temporary HP.
// Only an explicit temporary-HP recipe may interpret that legacy amount data.
export function getTemporaryHpAmountTable(spell={},profile){
 if(!profile||!validTemporaryHpProfile(profile))return null;
 const plain=value=>value&&typeof value==='object'&&!Array.isArray(value),primary=spell.temporaryHpBySlotLevel;
 if(primary!==undefined&&!plain(primary))return null;
 let table=primary;
 if(!table||!Object.keys(table).length){
  const entries=Array.isArray(spell.healing)?spell.healing:plain(spell.healing)?[spell.healing]:[];if(entries.length>1)return null;
  table=entries[0]?.atSlotLevel||spell.scaling?.healingAtSlotLevel;
  if(!table||!Object.keys(table).length){const formula=entries[0]?.dice??entries[0]?.amount??spell.healingDice;table=formula!=null&&formula!==''?{[Math.max(1,Number(spell.level)||1)]:formula}:null;}
 }
 if(!plain(table)||!Object.keys(table).length||Object.keys(table).length>9)return null;
 const result={};for(const [level,value] of Object.entries(table)){
  if(!/^[1-9]$/.test(level)||!['number','string'].includes(typeof value))return null;
  const formula=String(value).trim();if(!validTemporaryHpFormula(formula))return null;result[level]=formula;
 }
 return result;
}

export function getTemporaryHpAmountFormula(spell,profile,slotLevel){
 if(!Number.isInteger(slotLevel)||slotLevel<0||slotLevel>9)throw Error('Choose a valid slot level for temporary HP.');
 const table=getTemporaryHpAmountTable(spell,profile),level=table&&Object.keys(table).map(Number).filter(value=>value<=Math.max(1,slotLevel)).sort((a,b)=>b-a)[0];
 if(!level)throw Error('Review the spell temporary-HP amount and scaling before casting.');
 return table[level];
}

export function getTemporaryHpSpellDuration(spell,profile){
 const seconds=profile&&validTemporaryHpProfile(profile)?baseSpellDurationSeconds(spell):null;
 return Number.isInteger(seconds)&&seconds>0&&seconds<=86400?seconds:null;
}

export function assertTemporaryHpRetaliationPayment(request,spell,profile,{slotLevel,visibility}={}){
 if(!request||request.kind==='guided'||profile?.version!==2&&request.temporaryHpPool?.version!==2)return;
 if(visibility==='dm'||!validTemporaryHpProfile(profile)||profile.version!==2||!validTemporaryHpCapture(request)||request.temporaryHpPool?.version!==2||request.spellId!==spell.id||request.slotLevel!==slotLevel||request.temporaryHpRoll.formula!==getTemporaryHpAmountFormula(spell,profile,slotLevel)||request.temporaryHpPool.durationSeconds!==getTemporaryHpSpellDuration(spell,profile))throw Error('The original temporary-HP retaliation or selected resource changed. Preview this cast again before spending.');
}

export function validTemporaryHpCapture(request={}){
 const pool=request.temporaryHpPool,roll=request.temporaryHpRoll;
 if(pool===undefined)return roll===undefined&&request.schemaVersion!==2;
 return Boolean((pool?.version===1&&request.schemaVersion===2||pool?.version===2&&request.schemaVersion===4&&validTemporaryHpRetaliationCapture(pool.retaliation)&&pool.retaliation.amount===request.temporaryHp&&request.capabilities?.includes('temporary-hp-retaliation-pool-v1'))&&pool&&typeof pool==='object'&&!Array.isArray(pool)&&Object.keys(pool).every(key=>['version','effectId','durationSeconds',...(pool.version===2?['retaliation']:[])].includes(key))&&id(pool.effectId)&&id(request.id)&&Number.isInteger(pool.durationSeconds)&&pool.durationSeconds>0&&pool.durationSeconds<=86400&&baseSpellDurationSeconds({duration:request.spellDuration})===pool.durationSeconds&&clock(request.castingContext?.worldTime)&&request.maxTargets===1&&request.targets?.length===1&&!request.concentration&&!request.stabilization&&!request.attack&&!request.save&&!request.areaPlacement&&!request.entity&&!request.forcedMovement&&!request.conditionalDamage&&!request.damagePool&&request.damage?.length===0&&request.healing?.length===0&&request.units?.length===0&&request.conditions?.length===0&&request.removesConditions?.length===0&&!request.modifiers?.length&&!request.riders?.length&&amount(request.temporaryHp)&&roll&&typeof roll==='object'&&!Array.isArray(roll)&&Object.keys(roll).every(key=>['formula','total','rolls'].includes(key))&&typeof roll.formula==='string'&&validTemporaryHpRoll(roll)&&roll.total===request.temporaryHp&&Array.isArray(roll.rolls)&&roll.rolls.length<=100&&roll.rolls.every(value=>Number.isInteger(value)&&value>=1&&value<=1000));
}

export function normalizeTemporaryHpEffectMetadata(spell={},duration){
 if(spell.temporaryHpPool===undefined&&spell.temporaryHpNeedsReview!==true)return {};
 return spell.temporaryHpPool===true&&spell.temporaryHpNeedsReview!==true&&duration?.mode==='world-time'&&clock(duration.expiresAtWorldTime)?{temporaryHpPool:true}:{temporaryHpNeedsReview:true};
}

export function assertTemporaryHpRoomTime(expected,current){
 if(!clock(expected)||!clock(current)||expected!==current)throw Error('The room time changed. Refresh before applying damage to spell-owned temporary HP.');
}

export async function verifyTemporaryHpRoomTime(transaction,{db,doc,roomCode,expectedWorldTime}){
 const snapshot=await transaction.get(doc(db,'rooms',roomCode));
 if(!snapshot.exists())throw Error('The current room no longer exists.');
 assertTemporaryHpRoomTime(expectedWorldTime,snapshot.data().worldTime);
}

export function validTemporaryHpGrant(value){
 return Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(key=>['version','effectId','castId','maximum','expiresAtWorldTime','turnBuff'].includes(key))&&(value.version===1&&!Object.hasOwn(value,'turnBuff')||value.version===2&&value.turnBuff===true)&&id(value.effectId)&&id(value.castId)&&amount(value.maximum)&&value.maximum>0&&clock(value.expiresAtWorldTime));
}

export function readTemporaryHpPool(state={}){
 const remaining=Object.hasOwn(state,'temporaryHp')?state.temporaryHp:0,grant=state.temporaryHpGrant??undefined;
 if(!amount(remaining)||grant!==undefined&&(!validTemporaryHpGrant(grant)||remaining>grant.maximum))return {needsReview:true,reason:'Review the temporary-HP pool before changing it.'};
 return {needsReview:false,remaining,grant:grant?structuredClone(grant):null};
}

export function temporaryHpPoolFacts(state,{worldTime}={}){
 const current=readTemporaryHpPool(state);if(current.needsReview)return current;
 if(current.grant&&current.remaining>0&&!clock(worldTime))return {needsReview:true,reason:'Refresh the current room time before reviewing temporary HP.'};
 const active=current.remaining>0&&current.grant&&worldTime<current.grant.expiresAtWorldTime,remaining=current.grant&&!active?0:current.remaining;
 return {needsReview:false,facts:{version:1,remaining,effectId:active?current.grant.effectId:'',castId:active?current.grant.castId:'',expiresAtWorldTime:active?current.grant.expiresAtWorldTime:null}};
}

export function assertTemporaryHpPoolFacts(state,expected,{worldTime}={}){
 const current=temporaryHpPoolFacts(state,{worldTime});if(current.needsReview)throw Error(current.reason);
 if(expected===undefined&&current.facts.remaining===0)return;
 const keys=Object.keys(current.facts);
 if(!expected||typeof expected!=='object'||Array.isArray(expected)||Object.keys(expected).length!==keys.length||keys.some(key=>expected[key]!==current.facts[key]))throw Error('The current temporary-HP pool changed. Review the keep or replace choice again.');
}

export function grantTemporaryHpPool(state,grant,{choice=''}={}){
 if(!validTemporaryHpGrant(grant))throw Error('Choose a valid spell-owned temporary-HP grant.');
 const current=readTemporaryHpPool(state);if(current.needsReview)throw Error(current.reason);
 if(choice&&!['keep','replace'].includes(choice))throw Error('Choose whether to keep or replace temporary HP.');
 if(current.remaining>0&&!['keep','replace'].includes(choice))throw Error('Choose whether to keep the current temporary HP or replace it with this spell.');
 if(choice==='keep')return {applied:false,remaining:current.remaining,previousGrant:current.grant};
 state.temporaryHp=grant.maximum;state.temporaryHpGrant=structuredClone(grant);
 return {applied:true,remaining:state.temporaryHp,previousGrant:current.grant};
}

// Manual pool changes always sever spell ownership, even when the number stays
// the same. A later expiry must never erase a different grant of equal size.
export function setManualTemporaryHp(state,value){
 if(!amount(value))throw Error('Enter bounded whole-number temporary HP.');
 const changed=state.temporaryHp!==value||state.temporaryHpGrant!=null;
 state.temporaryHp=value;if(Object.hasOwn(state,'temporaryHpGrant'))state.temporaryHpGrant=null;return {changed};
}

export function releaseTemporaryHpPool(state,{effectId,castId}={}){
 const current=readTemporaryHpPool(state);if(current.needsReview)return {released:false,needsReview:true,reason:current.reason};
 if(!current.grant||current.grant.effectId!==effectId||current.grant.castId!==castId)return {released:false,needsReview:false};
 state.temporaryHp=0;state.temporaryHpGrant=null;return {released:true,needsReview:false,removed:current.remaining};
}

export function absorbTemporaryHp(state,damage,{worldTime}={}){
 if(!amount(damage))throw Error('Enter bounded whole-number damage.');
 const current=readTemporaryHpPool(state);if(current.needsReview)throw Error(current.reason);
 if(current.grant&&!clock(worldTime))throw Error('Refresh the current room time before using spell-owned temporary HP.');
 const expired=Boolean(current.grant&&worldTime>=current.grant.expiresAtWorldTime),available=expired?0:current.remaining,absorbed=Math.min(available,damage),remaining=available-absorbed;
 state.temporaryHp=remaining;
 const endedGrant=current.grant&&(expired||remaining===0)?current.grant:null;
 if(endedGrant)state.temporaryHpGrant=null;
 return {absorbed,remaining,damageToHp:damage-absorbed,endedGrant,expired};
}

export function temporaryHpEffectEnding(state,record,{worldTime}={}){
 const current=readTemporaryHpPool(state);if(current.needsReview)return {ended:false,needsReview:true,reason:current.reason};
 if(!record||!id(record.id)||!id(record.castId))return {ended:false,needsReview:true,reason:'Review the temporary-HP effect identity.'};
 if(!current.grant||current.grant.effectId!==record.id||current.grant.castId!==record.castId)return {ended:true,needsReview:false,reason:'The spell no longer owns the current temporary-HP pool.'};
 if(!clock(worldTime))return {ended:false,needsReview:true,reason:'Refresh the current room time before checking temporary-HP expiry.'};
 return {ended:current.remaining===0||worldTime>=current.grant.expiresAtWorldTime,needsReview:false,reason:current.remaining===0?'The spell-owned temporary HP was exhausted.':worldTime>=current.grant.expiresAtWorldTime?'The temporary-HP spell expired.':''};
}
