import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {normalizePhysicalSpellTurns,advancePhysicalSpellTurns} from '../combat/physicalSpellTurns.js';
import {captureSpellTurnAnchor,prepareSpellTurnExpiry,advanceSpellTurns} from '../combat/spellTurnClock.js';
import {getDefaultSpellById} from '../data/defaultSpells.js';
import {getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../effects/effectModel.js';
import {getEffectExpirationReason} from '../effects/effectDuration.js';
import {normalizeConditionRepeatMetadata} from '../effects/conditionRepeatSaves.js';
import {normalizeTemporaryHpEffectMetadata} from '../spells/spellTemporaryHp.js';
import {normalizeConditionDamageSaveMetadata} from '../effects/conditionDamageEvents.js';
import {normalizeConditionBinding} from '../effects/conditionSourceRules.js';
import {validRollDieModifier} from '../combat/rollDiceModifiers.js';
const manifest=JSON.parse(await readFile(new URL('./fixtures/pr124-turn-expiry-source.json',import.meta.url),'utf8')),sources=new Map();
for(const [file,entry]of Object.entries(manifest.files)){const bytes=await readFile(new URL('../'+file,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);sources.set(entry.source,bytes.toString('utf8'));}
function published(path,deps,names){return Function(...Object.keys(deps),sources.get(path).replace(/^import .*;\r?$/gm,'').replace(/\bexport /g,'')+'\nreturn {'+names.join(',')+'};')(...Object.values(deps));}
const oldRiders=published('spells/spellRiders.js',{validRollDieModifier},['validSavingThrowRiderTiming']),oldClock=published('combat/spellTurnClock.js',{normalizePhysicalSpellTurns,advancePhysicalSpellTurns,isGuidedSpellCast:()=>false},['spellTurnExpiryReason']),oldModel=published('effects/effectModel.js',{...oldRiders,normalizeConditionRepeatMetadata,normalizeTemporaryHpEffectMetadata,normalizeConditionDamageSaveMetadata,normalizeConditionBinding},['normalizeEffectInstance','normalizeEffectDuration']),oldDuration=published('effects/effectDuration.js',{...oldClock,normalizeEffectDuration:oldModel.normalizeEffectDuration},['getEffectExpirationReason']);
for(const id of ['chill-touch','frostbite','mind-sliver','ray-of-frost','shocking-grasp','vicious-mockery'])for(const rule of getSpellBehavior(getDefaultSpellById(id)).riders)test('published PR124 readers cannot downgrade '+id+'/'+rule.id+' into shared-monster expiration',()=>{
 const hero={id:'hero',linkedCharacterId:'hero'},own={id:'own',linkedMonsterId:'ogre'},other={id:'other',linkedMonsterId:'ogre'},sourceBound=rule.duration.includes('source'),source=sourceBound?own:hero,target=sourceBound?{tokenId:'hero',characterId:'hero'}:{tokenId:'own',monsterId:'ogre'},sourceActorKey=sourceBound?'monsters:ogre':'characters:hero',initiative={combatActive:true,currentCombatantId:'hero',turnCounter:0,initiativeOrder:[hero,other,own].map(t=>({tokenId:t.id}))},participants={hero:'characters:hero',own:'monsters:ogre',other:'monsters:ogre'},clock=advanceSpellTurns(null,{},initiative,{toToken:hero,participants}),request=captureSpellTurnAnchor({turnTimingVersion:1,sourceTokenId:source.id,targets:[target],riders:[rule]},{spellTurns:clock,initiativeState:initiative,worldTime:100},sourceActorKey),expiry=prepareSpellTurnExpiry(request,rule,target),record=normalizeEffectInstance({id:'new-'+id+'-'+rule.id,definitionId:'spell-rider',name:id,type:'debuff',roomCode:'MODEL',sourceId:source.id,targetTokenId:target.tokenId,duration:{mode:rule.duration,expiresAtTurnCounter:null,expiresAtWorldTime:106},modifiers:rule.modifiers,spell:{id,riderId:rule.id,sourceActorKey,targetActorKey:sourceBound?'characters:hero':'monsters:ogre',turnExpiry:expiry,...(rule.consumeOn?{consumeOn:rule.consumeOn,...(rule.saveConsumptionVersion?{saveConsumptionVersion:rule.saveConsumptionVersion}:{})}:{})}}),publishedRecord=oldModel.normalizeEffectInstance(serializeEffectInstance(record));
 assert.equal(publishedRecord.spell.turnExpiry,undefined,'The published normalizer must not turn a new physical ending into its legacy actor shape.');
 const next={...initiative,currentCombatantId:'other',turnCounter:1},a=advanceSpellTurns(clock,initiative,next,{fromToken:hero,toToken:other,participants}),last={...next,currentCombatantId:'own',turnCounter:2},b=advanceSpellTurns(a,next,last,{fromToken:other,toToken:own,participants}),start=rule.duration.includes('start'),context={spellTurns:start?a:b,initiative:start?next:last,worldTime:100};
 assert.equal(getEffectExpirationReason(record,context),'');assert.equal(oldDuration.getEffectExpirationReason(publishedRecord,context),'');
});
