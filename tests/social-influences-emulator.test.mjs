import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,runTransaction,serverTimestamp,Timestamp,GeoPoint,Bytes} from 'firebase/firestore';
import {socialInfluenceMemory} from './fixtures/social-influences.mjs';
import {getCharacterSpellSlotOptions,applyConfirmedSpellCast} from '../combat/characterCombatCommands.js';
import {mutateActorDocument} from '../combat/actorDocumentMutation.js';
import {prepareSocialCastingGuard} from '../spells/spellSocialInfluence.js';
import {recordGuidedSpellDecision} from '../spells/guidedSpellPersistence.js';
import {commandSocialInfluence} from '../spells/socialInfluencePersistence.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import {synchronizeActionEconomy,hydrateActorSpellTurnState,applyActionEconomyCommand,toActorSpellTurnState,toCombatTurnDocument} from '../combat/actionEconomy.js';

const ROOM='PROJECTILES',DM='dm',OWNER='owner';let env;
before(async()=>{assert(process.env.FIRESTORE_EMULATOR_HOST);env=await initializeTestEnvironment({projectId:'demo-homebrew-god',firestore:{rules:await readFile(new URL('../firestore.rules',import.meta.url),'utf8')}});});
after(async()=>env?.cleanup());beforeEach(async()=>env.clearFirestore());
const client=(uid=DM)=>env.authenticatedContext(uid).firestore();
const read=async(...path)=>{const snap=await getDoc(doc(client(),'rooms',ROOM,...path));return snap.exists()?snap.data():undefined;};
const dependencies=(db=client(),extra={})=>({db,doc,runTransaction,serverTimestamp,roomCode:ROOM,userUid:DM,sourceKind:'characters',sourceActorId:'caster',eventId:'social-friends-cast',operation:'check',commandId:'check-one',check:{description:'Ask this creature to share local directions.',bonus:6,dc:15},random:()=>.5,...extra});
async function seed(){
 const f=socialInfluenceMemory();await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,raw]of f.store){const value={...raw};if(path.includes('/characters/')){delete value.id;value.roomCode=ROOM;value.combat={...value.combat,nativeTime:Timestamp.fromMillis(123),nativePoint:new GeoPoint(1,2),nativeBytes:Bytes.fromUint8Array(new Uint8Array([1,2])),nativeRef:doc(db,'rooms',ROOM)};}if(path==='rooms/'+ROOM)value.roomCode=ROOM;await setDoc(doc(db,...path.split('/')),value);}await setDoc(doc(db,'rooms',ROOM,'players',OWNER),{uid:OWNER,role:'player'});});return f;
}
async function pay(f){
 const db=client(OWNER),request=f.create(),slot=getCharacterSpellSlotOptions({...await read('characters','caster'),id:'caster'},f.spell).find(row=>row.castingSourceId==='warlock');
 await runTransaction(db,async tx=>{
  const roomRef=doc(db,'rooms',ROOM),ref=doc(db,'rooms',ROOM,'characters','caster'),tokenRef=doc(db,'rooms',ROOM,'tokens','caster-token'),turnRef=doc(db,'rooms',ROOM,'combatTurns','caster-token'),[roomSnap,snap,tokenSnap,turnSnap]=await Promise.all([tx.get(roomRef),tx.get(ref),tx.get(tokenRef),tx.get(turnRef)]),room=roomSnap.data(),before=snap.data(),token={...tokenSnap.data(),id:'caster-token'},after=mutateActorDocument(before,{actorId:'caster',context:{room},mutate:actor=>applyConfirmedSpellCast(actor,f.spell,{...slot,outcomeRequest:request},{worldTime:room.worldTime})});
  await prepareSocialCastingGuard(tx,{db,doc,roomCode:ROOM,before,after});
  const turn=synchronizeActionEconomy(turnSnap.exists()?turnSnap.data():{},room.initiativeState,token.id),paid=applyActionEconomyCommand(hydrateActorSpellTurnState(turn,before.combat?.spellTurnState,turn.turnKey),{type:'spell',resource:'action',spellLevel:0,castingKind:'action',actorUid:OWNER});after.combat.spellTurnState=toActorSpellTurnState(paid);
  tx.update(ref,{combat:after.combat,magic:after.magic,revision:before.revision+1,updatedAt:serverTimestamp()});tx.set(turnRef,{...toCombatTurnDocument(paid),updatedAt:serverTimestamp()});
 });return request;
}
const activate=(db=client(),extra={})=>recordGuidedSpellDecision({...dependencies(db),requestId:'friends-cast',commandId:'activate',outcome:'ongoing',summary:'The reviewed recipient is not hostile and the declared influence is active.',reviewedRules:true,...extra});

