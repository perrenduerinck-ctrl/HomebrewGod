import {readJumpMobility} from '../spells/spellMobilityProfile.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const exact=(value,keys)=>plain(value)&&Object.keys(value).length===keys.length&&Object.keys(value).every(key=>keys.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const number=(value,max=100000)=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=max;
const position=value=>exact(value,['x','y','elevation'])&&number(value.x,100)&&number(value.y,100)&&typeof value.elevation==='number'&&Number.isFinite(value.elevation)&&Math.abs(value.elevation)<=100000;

export function readJumpStrength(actor={}){
 const value=actor.abilities?.scores?.str??actor.abilities?.strength??actor.abilities?.str??actor.abilityScores?.str??actor.strength;
 return typeof value==='number'&&Number.isSafeInteger(value)&&value>=1&&value<=1000?value:null;
}

export function creatureJumpDistances(actor,{effects=[],token={},worldTime}={}){
 const strength=readJumpStrength(actor);if(strength===null)return {needsReview:true,reason:'Set the actual creature’s Strength before authorizing its jump.'};
 const targetActorKey=token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId||token.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'',mobility=readJumpMobility(effects,{targetActorKey,tokenId:token.id,worldTime});if(mobility.needsReview)return mobility;
 const modifier=Math.floor((strength-10)/2),runningLong=strength*mobility.multiplier,runningHigh=Math.max(0,3+modifier)*mobility.multiplier;
 return {needsReview:false,strength,modifier,multiplier:mobility.multiplier,runningLong,standingLong:runningLong/2,runningHigh,standingHigh:runningHigh/2,effectIds:mobility.effectIds};
}

const intentFields=['version','kind','approach','sourceActorKey','sourceTokenId','strength','multiplier','movementSpent','movementMode','start','landing','horizontalFeet','peakHeightFeet'];
export function validJumpIntent(value){
 return exact(value,intentFields)&&value.version===1&&['long','high'].includes(value.kind)&&['standing','running'].includes(value.approach)&&actorKey(value.sourceActorKey)&&id(value.sourceTokenId)&&Number.isSafeInteger(value.strength)&&value.strength>=1&&value.strength<=1000&&Number.isInteger(value.multiplier)&&value.multiplier>=1&&value.multiplier<=10&&number(value.movementSpent)&&value.movementMode==='walk'&&position(value.start)&&position(value.landing)&&number(value.horizontalFeet)&&number(value.peakHeightFeet)&&value.peakHeightFeet>=Math.max(0,value.landing.elevation-value.start.elevation);
}

export function captureJumpIntent({kind='long',approach='standing',actor,token,effects=[],worldTime,movement,start,landing,horizontalFeet,peakHeightFeet=0}){
 const profile=creatureJumpDistances(actor,{effects,token,worldTime});if(profile.needsReview)throw Error(profile.reason);
 const sourceActorKey=token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId||token.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'',intent={version:1,kind,approach,sourceActorKey,sourceTokenId:token.id,strength:profile.strength,multiplier:profile.multiplier,movementSpent:movement.movementSpent,movementMode:movement.movementMode,start:structuredClone(start),landing:structuredClone(landing),horizontalFeet,peakHeightFeet};
 if(!validJumpIntent(intent))throw Error('Choose the actual jump type, ground route, landing and peak height.');return intent;
}

export function inspectJumpIntent(intent,{actor,token,effects=[],worldTime,movement,verifiedHorizontalFeet}={}){
 if(!validJumpIntent(intent))throw Error('Review the original jump declaration.');
 const key=token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId||token.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
 if(key!==intent.sourceActorKey||token.id!==intent.sourceTokenId||token.visibility==='dm'||token.spellForm||actor.visibility==='dm'||actor.combat?.activeSpellForm||actor.spellcasting?.activeSpellForm)throw Error('Use the actual original public jumping creature.');
 const profile=creatureJumpDistances(actor,{effects,token,worldTime});if(profile.needsReview)throw Error(profile.reason);
 if(profile.strength!==intent.strength||profile.multiplier!==intent.multiplier||movement.movementSpent!==intent.movementSpent||movement.movementMode!=='walk'||movement.combatActive!==true||movement.activeTokenId!==token.id)throw Error('The jump benefit, Strength, turn movement or movement mode changed. Preview it again.');
 if(['x','y','elevation'].some(key=>Math.abs(Number(token[key]??0)-intent.start[key])>.001))throw Error('The creature moved before the jump was approved. Preview it again.');
 if(!number(verifiedHorizontalFeet)||Math.abs(verifiedHorizontalFeet-intent.horizontalFeet)>.01)throw Error('The measured horizontal jump route changed. Preview it again.');
 if(intent.approach==='running'&&movement.movementSpent<10)throw Error('A running jump requires a reviewed ten-foot on-foot run-up already paid through normal movement.');
 const longLimit=intent.approach==='running'?profile.runningLong:profile.standingLong,highLimit=intent.approach==='running'?profile.runningHigh:profile.standingHigh;
 if(intent.horizontalFeet>longLimit+.001||intent.peakHeightFeet>highLimit+.001)throw Error('The declared jump exceeds this creature’s current horizontal or vertical distance.');
 // Ordinary jumps spend movement; descending from a peak does not mint more
 // movement. The DM reviews physical arcs/support and handles actual falls.
 const distanceFeet=Math.max(intent.horizontalFeet,intent.peakHeightFeet),costMultiplier=Number(movement.jumpCostMultiplier??1);
 if(distanceFeet<=0)throw Error('Declare an actual jump distance or height.');
 if(!number(costMultiplier,10)||costMultiplier<1)throw Error('Review the current terrain and movement cost.');
 const costFeet=distanceFeet*costMultiplier;if(costFeet>movement.movementRemaining+.001)throw Error('This jump exceeds the actual remaining movement; jumping grants no extra speed.');
 return {version:1,kind:intent.kind,approach:intent.approach,strength:profile.strength,multiplier:profile.multiplier,longLimit,highLimit,distanceFeet,costFeet,landing:structuredClone(intent.landing)};
}

export function reviewJumpIntent(intent,context={}){
 const result=inspectJumpIntent(intent,context),review=context.review||{};
 if(review.routeReviewed!==true||review.landingReviewed!==true||typeof review.note!=='string'||!review.note.trim()||review.note.length>1000)throw Error('Record the DM’s actual route, obstacles, landing/support and any separate falling outcome.');
 if(intent.approach==='running'&&review.runUpReviewed!==true)throw Error('Confirm the actual paid ten-foot on-foot run-up.');
 if(result.distanceFeet<=0)throw Error('Declare an actual jump distance or height.');
 return {...result,review:{routeReviewed:true,landingReviewed:true,runUpReviewed:intent.approach==='running',note:review.note.trim()}};
}
