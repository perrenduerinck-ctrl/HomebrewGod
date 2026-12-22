import {captureSocialCheckScope} from './spellSocialInfluence.js';
import {captureSpellGuidedMode} from './spellGuidedModes.js';
import {canDeclareGuidedSpell} from './guidedSpellCasts.js';
import {getSpellGuidedAlternative} from './spellGuidedAlternatives.js';
import {getPresetSpellDuration,getSpellBehavior} from './spellBehaviorPresets.js';

export function openSpellGuidedAlternativeChoice({document=globalThis.document,spell}={}){
 const behavior=getSpellBehavior(spell);if(!behavior.supported||!behavior.guidedAlternatives)throw Error('Choose a supported spell with listed alternative outcomes.');
 const dialog=document.createElement('dialog');dialog.className='hg-confirm-dialog';dialog.setAttribute('data-guided-mode-choice','');
 const header=document.createElement('header');header.className='hg-dialog-header';const heading=document.createElement('h2');heading.id='spell-mode-'+globalThis.crypto.randomUUID();heading.textContent=spell.name+' — choose the outcome';header.append(heading);dialog.setAttribute('aria-labelledby',heading.id);
 const body=document.createElement('div');body.className='hg-dialog-body';const text=document.createElement('p');text.textContent='Choose the listed spell effect before selecting targets. No resource is spent here.';body.append(text);let settled=false,resolveResult;const result=new Promise(resolve=>{resolveResult=resolve;});
 const finish=value=>{if(settled)return;settled=true;dialog.close();dialog.remove();resolveResult(value);};
 for(const mode of [{id:'',label:spell.targeting?.target?.type==='creature'?'Creature — automatic results':'Standard targets — automatic results'},...behavior.guidedAlternatives.alternatives]){const button=document.createElement('button');button.type='button';button.dataset.guidedMode=mode.id;button.textContent=mode.label;button.addEventListener('click',()=>finish({alternativeId:mode.id}));body.append(button);}
 const footer=document.createElement('footer');footer.className='hg-dialog-footer';const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';const close=()=>finish(null);cancel.addEventListener('click',close);footer.append(cancel);dialog.addEventListener('cancel',event=>{event.preventDefault();close();});dialog.append(header,body,footer);document.body.append(dialog);dialog.showModal();return {result,cancel:close};
}

