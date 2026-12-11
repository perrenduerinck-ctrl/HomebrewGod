// Frozen published PR 115 resolver protocol (20c07f17159c0121868f7d4057bf9e88f2aee06d).
// New result semantics declare capabilities. Older resolvers reject schema 4;
// schema-4 resolvers also reject capabilities they do not understand.
export function validSpellOutcomeProtocol(request={}){
 if(request.riders!==undefined&&!Array.isArray(request.riders))return false;
 const required=[...(request.forcedMovement?.profile?.version===2?['random-movement-v1']:[]),...(request.repeatAction!==undefined?['repeat-attack-use-v1']:[]),...(request.repeatAttack!==undefined?['repeat-attacks-v1']:[]),...(request.followUps?.version===2?['target-follow-ups-v1']:[]),...(request.periodicHealing!==undefined?['periodic-healing-v1']:[]),...(request.terrain!==undefined?[request.terrain?.version===2?'ground-terrain-v2':'ground-terrain-v1']:[]),...(request.linkedTargets!==undefined?['linked-targets-v1']:[]),...(request.riders?.some(row=>row?.consumeOn==='saving-throw-made')?['rider-save-consumption-v1']:[]),...(request.movementDamage!==undefined?['movement-damage-v1']:[]),...(request.followUps!==undefined?['secondary-effects-v1']:[]),...(request.damageChoices!==undefined?['damage-type-choice-v1']:[]),...(request.targetTypeEffects!==undefined?['target-type-effects-v1']:[]),...(request.conditions?.some(row=>row?.duration&&typeof row.duration==='object')?['condition-timing-v1']:[])];
 if([1,2,3].includes(request.schemaVersion))return required.length===0&&request.capabilities===undefined;
 const values=request.capabilities;
 return request.schemaVersion===4&&Array.isArray(values)&&values.length>0&&values.length<=8&&new Set(values).size===values.length&&values.length===required.length&&values.every(value=>required.includes(value));
}
