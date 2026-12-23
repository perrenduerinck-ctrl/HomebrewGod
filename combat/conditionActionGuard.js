import {prepareSocialCastingGuard} from '../spells/spellSocialInfluence.js';
import {isHarmfulGuidedAlternative} from '../spells/spellGuidedAlternatives.js';
import {reviewCharmedHarm,assertCharmedHarmAllowed} from '../effects/conditionSourceRules.js';
import {readCombatEffectContext} from '../effects/combatEffects.js';

const harmfulConditions=new Set('blinded charmed deafened frightened grappled incapacitated paralyzed petrified poisoned prone restrained stunned unconscious'.split(' '));
const hasDamage=rows=>Array.isArray(rows)&&rows.length>0;

// A persistent area may store the caster as a placement marker. Only its actual
// initial victims are affected by this casting action; future triggers are not
// a new voluntary attack by the caster.
export function harmfulOutcomeTargetIds(request){
 if(!request)return [];
 if(request.kind==='guided')return isHarmfulGuidedAlternative(request)?[...new Set((request.targets||[]).map(target=>target.tokenId))]:[];
 const harmful=Boolean(request.attack||hasDamage(request.damage)||hasDamage(request.areaInitialDamage)||request.units?.some(unit=>hasDamage(unit.damage))||request.conditions?.some(row=>harmfulConditions.has(typeof row==='string'?row:row?.id||row?.definitionId))||request.rules?.modifierWhen==='failed-save'||request.forcedMovement);
 if(!harmful)return [];
 const ids=request.areaBehavior?request.areaCastTargetIds||[]:(request.targets||[]).map(target=>target.tokenId);
 return [...new Set(ids)];
}

// Run in the command's read phase, before action economy, spell slots or actor
// records are written. Inspect the requests actually produced by the canonical
// mutator so character-sheet, action-bar and long-cast routes share the guard.
export async function prepareConditionActionGuard(transaction,{db,doc,roomCode,token,before={},after={},actorKind='characters',context={}}){
 const state=value=>actorKind==='monsters'?value.spellcasting:value.combat;
 await prepareSocialCastingGuard(transaction,{db,doc,roomCode,before,after,actorKind});
 const oldIds=new Set((state(before)?.spellOutcomes||[]).map(row=>row.id));
 const requests=(state(after)?.spellOutcomes||[]).filter(row=>!oldIds.has(row.id)&&(harmfulOutcomeTargetIds(row).length||isHarmfulGuidedAlternative(row)));
 if(!requests.length)return;
 const own=await readCombatEffectContext(transaction,{db,doc,roomCode,token,context});
 if(!own.conditionSources.some(row=>row.definitionId==='charmed'))return;
 const tokens=new Map([[token.id,token]]);
 async function readToken(id){
  if(tokens.has(id))return tokens.get(id);
  const snap=await transaction.get(doc(db,'rooms',roomCode,'tokens',id));
  if(!snap.exists())throw Error('A condition source or action target changed. Choose the targets again; nothing was spent.');
  const value={...snap.data(),id};
  if(value.visibility==='dm')throw Error('This condition needs the private DM workflow; nothing was spent.');
  tokens.set(id,value);return value;
 }
 for(const row of own.conditionSources.filter(row=>row.definitionId==='charmed'&&row.sourceId&&(row.sourceActorKey?.startsWith('monsters:')||row.sourceBindingVersion===1&&row.sourceVerified&&!row.sourceActorKey))){
  const snap=await transaction.get(doc(db,'rooms',roomCode,'tokens',row.sourceId));
  if(snap.exists()&&snap.data().visibility!=='dm')tokens.set(row.sourceId,{...snap.data(),id:row.sourceId});
 }
 for(const request of requests){
  if(isHarmfulGuidedAlternative(request)&&!request.targets?.length)throw Error('This harmful declaration needs mapped public targets while the caster is charmed. Identify its actual targets with the DM before spending a resource.');
  if(request.sourceTokenId!==token.id||request.sourceCollection!=='tokens')throw Error('Choose the current public caster before confirming this harmful action.');
  for(const id of harmfulOutcomeTargetIds(request)){
   const captured=request.targets.find(row=>row.tokenId===id);
   if(!captured||captured.collection!=='tokens')throw Error('Choose a public target for this harmful action.');
   const target=await readToken(id),expected=captured.characterId?'characters:'+captured.characterId:captured.monsterId?'monsters:'+captured.monsterId:'';
   const linked=target.linkedCharacterId?'characters:'+target.linkedCharacterId:target.linkedMonsterId||target.linkedMonster?.id?'monsters:'+(target.linkedMonsterId||target.linkedMonster.id):'';
   if(linked!==expected||String(target.sceneId||'')!==String(captured.sceneId||'')||String(target.floorId||'')!==String(captured.floorId||''))throw Error('An action target was moved or relinked. Choose the targets again; nothing was spent.');
   const review=reviewCharmedHarm({conditions:own.conditionSources,target,tokens:[...tokens.values()]});
   if(review.needsReview)throw Error('The charm source is unknown. Ask the DM to identify its source in Effects before confirming this harmful action; nothing was spent.');
   assertCharmedHarmAllowed(review);
  }
 }
}
