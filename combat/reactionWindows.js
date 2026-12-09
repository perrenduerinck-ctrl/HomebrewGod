import {repeatAttackSourceKey} from '../spells/spellRepeatAttackSource.js';
import {getSpellRequestWardTag} from '../spells/spellBehaviorPresets.js';
// A reaction window is a saved pause in a particular recorded event. It never
// rerolls that event, and owner-writable actor data cannot close the DM's pause.
export const reactionActorKey = token => token?.linkedCharacterId ? 'characters:' + token.linkedCharacterId :
  token?.linkedMonsterId || token?.linkedMonster?.id ? 'monsters:' + (token.linkedMonsterId || token.linkedMonster.id) : '';
export const reactionOwnerKey = token => token?.spellForm?.originalActorKind && token.spellForm.originalActorId ?
  token.spellForm.originalActorKind + ':' + token.spellForm.originalActorId : reactionActorKey(token);
const text = (v, max = 180) => typeof v === 'string' && v.length > 0 && v.length <= max && !v.includes('/');
export const reactionWindows = room => Array.isArray(room?.reactionWindows) ? room.reactionWindows : [];
export const matchesReactionEvent = (window, sourceKind, sourceActorId, requestId) =>
  window?.sourceKind === sourceKind && window.sourceActorId === sourceActorId && window.requestId === requestId;
