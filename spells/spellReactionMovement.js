import {validReactionMovementProfile,validSpellForcedMovementCapture,proposeSpellForcedMovement,spellMovementCreatureSize} from './spellForcedMovement.js';
import {randomMovementSpeedFacts} from './spellRandomMovement.js';

const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
const signature=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
export function validReactionMovementCapture(request={}){
 if(request.forcedMovement?.profile?.version!==3)return request.capabilities?.includes('reaction-movement-v1')!==true;
 return validSpellForcedMovementCapture(request.forcedMovement)&&validReactionMovementProfile(request.forcedMovement.profile)&&request.schemaVersion===4&&request.maxTargets===1&&request.targets?.length===1&&request.targets[0].collection==='tokens'&&request.sourceCollection==='tokens'&&['str','dex','con','int','wis','cha'].includes(request.save?.ability)&&request.save.success==='half'&&!request.attack&&request.units?.length===0&&request.damage?.length===1&&request.healing?.length===0&&!request.temporaryHp&&['conditions','modifiers','riders','removesConditions'].every(key=>request[key]===undefined||Array.isArray(request[key])&&request[key].length===0)&&['movementDamage','repeatAttack','repeatAction','periodicHealing','terrain','conditionalDamage','damageChoices','damagePool','targetTypeEffects','healingPool','temporaryHpPool','stabilization','entity','areaPlacement','areaBehavior','areaTrigger','followUps','targetFacts'].every(key=>request[key]===undefined);
}
export function assertReactionMovementPayment(request,spellId,profile,{level,visibility}={}){
 if(!request||request.kind==='guided')return;
 if(profile?.version!==3&&request.forcedMovement?.profile?.version!==3)return;
 if(visibility==='dm'||request.spellId!==spellId||request.slotLevel!==level||!validReactionMovementProfile(profile)||!validReactionMovementCapture(request)||!request.capabilities?.includes('reaction-movement-v1')||signature(request.forcedMovement.profile)!==signature(profile))throw Error('The reaction-movement spell or selected resource changed. Review the spell before spending.');
}

// This is a proposal, never a claim that a straight line is the safest/farthest
// legal route. The DM reviews safety and opportunity attacks, or resolves a
// different route explicitly. Remaining turn movement is deliberately unused.
export function reviewReactionSpellMovement({profile,origin,target,actor={},logicalActor=actor,effects=[],inactiveEffectIds=[],baseSpeedChoice,targetSize='',scale,objects=[],context={}}={}){
 if(!validReactionMovementProfile(profile))throw Error('Choose a supported reaction-movement preset.');
 const size=spellMovementCreatureSize(actor,target)||targetSize;
 if(!size)throw Error('Confirm this creature’s footprint before reviewing its reaction movement.');
 const speed=randomMovementSpeedFacts({actor,logicalActor,token:target,effects,inactiveEffectIds,baseSpeedChoice});
 const from={x:Number(target.x),y:Number(target.y),elevation:Number(target.elevation)||0};
 const plan=speed.speed===0?{status:'blocked',from,to:{...from},distanceFeet:0,requestedDistanceFeet:0,reviews:[],reason:'The creature’s current usable walking speed is zero.'}:proposeSpellForcedMovement({profile:{version:1,direction:'push',when:'failed-save',distanceFeet:Math.ceil(speed.speed)},distanceFeet:speed.speed,origin,target,scale,objects,context,targetSize:size});
 return {version:1,footprint:size,speed,plan};
}
export function assertReactionMovementReview(expected,actual){
 if(signature(expected)!==signature(actual))throw Object.assign(Error('The reaction movement’s position, speed, effects or route changed. Preview it again or record the DM resolution.'),{code:'spell-reaction-movement-review-stale'});
}
