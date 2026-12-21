// Shared targeting contract for social check benefits. This never determines an
// NPC's attitude, applies charm, or chooses a narrative outcome.
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
const only=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&Object.keys(v).every(key=>keys.includes(key));
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
export function validSocialInfluenceProfile(v){return Boolean(only(v,['version','ability','durationSeconds','requiresNonhostile','aftermath'])&&v.version===1&&v.ability==='cha'&&v.durationSeconds===60&&v.requiresNonhostile===true&&v.aftermath==='awareness-and-dm-attitude');}
export function validSocialCheckScope(v){return Boolean(only(v,['version','ability','targetTokenId','targetActorKey'])&&v.version===1&&v.ability==='cha'&&id(v.targetTokenId)&&/^(characters|monsters):[^/]{1,180}$/.test(v.targetActorKey||''));}
export function captureSocialCheckScope(token){
 const key=token?.linkedCharacterId?'characters:'+token.linkedCharacterId:token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
 const scope={version:1,ability:'cha',targetTokenId:token?.id,targetActorKey:key};
 if(!validSocialCheckScope(scope)||token.visibility==='dm'||token.spellForm||token.type==='object'||token.sourceType==='object'||token.linkedObjectId||token.linkedCharacterId&&(token.linkedMonsterId||token.linkedMonster?.id))throw Error('Choose one supported public creature for this social benefit.');return scope;
}
export function normalizeSocialCheckMetadata(spell){
 if(spell.socialCheck===undefined&&!spell.socialCheckNeedsReview)return {};
 return !spell.socialCheckNeedsReview&&validSocialCheckScope(spell.socialCheck)?{socialCheck:{...spell.socialCheck}}:{socialCheck:null,socialCheckNeedsReview:true};
}
export function scopedAbilityCheckEffects(effects,ability,directedTarget){
 const applied=[],notes=[],rows=[];
 for(const effect of effects){
  const scoped=(effect.modifiers||[]).filter(m=>m.kind==='scoped-ability-check');if(!scoped.length){rows.push(effect);continue;}
  const ordinary=(effect.modifiers||[]).filter(m=>m.kind!=='scoped-ability-check'),spell=effect.spell||effect.timing?.spell||{};
  if(ability!=='cha'){rows.push({...effect,modifiers:ordinary});continue;}
  if(spell.socialCheckNeedsReview||!validSocialCheckScope(spell.socialCheck)||scoped.length!==1||scoped[0].mode!=='advantage'||scoped[0].ability!=='cha')throw Error('This saved social check benefit needs DM review.');
  if(!directedTarget)throw Error('Identify the actual creature this Charisma check is directed toward.');
  const target=captureSocialCheckScope(directedTarget),scope=spell.socialCheck,matches=scope.targetActorKey===target.targetActorKey&&(scope.targetActorKey.startsWith('characters:')||scope.targetTokenId===target.targetTokenId);
  rows.push({...effect,modifiers:matches?[...ordinary,{kind:'ability-check',mode:'advantage',ability:'cha'}]:ordinary});
  if(matches){applied.push({effectId:effect.id,scope:{...scope}});notes.push(effect.name+' applies only to the declared creature; the roll does not determine its attitude or story response.');}
 }
 return {effects:rows,applied,notes};
}
