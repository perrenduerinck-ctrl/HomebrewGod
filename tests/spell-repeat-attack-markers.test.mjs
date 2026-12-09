import test from 'node:test';
import assert from 'node:assert/strict';
import {createRepeatAttackState,planRepeatAttackUse} from '../spells/spellRepeatAttacks.js';
import {repeatAttackUseIntent} from '../spells/spellRepeatAttackUse.js';
import {createRepeatAttackRequest,settleRepeatAttackRequest,approveRepeatAttackRequestDeclaration} from '../spells/spellRepeatAttackRequests.js';
import {addRepeatAttackMarker,advanceRepeatAttackMarker,assertRepeatAttackMarkerState,assertRepeatAttackOwnerReceipt,readRepeatAttackMarkers,visibleRepeatAttackMarkers} from '../spells/spellRepeatAttackMarkers.js';
const copy=structuredClone;
const make=extra=>createRepeatAttackState({id:'weapon',castId:'paid',spellId:'spiritual-weapon',spellName:'Spiritual Weapon',slotLevel:2,sourceActorKey:'characters:cleric',sourceTokenId:'caster',mapId:'map',sceneId:'scene',floorId:'floor',profile:{version:1,action:'bonus-action',moveFeet:20,reachFeet:5,placementRequiresSight:false,moveRequiresSight:false,recast:'same-spell-replaces'},placement:{x:50,y:50,elevation:0},metrics:{width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5},stats:{castingSourceId:'cleric-class',ability:'wis',abilityModifier:4,attackBonus:8},damage:{formula:'1d8 + 4',damageType:'force'},worldTime:100,durationSeconds:60,...extra});
async function fixture(){const state=make(),sourceToken={id:'caster',linkedCharacterId:'cleric',x:50,y:50,elevation:0,sceneId:'scene',floorId:'floor'},target={id:'target',linkedCharacterId:'patient',x:57,y:50,elevation:0,sceneId:'scene',floorId:'floor'},room={worldTime:106,currentMap:{id:'map'},spellRepeatAttackMarkers:await addRepeatAttackMarker({},state)},declaration={effectId:'weapon',commandId:'move',expectedRevision:0,destination:{x:55,y:50,elevation:0},targetTokenId:'target'},request=createRepeatAttackRequest({state,sourceToken,target,room,userUid:'owner',declaration}),approved=approveRepeatAttackRequestDeclaration(request),plan=planRepeatAttackUse(state,{...approved,requestId:'attack-move',target,context:{worldTime:106},intent:repeatAttackUseIntent(approved)});return {state,room,target,request,approved,plan};}

test('public markers contain pose and integrity proofs without raw class statistics, dice or concentration state',async()=>{
 const state=make(),rows=await addRepeatAttackMarker({},state),room={spellRepeatAttackMarkers:rows};assert.equal(rows.length,1);assert.match(rows[0].stateHash,/^[a-f0-9]{64}$/);assert.deepEqual(rows[0].point,state.point);assert.equal(rows[0].stats,undefined);assert.equal(rows[0].damage,undefined);assert.equal(rows[0].concentration,undefined);assert(!JSON.stringify(rows).includes('cleric-class'));assert.deepEqual(await addRepeatAttackMarker(room,state),rows);await assertRepeatAttackMarkerState(room,state);
});

test('one activation advances its public pose and retains bounded command integrity for a matching player receipt',async()=>{
 const f=await fixture(),rows=await advanceRepeatAttackMarker(f.room,f.state,f.plan.state),room={...f.room,spellRepeatAttackMarkers:rows};assert.equal(rows[0].revision,1);assert.equal(rows[0].point.x,55);assert.equal(rows[0].commands.length,1);assert.equal(rows[0].commands[0].id,'move');assert.equal(rows[0].commands[0].requestId,'attack-move');assert(!JSON.stringify(rows).includes('signature'));await assertRepeatAttackMarkerState(room,f.plan.state);const applied=settleRepeatAttackRequest(f.request,{status:'applied',byUid:'dm',requestId:'attack-move',weaponRevision:1,approvedDeclaration:f.approved});assert.equal(await assertRepeatAttackOwnerReceipt(room,applied),true);
});

