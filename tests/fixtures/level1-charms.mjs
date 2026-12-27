import {levelOneMemory} from './level1-playability.mjs';
import {recordSavingThrow} from '../../combat/savingThrowPersistence.js';
import {applySpellOutcome} from '../../spells/spellOutcomePersistence.js';
import {normalizeEffectInstance} from '../../effects/effectModel.js';
import {commandCharm} from '../../spells/spellCharmPersistence.js';
const metrics={width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5};
export function levelOneCharmMemory(id='charm-person',{slotLevel=1,fighting=true}={}){
 const f=levelOneMemory(id,{slotLevel}),victim=f.read('characters','enemy');victim.creatureType=id==='animal-friendship'?'beast':'humanoid';if(id==='animal-friendship')victim.abilities={scores:{int:2,wis:10}};
 const fact=value=>({value,reason:'The DM verified the actual original casting situation.'});
 const choice=()=>({charmReviewed:true,charmReviewNote:'DM checked the original caster/recipient sight, hearing, creature limits and actual companions/fighting situation.',charmFacts:{casterSight:fact(true),...(id==='animal-friendship'?{targetSight:fact(true),hearing:fact(true)}:{fighting:fact(fighting)})}});
 const create=extra=>f.create({target:{affectedTokens:[f.target],linkedPrimaryTargetId:f.target.id},areaMetrics:metrics,...extra});
 const roll=extra=>recordSavingThrow({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'level1-cast',targetId:f.target.id,options:{...choice(),acknowledgeLinkedTargets:true,bonus:0},random:()=>0,...extra});
 const decisions=(extra={})=>({$spell:{acknowledgeLinkedTargets:true},[f.target.id]:{...choice(),...extra}});
 const apply=extra=>applySpellOutcome({...f.deps,sourceKind:'characters',sourceActorId:'caster',requestId:'level1-cast',decisions:decisions(),...extra});
 const effects=()=>[...f.store].filter(([path])=>path.startsWith('rooms/PROJECTILES/effects/')).map(([path,value])=>normalizeEffectInstance({...value,id:path.split('/').at(-1)}));
 const command=(extra={})=>commandCharm({...f.deps,sourceKind:'characters',sourceActorId:'caster',eventId:f.read().spellCharmEvents?.[0]?.id,commandId:'charm-check',operation:'check',check:{description:'Persuade this actual recipient to provide safe directions; the DM decides its actual response.',bonus:3,dc:15},...extra});
 return {...f,create,pay:request=>f.pay(request||create()),choice,roll,decisions,apply,effects,command};
}
