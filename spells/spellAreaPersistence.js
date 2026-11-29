import {runActorTransaction} from '../combat/actorTransaction.js';
import {synchronizeActionEconomy,applyActionEconomyCommand,toCombatTurnDocument,hydrateActorSpellTurnState} from '../combat/actionEconomy.js';
import {getSpellcasterBlockReason} from './spellCastingRules.js';
import {queueSpellOutcome} from './spellOutcomes.js';
import {getSpellAreaProfile,spellAreaActive,spellAreaTrigger,spellAreaEventKey,tokenInsideSpellArea,followSpellArea,observedSpellAreaEntry,spellAreaTriggerZone,createSpellAreaTriggerRequest} from './spellAreas.js';

// The source cursor and each queued roll commit together. Two open DM tabs cannot
// create two results for one turn, and reconnecting does not replay a whole fight.
export async function advanceSpellArea({db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceKind,sourceActorId,areaId,context={},manualEntryTokenId='',observedEntry=null,movePoint=null,ramTokenId='',moveCommandId=globalThis.crypto.randomUUID(),getCurrentScope=()=>({roomCode,userUid}),random=Math.random}) {
  if(!['characters','monsters'].includes(sourceKind))throw new Error('Invalid spellcaster.');
  return runActorTransaction({db,doc,runTransaction,roomCode,userUid,sourceKind,sourceActorId,getCurrentScope},async (tx,captureActorRevision)=>{
    const scope=getCurrentScope();if(scope.roomCode!==roomCode||scope.userUid!==userUid)throw new Error('The room or account changed.');
    const roomRef=doc(db,'rooms',roomCode),sourceRef=doc(db,'rooms',roomCode,sourceKind,sourceActorId);
    const [roomSnap,sourceSnap]=await Promise.all([tx.get(roomRef),tx.get(sourceRef)]);
    if(!roomSnap.exists()||roomSnap.data().dmUid!==userUid)throw new Error('Only the room DM can resolve spell areas.');
    captureActorRevision(sourceSnap);if(!sourceSnap.exists())return [];
    const actor=structuredClone(sourceSnap.data()),state=sourceKind==='characters'?(actor.combat||={}):(actor.spellcasting||={});
    const zone=state.spellAreas?.find(z=>z.id===areaId);if(!zone||zone.status!=='active')return [];
    const room=roomSnap.data(),initiative=room.initiativeState||{},now={...context,worldTime:room.worldTime??context.worldTime,initiative};
    const persist=()=>{const current=getCurrentScope();if(current.roomCode!==roomCode||current.userUid!==userUid)throw new Error('The room or account changed.');return tx.update(sourceRef,{[sourceKind==='characters'?'combat':'spellcasting']:state,revision:(Number(sourceSnap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});};
    if(!spellAreaActive(zone,state,now)){zone.status='ended';persist();return [];}
    if(String(room.currentMap?.id||room.currentMapId||'')!==zone.mapId)return [];
    const caster=await tx.get(doc(db,'rooms',roomCode,zone.sourceCollection,zone.sourceTokenId));
    const sourceLink=sourceKind==='characters'?'linkedCharacterId':'linkedMonsterId';
    if(!caster.exists()||String(caster.data()[sourceLink]||caster.data().linkedMonster?.id||'')!==sourceActorId||String(caster.data().sceneId||'')!==zone.sceneId||String(caster.data().floorId||'')!==zone.floorId){zone.status='ended';persist();return [];}
    const beforeArea=JSON.stringify(zone.area);const followed=followSpellArea(zone,caster.data());zone.area=followed.area;zone.sourceElevation=followed.sourceElevation??0;
    if(ramTokenId&&!movePoint)throw new Error('Choose the sphere destination before ramming a creature.');
    if(movePoint) {
      const profile=getSpellAreaProfile(zone);if(!profile?.moveFeet)throw new Error('This area cannot be moved.');
      if(typeof moveCommandId!=='string'||!moveCommandId||moveCommandId.length>180)throw new Error('A valid area move ID is required.');
      const previous=(Array.isArray(zone.moveReceipts)?zone.moveReceipts:[]).find(r=>r.id===moveCommandId);if(previous)return previous.requestIds;
      if(![movePoint.x,movePoint.y].every(v=>Number.isFinite(v)&&v>=0&&v<=100))throw new Error('Choose a point on the map.');
      const feet=Math.hypot((movePoint.x-zone.area.x)/zone.area.radiusX*(zone.radiusFeet||5),(movePoint.y-zone.area.y)/zone.area.radiusY*(zone.radiusFeet||5));
      if(feet>profile.moveFeet+.001)throw new Error('This spell area can move up to '+profile.moveFeet+' feet per '+(profile.moveAction||'action')+'.');
      const blocked=getSpellcasterBlockReason(actor,{token:caster.data(),actorKind:sourceKind==='monsters'?'monster':'character'});if(blocked)throw new Error(blocked);
      if(initiative.combatActive){if(initiative.currentCombatantId!==zone.sourceTokenId)throw new Error('Move this area on its caster turn.');if(!zone.cursor?.combatActive||zone.cursor.turnCounter!==(Number(initiative.turnCounter)||0)||zone.cursor.tokenId!==initiative.currentCombatantId)throw new Error('Wait for this area turn triggers to synchronize, then move it.');}
      const moved={...zone,area:{...zone.area,x:movePoint.x,y:movePoint.y}};
      let ram=null;if(ramTokenId){if(!initiative.combatActive)throw new Error('Start initiative to resolve a ram using a bonus action.');if(!spellAreaTrigger(zone,'ram'))throw new Error('This area has no ram trigger.');const snap=await tx.get(doc(db,'rooms',roomCode,'tokens',ramTokenId));if(!snap.exists()||!tokenInsideSpellArea(moved,{...snap.data(),id:ramTokenId}))throw new Error('The sphere destination must touch the chosen ram target on the same floor.');ram={...snap.data(),id:ramTokenId};}
      const economyRef=doc(db,'rooms',roomCode,'combatTurns',zone.sourceTokenId);let economy=null;
      if(initiative.combatActive){const saved=await tx.get(economyRef);const synced=synchronizeActionEconomy(saved.exists()?saved.data():{},initiative,zone.sourceTokenId);const hydrated=hydrateActorSpellTurnState(synced,state.spellTurnState,synced.turnKey);economy=applyActionEconomyCommand(hydrated,{type:'spell-area-move',resource:profile.moveAction==='bonus-action'?'bonus':'action',actorUid:userUid,updatedAtMillis:Date.now()});}
      zone.area=moved.area;const queued=[];
      if(ram){const request=createSpellAreaTriggerRequest(zone,ram,'ram',{initiative,worldTime:now.worldTime,random});queueSpellOutcome(actor,request,sourceKind);zone.receipts=[...(zone.receipts||[]),spellAreaEventKey(zone,ram,'ram',Number(initiative.turnCounter)||0)].slice(-128);queued.push(request.id);}
      zone.moveReceipts=[...(Array.isArray(zone.moveReceipts)?zone.moveReceipts:[]),{id:moveCommandId,requestIds:queued}].slice(-8);
      persist();if(economy)tx.set(economyRef,{...toCombatTurnDocument(economy),updatedAt:serverTimestamp()});return queued;
    }
    zone.receipts=Array.isArray(zone.receipts)?zone.receipts:[];
    const counter=Number(initiative.turnCounter)||0,old=zone.cursor||{},events=[];
    const newCombat=initiative.combatActive&&(!old.combatActive||counter<old.turnCounter);
    if(newCombat){zone.combatEpoch=(Number(zone.combatEpoch)||0)+1;zone.expiresAtTurnCounter=counter+Math.max(1,Math.ceil((zone.expiresAtWorldTime-Number(now.worldTime||0))/6))*Math.max(1,initiative.initiativeOrder?.length||1);}
    if(manualEntryTokenId){
      if(!initiative.combatActive)throw new Error('Start initiative to resolve a once-per-turn entry trigger.');
      if(!spellAreaTrigger(zone,'enter'))throw new Error('This area has no entry damage trigger.');
      events.push({tokenId:manualEntryTokenId,phase:'enter',counter});
    } else if(initiative.combatActive && old.combatActive && counter===old.turnCounter+1){
      events.push({tokenId:old.tokenId,phase:'end',counter:old.turnCounter},{tokenId:initiative.currentCombatantId,phase:'start',counter});
    } else if(initiative.combatActive && (newCombat||counter>old.turnCounter)) {
      events.push({tokenId:initiative.currentCombatantId,phase:'start',counter});
    }
    const profile=getSpellAreaProfile(zone),endingArea=zone.area;
    if(!manualEntryTokenId&&profile.driftFeet&&events.some(e=>e.phase==='start'&&e.tokenId===zone.sourceTokenId)){
      const source=caster.data(),radius=zone.radiusFeet||5,dx=(zone.area.x-Number(source.x))/zone.area.radiusX*radius,dy=(zone.area.y-Number(source.y))/zone.area.radiusY*radius,length=Math.hypot(dx,dy);
      if(Number.isFinite(length)&&length>0)zone.area={...zone.area,x:zone.area.x+dx/length*profile.driftFeet/radius*zone.area.radiusX,y:zone.area.y+dy/length*profile.driftFeet/radius*zone.area.radiusY};
    }
    const supported=events.filter(e=>e.tokenId&&spellAreaTrigger(zone,e.phase));
    const snapshots=await Promise.all(supported.map(e=>tx.get(doc(db,'rooms',roomCode,'tokens',e.tokenId))));
    const queued=[];
    for(const [i,event] of supported.entries()){
      if(!snapshots[i].exists())continue;
      const token={...snapshots[i].data(),id:event.tokenId};
      if(observedEntry&&event.phase==='enter'){if(Number(token.x)!==Number(observedEntry.to?.x)||Number(token.y)!==Number(observedEntry.to?.y)||Number(token.elevation||0)!==Number(observedEntry.to?.elevation||0)||!observedSpellAreaEntry(zone,{...token,...observedEntry.from},token))continue;}else if(!tokenInsideSpellArea(spellAreaTriggerZone(event.phase==='end'?{...zone,area:endingArea}:zone,event.phase),token))continue;
      const receipt=spellAreaEventKey(zone,token,event.phase,event.counter);
      if(zone.receipts.includes(receipt))continue;
      const request=createSpellAreaTriggerRequest(zone,token,event.phase,{initiative,worldTime:now.worldTime,random}),id=request.id;
      queueSpellOutcome(actor,request,sourceKind);zone.receipts.push(receipt);queued.push(id);
    }
    zone.receipts=zone.receipts.slice(-128);
    const next={turnCounter:counter,tokenId:initiative.currentCombatantId||'',combatActive:initiative.combatActive===true};
    const changed=JSON.stringify(old)!==JSON.stringify(next);
    // Manual entry must not swallow an unprocessed start/end transition.
    if(!manualEntryTokenId)zone.cursor=next;
    if(queued.length||(!manualEntryTokenId&&changed)||beforeArea!==JSON.stringify(zone.area))persist();
    const finalScope=getCurrentScope();if(finalScope.roomCode!==roomCode||finalScope.userUid!==userUid)throw new Error('The room or account changed.');
    return queued;
  });
}
