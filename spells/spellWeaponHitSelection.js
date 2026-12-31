import {captureWeaponHitSpellTrigger} from './spellWeaponHitSpells.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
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
 const fresh=weaponHitSpellChoices(context).find(row=>signature(row.trigger)===signature(choice));
 if(!fresh)throw Error('The selected hit changed or is no longer eligible. Refresh the recorded hits before casting.');
 const target=context.tokens.find(token=>token.id===fresh.trigger.targetTokenId);
 return {weaponHitSpellTrigger:structuredClone(fresh.trigger),targets:[target]};
}

export function createWeaponHitSpellSelection({document,root,profile,getContext,onChange=()=>{}}){
 const section=document.createElement('section');section.dataset.weaponHitSelection='';
 const label=document.createElement('label');label.textContent='Actual recorded hit';const select=document.createElement('select');select.dataset.weaponHitSelect='';label.append(select);section.append(label);
 const refresh=document.createElement('button');refresh.type='button';refresh.textContent='Refresh recorded hits';section.append(refresh);
 const checks=[];
 for(const [key,text]of[['immediateHitReviewed','This is the immediately preceding eligible hit.'],['originalCostReviewed','The original attack cost was already paid.']]){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.dataset.weaponHitReview=key;label.append(input,document.createTextNode(' '+text));section.append(label);checks.push([key,input]);input.addEventListener('change',onChange);}
 const note=document.createElement('p');note.textContent='Only saved hits awaiting damage can be selected here. A map click does not create a hit. Already-resolved, external or unarmed attacks still need separate DM resolution.';section.append(note);
 let choices=[];
 const update=()=>{const previous=select.value;choices=weaponHitSpellChoices({profile,...getContext()});select.replaceChildren();const empty=document.createElement('option');empty.value='';empty.textContent=choices.length?'Choose the actual hit':'No eligible recorded hit';select.append(empty);for(const row of choices){const option=document.createElement('option');option.value=signature(row.trigger);option.textContent=row.label;select.append(option);}select.value=choices.some(row=>signature(row.trigger)===previous)?previous:'';for(const[,input]of checks)input.checked=false;};
 select.addEventListener('change',()=>{for(const[,input]of checks)input.checked=false;onChange();});refresh.addEventListener('click',()=>{update();onChange();});update();root.append(section);
 const build=()=>resolveWeaponHitSpellChoice({profile,...getContext(),choice:choices.find(row=>signature(row.trigger)===select.value)?.trigger,...Object.fromEntries(checks.map(([key,input])=>[key,input.checked]))});
 return{build,ready(){try{build();return true;}catch{return false;}},reason(){try{build();return'';}catch(error){return error.message;}},setDisabled(disabled){for(const control of section.querySelectorAll('input,select,button'))control.disabled=disabled;},dispose(){section.remove();}};
}
