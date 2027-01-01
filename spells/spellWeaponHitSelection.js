import {captureWeaponHitSpellTrigger} from './spellWeaponHitSpells.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {captureExternalHitTrigger} from './spellExternalHitTrigger.js';
const signature=value=>JSON.stringify(value);

// List only real saved hits. The two timing/cost confirmations are collected
// separately; opening the list never spends a use or creates an attack.
export function weaponHitSpellChoices({profile,room,requests=[],sourceToken,tokens=[]}={}){
 const choices=[];
 for(const request of requests){
  const target=tokens.find(token=>token.id===request.targets?.[0]?.tokenId);
  try{
   const trigger=captureWeaponHitSpellTrigger({profile,room,request,sourceActorKey:conditionActorKey(sourceToken),sourceToken,targetToken:target,immediateHitReviewed:true,originalCostReviewed:true});
   choices.push({trigger,label:(request.spellName||request.weaponDamage?.weaponName||'Weapon attack')+' → '+(target.name||'Creature')+' ('+(trigger.hitKind==='critical'?'critical hit':'hit')+')'});
  }catch{/* Ineligible or unfinished attacks remain in their usual results. */}
 }
 return choices;
}

export function resolveWeaponHitSpellChoice({choice,immediateHitReviewed,originalCostReviewed,...context}={}){
 if(immediateHitReviewed!==true||originalCostReviewed!==true)throw Error('Confirm this is the immediately preceding hit and its original attack cost was paid.');
 if(choice?.method==='dm-reviewed-hit'){
  const target=context.tokens.find(token=>token.id===choice.targetTokenId),trigger=captureExternalHitTrigger({...choice,...context,targetToken:target,immediateHitReviewed,originalCostReviewed});
  return{weaponHitSpellTrigger:trigger,targets:[target]};
 }
 const fresh=weaponHitSpellChoices(context).find(row=>signature(row.trigger)===signature(choice));
 if(!fresh)throw Error('The selected hit changed or is no longer eligible. Refresh the recorded hits before casting.');
 const target=context.tokens.find(token=>token.id===fresh.trigger.targetTokenId);
 return {weaponHitSpellTrigger:structuredClone(fresh.trigger),targets:[target]};
}

