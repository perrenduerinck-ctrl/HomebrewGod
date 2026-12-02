import {validCastInterruption,activeCastFrame,isInterruptibleSpellCast} from './castInterruptions.js';
import {getCounterspellOptions} from './counterspellOptions.js';
import {captureInterruptionPosition,counterspellRangeReview} from './counterspellTrigger.js';
import {counterspellChoices,validCounterspellChoice} from './counterspellChoices.js';
import {submitCounterspellChoice,withdrawCounterspellChoice,declineCounterspellChoice} from './counterspellRequests.js';
import {openCastInterruption,continueCastInterruption,recordCastInterruptionAdjudication,addCastInterruptionParticipants,closeOrphanedCastInterruption} from './castInterruptionPersistence.js';
import {castCounterspell} from './counterspellPersistence.js';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=token=>token?.linkedCharacterId?'characters:'+token.linkedCharacterId:token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
const state=(actor,kind)=>kind==='characters'?actor?.combat:actor?.spellcasting;
export function createCastInterruptionPanel({root,eventRoot,getStacks,getEntries,getActor,getActors=()=>[],getTokens,getEffects,getIsDm,getUserUid,getDependencies,getScale,getReady=()=>true,onNotice=()=>{},onReveal=()=>{}}){
 let signature='',scope='',generation=0,queue=Promise.resolve();const drafts=new Map(),offered=new Set(),opened=new Set(),selectedActors=new Set();
 const dependency=stack=>({...getDependencies(),sourceKind:stack.sourceKind,sourceActorId:stack.sourceActorId,requestId:stack.requestId,stackId:stack.id});
 const actorFor=participant=>getActor(participant.kind+':'+participant.id);
 const owned=participant=>participant.kind==='characters'&&participant.ownerUid===getUserUid()&&actorFor(participant)?.ownerUid===getUserUid()&&getTokens().some(token=>token.id===participant.tokenId&&token.ownerUid===getUserUid()&&key(token)==='characters:'+participant.id);
 const ownWindows=()=>getStacks().filter(stack=>validCastInterruption(stack)&&stack.status==='open'&&(getIsDm()||getActor(stack.sourceKind+':'+stack.sourceActorId)?.ownerUid===getUserUid()||stack.frames.some(frame=>frame.kind==='counterspell'&&getActor(frame.actorKey)?.ownerUid===getUserUid())||(activeCastFrame(stack).participants??[]).some(owned)));
 const sourceRequest=stack=>state(getActor(stack.sourceKind+':'+stack.sourceActorId),stack.sourceKind)?.spellOutcomes?.find(row=>row.id===stack.requestId);
 const choicesFor=(stack,frame,p)=>counterspellChoices(actorFor(p)).filter(choice=>validCounterspellChoice(choice)&&choice.stackId===stack.id&&choice.frameId===frame.id&&choice.reactorActorId===p.id&&choice.reactorTokenId===p.tokenId);
 const formKey=(stack,frame,participant)=>stack.id+':'+frame.id+(participant?':'+participant.kind+':'+participant.id:'');
 const name=p=>getTokens().find(token=>token.id===p.tokenId)?.name||actorFor(p)?.identity?.name||actorFor(p)?.name||'Creature';
 const draftFor=id=>drafts.get(id)||{};
 const field=(name,value,type='text',extra='')=>`<input type="${type}" data-counter-field="${name}" ${type==='checkbox'?(value?'checked':''):'value="'+escape(value??'')+'"'} ${extra}>`;
 function candidates(parentKey=''){
  const result=new Map(),initiative=getDependencies().getContext?.()?.initiative;
  for(const token of getTokens()){
   const actorKey=key(token),kind=actorKey.split(':')[0],actor=getActor(actorKey);if(!actor||!actorKey||actorKey===parentKey||token.visibility==='dm')continue;
   if(!getCounterspellOptions({actor,kind,token,effects:getEffects(token.id)||[]}).length)continue;
   const id=actorKey.slice(actorKey.indexOf(':')+1),descriptor={kind,id,tokenId:token.id};
   if(!result.has(actorKey)||initiative?.initiativeOrder?.some(entry=>(entry.tokenId||entry.id)===token.id))result.set(actorKey,descriptor);
  }
  return [...result.values()];
 }
 function resourceOptions(p){const token=getTokens().find(token=>token.id===p.tokenId)||{};return getCounterspellOptions({actor:actorFor(p)||{},kind:p.kind,token,effects:getEffects(p.tokenId)||[]});}
 function participantHtml(stack,frame,p){
  const actorKey=p.kind+':'+p.id,id=formKey(stack,frame,p),draft=draftFor(id),responses=choicesFor(stack,frame,p),pending=responses.find(choice=>choice.status==='pending'),options=resourceOptions(p),selected=options.find(option=>option.key===(pending?.decision==='counterspell'?pending.optionKey:draft.optionKey))||options[0];
  const reacted=stack.frames.some(row=>row.kind==='counterspell'&&row.actorKey===actorKey),isDm=getIsDm(),isOwner=owned(p);
  if(!isDm&&!isOwner)return '';
  const status=reacted?'Reaction spent':pending?pending.decision==='pass'?'Player passed':'Request waiting for the DM':responses.at(-1)?.resolutionReason||'Choose a reaction';
  let controls='';
  if(isOwner&&!isDm){
   controls=pending?`<p>${escape(status)}</p><button type="button" data-counter-action="withdraw" data-counter-choice="${escape(pending.id)}">Withdraw response</button>`:reacted?'<p>This reaction has already been spent.</p>':`${options.length?`<label>Spell use<select data-counter-field="optionKey">${options.map(option=>'<option value="'+escape(option.key)+'" '+(selected?.key===option.key?'selected':'')+'>'+escape(option.label)+'</option>').join('')}</select></label><button type="button" data-counter-action="request">Request Counterspell</button>`:'<p>No eligible Counterspell use is available.</p>'}<button type="button" data-counter-action="pass">Pass reaction</button>`;
  }else if(reacted)controls='<p>This creature has already spent its reaction.</p>';
  else if(pending?.decision==='pass')controls='<p>The owner passed. Continue when the other responses are settled.</p>';
  else{
   const position=captureInterruptionPosition(getTokens().find(token=>token.id===p.tokenId)||{}),range=counterspellRangeReview(frame.position||null,position,stack.context.scale);
   const availableRequest=!pending||options.some(option=>option.key===pending.optionKey);
   controls=`${pending?'<p>Owner requested '+escape(options.find(option=>option.key===pending.optionKey)?.label||'a spell use that is no longer available')+'.</p>':''}${options.length?`<label>Spell use<select data-counter-field="optionKey" ${pending?'disabled':''}>${options.map(option=>'<option value="'+escape(option.key)+'" '+(selected?.key===option.key?'selected':'')+'>'+escape(option.label)+'</option>').join('')}</select></label><p>${range.status==='in-range'?Math.round(range.distanceFeet*10)/10+' feet measured.':escape(range.reason)}</p><label>${field('canSeeCasting',draft.canSeeCasting,'checkbox')} This creature can see the spell being cast.</label>${range.status==='unknown'?`<label>${field('rangeConfirmed',draft.rangeConfirmed,'checkbox')} The DM checked that the caster is within 60 feet.</label><label>How range was checked${field('rangeReason',draft.rangeReason,'text','maxlength="500"')}</label>`:''}<button type="button" data-counter-action="cast" ${availableRequest&&range.status!=='out-of-range'?'':'disabled'} ${pending?'data-counter-choice="'+escape(pending.id)+'"':''}>${pending?'Approve Counterspell':'DM casts Counterspell'}</button>`:'<p>No eligible Counterspell use is available.</p>'}${pending?`<label>Decline reason${field('declineReason',draft.declineReason,'text','maxlength="500"')}</label><button type="button" data-counter-action="decline" data-counter-choice="${escape(pending.id)}">Decline request</button>`:''}`;
  }
  return `<details data-counter-reactor="${escape(actorKey)}" ${pending||selectedActors.has(actorKey)?'open':''}><summary>${escape(name(p))} · ${escape(status)}</summary><div data-counter-form="${escape(id)}" data-counter-kind="${p.kind}" data-counter-actor="${escape(p.id)}" data-counter-token="${escape(p.tokenId)}">${controls}</div></details>`;
 }
 function checkHtml(stack,frame,id,draft){
  const target=stack.frames.find(row=>row.id===frame.parentId);if(frame.kind!=='counterspell')return '';
  if(frame.level>=target.level)return '<p>This Counterspell succeeds without an ability check if no later interruption stops it.</p>';
  const context=frame.checkContext;return `<p>Ability check DC ${10+target.level}. ${escape((context?.notes||[]).join(' '))}</p><label>Total check bonus${field('bonus',draft.bonus??context?.bonus??'','number','min="-100" max="100" step="1"')}</label><label>Roll mode<select data-counter-field="mode">${[['auto','Use conditions'],['normal','Normal'],['advantage','Advantage'],['disadvantage','Disadvantage']].map(([value,label])=>'<option value="'+value+'" '+((draft.mode||'auto')===value?'selected':'')+'>'+label+'</option>').join('')}</select></label>${context?.requiresFearChoice?`<label>Is the fear source in sight?<select data-counter-field="fearSourceVisible"><option value="">Confirm</option><option value="true" ${draft.fearSourceVisible==='true'?'selected':''}>Yes</option><option value="false" ${draft.fearSourceVisible==='false'?'selected':''}>No</option></select></label>`:''}<details><summary>Record an external check or adjustment</summary><label>${field('external',draft.external,'checkbox')} Use a check rolled outside the site</label><label>External total${field('externalTotal',draft.externalTotal,'number','min="-200" max="200" step="1"')}</label><label>${field('acknowledgeContext',draft.acknowledgeContext,'checkbox')} The external check included the listed class features and conditions.</label><label>External check reason or DM adjustment${field('checkReason',draft.checkReason,'text','maxlength="500"')}</label></details>`;
 }
 function staleHtml(){
  const result=[];
  for(const entry of getActors()){
   if(entry.kind!=='characters'||entry.value.ownerUid!==getUserUid())continue;const actor=entry.value;
   for(const choice of counterspellChoices(actor).filter(validCounterspellChoice)){
    if(choice.status!=='pending'||result.some(row=>row.id===entry.id+':'+choice.id))continue;
    const stack=getStacks().find(row=>row.id===choice.stackId),frame=stack?.frames?.find(row=>row.id===choice.frameId);
    if(stack?.status==='open'&&frame?.status==='open')continue;
    result.push({id:entry.id+':'+choice.id,html:`<p>This earlier reaction window has ended. <button type="button" data-counter-action="clear-stale" data-counter-actor="${escape(entry.id)}" data-counter-choice="${escape(choice.id)}">Clear pending response</button></p>`});
   }
  }return result.map(row=>row.html).join('');
 }
 function refresh(){
  const identity=JSON.stringify([getDependencies().roomCode,getUserUid(),getIsDm()]);if(identity!==scope){stop();scope=identity;}
  const windows=ownWindows(),next=JSON.stringify([identity,windows,getTokens().map(token=>[token.id,token.ownerUid,token.x,token.y,token.elevation,key(token),getActor(key(token))?.revision]),windows.map(stack=>activeCastFrame(stack).participants?.map(p=>[actorFor(p)?.revision,counterspellChoices(actorFor(p))])),[...selectedActors],getReady(),getActors().filter(entry=>entry.value.ownerUid===getUserUid()).map(entry=>[entry.kind,entry.id,entry.value.revision])]);
  if(next===signature)return;signature=next;
  const scroll=eventRoot.scrollTop,active=root.ownerDocument.activeElement,activeForm=active?.closest?.('[data-counter-form]'),focus=activeForm?{form:activeForm.dataset.counterForm,field:active.dataset.counterField,start:active.selectionStart,end:active.selectionEnd}:null;
  const openDetails=[...root.querySelectorAll('details[open]')].map(detail=>({stack:detail.closest('[data-cast-interruption]')?.dataset.castInterruption,reactor:detail.dataset.counterReactor,summary:detail.querySelector(':scope > summary')?.textContent}));
  for(const stack of getStacks())if(validCastInterruption(stack)&&stack.status!=='open'&&opened.has(stack.id)){opened.delete(stack.id);onNotice('The spell reaction window has settled. Its payments and results remain recorded.');}
  root.innerHTML=windows.map(stack=>{
   const frame=activeCastFrame(stack),isDm=getIsDm(),knows=isDm||getActor(frame.actorKey)?.ownerUid===getUserUid(),caster=getTokens().find(token=>token.id===frame.tokenId)?.name||'A creature',id=formKey(stack,frame),draft=draftFor(id),request=sourceRequest(stack),orphan=isDm&&getReady()&&(!request||request.status!=='pending');
   const payments=stack.frames.filter(row=>row.kind==='counterspell'&&getActor(row.actorKey)?.ownerUid===getUserUid()).map(row=>'<p>You spent '+escape(row.payment.kind)+' level '+row.payment.level+' on '+escape(row.spellName)+'. Reaction spent.</p>').join('');
   const history=isDm?`<details><summary>Recorded reactions · ${stack.frames.length-1}</summary>${stack.frames.filter(row=>row.kind==='counterspell').map(row=>'<p>'+escape(row.spellName)+' · level '+row.level+' · '+escape(row.resolution?.outcome||'awaiting reaction')+(row.resolution?.check?' · '+escape(row.resolution.check.external?'external '+row.resolution.check.total:row.resolution.check.dice.join(', ')+' + '+row.resolution.check.bonus+' = '+row.resolution.check.total):'')+'</p>').join('')}</details>`:'';
   return `<article data-cast-interruption="${escape(stack.id)}"><h4>${escape(caster)} · ${knows?escape(frame.spellName):'casting a spell'}</h4><p>${knows?'Cast level '+frame.level+'. ':''}Effects are paused while reactions are settled.</p>${orphan?'<p>The original cast record is unavailable or already resolved.</p>':(frame.participants??[]).map(p=>participantHtml(stack,frame,p)).join('')}${isDm?`<div data-counter-form="${escape(id)}">${orphan?'':checkHtml(stack,frame,id,draft)+`<button type="button" data-counter-action="continue">${frame.kind==='counterspell'?'Resolve Counterspell':'Continue original spell'}</button><button type="button" data-counter-action="participants">Check other reactors</button><details><summary>Continue without a player response</summary><label>DM reason${field('unansweredReason',draft.unansweredReason,'text','maxlength="500"')}</label></details>`}<details><summary>Record a DM resolution</summary>${orphan?'':`<label>Outcome<select data-counter-field="manualOutcome"><option value="">Choose outcome</option><option value="released" ${draft.manualOutcome==='released'?'selected':''}>Original spell continues</option><option value="dismissed" ${draft.manualOutcome==='dismissed'?'selected':''}>Original spell is stopped</option></select></label>`}<label>Reason${field('manualReason',draft.manualReason,'text','maxlength="500"')}</label><button type="button" data-counter-action="${orphan?'orphan':'adjudicate'}">${orphan?'Close stale window':'Record DM resolution'}</button></details></div>`:''}${payments}${history}</article>`;
  }).join('')+staleHtml();
  root.hidden=!root.innerHTML;eventRoot.classList.toggle('has-cast-interruption',windows.length>0);
  for(const detail of root.querySelectorAll('details'))if(openDetails.some(prior=>prior.stack===detail.closest('[data-cast-interruption]')?.dataset.castInterruption&&prior.reactor===detail.dataset.counterReactor&&prior.summary===detail.querySelector(':scope > summary')?.textContent))detail.open=true;
  if(focus?.field){const form=[...root.querySelectorAll('[data-counter-form]')].find(form=>form.dataset.counterForm===focus.form),field=form&&[...form.querySelectorAll('[data-counter-field]')].find(field=>field.dataset.counterField===focus.field);if(field){field.focus({preventScroll:true});if(focus.start!=null)try{field.setSelectionRange(focus.start,focus.end);}catch{}}}eventRoot.scrollTop=scroll;
  if(windows.some(stack=>!opened.has(stack.id+':'+activeCastFrame(stack).id))){for(const stack of windows){opened.add(stack.id);opened.add(stack.id+':'+activeCastFrame(stack).id);}onReveal();}
 }
 async function openEntry(entry,{automatic=false}={}){
  if(!getIsDm())throw new Error('The DM opens spell reaction windows.');
  if(automatic&&(!isInterruptibleSpellCast(entry.request)||Object.keys(entry.request.attackRolls||{}).length||Object.keys(entry.request.saveRolls||{}).length||Date.now()-entry.request.createdAtMillis>60000||getDependencies().getContext?.()?.initiative?.combatActive!==true))return {opened:false};
  if(automatic&&!getReady())throw new Error('Spell participants are still loading. Wait for their reaction options before applying results.');
  const descriptors=candidates(entry.source.kind+':'+entry.source.id);if(automatic&&!descriptors.length)return {opened:false};
  const result=await openCastInterruption({...getDependencies(),sourceKind:entry.source.kind,sourceActorId:entry.source.id,requestId:entry.request.id,scale:getScale(),participants:descriptors,onlyIfParticipants:automatic});
  if(!automatic)onReveal();return result;
 }
 function offerForPending(pending){
  if(!getIsDm()||!getReady()||getDependencies().getContext?.()?.initiative?.combatActive!==true)return;
  const current=generation;
  for(const entry of pending){const request=entry.request;if(offered.has(entry.key)||!isInterruptibleSpellCast(request)||Date.now()-request.createdAtMillis>60000||Object.keys(request.attackRolls||{}).length||Object.keys(request.saveRolls||{}).length)continue;offered.add(entry.key);
   queue=queue.then(async()=>{if(current!==generation)return;try{await openEntry(entry,{automatic:true});}catch(error){if(current===generation&&!/no longer|already resolved|already started resolving/.test(error.message))onNotice(error.message);}});
  }
 }
 eventRoot.addEventListener('input',event=>{const field=event.target.closest('[data-counter-field]'),form=field?.closest('[data-counter-form]');if(!form)return;const draft={...draftFor(form.dataset.counterForm)};draft[field.dataset.counterField]=field.type==='checkbox'?field.checked:field.value;drafts.set(form.dataset.counterForm,draft);});
 eventRoot.addEventListener('change',event=>{if(event.target.closest('[data-counter-field]'))event.target.dispatchEvent(new root.ownerDocument.defaultView.Event('input',{bubbles:true}));});
 eventRoot.addEventListener('click',async event=>{
  const button=event.target.closest('[data-counter-action],[data-counter-open]');if(!button)return;const operation=generation;button.disabled=true;
  try{
   if(button.hasAttribute('data-counter-open')){const entry=getEntries().get(button.dataset.counterOpen);if(entry)await openEntry(entry);return;}
   const action=button.dataset.counterAction;
   if(action==='clear-stale'){await withdrawCounterspellChoice({...getDependencies(),reactorActorId:button.dataset.counterActor,choiceId:button.dataset.counterChoice});onNotice('Pending response cleared.');return;}
   const card=button.closest('[data-cast-interruption]'),stack=ownWindows().find(stack=>stack.id===card?.dataset.castInterruption);if(!stack)return;
   const frame=activeCastFrame(stack),form=button.closest('[data-counter-form]'),draft=draftFor(form?.dataset.counterForm),p=(frame.participants??[]).find(p=>p.kind===form?.dataset.counterKind&&p.id===form?.dataset.counterActor),dependencies=dependency(stack);
   if(['request','pass','withdraw','cast','decline'].includes(action)&&!p)return;
   if(action==='request'||action==='pass')await submitCounterspellChoice({...dependencies,reactorActorId:p.id,reactorTokenId:p.tokenId,frameId:frame.id,decision:action==='pass'?'pass':'counterspell',optionKey:form.querySelector('[data-counter-field="optionKey"]')?.value||'',choiceId:globalThis.crypto.randomUUID()});
   else if(action==='withdraw')await withdrawCounterspellChoice({...dependencies,reactorActorId:p.id,choiceId:button.dataset.counterChoice});
   else if(action==='decline')await declineCounterspellChoice({...dependencies,reactorActorId:p.id,choiceId:button.dataset.counterChoice,reason:draft.declineReason||''});
   else if(action==='cast')await castCounterspell({...dependencies,reactorKind:p.kind,reactorActorId:p.id,reactorTokenId:p.tokenId,parentFrameId:frame.id,counterId:globalThis.crypto.randomUUID(),commandId:globalThis.crypto.randomUUID(),optionKey:form.querySelector('[data-counter-field="optionKey"]')?.value||'',choiceId:button.dataset.counterChoice||'',participants:candidates(p.kind+':'+p.id),trigger:{canSeeCasting:draft.canSeeCasting===true,rangeConfirmed:draft.rangeConfirmed===true,reason:draft.rangeReason||''}});
   else if(action==='participants')await addCastInterruptionParticipants({...dependencies,frameId:frame.id,participants:candidates(frame.actorKey)});
   else if(action==='adjudicate')await recordCastInterruptionAdjudication({...dependencies,outcome:draft.manualOutcome||'',reason:draft.manualReason||''});
   else if(action==='orphan')await closeOrphanedCastInterruption({...dependencies,reason:draft.manualReason||''});
   else if(action==='continue'){
    const target=stack.frames.find(row=>row.id===frame.parentId),needsCheck=frame.kind==='counterspell'&&frame.level<target.level;let check;
    if(needsCheck){check={mode:draft.mode||'auto',reason:draft.checkReason||''};const bonus=form.querySelector('[data-counter-field="bonus"]')?.value;if(bonus!==''&&bonus!=null)check.bonus=Number(bonus);if(draft.fearSourceVisible==='true'||draft.fearSourceVisible==='false')check.fearSourceVisible=draft.fearSourceVisible==='true';if(draft.external){if(String(draft.externalTotal??'').trim()==='')throw new Error('Enter the external ability-check total.');check.externalTotal=Number(draft.externalTotal);check.acknowledgeContext=draft.acknowledgeContext===true;}}
    await continueCastInterruption({...dependencies,frameId:frame.id,...(check?{check}:{}),unansweredReason:draft.unansweredReason||''});
   }
   if(operation===generation){signature='';refresh();onNotice(action==='request'?'Counterspell requested. No spell use or reaction is spent until DM approval.':action==='pass'?'Reaction passed.':action==='cast'?'Counterspell and reaction saved. The new casting window is open.':'Casting response saved.');}
  }catch(error){if(operation===generation)onNotice(error.message||'The casting response was not saved.');}
  finally{if(operation===generation)button.disabled=false;}
 });
 function stop(){generation++;signature='';scope='';drafts.clear();offered.clear();opened.clear();selectedActors.clear();root.replaceChildren();root.hidden=true;eventRoot.classList.remove('has-cast-interruption');}
 return {refresh,stop,offerForPending,openEntry,hasVisible:()=>!root.hidden,candidates,
  entryControl(entry){if(!getIsDm()||!isInterruptibleSpellCast(entry.request)||Object.keys(entry.request.attackRolls||{}).length||Object.keys(entry.request.saveRolls||{}).length||getDependencies().getContext?.()?.initiative?.combatActive!==true)return '';const stack=getStacks().find(stack=>stack.sourceKind===entry.source.kind&&stack.sourceActorId===entry.source.id&&stack.requestId===entry.request.id);return !stack?`<button type="button" data-counter-open="${escape(entry.key)}">Review spell reactions</button>`:stack.status==='open'?'<p>Paused for spell reactions above.</p>':'';},
  revealCaster({actorKey}){const found=getStacks().some(stack=>validCastInterruption(stack)&&stack.status==='open'&&(activeCastFrame(stack).participants??[]).some(p=>p.kind+':'+p.id===actorKey&&(getIsDm()||p.kind==='characters'&&p.ownerUid===getUserUid())));if(found){selectedActors.add(actorKey);signature='';refresh();onReveal();}return found;}
 };
}
