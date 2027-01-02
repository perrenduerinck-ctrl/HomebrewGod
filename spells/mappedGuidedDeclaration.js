import {declareTurnBuffSpell} from './spellTurnBuffDeclaration.js';
import {turnBuffTargetMaximum} from './spellTurnBuffProfile.js';
import {getSpellBehavior} from './spellBehaviorPresets.js';
import {captureSocialCheckScope} from './spellSocialInfluence.js';
import {guidedEnvironmentBounds} from './guidedEnvironmentBounds.js';
import {createWeaponHitSpellSelection,resolveWeaponHitSpellChoice} from './spellWeaponHitSelection.js';

const publicTokens=tokens=>(tokens||[]).filter(token=>token?.id&&token.visibility!=='dm'&&token.collection!=='dmTokens');
const name=token=>String(token?.name||token?.id||'Caster').slice(0,180);

// Map targeting already captures a real caster, point and public creatures.
// Reuse that information rather than creating an invalid unnamed guided mode.
export function buildMappedGuidedDeclaration({spell,sourceToken,selectedTokens=[],tokens=[],point=null,intent='',modeId='',recipientScope=null,nonhostileConfirmed=false,weaponHitSelection=null,turnBuffReview=null}={}){
 if(sourceToken?.visibility==='dm'||sourceToken?.collection==='dmTokens'||selectedTokens.some(token=>token?.visibility==='dm'||token?.collection==='dmTokens'))throw Error('Use private resolution for private spell contexts.');
 const behavior=getSpellBehavior(spell);
 if(behavior.errors.length||behavior.supported||behavior.presets.length!==1||behavior.presets[0]!=='manual')throw Error('Use a valid guided spell for this declaration.');
 const modes=behavior.guidedModes?.modes||[],selectedId=modeId||(modes.length===1?modes[0].id:'');
 if(modes.length&&!modes.some(mode=>mode.id===selectedId))throw Error('Choose the spell effect before confirming the cast.');
 if(!modes.length&&modeId)throw Error('This spell has no named effect choice.');
 const mode=modes.find(row=>row.id===selectedId);
 let targets=['illusion','environment','information','special'].includes(behavior.family)?[]:selectedTokens;
 let description=selectedTokens.map(name).join(', ');
 let weaponHitSpellTrigger;
 if(behavior.turnBuff){declareTurnBuffSpell(behavior.turnBuff,{sourceToken,targets:selectedTokens,...turnBuffReview});description=selectedTokens.map(name).join(', ')+'; each actual recipient is willing and touched during the original casting.';}
 if(behavior.weaponHitSpell){
  const chosen=resolveWeaponHitSpellChoice({profile:behavior.weaponHitSpell,...weaponHitSelection,sourceToken,tokens});targets=chosen.targets;weaponHitSpellTrigger=chosen.weaponHitSpellTrigger;description='Only '+name(targets[0])+', the actual victim of the reviewed original '+weaponHitSpellTrigger.hitKind+'.';
 }else if(behavior.nextHitSpell){
  if(!sourceToken?.id||!sourceToken.linkedCharacterId&&!sourceToken.linkedMonsterId&&!sourceToken.linkedMonster?.id)throw Error('Choose the actual mapped caster before preparing the next melee weapon hit.');
  targets=[sourceToken];description='Only the original caster '+name(sourceToken)+' until its next eligible melee weapon hit; no nearby creature is affected during preparation.';
 }else if(mode?.consumable){
  if(!sourceToken?.id)throw Error('Choose the actual mapped caster before creating this finite supply.');
  targets=[sourceToken];description='The actual caster '+name(sourceToken)+' and the original finite supply created in its hands. No creature is healed by creation.';
 }else if(behavior.socialInfluence){
  if(!recipientScope||!nonhostileConfirmed)throw Error('Choose one creature and confirm it is not hostile; the DM reviews eligibility.');
  const recipient=publicTokens(tokens).find(token=>token.id===recipientScope.targetTokenId);
  if(!recipient)throw Error('The selected creature is no longer public or available. Choose it again.');
  const fresh=captureSocialCheckScope(recipient);
  if(fresh.targetActorKey!==recipientScope.targetActorKey)throw Error('The selected recipient changed creature. Choose it again.');
  targets=[recipient];description=name(recipient);
 }else if(mode?.control?.contextPolicy==='dm-observation'){
  targets=[];description='The actual caster '+name(sourceToken)+' and its surroundings; the DM reviews the listed range, barriers and private observations.';
 }else if(!description){
  description=point?'The chosen map point at '+point.x.toFixed(2)+', '+point.y.toFixed(2)+'%, reviewed with the DM.':'The actual mapped caster '+name(sourceToken)+' and the declared effect; the DM reviews the actual object, place or recipient.';
 }
 return {targets,...(behavior.turnBuff?{turnBuffReview:{willingAtCasting:true,touchingAtCasting:true}}:{}),...(weaponHitSpellTrigger?{weaponHitSpellTrigger}:{}),declaration:{intent:String(intent||'').trim()||'Cast '+spell.name+' using '+(mode?.label||'its listed rules')+'.',targets:description,point,...(selectedId?{modeId:selectedId}:{}),...(behavior.socialInfluence?{nonhostileConfirmed:true}:{})}};
}

