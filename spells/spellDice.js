export function isSupportedSpellDice(formula,{allowModifier=false}={}) {
 let source=String(formula).replace(/\s/g,'').toLowerCase();if(allowModifier)source=source.replace(/mod/g,'0');
 if(!/^[+-]?(?:\d+d\d+|\d+)(?:[+-](?:\d+d\d+|\d+))*$/.test(source))return false;
 let dice=0;
 for(const term of source.match(/[+-]?[^+-]+/g)||[]){const part=term.replace(/^[+-]/,'');if(part.includes('d')){const [count,faces]=part.split('d').map(Number);dice+=count;if(count<1||dice>100||faces<2||faces>1000)return false;}else if(!Number.isSafeInteger(Number(part))||Number(part)>100000)return false;}
 return true;
}
export function spellDiceRange(formula){
 if(!['number','string'].includes(typeof formula)||String(formula).length>240||!isSupportedSpellDice(formula))return null;
 let minimum=0,maximum=0;
 for(const term of String(formula).replace(/\s/g,'').toLowerCase().match(/[+-]?[^+-]+/g)||[]){
  const sign=term[0]==='-'?-1:1,part=term.replace(/^[+-]/,'');
  if(part.includes('d')){const [count,faces]=part.split('d').map(Number);minimum+=sign*(sign>0?count:count*faces);maximum+=sign*(sign>0?count*faces:count);}
  else{minimum+=sign*Number(part);maximum+=sign*Number(part);}
 }
 return {minimum,maximum};
}
export function validSavedSpellDiceRoll(value){
 const range=spellDiceRange(value?.formula);if(!range||range.minimum < -100000||range.maximum>100000||!Array.isArray(value.rolls))return false;
 let total=0,index=0;
 for(const term of String(value.formula).replace(/\s/g,'').toLowerCase().match(/[+-]?[^+-]+/g)||[]){
  const sign=term[0]==='-'?-1:1,part=term.replace(/^[+-]/,'');
  if(part.includes('d')){const [count,faces]=part.split('d').map(Number);for(let n=0;n<count;n++){const roll=value.rolls[index++];if(!Number.isInteger(roll)||roll<1||roll>faces)return false;total+=sign*roll;}}
  else total+=sign*Number(part);
 }
 return index===value.rolls.length&&value.total===Math.max(0,total);
}
export function rollSpellDice(formula, random=Math.random) {
 const source=String(formula).replace(/\s/g,'').toLowerCase();
 if(!isSupportedSpellDice(formula))throw new Error('This formula needs manual resolution: '+formula);
 let total=0;const rolls=[];
 for(const term of source.match(/[+-]?[^+-]+/g)||[]){const sign=term[0]==='-'?-1:1,part=term.replace(/^[+-]/,'');
  if(part.includes('d')){const [count,faces]=part.split('d').map(Number);for(let i=0;i<count;i++){const value=random();if(!Number.isFinite(value)||value<0||value>=1)throw new Error('Invalid dice source.');const roll=1+Math.floor(value*faces);rolls.push(roll);total+=sign*roll;}}
  else total+=sign*Number(part);
 }
 if(!Number.isSafeInteger(total)||Math.abs(total)>100000)throw new Error('Spell amount is too large.');
 return {formula:String(formula),total:Math.max(0,total),rolls};
}
export function rollCriticalSpellDice(formula,random=Math.random){
 const dice=(String(formula).replace(/\s/g,'').match(/[+-]?\d+d\d+/gi)||[]).join('');return rollSpellDice(dice||'0',random).total;
}
// Flat penalties apply once to the combined critical dice. Clamping an
// ordinary hit to zero before adding critical dice would erase that penalty.
export function spellDamageComponentTotal(component,{critical=false,maximize=false}={}){
 let base=maximize?spellDiceRange(component.formula)?.maximum:component.total;
 if(!maximize&&critical&&validSavedSpellDiceRoll(component)){
  base=0;let index=0;
  for(const term of String(component.formula).replace(/\s/g,'').toLowerCase().match(/[+-]?[^+-]+/g)||[]){const sign=term[0]==='-'?-1:1,part=term.replace(/^[+-]/,'');if(part.includes('d')){const count=Number(part.split('d')[0]);for(let n=0;n<count;n++)base+=sign*component.rolls[index++];}else base+=sign*Number(part);}
 }
 return Math.max(0,base+(critical?component.criticalBonus||0:0));
}
