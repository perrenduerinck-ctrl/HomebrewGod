import {SPELL_EXECUTION_RECIPES} from '../data/spellExecutionRecipes.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
const abilities=['str','dex','con','int','wis','cha'];
export function validHeldWeaponProfile(value){
 return Boolean(plain(value)&&Object.keys(value).length===4&&value.version===1&&value.kind==='shillelagh'&&value.damageDie===8&&value.durationSeconds===60);
}
export function getHeldWeaponProfile(spell={}){
 const spec=spell.behavior??SPELL_EXECUTION_RECIPES[spell.id],profile=spec?.params?.heldWeapon;
 return spec?.version===1&&spec.presets?.length===1&&spec.presets[0]==='manual'&&plain(spec.params)&&Object.keys(spec.params).every(key=>['heldWeapon','manualRules'].includes(key))&&(spec.params.manualRules===undefined||Array.isArray(spec.params.manualRules)&&spec.params.manualRules.length<=24&&spec.params.manualRules.every(rule=>typeof rule==='string'&&rule.length<=3000))&&validHeldWeaponProfile(profile)&&Number(spell.level)===0&&!spell.concentration&&!spell.targeting?.duration?.concentration&&/^1 minute$/i.test(spell.duration||'')?cloneFirestoreData(profile):null;
}
export function heldWoodWeaponKind(item={}){
 const values=[item.baseItemId,item.templateId,item.catalogId,item.name,item.id].map(value=>String(value||'').trim().toLowerCase().replace(/\s+/g,'-'));
 return values.includes('quarterstaff')?'quarterstaff':values.includes('club')?'club':'';
}
export const heldWoodWeapon=item=>Boolean(item&&id(item.id)&&heldWoodWeaponKind(item)&&item.equipped===true&&!item.containerId&&Number(item.quantity??1)===1&&item.ranged!==true&&!['metal','stone','iron','steel'].includes(String(item.material||'').toLowerCase()));
export function heldWeaponSignature(item={}){
 return JSON.stringify([item.id,heldWoodWeaponKind(item),item.name||'',item.equipped===true,item.containerId||'',item.quantity??1,item.material||'',item.damageDice||'',item.versatileDamageDice||'',item.magicalBonus??0,item.magicalAttackBonus??0,item.magicalDamageBonus??0]);
}
export function heldWoodWeapons(actor={}){return (Array.isArray(actor.equipment?.items)?actor.equipment.items:[]).filter(heldWoodWeapon);}
export function validHeldWeaponRecord(row){
 return Boolean(plain(row)&&row.version===1&&id(row.id)&&id(row.sourceCharacterId)&&id(row.spellId)&&id(row.itemId)&&typeof row.spellName==='string'&&typeof row.itemSignature==='string'&&validHeldWeaponProfile(row.profile)&&abilities.includes(row.ability)&&Number.isInteger(row.modifier)&&Math.abs(row.modifier)<=30&&Number.isFinite(row.startedAtWorldTime)&&row.startedAtWorldTime>=0&&row.expiresAtWorldTime===row.startedAtWorldTime+row.profile.durationSeconds&&['active','ended'].includes(row.status)&&(row.status==='active'?row.endedReason===undefined:typeof row.endedReason==='string'));
}
export function heldWeaponRecords(actor={}){
 const rows=actor.combat?.heldWeaponEnchantments??[];
 if(!Array.isArray(rows)||rows.length>128||rows.some(row=>!validHeldWeaponRecord(row))||new Set(rows.map(row=>row.id)).size!==rows.length)throw Error('The saved weapon enchantment history needs review.');
 return rows;
}
export function validHeldWeaponAttackRequest(request={}){
 const value=request.heldWeaponAttack;if(value===undefined)return true;
 return Boolean(plain(value)&&Object.keys(value).length===2&&value.version===1&&id(value.itemId)&&request.rollOnly===true&&request.attackCategory==='weapon'&&request.schemaVersion===4&&Array.isArray(request.capabilities)&&request.capabilities.includes('held-weapon-attack-v1'));
}
const end=(row,reason,worldTime)=>Object.assign(row,{status:'ended',endedReason:reason,...(Number.isFinite(worldTime)?{endedAtWorldTime:worldTime}:{})});
export function endHeldWeaponEnchantmentsOnCopy(actor){if(actor.combat?.heldWeaponEnchantments===undefined)return;const rows=cloneFirestoreData(heldWeaponRecords(actor));for(const row of rows)if(row.status==='active')end(row,'character-copied');actor.combat.heldWeaponEnchantments=rows;}
export function activeHeldWeaponEnchantments(actor,{worldTime,characterId=actor.id}={}){
 return heldWeaponRecords(actor).filter(row=>row.sourceCharacterId===characterId&&row.status==='active'&&Number.isFinite(worldTime)&&worldTime>=row.startedAtWorldTime&&worldTime<row.expiresAtWorldTime&&heldWoodWeapons(actor).some(item=>item.id===row.itemId&&heldWeaponSignature(item)===row.itemSignature));
}
// Retain existing receipts; unequipping, removing or transferring the item ends
// its enchantment irreversibly, so equipping it again cannot revive a buff.
export function reconcileHeldWeaponEnchantments(before,after,{worldTime,characterId=after.id}={}){
 const previous=heldWeaponRecords(before),next=heldWeaponRecords(after);
 if(!previous.length&&!next.length)return false;
 const rows=cloneFirestoreData(next),byId=new Map(rows.map(row=>[row.id,row]));
 for(const row of previous){const current=byId.get(row.id);if(!current){rows.push(cloneFirestoreData(row));continue;}if(['sourceCharacterId','spellId','itemId','itemSignature','ability','modifier','startedAtWorldTime','expiresAtWorldTime','castingSourceId'].some(key=>row[key]!==current[key]))throw Error('End and recast a weapon enchantment before changing its captured weapon or source.');if(row.status==='ended'&&current.status==='active')throw Error('An ended weapon enchantment cannot be restored by editing the character.');}
 let changed=rows.length!==next.length;
 for(const row of rows){if(row.status!=='active')continue;const item=heldWoodWeapons(after).find(item=>item.id===row.itemId);
  if(id(characterId)&&characterId!==row.sourceCharacterId){end(row,'source-creature-changed',worldTime);changed=true;}
  else if(!item||heldWeaponSignature(item)!==row.itemSignature){end(row,'weapon-released-or-changed',worldTime);changed=true;}
  else if(Number.isFinite(worldTime)&&worldTime>=row.expiresAtWorldTime){end(row,'duration-expired',worldTime);changed=true;}
 }
 after.combat ||= {};after.combat.heldWeaponEnchantments=rows;return changed;
}
export function registerHeldWeaponCast(actor,spell,option,selection,{privateCasting=false,worldTime}={}){
 const profile=getHeldWeaponProfile(spell),choice=selection.heldWeapon;
 if((spell.behavior??SPELL_EXECUTION_RECIPES[spell.id])?.params?.heldWeapon===undefined&&!choice)return;
 if(privateCasting&&choice)throw Error('The caster became private. Reopen the spell using its manual DM workflow.');
 if(privateCasting||selection.outcomeRequest?.kind==='guided'){if(profile)for(const row of heldWeaponRecords(actor))if(row.status==='active'&&row.profile.kind===profile.kind)end(row,privateCasting?'dm-ended':'recast-guided',worldTime);return;}
 if(!profile||!id(actor.id)||!choice||choice.version!==1||!id(choice.id)||!id(choice.itemId)||choice.holdingConfirmed!==true||choice.woodConfirmed!==true||!Number.isFinite(choice.worldTime)||choice.worldTime<0||actor.visibility==='dm'||actor.combat?.activeSpellForm||selection.outcomeRequest||!option||!abilities.includes(option.spellcastingAbility)||!Number.isInteger(option.spellcastingModifier))throw Error('Choose a held wooden club or quarterstaff and its actual casting source before casting.');
 const item=heldWoodWeapons(actor).find(item=>item.id===choice.itemId);
 if(!item||heldWeaponSignature(item)!==choice.itemSignature)throw Error('The held weapon changed. Select it again before casting.');
 const before=cloneFirestoreData(actor);reconcileHeldWeaponEnchantments(before,actor,{worldTime:choice.worldTime});
 const rows=heldWeaponRecords(actor);if(rows.some(row=>row.id===choice.id))throw Error('This weapon enchantment cast was already paid.');
 if(rows.length>=128)throw Error('The weapon enchantment history is full. Retain and archive its records before casting again.');
 for(const row of rows)if(row.status==='active'&&row.profile.kind===profile.kind)end(row,'recast',choice.worldTime);
 actor.combat ||= {};actor.combat.heldWeaponEnchantments=[...rows,{version:1,id:choice.id,sourceCharacterId:actor.id,spellId:spell.id,spellName:(spell.name||spell.id).slice(0,120),itemId:item.id,itemSignature:heldWeaponSignature(item),profile,ability:option.spellcastingAbility,modifier:option.spellcastingModifier,castingSourceId:option.castingSourceId||'',sourceId:option.sourceId||'',resourceKind:option.kind,startedAtWorldTime:choice.worldTime,expiresAtWorldTime:choice.worldTime+profile.durationSeconds,status:'active'}];
}
const abilityModifier=(actor,ability)=>{const value=actor.abilities?.scores?.[ability]??actor.abilities?.[ability];const score=Number(plain(value)?value.score:value);return Number.isFinite(score)?Math.floor((score-10)/2):null;};
// Reuse the original attack's proficiency, magic and feature bonuses. Only the
// permitted ability contribution and weapon die change. Never mutate inventory.
export function applyHeldWeaponAttack(actor,item,attack,{worldTime,characterId=actor.id,preferCastingAbility=true}={}){
 if(item.ranged===true||attack.attackType==='ranged'||attack.type==='ranged')return attack;
 const row=activeHeldWeaponEnchantments(actor,{worldTime,characterId}).find(row=>row.itemId===item.id);if(!row)return attack;
 const base=abilityModifier(actor,attack.abilityId||item.attackAbility||'str'),casting=abilityModifier(actor,row.ability)??row.modifier;
 if(base===null||!Number.isFinite(attack.attackBonus)||!Number.isFinite(attack.damageModifier))throw Error('Review this weapon’s actual ability and attack/damage bonuses before using its enchantment.');
 const useCasting=preferCastingAbility&&casting>base,chosen=useCasting?casting:base,abilityId=useCasting?row.ability:(attack.abilityId||item.attackAbility||'str'),rageRemoved=abilityId!=='str'?Number(attack.rageDamageBonus)||0:0;
 const largerMonkDie=attack.martialArtsApplied&&/^1d(10|12|20)$/.test(attack.damageDice||'');
 return {...attack,abilityId,attackBonus:attack.attackBonus-base+chosen,damageModifier:attack.damageModifier-base+chosen-rageRemoved,damageDice:largerMonkDie?attack.damageDice:'1d8',versatileDamageDice:largerMonkDie?attack.damageDice:'1d8',magical:true,heldWeaponEnchantmentId:row.id,heldWeaponSpellId:row.spellId,rageDamageBonus:rageRemoved?0:attack.rageDamageBonus,...(attack.breakdown?{breakdown:row.spellName+': '+abilityId.toUpperCase()+' ability; attack '+(attack.attackBonus-base+chosen)+', damage modifier '+(attack.damageModifier-base+chosen-rageRemoved)+'; magical weapon.'}:{})};
}
