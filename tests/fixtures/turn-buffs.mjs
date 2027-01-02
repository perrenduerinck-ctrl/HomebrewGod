import {turnBuffEventIdentity} from '../../spells/spellTurnBuffTurns.js';
import {temporaryHpPoolFacts} from '../../spells/spellTemporaryHp.js';
import {captureTurnBuffTiming} from '../../spells/spellTurnBuffTurns.js';
import {chargedProjectileMemory} from './charged-projectiles.mjs';
import {LEVEL_ONE_TURN_BUFF_PROFILES} from '../../data/levelOneTurnBuffProfiles.js';
import {captureTurnBuff} from '../../spells/spellTurnBuffProfile.js';
import {normalizeEffectInstance,serializeEffectInstance} from '../../effects/effectModel.js';
import {CORE_CONDITION_DEFINITIONS} from '../../effects/effectRegistry.js';
export function turnBuffMemory({monster=false}={}){
 const f=chargedProjectileMemory(),target=f.read('tokens','target-token');if(monster){delete target.linkedCharacterId;target.linkedMonsterId='orc';}
 const key=monster?'monsters:orc':'characters:enemy',cap=captureTurnBuff({profile:LEVEL_ONE_TURN_BUFF_PROFILES.heroism,spellId:'heroism',castId:'heroism-original',sourceActorKey:'characters:ally',sourceTokenId:'ally-token',targetActorKey:key,targetTokenId:target.id,slotLevel:1,castingModifier:3,startedAtWorldTime:100,concentrationStartedAtMillis:777,willingAtCasting:true,touchingAtCasting:true}),bravery=normalizeEffectInstance({id:'bravery',definitionId:'spell-buff',type:'buff',name:'Heroism',roomCode:'PROJECTILES',sourceId:'ally-token',targetTokenId:target.id,createdByUid:'dm',createdAtMillis:1,duration:{mode:'world-time',expiresAtWorldTime:160},spell:{id:'heroism',castId:cap.castId,sourceActorKey:cap.sourceActorKey,targetActorKey:key,concentrationActorKey:cap.sourceActorKey,concentrationStartedAtMillis:777,turnBuff:cap}}),fear=normalizeEffectInstance({id:'original-fear',definitionId:'frightened',type:'condition',name:'Original fear',roomCode:'PROJECTILES',sourceId:'caster-token',targetTokenId:target.id,createdAtMillis:1,modifiers:CORE_CONDITION_DEFINITIONS.find(r=>r.id==='frightened').modifiers,duration:{mode:'world-time',expiresAtWorldTime:300},spell:{id:'cause-fear',castId:'original-fear-cast',sourceActorKey:'characters:caster',targetActorKey:key,concentrationActorKey:'characters:caster',concentrationStartedAtMillis:333}}),actor=monster?{ownerUid:'dm',revision:1,spellcasting:{conditions:['frightened'],effectConditions:{bravery:'spell-buff','original-fear':'frightened'}}}:f.read('characters','enemy');if(!monster){actor.combat.conditions=['frightened'];actor.combat.effectConditions={bravery:'spell-buff','original-fear':'frightened'};}else f.store.set('rooms/PROJECTILES/monsters/orc',actor);
 target.effectConditions={bravery:'spell-buff','original-fear':'frightened'};target.conditions=['frightened'];f.read('characters','ally').combat.concentration={spellId:'heroism',startedAtMillis:777};f.read('characters','caster').combat.concentration={spellId:'cause-fear',startedAtMillis:333};for(const effect of [bravery,fear])f.store.set('rooms/PROJECTILES/effects/'+effect.id,serializeEffectInstance(effect));return{...f,target,key,actor,bravery,fear,effects:[bravery,fear]};
}


export function scheduledTurnBuffMemory(options={}){
 const f=turnBuffMemory(options),r=f.read();r.initiativeState={combatActive:true,currentCombatantId:'ally-token'};r.spellTurns={schemaVersion:1,combatSerial:1,revision:1,participants:{'ally-token':{},'target-token':{}},physicalTurns:{version:1,generation:1,tokens:{'token:ally-token':{starts:1,ends:0},'token:target-token':{starts:0,ends:0}}}};
 const e=normalizeEffectInstance({...f.bravery,spell:{...f.bravery.spell,turnBuffTurn:captureTurnBuffTiming(r,'target-token')}});f.store.set('rooms/PROJECTILES/effects/bravery',serializeEffectInstance(e));
 const effect=()=>normalizeEffectInstance({...f.read('effects','bravery'),id:'bravery'}),state=()=>options.monster?f.read('tokens','target-token'):f.read('characters','enemy').combat;
 const input=(extra={})=>({...f.deps,effectId:'bravery',commandId:'grant-one',expectedEvent:turnBuffEventIdentity(effect(),r),expectedPool:temporaryHpPoolFacts(state(),{worldTime:r.worldTime}).facts,reviewedRules:true,choice:'replace',...extra});
 return{...f,effect,state,input,start(){r.initiativeState.currentCombatantId='target-token';r.spellTurns.physicalTurns.tokens['token:target-token'].starts++;}};
}
