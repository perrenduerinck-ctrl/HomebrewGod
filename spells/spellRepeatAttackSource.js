import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';
import {repeatAttackPointDistance} from './spellRepeatAttacks.js';
import {validRepeatAttackRules,describeRepeatAttackRules} from './spellRepeatAttackRules.js';

const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const only=(value,keys)=>plain(value)&&Object.keys(value).every(key=>keys.includes(key));
const field=kind=>kind==='characters'?'combat':'spellcasting';
export const repeatAttackBodyKey=token=>token?.linkedCharacterId?'characters:'+token.linkedCharacterId:token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const validForm=form=>!form||plain(form)&&id(form.id)&&['characters','monsters'].includes(form.originalActorKind)&&id(form.originalActorId);
export function captureRepeatAttackCaster(token){
 const value={tokenId:token?.id,actorKey:conditionActorKey(token),bodyKey:repeatAttackBodyKey(token),formId:token?.spellForm?.id||'',x:token?.x,y:token?.y,elevation:token?.elevation??0,sceneId:String(token?.sceneId||''),floorId:String(token?.floorId||'')};
 if(token?.visibility==='dm'||!validForm(token?.spellForm)||!validRepeatAttackCaster(value))throw Error('Review the current public caster before recording its spell attack.');return value;
}
export function validRepeatAttackCaster(value){return only(value,['tokenId','actorKey','bodyKey','formId','x','y','elevation','sceneId','floorId'])&&id(value.tokenId)&&actorKey(value.actorKey)&&actorKey(value.bodyKey)&&[value.formId,value.sceneId,value.floorId].every(value=>typeof value==='string'&&value.length<=180&&!value.includes('/'))&&[value.x,value.y].every(value=>Number.isFinite(value)&&value>=0&&value<=100)&&Number.isFinite(value.elevation)&&Math.abs(value.elevation)<=10000&&(value.formId?value.bodyKey==='monsters:'+value.formId:value.actorKey===value.bodyKey);}
export function repeatAttackSourceKey(request,token){return request?.repeatAction?conditionActorKey(token):repeatAttackBodyKey(token);}
export function assertRepeatAttackSourceToken(request,token,key){
 if(!token||token.visibility==='dm'||token.id!==request.sourceTokenId||repeatAttackSourceKey(request,token)!==key||!request.repeatAction&&(String(token.sceneId||'')!==request.sceneId||String(token.floorId||'')!==request.floorId))throw Error('The caster token was removed, relinked or changed scope.');
}
// The real creature token stays at its real coordinates. Its original actor
// owns the spell and its current body supplies additional conditions/effects.
// No weapon marker is turned into a creature, effect owner or initiative token.
export async function readRepeatAttackCreature(token,readActor){
 if(!token||token.visibility==='dm')throw Error('This spell attack requires a current public creature.');
 if(!validForm(token.spellForm))throw Error('The creature’s transformation identity needs DM review.');
 const logicalKey=conditionActorKey(token),bodyKey=repeatAttackBodyKey(token);
 if(!actorKey(logicalKey)||!actorKey(bodyKey))throw Error('This spell attack creature link needs DM review.');
 const logical=await readActor(logicalKey),body=logicalKey===bodyKey?logical:await readActor(bodyKey);
 if(!logical||!body||logical.value.visibility==='dm'||body.value.visibility==='dm')throw Error('This spell attack needs private DM resolution or a repaired creature record.');
 const state=logical.value[field(logical.kind)],form=token.spellForm;
 if(form){if(!id(form.id)||bodyKey!=='monsters:'+form.id||state?.activeSpellForm?.id!==form.id)throw Error('The creature’s current transformation changed.');}
 else if(state?.activeSpellForm?.id)throw Error('Choose the creature’s current transformed body.');
 return {logical,body};
}
export async function readRepeatAttackActors(tx,{db,doc,roomCode,token,actors=new Map(),capture=()=>{}}){
 return readRepeatAttackCreature(token,async key=>{
  if(actors.has(key))return actors.get(key);
  const split=key.indexOf(':'),kind=key.slice(0,split),id=key.slice(split+1),ref=doc(db,'rooms',roomCode,kind,id),snap=await tx.get(ref);
  if(!snap.exists())throw Error('The spell attack creature no longer exists.');
  const entry={ref,value:structuredClone(snap.data()),kind,id,revision:Number(snap.data().revision)||0};capture(snap,{sourceKind:kind,sourceActorId:id});actors.set(key,entry);return entry;
 });
}
export async function readRepeatAttackEffects(tx,{db,doc,roomCode,token,context}){
 const contexts=[await readCombatEffectContext(tx,{db,doc,roomCode,token,context})];
 if(token.spellForm){const currentBody={...token};delete currentBody.spellForm;contexts.push(await readCombatEffectContext(tx,{db,doc,roomCode,token:currentBody,context}));}
 const effects=[...new Map(contexts.flatMap(row=>row.effects).map(effect=>[effect.id,effect])).values()],active=new Set(effects.map(row=>row.id)),inactiveEffectIds=[...new Set(contexts.flatMap(row=>row.inactiveEffectIds))].filter(id=>!active.has(id));
 const conditionSources=[...new Map(contexts.flatMap(row=>row.conditionSources).map(row=>[JSON.stringify(row),row])).values()];
 return {effects,inactiveEffectIds,conditionSources};
}
export function repeatAttackProximity(request,explicit=null){
 if(!request?.repeatAction)return explicit;
 if(explicit!==null)return explicit;
 const use=request.repeatAction;if(!validRepeatAttackRules(use.rules)||!validRepeatAttackCaster(use.caster))throw Error('Review the saved spell attack’s origin rules.');
 const point=use.rules.proximity==='weapon'?use.origin:use.caster;
 if(use.rules.proximity==='caster'&&(point.sceneId!==request.sceneId||point.floorId!==request.floorId))return false;
 const target={...use.target,id:use.target.id,visibility:'shared'},distance=repeatAttackPointDistance({point:{x:point.x,y:point.y,elevation:point.elevation},scale:use.definition.scale,sceneId:request.sceneId,floorId:request.floorId},target);
 if(distance.horizontalFeet>5+1e-6)return false;return distance.differentElevation?null:true;
}
export function repeatAttackRollNote(request,withinFiveFeet){return request?.repeatAction?[describeRepeatAttackRules(request.repeatAction.rules)+' Uses the saved attack positions. '+(withinFiveFeet===null?'Vertical proximity needs DM confirmation.':'Close-range check: '+(withinFiveFeet?'within 5 feet.':'farther than 5 feet.'))]:[];}
