import {assertCommandDeclarationEffect} from './spellCommandDeclaration.js';
import {commandTurnOpportunity} from './spellCommandTurns.js';
// A current projection, never a permanent stat change or Incapacitated. The
// original physical turn capture prevents an alias or later round inheriting it.
export function projectCommandEffects(effects=[],room={}){
 return effects.map(effect=>{
  if(!effect?.spell?.commandDeclaration&&!effect?.spell?.commandNeedsReview)return effect;
  const cap=assertCommandDeclarationEffect(effect);if(effect.spell.commandState==='awaiting-save')return effect;
  const timing=cap.approvedRequest.command.recipientTurns.find(row=>row.tokenId===cap.targetTokenId).timing,opportunity=commandTurnOpportunity(timing,room);
  if(opportunity.kind!=='ready')return effect;
  const command=cap.approvedRequest.command.choice.command,finished=effect.spell.commandState==='turn-finished',halt=command==='halt',grovel=command==='grovel';
  const modifiers=[...(effect.modifiers||[])];if(finished||halt)for(const kind of['action-restriction','reaction-restriction'])modifiers.push({kind,mode:'restricted'});
  if(finished||halt||grovel)modifiers.push({kind:'movement-restriction',mode:'restricted'});
  return{...effect,modifiers,commandBlocksFreeActions:finished||halt};
 });
}
