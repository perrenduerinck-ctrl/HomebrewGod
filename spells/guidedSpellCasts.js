import {declareTurnBuffSpell,validTurnBuffDeclaration} from './spellTurnBuffDeclaration.js';
import {declareNextHitSpell,validNextHitDeclaration} from './spellNextHitDeclaration.js';
import {declareWeaponHitSpell,validWeaponHitSpellDeclaration} from './spellWeaponHitSpells.js';
import {declareWeaponMark,validWeaponMarkDeclaration} from './spellWeaponMark.js';
import {captureSocialInfluence,validSocialInfluenceCapture} from './spellSocialInfluence.js';
// Public declarations and recorded DM decisions. These records never apply HP or conditions.
import {captureSpellGuidedMode,validSpellGuidedModeCapture} from './spellGuidedModes.js';
import {getSpellGuidedAlternative,validSpellGuidedAlternativeCapture} from './spellGuidedAlternatives.js';
import {getSpellBehavior,getPresetSpellDuration} from './spellBehaviorPresets.js';
import {MAX_SPELL_DURATION_SECONDS} from './spellDuration.js';
import {captureGuidedEnvironmentCleanup,validGuidedEnvironmentCleanupCapture} from './guidedEnvironmentCleanup.js';
import {validGuidedCompanionCapture} from './guidedCompanion.js';
import {captureSpellConsumable,validSpellConsumableCapture,initializeSpellConsumable} from './spellConsumables.js';
const spellRules=spell=>[String(spell.description||spell.summary||''),spell.higherLevelDescription||spell.higherLevel?'At higher levels: '+String(spell.higherLevelDescription||spell.higherLevel):''].filter(Boolean).join('\n\n');
const copy=value=>structuredClone(value),plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const text=(value,max,empty=true)=>typeof value==='string'&&value.length<=max&&(empty||value.trim().length>0);
const time=value=>Number.isFinite(value)&&value>=0;
const selections=new Set(['normal','pact','special','slot','daily','atWill','innate','cantrip','ritual']);
const keys=(value,allowed)=>Object.keys(value).every(key=>allowed.includes(key));
const states=new Set(['awaiting-dm','active','completed','cancelled','countered','expired']);
const statusFor=outcome=>outcome==='ongoing'?'active':['cancelled','countered','expired'].includes(outcome)?outcome:'completed';
function consistentHistory(record){
 let status='awaiting-dm';const commands=new Set();
 for(const row of record.decisions){
  if(commands.has(row.commandId)||!['awaiting-dm','active'].includes(status)||status==='awaiting-dm'&&row.outcome==='end'||status==='active'&&!['end','cancelled','expired','concentration-ended'].includes(row.outcome))return false;
  commands.add(row.commandId);status=statusFor(row.outcome);
 }
 if(record.influence&&record.decisions.some(row=>row.outcome==='resolved'))return false;
 if(record.mode){const {duration}=record.mode.mode;if(['kind','seconds','concentration'].some(key=>record.duration[key]!==duration[key]))return false;if(record.decisions.some(row=>duration.kind==='instantaneous'&&row.outcome==='ongoing'||duration.kind!=='instantaneous'&&row.outcome==='resolved'))return false;}
 return status===record.status;
}
const questions={
 illusion:['What can creatures perceive, and where?','How can creatures examine or disbelieve it?'],
 information:['What information or communication is requested?','How will the DM deliver the answer, including any private information?'],
 environment:['What object or terrain changes are intended?','What limits, duration and cleanup apply?'],
 resurrection:['Are the death time, body and soul requirements satisfied?','Which components, penalties and recovery need to be handled?'],
 special:['What effect is requested?','Which exceptions, consequences and continuing rules does the DM decide?'],
 'weapon-rider':['Which actual weapon attack triggers this effect?','Which later movement, attack or ending trigger must be tracked?'],
 'recurring-action':['Which later action or trigger is required?','How are repeated costs, targets and expiration tracked?']
};
export function guidedCastPrompts(family){return [...(questions[family]||['Which targets and special rules must the DM check?','What happens, and when does the spell end?'])];}
function validSelection(value){return plain(value)&&selections.has(value.kind)&&Number.isInteger(value.level)&&value.level>=0&&value.level<=9&&(value.kind==='cantrip'?value.level===0:['normal','pact','slot','ritual'].includes(value.kind)?value.level>=1:true)&&['sourceId','castingSourceId'].every(key=>value[key]===''||id(value[key]))&&Object.keys(value).every(key=>['kind','level','sourceId','castingSourceId'].includes(key));}
function validTarget(value,version=2){return plain(value)&&id(value.tokenId)&&value.collection==='tokens'&&text(value.name,120)&&['characterId','monsterId'].every(key=>value[key]===''||id(value[key]))&&Object.keys(value).every(key=>['tokenId','collection','name','characterId','monsterId',...([3,5].includes(version)?['sceneId','floorId']:[])].includes(key));}
function validPoint(point){return point===null||plain(point)&&Number.isFinite(point.x)&&point.x>=0&&point.x<=100&&Number.isFinite(point.y)&&point.y>=0&&point.y<=100&&(point.elevation===null||Number.isFinite(point.elevation))&&Object.keys(point).every(key=>['x','y','elevation'].includes(key));}
export function isGuidedSpellRecord(value){
 return Boolean(plain(value)&&keys(value,['schemaVersion','kind','id','status','createdAtMillis','requesterUid','source','spell','resourceSelection','declaration','context','targets','duration','decisions','castingStats','alternative','mode','influence'])&&[1,2,3,4,5].includes(value.schemaVersion)&&(value.schemaVersion===5?validSocialInfluenceCapture(value.influence,value):value.influence===undefined)&&(value.schemaVersion===4?validSpellGuidedModeCapture(value.mode):value.mode===undefined)&&(value.schemaVersion===3?validSpellGuidedAlternativeCapture(value.alternative)&&value.context?.sourceCollection==='tokens'&&id(value.context?.sourceTokenId):value.alternative===undefined)&&value.kind==='guided'&&id(value.id)&&states.has(value.status)&&time(value.createdAtMillis)&&id(value.requesterUid)&&
  plain(value.source)&&keys(value.source,['kind','id'])&&['characters','monsters'].includes(value.source.kind)&&id(value.source.id)&&
  plain(value.spell)&&keys(value.spell,['id','name','level','family','rules','rulesEdition'])&&id(value.spell.id)&&text(value.spell.name,120,false)&&Number.isInteger(value.spell.level)&&value.spell.level>=0&&value.spell.level<=9&&text(value.spell.family,80,false)&&text(value.spell.rules,30000)&&text(value.spell.rulesEdition,40)&&
  validSelection(value.resourceSelection)&&value.resourceSelection.level>=value.spell.level&&plain(value.castingStats)&&keys(value.castingStats,['sourceId','ability','modifier','attackBonus','saveDc'])&&value.castingStats.sourceId===value.resourceSelection.castingSourceId&&['','str','dex','con','int','wis','cha'].includes(value.castingStats.ability)&&['modifier','attackBonus'].every(key=>value.castingStats[key]===null||Number.isInteger(value.castingStats[key])&&Math.abs(value.castingStats[key])<=100)&&(value.castingStats.saveDc===null||Number.isInteger(value.castingStats.saveDc)&&value.castingStats.saveDc>=1&&value.castingStats.saveDc<=100)&&
  plain(value.declaration)&&keys(value.declaration,['intent','targets','point'])&&text(value.declaration.intent,3000,false)&&text(value.declaration.targets,2000)&&validPoint(value.declaration.point)&&
  plain(value.context)&&keys(value.context,['roomCode','mapId','sceneId','floorId','sourceCollection','sourceTokenId'])&&['roomCode','mapId','sceneId','floorId'].every(key=>text(value.context[key],180))&&['','tokens'].includes(value.context.sourceCollection)&&(value.context.sourceTokenId===''||id(value.context.sourceTokenId))&&Boolean(value.context.sourceTokenId)===Boolean(value.context.sourceCollection)&&
  Array.isArray(value.targets)&&value.targets.length<=24&&value.targets.every(target=>validTarget(target,value.schemaVersion)&&(![3,5].includes(value.schemaVersion)||['sceneId','floorId'].every(key=>text(target[key],180))))&&new Set(value.targets.map(target=>target.tokenId)).size===value.targets.length&&
  plain(value.duration)&&keys(value.duration,['kind','seconds','concentration'])&&['instantaneous','timed','special'].includes(value.duration.kind)&&(value.duration.seconds===null||Number.isInteger(value.duration.seconds)&&value.duration.seconds>0&&value.duration.seconds<=MAX_SPELL_DURATION_SECONDS)&&typeof value.duration.concentration==='boolean'&&(value.duration.kind==='timed'?value.duration.seconds!==null:value.duration.seconds===null)&&
  Array.isArray(value.decisions)&&value.decisions.length<=64&&value.decisions.every(decision=>plain(decision)&&keys(decision,['commandId','byUid','atMillis','summary','outcome'])&&id(decision.commandId)&&id(decision.byUid)&&time(decision.atMillis)&&text(decision.summary,3000,false)&&['resolved','ongoing','no-effect','cancelled','end','countered','expired','concentration-ended'].includes(decision.outcome))&&consistentHistory(value));
}
export function isPublicGuidedSpellContext({source={},sourceToken={},targets=[]}={}){return ![source,sourceToken,...targets].some(row=>row?.visibility==='dm'||row?.collection==='dmTokens');}
export function canDeclareGuidedSpell(spell,alternativeId=''){const behavior=getSpellBehavior(spell);return !behavior.errors.length&&(alternativeId?behavior.supported&&Boolean(getSpellGuidedAlternative(behavior.guidedAlternatives,alternativeId)):!behavior.supported&&behavior.presets.length===1&&behavior.presets[0]==='manual');}
export function createGuidedSpellRecord({id:castId,spell,source,sourceToken=null,targets=[],resourceSelection={},castingStats={},declaration={},context={},requesterUid,alternativeId='',createdAtMillis=Date.now()}={}){
 const behavior=getSpellBehavior(spell),alternative=alternativeId?getSpellGuidedAlternative(behavior.guidedAlternatives,alternativeId):null;if(!canDeclareGuidedSpell(spell,alternativeId))throw Error('A guided cast requires an explicit valid manual recipe or declared alternative; do not replace broken automatic results with a story note.');
 if(alternative&&!sourceToken?.id)throw Error('Choose the actual public mapped caster before declaring this alternative.');
 if(alternative&&!String(declaration.targets||'').trim()&&!targets.length)throw Error('Identify the actual object or special target before confirming this alternative.');
 if(!isPublicGuidedSpellContext({source,sourceToken,targets}))throw Error('Private casts require private storage.');
 if(sourceToken){const linked=sourceToken.linkedCharacterId?'characters:'+sourceToken.linkedCharacterId:sourceToken.linkedMonsterId||sourceToken.linkedMonster?.id?'monsters:'+(sourceToken.linkedMonsterId||sourceToken.linkedMonster.id):'';if(linked!==source?.kind+':'+source?.id)throw Error('The casting token must match its actual actor.');}
 const mode=behavior.guidedModes?captureSpellGuidedMode(behavior.guidedModes,declaration.modeId):null;
 if(mode&&!String(declaration.targets||'').trim()&&!targets.length)throw Error('Identify the actual object, location, or recipient for this effect.');
 if(declaration.modeId&&!mode)throw Error('This spell has no declared named effect.');
 const influence=behavior.socialInfluence?captureSocialInfluence(behavior.socialInfluence,targets,declaration):null;
 const duration=mode?.mode.duration||getPresetSpellDuration(spell,Number(resourceSelection.level??spell.level));
 const result={schemaVersion:influence?5:mode?4:alternative?3:2,...(influence?{influence}:{}),...(mode?{mode}:{}),...(alternative?{alternative}:{}),kind:'guided',id:castId,status:'awaiting-dm',createdAtMillis,requesterUid,source:{kind:source?.kind,id:source?.id},
  spell:{id:spell.id,name:spell.name,level:spell.level,family:behavior.family,rules:spellRules(spell),rulesEdition:String(spell.mechanicsEdition||spell.rulesEdition||'')},
  resourceSelection:{kind:resourceSelection.kind,level:resourceSelection.level,sourceId:resourceSelection.sourceId||'',castingSourceId:resourceSelection.castingSourceId||''},
  castingStats:{sourceId:castingStats.sourceId??resourceSelection.castingSourceId??'',ability:castingStats.ability||'',modifier:castingStats.modifier??null,attackBonus:castingStats.attackBonus??null,saveDc:castingStats.saveDc??null},
  declaration:{intent:declaration.intent||'',targets:declaration.targets||'',point:declaration.point?{x:declaration.point.x,y:declaration.point.y,elevation:declaration.point.elevation??null}:null},
  context:{roomCode:String(context.roomCode||''),mapId:String(context.mapId||''),sceneId:String(context.sceneId||''),floorId:String(context.floorId||''),sourceCollection:sourceToken?'tokens':'',sourceTokenId:sourceToken?.id||''},
  targets:targets.map(token=>({tokenId:token.id,collection:'tokens',name:String(token.name||''),characterId:token.linkedCharacterId||'',monsterId:token.linkedMonsterId||token.linkedMonster?.id||'',...(alternative||influence?{sceneId:String(token.sceneId||''),floorId:String(token.floorId||'')}:{})})),
  duration:{kind:duration.kind,seconds:duration.seconds,concentration:duration.concentration},decisions:[]};
 if(!isGuidedSpellRecord(result))throw Error('Provide a bounded spell declaration, public targets and actual resource selection.');return result;
}
export function decideGuidedSpellRecord(record,{commandId,byUid,outcome,summary,reviewedRules=false,atMillis=Date.now()}={}){
 if(!isGuidedSpellRecord(record))throw Error('The guided cast needs review.');
 const prior=record.decisions.find(decision=>decision.commandId===commandId);
 if(prior){if(prior.byUid!==byUid||prior.outcome!==outcome||prior.summary!==summary?.trim())throw Error('This decision belongs to another command.');return {alreadyRecorded:true,record:copy(record)};}
 if(record.influence&&outcome==='resolved')throw Error('A social influence must be kept active or have no effect; record its ending separately.');
 if(record.mode&&((record.mode.mode.duration.kind==='instantaneous'&&outcome==='ongoing')||(record.mode.mode.duration.kind!=='instantaneous'&&outcome==='resolved')))throw Error('An instantaneous mode resolves now; a lasting mode must be kept active or have no effect.');
 if(!['awaiting-dm','active'].includes(record.status)||record.decisions.length>=64)throw Error('Record a correction for a settled cast; retain existing history.');
 if(!id(commandId)||!id(byUid)||!time(atMillis)||!text(summary,3000,false)||!['resolved','ongoing','no-effect','cancelled','end'].includes(outcome))throw Error('Record the DM decision and a shared summary.');
 if(['resolved','ongoing','no-effect'].includes(outcome)&&reviewedRules!==true)throw Error('The DM must review the listed spell rules.');
 if(record.status==='active'&&!['end','cancelled'].includes(outcome)||record.status==='awaiting-dm'&&outcome==='end')throw Error('Choose a decision matching the cast stage.');
 const result=copy(record);result.status=statusFor(outcome);result.decisions.push({commandId,byUid,outcome,summary:summary.trim(),atMillis});if(!isGuidedSpellRecord(result))throw Error('The recorded decision is invalid.');return {alreadyRecorded:false,record:result};
}