export function reactionRollSignature(roll) {
  return JSON.stringify([roll?.recordedAtMillis ?? null,roll?.external === true,roll?.mode,roll?.dice,
    roll?.natural,roll?.bonus,roll?.total,roll?.armorClass,roll?.outcome,roll?.extraDice || [],roll?.consumedEffectIds || []]);
}
export function reactionEventSignature(request,unitId,trigger='attack',targetTokenId=unitId) {
 if(trigger!=='ward')return reactionRollSignature(request.attackRolls?.[unitId]);
 const target=request.targets.find(t=>t.tokenId===targetTokenId),key=t=>t.characterId?'characters:'+t.characterId:t.monsterId?'monsters:'+t.monsterId:'token:'+t.tokenId;
 const ids=new Set(request.targets.filter(t=>target&&key(t)===key(target)).map(t=>t.tokenId));
 return JSON.stringify([request.id,request.createdAtMillis,request.spellId,request.slotLevel,getSpellRequestWardTag(request),request.targets.filter(t=>ids.has(t.tokenId)),request.units.filter(u=>ids.has(u.targetId))]);
}
export function reactionNegationForTarget(room,sourceKind,sourceActorId,request,targetId) {
 const target=request.targets.find(t=>t.tokenId===targetId),actor=target?.characterId?'characters:'+target.characterId:target?.monsterId?'monsters:'+target.monsterId:'';
 return reactionWindows(room).find(w=>matchesReactionEvent(w,sourceKind,sourceActorId,request.id)&&w.status==='closed'&&w.trigger==='ward'&&(w.targetTokenId===targetId||actor&&w.targetActorKey===actor)&&w.resolution?.wardTag===getSpellRequestWardTag(request)&&w.finalRollSignature===reactionEventSignature(request,w.unitId,'ward',w.targetTokenId))?.resolution?.spellName || '';
}
export function captureReactionWindow({id = globalThis.crypto.randomUUID(),room,sourceKind,sourceActorId,request,unitId,sourceToken,targetToken}) {
  const trigger=!request.attack&&getSpellRequestWardTag(request)==='force-darts'?'ward':'attack',roll=request.attackRolls?.[unitId],unit=trigger==='ward'?request.targets.find(t=>t.tokenId===unitId):request.units.length?request.units.find(u=>u.id===unitId):request.targets.find(t=>t.tokenId===unitId);
  if (!unit||(unit.targetId||unit.tokenId)!==targetToken.id||trigger==='attack'&&(!request.attack||!roll||!['hit','critical'].includes(roll.outcome))||trigger==='ward'&&!request.units.some(u=>u.targetId===targetToken.id))throw new Error('Record a hit or choose a creature targeted by automatic wardable projectiles.');
  if (sourceToken.visibility==='dm' || targetToken.visibility==='dm' || request.sourceCollection!=='tokens' ||
      !request.targets.some(t=>t.tokenId===targetToken.id && t.collection==='tokens')) throw new Error('Private reactions need the private DM workflow.');
  if (repeatAttackSourceKey(request,sourceToken)!==sourceKind+':'+sourceActorId) throw new Error('The attacking creature changed.');
  const initiative=room.initiativeState || {};
  const window={schemaVersion:1,id,status:'open',trigger,sourceKind,sourceActorId,requestId:request.id,unitId,
    sourceTokenId:sourceToken.id,targetTokenId:targetToken.id,targetActorKey:reactionOwnerKey(targetToken),
    sourceActorKey:reactionActorKey(sourceToken),targetLinkKey:reactionActorKey(targetToken),
    sourceName:String(sourceToken.name || 'Attacker').slice(0,120),targetName:String(targetToken.name || 'Target').slice(0,120),
    mapId:String(room.currentMap?.id || room.currentMapId || ''),sceneId:String(targetToken.sceneId || ''),floorId:String(targetToken.floorId || ''),
    formId:String(targetToken.spellForm?.id || ''),combatActive:initiative.combatActive===true,
    turnCounter:Number(initiative.turnCounter)||0,currentCombatantId:String(initiative.currentCombatantId || ''),combatSerial:Number(room.spellTurns?.combatSerial)||0,
    rollSignature:reactionEventSignature(request,unitId,trigger,targetToken.id),createdAtMillis:Date.now()};
  if (!validReactionWindow(window)) throw new Error('This attack cannot create a valid reaction window.');
  return window;
}
export function validReactionWindow(w) {
  return w && w.schemaVersion===1 && text(w.id) && ['open','closed','cancelled','expired'].includes(w.status) &&
    (!w.trigger||['attack','ward'].includes(w.trigger)) && ['characters','monsters'].includes(w.sourceKind) && ['sourceActorId','requestId','unitId','sourceTokenId','targetTokenId'].every(k=>text(w[k])) &&
    ['targetActorKey','sourceActorKey','targetLinkKey'].every(k=>typeof w[k]==='string'&&w[k].length<=240) &&
    ['mapId','sceneId','floorId','formId','currentCombatantId'].every(k=>typeof w[k]==='string'&&w[k].length<=180) &&
    typeof w.combatActive==='boolean' && ['turnCounter','combatSerial'].every(k=>Number.isSafeInteger(w[k])&&w[k]>=0) &&
    typeof w.rollSignature==='string' && w.rollSignature.length<=18000 && Number.isFinite(w.createdAtMillis) && w.createdAtMillis>=0;
}
export function addReactionWindow(room, window) {
  const rows=reactionWindows(room), existing=rows.find(w=>matchesReactionEvent(w,window.sourceKind,window.sourceActorId,window.requestId)&&
    w.unitId===window.unitId && w.targetTokenId===window.targetTokenId && w.rollSignature===window.rollSignature && w.status==='open');
  if(existing) return {window:existing,rows,alreadyOpen:true};
  if(rows.some(w=>w?.id===window.id))throw new Error('This reaction window ID has already been used.');
  if(rows.filter(w=>w?.status==='open').length>=24)throw new Error('Resolve an open reaction window before opening another.');
  const live=rows.filter(w=>w?.status==='open'||w?.archived!==true),archived=rows.filter(w=>w?.status!=='open'&&w?.archived===true).slice(-16);
  if(live.filter(w=>w?.status!=='open').length>=48)throw new Error('Apply or dismiss previously resolved spell results before opening another reaction. Their saved defenses have been kept.');
  let kept=[...live,...archived,window];if(new TextEncoder().encode(JSON.stringify(kept)).length>400000)kept=[...live,window];
  if(new TextEncoder().encode(JSON.stringify(kept)).length>400000)throw new Error('Apply or dismiss pending spell results before opening more reactions. Their saved defenses have been kept.');
  return {window,rows:kept,alreadyOpen:false};
}
export function reactionContextChanged(window, room, sourceToken, targetToken, request) {
  const i=room.initiativeState || {};
  return request.status!=='pending' || reactionActorKey(sourceToken)!==window.sourceActorKey || reactionActorKey(targetToken)!==window.targetLinkKey ||
    reactionOwnerKey(targetToken)!==window.targetActorKey || sourceToken.visibility==='dm' || targetToken.visibility==='dm' ||
    String(room.currentMap?.id || room.currentMapId || '')!==window.mapId ||
    (request.repeatAction?[targetToken]:[sourceToken,targetToken]).some(t=>String(t.sceneId||'')!==window.sceneId || String(t.floorId||'')!==window.floorId) ||
    String(targetToken.spellForm?.id || '')!==window.formId || (i.combatActive===true)!==window.combatActive ||
    (Number(room.spellTurns?.combatSerial)||0)!==window.combatSerial || window.combatActive &&
    ((Number(i.turnCounter)||0)!==window.turnCounter || String(i.currentCombatantId||'')!==window.currentCombatantId) ||
    reactionEventSignature(request,window.unitId,window.trigger,window.targetTokenId)!==window.rollSignature;
}
export function assertReactionWindowsResolved(room, sourceKind, sourceActorId, request, decisions={}) {
  const latest=new Map();
  for(const window of reactionWindows(room).filter(w=>matchesReactionEvent(w,sourceKind,sourceActorId,request.id))) {
    if(window.status==='open')throw new Error('This attack is paused for a reaction. Resolve or pass the reaction before applying results.');
    if(window.status==='closed'){const prior=latest.get(window.unitId);if(!prior||(window.resolution?.resolvedAtMillis||window.createdAtMillis)>=(prior.resolution?.resolvedAtMillis||prior.createdAtMillis))latest.set(window.unitId,window);}
  }
  for(const window of latest.values()){const roll=request.attackRolls?.[window.unitId];if(window.finalRollSignature&&reactionEventSignature(request,window.unitId,window.trigger,window.targetTokenId)!==window.finalRollSignature)throw new Error('The recorded attack changed after its reaction. Review the reaction before applying results.');const outcome=decisions[window.unitId]?.outcome;if(window.trigger!=='ward'&&outcome&&outcome!=='skip'&&outcome!==roll?.outcome)throw new Error('The reaction changed this attack outcome. Review the saved result before applying damage.');}
}
export function recalculateReactionAttack(roll, {armorClass,externalOutcome,reason}={}) {
  if(typeof reason!=='string'||!reason.trim()||reason.length>500)throw new Error('Record a short reason for the reaction adjustment.');
  if(!roll || !['hit','critical'].includes(roll.outcome))throw new Error('This recorded hit is no longer available for adjustment.');
  let outcome;
  if(roll.external===true) {
    if(!['hit','critical','miss'].includes(externalOutcome))throw new Error('Confirm the new outcome of this externally rolled attack.');
    outcome=externalOutcome;
  } else {
    if(!Number.isInteger(armorClass)||armorClass<1||armorClass>100)throw new Error('Confirm the resulting armor class.');
    outcome=roll.natural===1?'miss':roll.natural===20?'critical':roll.total>=armorClass?(roll.outcome==='critical'?'critical':'hit'):'miss';
  }
  return {...structuredClone(roll),...(roll.external?{}:{armorClass}),outcome,
    notes:[...(roll.notes || []),'Reaction adjustment: '+reason.trim()].slice(-50)};
}
export function compactReactionChoices(rows) {
  return [...rows.filter(r=>r?.status==='pending'),...rows.filter(r=>r?.status!=='pending').slice(-16)];
}

export function validReactionChoice(c) {
 return c&&c.schemaVersion===1&&['id','windowId','requesterUid','targetTokenId'].every(k=>text(c[k]))&&
  ['pass','request','cast-defense'].includes(c.decision)&&['pending','resolved','cancelled','expired'].includes(c.status)&&
  (c.decision!=='cast-defense'||typeof c.optionKey==='string'&&c.optionKey.length>0&&c.optionKey.length<=1200)&&typeof c.message==='string'&&c.message.length<=500&&(c.decision!=='request'||c.message.trim())&&
  typeof c.targetActorKey==='string'&&c.targetActorKey.startsWith('characters:')&&c.targetActorKey.length<=240&&
  Number.isFinite(c.createdAtMillis)&&c.createdAtMillis>=0;
}
