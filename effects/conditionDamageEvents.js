const validId=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
export function validConditionDamageSave(value){
 return value===undefined||Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(key=>['ability','rollMode','saveEndingVersion'].includes(key))&&(value.saveEndingVersion===undefined||value.saveEndingVersion===1)&&['str','dex','con','int','wis','cha'].includes(value.ability)&&['normal','advantage','disadvantage'].includes(value.rollMode));
}
export function normalizeConditionDamageSaveMetadata(spell={}){
 if(spell.damageSave===undefined&&spell.pendingDamageSaves===undefined&&spell.damageSaveNeedsReview!==true)return {};
 const pending=spell.pendingDamageSaves??[];
 if(spell.damageSaveNeedsReview===true||!spell.damageSave||!validConditionDamageSave(spell.damageSave)||(spell.saveEndingVersion===1)!==(spell.damageSave?.saveEndingVersion===1)||!Array.isArray(pending)||pending.length>128||new Set(pending.map(value=>value?.id)).size!==pending.length||pending.some(value=>!value||Object.keys(value).some(key=>!['id','createdAtMillis','damage'].includes(key))||!validId(value.id)||!Number.isSafeInteger(value.createdAtMillis)||value.createdAtMillis<0||!Number.isFinite(value.damage)||value.damage<=0))return {damageSaveNeedsReview:true};
 return {damageSave:structuredClone(spell.damageSave),pendingDamageSaves:structuredClone(pending)};
}
export function validConditionDamageEvent(value){
 return Boolean(value&&Object.keys(value).every(key=>['id','createdAtMillis','damage','effectIds'].includes(key))&&validId(value.id)&&Number.isSafeInteger(value.createdAtMillis)&&value.createdAtMillis>=0&&Number.isFinite(value.damage)&&value.damage>0&&Array.isArray(value.effectIds)&&value.effectIds.length>0&&value.effectIds.length<=100&&new Set(value.effectIds).size===value.effectIds.length&&value.effectIds.every(validId));
}
export function pendingConditionDamageEvents(state={}){
 const values=state.conditionDamageEvents??[];
 if(!Array.isArray(values)||values.length>128||values.some(value=>!validConditionDamageEvent(value))||new Set(values.map(value=>value.id)).size!==values.length)throw Error('Saved condition damage needs DM review before recording more damage.');
 return values;
}
// Capture the exact effect IDs present when damage happens. A later cast must
// never be ended by replaying damage from before that cast or from another actor.
export function enqueueConditionDamageEvent(state,damage,{id=globalThis.crypto.randomUUID(),createdAtMillis=Date.now()}={}){
 if(!(Number.isFinite(damage)&&damage>0))return null;
 const effectIds=Object.entries(state.effectConditions||{}).filter(([,kind])=>!['spell-buff','spell-rider','spell-temporary-hp'].includes(kind)).map(([id])=>id);if(!effectIds.length)return null;
 const events=pendingConditionDamageEvents(state),event={id,createdAtMillis,damage,effectIds};
 if(events.some(value=>value.id===id))return events.find(value=>value.id===id);
 if(!validConditionDamageEvent(event))throw Error('The damaged creature has invalid condition references. Ask the DM to review them.');
 if(events.length>=128)throw Error('Resolve pending condition damage with a connected DM before recording more damage.');
 const next=[...events,event];if(new TextEncoder().encode(JSON.stringify(next)).length>200000)throw Error('Resolve pending condition damage with a connected DM before recording more damage.');
 state.conditionDamageEvents=next;return event;
}

// Recent receipts repair aliases that load after the DM processed a hit. This
// bounded actor summary is not the full-session history ledger.
export function compactConditionDamageHistory(values){
 const kept=[];for(const value of values.slice(-64).reverse()){const next=[value,...kept];if(new TextEncoder().encode(JSON.stringify(next)).length>100000)break;kept.unshift(value);}return kept;
}
