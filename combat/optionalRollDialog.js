import {createRollDiceRecorder,recordedRollDiceTotal} from './rollDiceModifiers.js';
import {optionalRollSignature} from './optionalRollBonuses.js';

export function openOptionalRollDialog({preview,previous=null,preferredEffectIds=[],document=globalThis.document,random=Math.random}={}){
 const dialog=document.createElement('dialog');dialog.className='hg-confirm-dialog';dialog.dataset.optionalRollPreview='';
 const heading=document.createElement('h2');heading.textContent=preview.kind==='ability-check'?'Ability check — optional bonus':'Saving throw — optional bonus';
 const help=document.createElement('p');help.textContent='Choose a bonus before rolling, or roll first and choose afterward. Confirming records this roll and spends only the chosen one-use effects. Cancel leaves the cast and effects unchanged.';
 const choices=document.createElement('div'),checks=new Map();
 for(const offer of preview.optionalBonuses){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.dataset.optionalEffect=offer.effectId;input.checked=(previous?.usedEffectIds||preferredEffectIds).includes(offer.effectId);label.append(input,document.createTextNode(' '+offer.name+' · d'+offer.sides+' (one use)'));choices.append(label);checks.set(offer.effectId,input);}
 const detail=document.createElement('p');detail.textContent=preview.ability.toUpperCase()+(preview.mode==='external'?' · external base total '+preview.externalTotal:' · bonus '+preview.bonus)+' · '+preview.mode+(preview.dc===null?' · DC not recorded':' · DC '+preview.dc);
 const notes=document.createElement('p');notes.textContent=preview.notes.join(' ');
 const result=document.createElement('p');result.dataset.optionalRollResult='';result.setAttribute('aria-live','polite');
 const roll=document.createElement('button');roll.type='button';roll.dataset.optionalRollDice='';roll.textContent='Roll check';
 const confirm=document.createElement('button');confirm.type='button';confirm.dataset.optionalRollConfirm='';confirm.textContent='Record check';confirm.disabled=true;
 const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';cancel.dataset.optionalRollCancel='';
 const footer=document.createElement('footer');footer.className='hg-dialog-footer';footer.append(cancel,roll,confirm);
 const body=document.createElement('div');body.className='hg-dialog-body';body.append(help,detail,notes,choices,result);const header=document.createElement('header');header.className='hg-dialog-header';header.append(heading);heading.id='optional-roll-'+globalThis.crypto.randomUUID();dialog.setAttribute('aria-labelledby',heading.id);dialog.append(header,body,footer);
 let dice=preview.mode==='external'?[]:previous?.dice||null,initialIds=null,settled=false,resolveResult;const promise=new Promise(resolve=>{resolveResult=resolve;});
 const recorder=createRollDiceRecorder(random),retained=new Map((previous?.extraDice||[]).map(row=>[JSON.stringify([row.effectId,row.spellId,row.kind,row.sides,row.sign]),row.roll]));
 const selected=()=>preview.optionalBonuses.filter(row=>checks.get(row.effectId).checked);
 const recorded=descriptors=>descriptors.map(row=>{const key=JSON.stringify([row.effectId,row.spellId,row.kind,row.sides,row.sign]);if(!retained.has(key))retained.set(key,recorder([row])[0].roll);return {...row,roll:retained.get(key)};});
 const natural=()=>preview.mode==='advantage'?Math.max(...dice):preview.mode==='disadvantage'?Math.min(...dice):dice[0];
 const finish=value=>{if(settled)return;settled=true;dialog.close();dialog.remove();resolveResult(value);};
 function show(){if(!dice)return;const base=recorded(preview.bonusDice),extra=recorded(selected());result.textContent=(preview.mode==='external'?'External base total '+preview.externalTotal:'d20 '+dice.join(', ')+' → '+natural()+' + '+preview.bonus+(base.length?' + effect dice '+recordedRollDiceTotal(base):''))+(extra.length?' + optional bonus '+recordedRollDiceTotal(extra):'')+' = '+((preview.mode==='external'?preview.externalTotal:natural()+preview.bonus+recordedRollDiceTotal(base))+recordedRollDiceTotal(extra));confirm.disabled=false;roll.disabled=true;}
 choices.addEventListener('change',show);
 roll.addEventListener('click',()=>{initialIds=selected().map(row=>row.effectId);dice=[1+Math.floor(random()*20),1+Math.floor(random()*20)];show();});
 confirm.addEventListener('click',()=>{if(!dice)return;const used=selected(),usedEffectIds=used.map(row=>row.effectId),timing=usedEffectIds.length?(initialIds&&JSON.stringify(initialIds)===JSON.stringify(usedEffectIds)?'before-roll':'after-roll'):'declined';finish({version:1,context:optionalRollSignature(preview),timing,usedEffectIds,dice,extraDice:recorded([...preview.bonusDice,...used])});});
 cancel.addEventListener('click',()=>finish(null));dialog.addEventListener('cancel',event=>{event.preventDefault();finish(null);});
 document.body.append(dialog);dialog.showModal();if(dice)show();return {result:promise,cancel:()=>finish(null)};
}

export async function withOptionalRollChoice(operation,{document=globalThis.document,preferredEffectIds=[]}={}){
 let choice=null;
 for(let attempt=0;attempt<4;attempt++){
  try{return await operation(choice);}
  catch(error){if(error.code!=='optional-roll-choice-required'||!error.optionalRollPreview)throw error;
   const dialog=openOptionalRollDialog({preview:error.optionalRollPreview,previous:choice,preferredEffectIds,document});choice=await dialog.result;if(!choice)return null;
  }
 }
 throw Error('The active roll context keeps changing. Refresh it before recording this check.');
}
