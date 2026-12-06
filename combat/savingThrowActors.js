// Conditions belong to the original actor; a transformation supplies its own
// current ability scores and saving throws without transferring that condition.
export async function readSavingThrowActor(transaction,{db,doc,roomCode,actor,kind,actorKey,token}){
 if(!token.spellForm)return {actor,kind};
 const form=token.spellForm,id=token.linkedMonsterId||token.linkedMonster?.id,state=kind==='characters'?actor.combat:actor.spellcasting;
 if(form.originalActorKind+':'+form.originalActorId!==actorKey||typeof id!=='string'||!id||id.length>180||id.includes('/')||state?.activeSpellForm?.id!==form.id||form.id!==id)throw Error('The transformed saving throw target changed. Review its current form.');
 const snapshot=await transaction.get(doc(db,'rooms',roomCode,'monsters',id));if(!snapshot.exists())throw Error('The saving throw form no longer exists. Review the creature before rolling.');
 const monster=snapshot.data();if(monster.spellEntity?.mode!=='transform'||monster.spellEntity.originalActorKind+':'+monster.spellEntity.originalActorId!==actorKey)throw Error('The saving throw form no longer matches the affected creature.');
 return {actor:monster,kind:'monsters'};
}
