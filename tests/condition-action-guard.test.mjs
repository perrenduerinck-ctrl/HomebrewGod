import {prepareWeaponCantripCastingGuard} from '../spells/weaponCantrips.js';
import {prepareSpellRiderTurnCastingGuard} from '../combat/spellRiderTurnCasting.js';
import {cloneFirestoreData} from '../shared/firestoreData.js';
import {initializeApp,deleteApp} from 'firebase/app';
import {getFirestore,doc,Timestamp} from 'firebase/firestore';
import {grantSpellMaximumHp} from '../spells/spellMaximumHp.js';
import {settleSpellcastingMaximumHp} from '../spells/spellCastingMaximumHp.js';
import {prepareSpellRecoveryCastingGuard} from '../spells/spellRecoveryCapture.js';
import {prepareDelayedDamageCastingGuard} from '../spells/spellDelayedDamageCapture.js';
import {mutateActorDocument} from '../combat/actorDocumentMutation.js';
import {prepareMaximumHpDamageCastingGuard} from '../spells/spellMaximumHpDamageCapture.js';
import {prepareRepeatAttackCastingGuard} from '../spells/spellRepeatAttackCapture.js';
import {refreshTargetFollowUpAnchor} from '../spells/spellFollowUps.js';
import {preparePeriodicHealingCastingGuard} from '../spells/periodicHealingCapture.js';
import {prepareSpellTerrainCastingGuard} from '../spells/spellTerrain.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {prepareConditionActionGuard,harmfulOutcomeTargetIds} from '../combat/conditionActionGuard.js';
import {readCombatEffects} from '../effects/combatEffects.js';
import {normalizeInitiativeState} from '../combat/initiativeSystem.js';
import {applyActionEconomyCommand,synchronizeActionEconomy,synchronizeReactionEconomy,toCombatTurnDocument,hydrateActorSpellTurnState,toActorSpellTurnState} from '../combat/actionEconomy.js';
import {captureSpellTurnAnchor} from '../combat/spellTurnClock.js';
import {getCombatActionBlockReason} from '../effects/combatRules.js';
import {getSpellcasterBlockReason} from '../spells/spellCastingRules.js';
import {canControlToken} from '../combat/movementSystem.js';
import {prepareLinkedTargetCastingGuard} from '../spells/spellLinkedTargets.js';

const copy=cloneFirestoreData;
const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
const functionSource=app.slice(app.indexOf('async function commitCombatActionBarMutation('),app.indexOf('\nasync function requestCombatTurnAdvance('));
const token={id:'caster',linkedCharacterId:'source',ownerUid:'player'};
const target={id:'target',linkedCharacterId:'charmer'};
const request=()=>({id:'new-attack',status:'pending',sourceTokenId:'caster',sourceCollection:'tokens',targets:[{tokenId:'target',collection:'tokens',characterId:'charmer',sceneId:'',floorId:''}],attack:{type:'melee',bonus:5},damage:[],conditions:[],units:[],concentration:false});

