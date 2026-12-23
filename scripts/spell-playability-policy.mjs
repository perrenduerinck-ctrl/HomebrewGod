export const SPELL_BENCHMARK='playable-first-v1';
export const SPELL_STATUSES=['not-started','partial','playable','advanced','complete'];
export const SPELL_STATUS_LABELS={'not-started':'Not Started',partial:'Partial',playable:'Playable',advanced:'Advanced',complete:'Complete'};
export const PLAYABLE_STATUSES=new Set(['playable','advanced','complete']);
export const PLAYABLE_REQUIREMENTS=['casting','targeting','rolls','damageHealing','effects','resources','actionEconomy','duration','cleanup','persistence','dmResolution'];
export const REQUIREMENT_STATES=new Set(['verified','dm-guided','not-applicable','missing','unreviewed']);
export const OPTIONAL_SPELL_FEATURES=[
 {id:'material-tracking',label:'Material ingredient tracking',phase:4,defaultEnforcement:false},
 {id:'costly-components',label:'Costly component consumption',phase:4,defaultEnforcement:false},
 {id:'ammunition-tracking',label:'Ammunition tracking',phase:4,defaultEnforcement:false},
 {id:'equipment-hands',label:'Equipment and free-hand enforcement',phase:4},
 {id:'advanced-components',label:'Advanced verbal and somatic restrictions',phase:4},
 {id:'custom-animations',label:'Custom spell animations and visual polish',phase:5},
 {id:'unusual-interactions',label:'Rare or unusual interactions',phase:4}
];
export const SPELL_SWEEP_PHASES=[
 'Reclassify preserved implementations against Playable acceptance',
 'Playable implementation sweep: Cantrips → Level 1 → Levels 2–9',
 'Shared bug-fixing sweep',
 'Advanced automation and configurable optional enforcement',
 'Polish and final whole-catalog verification'
];
export function playableRequirementIssues(row){
 const review=row.playability;
 if(!review||!['reviewed','pending-level-review'].includes(review.reviewState)||!['automatic','mixed','dm-guided','none'].includes(review.resolutionMode)||!Array.isArray(review.essentialBlockers)||!Array.isArray(review.deferredFeatures)||!review.requirements)return ['Missing explicit Playable acceptance review'];
 const issues=[];
 for(const axis of PLAYABLE_REQUIREMENTS){
  const item=review.requirements[axis];
  if(!item||!REQUIREMENT_STATES.has(item.state)||typeof item.evidence!=='string'||!item.evidence.trim()){issues.push('Missing requirement evidence: '+axis);continue;}
  if(['casting','targeting','resources','actionEconomy','cleanup','persistence','dmResolution'].includes(axis)&&item.state==='not-applicable')issues.push('Required gameplay axis cannot be irrelevant: '+axis);
  if(['missing','unreviewed'].includes(item.state))issues.push(axis+': '+item.evidence);
 }
 if(review.reviewState!=='reviewed')issues.push('Per-spell essential acceptance review is pending');
 issues.push(...review.essentialBlockers);
 return issues;
}