test('a real owner pays one action; the DM activates and competing clients record one protected social check with native values intact',async()=>{
 const f=await seed();await pay(f);await activate();const results=await Promise.all([commandSocialInfluence(dependencies()),commandSocialInfluence(dependencies())]);assert.equal(results.filter(r=>!r.alreadyApplied).length,1);
 const room=await read(),actor=await read('characters','caster');assert.equal(room.socialInfluences[0].checks.length,1);assert.equal(room.socialInfluences[0].checks[0].roll.mode,'advantage');assert.equal(room.socialInfluences[0].checks[0].roll.total,17);assert.equal((await read('combatTurns','caster-token')).actionsRemaining,0);assert.equal(actor.combat.nativeTime.toMillis(),123);assert.deepEqual([actor.combat.nativePoint.latitude,actor.combat.nativePoint.longitude],[1,2]);assert.equal(actor.combat.nativeBytes.toBase64(),'AQI=');assert.equal(actor.combat.nativeRef.path,'rooms/'+ROOM);assert.equal((await read('characters','enemy')).combat.currentHp,30);
});

test('owners cannot approve the influence or impersonate a DM to write social checks or aftermath',async()=>{
 const f=await seed();await pay(f);await assert.rejects(activate(client(OWNER)));await activate();
 await assert.rejects(commandSocialInfluence(dependencies(client(OWNER))));await assert.rejects(commandSocialInfluence(dependencies(client(OWNER),{userUid:OWNER})));assert.equal((await read()).socialInfluences[0].checks.length,0);
});

test('expiry cleanup and explicit consequences survive recent-cast pruning and competing DM clients',async()=>{
 const f=await seed();await pay(f);await activate();await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();await runTransaction(db,async tx=>{const source=doc(db,'rooms',ROOM,'characters','caster'),room=doc(db,'rooms',ROOM),snap=await tx.get(source);tx.update(source,{combat:{...snap.data().combat,spellOutcomes:[]}});tx.update(room,{worldTime:160});});});
 await Promise.all([commandSocialInfluence(dependencies(client(),{operation:'sync',commandId:'expire',check:undefined})),commandSocialInfluence(dependencies(client(),{operation:'sync',commandId:'expire',check:undefined}))]);assert.equal((await read('characters','caster')).combat.concentration,null);assert.equal((await read()).socialInfluences[0].status,'ended');
 const aftermath={awarenessRecorded:true,attitude:'unchanged',note:'The recipient learns of the influence; the DM records no attitude change under the catalog policy.'},deps=dependencies(client(),{operation:'aftermath',commandId:'after',check:undefined,aftermath});const results=await Promise.all([commandSocialInfluence(deps),commandSocialInfluence({...deps,db:client()})]);assert.equal(results.filter(r=>!r.alreadyApplied).length,1);assert.equal((await read()).socialInfluences[0].aftermath.attitude,'unchanged');assert.equal((await read('characters','enemy')).attitude,undefined);
});

test('a recipient relink before owner payment aborts without spending its action or creating a declaration',async()=>{
 const f=await seed();await env.withSecurityRulesDisabled(async context=>setDoc(doc(context.firestore(),'rooms',ROOM,'tokens','target-token'),{...f.recipient,linkedCharacterId:'ally'}));await assert.rejects(pay(f),/changed creature/);assert.equal((await read('characters','caster')).combat.spellOutcomes.length,0);assert.equal(await read('combatTurns','caster-token'),undefined);
});

test('a DM context note cannot activate shared social automation after its caster became private',async()=>{
 const f=await seed();await pay(f);await env.withSecurityRulesDisabled(async context=>setDoc(doc(context.firestore(),'rooms',ROOM,'tokens','caster-token'),{...f.caster,visibility:'dm'}));
 await assert.rejects(activate(client(),{contextReview:'The caster is now hidden; this needs separate private resolution.'}),/public/);assert.equal((await read()).socialInfluences,undefined);assert.equal((await read('characters','caster')).combat.spellOutcomes[0].guided.status,'awaiting-dm');
});
