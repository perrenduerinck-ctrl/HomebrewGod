const identifier = value => typeof value === 'string' && value.length > 0 && value.length <= 180 && !value.includes('/');
export function validInterruptionParticipants(participants) {
  return Array.isArray(participants) && participants.length <= 24 && new Set(participants.map(p => p?.kind + ':' + p?.id)).size === participants.length &&
    participants.every(p => p && Object.keys(p).every(key => ['kind','id','tokenId','ownerUid'].includes(key)) &&
      ['characters','monsters'].includes(p.kind) && identifier(p.id) && identifier(p.tokenId) && (p.ownerUid === '' || identifier(p.ownerUid)));
}
export function validCounterspellChoice(choice) {
  return Boolean(choice && choice.schemaVersion === 1 &&
    ['id','stackId','frameId','requestId','sourceActorId','reactorActorId','reactorTokenId','requesterUid'].every(key => identifier(choice[key])) &&
    ['characters','monsters'].includes(choice.sourceKind) && ['pass','counterspell'].includes(choice.decision) &&
    ['pending','resolved','cancelled','declined'].includes(choice.status) &&
    typeof choice.optionKey === 'string' && choice.optionKey.length <= 1000 && (choice.decision === 'pass' ? choice.optionKey === '' : choice.optionKey.length > 0) &&
    Number.isFinite(choice.createdAtMillis) && choice.createdAtMillis >= 0 &&
    (choice.resolutionReason == null || typeof choice.resolutionReason === 'string' && choice.resolutionReason.length <= 500));
}
export function compactCounterspellChoices(choices) {
  if (!Array.isArray(choices) || choices.some(choice => !validCounterspellChoice(choice))) throw new Error('The saved Counterspell requests need DM review.');
  const pending = choices.filter(choice => choice.status === 'pending');
  if (pending.length > 24) throw new Error('Resolve or withdraw older Counterspell requests first. Pending requests were retained.');
  return [...pending, ...choices.filter(choice => choice.status !== 'pending').slice(-24)];
}
export const counterspellChoices = actor => Array.isArray(actor?.combat?.counterspellChoices) ? actor.combat.counterspellChoices : [];
export function validCounterspellOwnerReceipt(receipt){
 return receipt==null||Boolean(receipt&&typeof receipt==='object'&&!Array.isArray(receipt)&&Object.keys(receipt).every(key=>['choiceId','requesterUid'].includes(key))&&identifier(receipt.choiceId)&&identifier(receipt.requesterUid));
}
