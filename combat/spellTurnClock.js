import {capturePhysicalTurnExpiry,physicalTurnExpiryState,legacyMonsterTurnExpiryState} from './physicalTurnExpiry.js';
import {normalizePhysicalSpellTurns,advancePhysicalSpellTurns} from './physicalSpellTurns.js';
import {isGuidedSpellCast} from '../spells/guidedSpellCasts.js';
// Public turn counters contain only keys derived from verified public tokens.
// Counters are monotonic within a fight; order edits and navigation do not invent
// additional turns. Effects store a compact threshold, not a copy of history.
const integer=v=>Number.isSafeInteger(v)&&v>=0?v:0;
export function spellTurnKey(token={}) {
 if(!token||token.visibility==='dm'||!token.id)return '';
 return token.linkedCharacterId?'characters:'+token.linkedCharacterId:(token.linkedMonsterId||token.linkedMonster?.id)?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'token:'+token.id;
}
export function normalizeSpellTurns(value={}) {
 const tokens=Object.fromEntries(Object.entries(value?.tokens||{}).filter(([key,v])=>/^(characters|monsters|token):/.test(key)&&key.length<=240&&v&&typeof v==='object').slice(-4096).map(([key,v])=>[key,{starts:integer(v.starts),ends:integer(v.ends)}]));
 const participants=Object.fromEntries(Object.entries(value?.participants||{}).filter(([id,key])=>id.length<=180&&typeof key==='string'&&/^(characters|monsters|token):/.test(key)&&key.length<=240));
 return {...(value?.physicalTurns!==undefined?{physicalTurns:normalizePhysicalSpellTurns(value.physicalTurns)}:{}),schemaVersion:1,combatSerial:integer(value?.combatSerial),revision:integer(value?.revision),highWaterTurnCounter:integer(value?.highWaterTurnCounter),activeKey:typeof value?.activeKey==='string'?value.activeKey:'',tokens,participants};
}
export function advanceSpellTurns(value,previous={},next={}, {fromToken=null,toToken=null,participants=null}={}) {
 const clock=normalizeSpellTurns(value),from=spellTurnKey(fromToken),to=spellTurnKey(toToken);
 const nextIds=new Set((next.initiativeOrder||[]).map(t=>t.tokenId||t.id||t));
 clock.participants=Object.fromEntries(Object.entries(participants||clock.participants).filter(([id])=>nextIds.has(id)));
 for(const token of [fromToken,toToken]){const key=spellTurnKey(token);if(key&&nextIds.has(token.id))clock.participants[token.id]=key;}clock.activeKey=next.combatActive?to:'';
 const start=next.combatActive===true&&previous.combatActive!==true,end=previous.combatActive===true&&next.combatActive!==true;
 const forward=previous.combatActive===true&&next.combatActive===true&&integer(next.turnCounter)>Math.max(integer(previous.turnCounter),clock.highWaterTurnCounter);
 clock.physicalTurns=advancePhysicalSpellTurns(clock.physicalTurns,{start,forward,end,revision:clock.revision,fromId:from?fromToken.id:'',toId:to?toToken.id:'',participantIds:Object.keys(clock.participants)});
 if(!start&&!end&&!forward)return clock;
 if(start){clock.combatSerial++;clock.tokens={};clock.highWaterTurnCounter=integer(next.turnCounter);}
 else clock.highWaterTurnCounter=Math.max(clock.highWaterTurnCounter,integer(next.turnCounter));
 const bump=(key,phase)=>{if(!key)return;const entry=clock.tokens[key]||{starts:0,ends:0};clock.tokens[key]={...entry,[phase]:entry[phase]+1};};
 if(end||forward)bump(from,'ends');if(start||forward)bump(to,'starts');clock.revision++;
 return clock;
}
export async function prepareSpellTurnTransition(transaction,{db,doc,roomCode,clock,previous,next}) {
 const read=async id=>{if(!id)return null;const snap=await transaction.get(doc(db,'rooms',roomCode,'tokens',id));return snap.exists()?{...snap.data(),id}:null;};
 const fromToken=await read(previous.currentCombatantId),toToken=previous.currentCombatantId===next.currentCombatantId?fromToken:await read(next.currentCombatantId);
 const participants={...normalizeSpellTurns(clock).participants};if(previous.currentCombatantId&&!spellTurnKey(fromToken))delete participants[previous.currentCombatantId];if(next.currentCombatantId&&!spellTurnKey(toToken))delete participants[next.currentCombatantId];const oldIds=new Set((previous.initiativeOrder||[]).map(t=>t.tokenId||t.id||t));
 for(const entry of next.initiativeOrder||[]){const id=entry.tokenId||entry.id||entry;if(clock?.schemaVersion===1&&oldIds.has(id))continue;const token=id===fromToken?.id?fromToken:id===toToken?.id?toToken:await read(id),key=spellTurnKey(token);if(key)participants[id]=key;else delete participants[id];}
 return advanceSpellTurns(clock,previous,next,{fromToken,toToken,participants});
}
export function captureSpellTurnAnchor(request,room,sourceActorKey='') {
 if(request?.turnTimingVersion!==undefined&&request.turnTimingVersion!==1||request?.poolTurnTimingVersion!==undefined&&request.poolTurnTimingVersion!==1)throw Error('This saved turn timing version needs DM review.');
 if(request?.kind==='guided'&&(!isGuidedSpellCast(request)||sourceActorKey&&request.sourceActorKey!==sourceActorKey))throw new Error('The guided cast does not belong to this casting creature.');
 if(room?.spellTurns?.schemaVersion!==1||!Array.isArray(request?.targets)){
  const source=sourceActorKey||request?.sourceActorKey||'',physicalRequired=request?.turnTimingVersion===1&&(room?.initiativeState?.combatActive||request?.castingContext?.initiative?.combatActive)&&(request.riders||[]).some(rule=>/^until-(start|end)-(source|target)-turn$/.test(rule.duration||'')&&(rule.duration.includes('source')?source.startsWith('monsters:'):request.targets?.some(target=>target.monsterId)));
  if(physicalRequired)throw Error('The physical creature turn history needs DM review before casting.');
  return request;
 }
 const clock=normalizeSpellTurns(room.spellTurns),keys=[sourceActorKey||request.sourceActorKey||'token:'+request.sourceTokenId,...request.targets.map(t=>t.characterId?'characters:'+t.characterId:t.monsterId?'monsters:'+t.monsterId:'token:'+t.tokenId)];
 const captured={...request,sourceActorKey:sourceActorKey||request.sourceActorKey||'',castingContext:{...request.castingContext,worldTime:room.worldTime==null?Number(request.castingContext?.worldTime)||0:Number(room.worldTime)||0,initiative:{combatActive:room.initiativeState?.combatActive===true,currentCombatantId:room.initiativeState?.currentCombatantId||'',turnCounter:Number(room.initiativeState?.turnCounter)||0,initiativeOrder:(room.initiativeState?.initiativeOrder||[]).map(t=>({tokenId:t.tokenId||t.id||t}))},spellTurns:{schemaVersion:1,combatSerial:clock.combatSerial,revision:clock.revision,activeKey:clock.activeKey,tokens:Object.fromEntries([...new Set(keys)].map(key=>[key,clock.tokens[key]||{starts:0,ends:0}]))}}};
 if(request.turnTimingVersion===1||request.poolTurnTimingVersion===1){
  const current=captured.castingContext.initiative.currentCombatantId;
  if(!Object.hasOwn(clock.participants,current)){captured.castingContext.initiative.currentCombatantId='';captured.castingContext.spellTurns.activeKey='';}
  captured.castingContext.initiative.initiativeOrder=captured.castingContext.initiative.initiativeOrder.filter(row=>Object.hasOwn(clock.participants,row.tokenId));
  if(!keys.includes(clock.activeKey))captured.castingContext.spellTurns.activeKey='';
  const bindings=[[request.sourceTokenId,captured.sourceActorKey],...request.targets.map(target=>[target.tokenId,target.characterId?'characters:'+target.characterId:target.monsterId?'monsters:'+target.monsterId:'token:'+target.tokenId])].filter(([id,key])=>key?.startsWith('monsters:')&&clock.participants[id]===key),selected=new Set(bindings.map(([id])=>'token:'+id));
  captured.castingContext.spellTurns.participants=Object.fromEntries(bindings);
  if(clock.physicalTurns)captured.castingContext.spellTurns.physicalTurns={version:1,generation:clock.physicalTurns.generation,tokens:Object.fromEntries(Object.entries(clock.physicalTurns.tokens).filter(([key])=>selected.has(key)).map(([key,row])=>[key,{...row}]))};
  for(const rider of request.riders||[])for(const target of request.targets)prepareSpellTurnExpiry(captured,rider,target);
 }
 return captured;
}
export function prepareSpellTurnExpiry(request,rule,target) {
 const mode=rule?.duration,clock=request.castingContext?.spellTurns,initiative=request.castingContext?.initiative;
 if(request?.turnTimingVersion!==undefined&&request.turnTimingVersion!==1||request?.poolTurnTimingVersion!==undefined&&request.poolTurnTimingVersion!==1)throw Error('This saved turn timing version needs DM review.');
 if(!initiative?.combatActive||!/^until-(start|end)-(source|target)-turn$/.test(mode||''))return null;
 const source=mode.includes('source'),tokenId=source?request.sourceTokenId:target.tokenId;
 const key=source?(request.sourceActorKey||'token:'+tokenId):target.characterId?'characters:'+target.characterId:target.monsterId?'monsters:'+target.monsterId:'token:'+tokenId;
 const phase=mode.includes('start')?'starts':'ends';
 const next=Boolean(rule.nextTurn||rule.nextSourceTurn&&source||rule.nextTargetTurn&&!source);
 if((request.turnTimingVersion===1||request.poolTurnTimingVersion===1)&&key.startsWith('monsters:'))return capturePhysicalTurnExpiry({clock,initiative,key,tokenId,phase,nextTurn:next});
 if(clock?.schemaVersion!==1)return null;
 const count=integer(clock.tokens?.[key]?.[phase]);
 const extra=phase==='ends'&&next&&(initiative.currentCombatantId===tokenId||clock.activeKey===key)?2:1;
 return {key,tokenId,phase,threshold:count+extra,combatSerial:integer(clock.combatSerial),revision:integer(clock.revision)};
}
export function spellTurnExpiryReason(expiry,context,duration) {
 if(!expiry)return null;
 if(expiry.version!==undefined)return physicalTurnExpiryState(expiry,context,duration).expirationReason;
 if(expiry.key?.startsWith('monsters:'))return legacyMonsterTurnExpiryState(expiry,context,duration).expirationReason;
 const clock=context.spellTurns;
 if(clock?.schemaVersion===1&&clock.combatSerial===expiry.combatSerial&&integer(clock.tokens?.[expiry.key]?.[expiry.phase])>=expiry.threshold)return 'turn-duration-expired';
 const initiative=context.initiative||{},inOrder=initiative.initiativeOrder?.some(t=>(t.tokenId||t.id||t)===expiry.tokenId||clock?.participants?.[t.tokenId||t.id||t]===expiry.key);
 if((!initiative.combatActive||!inOrder||clock?.combatSerial!==expiry.combatSerial)&&duration.expiresAtWorldTime!=null&&Number(context.worldTime)>=duration.expiresAtWorldTime)return 'world-time-expired';
 return '';
}
