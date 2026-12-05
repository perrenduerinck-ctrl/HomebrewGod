import {validSavedSpellDiceRoll,spellDiceRange} from './spellDice.js';
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
const amount=value=>Number.isSafeInteger(value)&&value>=0&&value<=100000;

export function validHealingPoolProfile(value){
 return Boolean(plain(value)&&Object.keys(value).length===3&&value.version===1&&value.allocation==='per-target'&&value.restoration==='healed-targets');
}

export function validHealingPoolDefinition(spell,profile){
 if(!validHealingPoolProfile(profile)||!Array.isArray(spell.healing)||!spell.healing.length||spell.healing.length>4)return false;
 const ranges=[];
 for(const entry of spell.healing){
  if(!plain(entry)||Object.keys(entry.atCharacterLevel||{}).length)return false;
  const table=entry.atSlotLevel||spell.scaling?.healingAtSlotLevel||{};
  if(!plain(table)||Object.entries(table).some(([level,formula])=>!/^[1-9]$/.test(level)||!spellDiceRange(formula)))return false;
  const byLevel={};for(let level=Math.max(1,Number(spell.level)||1);level<=9;level++){
   const threshold=Object.keys(table).map(Number).filter(key=>key<=level).sort((a,b)=>b-a)[0],formula=threshold?table[threshold]:entry.dice??entry.amount,range=spellDiceRange(formula);
   if(!range||range.minimum < -100000||range.maximum>100000)return false;byLevel[level]=Math.max(0,range.maximum);
  }
  ranges.push(byLevel);
 }
 return Object.keys(ranges[0]).every(level=>ranges.reduce((sum,range)=>sum+range[level],0)<=100000);
}

export function validHealingPoolCapture(request={}){
 if(request.healingPool===undefined)return request.schemaVersion!==3;
 return Boolean(request.schemaVersion===3&&validHealingPoolProfile(request.healingPool)&&!request.temporaryHpPool&&!request.temporaryHp&&!request.stabilization&&!request.concentration&&!request.attack&&!request.save&&!request.areaPlacement&&!request.entity&&!request.forcedMovement&&!request.conditionalDamage&&!request.damagePool&&request.damage?.length===0&&request.units?.length===0&&request.conditions?.length===0&&!request.modifiers?.length&&!request.riders?.length&&/^instantaneous$/i.test(request.spellDuration||'')&&Array.isArray(request.healing)&&request.healing.length>0&&request.healing.length<=4&&request.healing.every(row=>plain(row)&&Object.keys(row).every(key=>['formula','total','rolls'].includes(key))&&typeof row.formula==='string'&&validSavedSpellDiceRoll(row))&&amount(request.healing.reduce((sum,row)=>sum+row.total,0)));
}

export function getHealingPoolTotal(request){
 if(!validHealingPoolCapture(request)||!request.healingPool)throw Error('Review the saved healing-pool recipe before resolving it.');
 return request.healing.reduce((sum,row)=>sum+row.total,0);
}

// Verify the entire allocation before any target is applied. Unused points may
// be left in the pool; they are never reassigned after a failed or blocked heal.
export function getHealingPoolAllocation(request,decisions={}){
 const total=getHealingPoolTotal(request),targets=request.targets;
 if(!Array.isArray(targets)||targets.length<1||targets.length>24||targets.some(row=>typeof row?.tokenId!=='string'||!row.tokenId)||new Set(targets.map(row=>row.tokenId)).size!==targets.length)throw Error('Choose unique saved healing-pool targets.');
 const ids=new Set(targets.map(row=>row.tokenId)),allocations=new Map();let allocated=0;
 for(const [id,choice] of Object.entries(decisions))if(choice?.healingAllocation!==undefined&&!ids.has(id))throw Error('Allocate healing only to this cast’s saved targets.');
 for(const {tokenId} of targets){
  const choice=decisions[tokenId]||{},skipped=choice.outcome==='skip',value=choice.healingAllocation;
  if(skipped){allocations.set(tokenId,0);continue;}
  if(!amount(value))throw Error('Enter whole-number healing for every selected target, or mark the target unaffected.');
  allocations.set(tokenId,value);allocated+=value;
 }
 if(allocated>total)throw Error('The assigned healing exceeds this spell’s '+total+'-point pool.');
 return {total,allocated,remaining:total-allocated,allocations:Object.fromEntries(allocations)};
}

export function getHealingPoolTargetAmount(request,targetId,decisions={}){
 const allocation=getHealingPoolAllocation(request,decisions);
 if(!Object.hasOwn(allocation.allocations,targetId))throw Error('Choose a saved healing-pool target.');
 return allocation.allocations[targetId];
}

export function healingPoolTargetRecovery(actor={},token={},allocated){
 if(!amount(allocated))throw Error('Choose bounded whole-number healing.');
 const character=!token.spellForm&&(Boolean(token.linkedCharacterId)||!token.linkedMonsterId&&!token.linkedMonster?.id&&Boolean(actor.combat)),state=character?actor.combat:token;
 const current=state?.currentHp??(!character?state?.hp?.current:undefined),maximum=state?.maxHp??(!character?state?.hp?.maximum:undefined);
 if(!Number.isSafeInteger(current)||current<0||!Number.isSafeInteger(maximum)||maximum<1||current>maximum)return {needsReview:true,reason:'Set the target’s current and maximum HP before resolving its healing allocation.'};
 return {needsReview:false,recovered:Math.min(allocated,maximum-current),missing:maximum-current};
}