export function createWeaponHitSpellSelection({document,root,profile,getContext,onChange=()=>{}}){
 const section=document.createElement('section');section.dataset.weaponHitSelection='';
 const methodLabel=document.createElement('label');methodLabel.textContent='Original hit';const method=document.createElement('select');method.dataset.weaponHitMethod='';for(const[value,text]of[['protected-weapon-hit','Saved hit awaiting damage'],['dm-reviewed-hit','External, unarmed or already-resolved hit — DM review']]){const option=document.createElement('option');option.value=value;option.textContent=text;method.append(option);}methodLabel.append(method);section.append(methodLabel);
 const label=document.createElement('label');label.textContent='Actual recorded hit';const select=document.createElement('select');select.dataset.weaponHitSelect='';label.append(select);section.append(label);
 const refresh=document.createElement('button');refresh.type='button';refresh.textContent='Refresh recorded hits';section.append(refresh);
 const checks=[];
 for(const [key,text]of[['immediateHitReviewed','This is the immediately preceding eligible hit.'],['originalCostReviewed','The original attack cost was already paid.']]){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.dataset.weaponHitReview=key;label.append(input,document.createTextNode(' '+text));section.append(label);checks.push([key,input]);input.addEventListener('change',onChange);}
 const note=document.createElement('p');note.textContent='Saved hits receive initial spell damage with the original hit. For other hits, the DM records the full initial damage and concentration outcome without applying them twice. A map click does not create an attack.';section.append(note);
 const external=document.createElement('fieldset');external.dataset.externalHitSelection='';external.hidden=true;const legend=document.createElement('legend');legend.textContent='Actual hit for DM review';external.append(legend);section.append(external);
 const externalFields={};
 function field(key,text,options){const label=document.createElement('label');label.textContent=text;const control=document.createElement(options?'select':key==='note'?'textarea':'input');control.dataset.externalHitField=key;if(!options)control.maxLength=key==='note'?1000:180;else for(const[value,text]of options){const option=document.createElement('option');option.value=value;option.textContent=text;control.append(option);}label.append(control);external.append(label);externalFields[key]=control;return control;}
 field('targetTokenId','Actual victim',[['','Choose the creature just hit']]);field('requestId','Original saved hit, if available',[['','External or unarmed hit']]);field('opportunityId','Hit label (reuse this label when reopening the same hit)');field('attackKind','Attack',[['weapon','Weapon'],...(profile.eligibleAttack==='melee-weapon-or-unarmed'?[['unarmed','Unarmed strike']]:[])]);field('attackType','Attack range',[['melee','Melee'],...(profile.eligibleAttack==='weapon'?[['ranged','Ranged']]:[])]);field('hitKind','Final result',[['hit','Hit'],['critical','Critical hit']]);field('note','Actual attack, timing and original cost for the DM');
 const resetReviews=()=>{for(const[,input]of checks)input.checked=false;};
 for(const control of Object.values(externalFields))control.addEventListener(control.tagName==='SELECT'?'change':'input',()=>{resetReviews();onChange();});
 method.addEventListener('change',()=>{external.hidden=method.value!=='dm-reviewed-hit';label.hidden=!external.hidden;resetReviews();onChange();});
 let choices=[];
 const update=()=>{const previous=select.value,context=getContext();choices=weaponHitSpellChoices({profile,...context});select.replaceChildren();const empty=document.createElement('option');empty.value='';empty.textContent=choices.length?'Choose the actual hit':'No eligible recorded hit';select.append(empty);for(const row of choices){const option=document.createElement('option');option.value=signature(row.trigger);option.textContent=row.label;select.append(option);}select.value=choices.some(row=>signature(row.trigger)===previous)?previous:'';for(const[key,rows]of [['targetTokenId',(context.tokens||[]).filter(t=>t.visibility!=='dm'&&t.collection!=='dmTokens'&&!t.spellForm&&!t.guidedCompanion&&conditionActorKey(t)&&String(t.sceneId||'')===String(context.sourceToken?.sceneId||'')&&String(t.floorId||'')===String(context.sourceToken?.floorId||'')).map(t=>[t.id,t.name||t.id])],['requestId',(context.requests||[]).filter(r=>r.status==='applied'&&r.attackCategory==='weapon').map(r=>[r.id,(r.spellName||'Weapon attack')+' → '+(r.targets?.[0]?.name||'Creature')])]]){const control=externalFields[key],value=control.value;while(control.options.length>1)control.remove(1);for(const[value,text]of rows){const option=document.createElement('option');option.value=value;option.textContent=text;control.append(option);}control.value=[...control.options].some(o=>o.value===value)?value:'';}resetReviews();};
 select.addEventListener('change',()=>{for(const[,input]of checks)input.checked=false;onChange();});refresh.addEventListener('click',()=>{update();onChange();});update();root.append(section);
 const build=()=>resolveWeaponHitSpellChoice({profile,...getContext(),choice:method.value==='dm-reviewed-hit'?{method:'dm-reviewed-hit',...Object.fromEntries(Object.entries(externalFields).map(([key,input])=>[key,input.value]))}:choices.find(row=>signature(row.trigger)===select.value)?.trigger,...Object.fromEntries(checks.map(([key,input])=>[key,input.checked]))});
 return{build,ready(){try{build();return true;}catch{return false;}},reason(){try{build();return'';}catch(error){return error.message;}},setDisabled(disabled){for(const control of section.querySelectorAll('input,select,button'))control.disabled=disabled;},dispose(){section.remove();}};
}
