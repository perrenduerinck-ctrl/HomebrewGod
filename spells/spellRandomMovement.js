import {validRandomMovementProfile,validSpellForcedMovementCapture,proposeSpellForcedMovement,spellMovementCreatureSize} from './spellForcedMovement.js';
import {conditionEffects} from '../effects/combatRules.js';
import {calculateEffectModifiers} from '../effects/effectModifiers.js';
import {CORE_CONDITION_DEFINITIONS} from '../effects/effectRegistry.js';

const copy=value=>structuredClone(value);
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const signature=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const same=(a,b)=>signature(a)===signature(b);
const movementStops=new Set(['grappled','paralyzed','petrified','restrained','stunned','unconscious']);
const number=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1000;
function knownSpeed(value){
 if(number(value))return value;
 if(typeof value!=='string')return null;
 const match=value.trim().match(/^(\d+(?:\.\d+)?)\s*(?:ft\.?|feet)?$/i);
 return match&&number(Number(match[1]))?Number(match[1]):null;
}

export function validRandomMovementCapture(request={}){
 if(request.forcedMovement?.profile?.version!==2)return request.capabilities?.includes('random-movement-v1')!==true;
 return validSpellForcedMovementCapture(request.forcedMovement)&&validRandomMovementProfile(request.forcedMovement.profile)&&request.maxTargets===1&&request.targets?.length===1&&request.targets[0].collection==='tokens'&&request.sourceCollection==='tokens'&&request.save?.success==='none'&&!request.attack&&request.units?.length===0&&request.damage?.length===1&&request.healing?.length===0&&!request.temporaryHp&&['conditions','modifiers','riders','removesConditions'].every(key=>Array.isArray(request[key])&&request[key].length===0||request[key]===undefined)&&['movementDamage','repeatAttack','repeatAction','periodicHealing','terrain','conditionalDamage','damageChoices','damagePool','targetTypeEffects','healingPool','temporaryHpPool','stabilization','entity','areaPlacement','areaBehavior','areaTrigger','followUps'].every(key=>request[key]===undefined);
}

export function assertRandomMovementPayment(request,spellId,profile,{level,visibility}={}){
 if(!request||request.kind==='guided')return;
 if(profile?.version!==2&&request.forcedMovement?.profile?.version!==2)return;
 if(visibility==='dm'||request.spellId!==spellId||request.slotLevel!==level||!validRandomMovementProfile(profile)||!validRandomMovementCapture(request)||!same(request.forcedMovement.profile,profile))throw Error('The random-movement spell rules or selected resource changed. Review the spell before spending.');
}

// A turn's remaining movement is deliberately absent. This spell requires a
// usable speed, but neither spends the movement budget nor provokes an attack.
export function randomMovementSpeedFacts({actor={},logicalActor=actor,token={},effects=[],inactiveEffectIds=[],baseSpeedChoice}={}){
 const core=[...conditionEffects(actor,token,{inactiveEffectIds}),...conditionEffects(logicalActor,{}, {inactiveEffectIds})],active=[...core,...effects.filter(effect=>!CORE_CONDITION_DEFINITIONS.includes(effect))];
 const stops=active.filter(effect=>movementStops.has(effect.definitionId||effect.id)).map(effect=>effect.definitionId||effect.id);
 const raw=token.movementSpeeds?.walk??token.movementSpeed??token.walkingSpeed??token.baseSpeed??actor.combat?.baseSpeed?.walk??actor.combat?.speed?.walk??actor.movementSpeed??actor.walkingSpeed??actor.speed?.walk??actor.speed;
 let baseSpeed=knownSpeed(raw),reviewed=false;
 const restricted=calculateEffectModifiers({effects:active}).movementRestricted||stops.length>0;
 if(baseSpeed===null&&baseSpeedChoice!==undefined&&baseSpeedChoice!==''){
  const chosen=typeof baseSpeedChoice==='string'?knownSpeed(baseSpeedChoice):baseSpeedChoice;
  if(!number(chosen))throw Error('Confirm a base walking speed between 0 and 1000 feet.');
  baseSpeed=chosen;reviewed=true;
 }
 if(baseSpeed===null&&!restricted)throw Error('Confirm this creature’s unknown base walking speed, or record a DM movement resolution.');
 const speed=restricted?0:calculateEffectModifiers({base:{speed:baseSpeed},effects:active}).speed;
 if(!number(speed))throw Error('Review the creature’s current speed before resolving random movement.');
 return {baseSpeed,speed,reviewed,restricted,stops:[...new Set(stops)].sort()};
}

export function reviewRandomSpellMovement({profile,origin,target,actor={},logicalActor=actor,effects=[],inactiveEffectIds=[],baseSpeedChoice,targetSize='',scale,objects=[],context={}}={}){
 if(!validRandomMovementProfile(profile))throw Error('Choose a supported random-movement preset.');
 const size=spellMovementCreatureSize(actor,target)||targetSize;
 if(!size)throw Error('Confirm the creature’s footprint before reviewing its four possible routes.');
 const speed=randomMovementSpeedFacts({actor,logicalActor,token:target,effects,inactiveEffectIds,baseSpeedChoice});
 const plans=[1,2,3,4].map(directionRoll=>proposeSpellForcedMovement({profile,origin,target,scale,objects,context,targetSize:size,directionRoll}));
 return {version:1,footprint:size,speed,plans};
}

export function assertRandomMovementReview(expected,current){
 if(!plain(expected)||!same(expected,current))throw Error('The possible routes, footprint or current speed changed. Preview all four routes again.');
}

export function rollRandomMovementDirection(random=Math.random){
 const value=random();if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>=1)throw Error('A random direction could not be rolled. No results were applied.');
 return 1+Math.floor(value*4);
}

// Select only after the DM reviewed every route. Callers memoize the d4 across
// optimistic retries and save this receipt with HP and the DM-only room write.
export function resolveRandomSpellMovement(review,profile,directionRoll,{currentHp}={}){
 if(!validRandomMovementProfile(profile)||!plain(review)||review.version!==1||!Number.isInteger(directionRoll)||directionRoll<1||directionRoll>4||review.plans?.length!==4)throw Error('Review all four possible spell routes before resolving movement.');
 const plan=copy(review.plans[directionRoll-1]);
 if(plan.directionRoll!==directionRoll||!['north','south','east','west'].includes(plan.direction))throw Error('The recorded direction does not match the reviewed route.');
 const blockedLife=typeof currentHp==='number'&&Number.isFinite(currentHp)&&currentHp<=0;
 const cannotMove=review.speed.restricted||review.speed.speed<profile.minimumSpeedFeet||blockedLife;
 return {...plan,status:cannotMove?'ineligible':plan.status==='ready'?'moved':plan.status,to:cannotMove?copy(plan.from):plan.to,distanceFeet:cannotMove?0:plan.distanceFeet,reason:cannotMove?(blockedLife?'The creature has no hit points after this damage.':'The creature cannot move or its speed is below the spell’s minimum.'):plan.reason||'The DM reviewed all four routes; the recorded d4 selected this direction.',roll:{die:4,total:directionRoll},opportunityAttacks:false};
}

export function nextRandomMovementRevision(room={}){
 const old=room.spellRandomMovementRevision??0;
 if(!Number.isSafeInteger(old)||old<0||old>=Number.MAX_SAFE_INTEGER)throw Error('Review the room’s random-movement authority before applying this result.');
 return old+1;
}
