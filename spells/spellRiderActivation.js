import {capturePhysicalTurnExpiry,validPhysicalTurnExpiry,physicalTurnExpiryState} from '../combat/physicalTurnExpiry.js';
import {normalizePhysicalSpellTurns} from '../combat/physicalSpellTurns.js';
import {clearConcentrationForSpell} from '../combat/concentrationChecks.js';
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
const only=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&Object.keys(v).every(key=>keys.includes(key));
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const integer=v=>Number.isSafeInteger(v)&&v>=0;
export function validRiderActivationProfile(v){return Boolean(only(v,['version','trigger','finishOnUse'])&&v.version===1&&v.trigger==='source-next-turn'&&v.finishOnUse===true);}
export function validActivatedRider(rider){return rider.activation===undefined?!rider.modifiers?.some(m=>m.kind==='deferred-incoming-attack-roll'):Boolean(validRiderActivationProfile(rider.activation)&&rider.when==='always'&&rider.duration==='until-end-source-turn'&&rider.nextTurn===true&&rider.consumeOn==='attack-against-target'&&rider.modifiers?.length===1&&rider.modifiers[0].kind==='deferred-incoming-attack-roll'&&rider.modifiers[0].mode==='advantage'&&rider.modifiers[0].against==='source'&&(!rider.modifiers[0].attackCategory||rider.modifiers[0].attackCategory==='any')&&!rider.creatureTypes);}
export function validRiderActivationDefinition(spell,params){
 if(!params.riders?.some(row=>row.activation!==undefined))return true;
 return Number(spell.level)===0&&/^1 action$/i.test(spell.castingTime||'')&&spell.concentration===true&&!spell.attackType&&!spell.saveAbility&&!spell.damage?.length&&!spell.healing?.length&&!spell.effects?.length&&!spell.conditions?.length&&spell.targeting?.target?.type==='creature'&&spell.targeting?.duration?.type==='timed'&&Number(spell.targeting.duration.amount)===1&&spell.targeting.duration.unit==='round'&&params.maxTargets===1&&params.riders.length===1&&params.riders.every(validActivatedRider);
}
export function validRiderActivationRequest(request={}){
 const declared=request.riders?.some(row=>row.activation!==undefined);
 if(request.riderActivationVersion===undefined)return !declared;
 return Boolean(request.riderActivationVersion===1&&request.schemaVersion===4&&request.capabilities?.includes('rider-activation-v1')&&request.turnTimingVersion===1&&declared&&request.riders.length===1&&request.riders.every(validActivatedRider)&&request.concentration===true&&!request.attack&&!request.save&&request.damage?.length===0&&request.healing?.length===0&&request.modifiers?.length===0&&request.conditions?.length===0&&request.units?.length===0&&request.targets?.length===1&&request.maxTargets===1&&request.slotLevel===0);
}
export function captureRiderActivation(request,rider){
 if(rider.activation===undefined)return null;
 if(!validActivatedRider(rider)||!validRiderActivationRequest(request))throw Error('Review the delayed attack benefit before casting.');
 const context=request.castingContext||{},clock=context.spellTurns,initiative=context.initiative||{},key=request.sourceActorKey,tokenId=request.sourceTokenId;
 if(!initiative.combatActive||clock?.schemaVersion!==1||!integer(clock.combatSerial)||!integer(clock.revision)||!id(tokenId))throw Error('This next-turn benefit needs tracked initiative. Use the DM-guided workflow when no next turn is established.');
 let turn;
 if(key?.startsWith('monsters:'))turn=capturePhysicalTurnExpiry({clock,initiative,key,tokenId,phase:'starts'});
 else{
  const row=clock.tokens?.[key];if(!/^characters:[^/]{1,180}$/.test(key||'')||!integer(row?.starts)||!integer(row?.ends))throw Error('Track the original caster’s turns before preparing the delayed attack benefit.');
  turn={key,tokenId,phase:'starts',threshold:row.starts+1,combatSerial:clock.combatSerial,revision:clock.revision};
 }
 const result={version:1,trigger:'source-next-turn',finishOnUse:true,turn};if(!validRiderActivation(result,key,tokenId))throw Error('The next-turn activation needs a supported original caster clock.');return result;
}
export function validRiderActivation(value,sourceActorKey,sourceTokenId){
 if(!only(value,['version','trigger','finishOnUse','turn'])||!validRiderActivationProfile({version:value.version,trigger:value.trigger,finishOnUse:value.finishOnUse}))return false;
 const turn=value.turn;if(turn?.key!==sourceActorKey||turn.tokenId!==sourceTokenId||turn.phase!=='starts')return false;
 if(sourceActorKey?.startsWith('monsters:'))return validPhysicalTurnExpiry(turn);
 return Boolean(only(turn,['key','tokenId','phase','threshold','combatSerial','revision'])&&/^characters:[^/]{1,180}$/.test(sourceActorKey||'')&&id(sourceTokenId)&&Number.isSafeInteger(turn.threshold)&&turn.threshold>0&&integer(turn.combatSerial)&&integer(turn.revision));
}
export function normalizeRiderActivationMetadata(spell,sourceTokenId){
 if(spell.activationVersion===undefined&&spell.activation===undefined&&!spell.activationNeedsReview)return {};
 return spell.activationVersion===1&&!spell.activationNeedsReview&&validRiderActivation(spell.activation,spell.sourceActorKey,sourceTokenId)?{activationVersion:1,activation:{...spell.activation,turn:{...spell.activation.turn}}}:{activationVersion:1,activation:null,activationNeedsReview:true};
}
const review=reason=>({active:false,needsReview:true,reason});
const waiting=()=>({active:false,needsReview:false,reason:''});
export function riderActivationState(effect,context){
 const spell=effect.spell||effect.timing?.spell||{},declared=spell.activationVersion!==undefined||effect.modifiers?.some(m=>m.kind==='deferred-incoming-attack-roll');
 if(!declared)return {active:true,needsReview:false,reason:''};
 if(spell.activationVersion!==1||spell.activationNeedsReview||!validRiderActivation(spell.activation,spell.sourceActorKey,effect.sourceId))return review('The saved next-turn attack activation needs DM review.');
 if(!effect.modifiers?.some(m=>m.kind==='deferred-incoming-attack-roll'&&m.mode==='advantage'&&m.against==='source'))return review('The saved delayed attack modifier needs DM review.');
 if(!context)return review('Verify the caster’s current turn before using this delayed attack benefit.');
 const turn=spell.activation.turn,clock=context.spellTurns,initiative=context.initiative||{};
 const inOrder=Array.isArray(initiative.initiativeOrder)&&initiative.initiativeOrder.some(row=>{const id=row.tokenId||row.id||row;return id===turn.tokenId||turn.key.startsWith('characters:')&&clock?.participants?.[id]===turn.key;});
 if(initiative.combatActive===false||!inOrder&&Array.isArray(initiative.initiativeOrder)||clock?.schemaVersion===1&&clock.combatSerial!==turn.combatSerial){
  if(Number.isFinite(context.worldTime)&&Number.isFinite(effect.duration?.expiresAtWorldTime)&&context.worldTime>=effect.duration.expiresAtWorldTime)return waiting();
  return review('The caster’s next turn is no longer established. Resolve this paid benefit with the DM.');
 }
 if(clock?.schemaVersion!==1||clock.combatSerial!==turn.combatSerial||!integer(clock.revision)||clock.revision<turn.revision)return review('The delayed attack’s turn clock is missing or older than the cast.');
 let count,threshold,current;
 if(turn.version===2){
  const result=physicalTurnExpiryState(turn,context,effect.duration);if(result.needsReview)return review(result.reason);
  try{const physical=normalizePhysicalSpellTurns(clock.physicalTurns);count=physical?.tokens['token:'+turn.tokenId]?.starts;}catch{return review('The caster’s physical turn history needs DM review.');}
  threshold=turn.atCount;current=initiative.currentCombatantId===turn.tokenId;
 }else{
  count=clock.tokens?.[turn.key]?.starts;threshold=turn.threshold;
  current=initiative.currentCombatantId===turn.tokenId||clock.participants?.[initiative.currentCombatantId]===turn.key;
  if(!integer(count)||count<threshold-1)return review('The caster’s next-turn counter is missing or moved backward.');
 }
 return {active:count===threshold&&current,needsReview:false,reason:''};
}
// The preset explicitly finishes this one-use spell when its benefit is spent.
// Never clear a newer concentration, even if it has the same displayed name.
export function finishActivatedRider(state,effect){
 const spell=effect.spell||effect.timing?.spell||{};if(spell.activationVersion!==1)return false;
 return clearConcentrationForSpell(state,spell.id,spell.concentrationStartedAtMillis);
}
