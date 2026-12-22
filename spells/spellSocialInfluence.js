// Shared targeting contract for social check benefits. This never determines an
// NPC's attitude, applies charm, or chooses a narrative outcome.
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
const only=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&Object.keys(v).every(key=>keys.includes(key));
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
export function validSocialInfluenceProfile(v){return Boolean(only(v,['version','ability','durationSeconds','requiresNonhostile','aftermath'])&&v.version===1&&v.ability==='cha'&&v.durationSeconds===60&&v.requiresNonhostile===true&&v.aftermath==='awareness-and-dm-attitude');}
export function validSocialInfluenceDefinition(spell,params){return Boolean(validSocialInfluenceProfile(params.socialInfluence)&&Number(spell.level)===0&&/^1 action$/i.test(spell.castingTime||'')&&/^self$/i.test(spell.range||'')&&spell.concentration===true&&spell.targeting?.duration?.type==='timed'&&Number(spell.targeting.duration.amount)===1&&spell.targeting.duration.unit==='minute'&&!spell.damage?.length&&!spell.healing?.length&&!spell.effects?.length&&!spell.conditions?.length&&!spell.attackType&&!spell.saveAbility&&Object.keys(params).every(key=>['socialInfluence','manualRules'].includes(key)));}
export function validSocialCheckScope(v){return Boolean(only(v,['version','ability','targetTokenId','targetActorKey'])&&v.version===1&&v.ability==='cha'&&id(v.targetTokenId)&&/^(characters|monsters):[^/]{1,180}$/.test(v.targetActorKey||''));}
export function captureSocialCheckScope(token){
 const key=token?.linkedCharacterId?'characters:'+token.linkedCharacterId:token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
 const scope={version:1,ability:'cha',targetTokenId:token?.id,targetActorKey:key};
 if(!validSocialCheckScope(scope)||token.visibility==='dm'||token.collection==='dmTokens'||token.spellForm||token.type==='object'||token.sourceType==='object'||token.linkedObjectId||token.linkedCharacterId&&(token.linkedMonsterId||token.linkedMonster?.id))throw Error('Choose one supported public creature for this social benefit.');return scope;
}
export function captureSocialInfluence(profile,targets,declaration){
 if(!validSocialInfluenceProfile(profile)||targets.length!==1||declaration.nonhostileConfirmed!==true)throw Error('Choose exactly one public creature and confirm it is not hostile toward the caster. The DM reviews this before the benefit becomes active.');
 return {version:1,profile:{...profile},scope:captureSocialCheckScope(targets[0]),nonhostileConfirmed:true};
}
export function validSocialInfluenceCapture(value,record){return Boolean(only(value,['version','profile','scope','nonhostileConfirmed'])&&value.version===1&&validSocialInfluenceProfile(value.profile)&&validSocialCheckScope(value.scope)&&value.nonhostileConfirmed===true&&record.targets?.length===1&&record.context?.sourceCollection==='tokens'&&id(record.context.sourceTokenId)&&record.targets[0].tokenId===value.scope.targetTokenId&&(record.targets[0].characterId?'characters:'+record.targets[0].characterId:'monsters:'+record.targets[0].monsterId)===value.scope.targetActorKey&&record.duration?.kind==='timed'&&record.duration.seconds===60&&record.duration.concentration===true);}
export async function prepareSocialCastingGuard(tx,{db,doc,roomCode,before,after,actorKind='characters'}){
 const state=actor=>actorKind==='characters'?actor.combat:actor.spellcasting,old=new Set((state(before)?.spellOutcomes||[]).map(row=>row.id));
 for(const request of state(after)?.spellOutcomes||[]){const record=request.guided;if(old.has(request.id)||!record?.influence)continue;
  if(record.schemaVersion!==5||!validSocialInfluenceCapture(record.influence,record))throw Error('The social spell declaration changed before payment.');
  const scope=record.influence.scope,snap=await tx.get(doc(db,'rooms',roomCode,'tokens',scope.targetTokenId));if(!snap.exists())throw Error('The selected social recipient no longer exists.');
  const token={...snap.data(),id:scope.targetTokenId},fresh=captureSocialCheckScope(token);if(fresh.targetActorKey!==scope.targetActorKey)throw Error('The selected social recipient changed creature.');
  const split=scope.targetActorKey.indexOf(':'),kind=scope.targetActorKey.slice(0,split),actor=await tx.get(doc(db,'rooms',roomCode,kind,scope.targetActorKey.slice(split+1)));
  if(!actor.exists()||actor.data().visibility==='dm'||actor.data()[kind==='characters'?'combat':'spellcasting']?.activeSpellForm)throw Error('This recipient needs private or transformed DM resolution.');
 }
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
