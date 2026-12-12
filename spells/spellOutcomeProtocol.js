// New semantics declare capabilities. Published clients reject capabilities
// on legacy result shapes and unknown capabilities on schema 4.
export function validSpellOutcomeProtocol(request={}){
 if(request.targetScopeVersion!==undefined&&request.targetScopeVersion!==1)return false;
 if(request.riders!==undefined&&!Array.isArray(request.riders))return false;
 const required=[...(request.delayedDamage!==undefined?['delayed-damage-v1']:[]),...(request.targetScopeVersion!==undefined?['physical-target-scope-v1']:[]),...(request.maximumHpDamage!==undefined?['maximum-hp-damage-v1']:[]),...(request.forcedMovement?.profile?.version===2?['random-movement-v1']:[]),...(request.repeatAction!==undefined?['repeat-attack-use-v1']:[]),...(request.repeatAttack!==undefined?['repeat-attacks-v1']:[]),...(request.followUps?.version===2?['target-follow-ups-v1']:[]),...(request.periodicHealing!==undefined?[request.periodicHealing?.version===2?'periodic-healing-v2':'periodic-healing-v1']:[]),...(request.terrain!==undefined?[request.terrain?.version===2?'ground-terrain-v2':'ground-terrain-v1']:[]),...(request.linkedTargets!==undefined?['linked-targets-v1']:[]),...(request.riders?.some(row=>row?.consumeOn==='saving-throw-made')?['rider-save-consumption-v1']:[]),...(request.movementDamage!==undefined?['movement-damage-v1']:[]),...(request.followUps!==undefined?['secondary-effects-v1']:[]),...(request.damageChoices!==undefined?['damage-type-choice-v1']:[]),...(request.targetTypeEffects!==undefined?['target-type-effects-v1']:[]),...(request.conditions?.some(row=>row?.duration&&typeof row.duration==='object')?['condition-timing-v1']:[])];
 // Older clients reject capabilities on these legacy result shapes. Keep their
 // specialized HP/pool schema intact while negotiating physical target scope.
 if([1,2,3].includes(request.schemaVersion))return request.targetScopeVersion===1?required.length===1&&Array.isArray(request.capabilities)&&request.capabilities.length===1&&request.capabilities[0]==='physical-target-scope-v1':required.length===0&&request.capabilities===undefined;
 const values=request.capabilities;
 return request.schemaVersion===4&&Array.isArray(values)&&values.length>0&&values.length<=(request.targetScopeVersion===1?16:8)&&new Set(values).size===values.length&&values.length===required.length&&values.every(value=>required.includes(value));
}