const eventFields=['schemaVersion','kind','id','status','spellId','spellName','slotLevel','sourceTokenId','sourceCollection','sceneId','floorId','mapId','createdAtMillis','targets','damage','healing','temporaryHp','conditions','removesConditions','units','attack','save','concentration','spellDuration','castingContext','sourceActorKey','guided','concentrationStartedAtMillis','resolvedAtMillis','interruption','dismissalReason','environmentCleanup','consumable','weaponMark','weaponHitSpell','nextHitSpell','turnBuff'];
const canonical=value=>JSON.stringify(value,(_key,item)=>plain(item)?Object.fromEntries(Object.entries(item).sort(([a],[b])=>a.localeCompare(b))):item);
const eventStatus=record=>record.status==='awaiting-dm'?'pending':['cancelled','countered','expired'].includes(record.status)?'dismissed':'applied';
const counter=value=>Number.isSafeInteger(value)&&value>=0;
const clockKey=value=>typeof value==='string'&&/^(characters|monsters|token):[^/]{1,180}$/.test(value);
function validPublicCastContext(value){
 if(!plain(value)||!keys(value,['worldTime','initiative','spellTurns'])||!(value.worldTime===null||time(value.worldTime)))return false;
 const initiative=value.initiative;
 if(!plain(initiative)||!keys(initiative,['combatActive','currentCombatantId','turnCounter','initiativeOrder'])||typeof initiative.combatActive!=='boolean'||!(initiative.currentCombatantId===''||id(initiative.currentCombatantId))||!counter(initiative.turnCounter)||!Array.isArray(initiative.initiativeOrder)||initiative.initiativeOrder.length>1000||!initiative.initiativeOrder.every(row=>plain(row)&&keys(row,['tokenId'])&&id(row.tokenId)))return false;
 const clock=value.spellTurns;
 return clock===undefined||plain(clock)&&keys(clock,['schemaVersion','combatSerial','revision','activeKey','tokens'])&&clock.schemaVersion===1&&counter(clock.combatSerial)&&counter(clock.revision)&&(clock.activeKey===''||clockKey(clock.activeKey))&&plain(clock.tokens)&&Object.keys(clock.tokens).length<=25&&Object.entries(clock.tokens).every(([key,row])=>clockKey(key)&&plain(row)&&keys(row,['starts','ends'])&&counter(row.starts)&&counter(row.ends));
}
function publicCastContext(value={}){
 const initiative=value.initiative||{};
 return {worldTime:typeof value.worldTime==='number'&&time(value.worldTime)?value.worldTime:null,initiative:{combatActive:initiative.combatActive===true,currentCombatantId:String(initiative.currentCombatantId||''),turnCounter:Number.isSafeInteger(initiative.turnCounter)&&initiative.turnCounter>=0?initiative.turnCounter:0,initiativeOrder:(Array.isArray(initiative.initiativeOrder)?initiative.initiativeOrder:[]).map(entry=>({tokenId:String(entry?.tokenId||entry?.id||entry||'')}))}};
}
export function createGuidedSpellCast(input={}){
 const record=createGuidedSpellRecord(input),context=record.context;
 const event={schemaVersion:1,kind:'guided',id:record.id,status:'pending',spellId:record.spell.id,spellName:record.spell.name,slotLevel:record.resourceSelection.level,sourceTokenId:context.sourceTokenId,sourceCollection:context.sourceCollection,sceneId:context.sceneId,floorId:context.floorId,mapId:context.mapId,createdAtMillis:record.createdAtMillis,targets:copy(record.targets),damage:[],healing:[],temporaryHp:0,conditions:[],removesConditions:[],units:[],attack:null,save:null,concentration:record.duration.concentration,spellDuration:record.mode?.mode.duration.label||getPresetSpellDuration(input.spell,record.resourceSelection.level).label,castingContext:publicCastContext(input.castingContext),sourceActorKey:record.source.kind+':'+record.source.id,guided:record};
 if([2,3].includes(record.mode?.version))event.environmentCleanup=captureGuidedEnvironmentCleanup(record.mode.cleanup);
 if(record.mode?.version===4)event.consumable=captureSpellConsumable(record.mode.mode.consumable);
 if(getSpellBehavior(input.spell).weaponMark)event.weaponMark=declareWeaponMark(getSpellBehavior(input.spell).weaponMark);
 if(getSpellBehavior(input.spell).turnBuff)event.turnBuff=declareTurnBuffSpell(getSpellBehavior(input.spell).turnBuff,{sourceToken:input.sourceToken,targets:input.targets,...input.turnBuffReview});
 if(getSpellBehavior(input.spell).nextHitSpell)event.nextHitSpell=declareNextHitSpell(getSpellBehavior(input.spell).nextHitSpell);
 if(getSpellBehavior(input.spell).weaponHitSpell)event.weaponHitSpell=declareWeaponHitSpell(getSpellBehavior(input.spell).weaponHitSpell,input.weaponHitSpellTrigger);
 if(!isGuidedSpellCast(event))throw Error('The guided cast declaration is invalid.');return event;
}
export function isGuidedSpellCast(event){
 if(!plain(event)||!keys(event,eventFields)||event.schemaVersion!==1||event.kind!=='guided'||!isGuidedSpellRecord(event.guided)||!validGuidedEnvironmentCleanupCapture(event)||!validGuidedCompanionCapture(event)||!validSpellConsumableCapture(event)||!validWeaponMarkDeclaration(event)||!validWeaponHitSpellDeclaration(event)||!validNextHitDeclaration(event)||!validTurnBuffDeclaration(event))return false;
 const record=event.guided,context=record.context;
 return Boolean(event.id===record.id&&event.status===eventStatus(record)&&event.spellId===record.spell.id&&event.spellName===record.spell.name&&event.slotLevel===record.resourceSelection.level&&event.createdAtMillis===record.createdAtMillis&&event.concentration===record.duration.concentration&&event.sourceActorKey===record.source.kind+':'+record.source.id&&['sourceTokenId','sourceCollection','sceneId','floorId','mapId'].every(key=>event[key]===context[key])&&canonical(event.targets)===canonical(record.targets)&&['damage','healing','conditions','removesConditions','units'].every(key=>Array.isArray(event[key])&&event[key].length===0)&&event.temporaryHp===0&&event.attack===null&&event.save===null&&text(event.spellDuration,2000)&&(!record.mode||event.spellDuration===record.mode.mode.duration.label)&&validPublicCastContext(event.castingContext)&&(event.concentrationStartedAtMillis===undefined||time(event.concentrationStartedAtMillis))&&(event.resolvedAtMillis===undefined||time(event.resolvedAtMillis))&&(event.interruption===undefined||plain(event.interruption))&&(event.dismissalReason===undefined||text(event.dismissalReason,500))&&new TextEncoder().encode(JSON.stringify(event)).length<=90000);
}
export function decideGuidedSpellCast(event,decision){
 if(!isGuidedSpellCast(event))throw Error('The saved guided cast needs DM review.');
 if(event.turnBuff&&decision.outcome==='resolved')throw Error('Keep the turn buff active or record no effect; its recipient turns and original ending need their own records.');
 if(event.nextHitSpell&&decision.outcome==='resolved')throw Error('Keep the original next-hit spell active or record no effect; its next eligible hit and ending need their own records.');
 if(event.weaponHitSpell&&decision.outcome==='resolved')throw Error('Keep the original hit spell active or record no effect; its actual damage, saves and ending require their own records.');
 if(event.weaponMark&&decision.outcome==='resolved')throw Error('Keep the quarry active, or record no effect; later hits and its original ending need their own records.');
 const result=decideGuidedSpellRecord(event.guided,decision),next=copy(event);next.guided=result.record;next.status=eventStatus(result.record);if(next.status!=='pending')next.resolvedAtMillis=result.record.decisions.at(-1).atMillis;
 initializeSpellConsumable(event,next,decision);
 if(!isGuidedSpellCast(next))throw Error('The recorded guided outcome is invalid.');return {...result,record:next};
}

