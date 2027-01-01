import {validHitTurnTiming} from './spellHitTurnTiming.js';
import {validTurnBuffProfile,turnBuffTargetMaximum} from './spellTurnBuffProfile.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {chargedProjectilePosition} from './chargedProjectiles.js';
const exact=(value,keys)=>Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key)));
const id=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.includes('/');
const actor=v=>typeof v==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(v);
const targetKey=t=>t.characterId?'characters:'+t.characterId:t.monsterId?'monsters:'+t.monsterId:'';
function validPosition(value,tokenId,key){
 if(typeof value!=='string'||value.length>2000)return false;
 let p;try{p=JSON.parse(value);}catch{return false;}
 return Array.isArray(p)&&p.length===10&&p[0]===tokenId&&(p[1]?'characters:'+p[1]:p[2]?'monsters:'+p[2]:'')===key&&p.slice(0,7).every(v=>typeof v==='string'&&v.length<=180)&&p[3]===''&&p[4]!=='dm'&&p.slice(7).every(v=>v===null||Number.isFinite(v));
}
export function declareTurnBuffSpell(profile,{sourceToken,targets=[],willingAtCasting=false,touchingAtCasting=false}={}){
 if(!validTurnBuffProfile(profile)||!sourceToken?.id||sourceToken.visibility==='dm'||sourceToken.collection==='dmTokens'||sourceToken.spellForm||willingAtCasting!==true||touchingAtCasting!==true)throw Error('Confirm the actual willing touched recipients before casting the turn buff.');
 const result={version:1,profile:structuredClone(profile),sourcePosition:chargedProjectilePosition(sourceToken),recipients:targets.map(t=>({tokenId:t.id,actorKey:conditionActorKey(t),position:chargedProjectilePosition(t),turnTiming:null})),willingAtCasting:true,touchingAtCasting:true};
 if(targets.some(t=>t.visibility==='dm'||t.collection==='dmTokens'||t.spellForm)||!validPosition(result.sourcePosition,sourceToken.id,conditionActorKey(sourceToken))||!validRecipients(result))throw Error('Choose the original public creatures and one token for each actual recipient.');
 return result;
}
function validRecipients(value){
 const recipients=value.recipients;if(!Array.isArray(recipients)||!recipients.length||recipients.length>9||recipients.some(t=>!exact(t,['tokenId','actorKey','position','turnTiming'])||!id(t.tokenId)||!actor(t.actorKey)||!validPosition(t.position,t.tokenId,t.actorKey)||t.turnTiming!==null&&(!validHitTurnTiming(t.turnTiming)||t.turnTiming.tokenId!==t.tokenId||t.turnTiming.sequence!==0)))return false;
 return new Set(recipients.map(t=>t.tokenId)).size===recipients.length&&new Set(recipients.map(t=>t.actorKey.startsWith('characters:')?t.actorKey:t.tokenId)).size===recipients.length;
}
export function validTurnBuffDeclaration(request){
 const value=request?.turnBuff;if(value===undefined)return true;
 return exact(value,['version','profile','sourcePosition','recipients','willingAtCasting','touchingAtCasting'])&&value.version===1&&validTurnBuffProfile(value.profile)&&request.spellId==='heroism'&&request.kind==='guided'&&request.guided?.schemaVersion===2&&request.sourceCollection==='tokens'&&validPosition(value.sourcePosition,request.sourceTokenId,request.sourceActorKey)&&value.willingAtCasting===true&&value.touchingAtCasting===true&&validRecipients(value)&&request.slotLevel>=1&&Number.isInteger(request.slotLevel)&&request.slotLevel<=9&&value.recipients.length<=turnBuffTargetMaximum(value.profile,request.slotLevel)&&request.targets?.length===value.recipients.length&&request.targets.every((t,i)=>t.collection==='tokens'&&t.tokenId===value.recipients[i].tokenId&&targetKey(t)===value.recipients[i].actorKey)&&request.concentration===true&&request.guided.duration?.kind==='timed'&&request.guided.duration.seconds===value.profile.durationSeconds&&!(request.guided.decisions||[]).some(row=>row.outcome==='resolved');
}