function fixture({unknown=false,expired=false,retry=null,kind='characters',mirrorFailure=false}={}){
 const sourceToken=kind==='monsters'?{id:'caster',linkedMonsterId:'source'}:copy(token),stateKey=kind==='monsters'?'spellcasting':'combat';
 const store=new Map([
  ['rooms/ROOM',{dmUid:'dm',worldTime:100,initiativeState:{combatActive:true,currentCombatantId:'caster',turnCounter:1,roundNumber:1,initiativeOrder:[{tokenId:'caster'}]}}],
  ['rooms/ROOM/tokens/caster',sourceToken],['rooms/ROOM/tokens/target',copy(target)],
  ['rooms/ROOM/'+kind+'/source',{id:'source',ownerUid:'player',revision:1,[stateKey]:{effectConditions:{charm:'charmed'},slotsRemaining:2}}],
  ['rooms/ROOM/characters/charmer',{id:'charmer',revision:1}]
 ]);
 if(!unknown)store.set('rooms/ROOM/effects/charm',{id:'charm',roomCode:'ROOM',name:'Charmed',definitionId:'charmed',type:'condition',targetTokenId:'caster',sourceId:'origin',timing:{conditionBinding:{version:1,sourceTokenId:'origin',sourceActorKey:'characters:charmer',sourceVerified:true,targetTokenId:'caster',targetActorKey:kind+':source'}},duration:expired?{mode:'world-time',value:1,unit:'seconds',expiresAtWorldTime:50}:{mode:'until-removed'}});
 let writes=0,mutations=0;
 const run=async fn=>{
  async function attempt(commit){let writing=false;const pending=[],tx={get:async ref=>{assert.equal(writing,false,'all condition reads must precede payment writes');return {id:ref.split('/').at(-1),exists:()=>store.has(ref),data:()=>copy(store.get(ref))};},set:(ref,value)=>{writing=true;pending.push(()=>store.set(ref,copy(value)));},update:(ref,value)=>{writing=true;pending.push(()=>store.set(ref,{...store.get(ref),...copy(value)}));}};const result=await fn(tx,()=>{});if(commit){pending.forEach(write=>write());writes+=pending.length;}return result;}
  if(retry){await attempt(false);retry(store);}return attempt(true);
 };
 const deps={db:{},doc:(_, ...parts)=>parts.join('/'),currentRoomCode:'ROOM',currentUser:{uid:'dm'},currentRoomData:{},currentIsDM:true,
  tokenCollectionForRecord:()=> 'tokens',runActorTransaction:(_,fn)=>run(fn),runTransaction:(_,fn)=>run(fn),serverTimestamp:()=>0,
  settleSpellcastingMaximumHp,tokenSystem:mirrorFailure?{syncLinkedCharacterTokens:async()=>{throw Error('display offline');}}:null,E:{templateStatus:{}},text:()=>{},mutateActorDocument,prepareSpellRecoveryCastingGuard,prepareDelayedDamageCastingGuard,prepareWeaponCantripCastingGuard,prepareMaximumHpDamageCastingGuard,canControlToken,normalizeInitiativeState,readCombatEffects,getCombatActionBlockReason,getSpellcasterBlockReason,prepareConditionActionGuard,prepareSpellRiderTurnCastingGuard,prepareLinkedTargetCastingGuard,prepareSpellTerrainCastingGuard,prepareRepeatAttackCastingGuard,preparePeriodicHealingCastingGuard,refreshTargetFollowUpAnchor,
  synchronizeActionEconomy,synchronizeReactionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toCombatTurnDocument,toActorSpellTurnState,captureSpellTurnAnchor,
  spellOutcomePanelSystem:null};
 const commit=Function(...Object.keys(deps),functionSource+'\nreturn commitCombatActionBarMutation;')(...Object.values(deps));
 const pay=()=>{mutations++;return remote=>{const next=copy(remote);next[stateKey].slotsRemaining--;next[stateKey].spellOutcomes=[request()];return next;};};
 return {store,commit,sourceToken,stateKey,counts:()=>({writes,mutations}),cast:(override={})=>commit({token:sourceToken,economyCommand:{type:'spell',resource:'action',spellLevel:1,castingKind:'action'},[kind==='monsters'?'monsterMutator':'characterMutator']:pay(),...override})};
}

test('the actual payment command blocks a known charmer before slots, action economy or actor writes',async()=>{
 for(const kind of ['characters','monsters']){const f=fixture({kind}),before=copy([...f.store]);await assert.rejects(f.cast(),/cannot attack/);assert.deepEqual([...f.store],before);assert.equal(f.counts().writes,0);}
});
test('an unidentified charm source requires DM repair before a harmful action spends anything',async()=>{
 const f=fixture({unknown:true}),before=copy([...f.store]);await assert.rejects(f.cast(),/identify its source in Effects/);assert.deepEqual([...f.store],before);
});
test('a fresh, verified expired charm allows canonical payment exactly once',async()=>{
 const f=fixture({expired:true}),result=await f.cast();assert.equal(result.character.combat.slotsRemaining,1);assert.equal(f.store.get('rooms/ROOM/characters/source').revision,2);assert(f.store.has('rooms/ROOM/combatTurns/caster'));assert.equal(f.counts().mutations,1);
});
test('target relinking between preview and payment rejects the whole transaction',async()=>{
 const f=fixture();f.store.get('rooms/ROOM/tokens/target').linkedCharacterId='other';const before=copy([...f.store]);await assert.rejects(f.cast(),/relinked/);assert.deepEqual([...f.store],before);
});
test('a condition that becomes active during a transaction retry prevents all payment',async()=>{
 const f=fixture({expired:true,retry:store=>{store.get('rooms/ROOM/effects/charm').duration={mode:'until-removed'};}});await assert.rejects(f.cast(),/cannot attack/);assert.equal(f.counts().writes,0);assert.equal(f.store.get('rooms/ROOM/characters/source').combat.slotsRemaining,2);
});
test('healing and ordinary buffs remain available to a charmed creature',async()=>{
 for(const mutation of [r=>{r.attack=null;r.healing=[{total:5}];},r=>{r.attack=null;r.modifiers=[{kind:'ac',mode:'bonus',value:2}];}]){const f=fixture(),r=request();mutation(r);const result=await f.cast({characterMutator:remote=>{const next=copy(remote);next.combat.slotsRemaining--;next.combat.spellOutcomes=[r];return next;}});assert.equal(result.character.combat.slotsRemaining,1);}
});
test('existing pending attacks are not treated as a new attack during an unrelated character update',async()=>{
 const f=fixture();f.store.get('rooms/ROOM/characters/source').combat.spellOutcomes=[request()];await f.commit({token:f.sourceToken,characterMutator:remote=>({...remote,favorite:true})});assert.equal(f.store.get('rooms/ROOM/characters/source').favorite,true);
});
test('harmful targeting covers saving-throw damage, automatic missiles, and conditions',()=>{
 for(const data of [{damage:[{total:0}]},{units:[{targetId:'target',damage:[{total:2}]}]},{conditions:['charmed']},{rules:{modifierWhen:'failed-save'}},{forcedMovement:{}}])assert.deepEqual(harmfulOutcomeTargetIds({...request(),attack:null,...data}),['target']);
 assert.deepEqual(harmfulOutcomeTargetIds({...request(),kind:'guided'}),[]);
 assert.deepEqual(harmfulOutcomeTargetIds({...request(),attack:null,conditions:['invisible']}),[]);
});
test('an area placement marker is not mistaken for an affected victim',()=>{
 const r={...request(),areaBehavior:{triggers:{cast:true}},areaInitialDamage:[{total:4}],areaCastTargetIds:[]};assert.deepEqual(harmfulOutcomeTargetIds(r),[]);r.areaCastTargetIds=['target'];assert.deepEqual(harmfulOutcomeTargetIds(r),['target']);
});
test('the shared read-phase guard covers weapon requests without requiring a spell-slot mutator',async()=>{
 const f=fixture(),before=copy([...f.store]);await assert.rejects(f.cast({economyCommand:{type:'weapon-attack',resource:'action',numberOfAttacks:1}}),/cannot attack/);assert.deepEqual([...f.store],before);
});