test('owner-written applied status is rejected unless its exact declaration matches a DM room command',async()=>{
 const f=await fixture(),applied=settleRepeatAttackRequest(f.request,{status:'applied',byUid:'dm',requestId:'attack-move',weaponRevision:1,approvedDeclaration:f.approved});await assert.rejects(assertRepeatAttackOwnerReceipt(f.room,applied),/no matching DM-approved/);const room={...f.room,spellRepeatAttackMarkers:await advanceRepeatAttackMarker(f.room,f.state,f.plan.state)},forged=copy(applied);forged.id='forged';forged.declaration.commandId='forged';forged.resolution.approvedDeclaration.commandId='forged';forged.resolution.requestId='attack-forged';await assert.rejects(assertRepeatAttackOwnerReceipt(room,forged),/no matching DM-approved/);
});

test('altered class definitions, placement or command records disagree with the authoritative room marker',async()=>{
 const f=await fixture();for(const change of [s=>s.damage.formula='20d8',s=>s.stats.attackBonus=40,s=>s.point.x=70,s=>s.revision=10,s=>s.slotLevel=9,s=>s.expiresAtWorldTime=170]){const changed=copy(f.state);change(changed);await assert.rejects(assertRepeatAttackMarkerState(f.room,changed),/disagree/);}const altered=copy(f.plan.state);altered.stats.abilityModifier=5;await assert.rejects(advanceRepeatAttackMarker(f.room,f.state,altered),/does not match/);
});

test('ending or recasting a weapon hides its old marker while retaining proof of an already launched attack',async()=>{
 const f=await fixture(),room={...f.room,spellRepeatAttackMarkers:await advanceRepeatAttackMarker(f.room,f.state,f.plan.state)},applied=settleRepeatAttackRequest(f.request,{status:'applied',byUid:'dm',requestId:'attack-move',weaponRevision:1,approvedDeclaration:f.approved}),ended={...copy(f.plan.state),revision:2,status:'ended'};room.spellRepeatAttackMarkers=await advanceRepeatAttackMarker(room,f.plan.state,ended);await assertRepeatAttackMarkerState(room,ended,{allowEnded:true});await assertRepeatAttackOwnerReceipt(room,applied);assert.deepEqual(visibleRepeatAttackMarkers(room,{mapId:'map',sceneId:'scene',floorId:'floor',worldTime:110}),[]);
 const initialRoom={...f.room,spellRepeatAttackMarkers:await advanceRepeatAttackMarker(f.room,f.state,f.plan.state)};initialRoom.spellRepeatAttackMarkers=await addRepeatAttackMarker(initialRoom,make({id:'new',castId:'new-cast'}));assert.equal(initialRoom.spellRepeatAttackMarkers[0].status,'ended');assert.equal(initialRoom.spellRepeatAttackMarkers[1].status,'active');await assertRepeatAttackOwnerReceipt(initialRoom,applied);
});

test('marker visibility follows its own scope and campaign duration without following the caster',async()=>{
 const f=await fixture(),scope={mapId:'map',sceneId:'scene',floorId:'floor',worldTime:106};assert.equal(visibleRepeatAttackMarkers(f.room,scope).length,1);for(const extra of [{mapId:'other'},{sceneId:'other'},{floorId:'other'},{worldTime:160},{worldTime:99},{worldTime:NaN}])assert.deepEqual(visibleRepeatAttackMarkers(f.room,{...scope,...extra}),[]);
});

test('unknown marker data, duplicate identities and bounded storage refuse new writes without dropping saved records',async()=>{
 const f=await fixture(),unknown={spellRepeatAttackMarkers:[{version:99,id:'unknown'}]};assert.throws(()=>readRepeatAttackMarkers(unknown),/need DM review/);await assert.rejects(addRepeatAttackMarker(unknown,f.state),/need DM review/);assert.deepEqual(unknown.spellRepeatAttackMarkers,[{version:99,id:'unknown'}]);assert.throws(()=>readRepeatAttackMarkers({spellRepeatAttackMarkers:[...f.room.spellRepeatAttackMarkers,...f.room.spellRepeatAttackMarkers]}),/need DM review/);await assert.rejects(addRepeatAttackMarker({},make({pending:true})),/resolved spell/);await assert.rejects(addRepeatAttackMarker({},f.plan.state),/initial spell weapon/);
});
