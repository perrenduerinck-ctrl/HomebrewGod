import {cloneFirestoreData} from '../shared/firestoreData.js';
import {maximumHpTokenContext,readMaximumHpToken,settleTokenMaximumHpTarget,writeMaximumHpToken} from '../spells/spellMaximumHpToken.js';
import {rebaseSpellMaximumHp} from '../spells/spellMaximumHp.js';

const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&value===value.trim()&&!/[\u0000-\u001f/]/.test(value);
export function tokenHpOwner(token={}){
  const character=token.linkedCharacterId,monster=token.linkedMonsterId||token.linkedMonster?.id;
  if(character&&monster||character&&!id(character)||monster&&!id(monster))throw Error('Review this token’s creature link before changing HP.');
  return character?'characters:'+character:monster?'monsters:'+monster:'unlinked';
}

export function validateTokenHpEditContext(value){
  if(value===undefined)return null;
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==5||value.version!==1||
    !(value.ownerKey==='unlinked'||typeof value.ownerKey==='string'&&/^(characters|monsters):/.test(value.ownerKey)&&id(value.ownerKey.slice(value.ownerKey.indexOf(':')+1)))||
    !(value.formId===''||id(value.formId))||typeof value.editCurrent!=='boolean'||typeof value.editMaximum!=='boolean')throw Error('Reopen this token’s HP controls to review its current creature and values.');
  return value;
}

export function assertTokenHpEditContext(token,value){
  const context=validateTokenHpEditContext(value);if(!context)return;
  if(context.ownerKey!==tokenHpOwner(token)||context.formId!==(token.spellForm?.id||''))throw Error('The token’s creature or body changed. Reopen its editor before changing HP.');
}

// Resolve the actual physical pool before applying an absolute DM edit. Expiry
// may clamp HP, but that clamp is not damage and must not create a save or trigger.
export function prepareTokenHpChange(token,{tokenId,worldTime,currentHp,maxHp,hpEditContext}={}){
  assertTokenHpEditContext(token,hpEditContext);
  if(tokenHpOwner(token).startsWith('characters:'))throw Error('Use the linked character’s authoritative HP pool.');
  const edit=validateTokenHpEditContext(hpEditContext),value=cloneFirestoreData(token),managed=value.spellMaximumHp!==undefined;
  const priorMaximum=Number(value.maxHp??value.hp?.maximum);
  const maximum=settleTokenMaximumHpTarget(value,{tokenId,worldTime});if(maximum.needsReview)throw Error(maximum.reason);
  const changesMaximum=maxHp!==undefined&&(edit?edit.editMaximum:Number(maxHp)!==priorMaximum);
  let maximumChanged=maximum.changed;
  if(changesMaximum){
    const desired=Number(maxHp);if(!Number.isFinite(desired)||desired<0)throw Error('Enter known non-negative maximum HP.');
    if(managed){
      if(value.spellMaximumHp.entries.length)throw Error('This maximum is controlled by active spell effects. End those effects before editing its base HP.');
      const context=maximumHpTokenContext(value,{tokenId,worldTime}),state=readMaximumHpToken(value,context);
      const rebased=rebaseSpellMaximumHp(state,Math.round(desired),context);writeMaximumHpToken(value,state);maximumChanged ||= rebased.changed;
    }else{value.maxHp=Math.round(desired);maximumChanged ||= value.maxHp!==priorMaximum;}
  }
  const limit=Number(value.maxHp??value.hp?.maximum),existing=Number(value.currentHp??value.hp?.current);
  if(!Number.isFinite(limit)||limit<0||!Number.isFinite(existing)||existing<0)throw Error('Set known current and maximum HP before editing this token.');
  const previousHp=limit>0?Math.min(existing,limit):existing;
  const requested=edit?.editCurrent===false||currentHp===undefined?previousHp:Number(currentHp);
  if(!Number.isFinite(requested))throw Error('Enter a known current HP value.');
  const nextHp=Math.max(0,limit>0?Math.min(limit,Math.round(requested)):Math.round(requested));
  return {previousHp,nextHp,maximumHpChanged:maximumChanged,
    patch:{currentHp:nextHp,maxHp:limit,hp:{...(value.hp||{}),current:nextHp,maximum:limit},...(managed?{spellMaximumHp:value.spellMaximumHp}:{})}};
}
