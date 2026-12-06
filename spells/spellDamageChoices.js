import {validSavedSpellDiceRoll} from './spellDice.js';
const types=new Set('acid bludgeoning cold fire force lightning necrotic piercing poison psychic radiant slashing thunder'.split(' '));
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
export function validSpellDamageChoices(value){
 if(!plain(value)||Object.keys(value).some(key=>!['version','components'].includes(key))||value.version!==1||!Array.isArray(value.components)||!value.components.length||value.components.length>8)return false;
 const indices=new Set();return value.components.every(row=>{
  if(!plain(row)||Object.keys(row).some(key=>!['index','types','label'].includes(key))||!Number.isInteger(row.index)||row.index<0||row.index>7||indices.has(row.index)||typeof row.label!=='string'||!row.label.trim()||row.label.length>80||!Array.isArray(row.types)||row.types.length<2||row.types.length>13||new Set(row.types).size!==row.types.length||row.types.some(type=>!types.has(type)))return false;
  indices.add(row.index);return true;
 });
}
export function validSpellDamageChoiceDefinition(spell,profile){
 if(!validSpellDamageChoices(profile)||!Array.isArray(spell.damage)||!spell.damage.length||spell.damage.length>8)return false;
 return profile.components.every(row=>{
  const component=spell.damage[row.index];if(!component)return false;
  const declared=String(component.damageType||component.type||'').trim().toLowerCase().split(/\s+or\s+/);
  return declared.length===1?row.types.includes(declared[0]):declared.length===row.types.length&&new Set(declared).size===declared.length&&declared.every(type=>row.types.includes(type));
 });
}
export function spellWithDamageChoiceDefaults(spell,profile){
 if(!profile)return spell;
 if(!validSpellDamageChoiceDefinition(spell,profile))throw Error('Review this spell’s damage type choices before casting.');
 const copy=structuredClone(spell);for(const row of profile.components){copy.damage[row.index].damageType=row.types[0];if(row.index===0&&Object.hasOwn(copy,'damageType'))copy.damageType=row.types[0];}return copy;
}
export function validSpellDamageChoiceSelectionMap(profile,selected){
 return validSpellDamageChoices(profile)&&plain(selected)&&Object.keys(selected).length===profile.components.length&&profile.components.every(row=>Object.hasOwn(selected,row.index)&&row.types.includes(selected[row.index]));
}
export function validSpellDamageChoiceCapture(request={}){
 if(request.damageChoices===undefined)return request.damageChoiceSelections===undefined&&request.declaredDamageChoices===undefined;
 const profile=request.damageChoices;
 if(request.schemaVersion!==4||!validSpellDamageChoices(profile)||request.areaPlacement||request.entity||request.damagePool||request.conditionalDamage||request.healing?.length||request.temporaryHp||request.units?.length||!Array.isArray(request.damage)||!request.damage.length||request.damage.length>8||!request.damage.every(row=>types.has(row?.damageType)&&validSavedSpellDiceRoll(row))||profile.components.some(row=>request.damage[row.index]?.damageType!==row.types[0]))return false;
 if(request.declaredDamageChoices!==undefined&&!validSpellDamageChoiceSelectionMap(profile,request.declaredDamageChoices))return false;
 if(request.damageChoiceSelections!==undefined){const selected=request.damageChoiceSelections;if(request.status!=='applied'||!plain(selected)||Object.keys(selected).length!==profile.components.length||profile.components.some(row=>!row.types.includes(selected[row.index])))return false;}
 return true;
}
export function getSpellDamageChoiceSelections(request,decisions={}, {allowMissing=false}={}){
 if(!validSpellDamageChoiceCapture(request))throw Error('Review the saved damage type choices before applying this spell.');
 if(!request.damageChoices)return {};
 const selected={};for(const row of request.damageChoices.components){
  const value=decisions.$spell?.['damageChoice'+row.index]??request.damageChoiceSelections?.[row.index]??request.declaredDamageChoices?.[row.index];
  if((value===undefined||value==='')&&allowMissing)continue;
  if(!row.types.includes(value))throw Error('Choose '+row.label.toLowerCase()+' before applying this spell.');
  selected[row.index]=value;
 }
 return selected;
}
export function describeSpellDamageChoices(request,selected={}){
 return (request.damageChoices?.components||[]).filter(row=>selected[row.index]).map(row=>row.label+': '+selected[row.index]+'.'+(request.declaredDamageChoices?.[row.index]&&request.declaredDamageChoices[row.index]!==selected[row.index]?' DM changed the declared '+request.declaredDamageChoices[row.index]+' choice.':'')).join(' ');
}
