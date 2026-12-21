import {runActorTransaction} from '../../combat/actorTransaction.js';
import {readFile} from 'node:fs/promises';
import * as movement from '../../combat/movementSystem.js';
import {normalizeInitiativeState} from '../../combat/initiativeSystem.js';
import {readCombatEffects} from '../../effects/combatEffects.js';
import {calculateEffectModifiers} from '../../effects/effectModifiers.js';
import {getMovementCostRules} from '../../combat/movementCostRules.js';
import {getTerrainMovementRules,readSpellTerrainContext} from '../../spells/spellTerrain.js';
import {prepareConditionMovementGuard} from '../../combat/conditionMovementGuard.js';
import {prepareSpellMovementJournal} from '../../combat/spellMovementJournal.js';
import {weaponCantripMemory} from './weapon-cantrips.mjs';
import {recordAttackRoll} from '../../combat/attackRollPersistence.js';
import {applySpellOutcome} from '../../spells/spellOutcomePersistence.js';
const app=await readFile(new URL('../../app.js',import.meta.url),'utf8'),source=app.slice(app.indexOf('async function commitMovementCommand('),app.indexOf('\nfunction canOperateCombatToken('));
export const measurement={viewportWidth:1000,viewportHeight:500,pixelsPerSquare:50,feetPerSquare:5};
export function createMovementCommit(deps,{roomCode='PROJECTILES',userUid='dm',getTokens=()=>[]}={}){
 const values={...movement,...deps,runActorTransaction,window:{},currentRoomCode:roomCode,currentUser:{uid:userUid},currentRoomData:{},spellOutcomePanelSystem:null,tokenSystem:{getRoomTokens:getTokens},normalizeInitiativeState,readCombatEffects,calculateEffectModifiers,getMovementCostRules,getTerrainMovementRules,readSpellTerrainContext,prepareConditionMovementGuard,prepareSpellMovementJournal};
 return Function(...Object.keys(values),source+'\nreturn commitMovementCommand;')(...Object.values(values));
}
export const boomEvent=m=>m.read().spellWeaponCantripBooms[0];
export async function initialBoomMemory({legacy=false,prone=false}={}){
 const m=weaponCantripMemory();let room=m.read();room.initiativeState={combatActive:true,currentCombatantId:'caster-token',turnCounter:1,roundNumber:1,initiativeOrder:[{tokenId:'caster-token'},{tokenId:'target-token'}]};room.spellTurns={schemaVersion:1,combatSerial:1,revision:1,activeKey:'characters:caster',participants:{'caster-token':'characters:caster','target-token':'characters:enemy'},tokens:{'characters:caster':{starts:1,ends:0},'characters:enemy':{starts:0,ends:0}}};
 const request=m.create();if(legacy){request.weaponCantrip.version=3;delete request.weaponCantrip.movementStamp;request.capabilities=['weapon-cantrip-v3'];}
 await m.pay(request);await recordAttackRoll(m.rollDeps);await applySpellOutcome(m.applyDeps);room=m.read();
 room.initiativeState.currentCombatantId='target-token';room.initiativeState.turnCounter=2;room.spellTurns.revision=2;room.spellTurns.activeKey='characters:enemy';room.spellTurns.tokens['characters:enemy'].starts=1;
 const token=m.read('tokens','target-token');token.ownerUid='target-owner';m.read('characters','enemy').ownerUid='target-owner';if(prone){token.conditions=['prone'];m.read('characters','enemy').combat.conditions=['prone'];}
 Object.assign(room,movement.toRoomMovementFields(movement.synchronizeMovementState({},room.initiativeState,{activeToken:{...token,movementSpeed:30},baseSpeed:30})));
 const runTransaction=async(db,fn)=>m.deps.runTransaction(db,tx=>fn({...tx,get:async ref=>({...await tx.get(ref),id:ref.split('/').at(-1)})}));
 const commit=createMovementCommit({...m.deps,runTransaction},{userUid:'target-owner',getTokens:()=>[...m.store].filter(([key])=>key.includes('/tokens/')).map(([,value])=>value)});
 let sequence=0;const move=async(x,{force=false,costMultiplier=prone?2:1,dm=false}={})=>{const token=m.read('tokens','target-token'),command={type:'confirm-movement',movementCommandId:'move-'+(++sequence),tokenId:token.id,turnKey:m.read().movementState.movementTurnKey,sceneId:token.sceneId,floorId:token.floorId,startPosition:{x:token.x,y:token.y,elevation:token.elevation||0},endPosition:{x,y:token.y,elevation:token.elevation||0},measurement,costMultiplier,force};return (dm?createMovementCommit({...m.deps,runTransaction},{getTokens:()=>[token]}):commit)(command,{});};
 return {...m,move};
}
