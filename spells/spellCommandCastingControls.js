import {captureCommandChoice} from './spellCommandProfile.js';
export function createCommandCastingControls({document,root,profile,onChange=()=>{}}){
 const panel=document.createElement('fieldset');panel.dataset.commandCasting='';panel.style.minWidth='0';const legend=document.createElement('legend');legend.textContent='One-word command';
 const label=(text,input)=>{const row=document.createElement('label');row.append(document.createTextNode(text),input);panel.append(row);return input;};
 const word=document.createElement('input');word.maxLength=80;word.dataset.commandWord='';word.autocomplete='off';word.setAttribute('aria-label','Actual spoken word');
 const command=document.createElement('select');command.dataset.commandBehavior='';command.setAttribute('aria-label','Command meaning');for(const [value,text]of [['','Choose meaning'],['approach','Approach'],['drop','Drop'],['flee','Flee'],['grovel','Grovel'],['halt','Halt'],['custom','Other word — DM decides']]){const option=document.createElement('option');option.value=value;option.textContent=text;command.append(option);}
 const custom=document.createElement('textarea');custom.maxLength=1000;custom.rows=2;custom.dataset.commandCustom='';custom.setAttribute('aria-label','Intended custom meaning');const customLabel=document.createElement('label');customLabel.append(document.createTextNode('Intended meaning for DM review'),custom);customLabel.hidden=true;
 const note=document.createElement('p');note.dataset.commandCastingStatus='';panel.append(legend);label('Actual spoken word',word);label('Meaning',command);panel.append(customLabel,note);root.append(panel);let disabled=false;
 function value(){return captureCommandChoice(profile,{word:word.value,command:command.value,customInstructions:command.value==='custom'?custom.value:''});}
 function reason(){try{value();return 'The DM reviews each target’s sight, language, direct harm and Wisdom save. The order acts on its next turn.';}catch{return 'Enter one actual spoken word and choose its meaning before confirming.';}}
 function ready(){try{value();return true;}catch{return false;}}
 function refresh(){customLabel.hidden=command.value!=='custom';note.textContent=reason();for(const input of [word,command,custom])input.disabled=disabled;}
 panel.addEventListener('input',()=>{refresh();onChange();});command.addEventListener('change',()=>{if(!word.value.trim()&&command.value&&command.value!=='custom')word.value=command.options[command.selectedIndex].text;refresh();onChange();});refresh();
 return{value,ready,reason,setDisabled(v){disabled=Boolean(v);refresh();},dispose(){panel.remove();}};
}
