import {captureSpellMovementOrigin,validSpellForcedMovementCapture,validForcedMovementProfile,spellMovementCreatureSize} from './spellForcedMovement.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
export function validMovementDamageProfile(profile){
 return plain(profile)&&Object.keys(profile).every(key=>['version','withinFeet'].includes(key))&&profile.version===1&&Number.isFinite(profile.withinFeet)&&profile.withinFeet>=0&&profile.withinFeet<=100;
}
export function validMovementDamageCapture(request){
 if(request?.movementDamage===undefined)return request?.forcedMovement?.profile?.path!=='spatial';
 const movement=request.forcedMovement;
 return validMovementDamageProfile(request.movementDamage)&&validSpellForcedMovementCapture(movement)&&Boolean(movement.origin&&movement.scale)&&Number.isFinite(movement.origin.elevation)&&movement.profile.direction==='pull'&&movement.profile.when==='failed-save'&&movement.profile.path==='spatial'&&movement.profile.optional===true&&request.maxTargets===1&&request.save?.success==='none'&&!request.attack&&Array.isArray(request.targets)&&request.targets.length===1&&Array.isArray(request.units)&&request.units.length===0&&Array.isArray(request.damage)&&request.damage.length===1&&Array.isArray(request.healing)&&request.healing.length===0&&!request.temporaryHp&&['conditions','modifiers','riders','removesConditions'].every(key=>request[key]===undefined||Array.isArray(request[key])&&request[key].length===0)&&['conditionalDamage','damageChoices','damagePool','targetTypeEffects','healingPool','temporaryHpPool','temporaryHpRoll','stabilization','entity','areaPlacement','areaBehavior','areaTrigger','followUps'].every(key=>request[key]===undefined);
}
export function assertMovementDamageSource(request,source,actor={}){
 const current=captureSpellMovementOrigin(source),origin=request.forcedMovement?.origin;
 if(!validMovementDamageCapture(request)||!current||!origin||['x','y','elevation'].some(key=>Math.abs(current[key]-origin[key])>.000001)||(spellMovementCreatureSize(actor,source)||'medium')!==(origin.sizeCategory||'medium'))throw Error('The caster moved or changed footprint. Dismiss this result and resolve the movement-dependent spell with the DM.');
 return current;
}
export function assertMovementDamagePayment(request,spellId,profile,movement,{level,visibility}={}){
 if(!request||request.kind==='guided')return;
 if(!profile&&request.movementDamage===undefined)return;
 const captured=request.forcedMovement?.profile;
 if(visibility==='dm'||request.sourceCollection!=='tokens'||request.spellId!==spellId||request.slotLevel!==level||!validMovementDamageProfile(profile)||!validForcedMovementProfile(movement)||!validMovementDamageCapture(request)||request.movementDamage.withinFeet!==profile.withinFeet||new Set([...Object.keys(movement),...Object.keys(captured)]).size!==Object.keys(movement).length||Object.keys(movement).some(key=>movement[key]!==captured[key]))throw Error('The movement-dependent spell rules or selected resource changed. Review the original spell before spending.');
}
// Ordinary amount consumers never see damage before movement is resolved.
export function holdSpellMovementDamage(request,amounts){
 if(!request.movementDamage)return amounts;
 if(!validMovementDamageCapture(request))throw Error('This saved movement-dependent damage needs DM review.');
 if(!amounts.forcedMovement)return {...amounts,movementDamage:{status:'not-triggered',eligible:false}};
 return {...amounts,damage:0,movementDamage:{status:'awaiting-movement',potentialDamage:amounts.damage},results:amounts.results.map(row=>({...row,damage:0,movementDamage:{potentialDamage:row.damage}}))};
}
export function resolveSpellMovementDamage(request,amounts,source,target,sourceActor={}){
 if(!request.movementDamage||amounts.movementDamage?.status!=='awaiting-movement')return amounts;
 const origin=assertMovementDamageSource(request,source,sourceActor),ending=captureSpellMovementOrigin(target),scale=request.forcedMovement.scale;
 if(!ending)throw Error('Set the target’s actual ending position before resolving movement-dependent damage.');
 const distanceFeet=Math.hypot((ending.x-origin.x)*scale.feetPerPercentX,(ending.y-origin.y)*scale.feetPerPercentY,ending.elevation-origin.elevation),eligible=distanceFeet<=request.movementDamage.withinFeet+.000001;
 const receipt={status:'resolved',eligible,distanceFeet:Math.round(distanceFeet*10000)/10000,withinFeet:request.movementDamage.withinFeet,mode:amounts.forcedMovement?.status==='manual'?'manual-position':'checked-position'};
 const results=amounts.results.map(row=>({...row,damage:eligible?row.movementDamage.potentialDamage:0,movementDamage:{...receipt,potentialDamage:row.movementDamage.potentialDamage}}));
 return {...amounts,damage:results.reduce((sum,row)=>sum+row.damage,0),results,movementDamage:{...receipt,potentialDamage:amounts.movementDamage.potentialDamage},notes:[amounts.notes,'Ending distance '+receipt.distanceFeet+' feet; '+(eligible?'within':'beyond')+' the '+receipt.withinFeet+'-foot damage limit.'].filter(Boolean).join(' ')};
}
