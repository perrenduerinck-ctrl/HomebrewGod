import {levelOneMemory} from './level1-playability.mjs';
import {createTemplateGeometry} from '../../battleMap/templateGeometry.js';
import {applySpellOutcome} from '../../spells/spellOutcomePersistence.js';
import {recordSpellFollowUp} from '../../spells/spellFollowUpPersistence.js';
export function levelOneSecondaryMemory(spellId='burning-hands',{slotLevel=1}={}){
 const f=levelOneMemory(spellId,{slotLevel});f.read('tokens','target-token').x=20;f.read('characters','enemy').combat.currentHp=50;f.read('characters','enemy').combat.maxHp=100;const metrics={width:1000,height:1000,tokenPixels:50,pixelsPerSquare:50,feetPerSquare:5},geometry=createTemplateGeometry({shape:spellId==='burning-hands'?'cone':'cube',anchor:{x:100,y:100},pointer:{x:200,y:100},sizeFeet:15,directionalCube:spellId==='thunderwave',pixelsPerSquare:50,feetPerSquare:5});
 const create=extra=>f.create({target:{affectedTokens:[f.target],geometry},areaMetrics:metrics,...extra});
 const pay=request=>f.pay(request||create());
 const choice={outcome:'failed-save',...(spellId==='thunderwave'?{forcedMoveAction:'move',forcedMoveConfirmed:true,forcedMoveDistanceFeet:10,forcedMoveSnapshot:{requestedDistanceFeet:10,from:{x:20,y:10,elevation:0},to:{x:30,y:10,elevation:0},formId:'',linkKey:'characters:enemy',objectRefs:[]}}:{})};
 const apply=extra=>applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'level1-cast',decisions:{'target-token':choice},context:{worldTime:f.read().worldTime},...extra});
 const follow=extra=>recordSpellFollowUp({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'level1-cast',taskId:spellId==='burning-hands'?'flammable-objects':'objects-and-boom',commandId:'secondary-once',outcome:'resolved',summary:'The DM reviewed the original placed area and all environmental prerequisites, applied the actual object/map/session changes and retained a safe shared outcome.',reviewedRules:true,expectedFollowUps:f.read('characters','caster').combat.spellOutcomes[0].followUps,...extra});
 return {...f,metrics,geometry,create,pay,apply,follow,choice};
}
