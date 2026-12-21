import {validRiderActivationRequest} from './spellRiderActivation.js';
import {validSpellRiders} from './spellRiders.js';
import {normalizePhysicalSpellTurns} from '../combat/physicalSpellTurns.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const integer=value=>Number.isSafeInteger(value)&&value>=0;
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
export function validSpellRiderTurnCapture(request={}){
 if(!validRiderActivationRequest(request))return false;
 if(request.turnTimingVersion===undefined)return true;
 if(request.turnTimingVersion!==1||request.kind==='guided'||typeof request.sourceActorKey!=='string'||!/^(characters|monsters|token):[^/]{1,180}$/.test(request.sourceActorKey)||!Array.isArray(request.riders)||!request.riders.length||!validSpellRiders(request.riders)||!id(request.sourceTokenId)||!Array.isArray(request.targets)||request.targets.length>24||request.targets.some(target=>!plain(target)||!id(target.tokenId)||target.characterId!==undefined&&target.characterId!==''&&!id(target.characterId)||target.monsterId!==undefined&&target.monsterId!==''&&!id(target.monsterId)||target.characterId&&target.monsterId))return false;
 if(new Set(request.targets.map(target=>target.tokenId)).size!==request.targets.length)return false;
 const sourceTarget=request.targets.find(target=>target.tokenId===request.sourceTokenId);
 if(sourceTarget&&(sourceTarget.characterId?'characters:'+sourceTarget.characterId:sourceTarget.monsterId?'monsters:'+sourceTarget.monsterId:'token:'+sourceTarget.tokenId)!==request.sourceActorKey)return false;
 const clock=request.castingContext?.spellTurns;if(clock===undefined)return true;
 if(!plain(clock)||Object.keys(clock).some(key=>!['schemaVersion','combatSerial','revision','activeKey','tokens','participants','physicalTurns'].includes(key))||typeof clock.activeKey!=='string'||clock.activeKey.length>240||clock.schemaVersion!==1||!integer(clock.combatSerial)||!integer(clock.revision)||!plain(clock.tokens)||!plain(clock.participants))return false;
 const source=request.sourceActorKey,bindings=new Map([[request.sourceTokenId,source],...request.targets.map(target=>[target?.tokenId,target?.characterId?'characters:'+target.characterId:target?.monsterId?'monsters:'+target.monsterId:'token:'+target?.tokenId])]),keys=new Set(bindings.values());
 if(Object.keys(clock.tokens).some(key=>!keys.has(key))||Object.values(clock.tokens).some(row=>!plain(row)||!integer(row.starts)||!integer(row.ends)||Object.keys(row).some(key=>!['starts','ends'].includes(key))))return false;
 if(Object.entries(clock.participants).some(([token,key])=>!id(token)||typeof key!=='string'||!/^monsters:[^/]{1,180}$/.test(key)||bindings.get(token)!==key))return false;
 if(clock.physicalTurns!==undefined){let physical;try{physical=normalizePhysicalSpellTurns(clock.physicalTurns);}catch{return false;}if(!physical||Object.keys(physical.tokens).some(key=>{const token=key.slice(6);return clock.participants[token]!==bindings.get(token)||!clock.participants[token];}))return false;}
 return true;
}


// New automatic payment binds the timing declaration to the current recipe.
// Already-paid legacy packets remain readable; they cannot authorize a new cast.
export function assertSpellRiderTurnPayment(request,spellId,riders=[],{slotLevel,visibility,sourceActorKey}={}){
 if(!request||request.kind==='guided')return;
 const expected=Array.isArray(riders)?riders:[];
 const declared=riders!==undefined&&(!Array.isArray(riders)||riders.length>0);
 if(!expected.length&&!declared&&request.turnTimingVersion===undefined)return;
 const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
 if(sourceActorKey&&request.sourceActorKey!==sourceActorKey||visibility==='dm'||request.sourceCollection!=='tokens'||request.spellId!==spellId||request.slotLevel!==slotLevel||request.turnTimingVersion!==1||request.schemaVersion!==4||!expected.length||!validSpellRiders(expected)||!validSpellRiderTurnCapture(request)||!request.capabilities?.includes('rider-turn-timing-v1')||canonical(request.riders)!==canonical(expected))throw Error('The timed spell effect or selected resource changed. Review the cast before spending its resource.');
}