test('a verified unlinked source does not prevent attacks on other linked creatures',async()=>{
 const f=fixture(),effect=f.store.get('rooms/ROOM/effects/charm');effect.timing.conditionBinding.sourceActorKey='';f.store.set('rooms/ROOM/tokens/origin',{id:'origin'});const result=await f.cast();assert.equal(result.character.combat.slotsRemaining,1);
});

test('a transformed target still represents the original charmer when harm is confirmed',async()=>{
 const f=fixture();f.store.get('rooms/ROOM/tokens/target').linkedCharacterId='';f.store.get('rooms/ROOM/tokens/target').linkedMonsterId='form';f.store.get('rooms/ROOM/tokens/target').spellForm={originalActorKind:'characters',originalActorId:'charmer'};
 await assert.rejects(f.cast({characterMutator:remote=>{const next=copy(remote),r=request();r.targets[0].characterId='';r.targets[0].monsterId='form';next.combat.spellOutcomes=[r];next.combat.slotsRemaining--;return next;}}),/cannot attack/);assert.equal(f.counts().writes,0);
});



async function alternativeAction(f,targets=[{...target}]){
 const {getDefaultSpellById}=await import('../data/defaultSpells.js'),{createGuidedSpellCast}=await import('../spells/guidedSpellCasts.js'),kind=f.sourceToken.linkedMonsterId?'monsters':'characters',spell={...getDefaultSpellById('blight'),behavior:{version:1,presets:['save-damage'],params:{guidedAlternatives:{version:1,alternatives:[{id:'plant-object',label:'Plant object',targetKind:'object',instructions:'DM reviews the listed plant rules.',prompts:['Which plant is targeted?']}]}}}};
 return createGuidedSpellCast({id:'new-alternative',spell,alternativeId:'plant-object',source:{kind,id:'source'},sourceToken:f.sourceToken,requesterUid:'player',resourceSelection:{kind:'normal',level:4},declaration:{intent:'Use the listed plant rules.',targets:'The declared public target.'},targets,context:{roomCode:'ROOM'},castingContext:{worldTime:100}});
}

test('declared harmful alternatives cannot bypass a known charmer or a linked alias before payment',async()=>{
 for(const kind of ['characters','monsters'])for(const alias of [false,true]){const f=fixture({kind});if(alias)f.store.set('rooms/ROOM/tokens/alias',{id:'alias',linkedCharacterId:'charmer'});const event=await alternativeAction(f,[alias?{id:'alias',linkedCharacterId:'charmer'}:target]),before=copy([...f.store]);await assert.rejects(f.cast({[kind==='monsters'?'monsterMutator':'characterMutator']:remote=>{const next=copy(remote);next[f.stateKey].spellOutcomes=[event];next[f.stateKey].slotsRemaining--;return next;}}),/cannot attack/);assert.deepEqual([...f.store],before);assert.equal(f.counts().writes,0);}
});

