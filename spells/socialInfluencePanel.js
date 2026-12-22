import {readSocialEvents,socialEventEnding} from './socialInfluenceEvents.js';
import {commandSocialInfluence} from './socialInfluencePersistence.js';
import {withOptionalRollChoice} from '../combat/optionalRollDialog.js';

const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const validNote=value=>value.trim().length>=10;

export function createSocialInfluencePanel({root,getRoomData,getActors,getIsDm,getUserUid,getReady=()=>true,getDependencies,onNotice=()=>{},onChange=()=>{}}){
 const document=root.ownerDocument,drafts=new Map(),entries=new Map(),busy=new Set(),syncAttempts=new Map(),syncErrors=new Map();
 let scope='',signature='',visible=false,epoch=0;
 const identity=()=>{const d=getDependencies();return JSON.stringify([d.roomCode,d.userUid,getIsDm()]);};
 function draft(id){if(!drafts.has(id))drafts.set(id,{description:'',bonus:'',dc:'',fearSourceVisible:'',endingNote:'',awarenessRecorded:false,attitude:'',aftermathNote:'',checkId:crypto.randomUUID(),endId:crypto.randomUUID(),aftermathId:crypto.randomUUID()});return drafts.get(id);}
 function stop(){epoch++;scope='';signature='';visible=false;drafts.clear();entries.clear();busy.clear();syncAttempts.clear();syncErrors.clear();root.replaceChildren();root.hidden=true;}
 function ending(row){const source=getActors().find(source=>source.kind===row.sourceKind&&source.id===row.sourceActorId);return socialEventEnding(row,source?.value?.[row.sourceKind==='characters'?'combat':'spellcasting'],getRoomData());}
 function buttons(card,row){
  const d=draft(row.id);let elapsed=false;try{elapsed=Boolean(ending(row));}catch{elapsed=true;}
  for(const button of card.querySelectorAll('[data-social-command]')){
   const op=button.dataset.socialCommand;
   button.disabled=busy.has(row.id)||op==='check'&&(row.status!=='active'||elapsed||!validNote(d.description)||d.bonus.trim()===''||!Number.isInteger(Number(d.bonus))||Math.abs(Number(d.bonus))>100||d.dc.trim()!==''&&(!Number.isInteger(Number(d.dc))||Number(d.dc)<1||Number(d.dc)>100))||op==='end'&&(row.status!=='active'||!validNote(d.endingNote))||op==='aftermath'&&(row.status!=='ended'||Boolean(row.aftermath)||!d.awarenessRecorded||!['hostile','unchanged','other'].includes(d.attitude)||!validNote(d.aftermathNote));
  }
 }
 async function sync(row,key){
  const current=scope,generation=epoch;syncAttempts.set(row.id,key);busy.add(row.id);
  try{await commandSocialInfluence({...getDependencies(),eventId:row.id,sourceKind:row.sourceKind,sourceActorId:row.sourceActorId,operation:'sync',commandId:crypto.randomUUID()});if(current!==scope||generation!==epoch)return;syncErrors.delete(row.id);signature='';onChange();}
  catch(error){if(current===scope&&generation===epoch){syncErrors.set(row.id,error.message);signature='';onNotice(error.message);}}
  finally{busy.delete(row.id);if(current===scope&&generation===epoch)refresh();}
 }
 function refresh(force=false){
  const current=identity();if(current!==scope){stop();scope=current;}
  let rows;
  try{const owned=new Set(getActors().filter(source=>source.kind==='characters'&&source.value.ownerUid===getUserUid()).map(source=>source.id));rows=readSocialEvents(getRoomData()).filter(row=>getIsDm()||row.sourceKind==='characters'&&owned.has(row.sourceActorId));}
  catch(error){visible=true;root.hidden=false;root.textContent=error.message;return;}
  visible=rows.length>0;root.hidden=!visible;if(!visible){root.replaceChildren();return;}
  if(getIsDm()&&getReady())for(const row of rows)if(row.status==='active'&&!busy.has(row.id)){
   try{const reason=ending(row),key=JSON.stringify([reason,getRoomData().worldTime]);if(reason&&syncAttempts.get(row.id)!==key&&!syncErrors.has(row.id))void sync(row,key);}
   catch(error){syncErrors.set(row.id,error.message);}
  }
  const next=JSON.stringify([rows,getIsDm(),rows.map(row=>[row.id,syncErrors.get(row.id),busy.has(row.id)]),getRoomData().worldTime]);
  if(!force&&signature===next)return;
  if(!force&&root.contains(document.activeElement)&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)){
   for(const card of root.querySelectorAll('[data-social-influence]')){const row=rows.find(row=>row.id===card.dataset.socialInfluence);if(row)buttons(card,row);}return;
  }
  const open=new Set([...root.querySelectorAll('details[open][data-social-history]')].map(node=>node.dataset.socialHistory));signature=next;entries.clear();for(const row of rows)entries.set(row.id,row);
  root.innerHTML='<h3>Social spell checks</h3>'+rows.slice().reverse().map(row=>{
   const d=draft(row.id),dm=getIsDm(),active=row.status==='active';
   const history=row.checks.map(check=>'<p><strong>'+escape(check.description)+'</strong> · Charisma '+escape(check.roll.mode)+' · d20 '+check.roll.dice.join(', ')+' → '+check.roll.natural+' + '+check.roll.bonus+' = '+check.roll.total+(check.roll.dc===null?' · DC not recorded':' · DC '+check.roll.dc+' · '+escape(check.roll.outcome))+(check.roll.notes?.length?' · '+escape(check.roll.notes.join(' ')):'')+'</p>').join('');
   return '<article data-social-influence="'+escape(row.id)+'" style="box-sizing:border-box;min-width:0;max-width:100%;padding:10px;margin:8px 0;border:1px solid #58617e;border-radius:8px;overflow-wrap:anywhere"><strong>'+escape(row.spellName)+' · '+escape(row.targetName)+'</strong><p>'+escape(active?'Active until campaign second '+row.expiresAtWorldTime+', or the original concentration ends. Only Charisma checks directed at this creature receive this benefit.':'Ended: '+row.ending.note)+'</p><p>This does not compel agreement, apply Charmed, or decide a story outcome. The DM decides what a recorded check means.</p>'+(syncErrors.has(row.id)&&dm?'<p role="alert">'+escape(syncErrors.get(row.id))+'</p><button type="button" data-social-retry="'+escape(row.id)+'">Retry ending check</button>':'')+(dm&&active?'<label style="display:grid">What is this Charisma check trying to do?<textarea maxlength="500" rows="2" data-social-field="description">'+escape(d.description)+'</textarea></label><label style="display:grid">Full check bonus, including proficiency<input type="number" min="-100" max="100" step="1" data-social-field="bonus" value="'+escape(d.bonus)+'"></label><label style="display:grid">DC, if known<input type="number" min="1" max="100" step="1" data-social-field="dc" value="'+escape(d.dc)+'"></label><label style="display:grid">If frightened, is its fear source visible?<select data-social-field="fearSourceVisible">'+[['','Not applicable / unknown'],['true','Visible'],['false','Not visible']].map(([value,label])=>'<option value="'+value+'" '+(d.fearSourceVisible===value?'selected':'')+'>'+label+'</option>').join('')+'</select></label><button type="button" data-social-command="check">Roll and record Charisma check</button><label style="display:grid">Reason for ending early<textarea maxlength="500" rows="2" data-social-field="endingNote">'+escape(d.endingNote)+'</textarea></label><button type="button" data-social-command="end">End influence and record reason</button>':'')+(!active&&!row.aftermath?(dm?'<label style="display:flex;gap:6px"><input type="checkbox" data-social-field="awarenessRecorded" '+(d.awarenessRecorded?'checked':'')+'> The recipient’s awareness of the magical influence is recorded below.</label><label style="display:grid">DM attitude ruling<select data-social-field="attitude">'+[['','Choose a ruling'],['hostile','Becomes hostile'],['unchanged','Attitude unchanged'],['other','Other consequence, described below']].map(([value,label])=>'<option value="'+value+'" '+(d.attitude===value?'selected':'')+'>'+label+'</option>').join('')+'</select></label><label style="display:grid">Awareness and consequences<textarea maxlength="500" rows="2" data-social-field="aftermathNote">'+escape(d.aftermathNote)+'</textarea></label><button type="button" data-social-command="aftermath">Record aftermath</button><p>This records the ruling; it does not rewrite an NPC or other creature.</p>':'<p>The influence ended; the DM still needs to record awareness and consequences.</p>'):'')+(row.aftermath?'<p data-social-aftermath><strong>Aftermath · '+escape(row.aftermath.attitude)+'</strong> '+escape(row.aftermath.note)+'</p>':'')+(history?'<details data-social-history="'+escape(row.id)+'" '+(open.has(row.id)?'open':'')+'><summary>Recorded checks ('+row.checks.length+')</summary>'+history+'</details>':'')+'</article>';
  }).join('');
  for(const card of root.querySelectorAll('[data-social-influence]'))buttons(card,entries.get(card.dataset.socialInfluence));
 }
 function changed(event){const field=event.target.closest('[data-social-field]'),card=field?.closest('[data-social-influence]');if(!card||!getIsDm())return;const row=entries.get(card.dataset.socialInfluence);if(!row)return;const d=draft(row.id);d[field.dataset.socialField]=field.type==='checkbox'?field.checked:field.value;buttons(card,row);}
 root.addEventListener('input',changed);root.addEventListener('change',changed);
 root.addEventListener('click',async event=>{
  const retry=event.target.closest('[data-social-retry]');if(retry&&getIsDm()){syncErrors.delete(retry.dataset.socialRetry);syncAttempts.delete(retry.dataset.socialRetry);signature='';refresh();return;}
  const button=event.target.closest('[data-social-command]'),card=button?.closest('[data-social-influence]');if(!card||!getIsDm()||identity()!==scope)return;const row=entries.get(card.dataset.socialInfluence);if(!row||busy.has(row.id))return;
  const d=draft(row.id),operation=button.dataset.socialCommand,current=scope,generation=epoch;busy.add(row.id);buttons(card,row);
  const dependencies={...getDependencies(),eventId:row.id,sourceKind:row.sourceKind,sourceActorId:row.sourceActorId,operation,commandId:operation==='check'?d.checkId:operation==='end'?d.endId:d.aftermathId};
  if(operation==='check')dependencies.check={description:d.description,bonus:d.bonus.trim()===''?null:Number(d.bonus),dc:d.dc.trim()===''?null:Number(d.dc),fearSourceVisible:d.fearSourceVisible===''?null:d.fearSourceVisible==='true'};
  if(operation==='end')dependencies.note=d.endingNote;
  if(operation==='aftermath')dependencies.aftermath={awarenessRecorded:d.awarenessRecorded,attitude:d.attitude,note:d.aftermathNote};
  try{
   const result=operation==='check'?await withOptionalRollChoice(optionalChoice=>commandSocialInfluence({...dependencies,optionalChoice}),{document}):await commandSocialInfluence(dependencies);
   if(current!==scope||generation!==epoch||!result)return;
   drafts.delete(row.id);signature='';onChange();onNotice(result.alreadyApplied?'This social decision was already recorded.':operation==='check'?'Charisma check recorded; the DM decides the outcome in the story.':operation==='end'?'Influence ended; record awareness and consequences.':'Awareness and aftermath recorded.');
  }catch(error){if(current===scope&&generation===epoch)onNotice(error.message);}
  finally{busy.delete(row.id);if(current===scope&&generation===epoch)refresh();}
 });
 return {refresh,stop,hasVisible:()=>visible};
}
