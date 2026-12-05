import {runActorTransaction} from '../combat/actorTransaction.js';
import {normalizeEffectInstance} from '../effects/effectModel.js';
import {prepareConditionMutation} from '../effects/conditionPersistence.js';
import {conditionActorKey} from '../effects/conditionSourceRules.js';
import {temporaryHpEffectEnding,assertTemporaryHpRoomTime} from './spellTemporaryHp.js';

export async function endTemporaryHpEffect({db,doc,runTransaction,serverTimestamp,roomCode,userUid,effectId,getCurrentScope=()=>({roomCode,userUid})}){
 let result;
 const assertScope=()=>{const scope=getCurrentScope();if(scope.roomCode!==roomCode||scope.userUid!==userUid)throw Error('The room or account changed.');};
 await runActorTransaction({db,doc,runTransaction,roomCode,userUid,getCurrentScope},async(transaction,capture)=>{
  assertScope();const effectRef=doc(db,'rooms',roomCode,'effects',effectId),[room,snapshot]=await Promise.all([transaction.get(doc(db,'rooms',roomCode)),transaction.get(effectRef)]);
  if(!room.exists()||room.data().dmUid!==userUid)throw Error('Only the current room DM can end spell-owned temporary HP.');
  if(!snapshot.exists()){result={ended:false,alreadyEnded:true};return;}
  const record=normalizeEffectInstance({...snapshot.data(),id:effectId}),spell=record?.spell;
  if(!record||spell?.temporaryHpPool!==true||spell.temporaryHpNeedsReview)throw Error('Review the saved temporary-HP effect before ending it.');
  const key=spell.targetActorKey||'',split=key.indexOf(':'),kind=key.slice(0,split),actorId=key.slice(split+1);
  if(!['characters','monsters'].includes(kind)||!actorId||actorId.includes('/'))throw Error('Review the temporary-HP target binding.');
  const [actor,token]=await Promise.all([transaction.get(doc(db,'rooms',roomCode,kind,actorId)),transaction.get(doc(db,'rooms',roomCode,'tokens',record.targetTokenId))]);
  capture(actor,{sourceKind:kind,sourceActorId:actorId});
  const value=actor.exists()?actor.data():null,currentToken=token.exists()?token.data():{},sameTarget=conditionActorKey(currentToken)===key;
  let ending;
  if(kind==='monsters'&&currentToken.spellForm&&sameTarget){
   const now=room.data().worldTime,form=value?.spellcasting?.activeSpellForm;assertTemporaryHpRoomTime(now,now);
   ending=form?.id===currentToken.spellForm.id&&Object.hasOwn(form,'bodyTemporaryHp')?temporaryHpEffectEnding({temporaryHp:form.bodyTemporaryHp,temporaryHpGrant:form.bodyTemporaryHpGrant??null},{id:record.id,castId:spell.castId},{worldTime:now}):{ended:Number.isFinite(record.duration.expiresAtWorldTime)&&now>=record.duration.expiresAtWorldTime,needsReview:false,reason:'The original body retains its pool while transformed.'};
  }else if(kind==='monsters'&&token.exists()&&!sameTarget){result={ended:false,needsReview:true,reason:'The temporary-HP target was relinked. Review its pool.'};return;}
  else ending=temporaryHpEffectEnding(kind==='characters'&&value?value.combat||{}:sameTarget?currentToken:{temporaryHp:0},{id:record.id,castId:spell.castId},{worldTime:room.data().worldTime});
  if(!ending.ended){result=ending;return;}
  const prepared=await prepareConditionMutation(transaction,{db,doc,roomCode,userUid,record,remove:true,serverTimestamp,captureActorRevision:capture});
  assertScope();prepared.write();transaction.delete(effectRef);result={ended:true,reason:ending.reason};
 });
 return result;
}
