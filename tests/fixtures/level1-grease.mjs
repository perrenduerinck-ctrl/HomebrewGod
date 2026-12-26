import {levelOneMemory} from './level1-playability.mjs';
import {applySpellOutcome} from '../../spells/spellOutcomePersistence.js';
export function levelOneGreaseMemory({slotLevel=1}={}){
 const f=levelOneMemory('grease',{slotLevel}),metrics={width:1000,height:1000,tokenPixels:50,pixelsPerSquare:50,feetPerSquare:5},geometry={shape:'cube',anchor:{x:300,y:100},sizePixels:100,sizeFeet:10,verticalBounds:{minFeet:0,maxFeet:10}};
 const create=(extra={})=>f.create({target:{geometry,affectedTokens:[f.target]},areaMetrics:metrics,...extra});
 const apply=(extra={})=>applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'level1-cast',context:{worldTime:f.read().worldTime,initiative:f.read().initiativeState,spellTurns:f.read().spellTurns},decisions:{$spell:{terrainReviewed:true,terrainElevation:0},'target-token':{outcome:'failed-save'}},...extra});
 return {...f,metrics,geometry,create,pay:r=>f.pay(r||create()),apply,saved:()=>f.read('characters','caster').combat.spellOutcomes[0]};
}
