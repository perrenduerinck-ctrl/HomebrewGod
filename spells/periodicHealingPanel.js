import {readPeriodicHealingSchedules,periodicHealingOpportunity,selectPeriodicHealingSources} from './periodicHealing.js';
import {periodicHealingActorKey} from './periodicHealingCapture.js';
import {resolvePeriodicHealing,periodicHealingIdentity,periodicHealingEventIdentity,periodicHealingLifeFacts} from './periodicHealingPersistence.js';
const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const bodyKey=token=>token?.linkedCharacterId?'characters:'+token.linkedCharacterId:(token?.linkedMonsterId||token?.linkedMonster?.id)?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
const reasons={
 'waiting-for-target-start':'The next healing tick is at this creature’s next turn start.',
 'waiting-for-world-tick':'The next healing tick follows six campaign seconds.',
 'target-start':'A turn-start healing tick is ready.',
 'world-tick':'A campaign-time healing tick is ready.',
 'missed-target-turns':'Some target turns passed before healing was processed.',
 'target-start-already-passed':'This turn start was not observed in time.',
 'missed-world-ticks':'Campaign time advanced past more than one healing tick.',
 'missed-world-ticks-before-expiration':'The duration ended with healing intervals still unreviewed.',
 'missed-turns-before-expiration':'The duration ended with target turns still unreviewed.',
 'combat-transition-at-world-tick':'Combat began at a time that already received a healing tick. Review whether another is due.',
 'unknown-campaign-time':'The campaign clock needs review.',
 'campaign-time-moved-backward':'The campaign clock moved backward. Repair it before resolving healing.',
 'legacy-monster-turns':'This older effect uses shared monster turn counters. The DM can end it and recreate it to track this creature separately; handle intervening healing with the DM.',
 'physical-turn-history-restarted':'This creature’s turn history was replaced. Review intervening healing with the DM before recreating this effect.',
 'unknown-target-turn':'This creature needs a known initiative turn before automatic healing.',
 'target-turn-moved-backward':'The creature’s turn history moved backward. Review initiative before resolving healing.',
 'invalid-target-turn-gap':'The turn history needs DM review.',
 'duration-ended':'The spell duration has ended.'
};