// Internal lifecycle events retain the declaration and payment. They never refund
// resources or infer the story outcome of a stopped spell.
export function stopGuidedSpellCast(event,{commandId,byUid,outcome,summary,atMillis=Date.now()}={}){
 if(!isGuidedSpellCast(event)||!['countered','expired','concentration-ended'].includes(outcome)||!id(commandId)||!id(byUid)||!time(atMillis)||!text(summary,3000,false))throw Error('Record a valid reason for ending this guided cast.');
 const prior=event.guided.decisions.find(row=>row.commandId===commandId);
 if(prior){if(prior.byUid!==byUid||prior.outcome!==outcome||prior.summary!==summary.trim())throw Error('This ending belongs to another command.');return {alreadyRecorded:true,record:copy(event)};}
 if(!['awaiting-dm','active'].includes(event.guided.status)||event.guided.decisions.length>=64)throw Error('This guided cast already ended. Retain its history.');
 const next=copy(event);next.guided.decisions.push({commandId,byUid,outcome,summary:summary.trim(),atMillis});next.guided.status=statusFor(outcome);next.status=eventStatus(next.guided);next.resolvedAtMillis=atMillis;
 if(next.status==='dismissed')next.dismissalReason=summary.trim().slice(0,500);
 if(!isGuidedSpellCast(next))throw Error('The ended guided cast is invalid.');return {alreadyRecorded:false,record:next};
}

