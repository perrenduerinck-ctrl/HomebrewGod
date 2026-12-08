import {validRepeatAttackCapture} from './spellRepeatAttackCapture.js';
import {repeatAttackReviewFacts} from './spellRepeatAttackResults.js';

const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const signature=value=>JSON.stringify(value,(_key,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
const fields=['repeatPlacementSightReviewed','repeatElevationReviewed','repeatChangedTargetReviewed','repeatContextReview'];
export function repeatAttackReviewRequirements(request,tokens=[]){
 if(!request?.repeatAttack)return null;
 if(!validRepeatAttackCapture(request))return {unavailable:'The original spell weapon needs DM review. Dismiss this result if it cannot be repaired.'};
 const current=request.targets.map(target=>tokens.find(token=>token.id===target.tokenId&&token.visibility!=='dm'&&token.collection!=='dmTokens'));
 if(current.some(token=>!token))return {unavailable:'The original target is no longer public on this map. Dismiss this result and resolve it privately with the DM.'};
 if(current.some((token,index)=>{const saved=request.targets[index];return (token.linkedCharacterId||'')!==saved.characterId||(token.linkedMonsterId||token.linkedMonster?.id||'')!==saved.monsterId||String(token.sceneId||'')!==saved.sceneId||String(token.floorId||'')!==saved.floorId;}))return {unavailable:'The target changed its linked creature, scene or floor. Dismiss this result and resolve the original attack with the DM.'};
 const capture=request.repeatAttack,facts=repeatAttackReviewFacts(current);
 return {facts,sight:capture.state.profile.placementRequiresSight,elevation:capture.initialTargets.some(target=>target.elevation!==capture.state.initialPoint.elevation),changed:signature(facts)!==signature(capture.initialTargets)};
}
export function refreshRepeatAttackReview(request,decision,tokens){
 const required=repeatAttackReviewRequirements(request,tokens);if(!required)return null;
 if(decision.repeatTargetFacts!==undefined&&(required.unavailable||signature(decision.repeatTargetFacts)!==signature(required.facts))){
  for(const field of fields)delete decision[field];delete decision.repeatTargetFacts;decision.repeatReviewChanged=true;
 }
 return required;
}
export function setRepeatAttackReviewField(request,decision,tokens,field,value){
 if(!fields.includes(field)||(field==='repeatContextReview'?(typeof value!=='string'||value.length>500):typeof value!=='boolean'))throw Error('Choose a valid spell-weapon review field.');
 const required=refreshRepeatAttackReview(request,decision,tokens);if(!required||required.unavailable)throw Error(required?.unavailable||'This spell has no weapon-placement review.');
 decision[field]=value;decision.repeatTargetFacts=structuredClone(required.facts);delete decision.repeatReviewChanged;
}
export function renderRepeatAttackReviewControls(request,decision={},tokens=[],isDm=false){
 if(!request.repeatAttack)return '';
 if(!isDm)return '<p data-spell-repeat-review>Waiting for the DM to resolve the initial attack and activate the spell weapon.</p>';
 const required=refreshRepeatAttackReview(request,decision,tokens);
 if(required.unavailable)return '<p data-spell-repeat-review role="status">'+escape(required.unavailable)+'</p>';
 const checkbox=(field,label)=>'<label><input type="checkbox" data-spell-repeat-review-field="'+field+'" data-spell-outcome-field="'+field+'" data-spell-outcome-unit="$spell" '+(decision[field]===true?'checked':'')+'> '+escape(label)+'</label>';
 const reviews=[required.sight?checkbox('repeatPlacementSightReviewed','The original weapon placement was visible to its caster.'):[],required.elevation?checkbox('repeatElevationReviewed','I checked the weapon and creature’s vertical reach at the initial attack.'):[],required.changed?checkbox('repeatChangedTargetReviewed','I reviewed the original attack before this target moved or changed.'):[]].flat().join('');
 return '<div data-spell-repeat-review><p>'+escape(request.targets.length?'Resolve this first attack, then activate the placed spell weapon.':'No initial target: activate the placed spell weapon without dealing damage.')+'</p>'+(decision.repeatReviewChanged?'<p role="status">The target changed. Review its current facts again; earlier approvals were cleared.</p>':'')+reviews+(reviews?'<label>Placement and reach review<textarea maxlength="500" rows="2" data-spell-repeat-review-field="repeatContextReview" data-spell-outcome-field="repeatContextReview" data-spell-outcome-unit="$spell" placeholder="Explain the original sight, reach or changed-target context.">'+escape(decision.repeatContextReview||'')+'</textarea></label>':'')+'</div>';
}
