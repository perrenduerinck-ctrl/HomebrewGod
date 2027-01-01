// A record of damage already resolved through the table's normal controls.
// This value never authorizes a second HP write or concentration check.
export function validExternalHitResolution(value){
 const fields=['version','damage','concentrationOutcome','summary','effectsReviewed'];
 return Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===fields.length&&fields.every(k=>Object.hasOwn(value,k))&&value.version===1&&Number.isSafeInteger(value.damage)&&value.damage>=0&&value.damage<=100000&&['not-needed','saved','failed','resolved-with-original-hit'].includes(value.concentrationOutcome)&&typeof value.summary==='string'&&value.summary.trim().length>0&&value.summary.length<=1000&&value.effectsReviewed===true);
}
