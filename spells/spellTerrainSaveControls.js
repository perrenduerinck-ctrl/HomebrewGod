import {groundSaveTargetInside} from './spellTerrainSaves.js';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderTerrainSaveControls(zone,tokens){
 if(zone.version!==3)return '';
 const targets=tokens.filter(token=>groundSaveTargetInside(zone,token));
 return '<fieldset data-terrain-save-controls><legend>Later ground saves</legend><p>Record the first entry on any turn, or the affected creature’s own turn end before advancing initiative. Confirm the actual trigger, occupied footprint and feet touching this ground. Outside initiative, record an entry at the current campaign time; advance campaign time for a later distinct entry. Each event uses the original DC '+zone.save.dc+' Dexterity save without another slot or action.</p><label>Creature<select data-terrain-save-target><option value="">Choose a creature touching the area</option>'+targets.map(token=>'<option value="'+escape(token.id)+'">'+escape(token.name||'Creature')+'</option>').join('')+'</select></label><label>Trigger<select data-terrain-save-phase><option value="enter">First entry this turn</option><option value="end">End of this creature’s turn</option></select></label><label>What happened?<textarea data-terrain-save-reason maxlength="600" placeholder="Describe the entry or turn ending and confirm ground contact."></textarea></label><label><input type="checkbox" data-terrain-save-reviewed> I confirmed this qualifying trigger and ground contact.</label><button type="button" data-terrain-save="'+escape(zone.id)+'">Queue Dexterity save</button><p>Historical crossings and turn endings without tracked initiative need a recorded DM ruling and the ordinary Effects controls; this panel does not reconstruct missed turns. Resolve hidden or unusual bodies with the DM. Queued saves appear with ordinary spell results.</p></fieldset>';
}
export function readTerrainSaveControls(card){
 const value=selector=>card.querySelector(selector)?.value||'';
 if(card.querySelector('[data-terrain-save-reviewed]')?.checked!==true)throw Error('Confirm the actual trigger and ground contact before queuing a save.');
 const targetTokenId=value('[data-terrain-save-target]'),phase=value('[data-terrain-save-phase]'),reason=value('[data-terrain-save-reason]').trim();
 if(!targetTokenId||!reason)throw Error('Choose the creature and record what happened.');
 return {targetTokenId,phase,reason};
}
