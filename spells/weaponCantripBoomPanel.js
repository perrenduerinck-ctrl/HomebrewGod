import {createBoomMovementObserver} from './weaponCantripBoomObserver.js';
import {readWeaponCantripBooms,weaponCantripBoomTiming} from './weaponCantripBoom.js';
import {commandWeaponCantripBoom} from './weaponCantripBoomPersistence.js';
import {chargedProjectilePosition} from './chargedProjectiles.js';
const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export function createWeaponCantripBoomPanel({root,getRoomData,getActors,getTokens,getIsDm,getUserUid,getDependencies,onNotice=()=>{},onChange=()=>{},onReveal=()=>{}}){
 const document=root.ownerDocument,drafts=new Map(),entries=new Map(),busy=new Set();let scope='',signature='',visible=false,epoch=0;
 const observer=createBoomMovementObserver({getRoomData,getActors,getTokens,getIsDm,getDependencies,onNotice,onChange:()=>{signature='';refresh();onChange();}});
 const identity=()=>{const d=getDependencies();return JSON.stringify([d.roomCode,d.userUid,getIsDm()]);};
 function draft(id){if(!drafts.has(id))drafts.set(id,{commandId:crypto.randomUUID(),distanceFeet:'',note:'',willing:false,beforeExpiry:false,sameBody:false,overlapReviewed:false,noMissedTrigger:false,expectedTarget:''});return drafts.get(id);}
 function stop(){observer.stop();epoch++;scope='';signature='';visible=false;drafts.clear();entries.clear();busy.clear();root.replaceChildren();root.hidden=true;}
 function buttons(card,row){const d=draft(row.id),ready=d.note.trim().length>=10;for(const button of card.querySelectorAll('[data-boom-command]'))button.disabled=row.status!=='pending'||busy.has(row.id)||!ready||button.dataset.boomCommand==='queue'&&!(d.distanceFeet.trim()!==''&&Number(d.distanceFeet)>=5&&Number(d.distanceFeet)<=100000&&d.willing&&d.beforeExpiry&&d.sameBody&&d.overlapReviewed&&d.expectedTarget)||button.dataset.boomCommand==='expire'&&(!d.noMissedTrigger||weaponCantripBoomTiming(row,getRoomData())!=='elapsed');}
 function refresh(force=false){
  const current=identity();if(current!==scope){stop();scope=current;}
  const owned=new Set(getActors().filter(source=>source.kind==='characters'&&source.value.ownerUid===getUserUid()).map(source=>source.id));let events;
  try{events=readWeaponCantripBooms(getRoomData()).filter(row=>getIsDm()||owned.has(row.sourceActorId));}catch(error){visible=true;root.hidden=false;root.textContent=error.message;return;}
  observer.refresh(events);
  visible=events.length>0;root.hidden=!visible;if(!visible){root.replaceChildren();return;}
  const next=JSON.stringify([events.map(row=>[row,weaponCantripBoomTiming(row,getRoomData())]),getIsDm(),getTokens().map(token=>[token.id,chargedProjectilePosition(token),token.movedAtMillis]),events.map(row=>observer.error(row.id))]);
  if(!force&&signature===next)return;
  if(!force&&root.contains(document.activeElement)&&/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)){
   // Keep typed decisions and focus, but never leave expiry buttons using an
   // older clock merely because an input is focused.
   for(const card of root.querySelectorAll('[data-blade-boom]')){const row=events.find(row=>row.id===card.dataset.bladeBoom);if(row)buttons(card,row);}
   return;
  }
  const historyOpen=root.querySelector('[data-boom-history]')?.open;signature=next;entries.clear();for(const row of events)entries.set(row.id,row);
  const active=events.filter(row=>['pending','queued'].includes(row.status)),history=events.filter(row=>!['pending','queued'].includes(row.status)).slice(-6).reverse();
  root.innerHTML='<h3>Booming Blade follow-ups</h3>'+active.map(row=>{
   const d=draft(row.id),timing=weaponCantripBoomTiming(row,getRoomData()),label=timing==='active'?'Awaiting willing movement':timing==='elapsed'?'Duration elapsed: review any earlier trigger':'Timing needs DM review';
   return '<article data-blade-boom="'+escape(row.id)+'" style="box-sizing:border-box;min-width:0;max-width:100%;padding:10px;margin:8px 0;border:1px solid #58617e;border-radius:8px;overflow-wrap:anywhere"><strong>'+escape(row.spellName)+' · '+escape(row.primary.name)+'</strong><p>Saved movement thunder: '+escape(row.capture.roll.formula)+' = '+row.capture.roll.total+'. Applies once, without critical dice, another attack, action or slot.</p>'+(row.version===2?'<p data-boom-movement-status>'+escape(row.movement.needsReview||('Verified willing travel: '+row.movement.feet+' / 5 feet. Ordinary turn moves are processed automatically while the DM is connected. Free moves, gaps and unsupported cases require review.'))+'</p>':'')+(observer.error(row.id)&&getIsDm()?'<p role="alert">'+escape(observer.error(row.id))+'</p><button type="button" data-boom-retry="'+escape(row.id)+'">Retry movement processing</button>':'')+(row.status==='queued'?'<p>Movement thunder is ready in Spell results.</p><button type="button" data-boom-open="'+escape(row.requestId)+'">Open thunder result</button>':'<p>'+escape(label)+'. Ends at the start of the caster’s next turn (6 seconds outside combat). Dragging a token alone does not establish willing movement.</p>'+(getIsDm()?'<label style="display:grid">Willing distance travelled (feet)<input style="box-sizing:border-box;max-width:100%;min-width:0" type="number" min="5" max="100000" step="any" data-boom-field="distanceFeet" value="'+escape(d.distanceFeet)+'"></label>'+[['willing','At least 5 feet was willing travel; forced movement, teleportation and movement costs do not count.'],['beforeExpiry','This travel triggered the spell before the caster’s next turn or its outside-combat expiry.'],['sameBody','I reviewed the current original creature and body.'],['overlapReviewed','I checked overlapping copies; apply one non-stacking effect only.'],['noMissedTrigger','For expiry only: no earlier willing-movement trigger was missed.']].map(([field,label])=>'<label style="display:flex;gap:6px;margin:8px 0"><input type="checkbox" data-boom-field="'+field+'" '+(d[field]?'checked':'')+'>'+escape(label)+'</label>').join('')+'<label style="display:grid">Shared decision note<textarea style="box-sizing:border-box;max-width:100%;min-width:0" rows="2" maxlength="500" data-boom-field="note">'+escape(d.note)+'</textarea></label><button type="button" data-boom-command="queue">Queue movement thunder</button><button type="button" data-boom-command="expire">Expire without a trigger</button><button type="button" data-boom-command="manual">Record manual resolution</button><p>Expiry confirms no earlier trigger was missed. Manual recording changes no HP. Use it for overlapping copies, private/transformed bodies, unavailable clocks or unsupported movement.</p>':'<p>'+escape(row.version===2?'The DM’s connected client processes supported ordinary turn movement; other paths require a recorded decision.':'This older paid cast uses manual willing-movement, expiry and cleanup decisions by the DM.')+'</p>'))+'</article>';
  }).join('')+(history.length?'<details data-boom-history '+(historyOpen?'open':'')+'><summary>Recent movement-thunder decisions ('+history.length+')</summary>'+history.map(row=>'<p><strong>'+escape(row.spellName)+' · '+escape(row.status)+'</strong> '+escape(row.decision?.note||'')+'</p>').join('')+'</details>':'');
  for(const card of root.querySelectorAll('[data-blade-boom]')){const row=entries.get(card.dataset.bladeBoom);if(row?.status==='pending')buttons(card,row);}
 }
 const fieldChanged=event=>{const field=event.target.closest('[data-boom-field]'),card=field?.closest('[data-blade-boom]');if(!card||!getIsDm())return;const row=entries.get(card.dataset.bladeBoom);if(!row)return;const d=draft(row.id);d[field.dataset.boomField]=field.type==='checkbox'?field.checked:field.value;
  if(field.dataset.boomField==='distanceFeet'){d.willing=false;d.beforeExpiry=false;for(const key of ['willing','beforeExpiry'])card.querySelector('[data-boom-field="'+key+'"]').checked=false;}
  if(field.dataset.boomField==='sameBody'){const target=getTokens().find(token=>token.id===row.primary.tokenId);d.expectedTarget=d.sameBody&&target?chargedProjectilePosition(target):'';}
  buttons(card,row);
 };
 root.addEventListener('input',fieldChanged);root.addEventListener('change',fieldChanged);
 root.addEventListener('click',async event=>{
  const retry=event.target.closest('[data-boom-retry]');if(retry&&getIsDm()){observer.retry(retry.dataset.boomRetry,readWeaponCantripBooms(getRoomData()));return;}
  const open=event.target.closest('[data-boom-open]');if(open){onReveal(open.dataset.boomOpen);return;}
  const button=event.target.closest('[data-boom-command]'),card=button?.closest('[data-blade-boom]');if(!card||!getIsDm())return;const row=entries.get(card.dataset.bladeBoom);if(!row||busy.has(row.id))return;
  const d=draft(row.id),operation=button.dataset.boomCommand,declaration={commandId:d.commandId,eventId:row.id,sourceActorId:row.sourceActorId,operation,note:d.note};if(operation==='queue')Object.assign(declaration,{distanceFeet:d.distanceFeet.trim()===''?null:Number(d.distanceFeet),willing:d.willing,beforeExpiry:d.beforeExpiry,sameBody:d.sameBody,overlapReviewed:d.overlapReviewed,expectedTarget:d.expectedTarget});
  if(operation==='expire')declaration.noMissedTrigger=d.noMissedTrigger;
  const current=scope,generation=epoch;busy.add(row.id);buttons(card,row);
  try{const result=await commandWeaponCantripBoom({...getDependencies(),declaration});if(current!==scope||generation!==epoch)return;drafts.delete(row.id);signature='';refresh(true);onChange();if(result.requestId)onReveal(result.requestId);onNotice(result.alreadyApplied?'This movement decision was already recorded.':operation==='queue'?'Movement thunder queued; apply its saved result.':operation==='expire'?'Booming Blade expired without a trigger; decision recorded.':'Manual resolution recorded; HP was not changed.');}
  catch(error){if(current===scope&&generation===epoch)onNotice(error.message);}
  finally{busy.delete(row.id);if(current===scope&&generation===epoch){const currentCard=[...root.querySelectorAll('[data-blade-boom]')].find(card=>card.dataset.bladeBoom===row.id);if(currentCard)buttons(currentCard,row);}}
 });
 return {refresh,stop,hasVisible:()=>visible};
}
