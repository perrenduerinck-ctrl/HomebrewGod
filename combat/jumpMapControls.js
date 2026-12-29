import {chooseJumpPlan} from './jumpPlanDialog.js';
import {creatureJumpDistances,captureJumpIntent} from './jumpMovement.js';
import {submitJumpRequest} from './jumpPersistence.js';
import {deriveMovementDistance} from './movementSystem.js';

export function createJumpMapControls({document,getRoomCode,getUserUid,getRoomData,getContainer,getTokens,getEffects,getMovement,getMeasurement,getDependencies,acquireInteraction,dispatchLifecycle,onSubmitted,onNotice=()=>{}}){
 let overlay=null,resize=null,identity='',cancelTargeting=null;const lifecycles=new Map(),completed=new Set();
 function hide(){resize?.disconnect();resize=null;overlay?.remove();overlay=null;}
 function sync(){const next=JSON.stringify([getRoomCode(),getUserUid()]);if(next!==identity){cancelTargeting?.();identity=next;hide();lifecycles.clear();completed.clear();}return next;}
 function resolved(receipt){
  sync();if(!receipt?.id||!receipt.request||completed.has(receipt.id))return;completed.add(receipt.id);while(completed.size>64)completed.delete(completed.values().next().value);
  const saved=lifecycles.get(receipt.id),token=getTokens().find(token=>token.id===receipt.request.sourceTokenId&&token.visibility!=='dm');lifecycles.delete(receipt.id);hide();
  dispatchLifecycle(saved?.lifecycle||{actionAttemptId:'jump-'+receipt.id,sourceTokenId:receipt.request.sourceTokenId,actorName:token?.name||'Jumping creature',actionName:'Jump',actionKey:'universal:jump'},receipt.status==='applied'?'confirmed':'cancelled',receipt.message);onNotice(receipt.message,receipt.status==='applied'?'success':'');
 }
 function preview(request){
  sync();hide();const container=getContainer();if(!container||request.mapId!==String(getRoomData().currentMap?.id||getRoomData().currentMapId||''))throw Error('Open the original map to preview this jump.');
  if(![...container.querySelectorAll('[data-token-id]')].some(element=>element.dataset.tokenId===request.sourceTokenId))throw Error('Open the original creature’s map and floor to preview this route.');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.dataset.jumpRoute='';svg.setAttribute('aria-hidden','true');svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:55';
  const line=document.createElementNS(svg.namespaceURI,'line'),start=document.createElementNS(svg.namespaceURI,'circle'),end=document.createElementNS(svg.namespaceURI,'circle'),label=document.createElementNS(svg.namespaceURI,'text');line.setAttribute('stroke','#ddbdff');line.setAttribute('stroke-width','3');line.setAttribute('stroke-dasharray','8 5');for(const circle of [start,end]){circle.setAttribute('r','5');circle.setAttribute('fill','#ddbdff');circle.setAttribute('stroke','#151a29');circle.setAttribute('stroke-width','2');}label.setAttribute('fill','#fff');label.setAttribute('stroke','#151a29');label.setAttribute('stroke-width','3');label.setAttribute('paint-order','stroke');label.setAttribute('font-size','14');label.textContent='Proposed '+request.intent.approach+' '+request.intent.kind+' jump · peak '+request.intent.peakHeightFeet+' ft';svg.append(line,start,end,label);container.append(svg);overlay=svg;
  function draw(){const width=container.clientWidth,height=container.clientHeight;if(!width||!height)return;svg.setAttribute('viewBox','0 0 '+width+' '+height);const from={x:request.intent.start.x*width/100,y:request.intent.start.y*height/100},to={x:request.intent.landing.x*width/100,y:request.intent.landing.y*height/100};for(const [key,value] of Object.entries({x1:from.x,y1:from.y,x2:to.x,y2:to.y}))line.setAttribute(key,String(value));for(const [circle,point] of [[start,from],[end,to]]){circle.setAttribute('cx',String(point.x));circle.setAttribute('cy',String(point.y));}label.setAttribute('x',String(Math.max(5,Math.min(width-170,(from.x+to.x)/2))));label.setAttribute('y',String(Math.max(18,(from.y+to.y)/2-12)));}
  draw();const Observer=document.defaultView.ResizeObserver;if(Observer){resize=new Observer(draw);resize.observe(container);}onNotice('The proposed route is shown. The line is a map preview; the actual arc, support and landing still require review.');
 }
 async function begin({token,model,actionKey='universal:jump',actionAttemptId='',actionName='Jump'}={}){
  const operation=sync(),movement=getMovement(),profile=creatureJumpDistances(model?.actor||{},{effects:getEffects(token.id),token,worldTime:getRoomData().worldTime});if(profile.needsReview)throw Error(profile.reason);
  if(movement?.combatActive!==true)return {message:'Jump limits: '+profile.runningLong+' feet running / '+profile.standingLong+' feet standing; '+profile.runningHigh+' feet high / '+profile.standingHigh+' standing. Outside initiative, use normal map controls with the DM; movement is not being tracked.'};
  if(movement.activeTokenId!==token.id)throw Error('Use Jump on the actual creature’s turn.');
  const lifecycle={actionKey,actionAttemptId,sourceTokenId:token.id,actorName:token.name||'Creature',actionName},plan=await chooseJumpPlan({document,profile,movement,token});
  if(!plan)return {state:'cancelled',message:'Jump planning cancelled. No movement was spent.'};if(sync()!==operation)throw Error('The room or account changed during jump planning.');
  const container=getContainer();if(!container)throw Error('Open the actual map before choosing a landing.');
  let release=()=>false,working=false;
  const cleanup=()=>{container.removeEventListener('click',clicked,true);document.removeEventListener('keydown',keyed,true);if(cancelTargeting===cancel)cancelTargeting=null;};
  const cancel=()=>{cleanup();release();dispatchLifecycle(lifecycle,'cancelled','Jump targeting cancelled. No movement was spent.');onNotice('Jump targeting cancelled.');};
  const keyed=event=>{if(event.key==='Escape'){event.preventDefault();cancel();}};
  const clicked=async event=>{
   if(working||event.target.closest?.('.hg-combat-action-bar, #battleTopBar, #spellOutcomesPanel'))return;
   const rect=container.getBoundingClientRect();if(!rect.width||!rect.height)return;const measurement=getMeasurement(container),start={x:Number(token.x),y:Number(token.y),elevation:Number(token.elevation??token.elevationFeet??0)},landing={x:Math.max(0,Math.min(100,(event.clientX-rect.left)/rect.width*100)),y:Math.max(0,Math.min(100,(event.clientY-rect.top)/rect.height*100)),elevation:plan.landingElevation},horizontalFeet=deriveMovementDistance({startPosition:{...start,elevation:0},endPosition:{...landing,elevation:0},measurement}),limit=plan.approach==='running'?profile.runningLong:profile.standingLong;
   event.preventDefault();event.stopImmediatePropagation();if(horizontalFeet>limit+.001){onNotice('That landing is '+horizontalFeet+' feet horizontally. The declared '+plan.approach+' jump limit is '+limit+' feet.','error');return;}
   working=true;cleanup();release();const requestId=globalThis.crypto.randomUUID();lifecycles.set(requestId,{operation,lifecycle});
   try{if(sync()!==operation)throw Error('The room or account changed.');const intent=captureJumpIntent({actor:model.actor,token,effects:getEffects(token.id),worldTime:getRoomData().worldTime,movement:getMovement(),start,landing,horizontalFeet,peakHeightFeet:plan.peakHeightFeet,kind:plan.kind,approach:plan.approach}),submission=await submitJumpRequest({...getDependencies(),tokenId:token.id,requestId,intent,measurement});if(sync()!==operation)return;if(completed.has(requestId))return;onSubmitted(submission);dispatchLifecycle(lifecycle,'awaiting','Jump proposed. The actual route is waiting for DM review; no movement was spent.');onNotice(submission.direct?'Review the actual route and landing in Jump requests.':'Jump requested. Waiting for DM review; no movement was spent.');}
   catch(error){lifecycles.delete(requestId);if(sync()===operation){dispatchLifecycle(lifecycle,'failed',error.message);onNotice(error.message,'error');}}
  };
  release=acquireInteraction({id:'combat-jump',label:'Choose jump landing',cancel:()=>{cleanup();dispatchLifecycle(lifecycle,'cancelled','Jump targeting cancelled.');}});cancelTargeting=cancel;container.addEventListener('click',clicked,true);document.addEventListener('keydown',keyed,true);dispatchLifecycle(lifecycle,'targeting','Choose the actual landing point. Escape cancels without spending movement.');return {state:'targeting',message:'Choose the actual '+plan.approach+' '+plan.kind+' jump landing within '+(plan.approach==='running'?profile.runningLong:profile.standingLong)+' horizontal feet. Escape cancels.'};
 }
 return {begin,preview,hide,resolved,stop(){cancelTargeting?.();hide();lifecycles.clear();completed.clear();identity='';}};
}