export function createMappedGuidedDeclarationControls({root,intentInput,spell,getTokens=()=>[],getWeaponHitContext=()=>({}),onChange=()=>{}}){
 if(!root||!intentInput)return null;
 const behavior=getSpellBehavior(spell),modes=behavior.guidedModes?.modes||[],social=Boolean(behavior.socialInfluence),document=root.ownerDocument;
 const section=document.createElement('section');section.dataset.mappedGuidedControls='';
 const hitSelection=behavior.weaponHitSpell?createWeaponHitSpellSelection({document,root:section,profile:behavior.weaponHitSpell,getContext:()=>({...getWeaponHitContext(),tokens:getTokens()}),onChange}):null;
 let modeSelect=null,recipientSelect=null,nonhostile=null,recipientScope=null,slotLevel=spell.level;
 let willing=null,touching=null;
 const boundsNote=document.createElement('p');boundsNote.dataset.mappedEnvironmentBounds='';boundsNote.hidden=true;
 const updateBounds=()=>{const mode=modes.find(row=>row.id===modeSelect?.value),bounds=guidedEnvironmentBounds({mode:{mode},resourceSelection:{level:slotLevel}});if(behavior.turnBuff){boundsNote.hidden=false;boundsNote.textContent='Select up to '+turnBuffTargetMaximum(behavior.turnBuff,Number(slotLevel)||1)+' willing touched creatures. Each gains temporary HP at the start of its own turns, not during casting. Concentration lasts one minute.';return;}boundsNote.hidden=!bounds;boundsNote.textContent=bounds?'Selected '+bounds.shape+' '+bounds.sizeKind+': '+bounds.sizeFeet+' feet; placement range: '+bounds.rangeFeet+' feet. The DM reviews actual placement and environmental changes.':'';};
 if(modes.length){
  const label=document.createElement('label');label.textContent='Spell effect';modeSelect=document.createElement('select');modeSelect.dataset.mappedGuidedMode='';
  if(modes.length>1){const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Choose an effect';modeSelect.append(placeholder);}
  for(const mode of modes){const option=document.createElement('option');option.value=mode.id;option.textContent=mode.label;modeSelect.append(option);}
  label.append(modeSelect);section.append(label);
  const details=document.createElement('details'),summary=document.createElement('summary'),note=document.createElement('p');summary.textContent='Effect rules';details.append(summary,note);section.append(details);
  const update=()=>{const mode=modes.find(row=>row.id===modeSelect.value);note.textContent=mode?mode.instructions+' '+mode.prompts.join(' '):'Choose the actual effect before confirming.';updateBounds();};update();modeSelect.addEventListener('change',()=>{update();onChange();});
 }
 if(social){
  const label=document.createElement('label');label.textContent='Creature receiving this benefit';recipientSelect=document.createElement('select');recipientSelect.dataset.mappedGuidedRecipient='';const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Choose a public creature';recipientSelect.append(placeholder);
  const scopes=new Map();for(const token of publicTokens(getTokens())){try{const scope=captureSocialCheckScope(token),option=document.createElement('option');option.value=token.id;option.textContent=name(token);recipientSelect.append(option);scopes.set(token.id,scope);}catch{}}
  recipientSelect.addEventListener('change',()=>{recipientScope=scopes.get(recipientSelect.value)||null;onChange();});label.append(recipientSelect);section.append(label);
  const confirm=document.createElement('label');nonhostile=document.createElement('input');nonhostile.type='checkbox';nonhostile.dataset.mappedGuidedNonhostile='';confirm.append(nonhostile,document.createTextNode(' This creature is not hostile; the DM will check eligibility.'));nonhostile.addEventListener('change',onChange);section.append(confirm);
 }
 if(behavior.turnBuff){for(const [key,label]of [['willing','Every selected creature is willing.'],['touching','I touch every selected creature during this casting; the DM reviews actual reach.']]){const row=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.dataset.turnBuffCastingReview=key;input.addEventListener('change',onChange);row.append(input,document.createTextNode(' '+label));section.append(row);if(key==='willing')willing=input;else touching=input;}updateBounds();}
 section.append(boundsNote);section.hidden=!modes.length&&!social&&!hitSelection&&!behavior.turnBuff;intentInput.parentElement.after(section);
 return {
  ready:()=>Boolean((!modeSelect||modeSelect.value)&&(!social||recipientScope&&nonhostile.checked)&&(!hitSelection||hitSelection.ready())&&(!behavior.turnBuff||willing.checked&&touching.checked)),
  hasReviewedWeaponHit:()=>hitSelection?.ready()===true,
  reason:()=>behavior.turnBuff&&(!willing.checked||!touching.checked)?'Confirm every selected creature is willing and touched during casting.':modeSelect&&!modeSelect.value?'Choose the spell effect before confirming the cast.':social&&(!recipientScope||!nonhostile.checked)?'Choose the creature and confirm it is not hostile.':hitSelection?.reason()||'',
  duration:()=>modes.find(mode=>mode.id===modeSelect?.value)?.duration||null,
  environmentBounds:()=>guidedEnvironmentBounds({mode:{mode:modes.find(row=>row.id===modeSelect?.value)},resourceSelection:{level:slotLevel}}),
  setSlotLevel(level){slotLevel=level;updateBounds();},
  setDisabled(disabled){for(const control of section.querySelectorAll('select,input,button'))control.disabled=disabled;},
  build:options=>{const hit=hitSelection?.build();return buildMappedGuidedDeclaration({spell,...options,tokens:getTokens(),modeId:modeSelect?.value||'',...(behavior.turnBuff?{turnBuffReview:{willingAtCasting:willing.checked,touchingAtCasting:touching.checked}}:{}),recipientScope,nonhostileConfirmed:nonhostile?.checked===true,...(hit?{weaponHitSelection:{...getWeaponHitContext(),choice:hit.weaponHitSpellTrigger,immediateHitReviewed:true,originalCostReviewed:true}}:{})});},
  dispose(){section.remove();}
 };
}
