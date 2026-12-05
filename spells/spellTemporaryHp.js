const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&value===value.trim()&&!value.includes('/');
const amount=value=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0&&value<=100000;
const clock=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1000000000000;

export function assertTemporaryHpRoomTime(expected,current){
 if(!clock(expected)||!clock(current)||expected!==current)throw Error('The room time changed. Refresh before applying damage to spell-owned temporary HP.');
}

export async function verifyTemporaryHpRoomTime(transaction,{db,doc,roomCode,expectedWorldTime}){
 const snapshot=await transaction.get(doc(db,'rooms',roomCode));
 if(!snapshot.exists())throw Error('The current room no longer exists.');
 assertTemporaryHpRoomTime(expectedWorldTime,snapshot.data().worldTime);
}

export function validTemporaryHpGrant(value){
 return Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(key=>['version','effectId','castId','maximum','expiresAtWorldTime'].includes(key))&&value.version===1&&id(value.effectId)&&id(value.castId)&&amount(value.maximum)&&value.maximum>0&&clock(value.expiresAtWorldTime));
}

export function readTemporaryHpPool(state={}){
 const remaining=Object.hasOwn(state,'temporaryHp')?state.temporaryHp:0,grant=state.temporaryHpGrant??undefined;
 if(!amount(remaining)||grant!==undefined&&(!validTemporaryHpGrant(grant)||remaining>grant.maximum))return {needsReview:true,reason:'Review the temporary-HP pool before changing it.'};
 return {needsReview:false,remaining,grant:grant?structuredClone(grant):null};
}

export function grantTemporaryHpPool(state,grant,{choice=''}={}){
 if(!validTemporaryHpGrant(grant))throw Error('Choose a valid spell-owned temporary-HP grant.');
 const current=readTemporaryHpPool(state);if(current.needsReview)throw Error(current.reason);
 if(current.remaining>0&&!['keep','replace'].includes(choice))throw Error('Choose whether to keep the current temporary HP or replace it with this spell.');
 if(current.remaining>0&&choice==='keep')return {applied:false,remaining:current.remaining,previousGrant:current.grant};
 state.temporaryHp=grant.maximum;state.temporaryHpGrant=structuredClone(grant);
 return {applied:true,remaining:state.temporaryHp,previousGrant:current.grant};
}

// Manual pool changes always sever spell ownership, even when the number stays
// the same. A later expiry must never erase a different grant of equal size.
export function setManualTemporaryHp(state,value){
 if(!amount(value))throw Error('Enter bounded whole-number temporary HP.');
 const changed=state.temporaryHp!==value||state.temporaryHpGrant!=null;
 state.temporaryHp=value;if(Object.hasOwn(state,'temporaryHpGrant'))state.temporaryHpGrant=null;return {changed};
}

export function releaseTemporaryHpPool(state,{effectId,castId}={}){
 const current=readTemporaryHpPool(state);if(current.needsReview)return {released:false,needsReview:true,reason:current.reason};
 if(!current.grant||current.grant.effectId!==effectId||current.grant.castId!==castId)return {released:false,needsReview:false};
 state.temporaryHp=0;state.temporaryHpGrant=null;return {released:true,needsReview:false,removed:current.remaining};
}

export function absorbTemporaryHp(state,damage,{worldTime}={}){
 if(!amount(damage))throw Error('Enter bounded whole-number damage.');
 const current=readTemporaryHpPool(state);if(current.needsReview)throw Error(current.reason);
 if(current.grant&&!clock(worldTime))throw Error('Refresh the current room time before using spell-owned temporary HP.');
 const expired=Boolean(current.grant&&worldTime>=current.grant.expiresAtWorldTime),available=expired?0:current.remaining,absorbed=Math.min(available,damage),remaining=available-absorbed;
 state.temporaryHp=remaining;
 const endedGrant=current.grant&&(expired||remaining===0)?current.grant:null;
 if(endedGrant)state.temporaryHpGrant=null;
 return {absorbed,remaining,damageToHp:damage-absorbed,endedGrant,expired};
}

export function temporaryHpEffectEnding(state,record,{worldTime}={}){
 const current=readTemporaryHpPool(state);if(current.needsReview)return {ended:false,needsReview:true,reason:current.reason};
 if(!record||!id(record.id)||!id(record.castId))return {ended:false,needsReview:true,reason:'Review the temporary-HP effect identity.'};
 if(!current.grant||current.grant.effectId!==record.id||current.grant.castId!==record.castId)return {ended:true,needsReview:false,reason:'The spell no longer owns the current temporary-HP pool.'};
 if(!clock(worldTime))return {ended:false,needsReview:true,reason:'Refresh the current room time before checking temporary-HP expiry.'};
 return {ended:current.remaining===0||worldTime>=current.grant.expiresAtWorldTime,needsReview:false,reason:current.remaining===0?'The spell-owned temporary HP was exhausted.':worldTime>=current.grant.expiresAtWorldTime?'The temporary-HP spell expired.':''};
}
