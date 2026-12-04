import {getPresetSpellDuration,getSpellBehavior} from './spellBehaviorPresets.js';

// Target declarations for remote, weapon-triggered and other non-template magic.
// Payment and durable recording remain in the caller's canonical transaction.
export function openGuidedSpellDeclaration({document=globalThis.document,spell,slotOptions=[],tokens=[],shared=true,onConfirm}={}){
 const behavior=getSpellBehavior(spell);
 if(behavior.errors.length||behavior.supported||behavior.presets.length!==1||behavior.presets[0]!=='manual')throw Error('Choose a valid guided spell definition.');
 if(!document?.body||!slotOptions.length||typeof onConfirm!=='function')throw Error('Choose an available spell resource.');
 const dialog=document.createElement('dialog');dialog.className='hg-confirm-dialog hg-guided-declaration';dialog.setAttribute('data-guided-declaration','');
 dialog.innerHTML='<header class="hg-dialog-header"><h2></h2></header><div class="hg-dialog-body"><p>This declaration is shared with the room. Describe private messages or answers to the DM separately. This spell uses a declared target instead of a map template. The DM checks its range, prerequisites and special rules. No automatic damage or conditions are applied.</p><label>Cast using<select data-guided-resource></select></label><p data-guided-duration aria-live="polite"></p><label>Intended effect (shared)<textarea maxlength="3000" rows="3" data-guided-intent></textarea></label><label>Target or recipient (shared)<textarea maxlength="2000" rows="2" data-guided-targets placeholder="Describe the actual creature, recipient, object or location"></textarea></label><details><summary>Also identify creatures on this map (optional)</summary><div data-guided-token-choices></div></details><details><summary>Spell rules</summary><p class="hg-guided-text" data-guided-rules></p></details><p data-guided-error role="alert"></p></div><footer class="hg-dialog-footer"><button type="button" data-guided-cancel>Cancel</button><button type="button" data-guided-confirm>Confirm cast</button></footer>';
 if(!shared){dialog.querySelector('.hg-dialog-body > p').textContent='Private DM cast. Resolve its outcome manually. This declaration stays in the dialog; confirming spends the chosen resource without creating a shared result record.';for(const [selector,label] of [['[data-guided-intent]','Intended effect (private, not recorded)'],['[data-guided-targets]','Target or recipient (private, not recorded)']])dialog.querySelector(selector).parentElement.firstChild.textContent=label;}
 const query=selector=>dialog.querySelector(selector),heading=query('h2');heading.textContent=spell.name;heading.id='guided-declaration-'+globalThis.crypto.randomUUID();dialog.setAttribute('aria-labelledby',heading.id);
 query('[data-guided-intent]').value='Cast '+spell.name+' using its listed spell rules.';
 query('[data-guided-rules]').textContent=[spell.description||spell.summary,spell.higherLevelDescription||spell.higherLevel].filter(Boolean).join('\n\n');
 const slots=slotOptions.map(slot=>({...slot}));slots.forEach((slot,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent=slot.label||('Level '+slot.level+' '+slot.kind);query('[data-guided-resource]').append(option);});
 const publicTokens=tokens.filter(token=>token?.id&&token.visibility!=='dm'&&token.collection!=='dmTokens').slice(0,24);
 for(const token of publicTokens){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.dataset.guidedToken=token.id;label.append(input,document.createTextNode(' '+(token.name||'Creature')));query('[data-guided-token-choices]').append(label);}
 const duration=()=>{const resolved=getPresetSpellDuration(spell,slots[Number(query('[data-guided-resource]').value)].level);query('[data-guided-duration]').textContent=resolved.label+(resolved.concentration?' · Concentration required':' · No concentration required');};duration();query('[data-guided-resource]').addEventListener('change',duration);
 let busy=false,settled=false,resolveResult;const result=new Promise(resolve=>{resolveResult=resolve;});
 const finish=value=>{if(settled)return;settled=true;dialog.close();dialog.remove();resolveResult(value);};
 const cancel=()=>{if(!busy)finish({state:'cancelled'});};
 query('[data-guided-cancel]').addEventListener('click',cancel);dialog.addEventListener('cancel',event=>{event.preventDefault();cancel();});
 query('[data-guided-confirm]').addEventListener('click',async()=>{
  if(busy||settled)return;
  const intent=query('[data-guided-intent]').value.trim(),targets=query('[data-guided-targets]').value.trim();
  if(!intent){query('[data-guided-error]').textContent='Describe the intended effect before confirming.';return;}
  busy=true;for(const control of dialog.querySelectorAll('button,input,select,textarea'))control.disabled=true;
  try{const slot=slots[Number(query('[data-guided-resource]').value)],selectedTokens=publicTokens.filter(token=>[...dialog.querySelectorAll('[data-guided-token]:checked')].some(input=>input.dataset.guidedToken===token.id));const value=await onConfirm({slot,declaration:{intent,targets,point:null},tokens:selectedTokens});finish({state:'confirmed',value});}
  catch(error){query('[data-guided-error]').textContent=error?.message||'The cast could not be saved. Review it before trying again.';}
  finally{busy=false;if(!settled)for(const control of dialog.querySelectorAll('button,input,select,textarea'))control.disabled=false;}
 });
 document.body.append(dialog);dialog.showModal();query('[data-guided-targets]').focus();
 return {result,cancel};
}
