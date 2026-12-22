import {cloneFirestoreData as clone} from '../shared/firestoreData.js';
import {createControlledSpellAttack,controlledSpellAttackSignature} from './controlledSpellAttacks.js';
import {queueSpellOutcome,isSpellOutcomeRequest} from './spellOutcomes.js';
import {prepareConditionActionGuard} from '../combat/conditionActionGuard.js';
const linked=token=>token.linkedCharacterId?'characters:'+token.linkedCharacterId:token.linkedMonsterId||token.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';
// Read phase only: callers write the launch, spent flame, action cost and
// protected receipt together. The ordinary attack engine later settles HP.
export async function prepareControlledSpellAttack(tx,{d,room,actor,request,commandId,capture,initial=false,random=Math.random,sourceToken=null}){
 const tokenId=d.targetTokenId||request.targets[0]?.tokenId;
 if(typeof tokenId!=='string'||!tokenId||tokenId.includes('/')||tokenId.length>180)throw Error('Choose the actual mapped public creature for this hurl.');
 if(!sourceToken){const snap=await tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',request.sourceTokenId));if(!snap.exists())throw Error('The original casting token no longer exists.');sourceToken={...snap.data(),id:request.sourceTokenId};}
 if(!Number.isFinite(request.castingContext?.worldTime)||!Number.isFinite(room.worldTime)||room.worldTime<request.castingContext.worldTime)throw Error('Review the original cast time and current campaign clock before hurling.');
 if(actor.combat?.activeSpellForm||actor.spellcasting?.activeSpellForm)throw Error('Use recorded DM resolution for the caster’s transformed body.');
 if(sourceToken.visibility==='dm'||sourceToken.spellForm||linked(sourceToken)!==request.sourceActorKey||String(sourceToken.sceneId||'')!==request.sceneId||String(sourceToken.floorId||'')!==request.floorId||request.mapId&&String(room.currentMap?.id||room.currentMapId||'')!==request.mapId)throw Error('The hurl caster or map changed; use recorded DM resolution.');
 const targetSnap=await tx.get(d.doc(d.db,'rooms',d.roomCode,'tokens',tokenId));if(!targetSnap.exists())throw Error('The selected hurl target no longer exists.');const target={...targetSnap.data(),id:tokenId};
 if(target.visibility==='dm'||target.spellForm||target.type==='object'||target.sourceType==='object'||target.linkedObjectId||String(target.sceneId||'')!==request.sceneId||String(target.floorId||'')!==request.floorId)throw Error('Choose a public creature on the original spell map and floor.');
 const prior=request.targets.find(row=>row.tokenId===tokenId);if(prior&&linked(target)!==(prior.characterId?'characters:'+prior.characterId:prior.monsterId?'monsters:'+prior.monsterId:''))throw Error('The originally declared hurl target changed creature.');
 const key=linked(target);if(key){const split=key.indexOf(':'),snap=await tx.get(d.doc(d.db,'rooms',d.roomCode,key.slice(0,split),key.slice(split+1)));if(!snap.exists()||snap.data().visibility==='dm')throw Error('The target’s statistics need current public or private DM resolution.');}
 const attack=createControlledSpellAttack({cast:request,commandId,sourceToken,target,worldTime:room.worldTime,reviewedDistanceFeet:d.reviewedDistanceFeet,reviewedCharacterLevel:d.reviewedCharacterLevel??null,summary:d.summary.slice(0,500),initial,random});
 if(!isSpellOutcomeRequest(attack))throw Error('The saved hurl attack is invalid.');
 const before=clone(actor);queueSpellOutcome(actor,attack,d.sourceKind);
 await prepareConditionActionGuard(tx,{db:d.db,doc:d.doc,roomCode:d.roomCode,token:sourceToken,before,after:actor,actorKind:d.sourceKind,context:{worldTime:room.worldTime,initiative:room.initiativeState||{},spellTurns:room.spellTurns}});
 return {attack,receiptFields:{attackRequestId:attack.id,attackSignature:controlledSpellAttackSignature(attack)}};
}
