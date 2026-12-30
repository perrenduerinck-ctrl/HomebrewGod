import {isOriginalGuidedCompanion} from './guidedCompanion.js';
import {recordControlledCantripAction,controlledCantripHistory} from './controlledCantripPersistence.js';
import {isGuidedSpellCast,guidedCastPrompts,guidedSpellCastEnding,guidedDurationNeedsReview} from './guidedSpellCasts.js';
import {recordGuidedSpellDecision} from './guidedSpellPersistence.js';
import {needsGuidedEnvironmentCleanup} from './guidedEnvironmentCleanup.js';
import {guidedEnvironmentBounds} from './guidedEnvironmentBounds.js';
const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const title=value=>String(value||'').replace(/-/g,' ').replace(/\b\w/g,char=>char.toUpperCase());
const keyFor=entry=>JSON.stringify([entry.source.kind,entry.source.id,entry.request.id]);
const live=entry=>['awaiting-dm','active'].includes(entry.request.guided.status)||needsGuidedEnvironmentCleanup(entry.request);

export function createGuidedSpellPanel({root,eventRoot=root,getActors,getIsDm,getUserUid,getDependencies,getContext,getTargets=()=>[],getControlHistory=()=>[],interruptionControl=()=>'',offerReactions=async()=>({}),onNotice=()=>{},onReveal=()=>{}}){
 const drafts=new Map(),inFlight=new Set();let entries=new Map(),signature='',generation=0,busy=false,again=false;
 function collect(){
  const result=[];
  for(const source of getActors()){
   if(!getIsDm()&&source.value.ownerUid!==getUserUid())continue;
   const state=source.kind==='characters'?source.value.combat:source.value.spellcasting;
   for(const request of Array.isArray(state?.spellOutcomes)?state.spellOutcomes:[])if(isGuidedSpellCast(request))result.push({source,request});
  }
  return result;
 }
 function refresh(){
  const all=collect();entries=new Map(all.map(entry=>[keyFor(entry),entry]));
  const next=JSON.stringify([all.map(entry=>[keyFor(entry),entry.request,entry.source.value.revision]),getIsDm(),getContext().worldTime,getControlHistory(),getTargets().filter(token=>token.visibility!=='dm'&&token.collection!=='dmTokens').map(token=>[token.id,token.name,token.linkedCharacterId,token.linkedMonsterId,token.x,token.y,token.sceneId,token.floorId,token.currentHp,token.guidedCompanion])]);
  if(next===signature)return;signature=next;
  const focused=root.contains(root.ownerDocument.activeElement)?root.ownerDocument.activeElement:null,card=focused?.closest('[data-guided-cast]');
  const focus=card&&focused.dataset.guidedField?{key:card.dataset.guidedCast,field:focused.dataset.guidedField,start:focused.selectionStart,end:focused.selectionEnd}:null;
  const scrollTop=eventRoot.scrollTop;
  const detailKey=detail=>JSON.stringify([detail.closest('[data-guided-cast]')?.dataset.guidedCast||'',detail.dataset.guidedDetail||'history']);
  const opened=new Set([...root.querySelectorAll('details[open]')].map(detailKey));
  const active=all.filter(live),history=all.filter(entry=>!live(entry)).sort((a,b)=>(b.request.resolvedAtMillis||0)-(a.request.resolvedAtMillis||0)).slice(0,10);
  root.hidden=!active.length&&!history.length;
  root.innerHTML=active.map(renderCard).join('')+(history.length?'<details data-guided-history><summary>Recent DM decisions ('+history.length+')</summary>'+history.map(renderCard).join('')+'</details>':'');
  for(const card of root.querySelectorAll('[data-guided-cast]'))if(inFlight.has(card.dataset.guidedCast))for(const control of card.querySelectorAll('button,input,select,textarea'))control.disabled=true;
  for(const detail of root.querySelectorAll('details'))if(opened.has(detailKey(detail)))detail.open=true;
  if(focus){const saved=[...root.querySelectorAll('[data-guided-cast]')].find(row=>row.dataset.guidedCast===focus.key)?.querySelector('[data-guided-field="'+focus.field+'"]');if(saved){saved.focus({preventScroll:true});if(focus.start!=null)try{saved.setSelectionRange(focus.start,focus.end);}catch{}}}
  eventRoot.scrollTop=scrollTop;
  for(const key of drafts.keys())if(!entries.has(key))drafts.delete(key);
  queueMicrotask(()=>void reconcile());
 }
 function renderCard(entry){
  const {source,request}=entry,record=request.guided,key=keyFor(entry),draft=drafts.get(key)||{},active=record.status==='active',pending=record.status==='awaiting-dm',cleanupPending=needsGuidedEnvironmentCleanup(request),dm=getIsDm(),selection=record.resourceSelection,stats=record.castingStats;
  const field=(name,label,value,type='textarea')=>'<label>'+label+(type==='textarea'?'<textarea maxlength="'+(name==='contextReview'?500:3000)+'" rows="2" data-guided-field="'+name+'">'+escape(value||'')+'</textarea>':'<input type="checkbox" data-guided-field="'+name+'" '+(value?'checked':'')+'>')+'</label>';
  let controls=[],controlHistoryError='';try{controls=controlledCantripHistory({controlledCantripEvents:getControlHistory()});}catch{controlHistoryError='Control history needs DM review; no new control can be approved until it is repaired.';}
  const attack=record.mode?.mode.control?.attack;
  const hurlFields=attack?'<p>Original ranged spell attack bonus: '+escape(stats.attackBonus??'DM review required')+'; fire damage: '+escape(attack.capture?.formula||'DM must confirm the original cantrip level')+'. Hurling ends the held light even on a miss. Attack, critical damage and defenses use the normal saved result controls.</p><label>Actual hurl target<select data-guided-field="targetTokenId"><option value="">Choose the actual creature</option>'+getTargets().filter(token=>token.visibility!=='dm'&&token.collection!=='dmTokens'&&!token.spellForm&&token.type!=='object'&&token.sourceType!=='object'&&!token.linkedObjectId&&String(token.sceneId||'')===request.sceneId&&String(token.floorId||'')===request.floorId).map(token=>'<option value="'+escape(token.id)+'" '+((draft.targetTokenId||request.targets[0]?.tokenId)===token.id?'selected':'')+'>'+escape(token.name||token.id)+'</option>').join('')+'</select></label><label>DM-reviewed hurl distance (feet; maximum 30)<input type="number" min="0" max="30" step="any" data-guided-field="reviewedDistanceFeet" value="'+escape(draft.reviewedDistanceFeet??'')+'"></label>'+(attack.capture?.characterLevel===null?'<label>Original caster level (only because it was not recorded)<input type="number" min="1" max="20" step="1" data-guided-field="reviewedCharacterLevel" value="'+escape(draft.reviewedCharacterLevel??'')+'"></label>':''):'';
  const ending=guidedSpellCastEnding(request,source.kind==='characters'?source.value.combat:source.value.spellcasting,getContext()),environment=guidedEnvironmentBounds(record);
  const companion=record.mode?.version===3,body=companion?getTargets().filter(token=>token.visibility!=='dm'&&token.collection!=='dmTokens').find(token=>isOriginalGuidedCompanion(token,request)):null;
  const companionFields=companion&&active?'<section data-guided-companion-controls><p>'+(body?'Original invisible force: AC 10; HP '+escape(body.currentHp)+' / 1; Strength 2. Its known marker does not grant sight.':'Original force token is missing or changed; review its actual ending.')+'</p><p>For a new command, review both distances below. Apply the actual path and simple task with normal DM map/object controls. Progress on an already ordered task needs no new command.</p><label>Movement in this command (feet; 0–15)<input type="number" min="0" max="15" step="any" data-guided-field="companionMovementFeet" value="'+escape(draft.companionMovementFeet??'')+'"></label><label>Distance from caster required by the task (feet)<input type="number" min="0" max="100000" step="any" data-guided-field="companionTaskDistanceFeet" value="'+escape(draft.companionTaskDistanceFeet??'')+'"></label></section>':'';
  return '<article data-guided-stage="'+escape(record.status)+'" data-guided-cast="'+escape(key)+'" data-guided-cast-id="'+escape(request.id)+'"><h4>'+escape(record.spell.name)+' · '+(pending?'Waiting for DM':active?'Active':cleanupPending?'Map cleanup needed':title(record.status))+'</h4>'+
   '<p>'+escape(source.value.identity?.name||source.value.name||'Caster')+' · '+escape(selection.level?'Level '+selection.level+' '+(['normal','pact','slot'].includes(selection.kind)?'slot':title(selection.kind)):title(selection.kind))+(selection.castingSourceId?' · '+escape(title(selection.castingSourceId)):'')+(stats.saveDc!==null?' · save DC '+stats.saveDc:'')+'</p>'+
   (record.mode?'<p><strong>'+escape(record.mode.mode.label)+'</strong> · '+escape(record.mode.mode.instructions)+'</p>':'')+(environment?'<p data-guided-environment-bounds>Original '+escape(environment.shape)+' '+escape(environment.sizeKind)+': '+environment.sizeFeet+' feet; original placement range: '+environment.rangeFeet+' feet. Based on the recorded level '+environment.slotLevel+' resource.</p>':'')+(record.alternative?'<p><strong>'+escape(record.alternative.label)+'</strong> · '+escape(record.alternative.instructions)+'</p>':'')+'<p class="hg-guided-text">'+escape(record.declaration.intent)+'</p>'+(record.declaration.targets?'<p>Declared targets: '+escape(record.declaration.targets)+'</p>':'')+
   '<p>'+escape(request.spellDuration||'Special duration')+(record.duration.concentration?' · Concentration':'')+'. Outcome decided by the DM.</p>'+
   (guidedDurationNeedsReview(record)?'<p>This saved upcast uses earlier duration rules. The DM must review its duration and concentration; automatic expiration is paused.</p>':'')+
   (pending?interruptionControl({...entry,key}):'')+
   '<details data-guided-detail="rules"><summary>Rules and DM checklist</summary><ul>'+(record.mode?.mode.prompts||record.alternative?.prompts||guidedCastPrompts(record.spell.family)).map(prompt=>'<li>'+escape(prompt)+'</li>').join('')+'</ul><p class="hg-guided-text">'+escape(record.spell.rules)+'</p></details>'+
   (controlHistoryError&&record.mode?.mode.control?'<p role="alert">'+escape(controlHistoryError)+'</p>':'')+
   (controls.some(row=>row.sourceKind===entry.source.kind&&row.sourceActorId===entry.source.id&&row.requestId===entry.request.id)?'<ol class="hg-guided-controls-history">'+controls.filter(row=>row.sourceKind===entry.source.kind&&row.sourceActorId===entry.source.id&&row.requestId===entry.request.id).map(row=>'<li><strong>'+escape(row.operation)+' ('+escape(row.cost)+')</strong><p class="hg-guided-text">'+escape(row.summary)+'</p></li>').join('')+'</ol>':'')+
   (record.decisions.length?'<ol class="hg-guided-decisions">'+record.decisions.map(row=>'<li><strong>'+escape(title(row.outcome))+'</strong><p class="hg-guided-text">'+escape(row.summary)+'</p></li>').join('')+'</ol>':'')+
   (request.environmentCleanup?.receipt?'<section data-guided-cleanup-record><strong>Environmental cleanup recorded</strong><p class="hg-guided-text">'+escape(request.environmentCleanup.receipt.summary)+'</p>'+(request.environmentCleanup.receipt.contextReview?'<p>'+escape(request.environmentCleanup.receipt.contextReview)+'</p>':'')+'</section>':'')+
   (cleanupPending?'<section data-guided-cleanup><strong>'+escape(record.mode.cleanup.label)+'</strong><p>'+escape(record.mode.cleanup.instructions)+'</p><ul>'+record.mode.cleanup.prompts.map(prompt=>'<li>'+escape(prompt)+'</li>').join('')+'</ul>'+(dm?field('summary','Actual restoration or why nothing needed removal',draft.summary)+field('reviewedRules','I reviewed the original changes and restored only this spell’s environment.',draft.reviewedRules,'checkbox')+field('contextReview','DM review if the original map or caster changed',draft.contextReview)+'<button type="button" data-guided-action="cleanup">Record environmental cleanup</button>':'<p>Waiting for the DM to record the actual cleanup.</p>')+'</section>':'')+
   (ending&&dm?'<p>'+escape(ending.summary)+'</p><button type="button" data-guided-action="sync">Refresh ended spell</button>':
    (pending||active)&&dm?'<div class="hg-guided-form">'+(pending?'<label>Outcome<select data-guided-field="outcome">'+[['resolved','Resolved'],['ongoing','Keep active'],['no-effect','No effect']].filter(([value])=>!record.mode&&!record.influence||value==='no-effect'||(record.duration.kind==='instantaneous'?value==='resolved':value==='ongoing')).map(([value,label])=>'<option value="'+value+'" '+((draft.outcome||((record.mode||record.influence)&&record.duration.kind!=='instantaneous'?'ongoing':'resolved'))===value?'selected':'')+'>'+label+'</option>').join('')+'</select></label>':'')+
    (active&&record.mode?.mode.control?'<label>Spell operation<select data-guided-field="operation">'+record.mode.mode.control.operations.map(row=>'<option value="'+escape(row.id)+'" '+(draft.operation===row.id?'selected':'')+'>'+escape(row.label)+'</option>').join('')+'</select></label><p>'+(record.mode.mode.control.contextPolicy==='dm-fixed-effect'?(environment?'Review the original environment and its actual positions, sight or load limits. Apply actual changes through normal map controls and record only safe shared details.':'Review the original fixed ward, exclusions and actual trigger or notification. This shared record never moves the ward with its caster. Keep secret details private.'):record.spell.family==='illusion'?'Record the actual appearance/image location, observer and result. Apply marker changes with normal map controls. An observer examination uses that creature’s action and check; recording it here does not charge the caster. Keep private perceptions private.':record.mode.mode.control.contextPolicy==='dm-observation'?'Record the actual observation after reviewing range, barriers and visibility. This log is shared; deliver secret details privately.':'Record the new location/object changes. Apply actual markers and light settings with the normal map controls; restore them when the spell ends.')+'</p>':'')+
    hurlFields+companionFields+
    field('summary',active&&record.mode?.mode.control?.contextPolicy==='dm-observation'?'Shared observation and DM result':active&&record.mode?.mode.control?'Location, interaction and result':active?'Why is the spell ending?':'Shared outcome or cancellation reason',draft.summary)+
    (pending||active&&record.mode?.mode.control?field('reviewedRules','I reviewed the spell rules and checklist.',draft.reviewedRules,'checkbox'):'')+
    '<details data-guided-detail="context"><summary>Changed map or caster context</summary>'+field('contextReview','DM review, if the location or caster changed',draft.contextReview)+'</details>'+
    '<div class="hg-spell-outcome-actions"><button type="button" data-guided-action="record">'+(active&&record.mode?.mode.control?'Record spell operation':active?'End spell':'Record DM decision')+'</button>'+(pending?'<button type="button" data-guided-action="cancel">Cancel cast</button>':'')+'</div></div>':pending?'<p>Waiting for the DM to record the outcome.</p>':'')+'</article>';
 }
 root.addEventListener('input',event=>{
  const field=event.target.closest('[data-guided-field]'),card=field?.closest('[data-guided-cast]');if(!card||inFlight.has(card.dataset.guidedCast))return;
  const draft={...(drafts.get(card.dataset.guidedCast)||{})};draft[field.dataset.guidedField]=field.type==='checkbox'?field.checked:field.value;drafts.set(card.dataset.guidedCast,draft);
 });
 root.addEventListener('change',event=>{if(event.target.closest('[data-guided-field]'))event.target.dispatchEvent(new root.ownerDocument.defaultView.Event('input',{bubbles:true}));});
 root.addEventListener('click',async event=>{
  const button=event.target.closest('[data-guided-action]'),card=button?.closest('[data-guided-cast]'),entry=card&&entries.get(card.dataset.guidedCast);if(!entry||!getIsDm()||inFlight.has(card.dataset.guidedCast))return;
  const current=generation,draft=structuredClone(drafts.get(card.dataset.guidedCast)||{}),action=button.dataset.guidedAction;
  // Read the actual current form, including fields entered just after a saved
  // snapshot arrived. A previous request's finalizer must not erase that input.
  for(const field of card.querySelectorAll('[data-guided-field]'))draft[field.dataset.guidedField]=field.type==='checkbox'?field.checked:field.value;
  drafts.set(card.dataset.guidedCast,draft);
  inFlight.add(card.dataset.guidedCast);
  for(const control of card.querySelectorAll('button,input,select,textarea'))control.disabled=true;
  try{
   if(action==='record'&&entry.request.status==='pending'){const offered=await offerReactions({...entry,key:keyFor(entry)});if(current!==generation)return;if(offered.stack?.status==='open')throw Error('This spell is paused for Counterspell reactions. Resolve or pass them before recording its outcome.');}
   if(action==='record'&&entry.request.guided.status==='active'&&entry.request.guided.mode?.mode.control){await recordControlledCantripAction({...getDependencies(),sourceKind:entry.source.kind,sourceActorId:entry.source.id,requestId:entry.request.id,commandId:globalThis.crypto.randomUUID(),operation:draft.operation||entry.request.guided.mode.mode.control.operations[0].id,...(entry.request.guided.mode?.version===3&&['command-task','range-command-end'].includes(draft.operation||entry.request.guided.mode.mode.control.operations[0].id)?{companionReview:{movementFeet:draft.companionMovementFeet!==undefined&&draft.companionMovementFeet!==''?Number(draft.companionMovementFeet):null,taskDistanceFeet:draft.companionTaskDistanceFeet!==undefined&&draft.companionTaskDistanceFeet!==''?Number(draft.companionTaskDistanceFeet):null}}:{}),summary:draft.summary||'',contextReview:draft.contextReview||'',reviewedRules:draft.reviewedRules===true,targetTokenId:draft.targetTokenId||entry.request.targets[0]?.tokenId||'',reviewedDistanceFeet:draft.reviewedDistanceFeet!==undefined&&draft.reviewedDistanceFeet!==''?Number(draft.reviewedDistanceFeet):undefined,reviewedCharacterLevel:draft.reviewedCharacterLevel?Number(draft.reviewedCharacterLevel):null});if(current!==generation)return;drafts.delete(card.dataset.guidedCast);signature='';refresh();onNotice('Spell operation and action cost saved.');onReveal();return;}
   const result=await recordGuidedSpellDecision({...getDependencies(),sourceKind:entry.source.kind,sourceActorId:entry.source.id,requestId:entry.request.id,commandId:globalThis.crypto.randomUUID(),outcome:action==='cleanup'?'cleanup':action==='cancel'?'cancelled':entry.request.guided.status==='active'?'end':draft.outcome||((entry.request.guided.mode||entry.request.guided.influence)&&entry.request.guided.duration.kind!=='instantaneous'?'ongoing':'resolved'),summary:draft.summary||'',contextReview:draft.contextReview||'',reviewedRules:draft.reviewedRules===true,targetTokenId:draft.targetTokenId||entry.request.targets[0]?.tokenId||'',reviewedDistanceFeet:draft.reviewedDistanceFeet!==undefined&&draft.reviewedDistanceFeet!==''?Number(draft.reviewedDistanceFeet):undefined,reviewedCharacterLevel:draft.reviewedCharacterLevel?Number(draft.reviewedCharacterLevel):null,sync:action==='sync'});
   if(current!==generation)return;drafts.delete(card.dataset.guidedCast);onNotice(result.changed?'Guided spell decision saved.':'This guided spell was already updated.');onReveal();
  }catch(error){if(current===generation)onNotice(error.message||'The guided spell decision was not saved.');}
  finally{if(current===generation){inFlight.delete(card.dataset.guidedCast);signature='';refresh();}}
 });
 async function reconcile(){
  if(!getIsDm())return;if(busy){again=true;return;}busy=true;const current=generation;
  try{for(const entry of collect().filter(live)){if(current!==generation)return;const state=entry.source.kind==='characters'?entry.source.value.combat:entry.source.value.spellcasting;if(!guidedSpellCastEnding(entry.request,state,getContext()))continue;await recordGuidedSpellDecision({...getDependencies(),sourceKind:entry.source.kind,sourceActorId:entry.source.id,requestId:entry.request.id,sync:true});}}
  catch(error){if(current===generation)onNotice(error.message||'Guided spell endings could not synchronize.');}
  finally{busy=false;if(again){again=false;queueMicrotask(()=>void reconcile());}}
 }
 return {refresh,reconcile,hasVisible:()=>!root.hidden,stop(){generation++;entries.clear();drafts.clear();inFlight.clear();signature='';root.replaceChildren();root.hidden=true;}};
}