test('harmful alternatives with no mapped targets require review while charmed instead of silently spending',async()=>{
 const f=fixture(),event=await alternativeAction(f,[]),before=copy([...f.store]);await assert.rejects(f.cast({characterMutator:remote=>{const next=copy(remote);next.combat.spellOutcomes=[event];next.combat.slotsRemaining--;return next;}}),/needs mapped public targets/);assert.deepEqual([...f.store],before);
});

test('an expired charm permits a declared harmful alternative and source scene/floor checks remain authoritative',async()=>{
 const f=fixture({expired:true}),event=await alternativeAction(f);await f.cast({characterMutator:remote=>{const next=copy(remote);next.combat.spellOutcomes=[event];next.combat.slotsRemaining--;return next;}});assert.equal(f.store.get('rooms/ROOM/characters/source').combat.slotsRemaining,1);
 const g=fixture(),other={id:'other',sceneId:'scene',floorId:'ground'};g.store.set('rooms/ROOM/tokens/other',other);const changed=await alternativeAction(g,[other]);g.store.get('rooms/ROOM/tokens/other').floorId='upper';await assert.rejects(g.cast({characterMutator:remote=>{const next=copy(remote);next.combat.spellOutcomes=[changed];return next;}}),/moved or relinked/);assert.equal(g.counts().writes,0);
});


function adjustedCaster(f,kind='characters'){
 const actor=f.store.get('rooms/ROOM/'+kind+'/source'),state=kind==='characters'?actor.combat:f.store.get('rooms/ROOM/tokens/caster');state.currentHp=100;state.maxHp=100;
 grantSpellMaximumHp(state,{id:'bonus',castId:'grant',spellId:'adjustment',sourceActorKey:'characters:other',kind:'increase',amount:20,startsAtWorldTime:100,expiresAtWorldTime:200,removalTags:[]},{ownerKey:kind==='characters'?'characters:source':'tokens:caster',...(kind==='monsters'?{bodyKey:'monsters:source'}:{}),worldTime:100});state.currentHp=115;if(kind==='monsters')state.hp={current:115,maximum:120};f.store.get('rooms/ROOM').worldTime=200;
}
test('the actual casting transaction settles HP with payment without creating damage events',async()=>{const f=fixture({expired:true});adjustedCaster(f);const result=await f.cast();assert.equal(result.character.combat.currentHp,100);assert.equal(result.character.combat.maxHp,100);assert.equal(f.store.get('rooms/ROOM/characters/source').combat.slotsRemaining,1);assert.equal(result.character.combat.pendingConcentrationCheck,undefined);});
test('a failed display refresh cannot undo or retry an already paid cast',async()=>{const f=fixture({expired:true,mirrorFailure:true});adjustedCaster(f);const result=await f.cast();assert.equal(result.mirrorSyncPending,true);assert.equal(f.store.get('rooms/ROOM/characters/source').combat.slotsRemaining,1);await assert.rejects(f.cast());assert.equal(f.store.get('rooms/ROOM/characters/source').combat.slotsRemaining,1);});
test('the actual monster casting transaction settles only its physical token pool',async()=>{const f=fixture({kind:'monsters',expired:true});f.store.get('rooms/ROOM/monsters/source').spellcasting.currentHp=999;adjustedCaster(f,'monsters');const result=await f.cast();assert.equal(result.token.currentHp,100);assert.equal(f.store.get('rooms/ROOM/tokens/caster').maxHp,100);assert.equal(f.store.get('rooms/ROOM/monsters/source').spellcasting.currentHp,999);assert.equal(f.store.get('rooms/ROOM/monsters/source').spellcasting.slotsRemaining,1);});


test('spell-turn tracking without a resource mutator retains native database metadata',async()=>{
 const app=initializeApp({projectId:'demo-payment-metadata'},'payment-metadata');
 try{const f=fixture({expired:true}),state=f.store.get('rooms/ROOM/characters/source').combat,reference=doc(getFirestore(app),'characters','reference');state.savedReference=reference;state.savedAt=Timestamp.fromMillis(123456);const result=await f.cast({characterMutator:null});assert.equal(result.character.combat.savedReference,reference);assert.equal(result.character.combat.savedAt.toMillis(),123456);assert(result.character.combat.spellTurnState);assert.equal(result.character.combat.slotsRemaining,2);assert.equal(f.store.get('rooms/ROOM/characters/source').combat.savedReference,reference);
 }finally{await deleteApp(app);}
});
