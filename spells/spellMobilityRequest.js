import {baseSpellDurationSeconds} from './spellDuration.js';
import {validMobilityProfile,validMobilityCapture,validMobilityDefinition} from './spellMobilityProfile.js';
import {validSpellTargetLimitCapture} from './spellTargetLimits.js';
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const exact=(value,keys)=>plain(value)&&Object.keys(value).length===keys.length&&Object.keys(value).every(key=>keys.includes(key));
const canonical=value=>JSON.stringify(value,(_key,row)=>plain(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const clock=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1000000000000;

export function validMobilityPreset(spell,params,presets){
 // Bonus Dash is a declared shared foundation; do not advertise it as an
 // executable recipe until its casting and subsequent-turn actions are wired.
 return plain(params)&&params.mobility?.kind==='jump-distance'&&validMobilityDefinition(spell,params.mobility)&&presets.length===1&&presets[0]==='mobility-buff'&&params.maxTargets===1&&exact(params.targetLimit,['version'])&&params.targetLimit.version===1&&Object.keys(params).every(key=>['mobility','maxTargets','targetLimit','manualRules'].includes(key));
}

export function validMobilityRequest(request={}){
 if(request.mobility===undefined)return true;
 if(!validMobilityCapture(request.mobility)||request.mobility.profile.kind!=='jump-distance'||request.schemaVersion!==4||!Array.isArray(request.capabilities)||!request.capabilities.includes('mobility-v1')||!actorKey(request.sourceActorKey)||request.sourceCollection!=='tokens'||baseSpellDurationSeconds({duration:request.spellDuration})!==request.mobility.profile.durationSeconds||request.concentration!==false||request.attack!==null||request.save!==null||!Number.isInteger(request.slotLevel)||request.slotLevel<1||request.slotLevel>9||!validSpellTargetLimitCapture(request)||request.targetLimit?.maximum!==1||request.maxTargets!==1||request.targets?.length!==1||!clock(request.castingContext?.worldTime))return false;
 if(['units','damage','healing','modifiers','riders','conditions','removesConditions'].some(key=>request[key]!==undefined&&(!Array.isArray(request[key])||request[key].length))||request.temporaryHp!==0)return false;
 return ['defense','charm','weaponBuff','weaponHitBonuses','temporaryHpRetaliation','weaponBuffHit','hitPointPool','targetFacts','terrain','entity','followUps','forcedMovement','repeatAttack','saveEnding','periodicHealing','healingPool','delayedDamage','maximumHpDamage','linkedTargets','optionalBonus','temporaryHpPool','selfOnlyVersion','weaponDamage','weaponCantrip','recovery','damagePool','damageChoices','targetTypeEffects','movementDamage','casterExclusionVersion','turnTimingVersion'].every(key=>request[key]===undefined)&&(request.rules?.allowedCreatureTypes||[]).length===0&&(request.rules?.healingExcludedCreatureTypes||[]).length===0&&!request.rules?.abilityScoreLimit&&!request.rules?.excludedCreatureTypes&&!request.rules?.wardTag;
}

export function assertMobilityPayment(request,spellId,profile,{slotLevel,visibility}={}){
 if(!request||request.kind==='guided'||profile===undefined&&request.mobility===undefined)return;
 if(visibility==='dm'||!validMobilityProfile(profile)||!validMobilityRequest(request)||request.spellId!==spellId||request.slotLevel!==slotLevel||canonical(request.mobility?.profile)!==canonical(profile))throw Error('The original movement spell, selected target or resource changed. Preview this cast again before spending.');
}

export function reviewMobilityTarget(request,{sourceActor={},sourceToken={},targetActor={},targetToken={},choice={},worldTime,byUid}={}){
 if(!validMobilityRequest(request)||!request.mobility)throw Error('Review the original movement-spell request.');
 const sourceKey=sourceToken.linkedCharacterId?'characters:'+sourceToken.linkedCharacterId:sourceToken.linkedMonsterId||sourceToken.linkedMonster?.id?'monsters:'+(sourceToken.linkedMonsterId||sourceToken.linkedMonster.id):'';
 const targetKey=targetToken.linkedCharacterId?'characters:'+targetToken.linkedCharacterId:targetToken.linkedMonsterId||targetToken.linkedMonster?.id?'monsters:'+(targetToken.linkedMonsterId||targetToken.linkedMonster.id):'',capture=request.targets[0],expected=capture.characterId?'characters:'+capture.characterId:capture.monsterId?'monsters:'+capture.monsterId:'';
 if(sourceKey!==request.sourceActorKey||sourceToken.id!==request.sourceTokenId||!actorKey(targetKey)||targetKey!==expected||targetToken.id!==capture.tokenId||sourceActor.visibility==='dm'||sourceToken.visibility==='dm'||targetActor.visibility==='dm'||targetToken.visibility==='dm'||sourceToken.spellForm||targetToken.spellForm||sourceActor.combat?.activeSpellForm||sourceActor.spellcasting?.activeSpellForm||targetActor.combat?.activeSpellForm||targetActor.spellcasting?.activeSpellForm)throw Error('Use the actual original public creatures for this movement spell.');
 if(!clock(worldTime)||worldTime<request.castingContext.worldTime)throw Error('Refresh campaign time before applying the movement spell.');
 if(worldTime>=request.castingContext.worldTime+request.mobility.profile.durationSeconds)return {version:1,eligible:false,reason:'The original movement spell expired before its result was applied.',targetActorKey:targetKey,targetTokenId:targetToken.id,atWorldTime:worldTime,byUid};
 if(choice.mobilityTouch!==true)throw Error('Confirm that the actual recipient is within touch range.');
 if(choice.mobilityNote!==undefined&&(typeof choice.mobilityNote!=='string'||choice.mobilityNote.length>500))throw Error('Keep the movement-spell contact note within 500 characters.');
 return {version:1,eligible:true,reason:choice.mobilityNote?.trim()||'The DM confirmed contact with the actual selected recipient.',targetActorKey:targetKey,targetTokenId:targetToken.id,atWorldTime:worldTime,byUid,touchConfirmed:true};
}
