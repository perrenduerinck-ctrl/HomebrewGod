import {collectConditionSources} from './conditionSourceRules.js';
import {conditionEffects} from './combatRules.js';
import {normalizeEffectInstance} from './effectModel.js';
import {getEffectExpirationReason} from './effectDuration.js';
import {getSpellAreaProfile,spellAreaActive,followSpellArea,spellAuraEffects} from '../spells/spellAreas.js';

const keyFor=token=>token.spellForm
 ? token.spellForm.originalActorKind+':'+token.spellForm.originalActorId
 : token.linkedCharacterId?'characters:'+token.linkedCharacterId
 : (token.linkedMonsterId||token.linkedMonster?.id)?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';

// Read current records inside the command transaction. Linked aliases share their
// actor's IDs, so selecting another token cannot bypass a timed restriction.
export async function readCombatEffectContext(transaction,{db,doc,roomCode,token,context={},areaSources=[]}) {
 const actors=new Map();
 async function readActor(key) {
  if(actors.has(key))return actors.get(key);
  const split=key.indexOf(':'),kind=key.slice(0,split),id=key.slice(split+1);
  if(!['characters','monsters'].includes(kind)||!id)throw new Error('The linked effect target is invalid.');
  const snap=await transaction.get(doc(db,'rooms',roomCode,kind,id));
  const actor=snap.exists()?snap.data():null;actors.set(key,actor);return actor;
 }
 const actorKey=keyFor(token),actor=actorKey?await readActor(actorKey):null;
 const ids=[...new Set([
  ...Object.keys(token.effectConditions||{}),
  ...Object.keys(actor?.combat?.effectConditions||actor?.spellcasting?.effectConditions||{})
 ])];
 if(ids.length>100)throw new Error('Too many effects to verify this action. Ask the DM to resolve expired effects.');
 const effects=[],inactiveEffectIds=[];
 for(const id of ids) {
  const snap=await transaction.get(doc(db,'rooms',roomCode,'effects',id));if(!snap.exists())continue;
  const record=normalizeEffectInstance({...snap.data(),id});if(!record)continue;
  const boundTarget=record.spell?.targetActorKey||record.timing?.conditionBinding?.targetActorKey||(record.targetCharacterId?'characters:'+record.targetCharacterId:'');
  const matches=boundTarget?boundTarget===actorKey:record.targetTokenId===token.id;
  if(!matches){if(boundTarget)inactiveEffectIds.push(id);continue;}
  let currentContext=context;
  const sourceKey=record.spell?.concentrationActorKey;
  if(sourceKey) {
   const source=await readActor(sourceKey);
   currentContext={...context,concentrationByActor:{...context.concentrationByActor,[sourceKey]:sourceKey.startsWith('characters:')?source?.combat?.concentration:source?.spellcasting?.concentration}};
  }
  if(!getEffectExpirationReason(record,currentContext))effects.push(record);else inactiveEffectIds.push(id);
 }
 const seen=new Set();
 for(const source of areaSources) {
  if(!['characters','monsters'].includes(source.kind)||!source.id)continue;
  const key=source.kind+':'+source.id;if(seen.has(key))continue;seen.add(key);
  if(seen.size>40)throw new Error('Too many aura sources to verify movement.');
  const sourceActor=await readActor(key),state=source.kind==='characters'?sourceActor?.combat:sourceActor?.spellcasting;
  for(const zone of state?.spellAreas||[]) {
   if(!getSpellAreaProfile(zone)?.speedMultiplier||!spellAreaActive(zone,state,context))continue;
   const caster=await transaction.get(doc(db,'rooms',roomCode,zone.sourceCollection||'tokens',zone.sourceTokenId));
   if(!caster.exists()||String(caster.data().sceneId||'')!==zone.sceneId||String(caster.data().floorId||'')!==zone.floorId)continue;
   effects.push(...spellAuraEffects([followSpellArea(zone,caster.data())],token));
  }
 }
 return {effects:[...conditionEffects(actor||{},token,{inactiveEffectIds}),...effects],inactiveEffectIds,conditionSources:collectConditionSources({actor:actor||{},token,effects,inactiveEffectIds})};
}

// Existing callers retain the effect-array interface. Source-aware commands use
// the context to distinguish a missing record from a verified expired effect.
export async function readCombatEffects(transaction,options){return (await readCombatEffectContext(transaction,options)).effects;}
