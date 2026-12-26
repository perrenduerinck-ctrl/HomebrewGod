import {levelOneMemory} from './level1-playability.mjs';
import {reviewReactionSpellMovement} from '../../spells/spellReactionMovement.js';
import {applySpellOutcome} from '../../spells/spellOutcomePersistence.js';
import {cloneFirestoreData} from '../../shared/firestoreData.js';
export function levelOneReactionMovementMemory({slotLevel=1,hp=50}={}){
 const f=levelOneMemory('dissonant-whispers',{slotLevel});f.caster.sizeCategory='medium';Object.assign(f.target,{sizeCategory:'medium',movementSpeed:30,currentHp:hp,maxHp:100});Object.assign(f.read('characters','enemy').combat,{currentHp:hp,maxHp:100});
 const metrics={width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5,tokenPixels:50};
 const create=extra=>f.create({areaMetrics:metrics,...extra});
 const review=request=>reviewReactionSpellMovement({profile:request.forcedMovement.profile,origin:request.forcedMovement.origin,target:cloneFirestoreData(f.target),actor:cloneFirestoreData(f.read('characters','enemy')),scale:request.forcedMovement.scale,objects:[],context:{mapId:'map',sceneId:'scene',floorId:'floor'}});
 const choice=(request=create())=>{const checked=review(request);return {outcome:'failed-save',forcedMoveAction:'move',forcedMoveConfirmed:true,forcedMoveSnapshot:{reactionReview:checked,from:checked.plan.from,to:checked.plan.to,formId:'',linkKey:'characters:enemy',objectRefs:[]}};};
 const apply=extra=>applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'level1-cast',context:{worldTime:f.read().worldTime,initiative:f.read().initiativeState,spellTurns:f.read().spellTurns},decisions:{'target-token':choice()},...extra});
 return {...f,metrics,create,review,choice,apply,pay:request=>f.pay(request||create()),saved:()=>f.read('characters','caster').combat.spellOutcomes[0]};
}
