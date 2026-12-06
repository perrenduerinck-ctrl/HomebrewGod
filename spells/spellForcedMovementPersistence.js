import {proposeSpellForcedMovement,spellMovementDistance,spellMovementCreatureSize,validSpellForcedMovementCapture} from './spellForcedMovement.js';
const close=(a,b)=>['x','y'].every(k=>Number.isFinite(Number(a?.[k]))&&Number.isFinite(Number(b?.[k]))&&Math.abs(Number(a[k])-Number(b[k]))<.000001)&&Math.abs(Number(a?.elevation||0)-Number(b?.elevation||0))<.000001;
const link=t=>t.linkedCharacterId?'characters:'+t.linkedCharacterId:t.linkedMonsterId||t.linkedMonster?.id?'monsters:'+(t.linkedMonsterId||t.linkedMonster.id):'';
export async function prepareSpellForcedMovement(tx,{db,doc,roomCode,request,entry,actor,rule,damage=0,decision={},objectCache=new Map()}){
 const action=decision.forcedMoveAction;
 if(action==='manual'){
  const reason=decision.forcedMoveReason;if(typeof reason!=='string'||!reason.trim()||reason.length>500)throw new Error('Record why the DM is resolving this spell movement manually.');
  return {status:'manual',reason:reason.trim(),distanceFeet:0};
 }
 if(action!=='move'||decision.forcedMoveConfirmed!==true)throw new Error('Preview and confirm this spell movement, or record a DM resolution, before applying its results.');
 if(entry.token.spellForm&&Number.isFinite(Number(entry.token.currentHp))&&damage>=Number(entry.token.currentHp))throw new Error('This damage may revert the form and change its footprint. Record the DM movement resolution for the resulting creature.');
 const capture=request.forcedMovement,snapshot=decision.forcedMoveSnapshot;
 if(!validSpellForcedMovementCapture(capture)||!capture.origin||!capture.scale)throw new Error('This older cast has no saved origin or map scale. Record a DM movement resolution.');
 if(!snapshot||!close(snapshot.from,entry.token)||String(snapshot.formId||'')!==String(entry.token.spellForm?.id||'')||snapshot.linkKey!==link(entry.token))throw new Error('The target moved or changed form. Preview the spell movement again before applying results.');
 if(!Array.isArray(snapshot.objectRefs)||snapshot.objectRefs.length>300||new Set(snapshot.objectRefs.map(r=>r?.collection+':'+r?.id)).size!==snapshot.objectRefs.length)throw new Error('Refresh the saved map-object checks for this movement.');
 const objects=[];
 for(const reference of snapshot.objectRefs){
  if(!reference||!['objects','dmObjects'].includes(reference.collection)||typeof reference.id!=='string'||!reference.id||reference.id.length>180||reference.id.includes('/')||!Number.isInteger(reference.revision)||reference.revision<1)throw new Error('An invalid map-object reference needs DM review.');
  const key=reference.collection+':'+reference.id;let current=objectCache.get(key);if(!current){const saved=await tx.get(doc(db,'rooms',roomCode,reference.collection,reference.id));if(!saved.exists())throw new Error('A route object was removed. Preview the spell movement again.');current={...saved.data(),id:reference.id};objectCache.set(key,current);}if(Number(current.revision||1)!==reference.revision)throw new Error('A route object changed. Preview the spell movement again.');objects.push(current);
 }
 const requested=spellMovementDistance(rule,decision.forcedMoveDistanceFeet);
 if(request.movementDamage&&snapshot.requestedDistanceFeet!==requested)throw Error('The selected pull distance changed. Preview and confirm the movement again.');
 const size=spellMovementCreatureSize(actor,entry.token)||decision.forcedMoveSize||'';
 if(rule.maximumSize&&!size)throw new Error('Confirm this creature’s size before using the movement preset.');
 const plan=proposeSpellForcedMovement({profile:rule,distanceFeet:requested,origin:capture.origin,target:{...entry.token,x:Number(entry.token.x),y:Number(entry.token.y),elevation:Number(entry.token.elevation)||0},targetSize:size,scale:capture.scale,objects,context:{mapId:request.mapId,sceneId:request.sceneId,floorId:request.floorId}});
 if(plan.status==='needs-direction')throw new Error('The cast and target share a position. Record a DM movement resolution instead of inventing a direction.');
 if(!close(plan.to,snapshot.to))throw new Error('The proposed destination changed. Preview the spell movement again.');
 if(plan.status==='ready'){entry.token.x=plan.to.x;entry.token.y=plan.to.y;if(rule.path==='spatial')entry.token.elevation=plan.to.elevation;}
 return {status:plan.status==='ready'?'moved':plan.status,from:plan.from,to:plan.to,distanceFeet:plan.distanceFeet,requestedDistanceFeet:plan.requestedDistanceFeet,reason:plan.reason||'The DM confirmed the route and unmodeled terrain.',direction:rule.direction};
}
