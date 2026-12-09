import {captureRepeatAttackCaster,validRepeatAttackCaster} from './spellRepeatAttackSource.js';
import {readRepeatAttackRules,validRepeatAttackRules} from './spellRepeatAttackRules.js';
import {validRepeatAttackState,repeatAttackIdentity,repeatAttackTargetDistance} from './spellRepeatAttacks.js';
import {rollSpellDice,validSavedSpellDiceRoll} from './spellDice.js';

const copy=structuredClone;
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const only=(value,keys)=>plain(value)&&Object.keys(value).every(key=>keys.includes(key));
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const same=(a,b)=>canonical(a)===canonical(b);
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const criticalFormula=formula=>(String(formula).replace(/\s/g,'').match(/[+-]?\d+d\d+/gi)||[]).join('')||'0';
const targetSnapshot=token=>({id:token.id,characterId:token.linkedCharacterId||'',monsterId:token.linkedMonsterId||token.linkedMonster?.id||'',formId:token.spellForm?.id||'',x:token.x,y:token.y,elevation:token.elevation,sceneId:String(token.sceneId||''),floorId:String(token.floorId||''),sizeCategory:String(token.sizeCategory||token.creatureSize||'medium').toLowerCase()});
const definition=state=>{const {point,revision,commands,status,...saved}=state;return copy(saved);};
const stateFrom=use=>({...use.definition,point:use.origin,revision:use.revision,commands:[use.command],status:'active'});
function declaration(command){try{return JSON.parse(command.signature);}catch{return null;}}
function captureContext(context){
 const initiative=context.initiative||{};
 return {worldTime:context.worldTime,initiative:{combatActive:initiative.combatActive===true,currentCombatantId:String(initiative.currentCombatantId||''),turnCounter:Number(initiative.turnCounter)||0,initiativeOrder:(Array.isArray(initiative.initiativeOrder)?initiative.initiativeOrder:[]).map(row=>({tokenId:String(row?.tokenId||row?.id||row||'')}))}};
}

// A declaration signature is computed before fresh reads. A committed command
// can then return its old request without rerolling or charging again, even if
// the target moved while the response was lost. Persistence must compare this
// intent before interpreting any new facts; it must not replay changed inputs.
export function repeatAttackUseIntent({effectId,commandId,expectedRevision,destination,targetTokenId='',moveSight='unknown',reviewedElevation=false,reviewNote=''}={}){
 if(!id(effectId)||!id(commandId)||commandId.length>173||!Number.isSafeInteger(expectedRevision)||expectedRevision<0||!only(destination,['x','y','elevation'])||![destination.x,destination.y].every(n=>Number.isFinite(n)&&n>=0&&n<=100)||!Number.isFinite(destination.elevation)||Math.abs(destination.elevation)>10000||targetTokenId!==''&&!id(targetTokenId)||!['visible','blocked','unknown'].includes(moveSight)||typeof reviewedElevation!=='boolean'||typeof reviewNote!=='string'||reviewNote.length>500)throw Error('Review this active spell declaration before requesting an action.');
 return canonical({effectId,commandId,expectedRevision,destination,targetTokenId,moveSight,reviewedElevation,reviewNote:reviewNote.trim()});
}

// This creates only an ordinary saved attack. The caller must atomically commit
// its matching command and action cost. It never casts again or spends a slot.
// The compact original definition excludes the growing command history.
export function createRepeatAttackUseRequest({state,commandId,target,sourceToken,castingContext={},createdAtMillis=Date.now(),random=Math.random}={}){
 if(!validRepeatAttackState(state)||state.status!=='active'||!id(commandId)||!target||target.visibility==='dm'||target.type==='object'||target.sourceType==='object'||target.linkedObjectId||!Number.isFinite(createdAtMillis)||createdAtMillis<=0)throw Error('Review the active spell and public attack target.');
 const command=state.commands.find(row=>row.id===commandId);
 if(!command?.requestId||command.atWorldTime!==castingContext.worldTime)throw Error('Save the matching spell action before creating its attack.');
 const component=rollSpellDice(state.damage.formula,random),criticalRoll=rollSpellDice(criticalFormula(state.damage.formula),random);
 const request={schemaVersion:4,capabilities:['repeat-attack-use-v1'],id:command.requestId,status:'pending',spellId:state.spellId,spellName:state.spellName,slotLevel:state.slotLevel,sourceTokenId:state.sourceTokenId,sourceActorKey:state.sourceActorKey,sourceCollection:'tokens',mapId:state.mapId,sceneId:state.sceneId,floorId:state.floorId,createdAtMillis,maxTargets:1,attackCategory:'spell',attack:{type:'melee',bonus:state.stats.attackBonus},targets:[{tokenId:target.id,name:String(target.name||'Target').slice(0,300),collection:'tokens',characterId:target.linkedCharacterId||'',monsterId:target.linkedMonsterId||target.linkedMonster?.id||'',sceneId:String(target.sceneId||''),floorId:String(target.floorId||'')}],damage:[{...component,damageType:state.damage.damageType,criticalBonus:criticalRoll.total,criticalRoll}],healing:[],temporaryHp:0,units:[],rules:{},modifiers:[],conditions:[],removesConditions:[],chooseRemoval:false,save:null,concentration:false,spellDuration:'Instantaneous',castingContext:captureContext(castingContext),notes:'Attack from an existing active spell; no new spell slot or casting.',repeatAction:{version:1,kind:'repeat-spell-attack',definition:definition(state),origin:copy(state.point),revision:state.revision,command:copy(command),target:targetSnapshot(target),caster:captureRepeatAttackCaster(sourceToken),rules:readRepeatAttackRules({spellRepeatAttackRules:castingContext.repeatAttackRules})}};
 if(!validRepeatAttackUseRequest(request))throw Error('The saved action, weapon origin or creature changed before its attack was recorded.');
 return request;
}