// Target declarations for remote, weapon-triggered and other non-template magic.
// Payment and durable recording remain in the caller's canonical transaction.
export function openGuidedSpellDeclaration({document=globalThis.document,spell,slotOptions=[],tokens=[],shared=true,alternativeId='',onConfirm}={}){
 const behavior=getSpellBehavior(spell),alternative=alternativeId?getSpellGuidedAlternative(behavior.guidedAlternatives,alternativeId):null;
 if(!canDeclareGuidedSpell(spell,alternativeId))throw Error('Choose a valid guided spell definition.');
 if(!document?.body||!slotOptions.length||typeof onConfirm!=='function')throw Error('Choose an available spell resource.');
 const dialog=document.createElement('dialog');dialog.className='hg-confirm-dialog hg-guided-declaration';dialog.setAttribute('data-guided-declaration','');
 dialog.innerHTML='<header class="hg-dialog-header"><h2></h2></header><div class="hg-dialog-body"><p>This declaration is shared with the room. Describe private messages or answers to the DM separately. This spell uses a declared target instead of a map template. The DM checks its range, prerequisites and special rules. No automatic damage or conditions are applied.</p><label>Cast using<select data-guided-resource></select></label><p data-guided-duration aria-live="polite"></p><label>Intended effect (shared)<textarea maxlength="3000" rows="3" data-guided-intent></textarea></label><label>Target or recipient (shared)<textarea maxlength="2000" rows="2" data-guided-targets placeholder="Describe the actual creature, recipient, object or location"></textarea></label><details><summary>Also identify creatures on this map (optional)</summary><div data-guided-token-choices></div></details><details><summary>Spell rules</summary><p class="hg-guided-text" data-guided-rules></p></details><p data-guided-error role="alert"></p></div><footer class="hg-dialog-footer"><button type="button" data-guided-cancel>Cancel</button><button type="button" data-guided-confirm>Confirm cast</button></footer>';
 if(!shared){dialog.querySelector('.hg-dialog-body > p').textContent='Private DM cast. Resolve its outcome manually. This declaration stays in the dialog; confirming spends the chosen resource without creating a shared result record.';for(const [selector,label] of [['[data-guided-intent]','Intended effect (private, not recorded)'],['[data-guided-targets]','Target or recipient (private, not recorded)']])dialog.querySelector(selector).parentElement.firstChild.textContent=label;}
 if(alternative){dialog.querySelector('.hg-dialog-body > p').textContent=alternative.label+': '+alternative.instructions+' This public declaration is recorded for DM resolution; it does not apply automatic damage or conditions. If you are charmed, identify the actual mapped targets below.';dialog.querySelector('details > summary').textContent='Mapped targets (required while charmed)';}
 const query=selector=>dialog.querySelector(selector),heading=query('h2');heading.textContent=spell.name;heading.id='guided-declaration-'+globalThis.crypto.randomUUID();dialog.setAttribute('aria-labelledby',heading.id);
 query('[data-guided-intent]').value=alternative?'Use '+alternative.label+' for '+spell.name+'.':'Cast '+spell.name+' using its listed spell rules.';
 query('[data-guided-rules]').textContent=[spell.description||spell.summary,spell.higherLevelDescription||spell.higherLevel].filter(Boolean).join('\n\n');
 const modes=behavior.guidedModes;let modeSelect=null;
 if(modes){const label=document.createElement('label');label.textContent='Spell effect';modeSelect=document.createElement('select');modeSelect.dataset.guidedEffectMode='';const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Choose one effect';modeSelect.append(placeholder);for(const mode of modes.modes){const option=document.createElement('option');option.value=mode.id;option.textContent=mode.label;modeSelect.append(option);}label.append(modeSelect);query('[data-guided-resource]').parentElement.after(label);const note=document.createElement('p');note.dataset.guidedModeInstructions='';label.after(note);}
 const slots=slotOptions.map(slot=>({...slot}));slots.forEach((slot,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent=slot.label||('Level '+slot.level+' '+slot.kind);query('[data-guided-resource]').append(option);});
 const social=behavior.socialInfluence&&shared;if(social){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.dataset.socialNonhostile='';label.append(input,document.createTextNode(' This chosen creature is not hostile toward the caster; the DM will review eligibility.'));query('[data-guided-token-choices]').parentElement.open=true;query('[data-guided-token-choices]').after(label);}
 const publicTokens=tokens.filter(token=>{if(!token?.id||token.visibility==='dm'||token.collection==='dmTokens')return false;if(!social)return true;try{captureSocialCheckScope(token);return true;}catch{return false;}}).slice(0,24);
 for(const token of publicTokens){const label=document.createElement('label'),input=document.createElement('input');input.type=social?'radio':'checkbox';if(social)input.name='social-recipient';input.dataset.guidedToken=token.id;label.append(input,document.createTextNode(' '+(token.name||'Creature')));query('[data-guided-token-choices]').append(label);}
 const duration=()=>{const selected=modeSelect?.value?captureSpellGuidedMode(modes,modeSelect.value):null;const resolved=selected?.mode.duration||getPresetSpellDuration(spell,slots[Number(query('[data-guided-resource]').value)].level);if(modes)query('[data-guided-mode-instructions]').textContent=selected?selected.mode.instructions+' '+selected.mode.prompts.join(' ')+(selected.maxActive===null?' No spell-specific lasting-effect cap.':' Up to '+selected.maxActive+' lasting effect(s).')+' Ending a record does not restore map objects automatically.':'Choose the effect to see its duration and checks.';query('[data-guided-duration]').textContent=resolved.label+(resolved.concentration?' · Concentration required':' · No concentration required');};duration();query('[data-guided-resource]').addEventListener('change',duration);modeSelect?.addEventListener('change',duration);
 let busy=false,settled=false,resolveResult;const result=new Promise(resolve=>{resolveResult=resolve;});
 const finish=value=>{if(settled)return;settled=true;dialog.close();dialog.remove();resolveResult(value);};
 const cancel=()=>{if(!busy)finish({state:'cancelled'});};
 query('[data-guided-cancel]').addEventListener('click',cancel);dialog.addEventListener('cancel',event=>{event.preventDefault();cancel();});
 query('[data-guided-confirm]').addEventListener('click',async()=>{
  if(busy||settled)return;
  const intent=query('[data-guided-intent]').value.trim(),targets=query('[data-guided-targets]').value.trim();
  if(modeSelect&&!modeSelect.value){query('[data-guided-error]').textContent='Choose the specific spell effect before confirming.';return;}
  if(modes&&!targets){query('[data-guided-error]').textContent='Identify the actual object, location, or recipient for this effect.';return;}
  if(!intent){query('[data-guided-error]').textContent='Describe the intended effect before confirming.';return;}
  if(social&&(dialog.querySelectorAll('[data-guided-token]:checked').length!==1||!query('[data-social-nonhostile]').checked)){query('[data-guided-error]').textContent='Choose one mapped public creature and confirm it is not hostile toward the caster.';return;}
  busy=true;for(const control of dialog.querySelectorAll('button,input,select,textarea'))control.disabled=true;
  try{const slot=slots[Number(query('[data-guided-resource]').value)],selectedTokens=publicTokens.filter(token=>[...dialog.querySelectorAll('[data-guided-token]:checked')].some(input=>input.dataset.guidedToken===token.id));const value=await onConfirm({slot,declaration:{intent,targets,point:null,...(social?{nonhostileConfirmed:query('[data-social-nonhostile]').checked}:{}),...(modeSelect?{modeId:modeSelect.value}:{})},tokens:selectedTokens});finish({state:'confirmed',value});}
  catch(error){query('[data-guided-error]').textContent=error?.message||'The cast could not be saved. Review it before trying again.';}
  finally{busy=false;if(!settled)for(const control of dialog.querySelectorAll('button,input,select,textarea'))control.disabled=false;}
 });
 document.body.append(dialog);dialog.showModal();query('[data-guided-targets]').focus();
 return {result,cancel};
}