// Paid legacy records keep their original declaration and Counterspell fingerprint.
// Upcasts from the older schema need a DM review, never a guessed new expiry.
export const guidedDurationNeedsReview=record=>record?.schemaVersion===1&&record.resourceSelection?.level>record.spell?.level;
export function guidedSpellCastEnding(event,sourceState={},context={}){
 if(!isGuidedSpellCast(event)||!['awaiting-dm','active'].includes(event.guided.status))return null;
 if(guidedDurationNeedsReview(event.guided))return null;
 if(event.concentration&&event.concentrationStartedAtMillis!==undefined&&(sourceState.concentration?.spellId!==event.spellId||sourceState.concentration?.startedAtMillis!==event.concentrationStartedAtMillis))return {outcome:'concentration-ended',summary:'Concentration ended or was replaced.'};
 const start=event.castingContext.worldTime,seconds=event.guided.duration.seconds;
 if(event.guided.duration.kind==='timed'&&time(start)&&time(context.worldTime)&&context.worldTime>=start+seconds)return {outcome:'expired',summary:'The recorded spell duration expired.'};
 return null;
}

// Called inside the existing DM decision transaction after reactions resolve.
// No early replacement at payment: a countered new illusion must retain the old one.
export function activateGuidedSpellMode(outcomes,index,next,{commandId,byUid,atMillis,worldTime}={}){
 const rows=[...outcomes],previous=rows[index];
 if(!isGuidedSpellCast(next)||!previous||previous.id!==next.id)throw Error('Review the guided cast before activation.');
 rows[index]=next;
 if(!next.guided.mode||!(next.guided.status==='active'||next.guided.mode.mode.control?.attack?.initial===true&&next.guided.status==='completed'&&next.guided.decisions.at(-1)?.outcome==='resolved')||previous.guided.status==='active')return rows;
 const capture=next.guided.mode,active=[];
 for(let i=0;i<rows.length;i++){
  const row=rows[i];
  if(i===index||!isGuidedSpellCast(row)||row.sourceActorKey!==next.sourceActorKey||row.spellId!==next.spellId||row.guided.status!=='active')continue;
  const ending=guidedSpellCastEnding(row,{}, {worldTime});
  if(ending)rows[i]=stopGuidedSpellCast(row,{commandId:commandId.slice(0,100)+':expiry:'+i,byUid,atMillis,...ending}).record;
  else active.push(i);
 }
 if(capture.recastEndsExisting){
  for(const i of active)rows[i]=decideGuidedSpellCast(rows[i],{commandId:commandId.slice(0,100)+':replace:'+i,byUid,atMillis,outcome:'end',summary:'Replaced by the newly resolved '+next.spellName+' cast '+next.id+'.',reviewedRules:true}).record;
 }else if(capture.maxActive!==null&&active.length>=capture.maxActive)throw Error('This spell already has '+capture.maxActive+' lasting effects. End an existing effect before activating another; the new cast remains recorded.');
 return rows;
}

