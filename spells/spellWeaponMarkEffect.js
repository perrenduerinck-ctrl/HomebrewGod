import {normalizeEffectInstance} from '../effects/effectModel.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {isGuidedSpellCast} from './guidedSpellCasts.js';
import {captureWeaponMark,validWeaponMarkCapture,weaponMarkActive} from './spellWeaponMark.js';
import {clearConcentrationForSpell} from '../combat/concentrationChecks.js';
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
function original(request,roomCode){if(!isGuidedSpellCast(request)||!request.weaponMark||request.guided.context.roomCode!==roomCode||!id(roomCode))throw Error('Choose the original saved quarry cast in this room.');}
export async function weaponMarkEffectId(request,roomCode){original(request,roomCode);const bytes=new TextEncoder().encode(JSON.stringify(['weapon-quarry-v1',roomCode,request.sourceActorKey,request.id])),digest=await crypto.subtle.digest('SHA-256',bytes);return'weapon-quarry-'+[...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('');}
export function assertWeaponMarkEffect(effect){
 const spell=effect?.spell||effect?.timing?.spell||{},capture=spell.weaponMark;
 if(effect?.type!=='buff'||spell.weaponMarkNeedsReview||!validWeaponMarkCapture(capture)||effect.sourceId!==capture.sourceTokenId||effect.targetTokenId!==capture.targetTokenId||spell.id!==capture.spellId||spell.castId!==capture.castId||spell.sourceActorKey!==capture.sourceActorKey||spell.targetActorKey!==capture.targetActorKey||spell.concentrationActorKey!==capture.sourceActorKey||spell.concentrationStartedAtMillis!==capture.concentrationStartedAtMillis||effect.duration?.mode!=='world-time'||effect.duration.expiresAtWorldTime!==capture.expiresAtWorldTime||!id(effect.id))throw Error('Review the original quarry effect, source, target and concentration deadline.');
 return capture;
}
export function finishWeaponMarkConcentration(state,effect){try{const capture=assertWeaponMarkEffect(effect);return clearConcentrationForSpell(state,capture.spellId,capture.concentrationStartedAtMillis);}catch{return false;}}
export async function createWeaponMarkEffect(request,{roomCode,userUid,sourceToken,targetToken,visible,distanceFeet,worldTime,concentration}={}){
 original(request,roomCode);if(request.guided.status!=='active'||!id(userUid)||sourceToken?.id!==request.sourceTokenId||conditionActorKey(sourceToken)!==request.sourceActorKey)throw Error('Activate the actual original quarry caster before creating its effect.');
 const selected=request.targets[0],expected=selected.characterId?'characters:'+selected.characterId:selected.monsterId?'monsters:'+selected.monsterId:'';
 if(targetToken?.id!==selected.tokenId||conditionActorKey(targetToken)!==expected)throw Error('The original quarry changed creature. Review the actual target again.');
 const capture=captureWeaponMark({profile:request.weaponMark.profile,spellId:request.spellId,castId:request.id,sourceToken,targetToken,slotLevel:request.slotLevel,startedAtWorldTime:request.castingContext.worldTime,concentrationStartedAtMillis:request.concentrationStartedAtMillis,visible,distanceFeet});
 if(!weaponMarkActive(capture,{worldTime,concentration}))throw Error('The original quarry concentration or duration ended before activation.');
 const effect=normalizeEffectInstance({id:await weaponMarkEffectId(request,roomCode),definitionId:'spell-weapon-quarry',name:request.spellName,type:'buff',roomCode,sourceId:sourceToken.id,targetTokenId:targetToken.id,targetCharacterId:selected.characterId,createdByUid:userUid,createdAtMillis:request.createdAtMillis,description:'Original weapon quarry: fixed 1d6 on qualifying weapon hits; scoped Wisdom checks to find this creature. No initial damage or condition.',tags:['spell','weapon-quarry'],modifiers:[],duration:{mode:'world-time',value:(capture.expiresAtWorldTime-capture.startedAtWorldTime)/3600,unit:'hours',expiresAtWorldTime:capture.expiresAtWorldTime},spell:{id:request.spellId,castId:request.id,sourceActorKey:capture.sourceActorKey,targetActorKey:capture.targetActorKey,concentrationActorKey:capture.sourceActorKey,concentrationStartedAtMillis:capture.concentrationStartedAtMillis,weaponMark:capture}});assertWeaponMarkEffect(effect);return effect;
}