export function validRepeatAttackUseRequest(request={}){
 const use=request.repeatAction;if(use===undefined)return true;
 try{
  if(!only(use,['version','kind','definition','origin','revision','command','target','caster','rules'])||use.version!==1||use.kind!=='repeat-spell-attack'||!plain(use.definition)||['point','revision','commands','status'].some(key=>Object.hasOwn(use.definition,key)))return false;
  const state=stateFrom(use),command=use.command,declared=declaration(command),snapshot=use.target,target=request.targets?.[0],damage=request.damage?.[0];
  if(!validRepeatAttackCaster(use.caster)||use.caster.tokenId!==state.sourceTokenId||use.caster.actorKey!==state.sourceActorKey||!validRepeatAttackRules(use.rules)||!validRepeatAttackState(state)||state.revision<1||!only(declared,['destination','target','requestId','moveSight','reviewedElevation','reviewNote'])||!same(declared.destination,use.origin)||!same(declared.target,snapshot)||declared.requestId!==request.id||command.requestId!==request.id||command.atWorldTime!==request.castingContext?.worldTime||command.atWorldTime<state.startedAtWorldTime||command.atWorldTime>=state.expiresAtWorldTime||!['visible','blocked','unknown'].includes(declared.moveSight)||typeof declared.reviewedElevation!=='boolean'||typeof declared.reviewNote!=='string'||declared.reviewNote.length>500)return false;
  if(!only(snapshot,['id','characterId','monsterId','formId','x','y','elevation','sceneId','floorId','sizeCategory'])||!id(snapshot.id)||['characterId','monsterId','formId'].some(key=>typeof snapshot[key]!=='string'||snapshot[key]!==''&&!id(snapshot[key]))||snapshot.characterId&&snapshot.monsterId)return false;
  const distance=repeatAttackTargetDistance(state,{...snapshot,visibility:'shared'});if(distance.horizontalFeet>state.profile.reachFeet+1e-6||distance.differentElevation&&(!declared.reviewedElevation||!declared.reviewNote.trim()))return false;
  if(!target||!Array.isArray(request.targets)||request.targets.length!==1||target.tokenId!==snapshot.id||target.characterId!==snapshot.characterId||target.monsterId!==snapshot.monsterId||target.sceneId!==snapshot.sceneId||target.floorId!==snapshot.floorId||target.collection!=='tokens')return false;
  if(request.kind!==undefined||request.schemaVersion!==4||!same(request.capabilities,['repeat-attack-use-v1'])||!id(request.id)||request.sourceCollection!=='tokens'||request.sourceActorKey!==state.sourceActorKey||request.sourceTokenId!==state.sourceTokenId||request.spellId!==state.spellId||request.spellName!==state.spellName||request.slotLevel!==state.slotLevel||request.mapId!==state.mapId||request.sceneId!==state.sceneId||request.floorId!==state.floorId||!same(request.attack,{type:'melee',bonus:state.stats.attackBonus})||request.attackCategory!=='spell'||request.concentration!==false||request.spellDuration!=='Instantaneous'||request.save!==null||request.temporaryHp!==0||request.maxTargets!==1||request.chooseRemoval!==false||!same(request.rules,{}))return false;
  if(['healing','units','conditions','modifiers','removesConditions'].some(key=>!Array.isArray(request[key])||request[key].length)||['repeatAttack','rollOnly','areaTrigger','areaPlacement','areaInitialDamage','areaBehavior','entity','terrain','periodicHealing','followUps','linkedTargets','forcedMovement','movementDamage','targetTypeEffects','damageChoices','conditionalDamage','healingPool','temporaryHpPool','damagePool','riders','stabilization'].some(key=>request[key]!==undefined))return false;
  if(!Array.isArray(request.damage)||request.damage.length!==1||!only(damage,['formula','total','rolls','damageType','criticalBonus','criticalRoll'])||damage.formula!==state.damage.formula||damage.damageType!==state.damage.damageType||!validSavedSpellDiceRoll(damage)||!only(damage.criticalRoll,['formula','total','rolls'])||damage.criticalRoll.formula!==criticalFormula(state.damage.formula)||!validSavedSpellDiceRoll(damage.criticalRoll)||damage.criticalBonus!==damage.criticalRoll.total)return false;
  return true;
 }catch{return false;}
}

// This check belongs in the action transaction before queueing, after fresh
// authority/conditions/economy reads. Later movement cannot change the origin
// of an attack which was already launched by this committed command.
export function assertRepeatAttackUseCommand(request,state){
 if(!validRepeatAttackUseRequest(request)||!request.repeatAction||!validRepeatAttackState(state)||repeatAttackIdentity(state)!==repeatAttackIdentity(stateFrom(request.repeatAction))||state.revision<request.repeatAction.revision||!same(state.commands.find(row=>row.id===request.repeatAction.command.id),request.repeatAction.command))throw Error('This attack does not match its recorded active spell action.');
 return true;
}
