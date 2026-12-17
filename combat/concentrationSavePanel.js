import {withOptionalRollChoice} from './optionalRollDialog.js';
import {concentrationSaveSnapshot,resolveConcentrationSave} from './concentrationSavePersistence.js';
import {readConcentrationChecks} from './concentrationChecks.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function createConcentrationSavePanel({root,eventRoot,getActors,getTokens,getIsDm,getUserUid,getDependencies,onNotice,onReveal=()=>{}}){
 let signature='',entries=new Map(),busy=new Set();
 function refresh(){
  const rows=[];
  for(const source of getActors()){
   if(source.value.visibility==='dm'||!getIsDm()&&source.value.ownerUid!==getUserUid())continue;
   const state=(source.kind==='characters'?source.value.combat:source.value.spellcasting)||{},expected=concentrationSaveSnapshot(state);if(!expected)continue;
   const key=source.kind+':'+source.id,token=getTokens().find(token=>token.visibility!=='dm'&&conditionActorKey(token)===key),id=JSON.stringify([key,expected]);
   rows.push({id,key,source,expected,tokenId:token?.id||'',count:readConcentrationChecks(state).length,name:source.value.identity?.name||source.value.name||'Creature',spellName:state.concentration.spellName||state.concentration.spellId,review:source.kind==='characters'&&source.value.ownerUid!==getUserUid()||expected.check.id.startsWith('legacy-')||expected.startedAtMillis===0});
  }
  entries=new Map(rows.map(row=>[row.id,row]));const next=JSON.stringify([rows.map(row=>[row.id,row.name,row.spellName,row.tokenId,row.count,row.review]),getIsDm(),[...busy]]);if(next===signature)return;signature=next;
  root.hidden=!rows.length;root.innerHTML=rows.map(row=>'<article data-concentration-save="'+escape(row.id)+'"><strong>'+escape(row.name)+' · Concentration on '+escape(row.spellName)+'</strong><p>DC '+row.expected.check.dc+' CON save after '+row.expected.check.damage+' damage'+(row.count>1?' · '+row.count+' checks pending':'')+'.</p>'+(getIsDm()?(!row.tokenId?'<p>Place a public token linked to this creature before rolling. Private saves require a private DM workflow.</p>':(row.review?'<label><input type="checkbox" data-concentration-damage-reviewed> Confirm this recorded damage and concentration check.</label>':'')+'<details><summary>Situational rules</summary><label>Save mode<select data-concentration-roll-mode><option value="auto">Current conditions</option><option value="advantage">Advantage (DM confirmed)</option><option value="disadvantage">Disadvantage (DM confirmed)</option><option value="normal">Normal (DM confirmed)</option></select></label><label>Other bonus or penalty<input type="number" min="-100" max="100" step="1" value="0" data-concentration-bonus-adjustment></label><label>Reason for that adjustment<input type="text" maxlength="500" data-concentration-adjustment-reason placeholder="For example, a nearby aura"></label></details><label>CON save bonus if unknown<input type="number" min="-100" max="100" step="1" data-concentration-save-bonus placeholder="Use current statistics"></label><button type="button" data-concentration-roll '+(busy.has(row.id)?'disabled':'')+'>Roll concentration save</button>'):'<p>Awaiting the DM in Spell results. Current conditions and saving throw effects will be included.</p>')+'</article>').join('');
 }
 eventRoot.addEventListener('click',async event=>{
  const button=event.target.closest('[data-concentration-roll]'),card=button?.closest('[data-concentration-save]'),row=card&&entries.get(card.dataset.concentrationSave);if(!row||!getIsDm()||busy.has(row.id))return;
  const dependencies=getDependencies(),scope=JSON.stringify([dependencies.roomCode,dependencies.userUid]),current=()=>{const next=getDependencies();return JSON.stringify([next.roomCode,next.userUid])===scope;},input=card.querySelector('[data-concentration-save-bonus]').value,reviewedDamage=card.querySelector('[data-concentration-damage-reviewed]')?.checked===true;
  busy.add(row.id);button.disabled=true;
  try{const result=await withOptionalRollChoice(optionalChoice=>resolveConcentrationSave({...dependencies,optionalChoice,sourceKind:row.source.kind,sourceActorId:row.source.id,targetTokenId:row.tokenId,expected:structuredClone(row.expected),reviewedDamage,rollMode:card.querySelector('[data-concentration-roll-mode]').value,bonusAdjustment:Number(card.querySelector('[data-concentration-bonus-adjustment]').value),bonusAdjustmentReason:card.querySelector('[data-concentration-adjustment-reason]').value,bonus:input.trim()===''?null:Number(input)}),{document:root.ownerDocument});if(!result)return;if(current())onNotice('Concentration save '+result.roll.total+' vs DC '+result.roll.dc+' · '+(result.passed?'maintained.':'ended.')+' '+result.roll.notes.join(' '));}
  catch(error){if(current())onNotice(error.message);}finally{busy.delete(row.id);if(current()){signature='';refresh();}}
 });
 return {refresh,hasVisible:()=>entries.size>0,stop(){entries.clear();busy.clear();signature='';root.replaceChildren();root.hidden=true;},reveal(actorKey){refresh();if(![...entries.values()].some(row=>row.key===actorKey))return false;onReveal();root.scrollIntoView({block:'nearest'});return true;}};
}
