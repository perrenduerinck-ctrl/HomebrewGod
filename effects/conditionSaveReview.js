// Reuse the same bounded review flow for repeat saves and genuine damage saves.
export async function resolveReviewedConditionSave({resolve,deps,withOptionalRollChoice,prompt=message=>globalThis.prompt(message),confirm=message=>globalThis.confirm(message)}){
 const review={...deps};
 for(let attempt=0;attempt<4;attempt++){
  try{const result=await withOptionalRollChoice(optionalChoice=>resolve({...review,optionalChoice}));if(result===undefined)throw Error('These save facts changed during review. Refresh the creature and its original source before rolling.');return result;}
  catch(error){
   if(error.code==='condition-save-bonus-required'){const answer=prompt(error.message+' Enter the saving throw bonus; the app will roll the save.');if(answer===null)return null;if(String(answer).trim()===''||!Number.isInteger(Number(answer))||Math.abs(Number(answer))>100)throw Error('Enter a whole-number saving throw bonus from -100 to 100.');review.bonus=Number(answer);}
   else if(error.code==='ward-condition-source-type-required'){const answer=prompt(error.message+' Enter its actual creature type, such as fiend, undead or humanoid.');if(answer===null)return null;review.wardSourceCreatureType=answer.trim().toLowerCase();}
   else if(error.code==='ward-existing-condition-review-required'){if(!confirm(error.message))return null;const note=prompt('Record why this original condition existed when the ward was cast and which existing rule allows this save now.');if(note===null)return null;if(!note.trim()||note.length>1000)throw Error('Record the actual warded-save circumstances in 1–1000 characters.');review.wardExistingAtCast=true;review.wardExistingReviewNote=note.trim();}
   else throw error;
  }
 }
 throw Error('These save facts changed during review. Refresh the creature and its original source before rolling.');
}
