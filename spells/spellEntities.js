import {absorbTemporaryHp} from './spellTemporaryHp.js';
import {prepareSpellTurnTransition} from '../combat/spellTurnClock.js';
import {normalizeBaseMovementSpeed} from '../combat/movementSystem.js';
import {applyGameplayAction} from '../characterSheet/gameplayState.js';
import {readConcentrationChecks,enqueueConcentrationCheck} from '../combat/concentrationChecks.js';
import {applyMonsterConcentrationEvent} from '../combat/monsterSpellcasting.js';
import {applyInitiativeCommand,toRoomInitiativeFields,normalizeInitiativeState} from '../combat/initiativeSystem.js';
// Authoritative spell-created entities use independent monster records. The
// source stat block is never edited, and the original token snapshot is retained
// for a transformation's reversion.
export function creatureChallenge(value){
 if(typeof value==='number')return value>=0&&Number.isFinite(value)?value:null;
 const text=String(value??'').trim();if(/^\d+\/\d+$/.test(text)){const [a,b]=text.split('/').map(Number);return b?a/b:null;}return text!==''&&Number.isFinite(Number(text))&&Number(text)>=0?Number(text):null;
}
export function entityFormStats(monster){
 const hp=Number(monster.hp),ac=Number(monster.ac),cr=creatureChallenge(monster.cr??monster.challengeRating);
 if(!Number.isInteger(hp)||hp<1||!Number.isInteger(ac)||ac<0||cr==null)throw new Error('The selected stat block needs HP, AC, and a challenge rating.');
 const type=String(monster.creatureType||monster.type||'').toLowerCase();if(!/\bbeast\b/.test(type))throw new Error('Choose a beast stat block for this spell.');
 const modes=['walk','fly','swim','climb','burrow'],movementSpeeds={walk:0};
 for(const mode of modes){const raw=monster.movementSpeeds?.[mode]??monster.speed?.[mode]??monster[mode+'Speed']??(mode==='walk'?(monster.movementSpeed??monster.walkingSpeed??(typeof monster.speed==='number'?monster.speed:null)):null);if(raw!=null&&Number.isFinite(Number(raw)))movementSpeeds[mode]=normalizeBaseMovementSpeed(raw);}
 if(typeof monster.speed==='string'){const expression=/(?:(walk|fly|swim|climb|burrow)\s*)?(\d+)\s*ft/gi;let match;while((match=expression.exec(monster.speed)))movementSpeeds[match[1]?.toLowerCase()||'walk']=normalizeBaseMovementSpeed(Number(match[2]));}
 const speed=movementSpeeds.walk;
 return {hp,ac,cr,speed,movementSpeeds,size:String(monster.size||'medium').toLowerCase(),name:String(monster.name||'Spell creature')};
}
export function entityTargetLevel(actor,kind){
 if(kind==='monsters')return creatureChallenge(actor.cr??actor.challengeRating);
 const entries=actor.classProgression?.classes;const sum=Array.isArray(entries)?entries.reduce((n,e)=>n+(Number(e.level)||0),0):0;return sum||Number(actor.level||actor.identity?.level)||null;
}
const originalKeys=['name','imageUrl','publicId','sizeCategory','creatureSize','size','armorClass','ac','dexterity','initiativeBonus','movementSpeed','walkingSpeed','baseSpeed','movementSpeeds','currentHp','maxHp','hp','hpAuthority','linkedCharacterId','linkedCharacter','linkedCharacterRevision','linkedMonsterId','linkedMonster','sheetId','sourceType','temporaryHp','temporaryHpGrant'];
export function originalEntityTokenPatch(token){return Object.fromEntries(originalKeys.map(k=>[k,token[k]??null]));}
export function formTokenPatch(monster,id){const s=entityFormStats(monster);return {name:s.name,imageUrl:monster.imageUrl||monster.image?.url||'',sizeCategory:s.size,creatureSize:s.size,armorClass:s.ac,ac:s.ac,dexterity:Number(monster.abilities?.dex)||10,movementSpeed:s.speed,walkingSpeed:s.speed,baseSpeed:s.speed,movementSpeeds:s.movementSpeeds,initiativeBonus:Math.floor(((Number(monster.abilities?.dex)||10)-10)/2),currentHp:s.hp,maxHp:s.hp,hp:{current:s.hp,maximum:s.hp},hpAuthority:'token',linkedCharacterId:null,linkedCharacter:null,linkedCharacterRevision:null,linkedMonsterId:id,linkedMonster:{id,hpAuthority:'token'},sheetId:id,sourceType:'monster',temporaryHp:0,temporaryHpGrant:null};}

