import {collectDamageResponses} from '../effects/effectModifiers.js';
export const DAMAGE_TYPES=Object.freeze('acid bludgeoning cold fire force lightning necrotic piercing poison psychic radiant slashing thunder'.split(' '));
const has=(values,type)=>values.includes(type)||values.includes('all');
// Apply defenses after attack critical dice and successful-save reductions.
// Resistance rounds down before vulnerability, matching existing spell results.
export function adjustTypedDamageAmount({amount,damageType,immunities=[],resistances=[],vulnerabilities=[],adjustment='normal'}={}){
 if(!Number.isSafeInteger(amount)||amount<0||amount>1000000||typeof damageType!=='string'||!damageType.trim()||damageType.length>40||!['normal','immune','resistant','vulnerable'].includes(adjustment)||[immunities,resistances,vulnerabilities].some(values=>!Array.isArray(values)||values.some(value=>typeof value!=='string')))throw Error('Review the damage amount, type and defenses.');
 const type=damageType.toLowerCase(),immune=has(immunities,type)||adjustment==='immune',resistant=has(resistances,type)||adjustment==='resistant',vulnerable=has(vulnerabilities,type)||adjustment==='vulnerable';
 let damage=amount;if(immune)damage=0;else{if(resistant)damage=Math.floor(damage/2);if(vulnerable)damage*=2;}
 return {damage,immune,resistant,vulnerable};
}
export function resolveTypedDamage({effects=[],category='',...damage}={}){
 const responses=collectDamageResponses(effects,{category});
 if(responses.requiresSourceReview)throw Object.assign(Error('Confirm whether this damage came from a weapon attack, a spell, or another source before using its conditional defenses.'),{code:'damage-source-required'});
 return adjustTypedDamageAmount({...damage,immunities:[...(damage.immunities||[]),...responses.immunity],resistances:[...(damage.resistances||[]),...responses.resistance],vulnerabilities:[...(damage.vulnerabilities||[]),...responses.vulnerability]});
}
