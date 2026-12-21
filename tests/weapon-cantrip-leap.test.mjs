import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponCantripMemory} from './fixtures/weapon-cantrips.mjs';
import {chargedProjectilePosition} from '../spells/chargedProjectiles.js';
import {recordAttackRoll} from '../combat/attackRollPersistence.js';
import {applySpellOutcome} from '../spells/spellOutcomePersistence.js';
import {getSpellTargetAmounts,isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
import {commandWeaponCantripLeap} from '../spells/weaponCantripLeapPersistence.js';
import {captureWeaponCantripLeap,readWeaponCantripLeaps,validWeaponCantripLeapRequest,leapFormula} from '../spells/weaponCantripLeap.js';
import {isInterruptibleSpellCast} from '../combat/castInterruptions.js';
const event=m=>m.read().spellWeaponCantripLeaps[0];
async function initial({level=5,critical=false,modifier=null,legacy=false}={}){
 const m=weaponCantripMemory({kind:'green-flame-blade',level});if(modifier!==null)m.source.abilities.scores.cha=10+modifier*2;
 if(modifier!==null){const {getCharacterSpellSlotOptions}=await import('../combat/characterCombatCommands.js');m.slot=getCharacterSpellSlotOptions(m.source,m.spell).find(row=>row.castingSourceId==='warlock');}
 const request=m.create(modifier===null?{}:{slot:m.slot});if(legacy){request.weaponCantrip.version=1;delete request.weaponCantrip.followUp;request.capabilities=['weapon-cantrip-v1'];}
 await m.pay(request);await recordAttackRoll({...m.rollDeps,...(critical?{options:{externalOutcome:'critical'}}:{})});await applySpellOutcome(m.applyDeps);return m;
}
function declaration(m,{target='ally-token',commandId='leap-command',...extra}={}){
 const row=event(m);return {commandId,eventId:row.id,sourceActorId:'caster',operation:'queue',targetTokenId:target,expectedSource:chargedProjectilePosition(m.read('tokens','caster-token')),expectedPrimary:chargedProjectilePosition(m.read('tokens','target-token')),expectedSecondary:chargedProjectilePosition(m.read('tokens',target)),distanceFeet:5,reviewedFacts:true,note:'The caster sees this different creature within five feet of the primary; this resolves the original hit.',...extra};
}
const command=(m,value=declaration(m),extra={})=>commandWeaponCantripLeap({...m.deps,declaration:value,...extra});
const applyLeap=(m,extra={})=>applySpellOutcome({...m.applyDeps,requestId:event(m).requestId,...extra});

test('an initial hit saves one optional fire leap and its separate damage uses the original modifier without another cast',async()=>{
 const m=await initial(),paidState=structuredClone(m.read('characters','caster').combat.spellTurnState);assert.equal(event(m).status,'pending');assert.equal(event(m).capture.roll.formula,'1d8+4');assert.equal(event(m).capture.roll.total,9);assert.equal(m.read('characters','ally').combat.currentHp,30);
 m.read('characters','caster').abilities.scores.cha=1;const queued=await command(m);assert.equal(queued.alreadyApplied,false);assert.equal(event(m).status,'queued');const request=m.read('characters','caster').combat.spellOutcomes.find(row=>row.id===queued.requestId);assert(validWeaponCantripLeapRequest(request));assert(isSpellOutcomeRequest(request));assert.equal(isInterruptibleSpellCast(request),false);assert.equal(request.attack,null);assert.equal(request.damage[0].criticalBonus,0);assert.equal(m.read('characters','caster').magic.slotUsage,undefined);
 const result=await applyLeap(m);assert.equal(result.results[0].damage,9);assert.equal(m.read('characters','ally').combat.currentHp,21);assert.equal(event(m).status,'resolved');assert.equal(event(m).settledAtWorldTime,100);assert.deepEqual(m.read('characters','caster').combat.spellTurnState,paidState);
});
test('declining and recording manual resolution end the optional leap with retained notes and no HP changes',async()=>{
 for(const operation of ['decline','manual']){const m=await initial(),before=m.read('characters','ally').combat.currentHp,value={commandId:'decision',eventId:event(m).id,sourceActorId:'caster',operation,note:operation==='decline'?'The caster chooses not to leap to another creature.':'The DM already resolved the unsupported body using its ordinary HP controls.'};await command(m,value);assert.equal(event(m).status,operation==='decline'?'declined':'manual-resolved');assert.equal(event(m).decision.note,value.note);assert.equal(m.read('characters','ally').combat.currentHp,before);assert.equal(m.read('characters','caster').combat.spellOutcomes.length,1);assert((await command(m,value)).alreadyApplied);}
});
test('primary criticals do not double secondary dice; secondary fire defenses and temporary HP use the shared result engine',async()=>{
 const m=await initial({critical:true});assert.equal(event(m).capture.roll.total,9);m.read('characters','ally').combat.damageResistances=['fire'];m.read('characters','ally').combat.temporaryHp=2;await command(m);const result=await applyLeap(m);assert.equal(result.results[0].damage,4);assert.equal(m.read('characters','ally').combat.currentHp,28);assert.equal(m.read('characters','ally').combat.temporaryHp,0);
});
test('level scaling and signed original casting modifiers produce no critical or extra weapon damage in the leap',async()=>{
 for(const [level,modifier,formula,total]of [[1,4,'4',4],[1,-3,'-3',0],[5,-3,'1d8-3',2],[11,4,'2d8+4',14],[17,4,'3d8+4',19]]){assert.equal(leapFormula(level,modifier),formula);assert.equal(captureWeaponCantripLeap(level,modifier,()=>.5).roll.total,total);}
 const m=await initial({level:1,modifier:-3});await command(m);const result=await applyLeap(m);assert.equal(result.results[0].damage,0);assert.equal(m.read('characters','ally').combat.currentHp,30);
});
test('a miss creates no leap, and existing version-one casts retain their explicit manual follow-up',async()=>{
 const miss=weaponCantripMemory({kind:'green-flame-blade'});await miss.pay();await recordAttackRoll({...miss.rollDeps,options:{externalOutcome:'miss'}});await applySpellOutcome(miss.applyDeps);assert.equal(miss.read().spellWeaponCantripLeaps,undefined);
 const legacy=await initial({legacy:true});assert.equal(legacy.read().spellWeaponCantripLeaps,undefined);assert.equal(legacy.read('characters','caster').combat.spellOutcomes[0].weaponCantrip.version,1);
});
test('duplicate commands and damage application do not create another result or spend the leap twice',async()=>{
 const m=await initial(),value=declaration(m),queued=await command(m,value);assert((await command(m,value)).alreadyApplied);assert.equal(m.read('characters','caster').combat.spellOutcomes.filter(row=>row.id===queued.requestId).length,1);await assert.rejects(command(m,{...value,note:'A different decision cannot borrow this committed command.'}),/different decision/);await applyLeap(m);const hp=m.read('characters','ally').combat.currentHp;assert((await applyLeap(m)).alreadyApplied);assert.equal(m.read('characters','ally').combat.currentHp,hp);
});
test('a protected pending leap survives pruning of the caster’s recent original-hit record',async()=>{
 const m=await initial();m.read('characters','caster').combat.spellOutcomes=[];await command(m);assert.equal(m.read('characters','caster').combat.spellOutcomes.length,1);await applyLeap(m);assert.equal(m.read('characters','ally').combat.currentHp,21);assert.equal(event(m).status,'resolved');
});
test('stale positions, private bodies, repeated creature aliases and unreviewed range fail before queuing damage',async()=>{
 for(const mutate of [m=>{m.read('tokens','ally-token').x++;},m=>{m.read('tokens','caster-token').x++;},m=>{m.read('tokens','target-token').x++;},m=>{m.read('tokens','ally-token').visibility='dm';},m=>{m.read('characters','ally').combat.activeSpellForm={id:'form'};},m=>{m.read('tokens','ally-token').linkedCharacterId='enemy';}]){const m=await initial(),value=declaration(m);mutate(m);await assert.rejects(command(m,value),/moved|creature|public|resolution/i);assert.equal(event(m).status,'pending');assert.equal(m.read('characters','caster').combat.spellOutcomes.length,1);}
 for(const extra of [{distanceFeet:6},{reviewedFacts:false}]){const m=await initial();await assert.rejects(command(m,declaration(m,extra)),/distance|creature/);assert.equal(event(m).status,'pending');}
});
test('the caster may be the different secondary creature, and a queued leap can be dismissed without damage',async()=>{
 const self=await initial();await command(self,declaration(self,{target:'caster-token'}));await applyLeap(self);assert.equal(self.read('characters','caster').combat.currentHp,21);
 const dismissed=await initial();await command(dismissed);await applyLeap(dismissed,{dismiss:true});assert.equal(event(dismissed).status,'dismissed');assert.equal(dismissed.read('characters','ally').combat.currentHp,30);
});
test('changed or stripped queued damage cannot borrow the original leap receipt',async()=>{
 for(const mutate of [request=>{request.damage[0].total++;},request=>{request.targets[0].name='Changed after approval';},request=>{delete request.weaponCantripLeap;delete request.capabilities;request.schemaVersion=1;}]){const m=await initial();await command(m);const request=m.read('characters','caster').combat.spellOutcomes.find(row=>row.id===event(m).requestId);mutate(request);await assert.rejects(applyLeap(m),/leap|manual resolution|changed/i);assert.equal(m.read('characters','ally').combat.currentHp,30);assert.equal(event(m).status,'queued');}
});
test('only the room DM can decide a leap, while cleanup decisions survive removed original tokens',async()=>{
 const m=await initial();await assert.rejects(command(m,declaration(m),{userUid:'owner'}),/Only the current room DM/);m.store.delete('rooms/PROJECTILES/tokens/target-token');m.store.delete('rooms/PROJECTILES/characters/caster');await command(m,{commandId:'manual-end',eventId:event(m).id,sourceActorId:'caster',operation:'manual',note:'The original token was removed; the DM recorded the original effect manually.'});assert.equal(event(m).status,'manual-resolved');
});
test('the automatic secondary damage still respects the caster’s source-bound charm restriction',async()=>{
 const m=await initial();m.read('characters','caster').combat.effectConditions={charm:'charmed'};m.store.set('rooms/PROJECTILES/effects/charm',{id:'charm',roomCode:'PROJECTILES',name:'Charmed',definitionId:'charmed',type:'condition',targetTokenId:'caster-token',sourceId:'ally-token',timing:{conditionBinding:{version:1,sourceTokenId:'ally-token',sourceActorKey:'characters:ally',sourceVerified:true,targetTokenId:'caster-token',targetActorKey:'characters:caster'}},duration:{mode:'until-removed'}});await assert.rejects(command(m),/cannot attack|harm/i);assert.equal(event(m).status,'pending');assert.equal(m.read('characters','caster').combat.spellOutcomes.length,1);assert.equal(m.read('characters','ally').combat.currentHp,30);
});
test('the leap ledger stops safely rather than trimming history or committing a new primary hit past its bound',async()=>{
 const m=await initial(),template=structuredClone(event(m));m.read().spellWeaponCantripLeaps=Array.from({length:64},(_,index)=>({...structuredClone(template),id:'leap-old-'+index,castId:'old-'+index}));assert.equal(readWeaponCantripLeaps(m.read()).length,64);const second=m.create({id:'another-cast'});await m.pay(second);await recordAttackRoll({...m.rollDeps,requestId:second.id});const hp=m.read('characters','enemy').combat.currentHp;await assert.rejects(applySpellOutcome({...m.applyDeps,requestId:second.id}),/archive/);assert.equal(m.read('characters','enemy').combat.currentHp,hp);assert.equal(m.read().spellWeaponCantripLeaps.length,64);
});