export function assertGuidedSpellPayment(event,spell,option,{sourceKind,sourceActorId='',sourceVisibility='',ability='',modifier=null,saveDc=null,attackBonus=null}={}){
 if(event?.kind!=='guided')return;
 if(sourceVisibility==='dm')throw Error('Private casts require private storage; no shared declaration was saved.');
 if(!isGuidedSpellCast(event)||event.guided.source.kind!==sourceKind||sourceActorId&&event.guided.source.id!==sourceActorId)throw Error('The guided casting source changed.');
 const record=event.guided,behavior=getSpellBehavior(spell);
 const expectedMode=behavior.guidedModes?captureSpellGuidedMode(behavior.guidedModes,record.mode?.mode.id):null;
 const expectedTurnBuff=behavior.turnBuff||null;if(Boolean(expectedTurnBuff)!==Boolean(event.turnBuff)||expectedTurnBuff&&canonical(expectedTurnBuff)!==canonical(event.turnBuff.profile))throw Error('The original turn-buff rules changed. Review the willing touch recipients before spending.');
 const expectedNextHit=behavior.nextHitSpell||null;if(Boolean(expectedNextHit)!==Boolean(event.nextHitSpell)||expectedNextHit&&canonical(expectedNextHit)!==canonical(event.nextHitSpell.profile))throw Error('The original pre-cast next-hit rules changed. Review this spell before spending.');
 const expectedHitSpell=behavior.weaponHitSpell||null;if(Boolean(expectedHitSpell)!==Boolean(event.weaponHitSpell)||expectedHitSpell&&canonical(expectedHitSpell)!==canonical(event.weaponHitSpell.profile))throw Error('The original after-hit spell profile changed. Review the actual hit before spending.');
 const expectedMark=behavior.weaponMark?declareWeaponMark(behavior.weaponMark):null;if(Boolean(expectedMark)!==Boolean(event.weaponMark)||expectedMark&&canonical(expectedMark)!==canonical(event.weaponMark))throw Error('The original quarry profile changed. Review the spell before spending.');
 if(Boolean(expectedMode)!==Boolean(record.mode)||expectedMode&&canonical(expectedMode)!==canonical(record.mode))throw Error('The named spell effect changed. Review the declaration before casting.');
 const duration=expectedMode?.mode.duration||getPresetSpellDuration(spell,option?.level??spell.level);
 if(Boolean(behavior.socialInfluence)!==Boolean(record.influence)||record.influence&&canonical(behavior.socialInfluence)!==canonical(record.influence.profile))throw Error('The social influence profile changed. Review its recipient and rules before casting.');
 if(![2,3,4,5].includes(record.schemaVersion))throw Error('This declaration uses older duration rules. Review and confirm it again before spending a resource.');
 const expectedAlternative=record.schemaVersion===3?getSpellGuidedAlternative(behavior.guidedAlternatives,record.alternative.id):null;
 if(!canDeclareGuidedSpell(spell,record.schemaVersion===3?record.alternative.id:'')||record.schemaVersion===3&&canonical(record.alternative)!==canonical(expectedAlternative)||record.spell.id!==spell.id||record.spell.name!==spell.name||record.spell.level!==spell.level||record.spell.family!==behavior.family||record.spell.rules!==spellRules(spell)||record.spell.rulesEdition!==String(spell.mechanicsEdition||spell.rulesEdition||'')||event.spellDuration!==duration.label||record.duration.kind!==duration.kind||record.duration.seconds!==duration.seconds||record.duration.concentration!==duration.concentration)throw Error('The spell definition changed. Review its guided declaration again.');
 if(!option||!['kind','level','sourceId','castingSourceId'].every(key=>record.resourceSelection[key]===(option[key]??(['kind','level'].includes(key)?undefined:''))))throw Error('The guided resource selection changed.');
 const expected={sourceId:option.castingSourceId||'',ability:ability||'',modifier:modifier??null,saveDc:saveDc??null,attackBonus:attackBonus??null};
 if(!Object.entries(expected).every(([key,value])=>record.castingStats[key]===value))throw Error('The class spellcasting statistics changed. Review this declaration before spending a resource.');
}
