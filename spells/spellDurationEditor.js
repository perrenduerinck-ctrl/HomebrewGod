import {getPresetSpellDuration} from './spellBehaviorPresets.js';
// A small form instead of exposing recipe JSON to homebrew authors.
export function createSpellDurationEditor(root){
 root.innerHTML='<details><summary>Duration at higher slot levels</summary><p>For spells resolved with DM guidance. The base duration above is always the first step. Each enabled step lasts until the next enabled slot level. A year is recorded as 365 days.</p><label><input type="checkbox" data-duration-enabled> Change duration when upcast</label><label>Rules<select data-duration-edition><option value="homebrew">Homebrew</option><option value="2014">2014</option><option value="2024">2024</option></select></label>'+Array.from({length:8},(_,i)=>{
  const level=i+2;return '<fieldset data-duration-step="'+level+'"><legend><label><input type="checkbox" data-duration-use> Slot level '+level+'</label></legend><label>Lasts<select data-duration-ending><option value="timed">For a duration</option><option value="until-dispelled">Until dispelled</option><option value="until-ended">Until ended</option></select></label><label>Amount<input type="number" min="1" max="3153600000" value="1" data-duration-amount></label><label>Unit<select data-duration-unit><option value="60">Minutes</option><option value="3600">Hours</option><option value="86400">Days</option><option value="1">Seconds</option></select></label><label><input type="checkbox" data-duration-concentration> Requires concentration</label></fieldset>';
 }).join('')+'<label>Preview slot level<select data-duration-preview>'+Array.from({length:9},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+'</option>').join('')+'</select></label><p data-duration-summary aria-live="polite"></p></details>';
 const query=selector=>root.querySelector(selector),rows=[...root.querySelectorAll('[data-duration-step]')];
 return {
  read:()=>({enabled:query('[data-duration-enabled]').checked,rulesEdition:query('[data-duration-edition]').value,steps:rows.filter(row=>row.querySelector('[data-duration-use]').checked&&!row.disabled).map(row=>{const ending=row.querySelector('[data-duration-ending]').value;return {slotLevel:Number(row.dataset.durationStep),seconds:ending==='timed'?Number(row.querySelector('[data-duration-amount]').value)*Number(row.querySelector('[data-duration-unit]').value):null,concentration:row.querySelector('[data-duration-concentration]').checked,ending};})}),
  write(profile=null){
   query('[data-duration-enabled]').checked=Boolean(profile);query('[data-duration-edition]').value=profile?.rulesEdition||'homebrew';
   for(const row of rows){const step=profile?.levels?.find(step=>step.slotLevel===Number(row.dataset.durationStep)&&step!==profile.levels[0]);row.querySelector('[data-duration-use]').checked=Boolean(step);row.querySelector('[data-duration-ending]').value=step?.ending||'timed';row.querySelector('[data-duration-concentration]').checked=step?.concentration===true;const unit=[86400,3600,60,1].find(unit=>step?.seconds&&step.seconds%unit===0)||60;row.querySelector('[data-duration-unit]').value=String(unit);row.querySelector('[data-duration-amount]').value=String(step?.seconds?step.seconds/unit:1);}
  },
  preview(spell){
   for(const row of rows){row.disabled=Number(row.dataset.durationStep)<=spell.level;row.hidden=row.disabled;}
   const select=query('[data-duration-preview]');for(const option of select.options)option.disabled=Number(option.value)<Math.max(1,spell.level);if(Number(select.value)<spell.level)select.value=String(spell.level);
   try{const duration=getPresetSpellDuration(spell,Number(select.value));query('[data-duration-summary]').textContent='At slot level '+select.value+': '+duration.label+(duration.concentration?' · concentration required':' · no concentration required');}
   catch(error){query('[data-duration-summary]').textContent=error.message;}
  }
 };
}
