export function getMovementCostRules({effects=[],mode='walk'}={}) {
 const prone=effects.some(e=>e.type==='condition'&&(e.definitionId||e.id)==='prone');
 return {costMultiplier:prone?2:1,costReason:prone?'Crawling while prone costs 2 feet of movement per foot.':'',requiresFlightDecision:prone&&mode==='fly'};
}
