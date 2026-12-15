// Opt-in count contracts keep existing saved recipes and pending casts unchanged.
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
export function validSpellTargetLimitProfile(profile){return plain(profile)&&Object.keys(profile).length===1&&profile.version===1;}
export function validSpellTargetLimitCapture(request={}){
 const limit=request.targetLimit;if(limit===undefined)return true;
 return plain(limit)&&Object.keys(limit).every(key=>['version','maximum'].includes(key))&&limit.version===1&&Number.isInteger(limit.maximum)&&limit.maximum>=1&&limit.maximum<=24&&request.schemaVersion===4&&request.maxTargets===limit.maximum&&Array.isArray(request.targets)&&request.targets.length>=1&&request.targets.length<=limit.maximum&&new Set(request.targets.map(row=>row?.tokenId)).size===request.targets.length&&Array.isArray(request.units)&&request.units.length===0;
}
export function assertSpellTargetLimitPayment(request,spellId,expected,{slotLevel,visibility,declared=false}={}){
 if(!request||request.kind==='guided')return;
 if(!expected&&!declared&&request.targetLimit===undefined)return;
 if(!expected||visibility==='dm'||request.spellId!==spellId||slotLevel!==request.slotLevel||!validSpellTargetLimitCapture(request)||request.targetLimit?.maximum!==expected.maximum||!Array.isArray(request.capabilities)||!request.capabilities.includes('target-limit-v1'))throw Error('The spell target limit or selected resource changed. Choose the targets again before casting.');
}