export async function prepareSpellEntities(tx,{db,doc,roomCode,userUid,sourceKind,sourceActorId,sourceState,request,decisions,tokenEntries,actors,serverTimestamp,roomData={}}){
 if(!request.entity)return {write(){},records:[]};
 const choice=decisions.$spell?.formId;if(!choice)throw new Error('Choose a beast stat block from this room.');
 const templateRef=doc(db,'rooms',roomCode,'monsters',choice),templateSnap=await tx.get(templateRef);if(!templateSnap.exists())throw new Error('The selected stat block no longer exists.');
 const template=templateSnap.data(),stats=entityFormStats(template),mode=request.entity.mode;
 const count=mode==='summon'?Number(decisions.$spell?.count||1):1,maximum=request.entity.countCr?.[count];
 if(mode==='summon'&&(!Number.isInteger(count)||maximum==null||stats.cr>maximum))throw new Error('Choose an allowed creature count and challenge rating.');
 const affected=mode==='transform'?tokenEntries.filter(e=>decisions[e.id]?.outcome==='failed-save'||!request.save&&decisions[e.id]?.outcome!=='skip'):[];
 if(mode==='transform'&&affected.length>1)throw new Error('Choose one transformation target.');
 if(mode==='transform'&&!affected.length)return {write(){},records:[]};
 if(mode==='transform'){
  const entry=affected[0],key=entry.token.linkedCharacterId?'characters:'+entry.token.linkedCharacterId:entry.token.linkedMonsterId?'monsters:'+entry.token.linkedMonsterId:'';
  const target=actors.get(key);if(!target)throw new Error('Transformation requires a linked creature with saved statistics.');
  const level=entityTargetLevel(target.value,target.kind);if(level==null||stats.cr>level)throw new Error('The beast CR exceeds the target level or challenge rating.');
  if(/shapechanger/i.test(String(target.value.tags||'')+' '+String(target.value.type||'')+' '+String(target.value.creatureType||'')))throw new Error('Shapechangers are immune to Polymorph.');
  if(entry.token.spellForm||(target.value.combat||target.value.spellcasting)?.activeSpellForm)throw new Error('End the existing transformation first.');
  if(!Number.isFinite(Number(target.kind==='characters'?target.value.combat?.currentHp:entry.token.currentHp))||Number(target.kind==='characters'?target.value.combat?.currentHp:entry.token.currentHp)<=0)throw new Error('Polymorph cannot affect a creature at 0 HP.');
 }
 const records=[],plans=[];
 for(let i=0;i<count;i++){
  const monsterId='spell-'+request.id+'-'+i,tokenId=mode==='transform'?affected[0].id:monsterId,ref=doc(db,'rooms',roomCode,'monsters',monsterId),tokenRef=doc(db,'rooms',roomCode,'tokens',tokenId);
  const monsterSnap=await tx.get(ref);if(monsterSnap.exists())throw new Error('This spell creature was already created.');
  if(mode==='summon'&&(await tx.get(tokenRef)).exists())throw new Error('This summon token already exists.');
  const original=mode==='transform'?affected[0].token:null;
  const originalActor=mode==='transform'?actors.get(original.linkedCharacterId?'characters:'+original.linkedCharacterId:'monsters:'+original.linkedMonsterId):null;
  const state=originalActor?(originalActor.kind==='characters'?(originalActor.value.combat||={}):(originalActor.value.spellcasting||={})):null;
  const monster={...structuredClone(template),id:monsterId,roomCode,ownerUid:userUid,revision:1,spellcasting:{enabled:false},spellEntity:{requestId:request.id,sourceKind,sourceActorId,mode,originalActorKind:originalActor?.kind||'',originalActorId:originalActor?.id||''}};
  const patch=formTokenPatch(monster,monsterId);
  const record={id:monsterId,requestId:request.id,status:'active',mode,tokenId,monsterId,spellId:request.spellId,spellName:request.spellName,sourceTokenId:request.sourceTokenId,concentration:request.concentration,concentrationStartedAtMillis:request.concentrationStartedAtMillis||0,expiresAtWorldTime:request.castingContext.worldTime+request.entity.durationSeconds,originalActorKind:originalActor?.kind||'',originalActorId:originalActor?.id||'',original:original?{...originalEntityTokenPatch(original),...(originalActor.kind==='characters'?{currentHp:Number(originalActor.value.combat.currentHp),maxHp:Number(originalActor.value.combat.maxHp),hp:{current:Number(originalActor.value.combat.currentHp),maximum:Number(originalActor.value.combat.maxHp)},temporaryHp:Number(originalActor.value.combat.temporaryHp)||0,temporaryHpGrant:structuredClone(originalActor.value.combat.temporaryHpGrant??null)}:{})}:null};
  if(mode==='transform'){
    const form={id:monsterId,sourceKind,sourceActorId,originalActorKind:originalActor.kind,originalActorId:originalActor.id};patch.spellForm=form;affected[0].token={...original,...patch};state.activeSpellForm={...form,bodyHp:Number(originalActor.kind==='characters'?originalActor.value.combat?.currentHp:original.currentHp),bodyMaxHp:Number(originalActor.kind==='characters'?originalActor.value.combat?.maxHp:original.maxHp),...(originalActor.kind==='monsters'?{bodyTemporaryHp:Number(original.temporaryHp)||0,bodyTemporaryHpGrant:structuredClone(original.temporaryHpGrant??null)}:{})};
  }else{
    const point=request.entityPlacement;if(!point)throw new Error('Choose a point on the map for the summons.');const size={tiny:.5,small:1,medium:1,large:2,huge:3,gargantuan:4}[stats.size]||1,x=point.x+(i%4)*point.stepX*size,y=point.y+Math.floor(i/4)*point.stepY*size;if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>100||y>100)throw new Error('The summon group does not fit on the map. Choose a different point.');
    Object.assign(patch,{id:tokenId,ownerUid:userUid,visibility:'shared',type:'npc',mapMode:'single',x,y,sceneId:request.sceneId,floorId:request.floorId,automation:{kind:'summon',effectId:record.id,sourceTokenId:request.sourceTokenId},effectConditions:{}});
  }
  records.push(record);plans.push({ref,tokenRef,monster,patch,mode});
 }
 sourceState.spellEntities=[...(sourceState.spellEntities||[]).filter(e=>e.status==='active'),...records];if(sourceState.spellEntities.length>64)throw new Error('Resolve or dismiss existing spell creatures before creating more.');
 let initiative=normalizeInitiativeState(roomData.initiativeState||{});
 if(mode==='summon'&&initiative.combatActive)for(const p of plans)initiative=applyInitiativeCommand(initiative,{type:'add-combatant',combatant:{tokenId:p.patch.id,name:p.patch.name,initiativeRoll:request.entityInitiativeRoll||10,initiativeBonus:Math.floor(((Number(p.monster.abilities?.dex)||10)-10)/2),dexterity:Number(p.monster.abilities?.dex)||10,baseSpeed:p.patch.movementSpeed}}).state;
 return {records,write(){if(mode==='summon'&&initiative.combatActive)tx.update(doc(db,'rooms',roomCode),toRoomInitiativeFields(initiative));for(const p of plans){tx.set(p.ref,{...p.monster,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});if(p.mode==='summon')tx.set(p.tokenRef,{...p.patch,createdAtMillis:Date.now(),updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});else tx.update(p.tokenRef,{...p.patch,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});}}};
}