export function createPeriodicHealingPanel({root,eventRoot=root,getRoomData,getTokens,getActors,getIsDm,getDependencies,onNotice=()=>{},onChange=()=>{}}){
 let scope='',generation=0,signature='',processSignature='',busy=false,again=false,entries=new Map();
 const drafts=new Map(),notices=new Map(),working=new Set();
 const identity=()=>{const d=getDependencies();return JSON.stringify([d.roomCode||'',d.userUid||'',getIsDm()]);};
 const targetFor=row=>getTokens().find(token=>token.id===row.targetTokenId&&token.visibility!=='dm'&&periodicHealingActorKey(token)===row.targetActorKey);
 const aliasesFor=row=>getTokens().filter(token=>token.visibility!=='dm'&&periodicHealingActorKey(token)===row.targetActorKey&&(!row.targetActorKey.startsWith('monsters:')||token.id===row.targetTokenId));
 function stop(){generation++;scope='';signature='';processSignature='';drafts.clear();notices.clear();working.clear();entries.clear();root.replaceChildren();root.hidden=true;}
 function connect(){const next=identity();if(next===scope)return;stop();scope=next;refresh();}
 function refresh(){
  if(!scope||scope!==identity())return;
  const room=getRoomData();let rows;
  try{rows=readPeriodicHealingSchedules(room);}catch(error){root.hidden=false;root.innerHTML='<p role="alert">'+escape(error.message)+'</p>';return;}
  const winners=new Set(selectPeriodicHealingSources(rows.filter(row=>row.status==='active'&&room.worldTime<row.expiresAtWorldTime)).map(row=>row.id));
  entries=new Map(rows.filter(row=>row.status==='active').map(row=>{const event=periodicHealingOpportunity(row,room),token=targetFor(row),actor=getActors().find(actor=>actor.kind+':'+actor.id===bodyKey(token))?.value;return [row.id,{row,event,token,actor,eventIdentity:periodicHealingEventIdentity(row,event),suppressed:!winners.has(row.id)&&room.worldTime<row.expiresAtWorldTime}];}));
  for(const [key,draft]of drafts){if(!entries.has(key)){drafts.delete(key);continue;}if(draft.reviewedRules&&draft.reviewEvent!==entries.get(key).eventIdentity)draft.reviewedRules=false;}
  const history=(Array.isArray(room.spellHealingHistory)?room.spellHealingHistory:[]).slice(-6).reverse(),next=JSON.stringify([[...entries].map(([id,entry])=>[id,entry.row,entry.event.kind,entry.event.reason,entry.event.ticks,entry.token?.name,entry.token?.currentHp,entry.actor?.revision,entry.suppressed,Math.ceil(Math.max(0,entry.row.expiresAtWorldTime-room.worldTime)/60),aliasesFor(entry.row).map(token=>[token.id,token.name]),notices.get(id)]),history,getIsDm(),[...working]]);
  if(next!==signature){
   signature=next;const active=root.ownerDocument.activeElement,card=active?.closest('[data-periodic-healing]'),focus=card&&root.contains(card)?{id:card.dataset.periodicHealing,field:active.dataset.periodicHealingField,start:active.selectionStart,end:active.selectionEnd}:null,scroll=eventRoot.scrollTop,historyOpen=root.querySelector('[data-periodic-healing-history]')?.open,manageOpen=new Set([...root.querySelectorAll('[data-periodic-healing-manage][open]')].map(detail=>detail.closest('[data-periodic-healing]').dataset.periodicHealing));
   root.hidden=!entries.size&&!history.length;root.innerHTML=[...entries.values()].map(render).join('')+(history.length?'<details data-periodic-healing-history '+(historyOpen?'open':'')+'><summary>Recent recurring healing</summary>'+history.map(row=>'<p>'+escape(row.spellName||'Recurring healing')+' · '+Number(row.healing||0)+' HP restored. '+escape(row.reason||'')+'</p>').join('')+'</details>':'');
   for(const detail of root.querySelectorAll('[data-periodic-healing-manage]'))detail.open=manageOpen.has(detail.closest('[data-periodic-healing]').dataset.periodicHealing);
   if(focus){const field=[...root.querySelectorAll('[data-periodic-healing]')].find(card=>card.dataset.periodicHealing===focus.id)?.querySelector('[data-periodic-healing-field="'+focus.field+'"]');if(field){field.focus({preventScroll:true});if(focus.start!=null&&typeof field.setSelectionRange==='function')field.setSelectionRange(focus.start,focus.end);}}eventRoot.scrollTop=scroll;
  }
  const pending=JSON.stringify([scope,room.worldTime,room.spellTurns,rows,getTokens().map(token=>[token.id,token.visibility,token.currentHp,token.linkedCharacterId,token.linkedMonsterId,token.spellForm?.id]),getActors().map(actor=>[actor.kind,actor.id,actor.value.revision])]);
  if(pending!==processSignature){processSignature=pending;queueMicrotask(process);}
 }
 function render({row,event,token,actor,suppressed,eventIdentity}){
  const draft=drafts.get(row.id)||{},notice=notices.get(row.id),review=event.kind==='review'||notice?.needsReview,disabled=working.has(row.id)?'disabled':'',expired=getRoomData().worldTime>=row.expiresAtWorldTime,canResolve=Boolean(event.nextCursor)&&!suppressed;
  const options=aliasesFor(row),life=token&&Number(token.currentHp??token.hp?.current)===0&&bodyKey(token).startsWith('monsters:'),remaining=expired?'The duration has ended.':Math.ceil((row.expiresAtWorldTime-getRoomData().worldTime)/60)+' minute(s) remaining.';
  let html='<article data-periodic-healing="'+escape(row.id)+'"><h4>'+escape(row.spellName)+' · '+escape(token?.name||'Affected creature')+'</h4><p>'+row.profile.amount+' HP at the start of each target turn; outside combat, every six campaign seconds. '+remaining+'</p><p>'+escape(notice?.reason||reasons[event.reason]||'Review this saved healing effect with the DM.')+'</p>'+(suppressed?'<p>A stronger or newer copy supplies normal healing while these spell durations overlap.</p>':'');
  if(!getIsDm())return html+'<p>The DM handles automatic healing and any missed intervals.</p></article>';
  if(review&&event.nextCursor)html+='<p>'+event.ticks+' possible tick(s) require review. Count only ticks that were eligible and were not already supplied by another copy.</p>';
  if(canResolve&&(review||life||!token)){
   if(event.kind==='review'&&event.nextCursor)html+='<label>Eligible missed ticks (0–'+event.ticks+')<input type="number" min="0" max="'+event.ticks+'" step="1" data-periodic-healing-field="reviewedTicks" value="'+escape(draft.reviewedTicks??'')+'" '+disabled+'></label>';
   if(life)html+='<label>Current creature at 0 HP<select data-periodic-healing-field="targetLiving" '+disabled+'><option value="">Needs review</option><option value="living" '+(draft.targetLiving==='living'?'selected':'')+'>Living at 0 HP</option><option value="dead" '+(draft.targetLiving==='dead'?'selected':'')+'>Dead or destroyed</option></select></label>';
   html+='<label><input type="checkbox" data-periodic-healing-field="reviewedRules" '+(draft.reviewedRules&&draft.reviewEvent===eventIdentity?'checked':'')+' '+disabled+'> I checked the current creature, healing restrictions and any already resolved intervals.</label>';
  }
  const compact=!review&&!life&&Boolean(token);if(compact)html+='<details data-periodic-healing-manage><summary>Manage healing effect</summary>';
  html+='<label>Shared note for a recovery, repair or early ending<textarea maxlength="600" data-periodic-healing-field="reason" '+disabled+'>'+escape(draft.reason||'')+'</textarea></label>';
  if((review||life)&&canResolve)html+='<button type="button" data-periodic-healing-action="resolve" '+disabled+'>Apply confirmed healing</button><button type="button" data-periodic-healing-action="skip" '+disabled+'>Skip this interval</button>';
  if(options.some(option=>option.id!==row.targetTokenId))html+='<label>Repair creature token<select data-periodic-healing-field="newTargetTokenId" '+disabled+'><option value="">Choose its current public token</option>'+options.filter(option=>option.id!==row.targetTokenId).map(option=>'<option value="'+escape(option.id)+'" '+(draft.newTargetTokenId===option.id?'selected':'')+'>'+escape(option.name||'Creature token')+'</option>').join('')+'</select></label><button type="button" data-periodic-healing-action="rebind" '+disabled+'>Use selected token</button>';
  return html+'<button type="button" data-periodic-healing-action="end" '+disabled+'>End this healing effect</button>'+(compact?'</details>':'')+'</article>';
 }
 async function process(){
  if(!getIsDm()||!scope||scope!==identity())return;if(busy){again=true;return;}busy=true;const version=generation;
  try{for(const {row,event,token,suppressed}of [...entries.values()]){
   if(version!==generation||scope!==identity()||!getIsDm())return;
   if(event.kind==='none'||event.kind==='review'||event.kind!=='end'&&(!token||suppressed)||working.has(row.id))continue;
   try{const result=await resolvePeriodicHealing({...getDependencies(),scheduleId:row.id,expectedSchedule:periodicHealingIdentity(row),aliasTokenIds:aliasesFor(row).map(token=>token.id)});
    if(version!==generation)return;if(result.needsReview)notices.set(row.id,{needsReview:true,reason:result.reason||reasons[result.opportunity?.reason]||'Review the pending healing interval.'});else notices.delete(row.id);
   }catch(error){if(version===generation)notices.set(row.id,{needsReview:true,reason:error.message});}
  }}catch(error){if(version===generation)onNotice('Recurring healing: '+error.message);}finally{busy=false;if(version===generation){signature='';refresh();onChange();}if(again){again=false;queueMicrotask(process);}}
 }
 function change(event){const field=event.target.closest('[data-periodic-healing-field]'),card=field?.closest('[data-periodic-healing]'),entry=card&&entries.get(card.dataset.periodicHealing);if(!entry)return;const draft=drafts.get(entry.row.id)||{};draft[field.dataset.periodicHealingField]=field.type==='checkbox'?field.checked:field.value;if(field.dataset.periodicHealingField==='reviewedRules'){draft.reviewEvent=entry.eventIdentity;draft.expectedLifeFacts=entry.actor&&entry.token?periodicHealingLifeFacts(entry.actor,entry.token):null;}else if(['reviewedTicks','targetLiving','newTargetTokenId'].includes(field.dataset.periodicHealingField)){draft.reviewedRules=false;const confirm=card.querySelector('[data-periodic-healing-field="reviewedRules"]');if(confirm)confirm.checked=false;}drafts.set(entry.row.id,draft);}
 root.addEventListener('input',change);root.addEventListener('change',change);
 root.addEventListener('click',async event=>{
  const button=event.target.closest('[data-periodic-healing-action]'),card=button?.closest('[data-periodic-healing]'),entry=card&&entries.get(card.dataset.periodicHealing);if(!entry||!getIsDm()||working.has(entry.row.id))return;
  const draft=drafts.get(entry.row.id)||{},version=generation,dependencies=getDependencies();working.add(entry.row.id);signature='';refresh();
  try{const result=await resolvePeriodicHealing({...dependencies,scheduleId:entry.row.id,expectedSchedule:periodicHealingIdentity(entry.row),expectedEvent:draft.reviewEvent,mode:button.dataset.periodicHealingAction,reason:draft.reason||'',reviewedRules:draft.reviewedRules===true,reviewedTicks:draft.reviewedTicks==null||String(draft.reviewedTicks).trim()===''?undefined:Number(draft.reviewedTicks),targetLiving:draft.targetLiving||'',expectedLifeFacts:draft.expectedLifeFacts,newTargetTokenId:draft.newTargetTokenId,aliasTokenIds:aliasesFor(entry.row).map(token=>token.id)});if(version===generation){drafts.delete(entry.row.id);notices.delete(entry.row.id);onNotice(result.alreadyResolved?'This healing event was already resolved.':result.needsReview?'Review the current healing interval.':'Healing decision recorded.');}}
  catch(error){if(version===generation)onNotice(error.message);}finally{working.delete(entry.row.id);if(version===generation){signature='';refresh();onChange();}}
 });
 return {connect,refresh,stop,hasVisible:()=>!root.hidden};
}
