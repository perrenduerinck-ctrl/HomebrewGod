import {validSpellFollowUpCapture,hasUnresolvedSpellFollowUps,spellFollowUpReceipt} from './spellFollowUps.js';
import {recordSpellFollowUp} from './spellFollowUpPersistence.js';
const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const keyFor=(source,request,task)=>JSON.stringify([source.kind,source.id,request.id,task.id]);
export function createSpellFollowUpPanel({root,eventRoot=root,getActors,getIsDm,getUserUid,getDependencies,getContext=()=>({}),onNotice=()=>{}}){
 const drafts=new Map(),busy=new Set();let entries=new Map(),signature='',generation=0;
 function refresh(){
  const all=[];entries=new Map();
  for(const source of getActors()){
   if(!getIsDm()&&source.value.ownerUid!==getUserUid())continue;
   const state=source.kind==='characters'?source.value.combat:source.value.spellcasting;
   for(const request of Array.isArray(state?.spellOutcomes)?state.spellOutcomes:[]){
    if(request?.status!=='applied'||request.followUps===undefined)continue;
    if(!validSpellFollowUpCapture(request)){all.push({source,request,invalid:true});continue;}
    for(const task of request.followUps.tasks){const key=keyFor(source,request,task),entry={source,request,task,key};entries.set(key,entry);all.push(entry);}
   }
  }
  const next=JSON.stringify([all.map(entry=>[entry.key,entry.request,entry.source.value.revision,entry.source.value.identity?.name||entry.source.value.name]),getIsDm(),all.map(entry=>entry.task&&entry.request.followUps?.version===2?Number(getContext().worldTime)>=entry.request.followUps.capturedAtWorldTime+entry.task.delaySeconds:null),[...busy]]);if(next===signature)return;signature=next;
  const focused=root.ownerDocument.activeElement,card=focused?.closest('[data-spell-follow-up]'),focus=card&&root.contains(card)?{key:card.dataset.spellFollowUp,field:focused.dataset.followUpField,start:focused.selectionStart,end:focused.selectionEnd}:null,scroll=eventRoot.scrollTop;
  const openHistory=root.querySelector('[data-follow-up-history]')?.open;
  const pending=all.filter(entry=>entry.invalid||!spellFollowUpReceipt(entry.request,entry.task.id)),history=all.filter(entry=>!entry.invalid&&spellFollowUpReceipt(entry.request,entry.task.id)).sort((a,b)=>spellFollowUpReceipt(b.request,b.task.id).atMillis-spellFollowUpReceipt(a.request,a.task.id).atMillis).slice(0,8);
  root.hidden=!all.length;root.innerHTML=pending.map(render).join('')+(history.length?'<details data-follow-up-history '+(openHistory?'open':'')+'><summary>Secondary effect history ('+history.length+')</summary>'+history.map(render).join('')+'</details>':'');
  if(focus){const restored=[...root.querySelectorAll('[data-spell-follow-up]')].find(row=>row.dataset.spellFollowUp===focus.key)?.querySelector('[data-follow-up-field="'+focus.field+'"]');if(restored){restored.focus({preventScroll:true});if(focus.start!=null)restored.setSelectionRange(focus.start,focus.end);}}
  eventRoot.scrollTop=scroll;for(const key of drafts.keys())if(!entries.has(key))drafts.delete(key);
 }
 function render(entry){
  const {source,request,task,key,invalid}=entry;
  if(invalid)return '<article><h4>'+escape(request.spellName)+' · secondary effects need review</h4><p>This saved secondary rule is unfamiliar. Review its original spell with the DM; it has been retained.</p></article>';
  const receipt=spellFollowUpReceipt(request,task.id),draft=drafts.get(key)||{},area=request.followUps.area,targeted=request.followUps.version===2;
  const contextLabel=targeted?'<p>Saved targets: '+request.followUps.targets.map(target=>escape(target.name)).join(', ')+'. '+(Number(getContext().worldTime)>=request.followUps.capturedAtWorldTime+task.delaySeconds?'The scheduled recovery time has been reached.':'Scheduled recovery is after '+task.delaySeconds+' campaign seconds from cast completion; it has not been reached yet.')+'</p>':'<p>Saved area: '+escape(area.shape==='oriented-box'?'Cube':area.shape==='cone'?'Cone':area.shape)+(['cone','oriented-box'].includes(area.shape)?' · '+escape(area.lengthFeet)+' feet · rotation '+escape((area.directionRadians*180/Math.PI).toFixed(1))+'°'+(area.shape==='cone'?' · opening '+escape(area.angleDegrees.toFixed(1))+'°':''):'')+' at '+escape(area.x.toFixed(2))+', '+escape(area.y.toFixed(2))+'% · map '+escape(request.mapId||'(unspecified)')+' · scene '+escape(request.sceneId||'(default)')+' · floor '+escape(request.floorId||'(default)')+(area.verticalBounds?' · elevation '+escape(area.verticalBounds.minFeet)+'–'+escape(area.verticalBounds.maxFeet)+' feet':' · elevation bounds unavailable')+'.</p>';
  const timingControl=targeted?'<label>Resolution timing<select data-follow-up-field="method"><option value="scheduled" '+(!draft.method||draft.method==='scheduled'?'selected':'')+'>After the scheduled recovery time</option>'+(task.earlyResolution?'<option value="early-exception" '+(draft.method==='early-exception'?'selected':'')+'>Resolve now using the confirmed immediate rule</option>':'')+'</select></label>':'';
  return '<article data-spell-follow-up="'+escape(key)+'"><h4>'+escape(request.spellName)+' · '+escape(task.label)+'</h4><p>'+escape(source.value.identity?.name||source.value.name||'Caster')+' · '+escape(task.instructions)+'</p><p>'+(targeted?'The original spell results are saved. Record the remaining target rule with the DM; this does not change HP or spend another resource.':'The original damage and conditions have resolved. This decision records the remaining rule; it does not change HP, spend another resource or alter map lighting.')+'</p>'+contextLabel+''+(receipt?'<p>'+escape(receipt.outcome==='not-applicable'?'Not applicable: ':'Resolved: ')+escape(receipt.summary)+'</p>'+(receipt.contextReview?'<p>DM context review: '+escape(receipt.contextReview)+'</p>':''):getIsDm()?timingControl+task.prompts.map((prompt,index)=>'<label><input type="checkbox" data-follow-up-field="review-'+index+'" '+(draft['review-'+index]?'checked':'')+'> '+escape(prompt)+'</label>').join('')+'<label>Outcome<textarea data-follow-up-field="summary" maxlength="1000">'+escape(draft.summary||'')+'</textarea></label><label>Context review if the map or facts changed<textarea data-follow-up-field="contextReview" maxlength="500">'+escape(draft.contextReview||'')+'</textarea></label><button type="button" data-follow-up-outcome="resolved" '+(busy.has(key)?'disabled':'')+'>Record secondary effect</button><button type="button" data-follow-up-outcome="not-applicable" '+(busy.has(key)?'disabled':'')+'>Record why it does not apply</button>':'<p>Awaiting the DM’s secondary-effect decision.</p>')+'</article>';
 }
 function draftChange(event){const field=event.target.closest('[data-follow-up-field]'),card=field?.closest('[data-spell-follow-up]');if(!card)return;const key=card.dataset.spellFollowUp,draft=drafts.get(key)||{};draft[field.dataset.followUpField]=field.type==='checkbox'?field.checked:field.value;drafts.set(key,draft);}
 root.addEventListener('input',draftChange);root.addEventListener('change',draftChange);
 root.addEventListener('click',async event=>{
  const button=event.target.closest('[data-follow-up-outcome]'),card=button?.closest('[data-spell-follow-up]'),entry=card&&entries.get(card.dataset.spellFollowUp);
  if(!entry||!getIsDm()||busy.has(entry.key))return;
  const draft=drafts.get(entry.key)||{},operation=generation,dependencies=getDependencies();busy.add(entry.key);refresh();
  try{const result=await recordSpellFollowUp({...dependencies,sourceKind:entry.source.kind,sourceActorId:entry.source.id,requestId:entry.request.id,expectedFollowUps:entry.request.followUps,taskId:entry.task.id,commandId:globalThis.crypto.randomUUID(),outcome:button.dataset.followUpOutcome,summary:draft.summary,contextReview:draft.contextReview||'',method:draft.method||'scheduled',reviewedRules:entry.task.prompts.every((_row,index)=>draft['review-'+index]===true)});if(operation===generation){drafts.delete(entry.key);onNotice(result.changed?'Secondary effect recorded. Original resources and damage are unchanged.':'This decision was already recorded.');}}
  catch(error){if(operation===generation)onNotice(error.message);}finally{busy.delete(entry.key);if(operation===generation){signature='';refresh();}}
 });
 return {refresh,hasVisible:()=>!root.hidden,hasPending:()=>[...entries.values()].some(entry=>hasUnresolvedSpellFollowUps(entry.request)),stop(){generation++;drafts.clear();busy.clear();entries.clear();signature='';root.replaceChildren();root.hidden=true;}};
}
