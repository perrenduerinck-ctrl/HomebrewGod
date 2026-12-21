import {createBladeSecondaryDamage,validBladeSecondaryDamage,bladeSecondarySignature} from './weaponCantripSecondaryDamage.js';
import {rollSpellDice,validSavedSpellDiceRoll} from './spellDice.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {chargedProjectilePosition} from './chargedProjectiles.js';
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
const only=(value,keys)=>plain(value)&&Object.keys(value).length===keys.length&&Object.keys(value).every(key=>keys.includes(key));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const text=(value,maximum=500)=>typeof value==='string'&&value.length<=maximum;
const time=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0;
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).filter(([,child])=>child!==undefined).sort(([a],[b])=>a<b?-1:a>b?1:0)):row);
const tier=level=>level>=17?3:level>=11?2:level>=5?1:0;
export function leapFormula(level,modifier){
 if(!Number.isInteger(level)||level<1||level>20||!Number.isInteger(modifier)||Math.abs(modifier)>30)throw Error('Review the original cantrip level and casting modifier.');
 const count=tier(level);return count?count+'d8'+(modifier>0?'+'+modifier:modifier<0?String(modifier):''):String(modifier);
}
export function captureWeaponCantripLeap(level,modifier,random=Math.random){return {version:1,kind:'green-flame-leap',characterLevel:level,modifier,roll:rollSpellDice(leapFormula(level,modifier),random)};}
export function validWeaponCantripLeapCapture(value){
 if(!only(value,['version','kind','characterLevel','modifier','roll'])||value.version!==1||value.kind!=='green-flame-leap'||!validSavedSpellDiceRoll(value.roll))return false;
 try{return value.roll.formula===leapFormula(value.characterLevel,value.modifier);}catch{return false;}
}
export function createWeaponCantripLeapEvent(request,room,sourceToken,primaryToken,outcome){
 if(request.weaponCantrip?.version!==2||request.weaponCantrip.profile?.kind!=='green-flame-blade'||!['hit','critical'].includes(outcome))return null;
 const primary=request.targets?.[0],capture=request.weaponCantrip.followUp;
 if(!validWeaponCantripLeapCapture(capture)||!time(room.worldTime)||room.worldTime<request.castingContext?.worldTime||!id(request.id)||request.id.length>160||!primary||!primaryToken||!sourceToken)throw Error('Review the original Green-Flame Blade hit before activating its leap.');
 const event={version:1,id:'leap-'+request.id,castId:request.id,sourceActorId:request.sourceActorKey.slice('characters:'.length),sourceTokenId:request.sourceTokenId,spellId:request.spellId,spellName:request.spellName,mapId:request.mapId||'',sceneId:request.sceneId||'',floorId:request.floorId||'',primary:{tokenId:primary.tokenId,actorKey:primary.characterId?'characters:'+primary.characterId:'monsters:'+primary.monsterId,name:String(primary.name||'Primary target').slice(0,300),position:chargedProjectilePosition({...primaryToken,id:primary.tokenId})},capture:cloneFirestoreData(capture),sourcePosition:chargedProjectilePosition({...sourceToken,id:request.sourceTokenId}),createdAtWorldTime:room.worldTime,status:'pending',decision:null,requestId:'',requestSignature:'',settledAtWorldTime:null};
 if(!validWeaponCantripLeapEvent(event))throw Error('The Green-Flame Blade leap needs its original public creatures.');return event;
}
export function validWeaponCantripLeapEvent(value){
 return Boolean(only(value,['version','id','castId','sourceActorId','sourceTokenId','spellId','spellName','mapId','sceneId','floorId','primary','capture','sourcePosition','createdAtWorldTime','status','decision','requestId','requestSignature','settledAtWorldTime'])&&value.version===1&&id(value.id)&&id(value.castId)&&value.id==='leap-'+value.castId&&id(value.sourceActorId)&&id(value.sourceTokenId)&&id(value.spellId)&&text(value.spellName,300)&&['mapId','sceneId','floorId'].every(key=>text(value[key],180)&&!value[key].includes('/'))&&only(value.primary,['tokenId','actorKey','name','position'])&&id(value.primary.tokenId)&&actorKey(value.primary.actorKey)&&text(value.primary.name,300)&&text(value.primary.position,2000)&&text(value.sourcePosition,2000)&&validWeaponCantripLeapCapture(value.capture)&&time(value.createdAtWorldTime)&&['pending','queued','declined','manual-resolved','resolved','dismissed'].includes(value.status)&&(value.status==='pending'?value.decision===null:plain(value.decision)&&id(value.decision.commandId)&&id(value.decision.byUid)&&text(value.decision.intent,12000)&&text(value.decision.note,500)&&value.decision.note.trim().length>=10&&time(value.decision.atWorldTime))&&(value.requestId===''||id(value.requestId))&&text(value.requestSignature,40000)&&(['pending','queued'].includes(value.status)?value.settledAtWorldTime===null:time(value.settledAtWorldTime))&&(['queued','resolved','dismissed'].includes(value.status)?value.requestId==='leap-damage-'+value.castId&&value.requestSignature.length>0:value.requestId===''&&value.requestSignature===''));
}
export function readWeaponCantripLeaps(room={}){
 const rows=room.spellWeaponCantripLeaps??[];
 if(!Array.isArray(rows)||rows.length>64||rows.some(row=>!validWeaponCantripLeapEvent(row))||new Set(rows.map(row=>row.id)).size!==rows.length)throw Error('The saved weapon-cantrip leap history needs DM review.');return rows;
}
export function appendWeaponCantripLeap(room,event){
 if(!event)return null;const rows=cloneFirestoreData(readWeaponCantripLeaps(room));
 if(rows.some(row=>row.id===event.id)||rows.length>=64)throw Error('Retain and archive existing weapon-cantrip follow-ups before adding another hit.');rows.push(event);assertWeaponCantripLeapBytes(rows);return rows;
}
export function assertWeaponCantripLeapBytes(rows){if(new TextEncoder().encode(JSON.stringify(rows)).length>250000)throw Error('Retain and archive the full weapon-cantrip follow-up history before adding another decision.');}
export function leapCommandIntent(value){
 const allowed=['commandId','eventId','sourceActorId','operation','targetTokenId','expectedSource','expectedPrimary','expectedSecondary','distanceFeet','reviewedFacts','note'];
 if(!plain(value)||Object.keys(value).some(key=>!allowed.includes(key))||!id(value.commandId)||!id(value.eventId)||!id(value.sourceActorId)||!['queue','decline','manual'].includes(value.operation)||!text(value.note,500)||value.note.trim().length<10)throw Error('Choose the original leap and record the DM decision.');
 if(value.operation==='queue'&&(!id(value.targetTokenId)||['expectedSource','expectedPrimary','expectedSecondary'].some(key=>!text(value[key],2000)||!value[key])||!Number.isFinite(value.distanceFeet)||value.distanceFeet<0||value.distanceFeet>5||value.reviewedFacts!==true))throw Error('Confirm the visible secondary creature, its distance and the original hit before queuing fire damage.');
 return canonical(value);
}
export function createWeaponCantripLeapRequest(event,target,{worldTime,createdAtMillis=Date.now()}={}){
 if(!validWeaponCantripLeapEvent(event)||event.status!=='pending'||!id(target?.id)||target.visibility==='dm'||target.spellForm||target.type==='object'||target.sourceType==='object'||target.linkedObjectId||!(target.linkedCharacterId||target.linkedMonsterId||target.linkedMonster?.id)||target.id===event.primary.tokenId||target.linkedCharacterId&&event.primary.actorKey==='characters:'+target.linkedCharacterId||String(target.sceneId||'')!==event.sceneId||String(target.floorId||'')!==event.floorId||!time(worldTime)||worldTime<event.createdAtWorldTime)throw Error('Review this pending leap and actual secondary creature.');
 return createBladeSecondaryDamage(event,target,{field:'weaponCantripLeap',capability:'weapon-cantrip-leap-v1',prefix:'leap-damage-',damageType:'fire',suffix:'green-fire leap',worldTime,createdAtMillis});
}
export function validWeaponCantripLeapRequest(request={}){return validBladeSecondaryDamage(request,{field:'weaponCantripLeap',capability:'weapon-cantrip-leap-v1',prefix:'leap-damage-',eventPrefix:'leap-',damageType:'fire'});}
export function weaponCantripLeapRequestSignature(request){return bladeSecondarySignature(request,'weaponCantripLeap');}
export function assertWeaponCantripLeapReceipt(room,request,{sourceActorKey}){
 if(!request.weaponCantripLeap){if(Array.isArray(room.spellWeaponCantripLeaps)&&room.spellWeaponCantripLeaps.some(event=>event.requestId===request.id&&'characters:'+event.sourceActorId===sourceActorKey))throw Error('The secondary fire cannot be stripped from its original leap receipt.');return;}
 const event=readWeaponCantripLeaps(room).find(event=>event.id===request.weaponCantripLeap.eventId);
 if(!event||!['queued','resolved','dismissed'].includes(event.status)||!validWeaponCantripLeapRequest(request)||'characters:'+event.sourceActorId!==sourceActorKey||request.sourceActorKey!==sourceActorKey||event.requestSignature!==weaponCantripLeapRequestSignature(request)||canonical(event.capture.roll)!==canonical({formula:request.damage[0].formula,total:request.damage[0].total,rolls:request.damage[0].rolls}))throw Error('The original leap, secondary target or saved fire damage changed.');
}
export function settleWeaponCantripLeapResult(room,request,{sourceActorKey,dismiss=false}={}){
 const raw=room.spellWeaponCantripLeaps;if(!request.weaponCantripLeap&&!(Array.isArray(raw)&&raw.some(event=>event.requestId===request.id&&'characters:'+event.sourceActorId===sourceActorKey)))return null;
 const rows=cloneFirestoreData(readWeaponCantripLeaps(room)),event=rows.find(event=>event.requestId===request.id&&'characters:'+event.sourceActorId===sourceActorKey);if(!event)throw Error('The original leap receipt is missing.');if(event.status!=='queued')return null;
 if(!dismiss)assertWeaponCantripLeapReceipt(room,request,{sourceActorKey});if(!time(room.worldTime)||room.worldTime<event.createdAtWorldTime)throw Error('Review current campaign time before closing the leap.');event.status=dismiss?'dismissed':'resolved';event.settledAtWorldTime=room.worldTime;return rows;
}