export async function endSpellEntity({db,doc,runTransaction,serverTimestamp,roomCode,userUid,sourceKind,sourceActorId,entityId,context={},dismiss=false,getCurrentScope=()=>({roomCode,userUid})}){
 return runTransaction(db,async tx=>{
  const roomRef=doc(db,'rooms',roomCode),sourceRef=doc(db,'rooms',roomCode,sourceKind,sourceActorId);const [room,source]=await Promise.all([tx.get(roomRef),tx.get(sourceRef)]);
  if(!room.exists()||room.data().dmUid!==userUid)throw new Error('Only the current DM can manage spell creatures.');if(!source.exists())return false;
  const actor=structuredClone(source.data()),state=sourceKind==='characters'?actor.combat:actor.spellcasting,entity=state?.spellEntities?.find(e=>e.id===entityId);if(!entity||entity.status!=='active')return false;
  const tokenRef=doc(db,'rooms',roomCode,'tokens',entity.tokenId),monsterRef=doc(db,'rooms',roomCode,'monsters',entity.monsterId);const [token,monster]=await Promise.all([tx.get(tokenRef),tx.get(monsterRef)]);
  const lostConcentration=entity.concentration&&(!state.concentration||state.concentration.spellId!==entity.spellId||state.concentration.startedAtMillis!==entity.concentrationStartedAtMillis);
  const ended=dismiss||lostConcentration||Number(room.data().worldTime??context.worldTime??0)>=entity.expiresAtWorldTime||!token.exists()||Number(token.data()?.currentHp)===0;
  if(!ended)return false;
  const previousInitiative=normalizeInitiativeState(room.data().initiativeState||{});
  const nextInitiative=entity.mode==='summon'&&previousInitiative.initiativeOrder.some(e=>e.tokenId===entity.tokenId)?applyInitiativeCommand(previousInitiative,{type:'remove-combatant',tokenId:entity.tokenId}).state:previousInitiative;
  const nextSpellTurns=await prepareSpellTurnTransition(tx,{db,doc,roomCode,clock:room.data().spellTurns,previous:previousInitiative,next:nextInitiative});
  const originalRef=entity.originalActorId?doc(db,'rooms',roomCode,entity.originalActorKind,entity.originalActorId):null;
  const originalSnap=originalRef?await tx.get(originalRef):null;
  const scope=getCurrentScope();if(scope.roomCode!==roomCode||scope.userUid!==userUid)throw new Error('The room or account changed.');
  entity.status='ended';entity.endedAtMillis=Date.now();
  if(entity.mode==='transform'){
   const restoreToken=token.exists()&&token.data().spellForm?.id===entity.id&&token.data().linkedMonsterId===entity.monsterId;
   const sameActor=entity.originalActorKind===sourceKind&&entity.originalActorId===sourceActorId,base=originalSnap?.exists()?(sameActor?actor:structuredClone(originalSnap.data())):null;
   const key=entity.originalActorKind==='characters'?'combat':'spellcasting',play=base?.[key],form=play?.activeSpellForm,bodyHp=key==='combat'?play?.currentHp:form?.bodyHp;
   const pool=key==='combat'?play:form&&Object.hasOwn(form,'bodyTemporaryHp')?{temporaryHp:form.bodyTemporaryHp,temporaryHpGrant:form.bodyTemporaryHpGrant??null}:{temporaryHp:entity.original.temporaryHp??0,temporaryHpGrant:entity.original.temporaryHpGrant??null};
   if(pool?.temporaryHpGrant!=null)absorbTemporaryHp(pool,0,{worldTime:room.data().worldTime});
   const restored={...entity.original,...(pool?{temporaryHp:pool.temporaryHp??0,temporaryHpGrant:structuredClone(pool.temporaryHpGrant??null)}:{}),...(Number.isFinite(bodyHp)?{currentHp:bodyHp,...(key==='combat'?{maxHp:play.maxHp}:{}),hp:{current:bodyHp,maximum:key==='combat'?play.maxHp:entity.original.maxHp}}:{})};
   if(restoreToken)tx.update(tokenRef,{...restored,spellForm:null,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
   if(play?.activeSpellForm?.id===entity.id)play.activeSpellForm=null;
   if(!sameActor&&base)tx.update(originalRef,{[key]:play||{},revision:(Number(originalSnap.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});
  }else if(entity.mode==='summon'&&token.exists()&&token.data().automation?.effectId===entity.id&&token.data().linkedMonsterId===entity.monsterId)tx.delete(tokenRef);
  if(monster.exists()&&monster.data().spellEntity?.requestId===entity.requestId)tx.delete(monsterRef);
  if(entity.mode==='summon'&&previousInitiative.initiativeOrder.some(e=>e.tokenId===entity.tokenId))tx.update(roomRef,{...toRoomInitiativeFields(nextInitiative),spellTurns:nextSpellTurns});
  tx.update(sourceRef,{[sourceKind==='characters'?'combat':'spellcasting']:state,revision:(Number(source.data().revision)||0)+1,updatedAtMillis:Date.now(),updatedAt:serverTimestamp()});return true;
 });
}

// Concentration belongs to the original creature, even while a separate beast
// record supplies the form statistics. One check uses the entire damage source.
export function applySpellFormDamage(original,damage,overflow,context={}){
 const actor=original.value;
 if(original.kind==='characters'){
  const checks=readConcentrationChecks(actor.combat);
  if(overflow>0)applyGameplayAction(actor,{type:'damage',amount:overflow,context:{...context,characterId:original.id||context.characterId}});
  const state=actor.combat;
  if(state.concentration){state.pendingConcentrationChecks=checks;state.pendingConcentrationCheck=checks[0]||null;enqueueConcentrationCheck(state,{dc:Math.max(10,Math.floor(damage/2)),damage,createdAtMillis:Date.now()});}
  actor.currentHp=state.currentHp;
 }else{
  const state=actor.spellcasting,form=state.activeSpellForm;if(!form)throw new Error('The original creature no longer has this form.');
  if(overflow>0&&Object.hasOwn(form,'bodyTemporaryHp')){const pool={temporaryHp:form.bodyTemporaryHp,temporaryHpGrant:form.bodyTemporaryHpGrant??null},absorbed=absorbTemporaryHp(pool,overflow,context);overflow=absorbed.damageToHp;form.bodyTemporaryHp=pool.temporaryHp;form.bodyTemporaryHpGrant=pool.temporaryHpGrant??null;}
  form.bodyHp=Math.max(0,form.bodyHp-overflow);actor.spellcasting=applyMonsterConcentrationEvent(actor,{type:'damage',amount:damage,currentHp:form.bodyHp}).spellcasting;
 }
}
